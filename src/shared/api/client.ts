import { useCallback } from "react";

/**
 * API-клиент: все запросы к серверу, CSRF-токен подставляется автоматически.
 * Куки сессии браузер отправляет сам (httpOnly, JS их не видит).
 */

let csrfToken: string | null = null;

async function ensureCsrf(): Promise<string> {
  if (!csrfToken) {
    const res = await fetch("/api/csrf", { credentials: "include" });
    const data = (await res.json()) as { csrfToken: string };
    csrfToken = data.csrfToken;
  }
  return csrfToken;
}

interface ApiResponse<T> {
  ok: boolean;
  status: number;
  data?: T;
  error?: string;
}

async function request<T>(
  method: string,
  path: string,
  body?: unknown,
): Promise<ApiResponse<T>> {
  const headers: Record<string, string> = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (!["GET", "HEAD", "OPTIONS"].includes(method)) {
    headers["X-CSRF-Token"] = await ensureCsrf();
  }

  const res = await fetch(`/api${path}`, {
    method,
    headers,
    credentials: "include",
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  // Сброс токена при смене сессии
  if (res.status === 403) csrfToken = null;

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
  const resetCsrf = useCallback((): void => {
    csrfToken = null;
  }, []);

  return { get, post, del, resetCsrf };
}

export const auth = {
  me: () =>
    request<{ authorized: boolean; role?: string; username?: string }>(
      "GET",
      "/auth/me",
    ),
  login: (username: string, password: string) =>
    request<{ ok: boolean; role: string }>("POST", "/auth/login", {
      username,
      password,
    }),
  register: (username: string, password: string) =>
    request<{ ok: boolean; role: string }>("POST", "/auth/register", {
      username,
      password,
    }),
  logout: () => request<{ ok: boolean }>("POST", "/auth/logout", {}),
};

export const api = {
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
    list: () => request<Array<Record<string, unknown>>>("GET", "/flowers"),
    add: (flower: {
      name: string;
      categoryId: string;
      price: number;
      image: string;
      description: string;
      care?: string;
    }) => request<{ ok: boolean; id: string }>("POST", "/flowers", flower),
    remove: (id: string) =>
      request<{ ok: boolean }>("DELETE", `/flowers/${id}`),
    update: (
      id: string,
      flower: {
        name: string;
        categoryId: string;
        price: number;
        image: string;
        description: string;
        care?: string;
      },
    ) => request<{ ok: boolean }>("PUT", `/flowers/${id}`, flower),
  },
  admin: {
    orders: () => request<Array<Record<string, unknown>>>("GET", "/admin/orders"),
    users: () => request<Array<Record<string, unknown>>>("GET", "/admin/users"),
  },
  orders: {
    create: (flowerId: string, quantity: number) =>
      request<{ ok: boolean; unitPrice: number; total: number }>(
        "POST",
        "/orders",
        {
          flowerId,
          quantity,
        },
      ),
    list: () =>
      request<Array<Record<string, unknown>>>("GET", "/orders"),
  },
  upload: (
    file: File,
  ): Promise<{ ok: boolean; data?: { url: string }; error?: string }> => {
    return ensureCsrf().then((token) =>
      fetch("/api/upload", {
        method: "POST",
        headers: { "X-CSRF-Token": token },
        credentials: "include",
        body: (() => {
          const fd = new FormData();
          fd.append("image", file);
          return fd;
        })(),
      }).then(async (res) => ({
        ok: res.ok,
        data: (await res.json().catch(() => undefined)) as
          | { url: string }
          | undefined,
        error: "Ошибка загрузки",
      })),
    );
  },
};
