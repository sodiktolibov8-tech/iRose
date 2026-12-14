import { useMemo, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Layout } from "@/shared/ui/Layout";
import { AddCategoryForm } from "@/features/add-category/ui/AddCategoryForm";
import { AddFlowerForm } from "@/features/add-flower/ui/AddFlowerForm";
import { useStore } from "@/app/providers/StoreProvider";
import {
  localizeSeedCategory,
  localizeSeedFlower,
  useI18n,
} from "@/shared/i18n";
import { getAdminToken, ADMIN_TOKEN_KEY } from "@/shared/api/client";
import AdminLogin from "./AdminLogin";
import AdminUsersPanel from "./AdminUsersPanel";
import type { Flower } from "@/entities/flower/model/types";

export default function AdminPage(): React.JSX.Element {
  const {
    categories,
    flowers,
    deleteCategory,
    deleteFlower,
    updateCategory,
    updateFlower,
  } = useStore();
  const { t, lang } = useI18n();
  const reduceMotion = useReducedMotion();
  const [search, setSearch] = useState("");
  const [editingCategory, setEditingCategory] = useState<string | null>(null);
  const [categoryName, setCategoryName] = useState("");
  const [editingFlower, setEditingFlower] = useState<Flower | null>(null);
  // Нет токена — показываем модалку входа вместо панели
  const [authed, setAuthed] = useState(() => Boolean(getAdminToken()));
  const [tab, setTab] = useState<"shop" | "users">("shop");

  // Хук должен вызываться до любого условного return, иначе React падает
  // с ошибкой «Rendered fewer hooks than expected» и страница становится белой
  const localizedFlowers = useMemo(
    () =>
      flowers.map((f) => ({
        flower: f,
        data: localizeSeedFlower(
          f.id,
          { name: f.name, description: f.description, care: f.care },
          lang,
        ),
      })),
    [flowers, lang],
  );

  if (!authed) {
    return (
      <Layout>
        <AdminLogin onSuccess={() => setAuthed(true)} />
      </Layout>
    );
  }

  if (tab === "users") {
    return (
      <Layout>
        <div className="container admin-dashboard">
          <div className="admin-topbar">
            <div>
              <p className="admin-eyebrow">{t.admin.eyebrow}</p>
              <h1>{t.admin.title}</h1>
            </div>
            <button
              className="btn btn-outline admin-logout-btn"
              onClick={() => {
                try {
                  sessionStorage.removeItem(ADMIN_TOKEN_KEY);
                  sessionStorage.removeItem("irose_admin_session");
                } catch {
                  /* noop */
                }
                setAuthed(false);
              }}
            >
              ⎋ {t.admin.logout}
            </button>
          </div>
          <div className="admin-tabs-nav" role="tablist">
            <motion.button
              role="tab"
              aria-selected={false}
              className="admin-tab"
              onClick={() => setTab("shop")}
              type="button"
              whileTap={reduceMotion ? undefined : { scale: 0.97 }}
            >
              <motion.span
                className="admin-tab-indicator"
                layoutId={reduceMotion ? undefined : "admin-tab"}
                aria-hidden="true"
              />
              🌸 {t.admin.tabCatalog}
            </motion.button>
            <motion.button
              role="tab"
              aria-selected={true}
              className="admin-tab active"
              onClick={() => setTab("users")}
              type="button"
              whileTap={reduceMotion ? undefined : { scale: 0.97 }}
            >
              <motion.span
                className="admin-tab-indicator"
                layoutId={reduceMotion ? undefined : "admin-tab"}
                aria-hidden="true"
              />
              👤 {t.admin.tabUsers}
            </motion.button>
          </div>
          <AdminUsersPanel />
        </div>
      </Layout>
    );
  }

  const filteredFlowers = localizedFlowers.filter(({ data }) =>
    data.name.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <Layout>
      <div className="container admin-dashboard">
        <div className="admin-topbar">
          <div>
            <p className="admin-eyebrow">{t.admin.eyebrow}</p>
            <h1>{t.admin.title}</h1>
          </div>
          <button
            className="btn btn-outline admin-logout-btn"
            onClick={() => {
              try {
                sessionStorage.removeItem(ADMIN_TOKEN_KEY);
                sessionStorage.removeItem("irose_admin_session");
              } catch {
                /* noop */
              }
              setAuthed(false);
            }}
          >
            ⎋ {t.admin.logout}
          </button>
        </div>
        <div className="admin-tabs-nav" role="tablist">
          <motion.button
            role="tab"
            aria-selected={true}
            className="admin-tab active"
            onClick={() => setTab("shop")}
            type="button"
            whileTap={reduceMotion ? undefined : { scale: 0.97 }}
          >
            <motion.span
              className="admin-tab-indicator"
              layoutId={reduceMotion ? undefined : "admin-tab"}
              aria-hidden="true"
            />
            🌸 {t.admin.tabCatalog}
          </motion.button>
          <motion.button
            role="tab"
            aria-selected={false}
            className="admin-tab"
            onClick={() => setTab("users")}
            type="button"
            whileTap={reduceMotion ? undefined : { scale: 0.97 }}
          >
            👤 {t.admin.tabUsers}
          </motion.button>
        </div>

        <div className="admin-stats">
          <div className="admin-stat">
            <span>{t.admin.statCategories}</span>
            <strong>{categories.length}</strong>
          </div>
          <div className="admin-stat">
            <span>{t.admin.statProducts}</span>
            <strong>{flowers.length}</strong>
          </div>
          <div className="admin-stat">
            <span>{t.admin.statAvgPrice}</span>
            <strong>
              {flowers.length
                ? Math.round(
                    flowers.reduce((s, f) => s + f.price, 0) / flowers.length,
                  )
                : 0}{" "}
              ₽
            </strong>
          </div>
        </div>
        <div className="admin-catalog-grid">
          <aside className="panel admin-category-panel">
            <h2>{t.admin.dashboardCats}</h2>
            <AddCategoryForm />
            <div className="admin-list">
              {categories.map((c) => (
                <div className="admin-list-row" key={c.id}>
                  {editingCategory === c.id ? (
                    <input
                      className="admin-inline-input"
                      value={categoryName}
                      onChange={(e) => setCategoryName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Escape") setEditingCategory(null);
                        if (e.key === "Enter")
                          void updateCategory(c.id, categoryName).then(() =>
                            setEditingCategory(null),
                          );
                      }}
                      autoFocus
                    />
                  ) : (
                    <div className="grow">
                      <b>{localizeSeedCategory(c.id, c.name, lang)}</b>
                      <small>
                        {flowers.filter((f) => f.categoryId === c.id).length}{" "}
                        {t.admin.itemsCount}
                      </small>
                    </div>
                  )}
                  <button
                    className="icon-btn"
                    aria-label={t.admin.rename}
                    onClick={() => {
                      setEditingCategory(c.id);
                      setCategoryName(c.name);
                    }}
                  >
                    ✎
                  </button>
                  <button
                    className="del-btn"
                    aria-label={t.admin.delete}
                    onClick={() => {
                      if (
                        window.confirm(
                          t.admin.deleteCatConfirm.replace("{name}", c.name),
                        )
                      )
                        void deleteCategory(c.id);
                    }}
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>
          </aside>

          <section className="panel admin-products-panel">
            <div className="admin-section-head">
              <h2>{t.admin.products}</h2>
              <input
                className="search-input"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t.admin.searchPlaceholder}
              />
            </div>
            <div className="admin-products">
              <div className="admin-add-product">
                <h3>{t.admin.addProduct}</h3>
                <AddFlowerForm />
              </div>
              <div className="admin-product-list">
                {filteredFlowers.map(({ flower: f, data }, index) => (
                  <motion.div
                    className="admin-product-row"
                    key={f.id}
                    layout
                    initial={reduceMotion ? false : { opacity: 0, y: 12 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.1 }}
                    transition={{
                      duration: reduceMotion ? 0 : 0.4,
                      delay: reduceMotion ? 0 : index * 0.04,
                    }}
                  >
                    <img src={f.image} alt={data.name} />
                    <div className="grow">
                      <b>{data.name}</b>
                      <small>
                        {localizeSeedCategory(
                          f.categoryId,
                          categories.find((c) => c.id === f.categoryId)?.name ??
                            t.admin.noCategory,
                          lang,
                        )}
                      </small>
                    </div>
                    <strong className="admin-product-price">{f.price} ₽</strong>
                    <button
                      className="icon-btn"
                      aria-label={t.admin.editFlower}
                      onClick={() => setEditingFlower(f)}
                    >
                      ✎
                    </button>
                    <button
                      className="del-btn"
                      aria-label={t.admin.delete}
                      onClick={() => {
                        if (
                          window.confirm(
                            t.admin.deleteFlowerConfirm.replace(
                              "{name}",
                              f.name,
                            ),
                          )
                        )
                          void deleteFlower(f.id);
                      }}
                    >
                      ✕
                    </button>
                  </motion.div>
                ))}
              </div>
            </div>
          </section>
        </div>
      </div>

      {editingFlower && (
        <FlowerEditModal
          flower={editingFlower}
          onClose={() => setEditingFlower(null)}
          onSave={async (flower) => {
            const ok = await updateFlower(editingFlower.id, flower);
            if (ok) setEditingFlower(null);
          }}
        />
      )}
    </Layout>
  );
}

function FlowerEditModal({
  flower,
  onClose,
  onSave,
}: {
  flower: Flower;
  onClose: () => void;
  onSave: (flower: Omit<Flower, "id">) => Promise<void>;
}): React.JSX.Element {
  const reduceMotion = useReducedMotion();
  const { categories } = useStore();
  const { t, lang } = useI18n();
  const [draft, setDraft] = useState<Omit<Flower, "id">>({
    name: flower.name,
    categoryId: flower.categoryId,
    price: flower.price,
    image: flower.image,
    description: flower.description,
    care: flower.care,
  });
  const [saving, setSaving] = useState(false);
  return (
    <div
      className="admin-modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-label={t.admin.editModalTitle}
    >
      <motion.div
        className="panel admin-edit-modal"
        initial={reduceMotion ? false : { opacity: 0, y: 36, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={
          reduceMotion
            ? { duration: 0.2 }
            : { type: "spring", stiffness: 300, damping: 24 }
        }
      >
        <div className="admin-section-head">
          <h2>{t.admin.editModalTitle}</h2>
          <button
            className="icon-btn"
            onClick={onClose}
            aria-label={t.admin.close}
          >
            ✕
          </button>
        </div>
        <div className="field">
          <label>{t.admin.nameLabel}</label>
          <input
            value={draft.name}
            onChange={(e) => setDraft({ ...draft, name: e.target.value })}
          />
        </div>
        <div className="field">
          <label>{t.admin.category}</label>
          <select
            value={draft.categoryId}
            onChange={(e) => setDraft({ ...draft, categoryId: e.target.value })}
          >
            <option value="">{t.admin.chooseCategory}</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {localizeSeedCategory(c.id, c.name, lang)}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label>{t.admin.priceLabel}</label>
          <input
            type="number"
            min="1"
            value={draft.price}
            onChange={(e) =>
              setDraft({ ...draft, price: Number(e.target.value) })
            }
          />
        </div>
        <div className="field">
          <label>{t.admin.image}</label>
          <input
            value={draft.image}
            onChange={(e) => setDraft({ ...draft, image: e.target.value })}
          />
        </div>
        <div className="field">
          <label>{t.admin.desc}</label>
          <textarea
            rows={4}
            value={draft.description}
            onChange={(e) =>
              setDraft({ ...draft, description: e.target.value })
            }
          />
        </div>
        <div className="field">
          <label>{t.admin.careLabel}</label>
          <input
            value={draft.care}
            onChange={(e) => setDraft({ ...draft, care: e.target.value })}
          />
        </div>
        <div className="admin-modal-actions">
          <button className="btn btn-outline" onClick={onClose}>
            {t.admin.cancel}
          </button>
          <button
            className="btn"
            disabled={saving}
            onClick={() => {
              setSaving(true);
              void onSave(draft).finally(() => setSaving(false));
            }}
          >
            {t.admin.save}
          </button>
        </div>
      </motion.div>
    </div>
  );
}
