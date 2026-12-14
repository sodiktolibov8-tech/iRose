import { useTheme } from "@/shared/theme/useTheme";
import type { ThemeMode } from "@/shared/theme/themeStore";

const ORDER: readonly ThemeMode[] = ["light", "dark", "system"];

const ICONS: Record<ThemeMode, string> = {
  light: "☀️",
  dark: "🌙",
  system: "💻",
};

const TITLES: Record<ThemeMode, string> = {
  light: "Светлая тема",
  dark: "Тёмная тема",
  system: "Системная тема",
};

const NEXT: Record<ThemeMode, ThemeMode> = {
  light: "dark",
  dark: "system",
  system: "light",
};

export function ThemeSwitch(): React.JSX.Element {
  const { mode, setMode } = useTheme();
  return (
    <button
      type="button"
      className="lang-btn theme-btn"
      onClick={() => setMode(NEXT[mode])}
      title={TITLES[mode]}
      aria-label={TITLES[mode]}
    >
      {ICONS[mode]}
    </button>
  );
}

export { ORDER };
