import session from "express-session";
import type { SessionData } from "express-session";
import type Database from "better-sqlite3";

type GetCb = (err: unknown, session?: SessionData | null) => void;
type AnyCb = (err?: unknown) => void;

/** TTL по умолчанию, если в сессии нет cookie.expires/maxAge (в секундах). */
const DEFAULT_TTL_SECONDS = 24 * 60 * 60;

function computeExpiry(sess: SessionData): string {
  const cookieExpires = sess.cookie?.expires;
  if (cookieExpires instanceof Date && !Number.isNaN(cookieExpires.getTime())) {
    return `datetime('${cookieExpires.toISOString().slice(0, 19).replace("T", " ")}')`;
  }
  const maxAge = sess.cookie?.maxAge;
  const ttlSeconds =
    typeof maxAge === "number" && Number.isFinite(maxAge) && maxAge > 0
      ? Math.floor(maxAge / 1000)
      : DEFAULT_TTL_SECONDS;
  return `datetime('now', '+${ttlSeconds} seconds')`;
}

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
      const expiredSql = computeExpiry(sess);
      this.db.prepare(
        `
        INSERT INTO sessions (sid, sess, expired) VALUES (?, ?, ${expiredSql})
        ON CONFLICT(sid) DO UPDATE SET sess = excluded.sess, expired = ${expiredSql}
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
        `UPDATE sessions SET expired = ${computeExpiry(_sess)} WHERE sid = ?`,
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
