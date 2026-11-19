import { Request, Response, NextFunction } from "express";
import { MaterialOrderService } from "../services/materialOrderService.js";
import { OrderStatus } from "../config/index.js";

export class MaterialOrderController {
  static async createOrder(req: Request, res: Response, next: NextFunction) {
    try {
      const order = await MaterialOrderService.createOrder(req.body, req.user!);
      res.status(201).json({
        success: true,
        message: "Material order created successfully.",
        data: order,
      });
    } catch (error) {
      next(error);
    }
  }

  static async listOrders(req: Request, res: Response, next: NextFunction) {
    try {
      const status = req.query.status as string | undefined;
      const supplierId = req.query.supplierId ? parseInt(req.query.supplierId as string, 10) : undefined;
      const orders = await MaterialOrderService.listOrders(status, supplierId);
      res.json({
        success: true,
        count: orders.length,
        data: orders,
      });
    } catch (error) {
      next(error);
    }
  }

  static async getOrderById(req: Request, res: Response, next: NextFunction) {
    try {
      const orderId = parseInt(String(req.params.id), 10);
      const order = await MaterialOrderService.getOrderById(orderId);
      res.json({
        success: true,
        data: order,
      });
    } catch (error) {
      next(error);
    }
  }

  static async updateStatus(req: Request, res: Response, next: NextFunction) {
    try {
      const orderId = parseInt(String(req.params.id), 10);
      const { status } = req.body;
      const updated = await MaterialOrderService.updateStatus(orderId, status as OrderStatus);
      res.json({
        success: true,
        message: `Order #${orderId} status updated to '${status}'.`,
        data: updated,
      });
    } catch (error) {
      next(error);
    }
  }

  static async recordReceipt(req: Request, res: Response, next: NextFunction) {
    try {
      const orderId = parseInt(String(req.params.id), 10);
      const result = await MaterialOrderService.recordReceipt(orderId, req.body, req.user!);
      res.json({
        success: true,
        message: result.message,
        data: result,
      });
    } catch (error) {
      next(error);
    }
  }

  static async verifyOrder(req: Request, res: Response, next: NextFunction) {
    try {
      const orderId = parseInt(String(req.params.id), 10);
      const result = await MaterialOrderService.verifyOrder(orderId, req.user!);
      res.json({
        success: true,
        message: result.message,
        data: result,
      });
    } catch (error) {
      next(error);
    }
  }
}
