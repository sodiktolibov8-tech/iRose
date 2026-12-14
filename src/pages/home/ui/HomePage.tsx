import { Link } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import { Layout } from "@/shared/ui/Layout";
import { FlowerCard } from "@/shared/ui/FlowerCard";
import { useStore } from "@/app/providers/StoreProvider";
import { localizeSeedCategory, useI18n } from "@/shared/i18n";
import { Reveal, Stagger, StaggerItem } from "@/shared/ui/Reveal";
import { InteractiveCard } from "@/shared/ui/InteractiveCard";

export default function Home(): React.JSX.Element {
  const { flowers, categories } = useStore();
  const { t, lang } = useI18n();
  const reduceMotion = useReducedMotion();
  const featured = flowers.slice(0, 3);

  return (
    <Layout>
      {/* ---------- Hero ---------- */}
      <section className="hero">
        <div className="container" style={{ position: "relative" }}>
          <motion.div
            initial={reduceMotion ? false : { opacity: 0, y: 22 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
          >
            <span className="badge">
              {t.home.badge}
            </span>
            <h1>{t.home.title}</h1>
          </motion.div>
          <motion.p
            initial={reduceMotion ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.58, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
          >
            {t.home.subtitle}
          </motion.p>
          <Stagger className="hero-btns">
            <StaggerItem>
              <Link to="/catalog" className="btn">
                {t.home.openCatalog}
              </Link>
            </StaggerItem>
            <StaggerItem>
              <Link to="/admin" className="btn btn-outline">
                {t.home.forAdmin}
              </Link>
            </StaggerItem>
          </Stagger>
        </div>
      </section>

      {/* ---------- Преимущества ---------- */}
      <section className="block">
        <div className="container">
          <Reveal>
            <h2 className="section-title">{t.home.whyTitle}</h2>
          </Reveal>
          <Reveal delay={0.06}>
            <p className="section-sub">{t.home.whySub}</p>
          </Reveal>
          <Stagger className="feature-row">
            {t.home.features.map((f, i) => (
              <StaggerItem key={f.title}>
                <InteractiveCard className="feature-item">
                  <span className="ico">
                    {["🌹", "🚚", "💐", "📷"][i]}
                  </span>
                  <h3>{f.title}</h3>
                  <p>{f.text}</p>
                </InteractiveCard>
              </StaggerItem>
            ))}
          </Stagger>
        </div>
      </section>

      {/* ---------- Популярное ---------- */}
      <section className="block tinted">
        <div className="container">
          <Reveal>
            <h2 className="section-title">{t.home.popularTitle}</h2>
          </Reveal>
          <Reveal delay={0.06}>
            <p className="section-sub">{t.home.popularSub}</p>
          </Reveal>
          <Stagger className="grid">
            {featured.map((f) => (
              <StaggerItem key={f.id}>
                <FlowerCard
                  {...f}
                  categoryName={localizeSeedCategory(
                    f.categoryId,
                    categories.find((c) => c.id === f.categoryId)?.name ?? "—",
                    lang,
                  )}
                />
              </StaggerItem>
            ))}
          </Stagger>
          <Reveal className="home-see-all">
              <Link to="/catalog" className="btn">
                {t.home.seeAll}
              </Link>
          </Reveal>
        </div>
      </section>

      {/* ---------- Цитата ---------- */}
      <section className="block">
        <div className="container">
          <Reveal>
            <blockquote className="quote">
              {t.home.quote}
              <small>{t.home.quoteBy}</small>
            </blockquote>
          </Reveal>
        </div>
      </section>

      {/* ---------- Категории ---------- */}
      <section className="block tinted">
        <div className="container">
          <Reveal>
            <h2 className="section-title">{t.home.catsTitle}</h2>
          </Reveal>
          <Reveal delay={0.06}>
            <p className="section-sub">
              {t.home.catsSub}: {categories.length}
            </p>
          </Reveal>
          <Stagger className="filters home-category-filters">
            {categories.map((c) => (
              <StaggerItem key={c.id}>
                <Link
                  to={`/catalog?cat=${c.id}`}
                  className="btn btn-outline"
                  style={{ display: "inline-block" }}
                >
                  {localizeSeedCategory(c.id, c.name, lang)}
                </Link>
              </StaggerItem>
            ))}
          </Stagger>
        </div>
      </section>

    </Layout>
  );
}
