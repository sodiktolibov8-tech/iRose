import type { Category } from "@/entities/category/model/types";
import { seedCategories } from "@/entities/category/model/seed";
import type { Flower } from "@/entities/flower/model/types";
import { seedFlowers } from "@/entities/flower/model/seed";

const STORAGE_KEY = "irose-data-v1";

export interface StoreData {
  categories: Category[];
  flowers: Flower[];
}

function seedData(): StoreData {
  return {
    categories: seedCategories.map((category) => ({ ...category })),
    flowers: seedFlowers.map((flower) => ({ ...flower })),
  };
}

export function loadData(): StoreData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<StoreData>;
      if (Array.isArray(parsed.categories) && Array.isArray(parsed.flowers)) {
        return {
          categories: parsed.categories as Category[],
          flowers: parsed.flowers as Flower[],
        };
      }
    }

    const seeded = seedData();
    saveData(seeded);
    return seeded;
  } catch {
    return seedData();
  }
}

export function saveData(data: StoreData): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

export function clearData(): StoreData {
  const seeded = seedData();
  saveData(seeded);
  return seeded;
}
