import express from "express";
import cors from "cors";
import apiRouter from "./routes/index.js";
import { errorHandler } from "./middleware/errorHandler.js";

const app = express();

// Global Middlewares
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Root health check
app.get("/", (req, res) => {
  res.json({
    name: "Garment Manufacturing System API",
    version: "1.0.0",
    phase: "Phase 1: General Manager Procurement & Production Planning",
    healthCheck: "/api/health",
  });
});

// Direct health endpoint
app.get("/health", (req, res, next) => {
  req.url = "/api/health";
  apiRouter(req, res, next);
});

// Mount API routes
app.use("/api", apiRouter);

// Centralized error handling
app.use(errorHandler);

export default app;

