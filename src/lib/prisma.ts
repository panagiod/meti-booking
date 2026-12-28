import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { assertSqliteDatabaseUrl } from "@/lib/database-provider";

// eslint-disable-next-line @typescript-eslint/no-require-imports
const { PrismaClient } = require("../generated/prisma/client");

const globalForPrisma = globalThis as unknown as {
  prisma: InstanceType<typeof PrismaClient> | undefined;
};

/**
 * Set pragmas on the adapter's own connection. Never open the database file
 * with another SQLite library in this process: POSIX file locks belong to the
 * process, so closing the second handle drops the first one's locks. Another
 * connection can then delete the live -wal file, and later writes are lost.
 */
class StudioSqliteAdapter extends PrismaBetterSqlite3 {
  async connect() {
    const connection = await super.connect();
    await connection.executeScript(
      "PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;"
    );
    return connection;
  }
}

function createPrismaClient() {
  assertSqliteDatabaseUrl();
  const url = process.env.DATABASE_URL!;
  return new PrismaClient({
    adapter: new StudioSqliteAdapter({ url, timeout: 5000 }),
  });
}

// Next bundles pages and API routes separately, so this module loads more than
// once per process. The global keeps them on one client, in production too.
export const prisma = (globalForPrisma.prisma ??= createPrismaClient());
