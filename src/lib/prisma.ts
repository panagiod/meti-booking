import Database from "better-sqlite3";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { assertSqliteDatabaseUrl } from "@/lib/database-provider";

// eslint-disable-next-line @typescript-eslint/no-require-imports
const { PrismaClient } = require("@/generated/prisma/client");

const globalForPrisma = globalThis as unknown as {
  prisma: InstanceType<typeof PrismaClient> | undefined;
};

function sqliteFilePath(url: string): string | null {
  const path = url.slice("file:".length);
  if (!path || path === ":memory:") return null;
  return path;
}

function enableSqliteWal(url: string) {
  const path = sqliteFilePath(url);
  if (!path) return;
  const db = new Database(path, { fileMustExist: false });
  try {
    db.pragma("journal_mode = WAL");
  } finally {
    db.close();
  }
}

function createPrismaClient() {
  assertSqliteDatabaseUrl();
  const url = process.env.DATABASE_URL!;
  enableSqliteWal(url);
  const adapter = new PrismaBetterSqlite3({ url, timeout: 5000 });
  const client = new PrismaClient({ adapter });
  void client
    .$executeRawUnsafe("PRAGMA foreign_keys = ON")
    .catch((error: unknown) => {
      console.error("Could not enable SQLite foreign keys:", error);
    });
  return client;
}

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
