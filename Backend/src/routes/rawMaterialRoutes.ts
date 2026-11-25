import { Router } from "express";
import { RawMaterialController } from "../controllers/rawMaterialController.js";
import { authenticate } from "../middleware/authMiddleware.js";

const router = Router();

// Current verified raw-material stock summary
router.get("/stock", authenticate, RawMaterialController.getStock);

// Selectable raw-materials catalog
router.get("/", authenticate, RawMaterialController.listRawMaterials);
router.post("/", authenticate, RawMaterialController.createRawMaterial);
router.get("/:id", authenticate, RawMaterialController.getRawMaterialById);
router.delete("/:id", authenticate, RawMaterialController.deleteRawMaterial);

export default router;

