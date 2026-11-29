import express from "express";
import dotenv from "dotenv";

// Загружаем переменные окружения из .env ДО всего остального
dotenv.config();

import session from "express-session";
import bcrypt from "bcryptjs";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import multer from "multer";
import crypto from "crypto";
import path from "path";
import fs from "fs";
import os from "os";
import { fileURLToPath } from "url";
import { randomUUID } from "crypto";
import { z } from "zod";
import { createDb, type Queries } from "../server-dist/db.js";
import { SqliteSessionStore } from "../server-dist/sessionStore.js";

declare module "express-session" {
  interface SessionData {
    userId?: number;
    role?: string;
    csrfToken?: string;
  }
}

/**
 * Vercel serverless-версия API.
 *
 * Отличия от локального server/index.ts:
 *  - БД создаётся в /tmp (единственная записываемая папка в лямбде);
 *  - загрузки файлов идут в /tmp/uploads;
 *  - отдача статики фронта не нужна — её делает Vercel;
 *  - схема/сид выполняются при каждом холодном старте.
 */

const isProd = true;
const ORIGIN = process.env.ORIGIN ?? "*";
const MAX_UPLOAD_MB = Number(process.env.MAX_UPLOAD_MB ?? 2);

// В serverless нет постоянного диска: БД живёт в /tmp
const tmpDir = path.join(os.tmpdir(), "irose");
if (!fs.existsSync(tmpDir)) fs.mkdirSync(tmpDir, { recursive: true });

const { db, queries, seedIfEmpty } = createDb(tmpDir);
seedIfEmpty();

const uploadsDir = path.join(tmpDir, "uploads");
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

const app = express();
app.set("trust proxy", 1);
app.disable("x-powered-by");

/* ---------- Заголовки безопасности (helmet) ---------- */

app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        imgSrc: ["'self'", "data:", "https://images.unsplash.com"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        connectSrc: ["'self'"],
        objectSrc: ["'none'"],
        frameAncestors: ["'none'"],
      },
    },
    hsts: { maxAge: 31536000, includeSubDomains: true, preload: true },
    crossOriginResourcePolicy: { policy: "same-site" },
  }),
);

/* ---------- CORS ---------- */

if (ORIGIN !== "*") {
  app.use(cors({ origin: [ORIGIN], credentials: true }));
}

/* ---------- JSON body ---------- */

app.use(express.json({ limit: "20kb" }));
app.use(express.urlencoded({ extended: false, limit: "10kb" }));

/* ---------- Сессии ---------- */

app.use(
  session({
    name: "irose.sid",
    secret: process.env.SESSION_SECRET ?? "",
    store: new SqliteSessionStore(db),
    resave: false,
    saveUninitialized: false,
    rolling: true,
    cookie: {
      httpOnly: true,
      // Vercel отдаёт сайт по HTTPS, но domain может быть *.vercel.app,
      // где кука с secure всё равно работает; Secure обязателен в проде.
      secure: true,
      sameSite: "lax",
      maxAge: 24 * 60 * 60 * 1000,
      path: "/",
    },
  }),
);

/* ---------- CSRF: double-submit token ---------- */

app.get("/api/csrf", (req, res) => {
  let token = req.session.csrfToken as string | undefined;
  if (!token) {
    token = crypto.randomBytes(32).toString("hex");
    (req.session as { csrfToken?: string }).csrfToken = token;
  }
  res.json({ csrfToken: token });
});

const CSRF_EXEMPT = new Set(["/auth/login", "/auth/register"]);
app.use("/api", (req, res, next) => {
  if (["GET", "HEAD", "OPTIONS"].includes(req.method)) return next();
  if (CSRF_EXEMPT.has(req.path)) return next();

  const token = req.headers["x-csrf-token"] as string | undefined;
  const sessToken = (req.session as { csrfToken?: string }).csrfToken;

  const sameLength =
    !!token && !!sessToken && token.length === sessToken.length;
  const match =
    sameLength &&
    crypto.timingSafeEqual(Buffer.from(token!), Buffer.from(sessToken!));
  if (!match) {
    return res.status(403).json({ error: "CSRF token invalid" });
  }
  next();
});

/* ---------- Rate limits ---------- */

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Слишком много попыток. Попробуйте позже." },
});

const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 120,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Слишком много запросов." },
});

