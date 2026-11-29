import { useRef } from "react";
import { Link } from "react-router-dom";
import { Layout } from "@/shared/ui/Layout";
import { FlowerCard } from "@/shared/ui/FlowerCard";
import { useStore } from "@/app/providers/StoreProvider";
import { useI18n } from "@/shared/i18n";
import { useAnimeStagger, useAnimeEnter } from "@/shared/lib/useAnime";
import { animate } from "animejs";

export default function Home(): React.JSX.Element {
  const { flowers, categories } = useStore();
  const { t } = useI18n();
  const featured = flowers.slice(0, 3);

  // refs для анимируемых секций
  const heroRef = useRef<HTMLDivElement>(null);
  const badgeRef = useRef<HTMLSpanElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const subtitleRef = useRef<HTMLParagraphElement>(null);
  const heroBtnsRef = useRef<HTMLDivElement>(null);

  const whyTitleRef = useRef<HTMLHeadingElement>(null);
  const whySubRef = useRef<HTMLParagraphElement>(null);
  const featuresRef = useRef<HTMLDivElement>(null);

  const popTitleRef = useRef<HTMLHeadingElement>(null);
  const popSubRef = useRef<HTMLParagraphElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const seeAllRef = useRef<HTMLDivElement>(null);

  const quoteRef = useRef<HTMLQuoteElement>(null);

  const catsTitleRef = useRef<HTMLHeadingElement>(null);
  const catsSubRef = useRef<HTMLParagraphElement>(null);
  const filtersRef = useRef<HTMLDivElement>(null);

  const ctaRef = useRef<HTMLDivElement>(null);

  // anime.js-анимации
  useAnimeEnter(heroRef);
  useAnimeEnter(badgeRef, { delay: 200, translateY: -20 });
  useAnimeEnter(titleRef, { delay: 250, translateY: 40, scale: 0.85 });
  useAnimeEnter(subtitleRef, { delay: 550, translateY: 24 });
  useAnimeStagger(heroBtnsRef, { delay: 200, translateY: 20 });
  // (параметры ниже скорректированы под новую сигнатуру хука)
  useAnimeEnter(whyTitleRef, { translateY: 30 });
  useAnimeEnter(whySubRef, { translateY: 10 });
  useAnimeStagger(featuresRef, { delay: 150, translateY: 20 });
  useAnimeEnter(popTitleRef, { translateY: 30 });
  useAnimeEnter(popSubRef, { translateY: 10 });
  useAnimeStagger(gridRef, { delay: 130, translateY: 40 });
  useAnimeEnter(seeAllRef);
  useAnimeEnter(quoteRef, { translateY: 30 });
  useAnimeEnter(catsTitleRef, { translateY: 30 });
  useAnimeEnter(catsSubRef, { translateY: 10 });
  useAnimeStagger(filtersRef, { delay: 130, translateY: 20 });
  useAnimeEnter(ctaRef, { translateY: 20, scale: 0.9 });

  const hoverBtn = (e: React.MouseEvent<HTMLElement>): void => {
    animate(e.currentTarget, { scale: 1.06, duration: 250, ease: "outQuad" });
  };
  const leaveBtn = (e: React.MouseEvent<HTMLElement>): void => {
    animate(e.currentTarget, { scale: 1, duration: 250, ease: "outQuad" });
  };
  const tapBtn = (e: React.MouseEvent<HTMLElement>): void => {
    animate(e.currentTarget, { scale: 0.96, duration: 120, ease: "outQuad" });
  };
  const iconWiggle = (e: React.MouseEvent<HTMLSpanElement>): void => {
    animate(e.currentTarget, {
      rotate: [0, -10, 10, 0],
      duration: 600,
      ease: "inOutQuad",
    });
  };

  return (
    <Layout>
      {/* ---------- Hero ---------- */}
      <section className="hero">
        <div className="container" style={{ position: "relative" }}>
          <div ref={heroRef}>
            <span ref={badgeRef} className="badge">
              {t.home.badge}
            </span>
            <h1 ref={titleRef}>
              {t.home.title}
            </h1>
          </div>
          <p ref={subtitleRef}>{t.home.subtitle}</p>
          <div ref={heroBtnsRef} className="hero-btns">
            <div onMouseEnter={hoverBtn} onMouseLeave={leaveBtn} onMouseDown={tapBtn}>
              <Link to="/catalog" className="btn">
                {t.home.openCatalog}
              </Link>
            </div>
            <div onMouseEnter={hoverBtn} onMouseLeave={leaveBtn} onMouseDown={tapBtn}>
              <Link to="/admin" className="btn btn-outline">
                {t.home.forAdmin}
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ---------- Преимущества ---------- */}
      <section className="block">
        <div className="container">
          <h2 ref={whyTitleRef} className="section-title">
            {t.home.whyTitle}
          </h2>
          <p ref={whySubRef} className="section-sub">
            {t.home.whySub}
          </p>
          <div className="feature-row" ref={featuresRef}>
            {t.home.features.map((f, i) => (
              <div key={f.title} className="feature-item">
                <span
                  className="ico"
                  onMouseEnter={iconWiggle}
                >
                  {["🌹", "🚚", "💐", "📷"][i]}
                </span>
                <h3>{f.title}</h3>
                <p>{f.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- Популярное ---------- */}
      <section className="block tinted">
        <div className="container">
          <h2 ref={popTitleRef} className="section-title">
            {t.home.popularTitle}
          </h2>
          <p ref={popSubRef} className="section-sub">
            {t.home.popularSub}
          </p>
          <div className="grid" ref={gridRef}>
            {featured.map((f) => (
              <div key={f.id}>
                <FlowerCard
                  {...f}
                  categoryName={
                    categories.find((c) => c.id === f.categoryId)?.name ?? "—"
                  }
                />
              </div>
            ))}
          </div>
          <div
            ref={seeAllRef}
            style={{ textAlign: "center", marginTop: 36 }}
          >
            <div
              onMouseEnter={hoverBtn}
              onMouseLeave={leaveBtn}
              onMouseDown={tapBtn}
              style={{ display: "inline-block" }}
            >
              <Link to="/catalog" className="btn">
                {t.home.seeAll}
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ---------- Цитата ---------- */}
      <section className="block">
        <div className="container">
          <blockquote ref={quoteRef} className="quote">
            {t.home.quote}
            <small>{t.home.quoteBy}</small>
          </blockquote>
        </div>
      </section>

      {/* ---------- Категории ---------- */}
      <section className="block tinted">
        <div className="container">
          <h2 ref={catsTitleRef} className="section-title">
            {t.home.catsTitle}
          </h2>
          <p ref={catsSubRef} className="section-sub">
            {t.home.catsSub}: {categories.length}
          </p>
          <div className="filters" style={{ marginBottom: 0 }} ref={filtersRef}>
            {categories.map((c) => (
              <div key={c.id}>
                <Link
                  to={`/catalog?cat=${c.id}`}
                  className="btn btn-outline"
                  style={{ display: "inline-block" }}
                >
                  {c.name}
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- CTA ---------- */}
      <section className="block">
        <div className="container">
          <div ref={ctaRef} className="cta-box">
            <h2>{t.home.ctaTitle}</h2>
            <p>{t.home.ctaText}</p>
            <div
              onMouseEnter={hoverBtn}
              onMouseLeave={leaveBtn}
              onMouseDown={tapBtn}
              style={{ display: "inline-block" }}
            >
              <Link to="/catalog" className="btn">
                {t.home.ctaBtn}
              </Link>
            </div>
          </div>
        </div>
      </section>
    </Layout>
  );
}
