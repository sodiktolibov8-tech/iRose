import express from "express";
import type { RequestHandler } from "express";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import type { Queries } from "./db";

export const categorySchema = z.object({
  name: z.string().trim().min(1).max(50),
});

export const flowerSchema = z.object({
  name: z.string().trim().min(1).max(80),
  categoryId: z.string().trim().min(1).max(64),
  price: z.number().positive().max(1_000_000),
  image: z.string().url().max(500),
  description: z.string().trim().min(10).max(2000),
  care: z.string().trim().max(2000).default(""),
});

export const loginSchema = z.object({
  username: z.string().trim().min(1).max(64),
  password: z.string().min(1).max(128),
});

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

export function registerCatalogRoutes(
  app: express.Express,
  queries: Queries,
  requireAdmin: RequestHandler,
): void {
  app.get("/api/categories", (_req, res) => {
    res.json(queries.getCategories.all());
  });

  app.get("/api/flowers", (_req, res) => {
    res.json(
      queries.getFlowers.all().map((flower) => ({
        ...flower,
        name: escapeHtml(flower.name),
        description: escapeHtml(flower.description),
        care: escapeHtml(flower.care),
      })),
    );
  });

  app.get("/api/flowers/:id", (req, res) => {
    const flower = queries.getFlowerById.get(req.params.id);
    if (!flower) return res.status(404).json({ error: "Не найдено" });

    res.json({
      ...flower,
      name: escapeHtml(flower.name),
      description: escapeHtml(flower.description),
      care: escapeHtml(flower.care),
    });
  });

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

    const flower = parsed.data;
    const id = `fl-${randomUUID().slice(0, 8)}`;
    queries.insertFlower.run(
      id,
      flower.name,
      flower.categoryId,
      flower.price,
      flower.image,
      flower.description,
      flower.care,
    );
    res.json({ ok: true, id });
  });

  app.put("/api/flowers/:id", requireAdmin, (req, res) => {
    const parsed = flowerSchema.safeParse(req.body);
    if (!parsed.success)
      return res.status(400).json({ error: "Проверьте поля формы" });

    const flower = parsed.data;
    queries.updateFlower.run(
      flower.name,
      flower.categoryId,
      flower.price,
      flower.image,
      flower.description,
      flower.care,
      req.params.id,
    );
    res.json({ ok: true });
  });

  app.delete("/api/flowers/:id", requireAdmin, (req, res) => {
    queries.deleteFlower.run(req.params.id);
    res.json({ ok: true });
  });
}
