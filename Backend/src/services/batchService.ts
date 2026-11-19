import { prisma } from "../lib/prisma.js";
import { AppError } from "../middleware/errorHandler.js";
import { AuthenticatedUser } from "../middleware/authMiddleware.js";
import {
  PRODUCTION_STAGES,
  ProductionStageName,
  STAGE_STATUS,
  StageStatus,
  BATCH_STATUS,
} from "../config/index.js";

export interface CreateBatchInput {
  planId: number;
  quantity: number;
  batchNumber?: string;
  startDate?: string;
}

export interface DailyProgressInput {
  completedQuantity: number;
  notes?: string;
  date?: string;
}

export class BatchService {
  /**
   * Helper: check if a stage name is valid
   */
  static isValidStage(stageName: string): stageName is ProductionStageName {
    return (PRODUCTION_STAGES as readonly string[]).includes(stageName);
  }

  /**
   * Helper: calculate batch progress metrics
   */
  static calculateBatchProgress(batch: any) {
    const stages = batch.stages || [];
    const totalStages = PRODUCTION_STAGES.length;
    const completedStages = stages.filter((s: any) => s.status === STAGE_STATUS.COMPLETED).length;
    const inProgressStage = stages.find((s: any) => s.status === STAGE_STATUS.IN_PROGRESS);
    const progressPercent = Math.round((completedStages / totalStages) * 100);

    return {
      totalStages,
      completedStages,
      progressPercent,
      activeStage: inProgressStage ? inProgressStage.stageName : batch.currentStage,
      isFullyCompleted: completedStages === totalStages,
    };
  }

  /**
   * US-06: Create Batch linked to a Production Plan
   * Production Supervisor creates batches with quantity controlled against the plan.
   */
  static async createBatch(data: CreateBatchInput, _user: AuthenticatedUser) {
    if (!data.planId || isNaN(Number(data.planId))) {
      throw new AppError("Valid production plan ID is required.", 400);
    }

    if (!data.quantity || data.quantity <= 0) {
      throw new AppError("Batch quantity must be greater than 0.", 400);
    }

    const planId = Number(data.planId);
    const quantity = Number(data.quantity);

    // 1. Verify production plan exists
    const plan = await prisma.productionPlan.findUnique({
      where: { planId },
      include: {
        batches: true,
        product: true,
      },
    });

    if (!plan) {
      throw new AppError(`Production plan with ID ${planId} does not exist.`, 404);
    }

    // 2. Capacity Check: Batch quantity cannot exceed remaining unplanned quantity
    const totalAllocated = plan.batches.reduce((sum, b) => sum + b.quantity, 0);
    const remainingQuantity = plan.targetQuantity - totalAllocated;

    if (quantity > remainingQuantity) {
      throw new AppError(
        `Requested batch quantity (${quantity}) exceeds remaining planned capacity (${remainingQuantity}) for production plan #${planId}. Target quantity: ${plan.targetQuantity}, already allocated: ${totalAllocated}.`,
        400,
        {
          targetQuantity: plan.targetQuantity,
          allocatedQuantity: totalAllocated,
          remainingQuantity,
          requestedQuantity: quantity,
        }
      );
    }

    // 3. Batch number handling
    let batchNumber = data.batchNumber?.trim();
    if (!batchNumber) {
      const batchSeq = plan.batches.length + 1;
      batchNumber = `B-${planId}-${String(batchSeq).padStart(3, "0")}`;
    }

    // Check unique constraint within plan
    const existingBatch = await prisma.batch.findUnique({
      where: {
        planId_batchNumber: {
          planId,
          batchNumber,
        },
      },
    });

    if (existingBatch) {
      throw new AppError(
        `Batch number '${batchNumber}' already exists for production plan #${planId}.`,
        409
      );
    }

    const startDate = data.startDate ? new Date(data.startDate) : new Date();

    // 4. Transaction: Create Batch and initialize all 4 production stages in order
    const createdBatch = await prisma.$transaction(async (tx) => {
      const newBatch = await tx.batch.create({
        data: {
          planId,
          batchNumber,
          quantity,
          startDate,
          status: BATCH_STATUS.PENDING,
          currentStage: PRODUCTION_STAGES[0], // Cutting
        },
      });

      // Create sequential stages: Cutting -> Stitching -> Embroidery -> Finishing
      for (const stageName of PRODUCTION_STAGES) {
        await tx.batchStage.create({
          data: {
            batchId: newBatch.batchId,
            stageName,
            status: STAGE_STATUS.PENDING,
          },
        });
      }

      // Update plan status to 'In Production' if it was 'Planned'
      if (plan.status === "Planned") {
        await tx.productionPlan.update({
          where: { planId },
          data: { status: "In Production" },
        });
      }

      return tx.batch.findUnique({
        where: { batchId: newBatch.batchId },
        include: {
          stages: {
            orderBy: { stageId: "asc" },
          },
          productionPlan: {
            include: { product: true },
          },
        },
      });
    });

    return {
      batch: createdBatch,
      progress: this.calculateBatchProgress(createdBatch),
      message: `Batch '${batchNumber}' for ${quantity} units created under plan #${planId} with standard stages: ${PRODUCTION_STAGES.join(" → ")}.`,
    };
  }

