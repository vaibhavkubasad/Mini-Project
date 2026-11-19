import { Request, Response, NextFunction } from "express";
import { UserRole } from "../config/index.js";
import { AppError } from "./errorHandler.js";

export function requireRole(...allowedRoles: UserRole[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      throw new AppError("Authentication required.", 401);
    }

    if (!allowedRoles.includes(req.user.role)) {
      throw new AppError(
        `Forbidden: Role '${req.user.role}' is not authorized to perform this operation. Required: [${allowedRoles.join(
          ", "
        )}]`,
        403
      );
    }

    next();
  };
}

