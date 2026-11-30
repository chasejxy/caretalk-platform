
import type {
  Request,
  Response,
  NextFunction
} from "express";

import { authService } from "../services/auth.service.js";

export function requireAuth(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const authorization = req.headers.authorization;

  if (!authorization?.startsWith("Bearer ")) {
    res.status(401).json({
      message: "Authentication required"
    });
    return;
  }

  const token = authorization.slice(7);

  const staff = authService.verifyToken(token);

  if (!staff) {
    res.status(401).json({
      message: "Invalid or expired token"
    });
    return;
  }

  res.locals.staff = staff;

  next();
}
