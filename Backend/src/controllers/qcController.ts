import { Request, Response, NextFunction } from "express";
import { QCService } from "../services/qcService.js";

export class QCController {
  static async listPendingBatches(req: Request, res: Response, next: NextFunction) {
    try {
      const batches = await QCService.listPendingBatches();
      res.json({ success: true, data: batches });
    } catch (error) {
      next(error);
    }
  }

  static async listInspections(req: Request, res: Response, next: NextFunction) {
    try {
      const inspections = await QCService.listInspections();
      res.json({ success: true, data: inspections });
    } catch (error) {
      next(error);
    }
  }

  static async inspectBatch(req: Request, res: Response, next: NextFunction) {
    try {
      const inspectorId = req.user!.userId;
      const inspection = await QCService.inspectBatch(inspectorId, req.body);
      res.status(201).json({
        success: true,
        message: `Batch inspection recorded as '${inspection.result}'.`,
        data: inspection,
      });
    } catch (error) {
      next(error);
    }
  }

  static async listReworks(req: Request, res: Response, next: NextFunction) {
    try {
      const reworks = await QCService.listReworks();
      res.json({ success: true, data: reworks });
    } catch (error) {
      next(error);
    }
  }

  static async updateReworkStatus(req: Request, res: Response, next: NextFunction) {
    try {
      const reworkId = parseInt(String(req.params.id), 10);
      const { status, remarks } = req.body;
      const updated = await QCService.updateReworkStatus(reworkId, status, remarks);
      res.json({
        success: true,
        message: `Rework #${reworkId} status updated to '${status}'.`,
        data: updated,
      });
    } catch (error) {
      next(error);
    }
  }
}
