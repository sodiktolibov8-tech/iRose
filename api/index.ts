import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import multer from "multer";
import path from "node:path";
import fs from "node:fs";
import os from "node:os";
import { randomUUID } from "node:crypto";
import { createDb } from "../server/db";
import {
  loginSchema,
  registerCatalogRoutes,
} from "../server/catalogRoutes";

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

const { queries, seedIfEmpty } = createDb(tmpDir);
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
  app.use(
    cors({
      origin: [ORIGIN],
      methods: ["GET", "POST", "PUT", "DELETE"],
      allowedHeaders: ["Content-Type", "X-Admin-Token"],
      credentials: true,
    }),
  );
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

/* ---------- Авторизация администратора ---------- */

const adminTokens = new Set<string>();

function extractToken(req: express.Request): string | null {
  const auth = req.headers.authorization;
  if (auth?.startsWith("Bearer ")) return auth.slice("Bearer ".length);
  const header = req.headers["x-admin-token"];
  return typeof header === "string" && header.length > 0 ? header : null;
}

function requireAdmin(
  req: express.Request,
  res: express.Response,
  next: express.NextFunction,
): void {
  const token = extractToken(req);
  if (!token || !adminTokens.has(token)) {
    res.status(401).json({ error: "Требуется авторизация администратора" });
    return;
  }
  next();
}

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

  const token = randomUUID();
  adminTokens.add(token);
  res.json({ token });
});

registerCatalogRoutes(app, queries, requireAdmin);

/* ---------- Экспорт для Vercel ---------- */

export default app;