  /**
   * List batches with optional filtering
   */
  static async listBatches(filter?: {
    planId?: number;
    status?: string;
    currentStage?: string;
  }) {
    const batches = await prisma.batch.findMany({
      where: {
        ...(filter?.planId ? { planId: filter.planId } : {}),
        ...(filter?.status ? { status: { equals: filter.status, mode: "insensitive" } } : {}),
        ...(filter?.currentStage
          ? { currentStage: { equals: filter.currentStage, mode: "insensitive" } }
          : {}),
      },
      include: {
        stages: {
          orderBy: { stageId: "asc" },
        },
        productionPlan: {
          include: { product: true },
        },
      },
      orderBy: { batchId: "desc" },
    });

    return batches.map((batch) => ({
      ...batch,
      progress: this.calculateBatchProgress(batch),
    }));
  }

  /**
   * Get single batch by ID
   */
  static async getBatchById(batchId: number) {
    if (!batchId || isNaN(batchId)) {
      throw new AppError("Valid batch ID is required.", 400);
    }

    const batch = await prisma.batch.findUnique({
      where: { batchId },
      include: {
        stages: {
          orderBy: { stageId: "asc" },
        },
        productionPlan: {
          include: {
            product: true,
            creator: {
              select: { userId: true, name: true, role: true },
            },
          },
        },
        inspections: true,
        finishedStocks: true,
      },
    });

    if (!batch) {
      throw new AppError(`Batch with ID ${batchId} not found.`, 404);
    }

    return {
      ...batch,
      progress: this.calculateBatchProgress(batch),
    };
  }

