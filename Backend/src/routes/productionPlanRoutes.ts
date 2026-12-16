import { Router } from "express";
import { ProductionPlanController } from "../controllers/productionPlanController.js";
import { BatchController } from "../controllers/batchController.js";
import { authenticate } from "../middleware/authMiddleware.js";
import { requireRole } from "../middleware/roleMiddleware.js";
import { ROLES } from "../config/index.js";

const router = Router();

// US-05: Create production plan with material readiness check (General Manager only)
router.post(
  "/",
  authenticate,
  requireRole(ROLES.GENERAL_MANAGER, ROLES.ADMIN),
  ProductionPlanController.createPlan
);

// View and filter ready production plans (Accessible to GM, Production Supervisor, Sales Manager)
router.get("/", authenticate, ProductionPlanController.listPlans);
router.get("/:id", authenticate, ProductionPlanController.getPlanById);
router.patch(
  "/:id/confirm-completion",
  authenticate,
  requireRole(ROLES.SALES_MANAGER, ROLES.GENERAL_MANAGER, ROLES.ADMIN),
  ProductionPlanController.confirmCompletion
);
router.delete(
  "/:id",
  authenticate,
  requireRole(ROLES.GENERAL_MANAGER, ROLES.ADMIN),
  ProductionPlanController.deletePlan
);

// Phase 2 / US-06: Create batch under a specific production plan
router.post(
  "/:id/batches",
  authenticate,
  requireRole(ROLES.PRODUCTION_SUPERVISOR, ROLES.GENERAL_MANAGER, ROLES.ADMIN),
  BatchController.createBatch
);

export default router;

