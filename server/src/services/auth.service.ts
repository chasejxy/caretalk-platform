
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { randomBytes } from "node:crypto";

import { config } from "../config.js";
import { staffRepository } from "../repositories/staff.repository.js";
import type { Staff } from "../models/staff.js";

interface LoginResult {
  token: string;
  staff: Staff;
}

const dummyPasswordHash = bcrypt.hashSync(
  randomBytes(32).toString("hex"),
  12
);

class AuthService {
  async login(
    email: string,
    password: string
  ): Promise<LoginResult | null> {
    const account = staffRepository.findByEmail(email);

    const passwordValid = await bcrypt.compare(
      password,
      account?.passwordHash ?? dummyPasswordHash
    );

    if (!account || !passwordValid) {
      return null;
    }

    const token = jwt.sign(
      {},
      config.jwtSecret,
      {
        subject: account.id,
        expiresIn: config.jwtExpiresIn,
        algorithm: "HS256",
        issuer: "caretalk",
        audience: "caretalk-staff"
      }
    );

    return {
      token,
      staff: {
        id: account.id,
        name: account.name,
        role: account.role
      }
    };
  }

  verifyToken(token: string): Staff | null {
    try {
      const payload = jwt.verify(
        token,
        config.jwtSecret,
        {
          algorithms: ["HS256"],
          issuer: "caretalk",
          audience: "caretalk-staff"
        }
      );

      if (
        typeof payload === "string" ||
        typeof payload.sub !== "string"
      ) {
        return null;
      }

      return staffRepository.findById(payload.sub) ?? null;
    } catch {
      return null;
    }
  }
}

export const authService = new AuthService();
