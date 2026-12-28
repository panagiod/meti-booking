#!/usr/bin/env python3
"""Recover writes that a running app holds only in a deleted SQLite -wal file.

usage: rescue-live-db.py --pid PID --db /path/data.db --out DIR

exit 0  recovered database written to DIR/recovered.db; PID is left frozen
exit 3  nothing to rescue; PID keeps running
exit 1  could not rescue safely; PID keeps running and still holds the data

Prints row counts only. Deploy logs are public.
"""
import argparse
import os
import shutil
import signal
import sqlite3
import sys

TABLES = ("users", "appointments", "sessions")


def orphaned_wals(pid, db):
    found = {}
    target = f"{db}-wal (deleted)"
    fd_dir = f"/proc/{pid}/fd"
    for fd in os.listdir(fd_dir):
        path = f"{fd_dir}/{fd}"
        try:
            if os.readlink(path) == target:
                info = os.stat(path)
                if info.st_size > 0:
                    found[info.st_ino] = path
        except FileNotFoundError:
            continue
    return list(found.values())


def snapshot(db, wal, dest):
    shutil.copyfile(db, dest)
    if wal and os.path.exists(wal):
        shutil.copyfile(wal, f"{dest}-wal")


def inspect(path):
    con = sqlite3.connect(path)
    try:
        if con.execute("PRAGMA integrity_check").fetchone()[0] != "ok":
            raise sqlite3.DatabaseError("integrity check failed")
        if con.execute("PRAGMA foreign_key_check").fetchone():
            raise sqlite3.DatabaseError("foreign key check failed")
        ids = {t: {r[0] for r in con.execute(f"SELECT id FROM {t}")} for t in TABLES}
        active = {
            r[0]
            for r in con.execute("SELECT id FROM appointments WHERE status <> 'CANCELLED'")
        }
        con.execute("PRAGMA wal_checkpoint(TRUNCATE)")
        return ids, active
    finally:
        con.close()


def counts(ids):
    return " ".join(f"{t}={len(ids[t])}" for t in TABLES)


def rescue(pid, db, out):
    wals = orphaned_wals(pid, db)
    if not wals:
        return False
    os.makedirs(out, mode=0o700, exist_ok=True)

    disk = f"{out}/disk.db"
    snapshot(db, f"{db}-wal", disk)
    copies = []
    for n, wal in enumerate(wals):
        copy = f"{out}/live-{n}.db"
        snapshot(db, wal, copy)
        # Opening a copy folds its WAL in, so keep an untouched one as evidence.
        shutil.copyfile(wal, f"{out}/live-{n}.wal.orig")
        copies.append(copy)
    shutil.copyfile(db, f"{out}/disk.db.orig")

    disk_ids, disk_active = inspect(disk)
    print(f"on disk:  {counts(disk_ids)}")
    views = []
    for copy in copies:
        ids, active = inspect(copy)
        print(f"live app: {counts(ids)}")
        views.append((copy, ids, active))

    # An idle connection can hold an older orphan, so take the view that has
    # every booking and client the others have.
    def covers(a, b):
        return a[2] >= b[2] and a[1]["users"] >= b[1]["users"]

    best = [v for v in views if all(covers(v, other) for other in views)]
    if not best:
        raise RuntimeError("live connections disagree; refusing to choose")
    chosen = max(best, key=lambda v: len(v[1]["sessions"]))
    if not chosen[2] >= disk_active:
        raise RuntimeError("the disk has bookings the live app does not; refusing to overwrite")
    os.replace(chosen[0], f"{out}/recovered.db")
    return True


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--pid", type=int, required=True)
    parser.add_argument("--db", required=True)
    parser.add_argument("--out", required=True)
    args = parser.parse_args()
    db = os.path.realpath(args.db)
    os.umask(0o077)

    os.kill(args.pid, signal.SIGSTOP)
    keep_frozen = False
    try:
        keep_frozen = rescue(args.pid, db, args.out)
    except Exception as error:
        print(f"ERROR: live database not rescued: {error}", file=sys.stderr)
        return 1
    finally:
        if not keep_frozen:
            os.kill(args.pid, signal.SIGCONT)
    return 0 if keep_frozen else 3


if __name__ == "__main__":
    sys.exit(main())
