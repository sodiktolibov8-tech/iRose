import { useCallback } from "react";
import type { Category } from "@/entities/category/model/types";
import type { Flower, FlowerForm } from "@/entities/flower/model/types";
import { clearData, loadData, saveData } from "./storage";

interface ApiResponse<T> {
  ok: boolean;
  status: number;
  data?: T;
  error?: string;
}

export const ADMIN_TOKEN_KEY = "irose_admin_token";
export const isLocalMode = !import.meta.env.VITE_API_URL?.trim();
const API_URL = import.meta.env.VITE_API_URL?.trim().replace(/\/+$/, "");

export function getAdminToken(): string | null {
  try {
    return sessionStorage.getItem(ADMIN_TOKEN_KEY);
  } catch {
    return null;
  }
}

function response<T>(data: T, status = 200): ApiResponse<T> {
  return { ok: status >= 200 && status < 300, status, data };
}

function localRequest<T>(
  method: string,
  path: string,
  body?: unknown,
): ApiResponse<T> {
  const data = loadData();
  const input = (body ?? {}) as Record<string, unknown>;

  if (path === "/auth/login" && method === "POST") {
    const username = import.meta.env.VITE_ADMIN_USERNAME || "admin";
    const password = import.meta.env.VITE_ADMIN_PASSWORD || "admin";
    const valid =
      input.username === username && input.password === password;
    return valid
      ? response({ token: "local-admin" } as T)
      : response({ error: "Неверное имя или пароль" } as T, 401);
  }

  if (path === "/categories" && method === "GET")
    return response(data.categories as T);
  if (path === "/flowers" && method === "GET")
    return response(data.flowers as T);

  if (path === "/categories" && method === "POST") {
    const category: Category = {
      id: `cat-${Date.now().toString(36)}`,
      name: String(input.name ?? ""),
    };
    saveData({ ...data, categories: [...data.categories, category] });
    return response({ ok: true, id: category.id } as T, 201);
  }
  if (path === "/flowers" && method === "POST") {
    const flower: Flower = {
      name: String(input.name ?? ""),
      categoryId: String(input.categoryId ?? ""),
      price: Number(input.price),
      image: String(input.image ?? ""),
      description: String(input.description ?? ""),
      care: String(input.care ?? ""),
      id: `fl-${Date.now().toString(36)}`,
    };
    saveData({ ...data, flowers: [...data.flowers, flower] });
    return response({ ok: true, id: flower.id } as T, 201);
  }

  const categoryMatch = path.match(/^\/categories\/([^/]+)$/);
  if (categoryMatch && method === "DELETE") {
    const categoryId = decodeURIComponent(categoryMatch[1]);
    saveData({
      categories: data.categories.filter((item) => item.id !== categoryId),
      flowers: data.flowers,
    });
    return response({ ok: true } as T);
  }
  if (categoryMatch && method === "PUT") {
    const categoryId = decodeURIComponent(categoryMatch[1]);
    saveData({
      ...data,
      categories: data.categories.map((item) =>
        item.id === categoryId
          ? { ...item, name: String(input.name ?? item.name) }
          : item,
      ),
    });
    return response({ ok: true } as T);
  }

  const flowerMatch = path.match(/^\/flowers\/([^/]+)$/);
  if (flowerMatch && method === "DELETE") {
    const flowerId = decodeURIComponent(flowerMatch[1]);
    saveData({
      ...data,
      flowers: data.flowers.filter((item) => item.id !== flowerId),
    });
    return response({ ok: true } as T);
  }
  if (flowerMatch && method === "PUT") {
    const flowerId = decodeURIComponent(flowerMatch[1]);
    saveData({
      ...data,
      flowers: data.flowers.map((item) =>
        item.id === flowerId
          ? {
              id: flowerId,
              name: String(input.name ?? item.name),
              categoryId: String(input.categoryId ?? item.categoryId),
              price: Number(input.price ?? item.price),
              image: String(input.image ?? item.image),
              description: String(input.description ?? item.description),
              care: String(input.care ?? item.care),
            }
          : item,
      ),
    });
    return response({ ok: true } as T);
  }

  return response({ error: "Локальный маршрут не найден" } as T, 404);
}

