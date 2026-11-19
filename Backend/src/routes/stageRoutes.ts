import { Router } from "express";
import { BatchController } from "../controllers/batchController.js";
import { authenticate } from "../middleware/authMiddleware.js";
import { requireRole } from "../middleware/roleMiddleware.js";
import { ROLES } from "../config/index.js";

const router = Router();

// US-16: View queue of waiting/eligible batches for a stage
router.get("/:stageName/queue", authenticate, BatchController.getStageQueue);

// US-18: Offer/allocate next eligible batch to a free stage
router.post(
  "/:stageName/next-batch",
  authenticate,
  requireRole(ROLES.PRODUCTION_SUPERVISOR, ROLES.GENERAL_MANAGER, ROLES.ADMIN),
  BatchController.offerNextBatch
);

export default router;
