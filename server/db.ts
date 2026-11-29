import Database from "better-sqlite3";
import bcrypt from "bcryptjs";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataDir = process.env.IROSE_DATA_DIR
  ? process.env.IROSE_DATA_DIR
  : path.join(__dirname, "..", "data");

/* ---------- Схема (применяется к любому экземпляру БД) ---------- */

const SCHEMA_SQL = `
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'user',
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS categories (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS flowers (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    category_id TEXT NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
    price REAL NOT NULL CHECK (price > 0),
    image TEXT NOT NULL,
    description TEXT NOT NULL,
    care TEXT NOT NULL DEFAULT ''
  );

  CREATE TABLE IF NOT EXISTS sessions (
    sid TEXT PRIMARY KEY,
    sess TEXT NOT NULL,
    expired TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id),
    flower_id TEXT NOT NULL REFERENCES flowers(id),
    quantity INTEGER NOT NULL CHECK (quantity > 0 AND quantity <= 100),
    unit_price REAL NOT NULL CHECK (unit_price > 0),
    total REAL NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending',
    created_at TEXT DEFAULT (datetime('now'))
  );
`;

function buildSchema(d: Database.Database): void {
  d.exec(SCHEMA_SQL);
}

/* ---------- Сиды ---------- */

const seedFlowerData = [
  ["fl-red-rose", "Роза красная «Grand Prix»", "cat-roses", 350, "https://images.unsplash.com/photo-1494972308805-463bc619d34e?w=800", "Классическая красная роза с крупным бутоном и бархатными лепестками. Символ страсти и любви, идеальна для романтических поводов.", "Подрезать стебли под углом, менять воду каждые 2 дня, держать в прохладе."],
  ["fl-white-rose", "Роза белая «Avalanche»", "cat-roses", 320, "https://images.unsplash.com/photo-1495231916356-a86217efff12?w=800", "Элегантная белая роза с плотным бутоном. Часто используется в свадебных букетах и нежных композициях.", "Свежая вода, удаление нижних листьев, избегать прямого солнца."],
  ["fl-tulip-orange", "Тюльпан оранжевый «Bloom Tech»", "cat-tulips", 90, "https://images.unsplash.com/photo-1747227824874-552f24ea17bf?w=800", "Яркий оранжевый тюльпан с крепким стеблем. Весеннее настроение и символ радости.", "Ставить в холодную воду, стебли продолжают расти — подрезать при необходимости."],
  ["fl-tulip-pink", "Тюльпан розовый «Mystic van Eijk»", "cat-tulips", 95, "https://images.unsplash.com/photo-1520763185298-1b434c919102?w=800", "Нежный розовый тюльпан с крупным бутоном и лёгким ароматом. Отлично смотрится в массовых посадках букета.", "Холодная вода, прохладное место, вода по мере испарения."],
  ["fl-peony-pink", "Пион розовый «Sarah Bernhardt»", "cat-peony", 480, "https://images.unsplash.com/photo-1782231472585-43845cd1ba8c?w=800", "Пышный махровый пион с нежно-розовыми лепестками и пьянящим ароматом. Один из самых популярных пионов в мире.", "Раскрыть бутон: подрезать стебель и поставить в тёплую воду на пару часов."],
  ["fl-orchid-white", "Орхидея белая «Phalaenopsis»", "cat-orchid", 1200, "https://images.unsplash.com/photo-1636075802683-64fc84a0dd81?w=800", "Грациозная фаленопсис в горшке. Цветёт до нескольких месяцев, неприхотлива в уходе.", "Полив раз в неделю, рассеянный свет, не переувлажнять корни."],
];

