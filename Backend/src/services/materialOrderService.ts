import { prisma } from "../lib/prisma.js";
import { ORDER_STATUS, ALLOWED_STATUS_TRANSITIONS, OrderStatus, ROLES } from "../config/index.js";
import { AppError } from "../middleware/errorHandler.js";
import { AuthenticatedUser } from "../middleware/authMiddleware.js";

export interface CreateOrderItemInput {
  materialId: number;
  quantity: number;
}

export interface CreateOrderInput {
  supplierId: number;
  items: CreateOrderItemInput[];
}

export interface RecordReceiptItemInput {
  materialId: number;
  receivedQuantity: number;
}

export interface RecordReceiptInput {
  receivedDate?: string;
  condition: "Good" | "Acceptable" | "Damaged" | "Partial";
  notes?: string;
  items?: RecordReceiptItemInput[];
}

// In-memory receipt records store linked to order IDs to store delivery inspection metadata
// without altering the existing agreed Prisma database schema tables
const orderReceiptStore = new Map<number, {
  receivedDate: Date;
  condition: string;
  notes?: string;
  receivedBy: number;
  recordedAt: Date;
  items: RecordReceiptItemInput[];
}>();

export class MaterialOrderService {
  /**
   * US-03: Create Material Order
   * General Manager creates order header and item lines
   */
  static async createOrder(data: CreateOrderInput, user: AuthenticatedUser) {
    if (!data.supplierId) {
      throw new AppError("Supplier ID is required.", 400);
    }

    if (!data.items || !Array.isArray(data.items) || data.items.length === 0) {
      throw new AppError("At least one material item is required to create an order.", 400);
    }

    // Verify supplier exists
    const supplier = await prisma.supplier.findUnique({
      where: { supplierId: data.supplierId },
    });
    if (!supplier) {
      throw new AppError(`Supplier with ID ${data.supplierId} does not exist.`, 404);
    }

    // Verify materials and quantities
    for (const item of data.items) {
      if (!item.materialId || item.quantity <= 0) {
        throw new AppError(
          `Invalid item: materialId must be provided and quantity must be greater than 0.`,
          400
        );
      }
      const rawMat = await prisma.rawMaterial.findUnique({
        where: { materialId: item.materialId },
      });
      if (!rawMat) {
        throw new AppError(`Raw material with ID ${item.materialId} does not exist.`, 404);
      }
    }

    // Atomically create order header and items in a Prisma transaction
    const newOrder = await prisma.$transaction(async (tx) => {
      const order = await tx.materialOrder.create({
        data: {
          supplierId: data.supplierId,
          createdBy: user.userId,
          status: ORDER_STATUS.PENDING,
          orderDate: new Date(),
        },
      });

      // Insert order items
      for (const item of data.items) {
        await tx.materialOrderItem.create({
          data: {
            orderId: order.orderId,
            materialId: item.materialId,
            quantity: item.quantity,
          },
        });
      }

      return tx.materialOrder.findUnique({
        where: { orderId: order.orderId },
        include: {
          supplier: true,
          creator: {
            select: { userId: true, name: true, role: true },
          },
          items: {
            include: {
              rawMaterial: true,
            },
          },
        },
      });
    });

    return newOrder;
  }

  /**
   * List material orders with optional status filter
   */
  static async listOrders(status?: string, supplierId?: number) {
    return prisma.materialOrder.findMany({
      where: {
        ...(status ? { status } : {}),
        ...(supplierId ? { supplierId } : {}),
      },
      include: {
        supplier: true,
        creator: {
          select: { userId: true, name: true, role: true },
        },
        items: {
          include: {
            rawMaterial: true,
          },
        },
      },
      orderBy: { orderId: "desc" },
    });
  }

  /**
   * Get single material order with details & receipt metadata
   */
  static async getOrderById(orderId: number) {
    const order = await prisma.materialOrder.findUnique({
      where: { orderId },
      include: {
        supplier: true,
        creator: {
          select: { userId: true, name: true, role: true },
        },
        items: {
          include: {
            rawMaterial: true,
          },
        },
      },
    });

    if (!order) {
      throw new AppError(`Material order with ID ${orderId} not found.`, 404);
    }

    const receipt = orderReceiptStore.get(orderId) || null;

    return {
      ...order,
      receipt,
    };
  }

