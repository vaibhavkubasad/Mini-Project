import { prisma } from "../lib/prisma.js";
import { ORDER_STATUS } from "../config/index.js";
import { AppError } from "../middleware/errorHandler.js";
import { planMaterialStore } from "./planMaterialStore.js";

export class RawMaterialService {
  static async createRawMaterial(data: {
    materialName: string;
    category: string;
    unit: string;
    description?: string;
  }) {
    if (!data.materialName?.trim()) {
      throw new AppError("Material name is required.", 400);
    }
    if (!data.category?.trim()) {
      throw new AppError("Category is required.", 400);
    }
    if (!data.unit?.trim()) {
      throw new AppError("Unit is required.", 400);
    }

    return prisma.rawMaterial.create({
      data: {
        materialName: data.materialName.trim(),
        category: data.category.trim(),
        unit: data.unit.trim(),
        description: data.description?.trim() || null,
      },
    });
  }

  static async listRawMaterials() {
    return prisma.rawMaterial.findMany({
      orderBy: { materialName: "asc" },
    });
  }

  static async getRawMaterialById(materialId: number) {
    const material = await prisma.rawMaterial.findUnique({
      where: { materialId },
    });

    if (!material) {
      throw new AppError(`Raw material with ID ${materialId} not found.`, 404);
    }

    return material;
  }

  static async deleteRawMaterial(materialId: number) {
    const existing = await prisma.rawMaterial.findUnique({
      where: { materialId },
      include: {
        orderItems: true,
      },
    });

    if (!existing) {
      throw new AppError(`Raw material with ID ${materialId} not found.`, 404);
    }

    if (existing.orderItems.length > 0) {
      throw new AppError(
        `Cannot delete raw material '${existing.materialName}' because it is linked to ${existing.orderItems.length} purchase order item(s).`,
        400
      );
    }

    return prisma.rawMaterial.delete({
      where: { materialId },
    });
  }

  /**
   * Calculates real-time verified stock for all raw materials:
   * 1. Sum of verified received order quantities (orders where status = 'Verified')
   * 2. Sum of pending order quantities (status = 'Pending' | 'Ordered' | 'Received')
   * 3. Current available stock ready for production plans
   */
  static async getStockSummary() {
    const rawMaterials = await prisma.rawMaterial.findMany({
      orderBy: { materialId: "asc" },
    });

    // Fetch all order items from verified orders
    const verifiedOrderItems = await prisma.materialOrderItem.findMany({
      where: {
        materialOrder: {
          status: ORDER_STATUS.VERIFIED,
        },
      },
      select: {
        materialId: true,
        quantity: true,
      },
    });

    // Fetch all order items from orders currently in pipeline (pending/ordered/received)
    const pipelineOrderItems = await prisma.materialOrderItem.findMany({
      where: {
        materialOrder: {
          status: {
            in: [ORDER_STATUS.PENDING, ORDER_STATUS.ORDERED, ORDER_STATUS.RECEIVED],
          },
        },
      },
      select: {
        materialId: true,
        quantity: true,
      },
    });

    // Group quantities by material
    const verifiedTotals: Record<number, number> = {};
    for (const item of verifiedOrderItems) {
      const qty = Number(item.quantity);
      verifiedTotals[item.materialId] = (verifiedTotals[item.materialId] || 0) + qty;
    }

    const pipelineTotals: Record<number, number> = {};
    for (const item of pipelineOrderItems) {
      const qty = Number(item.quantity);
      pipelineTotals[item.materialId] = (pipelineTotals[item.materialId] || 0) + qty;
    }

    // Material consumption estimate for active production plans
    // (In garment factory: each product unit consumes verified fabric/accessories)
    const activePlans = await prisma.productionPlan.findMany({
      where: {
        status: { in: ["Planned", "In Progress"] },
      },
      select: {
        planId: true,
        targetQuantity: true,
        productId: true,
      },
    });

    const stockSummary = rawMaterials.map((mat) => {
      const verifiedStock = verifiedTotals[mat.materialId] || 0;
      const incomingPipeline = pipelineTotals[mat.materialId] || 0;

      // Calculate allocated stock across plans assigned to this specific raw material
      const allocatedUnits = activePlans.reduce((sum, p) => {
        const assigned = planMaterialStore.get(p.planId);
        if (assigned) {
          return assigned.materialId === mat.materialId ? sum + p.targetQuantity : sum;
        }
        return sum;
      }, 0);
      const allocated = Math.min(verifiedStock, allocatedUnits);
      const availableStock = Math.max(0, verifiedStock - allocated);

      return {
        materialId: mat.materialId,
        materialName: mat.materialName,
        category: mat.category,
        unit: mat.unit,
        description: mat.description,
        verifiedStock,
        allocatedStock: allocated,
        availableStock,
        incomingPipeline,
        status: availableStock > 0 ? "In Stock" : incomingPipeline > 0 ? "Awaiting Verification" : "Out of Stock",
      };
    });

    return stockSummary;
  }
}

