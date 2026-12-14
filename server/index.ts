import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import multer from "multer";
import path from "node:path";
import fs from "node:fs";
import { randomUUID } from "node:crypto";
import {
  getDefaultQueries as queries,
  seedDefaultDb as seedIfEmpty,
} from "./db";
import { loginSchema, registerCatalogRoutes } from "./catalogRoutes";

const isProd = process.env.NODE_ENV === "production";
const ORIGIN = process.env.ORIGIN ?? "http://localhost:5173";
const PORT = Number(process.env.PORT ?? 3000);
const MAX_UPLOAD_MB = Number(process.env.MAX_UPLOAD_MB ?? 2);

seedIfEmpty();
const dbQueries = queries();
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
    allowedHeaders: ["Content-Type", "X-Admin-Token", "Authorization"],
    credentials: true,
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

/* ---------- Загрузка файлов: белый список типов + лимит размера ---------- */

const uploadsDir = path.join(import.meta.dirname, "..", "uploads");
fs.mkdirSync(uploadsDir, { recursive: true });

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

registerCatalogRoutes(app, dbQueries, requireAdmin);

/* ---------- Отдача статики фронта (прод) ---------- */

if (isProd) {
  const dist = path.join(import.meta.dirname, "..", "dist");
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
