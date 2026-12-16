import { prisma } from "../lib/prisma.js";
import { AppError } from "../middleware/errorHandler.js";
import { AuthenticatedUser } from "../middleware/authMiddleware.js";
import { RawMaterialService } from "./rawMaterialService.js";
import { planMaterialStore } from "./planMaterialStore.js";

export interface CreateProductionPlanInput {
  productId: number;
  materialId?: number;
  targetQuantity: number;
  startDate: string;
  endDate?: string;
  priority?: "High" | "Medium" | "Low";
}

export class ProductionPlanService {
  /**
   * US-05: Create Production Plan with Material Readiness Check
   * General Manager checks verified materials before creating a production plan.
   */
  static async createPlan(data: CreateProductionPlanInput, user: AuthenticatedUser) {
    if (!data.productId) {
      throw new AppError("Product ID is required.", 400);
    }

    if (!data.targetQuantity || data.targetQuantity <= 0) {
      throw new AppError("Target quantity must be greater than 0.", 400);
    }

    if (!data.startDate) {
      throw new AppError("Start date is required.", 400);
    }

    const startDate = new Date(data.startDate);
    const endDate = data.endDate ? new Date(data.endDate) : undefined;

    if (isNaN(startDate.getTime())) {
      throw new AppError("Invalid start date provided.", 400);
    }

    if (endDate && isNaN(endDate.getTime())) {
      throw new AppError("Invalid end date provided.", 400);
    }

    if (endDate && endDate < startDate) {
      throw new AppError("End date cannot be earlier than start date.", 400);
    }

    // Verify product exists
    const product = await prisma.product.findUnique({
      where: { productId: data.productId },
    });

    if (!product) {
      throw new AppError(`Product with ID ${data.productId} does not exist.`, 404);
    }

    // ==========================================
    // MATERIAL READINESS CHECK (Business Rule)
    // ==========================================
    // The factory requires verified available raw materials before saving a production plan.
    const stockSummary = await RawMaterialService.getStockSummary();

    // Required raw material units (1 garment piece consumes 1 unit of primary fabric/material)
    const requiredMaterialUnits = data.targetQuantity;

    let selectedMaterial: (typeof stockSummary)[number] | null = null;

    if (data.materialId) {
      selectedMaterial = stockSummary.find((m) => m.materialId === Number(data.materialId)) || null;
      if (!selectedMaterial) {
        throw new AppError(`Selected raw material (ID ${data.materialId}) does not exist in inventory.`, 404);
      }

      if (selectedMaterial.availableStock < requiredMaterialUnits) {
        throw new AppError(
          `Material readiness check failed: Insufficient verified stock for '${selectedMaterial.materialName}'. Available: ${selectedMaterial.availableStock} ${selectedMaterial.unit}, but plan requires ${requiredMaterialUnits} ${selectedMaterial.unit}. Please order and verify incoming fabric/trims first.`,
          400,
          {
            materialId: selectedMaterial.materialId,
            materialName: selectedMaterial.materialName,
            availableStock: selectedMaterial.availableStock,
            requiredUnits: requiredMaterialUnits,
            unit: selectedMaterial.unit,
          }
        );
      }
    } else {
      // Fallback: Check if any verified stock is available across all materials
      const totalVerifiedStock = stockSummary.reduce((sum, item) => sum + item.availableStock, 0);
      if (totalVerifiedStock < requiredMaterialUnits) {
        const deficientMaterials = stockSummary.map((m) => ({
          materialName: m.materialName,
          available: m.availableStock,
          incomingPipeline: m.incomingPipeline,
        }));

        throw new AppError(
          `Material readiness check failed: Insufficient verified raw materials to create plan for ${data.targetQuantity} units of '${product.productName}'. Total available verified stock is ${totalVerifiedStock} units. Please verify incoming material orders first.`,
          400,
          {
            requiredUnits: requiredMaterialUnits,
            availableVerifiedUnits: totalVerifiedStock,
            materials: deficientMaterials,
          }
        );
      }
    }

    // Create the production plan
    const newPlan = await prisma.productionPlan.create({
      data: {
        productId: data.productId,
        targetQuantity: data.targetQuantity,
        startDate,
        endDate,
        status: "Planned", // Ready for supervisor batch creation in Phase 2
        createdBy: user.userId,
      },
      include: {
        product: true,
        creator: {
          select: { userId: true, name: true, role: true },
        },
      },
    });

    // Save assigned raw material association for tracking across the floor
    if (selectedMaterial) {
      planMaterialStore.set(newPlan.planId, {
        materialId: selectedMaterial.materialId,
        materialName: selectedMaterial.materialName,
        category: selectedMaterial.category,
        unit: selectedMaterial.unit,
        requiredQuantity: requiredMaterialUnits,
      });
    }

    return {
      plan: {
        ...newPlan,
        rawMaterial: selectedMaterial
          ? {
              materialId: selectedMaterial.materialId,
              materialName: selectedMaterial.materialName,
              category: selectedMaterial.category,
              unit: selectedMaterial.unit,
              requiredQuantity: requiredMaterialUnits,
            }
          : null,
      },
      materialCheck: {
        status: "VERIFIED_AND_RESERVED",
        selectedMaterial: selectedMaterial?.materialName || "General Stock",
        availableVerifiedUnits: selectedMaterial ? selectedMaterial.availableStock : requiredMaterialUnits,
        requiredUnits: requiredMaterialUnits,
        unit: selectedMaterial?.unit || "units",
      },
      message: `Production plan #${newPlan.planId} for ${data.targetQuantity} units of '${product.productName}' using verified '${selectedMaterial ? selectedMaterial.materialName : "stock"}' created successfully. Handed over to Production Supervisor!`,
    };
  }

