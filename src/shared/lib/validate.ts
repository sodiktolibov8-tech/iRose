export interface ValidationResult<T> {
  ok: boolean;
  data?: T;
  errors: Record<string, string>;
}

/** Прогоняет payload через Zod-схему и собирает ошибки по полям. */
export function validate<T>(
  schema: { safeParse: (data: unknown) => { success: boolean; data?: T; error?: { issues: Array<{ path: Array<string | number | symbol>; message: string }> } } },
  payload: unknown,
): ValidationResult<T> {
  const result = schema.safeParse(payload);
  if (result.success && result.data !== undefined) {
    return { ok: true, data: result.data, errors: {} };
  }

  const errors: Record<string, string> = {};
  for (const issue of result.error?.issues ?? []) {
    const key = issue.path.join(".") || "form";
    if (!errors[key]) errors[key] = issue.message;
  }
  return { ok: false, errors };
}

/** Уникальный идентификатор для новых сущностей. */
export function uid(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  // Фолбэк для окружений без crypto.randomUUID
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}
