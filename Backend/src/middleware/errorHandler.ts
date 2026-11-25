import { Request, Response, NextFunction } from "express";

export class AppError extends Error {
  public statusCode: number;
  public details?: any;

  constructor(message: string, statusCode = 400, details?: any) {
    super(message);
    this.name = "AppError";
    this.statusCode = statusCode;
    this.details = details;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export function errorHandler(
  err: Error | AppError,
  req: Request,
  res: Response,
  next: NextFunction
): void {
  let statusCode = "statusCode" in err && typeof err.statusCode === "number" ? err.statusCode : 500;
  let message = err.message || "An unexpected internal server error occurred.";
  const details = "details" in err ? (err as AppError).details : undefined;

  // Handle Prisma Known Request Errors with clean, human-friendly messages
  if (err.name === "PrismaClientKnownRequestError") {
    const prismaErr = err as any;
    if (prismaErr.code === "P2002") {
      statusCode = 409;
      const target = Array.isArray(prismaErr.meta?.target)
        ? prismaErr.meta.target.join(", ")
        : prismaErr.meta?.target || "field";
      message = `A record with this ${target} already exists. Please provide a unique value.`;
    } else if (prismaErr.code === "P2003") {
      statusCode = 400;
      message = `Cannot complete this operation because this record is referenced by other active factory data.`;
    } else if (prismaErr.code === "P2025") {
      statusCode = 404;
      message = `The requested record was not found in the factory database.`;
    }
  }

  if (statusCode >= 500) {
    console.error("[ServerError]", err);
  }

  res.status(statusCode).json({
    success: false,
    message, // Root-level message for direct client consumption
    error: {
      message,
      statusCode,
      ...(details ? { details } : {}),
    },
  });
}

