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
import { fileURLToPath } from "url";
import { randomUUID } from "crypto";
import { z } from "zod";
import {
  getDefaultDb as db,
  getDefaultQueries as queries,
  seedDefaultDb as seedIfEmpty,
} from "./db";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const isProd = process.env.NODE_ENV === "production";
const ORIGIN = process.env.ORIGIN ?? "http://localhost:5173";
const PORT = Number(process.env.PORT ?? 3000);
const MAX_UPLOAD_MB = Number(process.env.MAX_UPLOAD_MB ?? 2);

seedIfEmpty();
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
        styleSrc: ["'self'", "'unsafe-inline'"], // inline-стили React
        connectSrc: ["'self'", ORIGIN],
        objectSrc: ["'none'"],
        frameAncestors: ["'none'"],
      },
    },
    hsts: isProd
      ? { maxAge: 31536000, includeSubDomains: true, preload: true }
      : false,
    crossOriginResourcePolicy: { policy: "same-site" },
  }),
);

/* ---------- CORS: только доверенный origin, с credentials ---------- */

app.use(
  cors({
    origin: [ORIGIN],
    methods: ["GET", "POST", "PUT", "DELETE"],
    allowedHeaders: ["Content-Type"],
  }),
);

app.use(express.json({ limit: "20kb" }));
app.use(express.urlencoded({ extended: false, limit: "10kb" }));

/* ---------- Rate limits ---------- */

const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 120, // 120 запросов в минуту на всё API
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

// Экранирование HTML — защита от XSS при сохранении пользовательских строк
function escapeHtml(s: string): string {
  return s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}


/* ---------- Загрузка файлов: белый список типов + лимит размера ---------- */

const uploadsDir = path.join(__dirname, "..", "uploads");
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

const ALLOWED_MIME = new Set(["image/jpeg", "image/png", "image/webp"]);
const upload = multer({
  storage: multer.diskStorage({
    destination: uploadsDir,
    filename: (_req, file, cb) => {
      // Имя генерируем сами — пользовательский ввод не попадает в путь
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
      cb(null, false); // отклоняем без исключения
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
    res.json({ url: `/uploads/${file.filename}` });
  });
});

app.use(
  "/uploads",
  express.static(uploadsDir, { maxAge: "1d", dotfiles: "ignore" }),
);

/* ---------- Авторизация администратора ---------- */

// Токены, выданные после успешного логина (в memory — сбрасываются при рестарте)
const adminTokens = new Set<string>();

function extractToken(req: express.Request): string | null {
  const auth = req.headers.authorization;
  if (auth?.startsWith("Bearer ")) return auth.slice("Bearer ".length);
  const header = req.headers["x-admin-token"];
  if (typeof header === "string" && header.length > 0) return header;
  return null;
}

/** Разрешает мутации каталога только запросам с валидным админ-токеном. */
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

/* ---------- Публичное API: каталог (только чтение) ---------- */

app.get("/api/categories", (_req, res) => {
  res.json(queries.getCategories.all());
});

app.get("/api/flowers", (_req, res) => {
  const rows = queries.getFlowers.all() as Array<Record<string, unknown>>;
  // Данные из БД экранируются на выдаче — клиенту безопасно рендерить как текст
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

app.post("/api/categories", requireAdmin, (req, res) => {
  const parsed = categorySchema.safeParse(req.body);
  if (!parsed.success)
    return res.status(400).json({ error: "Название 1-50 символов" });

  const id = `cat-${randomUUID().slice(0, 8)}`;
  queries.insertCategory.run(id, parsed.data.name);
  res.json({ ok: true, id });
});

app.put("/api/categories/:id", requireAdmin, (req, res) => {
  const parsed = categorySchema.safeParse(req.body);
  if (!parsed.success)
    return res.status(400).json({ error: "Название 1-50 символов" });
  queries.updateCategory.run(parsed.data.name, req.params.id);
  res.json({ ok: true });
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
    d.image, // URL не экранируем — валидируется z.string().url()
    d.description,
    d.care,
  );
  res.json({ ok: true, id });
});

app.put("/api/flowers/:id", requireAdmin, (req, res) => {
  const parsed = flowerSchema.safeParse(req.body);
  if (!parsed.success)
    return res.status(400).json({ error: "Проверьте поля формы" });
  const d = parsed.data;
  queries.updateFlower.run(
    d.name,
    d.categoryId,
    d.price,
    d.image,
    d.description,
    d.care,
    req.params.id,
  );
  res.json({ ok: true });
});

app.delete("/api/flowers/:id", requireAdmin, (req, res) => {
  queries.deleteFlower.run(req.params.id);
  res.json({ ok: true });
});

/* ---------- Отдача статики фронта (прод) ---------- */

if (isProd) {
  const dist = path.join(__dirname, "..", "dist");
  app.use(express.static(dist, { maxAge: "1h" }));
  app.get("*", (_req, res) => res.sendFile(path.join(dist, "index.html")));
}

/* ---------- Общая обработка ошибок: без стека в ответе ---------- */

app.use(
  (
    err: unknown,
    _req: express.Request,
    res: express.Response,
    _next: express.NextFunction,
  ) => {
    if (isProd)
      console.error("API error"); // без деталей в лог, стек не отдаём
    else console.error(err);
    res.status(500).json({ error: "Внутренняя ошибка сервера" });
  },
);

app.listen(PORT, () => {
  console.log(
    `API server on :${PORT} (${isProd ? "production" : "development"})`,
  );
});
