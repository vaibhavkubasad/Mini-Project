import { Request, Response, NextFunction } from "express";
import { SalesService } from "../services/salesService.js";

export class SalesController {
  static async listApprovedBatches(req: Request, res: Response, next: NextFunction) {
    try {
      const batches = await SalesService.listApprovedBatches();
      res.json({
        success: true,
        count: batches.length,
        data: batches,
      });
    } catch (error) {
      next(error);
    }
  }

  static async getApprovedBatchById(req: Request, res: Response, next: NextFunction) {
    try {
      const batchId = parseInt(String(req.params.batchId), 10);
      const batch = await SalesService.getApprovedBatchById(batchId);
      res.json({
        success: true,
        data: batch,
      });
    } catch (error) {
      next(error);
    }
  }

  static async approveBatchForSales(req: Request, res: Response, next: NextFunction) {
    try {
      const batchId = parseInt(String(req.params.batchId), 10);
      const result = await SalesService.approveBatchForSales(batchId, req.body || {}, req.user!);
      res.status(201).json({
        success: true,
        data: result,
        message: `Batch #${batchId} QC-approved and sent to Sales Manager.`,
      });
    } catch (error) {
      next(error);
    }
  }

  static async listDispatches(req: Request, res: Response, next: NextFunction) {
    try {
      const status = req.query.status ? String(req.query.status) : undefined;
      const dispatches = await SalesService.listDispatches(status);
      res.json({
        success: true,
        count: dispatches.length,
        data: dispatches,
      });
    } catch (error) {
      next(error);
    }
  }

  static async createDispatch(req: Request, res: Response, next: NextFunction) {
    try {
      const dispatch = await SalesService.createDispatch(req.body);
      res.status(201).json({
        success: true,
        data: dispatch,
        message: `Dispatch #${dispatch.dispatchId} created. Status updated to 'Out for Delivery'.`,
      });
    } catch (error) {
      next(error);
    }
  }

  static async updateDispatchStatus(req: Request, res: Response, next: NextFunction) {
    try {
      const dispatchId = parseInt(String(req.params.id), 10);
      const { status } = req.body;
      const dispatch = await SalesService.updateDispatchStatus(dispatchId, status);
      res.json({
        success: true,
        data: dispatch,
        message: `Dispatch #${dispatchId} status updated to '${status}'.`,
      });
    } catch (error) {
      next(error);
    }
  }
}
