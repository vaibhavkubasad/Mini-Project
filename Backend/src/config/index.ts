import dotenv from "dotenv";

dotenv.config();

export const config = {
  port: parseInt(process.env.PORT || "5000", 10),
  nodeEnv: process.env.NODE_ENV || "development",
  jwtSecret: process.env.JWT_SECRET || "gms-secret-jwt-key-2026-garment-manufacturing",
  jwtExpiresIn: "24h",
  databaseUrl: process.env.DATABASE_URL || "",
};

export const ROLES = {
  ADMIN: "Admin",
  GENERAL_MANAGER: "General Manager",
  PRODUCTION_SUPERVISOR: "Production Supervisor",
  QUALITY_INSPECTOR: "Quality Inspector",
  SALES_MANAGER: "Sales Manager",
} as const;

export type UserRole = (typeof ROLES)[keyof typeof ROLES];

export const ORDER_STATUS = {
  PENDING: "Pending",
  ORDERED: "Ordered",
  RECEIVED: "Received",
  VERIFIED: "Verified",
} as const;

export type OrderStatus = (typeof ORDER_STATUS)[keyof typeof ORDER_STATUS];

export const ALLOWED_STATUS_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  Pending: ["Ordered"],
  Ordered: ["Received"],
  Received: ["Verified"],
  Verified: [], // Final status for Phase 1
};

export const PRODUCTION_STAGES = [
  "Cutting",
  "Stitching",
  "Embroidery",
  "Finishing",
] as const;

export type ProductionStageName = (typeof PRODUCTION_STAGES)[number];

export const STAGE_STATUS = {
  PENDING: "Pending",
  IN_PROGRESS: "In Progress",
  COMPLETED: "Completed",
} as const;

export type StageStatus = (typeof STAGE_STATUS)[keyof typeof STAGE_STATUS];

export const BATCH_STATUS = {
  PENDING: "Pending",
  IN_PRODUCTION: "In Production",
  COMPLETED: "Completed",
} as const;

export type BatchStatus = (typeof BATCH_STATUS)[keyof typeof BATCH_STATUS];


