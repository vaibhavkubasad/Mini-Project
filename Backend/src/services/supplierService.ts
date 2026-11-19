import { prisma } from "../lib/prisma.js";
import { AppError } from "../middleware/errorHandler.js";

export class SupplierService {
  static async listSuppliers() {
    return prisma.supplier.findMany({
      orderBy: { name: "asc" },
      include: {
        _count: {
          select: { materialOrders: true },
        },
      },
    });
  }

  static async getSupplierById(supplierId: number) {
    const supplier = await prisma.supplier.findUnique({
      where: { supplierId },
      include: {
        materialOrders: {
          orderBy: { orderDate: "desc" },
          take: 10,
        },
      },
    });

    if (!supplier) {
      throw new AppError(`Supplier with ID ${supplierId} not found.`, 404);
    }

    return supplier;
  }

  static async createSupplier(data: {
    name: string;
    contactNo: string;
    email: string;
    address: string;
  }) {
    const existing = await prisma.supplier.findUnique({
      where: { email: data.email },
    });

    if (existing) {
      throw new AppError(`Supplier with email '${data.email}' already exists.`, 400);
    }

    return prisma.supplier.create({
      data,
    });
  }
}