  private static isBatchQCApproved(batch: {
    inspections?: Array<{ result: string; status: string }>;
    finishedStocks?: Array<{ stockId: number }>;
  }): boolean {
    if (batch.finishedStocks && batch.finishedStocks.length > 0) return true;
    const approvedValues = ["approved", "passed", "sent to sales"];
    return (batch.inspections || []).some(
      (i) =>
        approvedValues.includes((i.result || "").trim().toLowerCase()) ||
        approvedValues.includes((i.status || "").trim().toLowerCase())
    );
  }

  /**
   * List production plans, filterable by status (e.g. status=ready / status=planned)
   * This is used by Production Supervisor & Sales Manager to view plans and QC readiness.
   */
  static async listPlans(status?: string, productId?: number) {
    const filterStatus = status?.toLowerCase() === "ready" ? "Planned" : status;

    const plans = await prisma.productionPlan.findMany({
      where: {
        ...(filterStatus ? { status: { equals: filterStatus, mode: "insensitive" } } : {}),
        ...(productId ? { productId } : {}),
      },
      include: {
        product: true,
        creator: {
          select: { userId: true, name: true, role: true },
        },
        batches: {
          select: {
            batchId: true,
            batchNumber: true,
            quantity: true,
            status: true,
            inspections: {
              select: {
                inspectionId: true,
                result: true,
                status: true,
              },
            },
            finishedStocks: {
              select: {
                stockId: true,
                quantity: true,
              },
            },
          },
        },
      },
      orderBy: { planId: "desc" },
    });

    return plans.map((p) => {
      const qcApprovedBatchesCount = p.batches.filter((b) => this.isBatchQCApproved(b)).length;
      const totalBatchesCount = p.batches.length;
      return {
        ...p,
        qcApprovedBatchesCount,
        totalBatchesCount,
        allBatchesQCApproved: totalBatchesCount > 0 && qcApprovedBatchesCount === totalBatchesCount,
        rawMaterial: planMaterialStore.get(p.planId) || null,
      };
    });
  }

  /**
   * Get single plan by ID
   */
  static async getPlanById(planId: number) {
    const plan = await prisma.productionPlan.findUnique({
      where: { planId },
      include: {
        product: true,
        creator: {
          select: { userId: true, name: true, role: true },
        },
        batches: {
          include: {
            stages: true,
            inspections: {
              select: {
                inspectionId: true,
                result: true,
                status: true,
              },
            },
            finishedStocks: {
              select: {
                stockId: true,
                quantity: true,
              },
            },
          },
        },
      },
    });

    if (!plan) {
      throw new AppError(`Production plan with ID ${planId} not found.`, 404);
    }

    const qcApprovedBatchesCount = plan.batches.filter((b) => this.isBatchQCApproved(b)).length;
    const totalBatchesCount = plan.batches.length;

    return {
      ...plan,
      qcApprovedBatchesCount,
      totalBatchesCount,
      allBatchesQCApproved: totalBatchesCount > 0 && qcApprovedBatchesCount === totalBatchesCount,
      rawMaterial: planMaterialStore.get(plan.planId) || null,
    };
  }

