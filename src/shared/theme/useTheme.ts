import { useSyncExternalStore } from "react";
import {
  getMode,
  getServerSnapshot,
  getSnapshot,
  setMode,
  subscribe,
  type ResolvedTheme,
  type ThemeMode,
} from "./themeStore";

export function useTheme(): {
  mode: ThemeMode;
  resolved: ResolvedTheme;
  setMode: (value: ThemeMode) => void;
} {
  const resolved = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot,
  );
  return { mode: getMode(), resolved, setMode };
}
