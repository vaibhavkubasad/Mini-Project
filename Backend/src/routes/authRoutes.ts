import { Router } from "express";
import { AuthController } from "../controllers/authController.js";
import { authenticate } from "../middleware/authMiddleware.js";
import { requireRole } from "../middleware/roleMiddleware.js";
import { ROLES } from "../config/index.js";

const router = Router();

// Public login and initial setup endpoints
router.post("/login", AuthController.login);
router.get("/status", AuthController.status);
router.post("/setup", AuthController.registerInitial);

// Protected profile endpoint
router.get("/me", authenticate, AuthController.me);

// User administration (Admin only)
router.get("/users", authenticate, requireRole(ROLES.ADMIN), AuthController.listUsers);
router.post("/users", authenticate, requireRole(ROLES.ADMIN), AuthController.createUser);
router.patch("/users/:id", authenticate, requireRole(ROLES.ADMIN), AuthController.updateUser);
router.delete("/users/:id", authenticate, requireRole(ROLES.ADMIN), AuthController.deleteUser);

export default router;