  /**
   * Confirm that production for a plan is completed (Sales Manager / GM / Admin).
   * Requires all batches under the plan to have passed QC approval.
   */
  static async confirmCompletion(planId: number) {
    if (!planId || isNaN(planId)) {
      throw new AppError("Valid production plan ID is required.", 400);
    }

    const existing = await prisma.productionPlan.findUnique({
      where: { planId },
      include: {
        product: true,
        batches: {
          include: {
            inspections: {
              select: {
                inspectionId: true,
                result: true,
                status: true,
              },
            },
            finishedStocks: {
              select: {
                stockId: true,
                quantity: true,
              },
            },
          },
        },
      },
    });

    if (!existing) {
      throw new AppError(`Production plan with ID ${planId} not found.`, 404);
    }

    if (existing.status.toUpperCase() === "COMPLETED") {
      throw new AppError(`Production plan #${planId} is already marked as COMPLETED.`, 400);
    }

    if (existing.batches.length === 0) {
      throw new AppError(
        `Cannot confirm production completed: no batches have been created under Plan #${planId} yet.`,
        400
      );
    }

    const allApproved = existing.batches.every((b) => this.isBatchQCApproved(b));
    if (!allApproved) {
      const approvedCount = existing.batches.filter((b) => this.isBatchQCApproved(b)).length;
      throw new AppError(
        `Cannot confirm production completed: only ${approvedCount} of ${existing.batches.length} batch(es) under Plan #${planId} have passed QC approval.`,
        400
      );
    }

    const updated = await prisma.productionPlan.update({
      where: { planId },
      data: {
        status: "COMPLETED",
        endDate: existing.endDate ?? new Date(),
      },
      include: {
        product: true,
        creator: {
          select: { userId: true, name: true, role: true },
        },
        batches: {
          select: {
            batchId: true,
            batchNumber: true,
            quantity: true,
            status: true,
            inspections: {
              select: {
                inspectionId: true,
                result: true,
                status: true,
              },
            },
            finishedStocks: {
              select: {
                stockId: true,
                quantity: true,
              },
            },
          },
        },
      },
    });

    return {
      ...updated,
      qcApprovedBatchesCount: updated.batches.length,
      totalBatchesCount: updated.batches.length,
      allBatchesQCApproved: true,
      rawMaterial: planMaterialStore.get(updated.planId) || null,
    };
  }

  /**
   * Delete production plan and cleanup associated batches and stage records
   */
  static async deletePlan(planId: number) {
    const existing = await prisma.productionPlan.findUnique({
      where: { planId },
      include: {
        batches: {
          include: {
            stages: true,
            inspections: true,
            finishedStocks: true,
          },
        },
      },
    });

    if (!existing) {
      throw new AppError(`Production plan with ID ${planId} not found.`, 404);
    }

    // Atomically remove stages, inspections, and batches under this plan
    await prisma.$transaction(async (tx) => {
      for (const batch of existing.batches) {
        await tx.batchStage.deleteMany({ where: { batchId: batch.batchId } });
        for (const insp of batch.inspections) {
          await tx.rework.deleteMany({ where: { inspectionId: insp.inspectionId } });
          await tx.finishedStock.deleteMany({ where: { inspectionId: insp.inspectionId } });
        }
        await tx.qCInspection.deleteMany({ where: { batchId: batch.batchId } });
        await tx.finishedStock.deleteMany({ where: { batchId: batch.batchId } });
      }
      await tx.batch.deleteMany({ where: { planId } });
      await tx.productionPlan.delete({ where: { planId } });
    });

    // Remove in-memory material allocation
    planMaterialStore.delete(planId);

    return { planId, deleted: true };
  }
}

