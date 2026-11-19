import { Request, Response, NextFunction } from "express";
import { BatchService } from "../services/batchService.js";
import { StageStatus } from "../config/index.js";

export class BatchController {
  /**
   * POST /api/batches or POST /api/production-plans/:id/batches
   * Create a new batch under a production plan
   */
  static async createBatch(req: Request, res: Response, next: NextFunction) {
    try {
      const planId = req.params.id ? parseInt(String(req.params.id), 10) : req.body.planId;
      const { quantity, batchNumber, startDate } = req.body;

      const result = await BatchService.createBatch(
        {
          planId,
          quantity: parseInt(String(quantity), 10),
          batchNumber,
          startDate,
        },
        req.user!
      );

      res.status(201).json({
        success: true,
        data: result,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /api/batches
   * List all batches with optional filters
   */
  static async listBatches(req: Request, res: Response, next: NextFunction) {
    try {
      const planId = req.query.planId ? parseInt(String(req.query.planId), 10) : undefined;
      const status = req.query.status ? String(req.query.status) : undefined;
      const currentStage = req.query.currentStage ? String(req.query.currentStage) : undefined;

      const batches = await BatchService.listBatches({
        planId,
        status,
        currentStage,
      });

      res.status(200).json({
        success: true,
        count: batches.length,
        data: batches,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /api/batches/:id
   * Get single batch details, stages, and progress
   */
  static async getBatchById(req: Request, res: Response, next: NextFunction) {
    try {
      const batchId = parseInt(String(req.params.id), 10);
      const batch = await BatchService.getBatchById(batchId);

      res.status(200).json({
        success: true,
        data: batch,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * PATCH /api/batches/:id/stages/:stageId/status
   * Update the status of a stage (e.g. In Progress, Completed)
   */
  static async updateStageStatus(req: Request, res: Response, next: NextFunction) {
    try {
      const batchId = parseInt(String(req.params.id), 10);
      const stageId = parseInt(String(req.params.stageId), 10);
      const { status } = req.body;

      const result = await BatchService.updateStageStatus(
        batchId,
        stageId,
        status as StageStatus,
        req.user!
      );

      res.status(200).json({
        success: true,
        data: result,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * POST /api/batches/:id/stages/:stageId/progress
   * Record daily completed progress for a stage
   */
  static async recordDailyProgress(req: Request, res: Response, next: NextFunction) {
    try {
      const batchId = parseInt(String(req.params.id), 10);
      const stageId = parseInt(String(req.params.stageId), 10);
      const { completedQuantity, notes, date } = req.body;

      const result = await BatchService.recordDailyProgress(
        batchId,
        stageId,
        {
          completedQuantity: parseInt(String(completedQuantity), 10),
          notes,
          date,
        },
        req.user!
      );

      res.status(200).json({
        success: true,
        data: result,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /api/stages/:stageName/queue
   * Get waiting and eligible batches in queue for a stage
   */
  static async getStageQueue(req: Request, res: Response, next: NextFunction) {
    try {
      const stageName = String(req.params.stageName || req.params.stageId);
      const queue = await BatchService.getStageQueue(stageName);

      res.status(200).json({
        success: true,
        stage: stageName,
        count: queue.length,
        data: queue,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * POST /api/stages/:stageName/next-batch
   * Atomically assign and start the next eligible batch in queue
   */
  static async offerNextBatch(req: Request, res: Response, next: NextFunction) {
    try {
      const stageName = String(req.params.stageName || req.params.stageId);
      const result = await BatchService.offerNextBatch(stageName, req.user!);

      res.status(200).json({
        success: true,
        data: result,
      });
    } catch (error) {
      next(error);
    }
  }
}
