import express from "express";
import dotenv from "dotenv";

// Загружаем переменные окружения из .env ДО всего остального
dotenv.config();

import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import multer from "multer";
import path from "path";
import fs from "fs";
import os from "os";
import { fileURLToPath } from "url";
import { randomUUID } from "crypto";
import { z } from "zod";
import { createDb } from "../server/db";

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
  app.use(cors({ origin: [ORIGIN] }));
}

/* ---------- JSON body ---------- */

app.use(express.json({ limit: "20kb" }));
app.use(express.urlencoded({ extended: false, limit: "10kb" }));


/* ---------- Rate limits ---------- */

const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 120,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Слишком много запросов." },
});

app.use("/api/", apiLimiter);

/* ---------- Валидационные схемы (Zod) ---------- */

const categorySchema = z.object({ name: z.string().trim().min(1).max(50) });

const flowerSchema = z.object({
  name: z.string().trim().min(1).max(80),
  categoryId: z.string().trim().min(1).max(64),
  price: z.number().positive().max(1_000_000),
  image: z.string().url().max(500),
  description: z.string().trim().min(10).max(2000),
  care: z.string().trim().max(2000).default(""),
});

const loginSchema = z.object({
  username: z.string().trim().min(1).max(64),
  password: z.string().min(1).max(128),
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

app.post("/api/upload", (req, res) => {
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

/* ---------- Авторизация администратора ---------- */

app.post("/api/auth/login", (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) return res.status(401).json({ error: "Неверные данные" });

  const expectedUsername = process.env.ADMIN_USER ?? "admin";
  const expectedPassword = process.env.ADMIN_PASSWORD;
  if (
    !expectedPassword ||
    parsed.data.username !== expectedUsername ||
    parsed.data.password !== expectedPassword
  ) {
    return res.status(401).json({ error: "Неверное имя пользователя или пароль" });
  }

  res.json({ token: randomUUID() });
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

/* ---------- API управления каталогом ---------- */

app.post("/api/categories", (req, res) => {
  const parsed = categorySchema.safeParse(req.body);
  if (!parsed.success)
    return res.status(400).json({ error: "Название 1-50 символов" });

  const id = `cat-${randomUUID().slice(0, 8)}`;
  queries.insertCategory.run(id, parsed.data.name);
  res.json({ ok: true, id });
});

app.delete("/api/categories/:id", (req, res) => {
  queries.deleteCategory.run(req.params.id);
  res.json({ ok: true });
});

app.post("/api/flowers", (req, res) => {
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

app.delete("/api/flowers/:id", (req, res) => {
  queries.deleteFlower.run(req.params.id);
  res.json({ ok: true });
});

/* ---------- Экспорт для Vercel ---------- */

export default app;