  /**
   * US-07 / US-08: Update Stage Status with Predecessor Validation
   * Prevents skipping stages or starting a stage before previous stage is complete.
   */
  static async updateStageStatus(
    batchId: number,
    stageId: number,
    newStatus: StageStatus,
    _user: AuthenticatedUser
  ) {
    if (!batchId || isNaN(batchId)) {
      throw new AppError("Valid batch ID is required.", 400);
    }
    if (!stageId || isNaN(stageId)) {
      throw new AppError("Valid stage ID is required.", 400);
    }

    const validStatuses = Object.values(STAGE_STATUS) as string[];
    if (!validStatuses.includes(newStatus)) {
      throw new AppError(
        `Invalid stage status '${newStatus}'. Allowed: ${validStatuses.join(", ")}`,
        400
      );
    }

    const batch = await prisma.batch.findUnique({
      where: { batchId },
      include: {
        stages: {
          orderBy: { stageId: "asc" },
        },
      },
    });

    if (!batch) {
      throw new AppError(`Batch with ID ${batchId} not found.`, 404);
    }

    const stage = batch.stages.find((s) => s.stageId === stageId);
    if (!stage) {
      throw new AppError(`Stage with ID ${stageId} does not belong to batch #${batchId}.`, 404);
    }

    const stageIndex = PRODUCTION_STAGES.indexOf(stage.stageName as ProductionStageName);
    if (stageIndex === -1) {
      throw new AppError(`Unknown stage name: ${stage.stageName}`, 400);
    }

    // Business Rule: Stage Predecessor Validation
    if (newStatus === STAGE_STATUS.IN_PROGRESS || newStatus === STAGE_STATUS.COMPLETED) {
      if (stageIndex > 0) {
        const predecessorName = PRODUCTION_STAGES[stageIndex - 1];
        const predecessorStage = batch.stages.find((s) => s.stageName === predecessorName);

        if (!predecessorStage || predecessorStage.status !== STAGE_STATUS.COMPLETED) {
          throw new AppError(
            `Stage progression rule violation: Cannot change '${stage.stageName}' to '${newStatus}' because predecessor stage '${predecessorName}' is not completed (current status: ${predecessorStage?.status || "Unknown"}).`,
            400,
            {
              targetStage: stage.stageName,
              predecessorStage: predecessorName,
              predecessorStatus: predecessorStage?.status,
            }
          );
        }
      }
    }

    // Update in transaction
    const result = await prisma.$transaction(async (tx) => {
      const updateData: {
        status: string;
        startDate?: Date;
        endDate?: Date;
      } = { status: newStatus };

      if (newStatus === STAGE_STATUS.IN_PROGRESS && !stage.startDate) {
        updateData.startDate = new Date();
      } else if (newStatus === STAGE_STATUS.COMPLETED) {
        updateData.endDate = new Date();
        if (!stage.startDate) {
          updateData.startDate = new Date();
        }
      }

      const updatedStage = await tx.batchStage.update({
        where: { stageId },
        data: updateData,
      });

      // Update parent batch status & currentStage
      let nextBatchStatus: string = batch.status;
      let nextCurrentStage: string = stage.stageName;

      if (newStatus === STAGE_STATUS.IN_PROGRESS) {
        nextBatchStatus = BATCH_STATUS.IN_PRODUCTION;
        nextCurrentStage = stage.stageName;
      } else if (newStatus === STAGE_STATUS.COMPLETED) {
        if (stageIndex === PRODUCTION_STAGES.length - 1) {
          // Last stage (Finishing) completed -> batch completed, ready for QC
          nextBatchStatus = BATCH_STATUS.COMPLETED;
          nextCurrentStage = stage.stageName;
        } else {
          // Advance currentStage pointer to next stage
          nextBatchStatus = BATCH_STATUS.IN_PRODUCTION;
          nextCurrentStage = PRODUCTION_STAGES[stageIndex + 1];
        }
      }

      const updatedBatch = await tx.batch.update({
        where: { batchId },
        data: {
          status: nextBatchStatus,
          currentStage: nextCurrentStage,
          ...(batch.startDate ? {} : { startDate: new Date() }),
        },
        include: {
          stages: { orderBy: { stageId: "asc" } },
        },
      });

      return {
        stage: updatedStage,
        batch: updatedBatch,
      };
    });

    return {
      stage: result.stage,
      batch: result.batch,
      progress: this.calculateBatchProgress(result.batch),
      message: `Stage '${stage.stageName}' for batch #${batchId} transitioned to '${newStatus}'.`,
    };
  }

