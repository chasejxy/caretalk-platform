
import { input, password, select } from "@inquirer/prompts";
import bcrypt from "bcryptjs";

import { initializeDatabase } from "../db/init.js";
import { staffRepository } from "../repositories/staff.repository.js";
import { db } from "../db/database.js";

async function createUser(): Promise<void> {
  initializeDatabase();

  console.log("\nCareTalk - Staff Account Provisioning\n");

  const name = await input({
    message: "Full name:",
    validate: value =>
      value.trim().length > 0 || "Name is required"
  });

  const email = await input({
    message: "Email address:",
    validate: value => {
      const normalized = value.trim().toLowerCase();

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) {
        return "Please enter a valid email address";
      }

      if (staffRepository.findByEmail(normalized)) {
        return "An account with this email already exists";
      }

      return true;
    }
  });

  const role = await select({
    message: "Staff role:",
    choices: [
      { name: "Nurse", value: "Nurse" },
      { name: "Care Assistant", value: "Care Assistant" },
      { name: "Doctor", value: "Doctor" }
    ]
  });

  const plainPassword = await password({
    message: "Password:",
    mask: "*",
    validate: value => {
      if (value.length < 12) {
        return "Password must contain at least 12 characters";
      }

      if (Buffer.byteLength(value, "utf8") > 72) {
        return "Password exceeds bcrypt's 72-byte limit";
      }

      return true;
    }
  });

  await password({
    message: "Confirm password:",
    mask: "*",
    validate: value =>
      value === plainPassword || "Passwords do not match"
  });

  const passwordHash = await bcrypt.hash(
    plainPassword,
    12
  );

  const staff = staffRepository.create({
    name: name.trim(),
    email: email.trim().toLowerCase(),
    passwordHash,
    role
  });

  console.log("\nStaff account created successfully.");
  console.log(`ID: ${staff.id}`);
  console.log(`Name: ${staff.name}`);
  console.log(`Role: ${staff.role}`);
}

createUser()
  .catch(error => {
    console.error("Account creation failed:", error.message);
    process.exitCode = 1;
  })
  .finally(() => {
    db.close();
  });
