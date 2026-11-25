import { Request, Response, NextFunction } from "express";
import { ProductService } from "../services/productService.js";

export class ProductController {
  static async listProducts(req: Request, res: Response, next: NextFunction) {
    try {
      const products = await ProductService.listProducts();
      res.json({
        success: true,
        count: products.length,
        data: products,
      });
    } catch (error) {
      next(error);
    }
  }

  static async getProductById(req: Request, res: Response, next: NextFunction) {
    try {
      const productId = parseInt(String(req.params.id), 10);
      const product = await ProductService.getProductById(productId);
      res.json({
        success: true,
        data: product,
      });
    } catch (error) {
      next(error);
    }
  }

  static async createProduct(req: Request, res: Response, next: NextFunction) {
    try {
      const product = await ProductService.createProduct(req.body);
      res.status(201).json({
        success: true,
        data: product,
        message: `Product '${product.productName}' created successfully.`,
      });
    } catch (error) {
      next(error);
    }
  }

  static async deleteProduct(req: Request, res: Response, next: NextFunction) {
    try {
      const productId = parseInt(String(req.params.id), 10);
      const product = await ProductService.deleteProduct(productId);
      res.json({
        success: true,
        data: product,
        message: `Product '${product.productName}' deleted successfully.`,
      });
    } catch (error) {
      next(error);
    }
  }
}
