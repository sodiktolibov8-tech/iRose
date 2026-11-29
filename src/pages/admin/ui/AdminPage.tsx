import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Layout } from "@/shared/ui/Layout";
import { AddCategoryForm } from "@/features/add-category/ui/AddCategoryForm";
import { AddFlowerForm } from "@/features/add-flower/ui/AddFlowerForm";
import { useStore } from "@/app/providers/StoreProvider";
import { api } from "@/shared/api/client";
import type { Flower } from "@/entities/flower/model/types";
import { animate, stagger, utils } from "@/shared/lib/useAnime";

const USERNAME_RE = /^[a-zA-Z0-9_]{3,20}$/;

function LoginModal(): React.JSX.Element {
  const { login, register } = useStore();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [username, setUsername] = useState("ali");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const userRef = useRef<HTMLInputElement | null>(null);
  const overlayRef = useRef<HTMLDivElement | null>(null);
  const cardRef = useRef<HTMLDivElement | null>(null);
  const iconRef = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const overlay = overlayRef.current;
    const card = cardRef.current;
    const icon = iconRef.current;
    if (!overlay || !card) return;

    if (reduceMotion) {
      utils.set([overlay, card], { opacity: 1, scale: 1, translateY: 0 });
      userRef.current?.focus();
      return;
    }

    // Вся анимация появления — на anime.js, без дублирующих CSS-keyframes.
    utils.set(overlay, { opacity: 0 });
    utils.set(card, { opacity: 0, translateY: 24, scale: 0.96 });

    const targets = card.querySelectorAll(".login-head, .field, .login-btn, .hint-row");
    utils.set(targets, { opacity: 0, translateY: 10 });
    if (icon) utils.set(icon, { scale: 0.6, rotate: -12 });

    const a = animate(overlay, { opacity: [0, 1], duration: 200, ease: "linear" });
    const c = animate(card, {
      opacity: [0, 1],
      translateY: [24, 0],
      scale: [0.96, 1],
      duration: 420,
      ease: "outExpo",
    });
    const inner = animate(targets, {
      opacity: [0, 1],
      translateY: [10, 0],
      delay: stagger(45, { start: 160 }),
      duration: 320,
      ease: "outCubic",
    });
    const d = icon
      ? animate(icon, {
          scale: [0.6, 1.08, 1],
          rotate: [-12, 4, 0],
          duration: 520,
          delay: 120,
          ease: "outCubic",
        })
      : undefined;

    window.setTimeout(() => userRef.current?.focus(), 220);
    return () => { a.pause(); c.pause(); inner.pause(); d?.pause(); };
  }, []);

  useEffect(() => {
    if (!error || !cardRef.current) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const shake = animate(cardRef.current, {
      translateX: [0, -8, 8, -5, 5, 0],
      duration: 380,
      ease: "outQuad",
    });
    return () => {
      shake.pause();
    };
  }, [error]);

  const submit = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault();
    setError(null);
    if (!USERNAME_RE.test(username)) return setError("Логин: 3–20 символов, латиница, цифры и _");
    if (password.length < 3) return setError("Пароль должен быть не короче 3 символов");
    setSubmitting(true);
    try {
      const res = mode === "login" ? await login(username, password) : await register(username, password);
      if (!res.ok) setError(res.error ?? "Ошибка входа");
    } catch {
      setError("Не удалось связаться с сервером");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div ref={overlayRef} className="login-overlay">
      <div ref={cardRef} className="panel login-card">
        <div className="login-head">
          <span ref={iconRef} className="login-icon">🛠️</span>
          <h2>{mode === "login" ? "Вход в админку" : "Регистрация"}</h2>
          <p className="login-sub">{mode === "login" ? "Управление каталогом irose" : "Создание аккаунта покупателя"}</p>
        </div>
        <form onSubmit={submit} autoComplete="on">
          <div className="field">
            <label htmlFor="lName">Логин</label>
            <input id="lName" ref={userRef} value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" />
          </div>
          <div className="field">
            <label htmlFor="lPass">Пароль</label>
            <div className="pass-wrap">
              <input id="lPass" type={showPass ? "text" : "password"} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete={mode === "login" ? "current-password" : "new-password"} />
              <button type="button" className="eye-btn" onClick={() => setShowPass(!showPass)} aria-label={showPass ? "Скрыть пароль" : "Показать пароль"}>{showPass ? "🙈" : "👁"}</button>
            </div>
          </div>
          {error && <div className="login-error" role="alert">⛔ {error}</div>}
          <button className="btn login-btn" type="submit" disabled={submitting}>{submitting ? "Входим..." : mode === "login" ? "Войти" : "Создать аккаунт"}</button>
          <div className="hint-row">
            <span>Доступ только для администратора</span>
            <button type="button" className="link-btn" disabled={submitting} onClick={() => setMode(mode === "login" ? "register" : "login")}>{mode === "login" ? "Создать аккаунт" : "Вход"}</button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function AdminPage(): React.JSX.Element {
  const { categories, flowers, role, logout, deleteCategory, deleteFlower, updateCategory, updateFlower } = useStore();
  const [tab, setTab] = useState<"catalog" | "orders" | "users">("catalog");
  const [search, setSearch] = useState("");
  const [orders, setOrders] = useState<Array<Record<string, unknown>>>([]);
  const [users, setUsers] = useState<Array<Record<string, unknown>>>([]);
  const [editingCategory, setEditingCategory] = useState<string | null>(null);
  const [categoryName, setCategoryName] = useState("");
  const [editingFlower, setEditingFlower] = useState<Flower | null>(null);

  useEffect(() => {
    if (role !== "admin") return;
    if (tab === "orders") void api.admin.orders().then((r) => r.data && setOrders(r.data));
    if (tab === "users") void api.admin.users().then((r) => r.data && setUsers(r.data));
  }, [role, tab]);

  if (!role) return <Layout><LoginModal /></Layout>;

  const filteredFlowers = flowers.filter((f) => f.name.toLowerCase().includes(search.toLowerCase()));

  return (
    <Layout>
      <div className="container admin-dashboard">
        <div className="admin-topbar">
          <div>
            <p className="admin-eyebrow">Панель управления</p>
            <h1>Администратор</h1>
          </div>
          <div className="admin-top-actions">
            <span className="badge">Роль: {role}</span>
            <button className="btn btn-outline" onClick={() => void logout()}>Выйти</button>
          </div>
        </div>

        {role === "admin" ? (
          <>
            <div className="admin-stats">
              <div className="admin-stat"><span>Категории</span><strong>{categories.length}</strong></div>
              <div className="admin-stat"><span>Товары</span><strong>{flowers.length}</strong></div>
              <div className="admin-stat"><span>Средняя цена</span><strong>{flowers.length ? Math.round(flowers.reduce((s, f) => s + f.price, 0) / flowers.length) : 0} ₽</strong></div>
            </div>

            <div className="admin-tabs" role="tablist">
              <button className={tab === "catalog" ? "active" : ""} onClick={() => setTab("catalog")}>Каталог</button>
              <button className={tab === "orders" ? "active" : ""} onClick={() => setTab("orders")}>Заказы</button>
              <button className={tab === "users" ? "active" : ""} onClick={() => setTab("users")}>Пользователи</button>
            </div>

            {tab === "catalog" && (
              <div className="admin-catalog-grid">
                <aside className="panel admin-category-panel">
                  <h2>Категории</h2>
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
                              if (e.key === "Enter") void updateCategory(c.id, categoryName).then(() => setEditingCategory(null));
                            }}
                            autoFocus
                          />
                        ) : (
                          <div className="grow"><b>{c.name}</b><small>{flowers.filter((f) => f.categoryId === c.id).length} товаров</small></div>
                        )}
                        <button className="icon-btn" aria-label="Переименовать" onClick={() => { setEditingCategory(c.id); setCategoryName(c.name); }}>✎</button>
                        <button className="del-btn" aria-label="Удалить" onClick={() => { if (window.confirm(`Удалить категорию «${c.name}»?`)) void deleteCategory(c.id); }}>✕</button>
                      </div>
                    ))}
                  </div>
                </aside>

                <section className="panel admin-products-panel">
                  <div className="admin-section-head">
                    <h2>Товары</h2>
                    <input className="search-input" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Поиск по названию…" />
                  </div>
                  <div className="admin-products">
                    <div className="admin-add-product"><h3>Добавить товар</h3><AddFlowerForm /></div>
                    <div className="admin-product-list">
                      {filteredFlowers.map((f) => (
                        <motion.div className="admin-product-row" key={f.id} layout>
                          <img src={f.image} alt={f.name} />
                          <div className="grow">
                            <b>{f.name}</b>
                            <small>{categories.find((c) => c.id === f.categoryId)?.name ?? "Без категории"}</small>
                          </div>
                          <strong className="admin-product-price">{f.price} ₽</strong>
                          <button className="icon-btn" aria-label="Редактировать" onClick={() => setEditingFlower(f)}>✎</button>
                          <button className="del-btn" aria-label="Удалить" onClick={() => { if (window.confirm(`Удалить «${f.name}»?`)) void deleteFlower(f.id); }}>✕</button>
                        </motion.div>
                      ))}
                    </div>
                  </div>
                </section>
              </div>
            )}

            {tab === "orders" && (
              <section className="panel">
                <h2>Все заказы</h2>
                {orders.length === 0 ? <p className="admin-empty">Заказов пока нет</p> : (
                  <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>ID</th><th>Клиент</th><th>Товар</th><th>Кол-во</th><th>Сумма</th><th>Статус</th></tr></thead><tbody>{orders.map((o) => <tr key={String(o.id)}><td>#{String(o.id)}</td><td>{String(o.username)}</td><td>{String(o.flower_name)}</td><td>{String(o.quantity)}</td><td>{String(o.total)} ₽</td><td><span className="status-badge">{String(o.status)}</span></td></tr>)}</tbody></table></div>
                )}
              </section>
            )}

            {tab === "users" && (
              <section className="panel">
                <h2>Пользователи</h2>
                {users.length === 0 ? <p className="admin-empty">Пользователей пока нет</p> : (
                  <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>ID</th><th>Логин</th><th>Роль</th><th>Создан</th></tr></thead><tbody>{users.map((u) => <tr key={String(u.id)}><td>#{String(u.id)}</td><td>{String(u.username)}</td><td><span className={u.role === "admin" ? "status-badge admin" : "status-badge"}>{String(u.role)}</span></td><td>{String(u.created_at)}</td></tr>)}</tbody></table></div>
                )}
              </section>
            )}
          </>
        ) : (
          <section className="panel admin-no-access"><h2>Недостаточно прав</h2><p>Эта панель доступна только администраторам.</p></section>
        )}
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

function FlowerEditModal({ flower, onClose, onSave }: { flower: Flower; onClose: () => void; onSave: (flower: Omit<Flower, "id">) => Promise<void> }): React.JSX.Element {
  const { categories } = useStore();
  const [draft, setDraft] = useState<Omit<Flower, "id">>({ name: flower.name, categoryId: flower.categoryId, price: flower.price, image: flower.image, description: flower.description, care: flower.care });
  const [saving, setSaving] = useState(false);
  return (
    <div className="admin-modal-overlay" role="dialog" aria-modal="true" aria-label="Редактировать товар">
      <motion.div className="panel admin-edit-modal" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
        <div className="admin-section-head"><h2>Редактировать товар</h2><button className="icon-btn" onClick={onClose} aria-label="Закрыть">✕</button></div>
        <div className="field"><label>Название</label><input value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} /></div>
        <div className="field"><label>Категория</label><select value={draft.categoryId} onChange={(e) => setDraft({ ...draft, categoryId: e.target.value })}><option value="">— выберите —</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
        <div className="field"><label>Цена (₽)</label><input type="number" min="1" value={draft.price} onChange={(e) => setDraft({ ...draft, price: Number(e.target.value) })} /></div>
        <div className="field"><label>URL изображения</label><input value={draft.image} onChange={(e) => setDraft({ ...draft, image: e.target.value })} /></div>
        <div className="field"><label>Описание</label><textarea rows={4} value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} /></div>
        <div className="field"><label>Уход</label><input value={draft.care} onChange={(e) => setDraft({ ...draft, care: e.target.value })} /></div>
        <div className="admin-modal-actions"><button className="btn btn-outline" onClick={onClose}>Отмена</button><button className="btn" disabled={saving} onClick={() => { setSaving(true); void onSave(draft).finally(() => setSaving(false)); }}>Сохранить</button></div>
      </motion.div>
    </div>
  );
}
