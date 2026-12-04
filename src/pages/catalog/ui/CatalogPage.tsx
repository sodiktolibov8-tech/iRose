import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  AnimatePresence,
  motion,
  useAnimationFrame,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "framer-motion";
import { Layout } from "@/shared/ui/Layout";
import { FlowerCard } from "@/shared/ui/FlowerCard";
import { useStore } from "@/app/providers/StoreProvider";
import { localizeSeedCategory, useI18n } from "@/shared/i18n";

function CatalogCard4D({
  children,
  itemKey,
}: {
  children: React.ReactNode;
  itemKey: string;
}): React.JSX.Element {
  const reduceMotion = useReducedMotion();
  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const phase = useMotionValue(0);

  const sx = useSpring(px, { stiffness: 240, damping: 24 });
  const sy = useSpring(py, { stiffness: 240, damping: 24 });

  useAnimationFrame((time) => {
    phase.set(reduceMotion ? 0 : time * 0.0018);
  });

  const rotateY = useTransform(
    [sx, phase],
    ([x, w]: number[]) => x * 9 + Math.sin(w) * 1.3,
  );
  const rotateX = useTransform(
    [sy, phase],
    ([y, w]: number[]) => -y * 9 + Math.cos(w * 0.85) * 1.3,
  );
  const z = useTransform(phase, (w: number) => Math.sin(w * 1.2) * 8);

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    px.set(
      Math.max(
        -1,
        Math.min(
          1,
          (e.clientX - (rect.left + rect.width / 2)) / (rect.width / 2),
        ),
      ),
    );
    py.set(
      Math.max(
        -1,
        Math.min(
          1,
          (e.clientY - (rect.top + rect.height / 2)) / (rect.height / 2),
        ),
      ),
    );
  };

  const onPointerLeave = () => {
    px.set(0);
    py.set(0);
  };

  return (
    <motion.div
      key={itemKey}
      layout
      initial={reduceMotion ? false : { opacity: 0, scale: 0.84 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={reduceMotion ? undefined : { opacity: 0, scale: 0.84 }}
      transition={reduceMotion ? { duration: 0.2 } : { type: "spring", stiffness: 280, damping: 20 }}
      style={{
        perspective: 900,
        rotateX: reduceMotion ? 0 : rotateX,
        rotateY: reduceMotion ? 0 : rotateY,
        z: reduceMotion ? 0 : z,
      }}
      onPointerMove={onPointerMove}
      onPointerLeave={onPointerLeave}
    >
      {children}
    </motion.div>
  );
}

export default function CatalogPage(): React.JSX.Element {
  const { flowers, categories } = useStore();
  const { t, lang } = useI18n();
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState("");

  const activeCat = params.get("cat") ?? "all";

  const filtered = useMemo(() => {
    return flowers.filter((f) => {
      const byCat = activeCat === "all" || f.categoryId === activeCat;
      const bySearch = f.name.toLowerCase().includes(search.toLowerCase());
      return byCat && bySearch;
    });
  }, [flowers, activeCat, search]);

  const setCat = (cat: string): void => {
    setParams(cat === "all" ? {} : { cat });
  };

  return (
    <Layout>
      <section className="block">
        <div className="container">
          <h2 className="section-title">{t.catalog.title}</h2>
          <p className="section-sub">{t.catalog.subtitle}</p>

          <div className="filters">
            <button
              className={`filter-btn ${activeCat === "all" ? "active" : ""}`}
              onClick={() => setCat("all")}
            >
              {t.catalog.all}
            </button>
            {categories.map((c) => (
              <button
                key={c.id}
                className={`filter-btn ${activeCat === c.id ? "active" : ""}`}
                onClick={() => setCat(c.id)}
              >
                {localizeSeedCategory(c.id, c.name, lang)}
              </button>
            ))}
          </div>

          <div style={{ textAlign: "center", marginBottom: 34 }}>
            <input
              className="search-input"
              type="text"
              placeholder={t.catalog.search}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          {filtered.length === 0 ? (
            <p style={{ textAlign: "center", color: "#9c8aa0" }}>
              {t.catalog.notFound}
            </p>
          ) : (
            <motion.div layout className="grid">
              <AnimatePresence mode="popLayout">
                {filtered.map((f) => (
                  <CatalogCard4D key={f.id} itemKey={f.id}>
                    <FlowerCard
                      id={f.id}
                      name={f.name}
                      price={f.price}
                      image={f.image}
                      categoryName={
                        categories.find((c) => c.id === f.categoryId)?.name ??
                        localizeSeedCategory(f.categoryId, "—", lang)
                      }
                    />
                  </CatalogCard4D>
                ))}
              </AnimatePresence>
            </motion.div>
          )}
        </div>
      </section>
    </Layout>
  );
}
