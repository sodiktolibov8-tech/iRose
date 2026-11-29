import type { Category } from "@/entities/category/model/types";
import type { Flower } from "@/entities/flower/model/types";

const STORAGE_KEY = "irose-data-v1";

export interface StoreData {
  categories: Category[];
  flowers: Flower[];
}

export function loadData(
  validateCategories: (items: unknown[]) => Category[],
  validateFlowers: (items: unknown[]) => Flower[],
): StoreData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<StoreData>;
      return {
        categories: validateCategories(parsed.categories ?? []),
        flowers: validateFlowers(parsed.flowers ?? []),
      };
    }
  } catch {
    /* повреждённые данные — вернём пустые списки (seed подставит провайдер) */
  }
  return { categories: [], flowers: [] };
}

export function saveData(data: StoreData): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

export function clearData(): void {
  localStorage.removeItem(STORAGE_KEY);
}