function seedInto(d: Database.Database): void {
  const catCount = (
    d.prepare("SELECT COUNT(*) AS n FROM categories").get() as { n: number }
  ).n;
  if (catCount === 0) {
    const insertCat = d.prepare("INSERT INTO categories (id, name) VALUES (?, ?)");
    const cats = [
      ["cat-roses", "Розы"],
      ["cat-tulips", "Тюльпаны"],
      ["cat-peony", "Пионы"],
      ["cat-orchid", "Орхидеи"],
    ];
    for (const c of cats) insertCat.run(...c);
  }

  const flowerCount = (d.prepare("SELECT COUNT(*) AS n FROM flowers").get() as { n: number }).n;
  if (flowerCount === 0) {
    const insertFlower = d.prepare(
      "INSERT INTO flowers (id, name, category_id, price, image, description, care) VALUES (?, ?, ?, ?, ?, ?, ?)",
    );
    for (const f of seedFlowerData) insertFlower.run(...f);
  }

  const userCount = (
    d.prepare("SELECT COUNT(*) AS n FROM users").get() as { n: number }
  ).n;
  if (userCount === 0) {
    // Пароль админа берётся из .env и хранится ТОЛЬКО в виде bcrypt-хеша
    const hash = bcrypt.hashSync(process.env.ADMIN_PASSWORD ?? "change-me", 12);
    d.prepare(
      "INSERT INTO users (username, password_hash, role) VALUES (?, ?, 'admin')",
    ).run(process.env.ADMIN_USER ?? "admin", hash);
  }
}

/* ---------- Параметризованные запросы (никакой конкатенации строк) ---------- */

export type Queries = ReturnType<typeof makeQueries>;

function makeQueries(d: Database.Database) {
  return {
    getUserByName: d.prepare("SELECT * FROM users WHERE username = ?"),
    getUserById: d.prepare("SELECT * FROM users WHERE id = ?"),
    updatePassword: d.prepare(
      "UPDATE users SET password_hash = ? WHERE id = ?",
    ),
    insertUser: d.prepare(
      "INSERT INTO users (username, password_hash, role) VALUES (?, ?, ?)",
    ),
    getCategories: d.prepare("SELECT id, name FROM categories ORDER BY name"),
    insertCategory: d.prepare("INSERT INTO categories (id, name) VALUES (?, ?)"),
    updateCategory: d.prepare("UPDATE categories SET name = ? WHERE id = ?"),
    deleteCategory: d.prepare("DELETE FROM categories WHERE id = ?"),
    getFlowers: d.prepare(`
      SELECT f.*, c.name AS category_name
      FROM flowers f JOIN categories c ON c.id = f.category_id
      ORDER BY f.name
    `),
    getFlowerById: d.prepare(`
      SELECT f.*, c.name AS category_name
      FROM flowers f JOIN categories c ON c.id = f.category_id
      WHERE f.id = ?
    `),
    insertFlower: d.prepare(`
      INSERT INTO flowers (id, name, category_id, price, image, description, care)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `),
    updateFlower: d.prepare(`
      UPDATE flowers
      SET name = ?, category_id = ?, price = ?, image = ?, description = ?, care = ?
      WHERE id = ?
    `),
    deleteFlower: d.prepare("DELETE FROM flowers WHERE id = ?"),
    getFlowerPrice: d.prepare("SELECT id, price FROM flowers WHERE id = ?"),
    insertOrder: d.prepare(
      "INSERT INTO orders (user_id, flower_id, quantity, unit_price, total, status) VALUES (?, ?, ?, ?, ?, ?)",
    ),
    getOrdersByUser: d.prepare(
      "SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC",
    ),
    getAllOrders: d.prepare(`
      SELECT o.*, u.username, f.name AS flower_name
      FROM orders o
      JOIN users u ON u.id = o.user_id
      JOIN flowers f ON f.id = o.flower_id
      ORDER BY o.created_at DESC
    `),
    getUsers: d.prepare("SELECT id, username, role, created_at FROM users ORDER BY created_at DESC"),
  };
}

/** Фабрика БД для serverless-окружения (Vercel): отдельный экземпляр в /tmp. */
export function createDb(dir: string) {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  const tmpDb = new Database(path.join(dir, "irose.db"));
  tmpDb.pragma("journal_mode = WAL");
  buildSchema(tmpDb);
  return {
    db: tmpDb,
    queries: makeQueries(tmpDb),
    seedIfEmpty: () => seedInto(tmpDb),
  };
}

/* ---------- Экземпляр по умолчанию для локального server/index.ts ---------- */

if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });
export const db = new Database(path.join(dataDir, "irose.db"));
db.pragma("journal_mode = WAL");
buildSchema(db);
export const queries = makeQueries(db);
export function seedIfEmpty(): void {
  seedInto(db);
}
