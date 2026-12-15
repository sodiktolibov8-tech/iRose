import { Link, useParams } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import { Layout } from "@/shared/ui/Layout";
import { useFlowerWithCategory } from "@/entities/flower/model/useFlowerWithCategory";
import {
  localizeSeedCategory,
  localizeSeedFlower,
  formatPrice,
  useI18n,
} from "@/shared/i18n";

export default function FlowerDetailPage(): React.JSX.Element {
  const { id } = useParams<{ id: string }>();
  const { flower, categoryName } = useFlowerWithCategory(id);
  const { t, lang } = useI18n();
  const reduceMotion = useReducedMotion();
  if (!flower) {
    return (
      <Layout>
        <section className="block container" style={{ textAlign: "center" }}>
          <h2 className="section-title">{t.detail.notFoundTitle}</h2>
          <p className="section-sub">{t.detail.notFoundText}</p>
          <Link to="/catalog" className="btn">
            {t.detail.toCatalog}
          </Link>
        </section>
      </Layout>
    );
  }

  const localizedFlower = localizeSeedFlower(
    flower.id,
    { name: flower.name, description: flower.description, care: flower.care },
    lang,
  );
  const localizedCategory = localizeSeedCategory(
    flower.categoryId,
    categoryName,
    lang,
  );

  return (
    <Layout>
      <div className="container detail">
        <motion.img
          src={flower.image}
          alt={localizedFlower.name}
          initial={reduceMotion ? false : { opacity: 0, x: -64, scale: 0.96 }}
          animate={{ opacity: 1, x: 0 }}
          transition={
            reduceMotion
              ? { duration: 0.2 }
              : { duration: 0.8, ease: "easeOut" }
          }
        />
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, x: 64 }}
          animate={{ opacity: 1, x: 0 }}
          transition={
            reduceMotion
              ? { duration: 0.2 }
              : { duration: 0.8, delay: 0.15, ease: "easeOut" }
          }
        >
          <span className="badge">{localizedCategory}</span>
          <h1>{localizedFlower.name}</h1>
          <div className="price">{formatPrice(flower.price, lang)}</div>
          <p>{localizedFlower.description}</p>
          {flower.care && (
            <>
              <h3 style={{ color: "var(--green)", margin: "18px 0 6px" }}>
                {t.detail.care}
              </h3>
              <p style={{ color: "#6b5b6f" }}>{localizedFlower.care}</p>
            </>
          )}
          <div style={{ marginTop: 26 }}>
            <Link to="/catalog" className="btn btn-outline">
              {t.detail.back}
            </Link>
          </div>
        </motion.div>
      </div>
    </Layout>
  );
}
