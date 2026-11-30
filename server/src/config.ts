
import "dotenv/config";

const jwtSecret = process.env.JWT_SECRET;

if (!jwtSecret || jwtSecret.length < 32) {
  throw new Error(
    "JWT_SECRET must contain at least 32 characters"
  );
}

export const config = {
  port: Number(process.env.PORT ?? 3000),
  clientUrl:
    process.env.CLIENT_URL ?? "http://localhost:5173",
  jwtSecret,
  jwtExpiresIn: "8h" as const
};
