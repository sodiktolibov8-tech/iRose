import { z } from "zod";

/* ---------- Zod-схема цветка ---------- */

export const flowerSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1, "Название цветка обязательно"),
  categoryId: z.string().min(1, "Выберите категорию"),
  price: z.number().positive("Цена должна быть больше 0"),
  image: z.string().url("Введите корректный URL изображения").or(z.literal("")),
  description: z.string().min(10, "Описание минимум 10 символов"),
  care: z.string().default(""),
});

/* ---------- Типы, выводимые из схемы ---------- */

export type Flower = z.infer<typeof flowerSchema>;

/* ---------- Форма ---------- */

export const flowerFormSchema = flowerSchema.omit({ id: true });
export type FlowerForm = z.infer<typeof flowerFormSchema>;
