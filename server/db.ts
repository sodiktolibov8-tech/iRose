import Database from "better-sqlite3";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

interface SeedFlower {
  id: string;
  name: string;
  categoryId: string;
  price: number;
  image: string;
  description: string;
  care: string;
}

interface CountRow {
  n: number;
}

interface CategoryRow {
  id: string;
  name: string;
}

interface FlowerRow {
  id: string;
  name: string;
  category_id: string;
  category_name: string | null;
  price: number;
  image: string;
  description: string;
  care: string;
}

interface FlowerPriceRow {
  id: string;
  price: number;
}

const resolveDataDir = (): string => {
  const configured = process.env.IROSE_DATA_DIR?.trim();
  if (configured && path.isAbsolute(configured)) return configured;
  return path.join(__dirname, "..", "data");
};

const dataDir = resolveDataDir();

/* ---------- Схема (применяется к любому экземпляру БД) ---------- */

const SCHEMA_SQL = `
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

`;

function buildSchema(d: Database.Database): void {
  d.exec(SCHEMA_SQL);
}

/* ---------- Сиды ---------- */

const seedFlowerData: readonly SeedFlower[] = [
  {
    id: "fl-red-rose",
    name: "Роза красная «Grand Prix»",
    categoryId: "cat-roses",
    price: 350,
    image: "https://images.unsplash.com/photo-1494972308805-463bc619d34e?w=800",
    description:
      "Классическая красная роза с крупным бутоном и бархатными лепестками. Символ страсти и любви, идеальна для романтических поводов.",
    care: "Подрезать стебли под углом, менять воду каждые 2 дня, держать в прохладе.",
  },
  {
    id: "fl-white-rose",
    name: "Роза белая «Avalanche»",
    categoryId: "cat-roses",
    price: 320,
    image: "https://images.unsplash.com/photo-1495231916356-a86217efff12?w=800",
    description:
      "Элегантная белая роза с плотным бутоном. Часто используется в свадебных букетах и нежных композициях.",
    care: "Свежая вода, удаление нижних листьев, избегать прямого солнца.",
  },
  {
    id: "fl-tulip-orange",
    name: "Тюльпан оранжевый «Bloom Tech»",
    categoryId: "cat-tulips",
    price: 90,
    image: "https://images.unsplash.com/photo-1747227824874-552f24ea17bf?w=800",
    description:
      "Яркий оранжевый тюльпан с крепким стеблем. Весеннее настроение и символ радости.",
    care: "Ставить в холодную воду, стебли продолжают расти — подрезать при необходимости.",
  },
  {
    id: "fl-tulip-pink",
    name: "Тюльпан розовый «Mystic van Eijk»",
    categoryId: "cat-tulips",
    price: 95,
    image: "https://images.unsplash.com/photo-1520763185298-1b434c919102?w=800",
    description:
      "Нежный розовый тюльпан с крупным бутоном и лёгким ароматом. Отлично смотрится в массовых посадках букета.",
    care: "Холодная вода, прохладное место, вода по мере испарения.",
  },
  {
    id: "fl-peony-pink",
    name: "Пион розовый «Sarah Bernhardt»",
    categoryId: "cat-peony",
    price: 480,
    image: "https://images.unsplash.com/photo-1782231472585-43845cd1ba8c?w=800",
    description:
      "Пышный махровый пион с нежно-розовыми лепестками и пьянящим ароматом. Один из самых популярных пионов в мире.",
    care: "Раскрыть бутон: подрезать стебель и поставить в тёплую воду на пару часов.",
  },
  {
    id: "fl-orchid-white",
    name: "Орхидея белая «Phalaenopsis»",
    categoryId: "cat-orchid",
    price: 1200,
    image: "https://images.unsplash.com/photo-1636075802683-64fc84a0dd81?w=800",
    description:
      "Грациозная фаленопсис в горшке. Цветёт до нескольких месяцев, неприхотлива в уходе.",
    care: "Полив раз в неделю, рассеянный свет, не переувлажнять корни.",
  },
];

