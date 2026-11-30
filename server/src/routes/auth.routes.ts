
import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { authService } from "../services/auth.service.js";

const router = Router();

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  message: {
    message: "Too many login attempts. Please try again later."
  }
});

router.post("/login", loginLimiter, async (req, res) => {
  const { email, password } = req.body ?? {};

  if (
    typeof email !== "string" ||
    typeof password !== "string" ||
    !email.trim() ||
    email.length > 254 ||
    password.length === 0 ||
    Buffer.byteLength(password, "utf8") > 72
  ) {
    res.status(400).json({
      message: "Invalid login request"
    });
    return;
  }

  try {
    const result = await authService.login(email, password);

    if (!result) {
      res.status(401).json({
        message: "Invalid email or password"
      });
      return;
    }

    res.setHeader("Cache-Control", "no-store");
    res.json(result);
  } catch {
    res.status(500).json({
      message: "Unable to complete login"
    });
  }
});

export default router;
