import { execFileSync, spawn, spawnSync, type ChildProcess } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

const root = resolve(__dirname, "../..");
const require = createRequire(import.meta.url);

let dir: string;
let db: string;
let child: ChildProcess | undefined;

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), "meti-sqlite-"));
  db = join(dir, "data.db");
});

afterEach(() => {
  child?.kill("SIGKILL");
  child = undefined;
  rmSync(dir, { recursive: true, force: true });
});

function readFromOtherProcess(sql: string) {
  return execFileSync(
    "python3",
    ["-c", "import sqlite3,sys;c=sqlite3.connect(sys.argv[1]);print(c.execute(sys.argv[2]).fetchone()[0]);c.close()", db, sql],
    { encoding: "utf8" }
  ).trim();
}

// Loads src/lib/prisma twice, as the page and API bundles do in production.
const TWO_BUNDLES = `
const { execFileSync } = require("node:child_process");
const load = () => {
  const id = require.resolve("./src/lib/prisma.ts");
  delete require.cache[id];
  return require(id).prisma;
};
const fromOutside = (sql) => execFileSync("python3", ["-c",
  "import sqlite3,sys;c=sqlite3.connect(sys.argv[1]);print(c.execute(sys.argv[2]).fetchone()[0]);c.close()",
  process.env.DATABASE_URL.slice(5), sql], { encoding: "utf8" }).trim();
(async () => {
  const api = load();
  await api.$executeRawUnsafe("CREATE TABLE t (v TEXT)");
  const page = load();
  await page.$queryRawUnsafe("SELECT * FROM t");
  fromOutside("SELECT count(*) FROM t");
  await api.$executeRawUnsafe("INSERT INTO t VALUES ('booking')");
  const seen = await page.$queryRawUnsafe("SELECT v FROM t").catch((e) => String(e.message));
  console.log("RESULT" + JSON.stringify({
    page: seen, outside: fromOutside("SELECT count(*) FROM t"), mode: fromOutside("PRAGMA journal_mode"),
  }));
  process.exit(0);
})();
`;

describe("production database client", () => {
  it("keeps pages, API routes and other processes on the same data", () => {
    const run = spawnSync(join(root, "node_modules/.bin/tsx"), ["-e", TWO_BUNDLES], {
      cwd: root,
      encoding: "utf8",
      env: { ...process.env, NODE_ENV: "production", DATABASE_URL: `file:${db}` },
    });
    const line = run.stdout.split("\n").find((l) => l.startsWith("RESULT"));
    expect(line, run.stderr).toBeDefined();
    expect(JSON.parse(line!.slice("RESULT".length))).toEqual({
      page: [{ v: "booking" }],
      outside: "1",
      mode: "wal",
    });
  }, 30_000);

  it("resolves one better-sqlite3 for the app and the Prisma adapter", () => {
    const adapter = createRequire(require.resolve("@prisma/adapter-better-sqlite3"));
    expect(adapter.resolve("better-sqlite3")).toBe(require.resolve("better-sqlite3"));
  });
});

const HOLDER = `
const Database = require("better-sqlite3");
const fs = require("fs");
const [path, orphan] = process.argv.slice(1);
const db = new Database(path);
db.pragma("journal_mode = WAL");
db.exec("CREATE TABLE users(id TEXT PRIMARY KEY); CREATE TABLE sessions(id TEXT PRIMARY KEY); CREATE TABLE appointments(id TEXT PRIMARY KEY, status TEXT); INSERT INTO users VALUES('u1'); INSERT INTO appointments VALUES('a1','CONFIRMED')");
db.pragma("wal_checkpoint(TRUNCATE)");
if (orphan === "1") { fs.rmSync(path + "-wal"); fs.rmSync(path + "-shm"); }
db.exec("INSERT INTO users VALUES('u2'); INSERT INTO appointments VALUES('a2','CONFIRMED')");
console.log("ready");
setInterval(() => {}, 1000);
`;

async function startApp(orphan: boolean) {
  child = spawn(process.execPath, ["-e", HOLDER, db, orphan ? "1" : "0"], { cwd: root });
  await new Promise<void>((done, fail) => {
    child!.stdout!.once("data", () => done());
    child!.once("exit", () => fail(new Error("holder exited")));
  });
  return child.pid!;
}

function rescue(pid: number) {
  return spawnSync(
    "python3",
    [join(root, "deploy/rescue-live-db.py"), "--pid", String(pid), "--db", db, "--out", join(dir, "out")],
    { encoding: "utf8" }
  );
}

const state = (pid: number) => readFileSync(`/proc/${pid}/stat`, "utf8").split(") ")[1][0];

describe.runIf(process.platform === "linux")("rescue before a deploy restart", () => {
  it("recovers bookings held only in a deleted WAL", async () => {
    const pid = await startApp(true);
    expect(readFromOtherProcess("SELECT count(*) FROM appointments")).toBe("1");

    const result = rescue(pid);

    expect(result.status, result.stderr).toBe(0);
    expect(state(pid)).toBe("T");
    db = join(dir, "out/recovered.db");
    expect(readFromOtherProcess("SELECT group_concat(id) FROM appointments")).toBe("a1,a2");
  });

  it("leaves a healthy app running", async () => {
    const pid = await startApp(false);
    expect(rescue(pid).status).toBe(3);
    expect(state(pid)).not.toBe("T");
  });

  it("refuses when the disk has a booking the app does not", async () => {
    const pid = await startApp(true);
    execFileSync("python3", ["-c", "import sqlite3,sys;c=sqlite3.connect(sys.argv[1]);c.execute(\"insert into appointments values('a9','CONFIRMED')\");c.commit();c.close()", db]);

    const result = rescue(pid);

    expect(result.status).toBe(1);
    expect(state(pid)).not.toBe("T");
  });
});
