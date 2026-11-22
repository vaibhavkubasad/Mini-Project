import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { prisma } from "../lib/prisma.js";
import { config, UserRole, ROLES } from "../config/index.js";
import { AppError } from "../middleware/errorHandler.js";
import { AuthenticatedUser } from "../middleware/authMiddleware.js";

export class AuthService {
  static async login(username: string, password: string) {
    if (!username || !password) {
      throw new AppError("Username and password are required.", 400);
    }

    const user = await prisma.user.findUnique({
      where: { username },
    });

    if (!user) {
      throw new AppError("Invalid username or password.", 401);
    }

    if (user.status !== "Active") {
      throw new AppError("Your account is currently inactive. Contact your administrator.", 403);
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      throw new AppError("Invalid username or password.", 401);
    }

    const payload: AuthenticatedUser = {
      userId: user.userId,
      username: user.username,
      name: user.name,
      role: user.role as UserRole,
    };

    const token = jwt.sign(payload, config.jwtSecret, {
      expiresIn: "24h",
    });

    return {
      token,
      user: payload,
    };
  }

  static async getProfile(userId: number) {
    const user = await prisma.user.findUnique({
      where: { userId },
      select: {
        userId: true,
        username: true,
        name: true,
        role: true,
        contactNo: true,
        status: true,
      },
    });

    if (!user) {
      throw new AppError("User not found.", 404);
    }

    return user;
  }

  static async checkStatus() {
    const userCount = await prisma.user.count();
    return {
      initialized: userCount > 0,
      userCount,
    };
  }

  static async registerInitial(data: {
    username: string;
    password: string;
    name: string;
    role: UserRole;
    contactNo?: string;
  }) {
    const count = await prisma.user.count();
    if (count > 0) {
      throw new AppError(
        "System already has users initialized. Please sign in or ask an Admin to create accounts.",
        403
      );
    }
    return this.createUser(data);
  }

  static async listUsers() {
    return prisma.user.findMany({
      select: {
        userId: true,
        username: true,
        name: true,
        role: true,
        contactNo: true,
        status: true,
      },
      orderBy: { userId: "asc" },
    });
  }

  static async createUser(data: {
    username: string;
    password: string;
    name: string;
    role: UserRole;
    contactNo?: string;
  }) {
    const existing = await prisma.user.findUnique({
      where: { username: data.username },
    });

    if (existing) {
      throw new AppError(`Username '${data.username}' is already in use.`, 400);
    }

    const hashedPassword = await bcrypt.hash(data.password, 10);

    const user = await prisma.user.create({
      data: {
        username: data.username,
        password: hashedPassword,
        name: data.name,
        role: data.role,
        contactNo: data.contactNo,
        status: "Active",
      },
      select: {
        userId: true,
        username: true,
        name: true,
        role: true,
        contactNo: true,
        status: true,
      },
    });

    return user;
  }

  static async updateUser(
    userId: number,
    data: {
      name?: string;
      role?: string;
      contactNo?: string;
      status?: string;
      password?: string;
    }
  ) {
    const existing = await prisma.user.findUnique({
      where: { userId },
    });

    if (!existing) {
      throw new AppError(`User with ID ${userId} not found.`, 404);
    }

    const updatePayload: any = {};
    if (data.name?.trim()) updatePayload.name = data.name.trim();
    if (data.role?.trim()) updatePayload.role = data.role.trim();
    if (data.contactNo !== undefined) updatePayload.contactNo = data.contactNo?.trim() || null;
    if (data.status?.trim()) updatePayload.status = data.status.trim();
    if (data.password?.trim()) {
      updatePayload.password = await bcrypt.hash(data.password.trim(), 10);
    }

    return prisma.user.update({
      where: { userId },
      data: updatePayload,
      select: {
        userId: true,
        username: true,
        name: true,
        role: true,
        contactNo: true,
        status: true,
      },
    });
  }

  static async deleteUser(userId: number) {
    const existing = await prisma.user.findUnique({
      where: { userId },
    });

    if (!existing) {
      throw new AppError(`User with ID ${userId} not found.`, 404);
    }

    // Toggle status to Inactive or delete if no relations
    try {
      return await prisma.user.delete({
        where: { userId },
        select: {
          userId: true,
          username: true,
          name: true,
        },
      });
    } catch {
      // If user has foreign key records (orders/plans), deactivate instead
      return prisma.user.update({
        where: { userId },
        data: { status: "Inactive" },
        select: {
          userId: true,
          username: true,
          name: true,
          status: true,
        },
      });
    }
  }
}

