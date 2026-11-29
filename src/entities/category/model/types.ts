import { z } from "zod";

/* ---------- Zod-схема категории ---------- */

export const categorySchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1, "Название категории обязательно"),
});

/* ---------- Типы, выводимые из схемы ---------- */

export type Category = z.infer<typeof categorySchema>;

/* ---------- Форма ---------- */

export const categoryFormSchema = categorySchema.omit({ id: true });
export type CategoryForm = z.infer<typeof categoryFormSchema>;
