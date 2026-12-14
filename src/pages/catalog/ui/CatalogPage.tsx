import { forwardRef, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  AnimatePresence,
  motion,
  useReducedMotion,
} from "framer-motion";
import { Layout } from "@/shared/ui/Layout";
import { FlowerCard } from "@/shared/ui/FlowerCard";
import { useStore } from "@/app/providers/StoreProvider";
import { localizeSeedCategory, useI18n } from "@/shared/i18n";
import { Reveal, Stagger, StaggerItem } from "@/shared/ui/Reveal";

const CatalogCardItem = forwardRef<
  HTMLDivElement,
  { children: React.ReactNode; itemKey: string; index: number }
>(function CatalogCardItem({ children, itemKey, index }, ref) {
  const reduceMotion = useReducedMotion();

  return (
    <motion.div
      ref={ref}
      key={itemKey}
      layout
      initial={reduceMotion ? false : { opacity: 0, y: 18, scale: 0.98 }}
      whileInView={
        reduceMotion ? undefined : { opacity: 1, y: 0, scale: 1 }
      }
      viewport={{ once: true, amount: "some" }}
      exit={reduceMotion ? undefined : { opacity: 0, scale: 0.84 }}
      transition={
        reduceMotion
          ? { duration: 0.01 }
          : {
              duration: 0.48,
              delay: Math.min(index, 8) * 0.06,
              ease: [0.22, 1, 0.36, 1],
            }
      }
    >
      {children}
    </motion.div>
  );
});

export default function CatalogPage(): React.JSX.Element {
  const { flowers, categories } = useStore();
  const { t, lang } = useI18n();
  const reduceMotion = useReducedMotion();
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
          <Reveal>
            <h2 className="section-title">{t.catalog.title}</h2>
          </Reveal>
          <Reveal delay={0.06}>
            <p className="section-sub">{t.catalog.subtitle}</p>
          </Reveal>

          <Stagger className="filters">
            <StaggerItem>
              <motion.button
                className={`filter-btn ${activeCat === "all" ? "active" : ""}`}
                onClick={() => setCat("all")}
                whileTap={reduceMotion ? undefined : { scale: 0.97 }}
              >
                {activeCat === "all" && (
                  <motion.span
                    className="filter-indicator"
                    layoutId={reduceMotion ? undefined : "catalog-filter"}
                    aria-hidden="true"
                  />
                )}
                <span>{t.catalog.all}</span>
              </motion.button>
            </StaggerItem>
            {categories.map((c) => (
              <StaggerItem key={c.id}>
                <motion.button
                  className={`filter-btn ${activeCat === c.id ? "active" : ""}`}
                  onClick={() => setCat(c.id)}
                  whileTap={reduceMotion ? undefined : { scale: 0.97 }}
                >
                  {activeCat === c.id && (
                    <motion.span
                      className="filter-indicator"
                      layoutId={reduceMotion ? undefined : "catalog-filter"}
                      aria-hidden="true"
                    />
                  )}
                  <span>{localizeSeedCategory(c.id, c.name, lang)}</span>
                </motion.button>
              </StaggerItem>
            ))}
          </Stagger>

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
                {filtered.map((f, index) => (
                  <CatalogCardItem key={f.id} itemKey={f.id} index={index}>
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
                  </CatalogCardItem>
                ))}
              </AnimatePresence>
            </motion.div>
          )}
        </div>
      </section>
    </Layout>
  );
}
