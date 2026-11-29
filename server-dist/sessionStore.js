import session from "express-session";
/** Хранилище сессий в SQLite через better-sqlite3 (без уязвимого sqlite3). */
export class SqliteSessionStore extends session.Store {
    timer;
    db;
    constructor(db) {
        super();
        this.db = db;
        this.db.prepare("DELETE FROM sessions WHERE expired < datetime('now')").run();
        this.timer = setInterval(() => {
            try {
                this.db.prepare("DELETE FROM sessions WHERE expired < datetime('now')").run();
            }
            catch {
                /* ignore */
            }
        }, 60 * 60 * 1000);
        this.timer.unref();
    }
    get(sid, cb) {
        try {
            const row = this.db
                .prepare("SELECT sess FROM sessions WHERE sid = ? AND expired >= datetime('now')")
                .get(sid);
            if (!row)
                return cb(null, null);
            cb(null, JSON.parse(row.sess));
        }
        catch (e) {
            cb(e);
        }
    }
    set(sid, sess, cb) {
        try {
            const json = JSON.stringify(sess);
            this.db.prepare(`
        INSERT INTO sessions (sid, sess, expired) VALUES (?, ?, datetime('now', '+1 day'))
        ON CONFLICT(sid) DO UPDATE SET sess = excluded.sess, expired = datetime('now', '+1 day')
      `).run(sid, json);
            cb?.();
        }
        catch (e) {
            cb?.(e);
        }
    }
    destroy(sid, cb) {
        try {
            this.db.prepare("DELETE FROM sessions WHERE sid = ?").run(sid);
            cb?.();
        }
        catch (e) {
            cb?.(e);
        }
    }
    // Остальные методы Store: экспресс использует их опционально
    touch(sid, _sess, cb) {
        try {
            this.db.prepare(`
        UPDATE sessions SET expired = datetime('now', '+1 day') WHERE sid = ?
      `).run(sid);
            cb?.();
        }
        catch (e) {
            cb?.(e);
        }
    }
    all(cb) {
        try {
            const rows = this.db.prepare("SELECT sid, sess FROM sessions").all();
            const map = {};
            for (const r of rows)
                map[r.sid] = JSON.parse(r.sess);
            cb(null, map);
        }
        catch (e) {
            cb(e);
        }
    }
    clear(cb) {
        try {
            this.db.prepare("DELETE FROM sessions").run();
            cb?.();
        }
        catch (e) {
            cb?.(e);
        }
    }
    length(cb) {
        try {
            cb(null, this.db.prepare("SELECT COUNT(*) AS n FROM sessions").get().n);
        }
        catch (e) {
            cb(e);
        }
    }
}
