import { Router } from "express";
import { ProductController } from "../controllers/productController.js";
import { authenticate } from "../middleware/authMiddleware.js";
import { requireRole } from "../middleware/roleMiddleware.js";
import { ROLES } from "../config/index.js";

const router = Router();

router.get("/", authenticate, ProductController.listProducts);
router.get("/:id", authenticate, ProductController.getProductById);
router.post(
  "/",
  authenticate,
  requireRole(ROLES.GENERAL_MANAGER, ROLES.ADMIN),
  ProductController.createProduct
);
router.delete(
  "/:id",
  authenticate,
  requireRole(ROLES.GENERAL_MANAGER, ROLES.ADMIN),
  ProductController.deleteProduct
);

export default router;
