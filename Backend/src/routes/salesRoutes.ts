import { Router } from "express";
import { SalesController } from "../controllers/salesController.js";
import { authenticate } from "../middleware/authMiddleware.js";
import { requireRole } from "../middleware/roleMiddleware.js";
import { ROLES } from "../config/index.js";

const router = Router();

// Receive QC-approved batch details (Sales Manager, GM, QC Inspector, Admin)
router.get("/approved-batches", authenticate, SalesController.listApprovedBatches);
router.get("/approved-batches/:batchId", authenticate, SalesController.getApprovedBatchById);

// QC Inspector sends approved batch details to Sales Manager
router.post(
  "/approved-batches/:batchId",
  authenticate,
  requireRole(ROLES.QUALITY_INSPECTOR, ROLES.GENERAL_MANAGER, ROLES.ADMIN),
  SalesController.approveBatchForSales
);

// Dispatches / Wholesale Delivery
router.get("/dispatches", authenticate, SalesController.listDispatches);
router.post(
  "/dispatches",
  authenticate,
  requireRole(ROLES.SALES_MANAGER, ROLES.GENERAL_MANAGER, ROLES.ADMIN),
  SalesController.createDispatch
);
router.patch(
  "/dispatches/:id/status",
  authenticate,
  requireRole(ROLES.SALES_MANAGER, ROLES.GENERAL_MANAGER, ROLES.ADMIN),
  SalesController.updateDispatchStatus
);

export default router;
