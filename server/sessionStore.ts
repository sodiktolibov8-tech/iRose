import session from "express-session";
import type { SessionData } from "express-session";
import type Database from "better-sqlite3";

type GetCb = (err: unknown, session?: SessionData | null) => void;
type AnyCb = (err?: unknown) => void;

/** Хранилище сессий в SQLite через better-sqlite3 (без уязвимого sqlite3). */
export class SqliteSessionStore extends session.Store {
  private timer?: NodeJS.Timeout;
  private db: Database.Database;

  constructor(db: Database.Database) {
    super();
    this.db = db;
    this.db.prepare("DELETE FROM sessions WHERE expired < datetime('now')").run();
    this.timer = setInterval(
      () => {
        try {
          this.db.prepare(
            "DELETE FROM sessions WHERE expired < datetime('now')",
          ).run();
        } catch {
          /* ignore */
        }
      },
      60 * 60 * 1000,
    );
    this.timer.unref();
  }

  get(sid: string, cb: GetCb): void {
    try {
      const row = this.db
        .prepare(
          "SELECT sess FROM sessions WHERE sid = ? AND expired >= datetime('now')",
        )
        .get(sid) as { sess: string } | undefined;
      if (!row) return cb(null, null);
      cb(null, JSON.parse(row.sess) as SessionData);
    } catch (e) {
      cb(e);
    }
  }

  set(sid: string, sess: SessionData, cb?: AnyCb): void {
    try {
      const json = JSON.stringify(sess);
      this.db.prepare(
        `
        INSERT INTO sessions (sid, sess, expired) VALUES (?, ?, datetime('now', '+1 day'))
        ON CONFLICT(sid) DO UPDATE SET sess = excluded.sess, expired = datetime('now', '+1 day')
      `,
      ).run(sid, json);
      cb?.();
    } catch (e) {
      cb?.(e);
    }
  }

  destroy(sid: string, cb?: AnyCb): void {
    try {
      this.db.prepare("DELETE FROM sessions WHERE sid = ?").run(sid);
      cb?.();
    } catch (e) {
      cb?.(e);
    }
  }

  // Остальные методы Store: экспресс использует их опционально
  touch(sid: string, _sess: SessionData, cb?: AnyCb): void {
    try {
      this.db.prepare(
        `
        UPDATE sessions SET expired = datetime('now', '+1 day') WHERE sid = ?
      `,
      ).run(sid);
      cb?.();
    } catch (e) {
      cb?.(e);
    }
  }

  all(
    cb: (err: unknown, obj?: SessionData[] | Record<string, SessionData> | null) => void,
  ): void {
    try {
      const rows = this.db.prepare("SELECT sid, sess FROM sessions").all() as Array<{
        sid: string;
        sess: string;
      }>;
      const map: Record<string, SessionData> = {};
      for (const r of rows) map[r.sid] = JSON.parse(r.sess) as SessionData;
      cb(null, map);
    } catch (e) {
      cb(e);
    }
  }

  clear(cb?: AnyCb): void {
    try {
      this.db.prepare("DELETE FROM sessions").run();
      cb?.();
    } catch (e) {
      cb?.(e);
    }
  }

  length(cb: (err: unknown, n?: number) => void): void {
    try {
      cb(
        null,
        (
          this.db.prepare("SELECT COUNT(*) AS n FROM sessions").get() as {
            n: number;
          }
        ).n,
      );
    } catch (e) {
      cb(e);
    }
  }
}
