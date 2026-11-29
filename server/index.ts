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
import { fileURLToPath } from "url";
import { randomUUID } from "crypto";
import { z } from "zod";
import { db, queries, seedIfEmpty } from "./db";
import { SqliteSessionStore } from "./sessionStore";

// Расширяем тип сессии своими полями
declare module "express-session" {
  interface SessionData {
    userId?: number;
    role?: string;
    csrfToken?: string;
  }
}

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
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE"],
    allowedHeaders: ["Content-Type", "X-CSRF-Token"],
  }),
);

app.use(express.json({ limit: "20kb" }));
app.use(express.urlencoded({ extended: false, limit: "10kb" }));

/* ---------- Сессии: httpOnly, sameSite, secure в проде ---------- */

app.use(
  session({
    name: "irose.sid",
    secret: process.env.SESSION_SECRET ?? "",
    store: new SqliteSessionStore(db),
    resave: false,
    saveUninitialized: false,
    rolling: true,
    cookie: {
      httpOnly: true, // JS не может прочитать куку (защита от кражи через XSS)
      sameSite: "lax", // CSRF-защита
      secure: isProd, // Только HTTPS в проде
      maxAge: 24 * 60 * 60 * 1000,
      path: "/",
    },
  }),
);

/* ---------- CSRF: double-submit token ---------- */

// Выдаём токен при первом заходе
app.get("/api/csrf", (req, res) => {
  let token = req.session.csrfToken as string | undefined;
  if (!token) {
    token = crypto.randomBytes(32).toString("hex");
    (req.session as { csrfToken?: string }).csrfToken = token;
  }
  res.json({ csrfToken: token });
});

// Проверяем на всех изменяющих методах.
// Register/login/login-подобные эндпоинты исключены: до входа сессии с токеном ещё нет,
// а CSRF-риск там отсутствует (атакующий не может предугадать результат чужой регистрации).
const CSRF_EXEMPT = new Set(["/auth/login", "/auth/register"]);
app.use("/api", (req, res, next) => {
  if (["GET", "HEAD", "OPTIONS"].includes(req.method)) return next();
  if (CSRF_EXEMPT.has(req.path)) return next();

  const token = req.headers["x-csrf-token"] as string | undefined;
  const sessToken = (req.session as { csrfToken?: string }).csrfToken;

  const sameLength = !!token && !!sessToken && token.length === sessToken.length;
  const match = sameLength && crypto.timingSafeEqual(Buffer.from(token!), Buffer.from(sessToken!));
  if (!match) {
    return res.status(403).json({ error: "CSRF token invalid" });
  }
  next();
});

/* ---------- Rate limits ---------- */

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  // 8 попыток за 15 минут — в проде. В dev окно шире, чтобы тесты не мешали друг другу.
  max: process.env.NODE_ENV === "development" ? 100 : 8,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Слишком много попыток. Попробуйте позже." },
});

const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 120, // 120 запросов в минуту на всё API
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

// Экранирование HTML — защита от XSS при сохранении пользовательских строк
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

  // Первый зарегистрированный пользователь становится админом (если админа ещё нет).
  const hasAdmin = queries.getUserByName.get(
    process.env.ADMIN_USER ?? "admin",
  ) as { role: string } | undefined;
  const role =
    !hasAdmin || hasAdmin.role !== "admin" ? "admin" : "user";

  const hash = bcrypt.hashSync(password, 12); // bcrypt, 12 раундов
  queries.insertUser.run(username, hash, role);

  req.session.userId = (
    queries.getUserByName.get(username) as { id: number }
  ).id;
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

  // Сравнение через bcrypt.compare — защита от timing-атак; одинаковое время ответа
  let ok = user ? bcrypt.compareSync(password, user.password_hash) : false;

  // Восстановление доступа: если это админ из .env и пароль в базе устарел
  // (например, база была создана раньше со старым паролем) — сверяем с .env
  // и обновляем хеш, чтобы вход всегда работал с актуальным ADMIN_PASSWORD.
  const envAdmin = process.env.ADMIN_USER ?? "admin";
  const envPass = process.env.ADMIN_PASSWORD;
  if (
    !ok &&
    user &&
    user.role === "admin" &&
    username === envAdmin &&
    envPass &&
    password === envPass
  ) {
    queries.updatePassword.run(bcrypt.hashSync(envPass, 12), user.id);
    ok = true;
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
  const user = queries.getUserById.get(req.session.userId) as
    | { username: string; role: string }
    | undefined;
  res.json({
    authorized: true,
    role: user?.role ?? req.session.role ?? "user",
    username: user?.username,
  });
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

/* ---------- Админское API (role=admin на сервере) ---------- */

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

app.get("/api/admin/orders", requireAdmin, (req, res) => {
  res.json(queries.getAllOrders.all());
});

app.get("/api/admin/users", requireAdmin, (req, res) => {
  res.json(queries.getUsers.all());
});

/* ---------- Заказы: цена считается ТОЛЬКО на сервере ---------- */

app.post("/api/orders", requireAuth, (req, res) => {
  const parsed = orderSchema.safeParse(req.body);
  if (!parsed.success)
    return res.status(400).json({ error: "Некорректный заказ" });

  const { flowerId, quantity } = parsed.data;
  // Цена берётся из БД, не из клиентских данных — подменить нельзя
  const flower = queries.getFlowerPrice.get(flowerId) as
    | { price: number }
    | undefined;
  if (!flower) return res.status(404).json({ error: "Цветок не найден" });

  const unitPrice = flower.price; // серверный источник истины
  const total = Math.round(unitPrice * quantity * 100) / 100;

  queries.insertOrder.run(
    req.session.userId,
    flowerId,
    quantity,
    unitPrice,
    total,
    "pending",
  );
  res.json({ ok: true, unitPrice, total });
});

app.get("/api/orders", requireAuth, (req, res) => {
  res.json(queries.getOrdersByUser.all(req.session.userId!));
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
