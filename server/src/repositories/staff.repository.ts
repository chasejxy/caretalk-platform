
import { randomUUID } from "node:crypto";
import { db } from "../db/database.js";
import type { Staff } from "../models/staff.js";

export interface StaffAccount extends Staff {
  email: string;
  passwordHash: string;
}

export interface CreateStaffInput {
  name: string;
  email: string;
  passwordHash: string;
  role: string;
}

class StaffRepository {
  findAll(): Staff[] {
    return db.prepare(`
      SELECT id, name, role
      FROM staff
      ORDER BY name
    `).all() as unknown as Staff[];
  }

  findById(id: string): Staff | undefined {
    return db.prepare(`
      SELECT id, name, role
      FROM staff
      WHERE id = ?
    `).get(id) as unknown as Staff | undefined;
  }

  findByEmail(email: string): StaffAccount | undefined {
    return db.prepare(`
      SELECT
        id,
        name,
        email,
        password_hash AS passwordHash,
        role
      FROM staff
      WHERE email = ?
    `).get(
      email.trim().toLowerCase()
    ) as unknown as StaffAccount | undefined;
  }

  create(input: CreateStaffInput): Staff {
    const id = randomUUID();

    db.prepare(`
      INSERT INTO staff (
        id, name, email, password_hash, role
      )
      VALUES (?, ?, ?, ?, ?)
    `).run(
      id,
      input.name,
      input.email.trim().toLowerCase(),
      input.passwordHash,
      input.role
    );

    return {
      id,
      name: input.name,
      role: input.role
    };
  }
}

export const staffRepository = new StaffRepository();
