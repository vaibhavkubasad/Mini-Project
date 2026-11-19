import app from "./app.js";
import { config } from "./config/index.js";
import { prisma } from "./lib/prisma.js";

const server = app.listen(config.port, () => {
  console.log(`=======================================================`);
  console.log(`🧵 GARMENT MANUFACTURING SYSTEM (GMS) - BACKEND API`);
  console.log(`🚀 Server running on: http://localhost:${config.port}`);
  console.log(`🩺 Health check:      http://localhost:${config.port}/api/health`);
  console.log(`📦 Phase 1:           Procurement to Production Plan Ready`);
  console.log(`=======================================================`);
});

// Graceful shutdown
const shutdown = async () => {
  console.log("\nShutting down server gracefully...");
  server.close(async () => {
    await prisma.$disconnect();
    console.log("Database disconnected. Server closed.");
    process.exit(0);
  });
};

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

