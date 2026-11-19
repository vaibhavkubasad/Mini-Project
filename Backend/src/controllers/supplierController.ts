import { Request, Response, NextFunction } from "express";
import { SupplierService } from "../services/supplierService.js";

export class SupplierController {
  static async listSuppliers(req: Request, res: Response, next: NextFunction) {
    try {
      const suppliers = await SupplierService.listSuppliers();
      res.json({
        success: true,
        count: suppliers.length,
        data: suppliers,
      });
    } catch (error) {
      next(error);
    }
  }

  static async getSupplierById(req: Request, res: Response, next: NextFunction) {
    try {
      const supplierId = parseInt(String(req.params.id), 10);
      const supplier = await SupplierService.getSupplierById(supplierId);
      res.json({
        success: true,
        data: supplier,
      });
    } catch (error) {
      next(error);
    }
  }

  static async createSupplier(req: Request, res: Response, next: NextFunction) {
    try {
      const supplier = await SupplierService.createSupplier(req.body);
      res.status(201).json({
        success: true,
        message: "Supplier registered successfully.",
        data: supplier,
      });
    } catch (error) {
      next(error);
    }
  }
}