const seedCategories: readonly CategoryRow[] = [
  { id: "cat-roses", name: "Розы" },
  { id: "cat-tulips", name: "Тюльпаны" },
  { id: "cat-peony", name: "Пионы" },
  { id: "cat-orchid", name: "Орхидеи" },
];

function seedInto(d: Database.Database): void {
  const catCount = (
    d.prepare("SELECT COUNT(*) AS n FROM categories").get() as CountRow
  ).n;
  if (catCount === 0) {
    const insertCat = d.prepare(
      "INSERT INTO categories (id, name) VALUES (?, ?)",
    );
    d.transaction(() => {
      for (const c of seedCategories) insertCat.run(c.id, c.name);
    })();
  }

  const flowerCount = (
    d.prepare("SELECT COUNT(*) AS n FROM flowers").get() as CountRow
  ).n;
  if (flowerCount === 0) {
    const insertFlower = d.prepare(
      "INSERT INTO flowers (id, name, category_id, price, image, description, care) VALUES (?, ?, ?, ?, ?, ?, ?)",
    );
    d.transaction(() => {
      for (const f of seedFlowerData) {
        insertFlower.run(
          f.id,
          f.name,
          f.categoryId,
          f.price,
          f.image,
          f.description,
          f.care,
        );
      }
    })();
  }
}

/* ---------- Параметризованные запросы (никакой конкатенации строк) ---------- */

export type Queries = ReturnType<typeof makeQueries>;

function makeQueries(d: Database.Database) {
  return {
    getCategories: d.prepare<[], CategoryRow>(
      "SELECT id, name FROM categories ORDER BY name",
    ),
    insertCategory: d.prepare<[string, string], unknown>(
      "INSERT INTO categories (id, name) VALUES (?, ?)",
    ),
    updateCategory: d.prepare<[string, string], unknown>(
      "UPDATE categories SET name = ? WHERE id = ?",
    ),
    deleteCategory: d.prepare<[string], unknown>(
      "DELETE FROM categories WHERE id = ?",
    ),
    getFlowers: d.prepare<[], FlowerRow>(`
      SELECT f.*, c.name AS category_name
      FROM flowers f JOIN categories c ON c.id = f.category_id
      ORDER BY f.name
    `),
    getFlowerById: d.prepare<[string], FlowerRow>(`
      SELECT f.*, c.name AS category_name
      FROM flowers f JOIN categories c ON c.id = f.category_id
      WHERE f.id = ?
    `),
    insertFlower: d.prepare<
      [string, string, string, number, string, string, string],
      unknown
    >(`
      INSERT INTO flowers (id, name, category_id, price, image, description, care)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `),
    updateFlower: d.prepare<
      [string, string, number, string, string, string, string],
      unknown
    >(`
      UPDATE flowers
      SET name = ?, category_id = ?, price = ?, image = ?, description = ?, care = ?
      WHERE id = ?
    `),
    deleteFlower: d.prepare<[string], unknown>(
      "DELETE FROM flowers WHERE id = ?",
    ),
    getFlowerPrice: d.prepare<[string], FlowerPriceRow>(
      "SELECT id, price FROM flowers WHERE id = ?",
    ),
  };
}

/** Фабрика БД для serverless-окружения (Vercel): отдельный экземпляр в /tmp. */
const initializeDb = (dir: string): Database.Database => {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  const instance = new Database(path.join(dir, "irose.db"));
  instance.pragma("journal_mode = WAL");
  instance.pragma("foreign_keys = ON");
  buildSchema(instance);
  return instance;
};

export function createDb(dir: string): {
  db: Database.Database;
  queries: Queries;
  seedIfEmpty: () => void;
} {
  const tmpDb = initializeDb(dir);
  return {
    db: tmpDb,
    queries: makeQueries(tmpDb),
    seedIfEmpty: () => seedInto(tmpDb),
  };
}

let defaultDb: Database.Database | null = null;

export function getDefaultDb(): Database.Database {
  defaultDb ??= initializeDb(dataDir);
  return defaultDb;
}

export function getDefaultQueries(): Queries {
  return makeQueries(getDefaultDb());
}

export function seedDefaultDb(): void {
  seedInto(getDefaultDb());
}
