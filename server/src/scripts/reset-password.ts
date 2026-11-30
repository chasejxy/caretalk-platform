
import { input, password } from "@inquirer/prompts";
import bcrypt from "bcryptjs";

import { db } from "../db/database.js";
import { initializeDatabase } from "../db/init.js";
import { staffRepository } from "../repositories/staff.repository.js";

async function resetPassword(): Promise<void> {
  initializeDatabase();

  console.log("\nCareTalk - Staff Password Reset\n");

  const email = await input({
    message: "Staff email address:",
    validate: value =>
      staffRepository.findByEmail(value)
        ? true
        : "Account not found"
  });

  const account = staffRepository.findByEmail(email);

  if (!account) {
    throw new Error("Account not found");
  }

  const newPassword = await password({
    message: "New password:",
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
    message: "Confirm new password:",
    mask: "*",
    validate: value =>
      value === newPassword || "Passwords do not match"
  });

  const passwordHash = await bcrypt.hash(
    newPassword,
    12
  );

  db.prepare(`
    UPDATE staff
    SET password_hash = ?
    WHERE id = ?
  `).run(passwordHash, account.id);

  console.log("\nPassword reset successfully.");
}

resetPassword()
  .catch(error => {
    console.error("Password reset failed:", error.message);
    process.exitCode = 1;
  })
  .finally(() => {
    db.close();
  });
