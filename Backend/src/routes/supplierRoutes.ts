import { Router } from "express";
import { SupplierController } from "../controllers/supplierController.js";
import { authenticate } from "../middleware/authMiddleware.js";
import { requireRole } from "../middleware/roleMiddleware.js";
import { ROLES } from "../config/index.js";

const router = Router();

// Selectable suppliers list available to authenticated users (General Manager, Sales Manager, etc.)
router.get("/", authenticate, SupplierController.listSuppliers);
router.get("/:id", authenticate, SupplierController.getSupplierById);

// General Manager or Admin can register suppliers
router.post(
  "/",
  authenticate,
  requireRole(ROLES.GENERAL_MANAGER, ROLES.ADMIN),
  SupplierController.createSupplier
);

export default router;

