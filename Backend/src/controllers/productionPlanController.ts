import { Request, Response, NextFunction } from "express";
import { ProductionPlanService } from "../services/productionPlanService.js";

export class ProductionPlanController {
  static async createPlan(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await ProductionPlanService.createPlan(req.body, req.user!);
      res.status(201).json({
        success: true,
        message: result.message,
        data: result,
      });
    } catch (error) {
      next(error);
    }
  }

  static async listPlans(req: Request, res: Response, next: NextFunction) {
    try {
      const status = req.query.status as string | undefined;
      const productId = req.query.productId ? parseInt(req.query.productId as string, 10) : undefined;
      const plans = await ProductionPlanService.listPlans(status, productId);
      res.json({
        success: true,
        count: plans.length,
        data: plans,
      });
    } catch (error) {
      next(error);
    }
  }

  static async getPlanById(req: Request, res: Response, next: NextFunction) {
    try {
      const planId = parseInt(String(req.params.id), 10);
      const plan = await ProductionPlanService.getPlanById(planId);
      res.json({
        success: true,
        data: plan,
      });
    } catch (error) {
      next(error);
    }
  }

  static async confirmCompletion(req: Request, res: Response, next: NextFunction) {
    try {
      const planId = parseInt(String(req.params.id), 10);
      const plan = await ProductionPlanService.confirmCompletion(planId);
      res.json({
        success: true,
        data: plan,
        message: `Production plan #${planId} confirmed as Completed.`,
      });
    } catch (error) {
      next(error);
    }
  }

  static async deletePlan(req: Request, res: Response, next: NextFunction) {
    try {
      const planId = parseInt(String(req.params.id), 10);
      const result = await ProductionPlanService.deletePlan(planId);
      res.json({
        success: true,
        data: result,
        message: `Production plan #${planId} deleted successfully.`,
      });
    } catch (error) {
      next(error);
    }
  }
}
