import { prisma } from "../lib/prisma.js";
import { AppError } from "../middleware/errorHandler.js";
import { AuthenticatedUser } from "../middleware/authMiddleware.js";

export interface CreateDispatchInput {
  batchId: number;
  customerName: string;
  address: string;
  transportDetails?: string;
  quantity: number;
}

export interface QCApproveBatchInput {
  remarks?: string;
  location?: string;
}

const APPROVED_KEYWORDS = ["approved", "passed", "sent to sales"];

function isApprovedValue(val?: string | null): boolean {
  if (!val) return false;
  return APPROVED_KEYWORDS.includes(val.trim().toLowerCase());
}

export class SalesService {
  /**
   * List all batches that have been approved by QC (and/or added to FinishedStock)
   * so Sales Manager receives QC-approved batch details.
   */
  static async listApprovedBatches() {
    const batches = await prisma.batch.findMany({
      where: {
        OR: [
          {
            inspections: {
              some: {
                OR: [
                  { result: { in: ["Approved", "Passed"], mode: "insensitive" } },
                  { status: { in: ["Approved", "Passed", "Sent to Sales"], mode: "insensitive" } },
                ],
              },
            },
          },
          {
            finishedStocks: {
              some: {},
            },
          },
        ],
      },
      include: {
        productionPlan: {
          include: {
            product: true,
          },
        },
        inspections: {
          include: {
            inspector: {
              select: { userId: true, name: true, role: true },
            },
          },
          orderBy: { inspectionId: "desc" },
        },
        finishedStocks: {
          include: {
            dispatches: {
              orderBy: { dispatchId: "desc" },
            },
          },
          orderBy: { stockId: "desc" },
        },
      },
      orderBy: { batchId: "desc" },
    });

    return batches.map((b) => this.formatApprovedBatch(b));
  }

  /**
   * Lookup a single QC-approved batch by Batch ID
   */
  static async getApprovedBatchById(batchId: number) {
    if (!batchId || isNaN(batchId)) {
      throw new AppError("Valid Batch ID is required.", 400);
    }

    const batch = await prisma.batch.findUnique({
      where: { batchId },
      include: {
        productionPlan: {
          include: {
            product: true,
          },
        },
        inspections: {
          include: {
            inspector: {
              select: { userId: true, name: true, role: true },
            },
          },
          orderBy: { inspectionId: "desc" },
        },
        finishedStocks: {
          include: {
            dispatches: {
              orderBy: { dispatchId: "desc" },
            },
          },
          orderBy: { stockId: "desc" },
        },
      },
    });

    if (!batch) {
      throw new AppError(`Batch #${batchId} not found.`, 404);
    }

    const hasApprovedInspection = batch.inspections.some(
      (i) => isApprovedValue(i.result) || isApprovedValue(i.status)
    );
    if (!hasApprovedInspection && batch.finishedStocks.length === 0) {
      throw new AppError(
        `Batch #${batchId} has not been approved by QC yet.`,
        400
      );
    }

    return this.formatApprovedBatch(batch);
  }

  /**
   * QC Inspector / GM / Admin sends an approved batch to Sales Manager
   * (creates QCInspection + FinishedStock atomically).
   */
  static async approveBatchForSales(
    batchId: number,
    data: QCApproveBatchInput,
    user: AuthenticatedUser
  ) {
    if (!batchId || isNaN(batchId)) {
      throw new AppError("Valid Batch ID is required.", 400);
    }

    const batch = await prisma.batch.findUnique({
      where: { batchId },
      include: {
        productionPlan: {
          include: { product: true },
        },
        finishedStocks: true,
      },
    });

    if (!batch) {
      throw new AppError(`Batch #${batchId} not found.`, 404);
    }

    if (batch.finishedStocks.length > 0) {
      throw new AppError(
        `Batch #${batchId} (${batch.batchNumber}) has already been approved and sent to Sales.`,
        400
      );
    }

    const result = await prisma.$transaction(async (tx) => {
      const inspection = await tx.qCInspection.create({
        data: {
          batchId: batch.batchId,
          result: "Approved",
          inspectedBy: user.userId,
          remarks: data.remarks?.trim() || "QC Passed & Approved for Wholesale Dispatch",
          status: "Approved",
        },
      });

      const stock = await tx.finishedStock.create({
        data: {
          batchId: batch.batchId,
          productId: batch.productionPlan.productId,
          inspectionId: inspection.inspectionId,
          quantity: batch.quantity,
          location: data.location?.trim() || "Finished Goods Warehouse",
          status: "Available",
        },
      });

      return { inspection, stock };
    });

    return {
      batchId: batch.batchId,
      batchNumber: batch.batchNumber,
      inspectionId: result.inspection.inspectionId,
      stockId: result.stock.stockId,
      quantity: result.stock.quantity,
    };
  }

