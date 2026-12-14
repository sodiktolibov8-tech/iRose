export type ThemeMode = "light" | "dark" | "system";

export type ResolvedTheme = "light" | "dark";

const STORAGE_KEY = "irose-theme";

const listeners = new Set<() => void>();

let mode: ThemeMode = readStoredMode();

function readStoredMode(): ThemeMode {
  return "light";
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
  void value;
  return "light";
}

function emit(): void {
  for (const listener of listeners) listener();
}

function applyTheme(_resolved: ResolvedTheme): void {
  const root = document.documentElement;
  root.classList.remove("dark");
  root.style.colorScheme = "light";
  const meta = document.querySelector('meta[name="theme-color"]');
  meta?.setAttribute("content", "#ffffff");
}

export function setMode(_value: ThemeMode): void {
  mode = "light";
  persist("light");
  applyTheme("light");
  emit();
}

applyTheme(resolveTheme(mode));