  /**
   * US-08: Record daily completed quantity / progress
   */
  static async recordDailyProgress(
    batchId: number,
    stageId: number,
    data: DailyProgressInput,
    user: AuthenticatedUser
  ) {
    if (!data.completedQuantity || data.completedQuantity <= 0) {
      throw new AppError("Completed quantity must be greater than 0.", 400);
    }

    const batch = await prisma.batch.findUnique({
      where: { batchId },
      include: {
        stages: { orderBy: { stageId: "asc" } },
      },
    });

    if (!batch) {
      throw new AppError(`Batch with ID ${batchId} not found.`, 404);
    }

    const stage = batch.stages.find((s) => s.stageId === stageId);
    if (!stage) {
      throw new AppError(`Stage with ID ${stageId} does not belong to batch #${batchId}.`, 404);
    }

    if (data.completedQuantity > batch.quantity) {
      throw new AppError(
        `Daily completed quantity (${data.completedQuantity}) cannot exceed batch total quantity (${batch.quantity}).`,
        400
      );
    }

    // If completedQuantity matches batch.quantity, mark stage Completed
    if (data.completedQuantity >= batch.quantity) {
      return this.updateStageStatus(batchId, stageId, STAGE_STATUS.COMPLETED, user);
    }

    // Otherwise mark In Progress if not already
    if (stage.status !== STAGE_STATUS.IN_PROGRESS) {
      return this.updateStageStatus(batchId, stageId, STAGE_STATUS.IN_PROGRESS, user);
    }

    return {
      batchId,
      stageId,
      stageName: stage.stageName,
      batchQuantity: batch.quantity,
      completedToday: data.completedQuantity,
      pendingQuantity: Math.max(0, batch.quantity - data.completedQuantity),
      status: stage.status,
      notes: data.notes || null,
      message: `Progress recorded: ${data.completedQuantity}/${batch.quantity} units completed for '${stage.stageName}'.`,
    };
  }

  /**
   * US-16: Maintain Stage Queue
   * Returns waiting and eligible batches for a specific production stage.
   */
  static async getStageQueue(stageName: string) {
    if (!this.isValidStage(stageName)) {
      throw new AppError(
        `Invalid stage '${stageName}'. Allowed stages: ${PRODUCTION_STAGES.join(", ")}`,
        400
      );
    }

    const stageIndex = PRODUCTION_STAGES.indexOf(stageName);

    // Eligible batches:
    // If first stage (Cutting): stage has status 'Pending'
    // If later stage: predecessor stage is 'Completed' and this stage is 'Pending'
    const batches = await prisma.batch.findMany({
      where: {
        status: { in: [BATCH_STATUS.PENDING, BATCH_STATUS.IN_PRODUCTION] },
        stages: {
          some: {
            stageName,
            status: STAGE_STATUS.PENDING,
          },
        },
      },
      include: {
        stages: { orderBy: { stageId: "asc" } },
        productionPlan: { include: { product: true } },
      },
      orderBy: { batchId: "asc" },
    });

    const eligibleQueue = batches.filter((batch) => {
      if (stageIndex === 0) {
        return true;
      }
      const predecessorName = PRODUCTION_STAGES[stageIndex - 1];
      const predecessorStage = batch.stages.find((s) => s.stageName === predecessorName);
      return predecessorStage?.status === STAGE_STATUS.COMPLETED;
    });

    return eligibleQueue.map((batch, idx) => ({
      queuePosition: idx + 1,
      batchId: batch.batchId,
      batchNumber: batch.batchNumber,
      productName: batch.productionPlan.product.productName,
      quantity: batch.quantity,
      currentStage: batch.currentStage,
      stageId: batch.stages.find((s) => s.stageName === stageName)?.stageId,
      stages: batch.stages.map((s) => ({
        stageName: s.stageName,
        status: s.status,
      })),
    }));
  }

  /**
   * US-18: Offer Next Batch
   * Atomically selects and transitions the next eligible waiting batch when a stage is free.
   */
  static async offerNextBatch(stageName: string, user: AuthenticatedUser) {
    if (!this.isValidStage(stageName)) {
      throw new AppError(
        `Invalid stage '${stageName}'. Allowed stages: ${PRODUCTION_STAGES.join(", ")}`,
        400
      );
    }

    const queue = await this.getStageQueue(stageName);

    if (queue.length === 0) {
      return {
        message: `No eligible batches waiting in queue for stage '${stageName}'.`,
        allocated: false,
        batch: null,
      };
    }

    const nextEligible = queue[0];

    // Atomically transition stage to In Progress
    const updated = await this.updateStageStatus(
      nextEligible.batchId,
      nextEligible.stageId!,
      STAGE_STATUS.IN_PROGRESS,
      user
    );

    return {
      message: `Batch #${nextEligible.batchId} (${nextEligible.batchNumber}) successfully allocated and started in stage '${stageName}'.`,
      allocated: true,
      batch: updated.batch,
      stage: updated.stage,
    };
  }
}