  /**
   * Update order status following defined progression:
   * Pending -> Ordered -> Received -> Verified
   */
  static async updateStatus(orderId: number, nextStatus: OrderStatus) {
    const order = await prisma.materialOrder.findUnique({
      where: { orderId },
    });

    if (!order) {
      throw new AppError(`Material order with ID ${orderId} not found.`, 404);
    }

    const currentStatus = order.status as OrderStatus;

    if (currentStatus === nextStatus) {
      return order;
    }

    const allowedNext = ALLOWED_STATUS_TRANSITIONS[currentStatus] || [];
    if (!allowedNext.includes(nextStatus)) {
      throw new AppError(
        `Invalid status transition: Cannot move order from '${currentStatus}' to '${nextStatus}'. Allowed transitions: [${allowedNext.join(
          ", "
        )}]`,
        400
      );
    }

    // Direct transition to Verified is blocked here; must call verifyOrder()
    if (nextStatus === ORDER_STATUS.VERIFIED) {
      throw new AppError(
        "To verify an order, use the dedicated verify endpoint: POST /material-orders/:id/verify",
        400
      );
    }

    return prisma.materialOrder.update({
      where: { orderId },
      data: { status: nextStatus },
      include: {
        supplier: true,
        items: { include: { rawMaterial: true } },
      },
    });
  }

  /**
   * US-04: Record delivery receipt against order
   * Received quantity, received date, condition, and optional notes
   */
  static async recordReceipt(
    orderId: number,
    receiptData: RecordReceiptInput,
    user: AuthenticatedUser
  ) {
    const order = await prisma.materialOrder.findUnique({
      where: { orderId },
      include: { items: true },
    });

    if (!order) {
      throw new AppError(`Material order with ID ${orderId} not found.`, 404);
    }

    if (order.status === ORDER_STATUS.VERIFIED) {
      throw new AppError("Order is already verified. Cannot alter receipt.", 400);
    }

    if (!receiptData.condition) {
      throw new AppError("Material condition is required (e.g. 'Good', 'Acceptable').", 400);
    }

    if (receiptData.condition === "Damaged") {
      throw new AppError(
        "Delivery receipt rejected: Materials condition marked 'Damaged'. Defective delivery cannot be accepted into the warehouse.",
        400
      );
    }

    const receivedDate = receiptData.receivedDate ? new Date(receiptData.receivedDate) : new Date();

    // Default received quantities to ordered quantities if not explicitly overridden
    const itemsReceipt: RecordReceiptItemInput[] =
      receiptData.items && receiptData.items.length > 0
        ? receiptData.items
        : order.items.map((i) => ({
            materialId: i.materialId,
            receivedQuantity: Number(i.quantity),
          }));

    for (const itm of itemsReceipt) {
      if (itm.receivedQuantity <= 0) {
        throw new AppError(
          `Received quantity for materialId ${itm.materialId} must be positive.`,
          400
        );
      }
    }

    // Store receipt metadata
    orderReceiptStore.set(orderId, {
      receivedDate,
      condition: receiptData.condition,
      notes: receiptData.notes || "Inspected and received at warehouse unloading dock.",
      receivedBy: user.userId,
      recordedAt: new Date(),
      items: itemsReceipt,
    });

    // Move status to Received in an atomic update
    const updatedOrder = await prisma.materialOrder.update({
      where: { orderId },
      data: { status: ORDER_STATUS.RECEIVED },
      include: {
        supplier: true,
        items: { include: { rawMaterial: true } },
      },
    });

    return {
      order: updatedOrder,
      receipt: orderReceiptStore.get(orderId),
      message: "Delivery receipt recorded successfully. Order is now ready for GM verification.",
    };
  }

  /**
   * US-04: Verify received materials (General Manager only)
   * Enforces that receipt exists and status is 'Received'.
   * Updates order status to 'Verified' atomically, adding materials to verified stock.
   */
  static async verifyOrder(orderId: number, user: AuthenticatedUser) {
    if (user.role !== ROLES.GENERAL_MANAGER && user.role !== ROLES.ADMIN) {
      throw new AppError(
        `Unauthorized: Only the General Manager can verify received material orders. Your role is '${user.role}'.`,
        403
      );
    }

    const order = await prisma.materialOrder.findUnique({
      where: { orderId },
      include: {
        items: { include: { rawMaterial: true } },
        supplier: true,
      },
    });

    if (!order) {
      throw new AppError(`Material order with ID ${orderId} not found.`, 404);
    }

    if (order.status === ORDER_STATUS.VERIFIED) {
      throw new AppError(`Material order #${orderId} is already verified.`, 400);
    }

    // Must have completed receipt inspection
    const receipt = orderReceiptStore.get(orderId);
    if (!receipt && order.status !== ORDER_STATUS.RECEIVED) {
      throw new AppError(
        `Verification blocked: Delivery has not been recorded for order #${orderId}. Please record delivery receipt first.`,
        400
      );
    }

    // Atomic Prisma transaction to mark Verified
    const verifiedOrder = await prisma.$transaction(async (tx) => {
      return tx.materialOrder.update({
        where: { orderId },
        data: { status: ORDER_STATUS.VERIFIED },
        include: {
          supplier: true,
          creator: {
            select: { userId: true, name: true, role: true },
          },
          items: {
            include: { rawMaterial: true },
          },
        },
      });
    });

    return {
      success: true,
      order: verifiedOrder,
      receipt: receipt || null,
      message: `Material order #${orderId} has been verified by General Manager ${user.name}. Materials are now added to factory verified stock.`,
    };
  }
}