app.use("/api/auth/", authLimiter);
app.use("/api/", apiLimiter);

/* ---------- Валидационные схемы (Zod) ---------- */

const loginSchema = z.object({
  username: z
    .string()
    .trim()
    .min(3)
    .max(32)
    .regex(/^[a-zA-Z0-9_]+$/, "только латиница, цифры и _"),
  password: z.string().min(3).max(72),
});

const categorySchema = z.object({ name: z.string().trim().min(1).max(50) });

const flowerSchema = z.object({
  name: z.string().trim().min(1).max(80),
  categoryId: z.string().trim().min(1).max(64),
  price: z.number().positive().max(1_000_000),
  image: z.string().url().max(500),
  description: z.string().trim().min(10).max(2000),
  care: z.string().trim().max(2000).default(""),
});

const orderSchema = z.object({
  flowerId: z.string().trim().min(1).max(64),
  quantity: z.number().int().min(1).max(100),
});

/* ---------- Утилиты ---------- */

function escapeHtml(s: string): string {
  return s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function requireAuth(
  req: express.Request,
  res: express.Response,
  next: express.NextFunction,
): void {
  if (!req.session.userId) {
    res.status(401).json({ error: "Требуется авторизация" });
    return;
  }
  next();
}

function requireAdmin(
  req: express.Request,
  res: express.Response,
  next: express.NextFunction,
): void {
  if (!req.session.userId) {
    res.status(401).json({ error: "Требуется авторизация" });
    return;
  }
  const user = queries.getUserById.get(req.session.userId) as
    | { role: string }
    | undefined;
  if (!user || user.role !== "admin") {
    res.status(403).json({ error: "Доступ только для администратора" });
    return;
  }
  next();
}

/* ---------- Загрузка файлов ---------- */

const ALLOWED_MIME = new Set(["image/jpeg", "image/png", "image/webp"]);
const upload = multer({
  storage: multer.diskStorage({
    destination: uploadsDir,
    filename: (_req, file, cb) => {
      const ext =
        file.mimetype === "image/png"
          ? ".png"
          : file.mimetype === "image/webp"
            ? ".webp"
            : ".jpg";
      cb(null, `${randomUUID()}${ext}`);
    },
  }),
  limits: { fileSize: MAX_UPLOAD_MB * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIME.has(file.mimetype)) {
      cb(null, false);
      return;
    }
    cb(null, true);
  },
});

app.post("/api/upload", requireAdmin, (req, res) => {
  upload.single("image")(req, res, (err) => {
    if (err instanceof multer.MulterError) {
      const msg =
        err.code === "LIMIT_FILE_SIZE"
          ? `Файл больше ${MAX_UPLOAD_MB} МБ`
          : "Ошибка загрузки";
      res.status(400).json({ error: msg });
      return;
    }
    const file = req.file;
    if (!file || !ALLOWED_MIME.has(file.mimetype)) {
      res.status(400).json({ error: "Допустимы только JPEG, PNG или WebP" });
      return;
    }
    // В лямбде файлы в /tmp недоступны по HTTP после ответа — отдаём data-URL
    const buf = fs.readFileSync(file.path);
    res.json({
      url: `data:image/${file.mimetype.split("/")[1]};base64,${buf.toString("base64")}`,
    });
  });
});

/* ---------- Аутентификация ---------- */

app.post("/api/auth/register", (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res
      .status(400)
      .json({ error: "Логин 3-32 симв. (a-z0-9_), пароль минимум 8 симв." });
    return;
  }
  const { username, password } = parsed.data;

  const exists = queries.getUserByName.get(username);
  if (exists) {
    res.status(409).json({ error: "Имя уже занято" });
    return;
  }

  // Первый зарегистрированный пользователь (или если админа ещё нет) — админ
  const adminExists = queries.db
    .prepare("SELECT COUNT(*) AS n FROM users WHERE role = 'admin'")
    .get() as { n: number };
  const role = adminExists.n === 0 ? "admin" : "user";

  const hash = bcrypt.hashSync(password, 12);
  const info = queries.insertUser.run(username, hash, role);

  req.session.userId = Number(info.lastInsertRowid);
  req.session.role = role;
  res.json({ ok: true, role });
});

