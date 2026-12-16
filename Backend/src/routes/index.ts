
import { Router } from "express";
import authRoutes from "./authRoutes.js";
import supplierRoutes from "./supplierRoutes.js";
import rawMaterialRoutes from "./rawMaterialRoutes.js";
import productRoutes from "./productRoutes.js";
import materialOrderRoutes from "./materialOrderRoutes.js";
import productionPlanRoutes from "./productionPlanRoutes.js";
import batchRoutes from "./batchRoutes.js";
import stageRoutes from "./stageRoutes.js";
import qcRoutes from "./qcRoutes.js";
import salesRoutes from "./salesRoutes.js";
import healthRoutes from "./healthRoutes.js";

const apiRouter = Router();

apiRouter.use("/auth", authRoutes);
apiRouter.use("/suppliers", supplierRoutes);
apiRouter.use("/raw-materials", rawMaterialRoutes);
apiRouter.use("/products", productRoutes);
apiRouter.use("/material-orders", materialOrderRoutes);
apiRouter.use("/production-plans", productionPlanRoutes);
apiRouter.use("/batches", batchRoutes);
apiRouter.use("/stages", stageRoutes);
apiRouter.use("/qc", qcRoutes);
apiRouter.use("/sales", salesRoutes);
apiRouter.use("/", healthRoutes);

export default apiRouter;
