import { Request, Response, NextFunction } from "express";
import { prisma } from "../lib/prisma.js";

export class HealthController {
  static async check(req: Request, res: Response, next: NextFunction) {
    const startTime = Date.now();
    try {
      // Confirm database reachability
      await prisma.user.count();
      const latencyMs = Date.now() - startTime;

      res.json({
        status: "healthy",
        uptimeSeconds: Math.floor(process.uptime()),
        timestamp: new Date().toISOString(),
        database: {
          connected: true,
          latencyMs,
          engine: "PostgreSQL (Neon Serverless)",
        },
        phase: "Phase 1 - Procurement to Production Plan",
      });
    } catch (error: any) {
      res.status(503).json({
        status: "unhealthy",
        uptimeSeconds: Math.floor(process.uptime()),
        timestamp: new Date().toISOString(),
        database: {
          connected: false,
          error: error.message || "Could not connect to database.",
        },
      });
    }
  }
}