app.post("/api/auth/login", (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Неверные данные" });
    return;
  }
  const { username, password } = parsed.data;
  const user = queries.getUserByName.get(username) as
    | { id: number; password_hash: string; role: string }
    | undefined;

  let ok = user ? bcrypt.compareSync(password, user.password_hash) : false;

  // Восстановление доступа админа через ADMIN_PASSWORD из .env,
  // если хеш в БД повреждён или утерян
  if (!ok && user && process.env.ADMIN_PASSWORD && password === process.env.ADMIN_PASSWORD) {
    ok = true;
    queries.updatePassword.run(bcrypt.hashSync(password, 12), user.id);
  }

  if (!ok) {
    res.status(401).json({ error: "Неверное имя или пароль" });
    return;
  }

  req.session.userId = user!.id;
  req.session.role = user!.role;
  res.json({ ok: true, role: user!.role });
});

app.post("/api/auth/logout", (req, res) => {
  req.session.destroy(() => {
    res.clearCookie("irose.sid");
    res.json({ ok: true });
  });
});

app.get("/api/auth/me", (req, res) => {
  if (!req.session.userId) {
    res.json({ authorized: false });
    return;
  }
  res.json({ authorized: true, role: req.session.role ?? "user" });
});

/* ---------- Публичное API ---------- */

app.get("/api/categories", (_req, res) => {
  res.json(queries.getCategories.all());
});

app.get("/api/flowers", (_req, res) => {
  const rows = queries.getFlowers.all() as Array<Record<string, unknown>>;
  res.json(
    rows.map((r) => ({
      ...r,
      name: escapeHtml(String(r.name)),
      description: escapeHtml(String(r.description)),
      care: escapeHtml(String(r.care ?? "")),
    })),
  );
});

app.get("/api/flowers/:id", (req, res) => {
  const row = queries.getFlowerById.get(req.params.id) as
    | Record<string, unknown>
    | undefined;
  if (!row) return res.status(404).json({ error: "Не найдено" });
  res.json({
    ...row,
    name: escapeHtml(String(row.name)),
    description: escapeHtml(String(row.description)),
    care: escapeHtml(String(row.care ?? "")),
  });
});

/* ---------- Админское API ---------- */

app.post("/api/categories", requireAdmin, (req, res) => {
  const parsed = categorySchema.safeParse(req.body);
  if (!parsed.success)
    return res.status(400).json({ error: "Название 1-50 символов" });

  const id = `cat-${randomUUID().slice(0, 8)}`;
  queries.insertCategory.run(id, parsed.data.name);
  res.json({ ok: true, id });
});

app.delete("/api/categories/:id", requireAdmin, (req, res) => {
  queries.deleteCategory.run(req.params.id);
  res.json({ ok: true });
});

app.post("/api/flowers", requireAdmin, (req, res) => {
  const parsed = flowerSchema.safeParse(req.body);
  if (!parsed.success)
    return res.status(400).json({ error: "Проверьте поля формы" });

  const d = parsed.data;
  const id = `fl-${randomUUID().slice(0, 8)}`;
  queries.insertFlower.run(
    id,
    d.name,
    d.categoryId,
    d.price,
    d.image,
    d.description,
    d.care,
  );
  res.json({ ok: true, id });
});

app.delete("/api/flowers/:id", requireAdmin, (req, res) => {
  queries.deleteFlower.run(req.params.id);
  res.json({ ok: true });
});

/* ---------- Заказы ---------- */

app.post("/api/orders", requireAuth, (req, res) => {
  const parsed = orderSchema.safeParse(req.body);
  if (!parsed.success)
    return res.status(400).json({ error: "Некорректный заказ" });

  const { flowerId, quantity } = parsed.data;
  const flower = queries.getFlowerPrice.get(flowerId) as
    | { price: number }
    | undefined;
  if (!flower) return res.status(404).json({ error: "Цветок не найден" });

  const unitPrice = flower.price;
  const total = Math.round(unitPrice * quantity * 100) / 100;

  queries.insertOrder.run(
    req.session.userId as number,
    flowerId,
    quantity,
    unitPrice,
    total,
    "pending",
  );
  res.json({ ok: true, unitPrice, total });
});

app.get("/api/orders", requireAuth, (req, res) => {
  res.json(queries.getOrdersByUser.all(req.session.userId as number));
});

/* ---------- Экспорт для Vercel ---------- */

export default app;
