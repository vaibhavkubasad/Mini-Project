import { prisma } from "../lib/prisma.js";
import { AppError } from "../middleware/errorHandler.js";

export class QCService {
  static async listPendingBatches() {
    return prisma.batch.findMany({
      where: {
        status: {
          in: ["Completed", "QC_APPROVED", "REWORK_REQUIRED"],
        },
      },
      include: {
        productionPlan: {
          include: {
            product: true,
            creator: {
              select: {
                userId: true,
                name: true,
                username: true,
              },
            },
          },
        },
        stages: {
          orderBy: { stageId: "desc" },
        },
        inspections: {
          include: {
            inspector: {
              select: {
                userId: true,
                name: true,
                username: true,
              },
            },
            reworks: true,
          },
          orderBy: { inspectionId: "desc" },
        },
      },
      orderBy: { batchId: "desc" },
    });
  }

  static async listInspections() {
    return prisma.qCInspection.findMany({
      include: {
        batch: {
          include: {
            productionPlan: {
              include: {
                product: true,
              },
            },
          },
        },
        inspector: {
          select: {
            userId: true,
            name: true,
            username: true,
          },
        },
        reworks: true,
      },
      orderBy: { inspectionId: "desc" },
    });
  }

  static async inspectBatch(
    inspectorId: number,
    data: {
      batchId: number;
      result: "Accepted" | "Rejected";
      remarks?: string;
      reworkReason?: string;
      defectiveQuantity?: number;
      assignedTo?: string;
    }
  ) {
    if (!data.batchId || !data.result) {
      throw new AppError("batchId and result ('Accepted' or 'Rejected') are required.", 400);
    }

    if (data.result !== "Accepted" && data.result !== "Rejected") {
      throw new AppError("result must be either 'Accepted' or 'Rejected'.", 400);
    }

    if (data.result === "Rejected" && !data.remarks?.trim() && !data.reworkReason?.trim()) {
      throw new AppError("Please provide a comment/reason when rejecting a batch for rework.", 400);
    }

    const batch = await prisma.batch.findUnique({
      where: { batchId: Number(data.batchId) },
      include: {
        inspections: {
          orderBy: { inspectionId: "desc" },
          take: 1,
        },
      },
    });

    if (!batch) {
      throw new AppError(`Batch with ID ${data.batchId} not found.`, 404);
    }

    if (batch.inspections.length > 0) {
      throw new AppError(
        `Batch #${batch.batchNumber} has already been inspected (${batch.inspections[0].result}).`,
        400
      );
    }

    const defectiveQty =
      data.defectiveQuantity !== undefined && data.defectiveQuantity !== null && String(data.defectiveQuantity) !== ""
        ? Number(data.defectiveQuantity)
        : null;

    if (defectiveQty !== null && (isNaN(defectiveQty) || defectiveQty < 0 || defectiveQty > batch.quantity)) {
      throw new AppError(
        `Defective quantity must be between 0 and the batch quantity (${batch.quantity}).`,
        400
      );
    }

    const baseComment = data.remarks?.trim() || "";
    const comment =
      data.result === "Rejected" && defectiveQty !== null
        ? `[Defective Qty: ${defectiveQty}] ${baseComment}`.trim()
        : baseComment || null;

    const nextBatchStatus = data.result === "Accepted" ? "QC_APPROVED" : "REWORK_REQUIRED";

    const [inspection] = await prisma.$transaction([
      prisma.qCInspection.create({
        data: {
          batchId: Number(data.batchId),
          result: data.result,
          inspectedBy: inspectorId,
          remarks: comment,
          status: data.result === "Accepted" ? "QC Approved" : "REWORK_REQUIRED",
          ...(data.result === "Rejected"
            ? {
                reworks: {
                  create: {
                    reworkReason: data.reworkReason?.trim() || comment || "Failed QC inspection",
                    assignedTo: data.assignedTo?.trim() || "Production Supervisor",
                    status: "Pending",
                    remarks: comment,
                  },
                },
              }
            : {}),
        },
        include: {
          batch: {
            include: {
              productionPlan: {
                include: {
                  product: true,
                },
              },
            },
          },
          inspector: {
            select: {
              userId: true,
              name: true,
              username: true,
            },
          },
          reworks: true,
        },
      }),
      prisma.batch.update({
        where: { batchId: Number(data.batchId) },
        data: { status: nextBatchStatus },
      }),
    ]);

    return inspection;
  }

  static async listReworks() {
    return prisma.rework.findMany({
      include: {
        inspection: {
          include: {
            inspector: {
              select: {
                userId: true,
                name: true,
                username: true,
              },
            },
            batch: {
              include: {
                productionPlan: {
                  include: {
                    product: true,
                  },
                },
              },
            },
          },
        },
      },
      orderBy: { reworkId: "desc" },
    });
  }

  static async updateReworkStatus(reworkId: number, status: string, remarks?: string) {
    const allowed = ["Pending", "In Progress", "Completed"];
    if (!allowed.includes(status)) {
      throw new AppError(`Invalid rework status. Allowed: ${allowed.join(", ")}`, 400);
    }

    const existing = await prisma.rework.findUnique({
      where: { reworkId },
    });

    if (!existing) {
      throw new AppError(`Rework record ${reworkId} not found.`, 404);
    }

    return prisma.rework.update({
      where: { reworkId },
      data: {
        status,
        ...(remarks !== undefined ? { remarks: remarks.trim() || existing.remarks } : {}),
        ...(status === "In Progress" && !existing.startDate ? { startDate: new Date() } : {}),
        ...(status === "Completed" ? { endDate: new Date() } : {}),
      },
      include: {
        inspection: {
          include: {
            inspector: {
              select: {
                userId: true,
                name: true,
                username: true,
              },
            },
            batch: {
              include: {
                productionPlan: {
                  include: {
                    product: true,
                  },
                },
              },
            },
          },
        },
      },
    });
  }
}
