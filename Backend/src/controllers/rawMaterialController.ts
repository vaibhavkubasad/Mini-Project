import { Request, Response, NextFunction } from "express";
import { RawMaterialService } from "../services/rawMaterialService.js";

export class RawMaterialController {
  static async listRawMaterials(req: Request, res: Response, next: NextFunction) {
    try {
      const materials = await RawMaterialService.listRawMaterials();
      res.json({
        success: true,
        count: materials.length,
        data: materials,
      });
    } catch (error) {
      next(error);
    }
  }

  static async createRawMaterial(req: Request, res: Response, next: NextFunction) {
    try {
      const material = await RawMaterialService.createRawMaterial(req.body);
      res.status(201).json({
        success: true,
        data: material,
        message: `Raw material '${material.materialName}' created successfully.`,
      });
    } catch (error) {
      next(error);
    }
  }

  static async getRawMaterialById(req: Request, res: Response, next: NextFunction) {
    try {
      const materialId = parseInt(String(req.params.id), 10);
      const material = await RawMaterialService.getRawMaterialById(materialId);
      res.json({
        success: true,
        data: material,
      });
    } catch (error) {
      next(error);
    }
  }

  static async deleteRawMaterial(req: Request, res: Response, next: NextFunction) {
    try {
      const materialId = parseInt(String(req.params.id), 10);
      const material = await RawMaterialService.deleteRawMaterial(materialId);
      res.json({
        success: true,
        data: material,
        message: `Raw material '${material.materialName}' deleted successfully.`,
      });
    } catch (error) {
      next(error);
    }
  }

  static async getStock(req: Request, res: Response, next: NextFunction) {
    try {
      const stock = await RawMaterialService.getStockSummary();
      res.json({
        success: true,
        count: stock.length,
        data: stock,
      });
    } catch (error) {
      next(error);
    }
  }
}