  /**
   * Create a wholesale dispatch for a QC-approved batch and set status to "Out for Delivery"
   */
  static async createDispatch(data: CreateDispatchInput) {
    const batchId = Number(data.batchId);
    const quantity = Number(data.quantity);
    const customerName = data.customerName?.trim();
    const address = data.address?.trim();
    const transportDetails = data.transportDetails?.trim() || null;

    if (!batchId || isNaN(batchId)) {
      throw new AppError("Valid Batch ID is required.", 400);
    }
    if (!customerName) {
      throw new AppError("Wholesale shop / customer name is required.", 400);
    }
    if (!address) {
      throw new AppError("Wholesale shop delivery address is required.", 400);
    }
    if (!quantity || isNaN(quantity) || quantity <= 0) {
      throw new AppError("Confirmed quantity must be greater than 0.", 400);
    }

    const batch = await prisma.batch.findUnique({
      where: { batchId },
      include: {
        productionPlan: {
          include: { product: true },
        },
        inspections: {
          orderBy: { inspectionId: "desc" },
        },
        finishedStocks: {
          include: {
            dispatches: true,
          },
          orderBy: { stockId: "desc" },
        },
      },
    });

    if (!batch) {
      throw new AppError(`Batch #${batchId} not found.`, 404);
    }

    const approvedInspection = batch.inspections.find(
      (i) => isApprovedValue(i.result) || isApprovedValue(i.status)
    );

    if (!approvedInspection && batch.finishedStocks.length === 0) {
      throw new AppError(
        `Batch #${batchId} (${batch.batchNumber}) has not been approved by QC yet.`,
        400
      );
    }

    const dispatch = await prisma.$transaction(async (tx) => {
      let targetStock = batch.finishedStocks[0];

      // Ensure FinishedStock exists if QC created only QCInspection
      if (!targetStock && approvedInspection) {
        const createdStock = await tx.finishedStock.create({
          data: {
            batchId: batch.batchId,
            productId: batch.productionPlan.productId,
            inspectionId: approvedInspection.inspectionId,
            quantity: batch.quantity,
            location: "Finished Goods Warehouse",
            status: "Available",
          },
          include: { dispatches: true },
        });
        targetStock = createdStock;
      }

      const totalStockQty =
        batch.finishedStocks.length > 0
          ? batch.finishedStocks.reduce((sum, s) => sum + s.quantity, 0)
          : targetStock.quantity;

      const totalDispatched = batch.finishedStocks.reduce(
        (sum, s) => sum + s.dispatches.reduce((dSum, d) => dSum + d.quantity, 0),
        0
      );

      const availableQty = Math.max(0, totalStockQty - totalDispatched);

      if (quantity > availableQty) {
        throw new AppError(
          `Confirmed quantity (${quantity}) exceeds available QC-approved quantity (${availableQty}) for Batch #${batchId}.`,
          400
        );
      }

      const createdDispatch = await tx.dispatch.create({
        data: {
          stockId: targetStock.stockId,
          quantity,
          customerName,
          address,
          transportDetails,
          status: "OUT_FOR_DELIVERY",
        },
        include: {
          stock: {
            include: {
              product: true,
              batch: {
                include: {
                  productionPlan: true,
                },
              },
              inspection: true,
            },
          },
        },
      });

      const remainingAfter = availableQty - quantity;
      await tx.finishedStock.update({
        where: { stockId: targetStock.stockId },
        data: {
          status: remainingAfter === 0 ? "Dispatched" : "Partially Dispatched",
        },
      });

      return createdDispatch;
    });

    return dispatch;
  }

