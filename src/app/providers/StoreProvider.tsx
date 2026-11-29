import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { Category } from "@/entities/category/model/types";
import type { Flower } from "@/entities/flower/model/types";
import { seedCategories } from "@/entities/category/model/seed";
import { seedFlowers } from "@/entities/flower/model/seed";
import { api, auth } from "@/shared/api/client";

interface StoreContextValue {
  categories: Category[];
  flowers: Flower[];
  role: string | null;
  refresh: () => Promise<void>;
  login: (u: string, p: string) => Promise<{ ok: boolean; error?: string }>;
  register: (u: string, p: string) => Promise<{ ok: boolean; error?: string }>;
  logout: () => Promise<void>;
  addCategory: (name: string) => Promise<boolean>;
  updateCategory: (id: string, name: string) => Promise<boolean>;
  deleteCategory: (id: string) => Promise<void>;
  addFlower: (f: Omit<Flower, "id">) => Promise<boolean>;
  updateFlower: (id: string, f: Omit<Flower, "id">) => Promise<boolean>;
  deleteFlower: (id: string) => Promise<void>;
}

const StoreContext = createContext<StoreContextValue | null>(null);

export function StoreProvider({ children }: { children: ReactNode }): React.JSX.Element {
  const [categories, setCategories] = useState<Category[]>(seedCategories);
  const [flowers, setFlowers] = useState<Flower[]>(seedFlowers);

  const [role, setRole] = useState<string | null>(null);
  const authRevision = useRef(0);

  const refresh = useCallback(async (): Promise<void> => {
    const revision = authRevision.current;
    const [catsResult, flowersResult, meResult] = await Promise.allSettled([
      api.categories.list(),
      api.flowers.list(),
      auth.me(),
    ]);

    if (catsResult.status === "fulfilled") {
      const cats = catsResult.value;
      if (cats.ok && cats.data) setCategories(cats.data);
    }

    if (flowersResult.status === "fulfilled") {
      const fls = flowersResult.value;
      if (fls.ok && fls.data) {
        setFlowers(
          fls.data.map((r) => ({
            id: String(r.id),
            name: String(r.name),
            categoryId: String(r.category_id ?? r.categoryId),
            price: Number(r.price),
            image: String(r.image),
            description: String(r.description),
            care: String(r.care ?? ""),
          })),
        );
      }
    }

    if (meResult.status === "fulfilled" && revision === authRevision.current) {
      const me = meResult.value;
      setRole(me.data?.authorized ? (me.data.role ?? "user") : null);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const login = useCallback(
    async (u: string, p: string): Promise<{ ok: boolean; error?: string }> => {
      const res = await auth.login(u, p);
      if (res.ok) {
        authRevision.current += 1;
        setRole(res.data?.role ?? "user");
        void refresh();
      }
      return { ok: res.ok, error: res.error };
    },
    [refresh],
  );

  const register = useCallback(
    async (u: string, p: string): Promise<{ ok: boolean; error?: string }> => {
      const res = await auth.register(u, p);
      if (res.ok) {
        authRevision.current += 1;
        setRole(res.data?.role ?? "user");
        void refresh();
      }
      return { ok: res.ok, error: res.error };
    },
    [refresh],
  );

  const logout = useCallback(async (): Promise<void> => {
    await auth.logout();
    authRevision.current += 1;
    setRole(null);
    await refresh();
  }, [refresh]);

  const addCategory = useCallback(
    async (name: string): Promise<boolean> => {
      const res = await api.categories.add(name);
      if (res.ok) {
        await refresh();
        return true;
      }
      return false;
    },
    [refresh],
  );

  const updateCategory = useCallback(
    async (id: string, name: string): Promise<boolean> => {
      const res = await api.categories.update(id, name);
      if (res.ok) {
        await refresh();
        return true;
      }
      return false;
    },
    [refresh],
  );

  const deleteCategory = useCallback(
    async (id: string): Promise<void> => {
      await api.categories.remove(id);
      await refresh();
    },
    [refresh],
  );

  const addFlower = useCallback(
    async (f: Omit<Flower, "id">): Promise<boolean> => {
      const res = await api.flowers.add(f);
      if (res.ok) {
        await refresh();
        return true;
      }
      return false;
    },
    [refresh],
  );

  const updateFlower = useCallback(
    async (id: string, f: Omit<Flower, "id">): Promise<boolean> => {
      const res = await api.flowers.update(id, f);
      if (res.ok) {
        await refresh();
        return true;
      }
      return false;
    },
    [refresh],
  );

  const deleteFlower = useCallback(
    async (id: string): Promise<void> => {
      await api.flowers.remove(id);
      await refresh();
    },
    [refresh],
  );

  const value = useMemo<StoreContextValue>(
    () => ({
      categories,
      flowers,
      role,
      refresh,
      login,
      register,
      logout,
      addCategory,
      updateCategory,
      deleteCategory,
      addFlower,
      updateFlower,
      deleteFlower,
    }),
    [categories, flowers, role, refresh, login, register, logout, addCategory, updateCategory, deleteCategory, addFlower, updateFlower, deleteFlower],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used within StoreProvider");
  return ctx;
}
