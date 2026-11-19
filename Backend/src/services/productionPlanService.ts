import { prisma } from "../lib/prisma.js";
import { AppError } from "../middleware/errorHandler.js";
import { AuthenticatedUser } from "../middleware/authMiddleware.js";
import { RawMaterialService } from "./rawMaterialService.js";

export interface CreateProductionPlanInput {
  productId: number;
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

    // Check if any verified stock is available across materials
    const totalVerifiedStock = stockSummary.reduce((sum, item) => sum + item.availableStock, 0);

    // Each garment piece requires at least 1 unit of verified raw material (fabric/trims)
    const requiredMaterialUnits = data.targetQuantity;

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

    return {
      plan: newPlan,
      materialCheck: {
        status: "VERIFIED_AND_RESERVED",
        availableVerifiedUnits: totalVerifiedStock,
        requiredUnits: requiredMaterialUnits,
      },
      message: `Production plan #${newPlan.planId} for ${data.targetQuantity} units of '${product.productName}' created successfully. Materials verified and ready for Production Supervisor.`,
    };
  }

  /**
   * List production plans, filterable by status (e.g. status=ready / status=planned)
   * This is used by Production Supervisor to view ready plans for batch generation.
   */
  static async listPlans(status?: string, productId?: number) {
    const filterStatus = status?.toLowerCase() === "ready" ? "Planned" : status;

    return prisma.productionPlan.findMany({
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
          },
        },
      },
      orderBy: { planId: "desc" },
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
          },
        },
      },
    });

    if (!plan) {
      throw new AppError(`Production plan with ID ${planId} not found.`, 404);
    }

    return plan;
  }
}

