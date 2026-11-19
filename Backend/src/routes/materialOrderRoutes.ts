import { Router } from "express";
import { MaterialOrderController } from "../controllers/materialOrderController.js";
import { authenticate } from "../middleware/authMiddleware.js";
import { requireRole } from "../middleware/roleMiddleware.js";
import { ROLES } from "../config/index.js";

const router = Router();

// US-03: Create material order (General Manager only)
router.post(
  "/",
  authenticate,
  requireRole(ROLES.GENERAL_MANAGER, ROLES.ADMIN),
  MaterialOrderController.createOrder
);

// List and view material orders
router.get("/", authenticate, MaterialOrderController.listOrders);
router.get("/:id", authenticate, MaterialOrderController.getOrderById);

// Update status (e.g. Pending -> Ordered)
router.patch(
  "/:id/status",
  authenticate,
  requireRole(ROLES.GENERAL_MANAGER, ROLES.ADMIN),
  MaterialOrderController.updateStatus
);

// US-04: Record delivery receipt (Supervisor, GM, Admin)
router.post(
  "/:id/receipts",
  authenticate,
  requireRole(ROLES.GENERAL_MANAGER, ROLES.PRODUCTION_SUPERVISOR, ROLES.ADMIN),
  MaterialOrderController.recordReceipt
);

// US-04: Verify received material order (General Manager only!)
router.post(
  "/:id/verify",
  authenticate,
  requireRole(ROLES.GENERAL_MANAGER, ROLES.ADMIN),
  MaterialOrderController.verifyOrder
);

export default router;

