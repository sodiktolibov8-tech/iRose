import { useCallback } from "react";
import type { Flower, FlowerForm } from "@/entities/flower/model/types";

interface ApiResponse<T> {
  ok: boolean;
  status: number;
  data?: T;
  error?: string;
}

export const ADMIN_TOKEN_KEY = "irose_admin_token";

export function getAdminToken(): string | null {
  try {
    return sessionStorage.getItem(ADMIN_TOKEN_KEY);
  } catch {
    return null;
  }
}

async function request<T>(
  method: string,
  path: string,
  body?: unknown,
): Promise<ApiResponse<T>> {
  const headers: Record<string, string> = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  const token = getAdminToken();
  if (token) headers["X-Admin-Token"] = token;
  const res = await fetch(`/api${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const data = (await res.json().catch(() => undefined)) as T & {
    error?: string;
  };
  return {
    ok: res.ok,
    status: res.status,
    data,
    error: data?.error,
  };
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
    list: () =>
      request<Array<{ id: string; name: string }>>("GET", "/categories"),
    add: (name: string) =>
      request<{ ok: boolean; id: string }>("POST", "/categories", { name }),
    remove: (id: string) =>
      request<{ ok: boolean }>("DELETE", `/categories/${id}`),
    update: (id: string, name: string) =>
      request<{ ok: boolean }>("PUT", `/categories/${id}`, { name }),
  },
  flowers: {
    list: () => request<Array<Flower>>("GET", "/flowers"),
    add: (flower: FlowerForm) =>
      request<{ ok: boolean; id: string }>("POST", "/flowers", flower),
    remove: (id: string) =>
      request<{ ok: boolean }>("DELETE", `/flowers/${id}`),
    update: (id: string, flower: FlowerForm) =>
      request<{ ok: boolean }>("PUT", `/flowers/${id}`, flower),
  },
  upload: (
    file: File,
  ): Promise<{ ok: boolean; data?: { url: string }; error?: string }> => {
    const fd = new FormData();
    fd.append("image", file);
    const token = getAdminToken();
    return fetch("/api/upload", {
      method: "POST",
      headers: token ? { "X-Admin-Token": token } : undefined,
      body: fd,
    }).then(async (res) => ({
      ok: res.ok,
      data: (await res.json().catch(() => undefined)) as
        | { url: string }
        | undefined,
      error: res.ok ? undefined : "Ошибка загрузки",
    }));
  },
};
