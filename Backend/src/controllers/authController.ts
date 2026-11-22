import { Request, Response, NextFunction } from "express";
import { AuthService } from "../services/authService.js";

export class AuthController {
  static async login(req: Request, res: Response, next: NextFunction) {
    try {
      const { username, password } = req.body;
      const result = await AuthService.login(username, password);
      res.json({
        success: true,
        message: "Login successful.",
        data: result,
      });
    } catch (error) {
      next(error);
    }
  }

  static async status(req: Request, res: Response, next: NextFunction) {
    try {
      const status = await AuthService.checkStatus();
      res.json({
        success: true,
        data: status,
      });
    } catch (error) {
      next(error);
    }
  }

  static async registerInitial(req: Request, res: Response, next: NextFunction) {
    try {
      const user = await AuthService.registerInitial(req.body);
      res.status(201).json({
        success: true,
        message: "Initial user account created successfully.",
        data: user,
      });
    } catch (error) {
      next(error);
    }
  }

  static async me(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = req.user!.userId;
      const profile = await AuthService.getProfile(userId);
      res.json({
        success: true,
        data: profile,
      });
    } catch (error) {
      next(error);
    }
  }

  static async listUsers(req: Request, res: Response, next: NextFunction) {
    try {
      const users = await AuthService.listUsers();
      res.json({
        success: true,
        data: users,
      });
    } catch (error) {
      next(error);
    }
  }

  static async createUser(req: Request, res: Response, next: NextFunction) {
    try {
      const user = await AuthService.createUser(req.body);
      res.status(201).json({
        success: true,
        message: "User account created successfully.",
        data: user,
      });
    } catch (error) {
      next(error);
    }
  }

  static async updateUser(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = parseInt(String(req.params.id), 10);
      const user = await AuthService.updateUser(userId, req.body);
      res.json({
        success: true,
        message: "User account updated successfully.",
        data: user,
      });
    } catch (error) {
      next(error);
    }
  }

  static async deleteUser(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = parseInt(String(req.params.id), 10);
      const result = await AuthService.deleteUser(userId);
      res.json({
        success: true,
        message: "User account deleted/deactivated successfully.",
        data: result,
      });
    } catch (error) {
      next(error);
    }
  }
}

