import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import config from "../config/env";
import AppError from "../utils/AppError";
import type { Role } from "../types";

const auth = (...roles: Role[]) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      const authHeader = req.headers.authorization;

      if (!authHeader) {
        throw new AppError(401, "Missing or invalid token");
      }

      const token = authHeader.startsWith("Bearer ")
        ? authHeader.slice(7).trim()
        : authHeader.trim();

      if (!token) {
        throw new AppError(401, "Missing or invalid token");
      }

      const decoded = jwt.verify(token, config.jwt_secret);

      if (typeof decoded === "string" || typeof decoded.id !== "number") {
        throw new AppError(401, "Missing or invalid token");
      }

      req.user = { id: decoded.id, role: decoded.role as Role };

      if (!req.user || !roles.includes(req.user.role)) {
        next(new AppError(403, "Caller is not an organizer"));
        return;
      }
      next();
    } catch (error) {
      if (error instanceof AppError) {
        next(error);
        return;
      }
      next(new AppError(401, "Missing or invalid token"));
    }
  };
};

export default auth;
