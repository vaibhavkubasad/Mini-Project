import { Router } from "express";
import { BatchController } from "../controllers/batchController.js";
import { authenticate } from "../middleware/authMiddleware.js";
import { requireRole } from "../middleware/roleMiddleware.js";
import { ROLES } from "../config/index.js";

const router = Router();

// US-06: Create batch (Production Supervisor, General Manager, Admin)
router.post(
  "/",
  authenticate,
  requireRole(ROLES.PRODUCTION_SUPERVISOR, ROLES.GENERAL_MANAGER, ROLES.ADMIN),
  BatchController.createBatch
);

// List and view batches
router.get("/", authenticate, BatchController.listBatches);
router.get("/:id", authenticate, BatchController.getBatchById);

// US-07: Update stage status with predecessor validation
router.patch(
  "/:id/stages/:stageId/status",
  authenticate,
  requireRole(ROLES.PRODUCTION_SUPERVISOR, ROLES.GENERAL_MANAGER, ROLES.ADMIN),
  BatchController.updateStageStatus
);

// US-08: Record daily progress
router.post(
  "/:id/stages/:stageId/progress",
  authenticate,
  requireRole(ROLES.PRODUCTION_SUPERVISOR, ROLES.GENERAL_MANAGER, ROLES.ADMIN),
  BatchController.recordDailyProgress
);

export default router;
