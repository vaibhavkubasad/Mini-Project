import { Router } from "express";
import { QCController } from "../controllers/qcController.js";
import { authenticate } from "../middleware/authMiddleware.js";
import { requireRole } from "../middleware/roleMiddleware.js";
import { ROLES } from "../config/index.js";

const router = Router();

router.get(
  "/pending-batches",
  authenticate,
  requireRole(ROLES.QUALITY_INSPECTOR, ROLES.ADMIN, ROLES.GENERAL_MANAGER),
  QCController.listPendingBatches
);

router.get(
  "/inspections",
  authenticate,
  requireRole(ROLES.QUALITY_INSPECTOR, ROLES.PRODUCTION_SUPERVISOR, ROLES.GENERAL_MANAGER, ROLES.SALES_MANAGER, ROLES.ADMIN),
  QCController.listInspections
);

router.post(
  "/inspections",
  authenticate,
  requireRole(ROLES.QUALITY_INSPECTOR),
  QCController.inspectBatch
);

router.get(
  "/reworks",
  authenticate,
  requireRole(ROLES.QUALITY_INSPECTOR, ROLES.PRODUCTION_SUPERVISOR, ROLES.GENERAL_MANAGER, ROLES.ADMIN),
  QCController.listReworks
);

router.patch(
  "/reworks/:id",
  authenticate,
  requireRole(ROLES.PRODUCTION_SUPERVISOR, ROLES.QUALITY_INSPECTOR, ROLES.ADMIN),
  QCController.updateReworkStatus
);

export default router;
