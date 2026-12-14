export type ThemeMode = "light" | "dark" | "system";

export type ResolvedTheme = "light" | "dark";

const STORAGE_KEY = "irose-theme";

const THEME_MODES: readonly ThemeMode[] = ["light", "dark", "system"];

const darkQuery =
  typeof window !== "undefined" && typeof window.matchMedia === "function"
    ? window.matchMedia("(prefers-color-scheme: dark)")
    : null;

const listeners = new Set<() => void>();

let mode: ThemeMode = readStoredMode();

function readStoredMode(): ThemeMode {
  if (typeof window === "undefined") return "system";
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return THEME_MODES.includes(saved as ThemeMode)
      ? (saved as ThemeMode)
      : "system";
  } catch {
    return "system";
  }
}

function persist(value: ThemeMode): void {
  try {
    localStorage.setItem(STORAGE_KEY, value);
  } catch {
    /* storage unavailable */
  }
}

export function getMode(): ThemeMode {
  return mode;
}

export function getSnapshot(): ResolvedTheme {
  return resolveTheme(mode);
}

export function getServerSnapshot(): ResolvedTheme {
  return "light";
}

export function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function resolveTheme(value: ThemeMode): ResolvedTheme {
  if (value === "system") {
    return darkQuery?.matches ? "dark" : "light";
  }
  return value;
}

function emit(): void {
  for (const listener of listeners) listener();
}

function applyTheme(resolved: ResolvedTheme): void {
  const root = document.documentElement;
  root.classList.toggle("dark", resolved === "dark");
  root.style.colorScheme = resolved;
  const meta = document.querySelector('meta[name="theme-color"]');
  meta?.setAttribute("content", resolved === "dark" ? "#191320" : "#fffaf9");
}

export function setMode(value: ThemeMode): void {
  mode = value;
  persist(value);
  applyTheme(resolveTheme(value));
  emit();
}

darkQuery?.addEventListener("change", () => {
  if (mode !== "system") return;
  applyTheme(resolveTheme("system"));
  emit();
});

applyTheme(resolveTheme(mode));
