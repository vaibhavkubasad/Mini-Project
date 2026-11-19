import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { config, UserRole } from "../config/index.js";
import { AppError } from "./errorHandler.js";

export interface AuthenticatedUser {
  userId: number;
  username: string;
  name: string;
  role: UserRole;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
    }
  }
}

export function authenticate(req: Request, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    throw new AppError("Access denied. No authentication token provided.", 401);
  }

  const token = authHeader.split(" ")[1];
  try {
    const decoded = jwt.verify(token, config.jwtSecret) as AuthenticatedUser;
    req.user = decoded;
    next();
  } catch (error) {
    throw new AppError("Invalid or expired authentication token.", 401);
  }
}

