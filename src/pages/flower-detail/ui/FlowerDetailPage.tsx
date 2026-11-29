import { Link, useParams } from "react-router-dom";
import { useState } from "react";
import { motion } from "framer-motion";
import { Layout } from "@/shared/ui/Layout";
import { useFlowerWithCategory } from "@/entities/flower/model/useFlowerWithCategory";
import { useI18n } from "@/shared/i18n";
import { useStore } from "@/app/providers/StoreProvider";
import { api } from "@/shared/api/client";
import { Toast } from "@/shared/ui/Layout";

export default function FlowerDetailPage(): React.JSX.Element {
  const { id } = useParams<{ id: string }>();
  const { flower, categoryName } = useFlowerWithCategory(id);
  const { t } = useI18n();
  const { role } = useStore();
  const [quantity, setQuantity] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const addToOrders = async (): Promise<void> => {
    if (!flower) return;
    setSubmitting(true);
    const result = await api.orders.create(flower.id, quantity);
    setSubmitting(false);
    if (result.ok) {
      setToast(`Заказ добавлен: ${quantity} шт. · ${result.data?.total ?? 0} ₽`);
    } else {
      setToast(result.error ?? "Не удалось добавить заказ");
    }
    window.setTimeout(() => setToast(null), 2600);
  };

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

  return (
    <Layout>
      <div className="container detail">
        <motion.img
          src={flower.image}
          alt={flower.name}
          initial={{ opacity: 0, x: -40 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6 }}
        />
        <motion.div
          initial={{ opacity: 0, x: 40 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6, delay: 0.15 }}
        >
          <span className="badge">{categoryName}</span>
          <h1>{flower.name}</h1>
          <div className="price">{flower.price} ₽</div>
          <p>{flower.description}</p>
          {flower.care && (
            <>
              <h3 style={{ color: "var(--green)", margin: "18px 0 6px" }}>
                {t.detail.care}
              </h3>
              <p style={{ color: "#6b5b6f" }}>{flower.care}</p>
            </>
          )}
          <div style={{ marginTop: 26 }}>
            {role ? (
              <div className="flower-order-actions">
                <div className="quantity-control" aria-label="Количество">
                  <button type="button" onClick={() => setQuantity((value) => Math.max(1, value - 1))}>−</button>
                  <span>{quantity}</span>
                  <button type="button" onClick={() => setQuantity((value) => Math.min(100, value + 1))}>+</button>
                </div>
                <button className="btn" type="button" disabled={submitting} onClick={() => void addToOrders()}>
                  {submitting ? "Добавляем..." : "Добавить в заказы"}
                </button>
              </div>
            ) : (
              <Link to="/account" className="btn">
                Войти и добавить в заказы
              </Link>
            )}
            <Link to="/catalog" className="btn btn-outline">
              {t.detail.back}
            </Link>
          </div>
        </motion.div>
      </div>
      <Toast message={toast} />
    </Layout>
  );
}