async function request<T>(
  method: string,
  path: string,
  body?: unknown,
): Promise<ApiResponse<T>> {
  if (!API_URL) return localRequest<T>(method, path, body);

  const headers: Record<string, string> = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  const token = getAdminToken();
  if (token) headers["X-Admin-Token"] = token;

  try {
    const res = await fetch(`${API_URL}/api${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    const data = (await res.json().catch(() => undefined)) as
      | (T & { error?: string })
      | undefined;
    if (res.status >= 500) return localRequest<T>(method, path, body);
    return { ok: res.ok, status: res.status, data, error: data?.error };
  } catch {
    return localRequest<T>(method, path, body);
  }
}

function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") resolve(reader.result);
      else reject(new Error("Не удалось прочитать изображение"));
    };
    reader.onerror = () => reject(new Error("Не удалось прочитать изображение"));
    reader.readAsDataURL(file);
  });
}

export function useApi() {
  const get = useCallback(<T>(path: string) => request<T>("GET", path), []);
  const post = useCallback(
    <T>(path: string, body: unknown) => request<T>("POST", path, body),
    [],
  );
  const del = useCallback(<T>(path: string) => request<T>("DELETE", path), []);
  return { get, post, del };
}

export const api = {
  auth: {
    login: (username: string, password: string) =>
      request<{ token: string }>("POST", "/auth/login", { username, password }),
  },
  categories: {
    list: () => request<Category[]>("GET", "/categories"),
    add: (name: string) =>
      request<{ ok: boolean; id: string }>("POST", "/categories", { name }),
    remove: (id: string) =>
      request<{ ok: boolean }>("DELETE", `/categories/${encodeURIComponent(id)}`),
    update: (id: string, name: string) =>
      request<{ ok: boolean }>("PUT", `/categories/${encodeURIComponent(id)}`, { name }),
  },
  flowers: {
    list: () => request<Flower[]>("GET", "/flowers"),
    add: (flower: FlowerForm) =>
      request<{ ok: boolean; id: string }>("POST", "/flowers", flower),
    remove: (id: string) =>
      request<{ ok: boolean }>("DELETE", `/flowers/${encodeURIComponent(id)}`),
    update: (id: string, flower: FlowerForm) =>
      request<{ ok: boolean }>("PUT", `/flowers/${encodeURIComponent(id)}`, flower),
  },
  upload: async (
    file: File,
  ): Promise<{ ok: boolean; data?: { url: string }; error?: string }> => {
    if (!API_URL) {
      try {
        return { ok: true, data: { url: await readAsDataUrl(file) } };
      } catch (error) {
        return {
          ok: false,
          error: error instanceof Error ? error.message : "Ошибка загрузки",
        };
      }
    }

    try {
      const formData = new FormData();
      formData.append("image", file);
      const token = getAdminToken();
      const res = await fetch(`${API_URL}/api/upload`, {
        method: "POST",
        headers: token ? { "X-Admin-Token": token } : undefined,
        body: formData,
      });
      if (res.status < 500) {
        const data = (await res.json().catch(() => undefined)) as
          | { url: string; error?: string }
          | undefined;
        return { ok: res.ok, data, error: data?.error };
      }
    } catch {
      // Offline fallback is expected when an optional API is unavailable.
    }

    try {
      return { ok: true, data: { url: await readAsDataUrl(file) } };
    } catch (error) {
      return {
        ok: false,
        error: error instanceof Error ? error.message : "Ошибка загрузки",
      };
    }
  },
  resetLocalData: () => clearData(),
  saveLocalData: (data: ReturnType<typeof loadData>) => saveData(data),
};