  /**
   * List all wholesale dispatches (used by both Sales Manager and General Manager portals)
   */
  static async listDispatches(status?: string) {
    return prisma.dispatch.findMany({
      where: {
        ...(status ? { status: { equals: status, mode: "insensitive" } } : {}),
      },
      include: {
        stock: {
          include: {
            product: true,
            batch: {
              include: {
                productionPlan: true,
              },
            },
            inspection: {
              include: {
                inspector: {
                  select: { userId: true, name: true, role: true },
                },
              },
            },
          },
        },
      },
      orderBy: { dispatchId: "desc" },
    });
  }

  /**
   * Update dispatch status (e.g., OUT_FOR_DELIVERY -> DELIVERED)
   */
  static async updateDispatchStatus(dispatchId: number, status: string) {
    if (!dispatchId || isNaN(dispatchId)) {
      throw new AppError("Valid Dispatch ID is required.", 400);
    }
    const allowed = ["OUT_FOR_DELIVERY", "DELIVERED", "Out for Delivery", "Delivered"];
    if (!allowed.includes(status)) {
      throw new AppError(`Invalid dispatch status. Allowed: ${allowed.join(", ")}`, 400);
    }

    const existing = await prisma.dispatch.findUnique({ where: { dispatchId } });
    if (!existing) {
      throw new AppError(`Dispatch #${dispatchId} not found.`, 404);
    }

    return prisma.dispatch.update({
      where: { dispatchId },
      data: { status },
      include: {
        stock: {
          include: {
            product: true,
            batch: {
              include: { productionPlan: true },
            },
          },
        },
      },
    });
  }

  private static formatApprovedBatch(batch: {
    batchId: number;
    planId: number;
    batchNumber: string;
    quantity: number;
    status: string;
    currentStage: string | null;
    productionPlan: {
      planId: number;
      status: string;
      targetQuantity: number;
      product: {
        productId: number;
        productName: string;
        category: string;
        unit: string;
      };
    };
    inspections: Array<{
      inspectionId: number;
      result: string;
      status: string;
      remarks: string | null;
      inspector: { userId: number; name: string; role: string };
    }>;
    finishedStocks: Array<{
      stockId: number;
      quantity: number;
      dateAdded: Date;
      location: string | null;
      status: string;
      dispatches: Array<{
        dispatchId: number;
        quantity: number;
        customerName: string;
        address: string;
        transportDetails: string | null;
        dispatchDate: Date;
        status: string;
      }>;
    }>;
  }) {
    const approvedInspection =
      batch.inspections.find(
        (i) => isApprovedValue(i.result) || isApprovedValue(i.status)
      ) || batch.inspections[0] || null;

    const totalApprovedQty =
      batch.finishedStocks.length > 0
        ? batch.finishedStocks.reduce((sum, s) => sum + s.quantity, 0)
        : batch.quantity;

    const dispatches = batch.finishedStocks.flatMap((s) => s.dispatches);
    const totalDispatchedQty = dispatches.reduce((sum, d) => sum + d.quantity, 0);
    const availableQuantity = Math.max(0, totalApprovedQty - totalDispatchedQty);

    return {
      batchId: batch.batchId,
      batchNumber: batch.batchNumber,
      batchQuantity: batch.quantity,
      batchStatus: batch.status,
      planId: batch.planId,
      planStatus: batch.productionPlan.status,
      product: batch.productionPlan.product,
      inspection: approvedInspection
        ? {
            inspectionId: approvedInspection.inspectionId,
            result: approvedInspection.result,
            status: approvedInspection.status,
            remarks: approvedInspection.remarks,
            inspector: approvedInspection.inspector,
          }
        : null,
      stockId: batch.finishedStocks[0]?.stockId || null,
      location: batch.finishedStocks[0]?.location || "Finished Goods Warehouse",
      approvedQuantity: totalApprovedQty,
      dispatchedQuantity: totalDispatchedQty,
      availableQuantity,
      dispatches,
    };
  }
}
