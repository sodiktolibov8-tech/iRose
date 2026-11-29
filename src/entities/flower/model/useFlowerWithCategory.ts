import { useMemo } from "react";
import { useStore } from "@/app/providers/StoreProvider";
import type { Flower } from "../model/types";

/** Возвращает цветок вместе с названием его категории. */
export function useFlowerWithCategory(flowerId: string | undefined): {
  flower: Flower | undefined;
  categoryName: string;
} {
  const { flowers, categories } = useStore();

  return useMemo(() => {
    const flower = flowers.find((f) => f.id === flowerId);
    const categoryName =
      categories.find((c) => c.id === flower?.categoryId)?.name ?? "—";
    return { flower, categoryName };
  }, [flowers, categories, flowerId]);
}
