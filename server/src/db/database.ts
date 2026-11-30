
import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { resolve } from "node:path";

const dataDirectory = resolve(
  process.env.DATA_DIR || resolve(process.cwd(), "data")
);

mkdirSync(dataDirectory, { recursive: true });

export const db = new DatabaseSync(
  resolve(dataDirectory, "caretalk.db")
);

db.exec("PRAGMA foreign_keys = ON");
db.exec("PRAGMA journal_mode = WAL");
db.exec("PRAGMA busy_timeout = 5000");
