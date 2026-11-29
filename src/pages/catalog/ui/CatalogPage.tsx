import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Layout } from "@/shared/ui/Layout";
import { FlowerCard } from "@/shared/ui/FlowerCard";
import { useStore } from "@/app/providers/StoreProvider";
import { useI18n } from "@/shared/i18n";

export default function CatalogPage(): React.JSX.Element {
  const { flowers, categories } = useStore();
  const { t } = useI18n();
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
                {c.name}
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
                  <motion.div
                    key={f.id}
                    layout
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.9 }}
                    transition={{ duration: 0.3 }}
                  >
                    <FlowerCard
                      id={f.id}
                      name={f.name}
                      price={f.price}
                      image={f.image}
                      categoryName={
                        categories.find((c) => c.id === f.categoryId)?.name ??
                        "—"
                      }
                    />
                  </motion.div>
                ))}
              </AnimatePresence>
            </motion.div>
          )}
        </div>
      </section>
    </Layout>
  );
}
