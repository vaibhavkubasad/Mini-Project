import { prisma } from "../lib/prisma.js";
import { AppError } from "../middleware/errorHandler.js";

export class ProductService {
  static async listProducts() {
    return prisma.product.findMany({
      orderBy: { productName: "asc" },
      include: {
        _count: {
          select: { productionPlans: true },
        },
      },
    });
  }

  static async getProductById(productId: number) {
    const product = await prisma.product.findUnique({
      where: { productId },
      include: {
        productionPlans: true,
      },
    });

    if (!product) {
      throw new AppError(`Product with ID ${productId} not found.`, 404);
    }

    return product;
  }

  static async createProduct(data: {
    productName: string;
    category: string;
    unit: string;
    description?: string;
  }) {
    if (!data.productName?.trim()) {
      throw new AppError("Product name is required.", 400);
    }
    if (!data.category?.trim()) {
      throw new AppError("Category is required.", 400);
    }
    if (!data.unit?.trim()) {
      throw new AppError("Unit (e.g., pcs, units) is required.", 400);
    }

    return prisma.product.create({
      data: {
        productName: data.productName.trim(),
        category: data.category.trim(),
        unit: data.unit.trim(),
        description: data.description?.trim() || null,
      },
    });
  }

  static async deleteProduct(productId: number) {
    const existing = await prisma.product.findUnique({
      where: { productId },
      include: {
        productionPlans: true,
        finishedStocks: true,
      },
    });

    if (!existing) {
      throw new AppError(`Product with ID ${productId} not found.`, 404);
    }

    if (existing.productionPlans.length > 0) {
      throw new AppError(
        `Cannot delete product '${existing.productName}' because it has ${existing.productionPlans.length} production plan(s) associated with it. Please delete the associated production plans first.`,
        400
      );
    }

    if (existing.finishedStocks.length > 0) {
      throw new AppError(
        `Cannot delete product '${existing.productName}' because it has finished inventory records.`,
        400
      );
    }

    return prisma.product.delete({
      where: { productId },
    });
  }
}
