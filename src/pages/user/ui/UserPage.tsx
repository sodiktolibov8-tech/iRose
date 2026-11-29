import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Layout } from "@/shared/ui/Layout";
import { useStore } from "@/app/providers/StoreProvider";
import { api, auth } from "@/shared/api/client";
import { animate, utils, stagger } from "@/shared/lib/useAnime";

function UserLogin(): React.JSX.Element {
  const { login, register } = useStore();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const iconRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!cardRef.current || !wrapRef.current) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const wrap = wrapRef.current;
    const card = cardRef.current;
    const icon = iconRef.current;
    const fields = card.querySelectorAll(".admin-eyebrow, h1, .account-login-subtitle, .field, .login-error, .btn, .account-login-links");
    utils.set(fields, { opacity: 0, translateY: 8 });
    if (icon) utils.set(icon, { scale: 0.92, rotate: -6 });
    const a = animate(wrap, { opacity: [0, 1], duration: 180, ease: "linear" });
    const c = animate(fields, {
      opacity: [0, 1],
      translateY: [10, 0],
      delay: stagger(35, { start: 120 }),
      duration: 300,
      ease: "outExpo",
    });
    const d = icon
      ? animate(icon, {
          scale: [0.9, 1],
          rotate: [-8, 0],
          duration: 320,
          delay: 70,
          ease: "outCubic",
        })
      : undefined;
    return () => { a.pause(); c.pause(); d?.pause(); };
  }, []);

  useEffect(() => {
    if (!error || !cardRef.current) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const shake = animate(cardRef.current, {
      translateX: [0, -7, 7, -4, 4, 0],
      duration: 380,
      ease: "outQuad",
    });
    return () => {
      shake.pause();
    };
  }, [error]);

  const submit = async (event: React.FormEvent): Promise<void> => {
    event.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const result = mode === "login"
        ? await login(username, password)
        : await register(username, password);
      if (!result.ok) setError(result.error ?? "Не удалось войти");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div ref={wrapRef} className="account-login-wrap login-overlay-enter">
      <div ref={cardRef} className="panel account-login-card login-card-enter">
        <div ref={iconRef} className="account-login-icon">🌸</div>
        <p className="admin-eyebrow">Личный кабинет</p>
        <h1>{mode === "login" ? "Добро пожаловать" : "Создать аккаунт"}</h1>
        <p className="account-login-subtitle">
          {mode === "login"
            ? "Войдите, чтобы смотреть заказы и оформлять покупки"
            : "Создайте аккаунт покупателя irose"}
        </p>
        <form onSubmit={submit}>
          <div className="field">
            <label htmlFor="accountName">Логин</label>
            <input id="accountName" value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" />
          </div>
          <div className="field">
            <label htmlFor="accountPassword">Пароль</label>
            <input id="accountPassword" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete={mode === "login" ? "current-password" : "new-password"} />
          </div>
          {error && <div className="login-error" role="alert">⛔ {error}</div>}
          <button className="btn login-btn" type="submit" disabled={submitting}>
            {submitting ? "Подождите..." : mode === "login" ? "Войти" : "Зарегистрироваться"}
          </button>
          <button
            type="button"
            className="link-btn account-login-links"
            onClick={() => { setMode(mode === "login" ? "register" : "login"); setError(null); }}
          >
            {mode === "login" ? "Нет аккаунта? Создать" : "Уже есть аккаунт? Войти"}
          </button>
        </form>
      </div>
    </div>
  );
}

export default function UserPage(): React.JSX.Element {
  const { role, flowers, logout } = useStore();
  const [username, setUsername] = useState("Пользователь");
  const [orders, setOrders] = useState<Array<Record<string, unknown>>>([]);
  const [loading, setLoading] = useState(true);
  const pageRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!role) {
      setLoading(false);
      return;
    }
    void Promise.all([auth.me(), api.orders.list()]).then(([me, orderResponse]) => {
      if (me.data?.username) setUsername(me.data.username);
      if (orderResponse.data) setOrders(orderResponse.data);
      setLoading(false);
    });
  }, [role]);

  useEffect(() => {
    if (!role || !pageRef.current) return;
    const targets = pageRef.current.querySelectorAll(".account-hero, .account-stat, .account-order");
    utils.set(targets, { opacity: 0, translateY: 24 });
    const anim = animate(targets, {
      opacity: [0, 1],
      translateY: [24, 0],
      delay: stagger(90),
      duration: 650,
      ease: "outExpo",
    });
    return () => {
      anim.pause();
    };
  }, [role, loading]);

  if (!role) {
    return <Layout><UserLogin /></Layout>;
  }

  const totalSpent = orders.reduce((sum, order) => sum + Number(order.total || 0), 0);

  return (
    <Layout>
      <div ref={pageRef} className="container account-page">
        <section className="account-hero">
          <div>
            <p className="admin-eyebrow">Личный кабинет</p>
            <h1>Привет, {username} 🌸</h1>
            <p>Здесь собраны ваши покупки и активные заказы irose.</p>
          </div>
          <button className="btn btn-outline" onClick={() => void logout()}>Выйти</button>
        </section>

        <div className="account-stats">
          <div className="account-stat">
            <span>Заказов</span>
            <strong>{orders.length}</strong>
          </div>
          <div className="account-stat">
            <span>Потрачено</span>
            <strong>{Math.round(totalSpent)} ₽</strong>
          </div>
          <div className="account-stat">
            <span>Статус</span>
            <strong>{role === "admin" ? "Админ" : "Покупатель"}</strong>
          </div>
        </div>

        <section className="panel account-orders">
          <div className="account-section-head">
            <div>
              <p className="admin-eyebrow">История</p>
              <h2>Мои заказы</h2>
            </div>
            <Link className="btn" to="/catalog">В каталог</Link>
          </div>

          {loading ? (
            <div className="account-loading"><span />Загружаем заказы...</div>
          ) : orders.length === 0 ? (
            <div className="account-empty">
              <span>🌷</span>
              <h3>Заказов пока нет</h3>
              <p>Выберите цветы в каталоге и оформите первый заказ.</p>
              <Link className="btn" to="/catalog">Выбрать цветы</Link>
            </div>
          ) : (
            <div className="account-order-list">
              {orders.map((order) => {
                const flower = flowers.find((item) => item.id === String(order.flower_id));
                return (
                  <article className="account-order" key={String(order.id)}>
                    {flower?.image && <img src={flower.image} alt={flower.name} />}
                    <div className="grow">
                      <small>Заказ #{String(order.id)}</small>
                      <h3>{flower?.name ?? "Цветочная композиция"}</h3>
                      <span>{String(order.quantity)} шт. · {String(order.created_at ?? "")}</span>
                    </div>
                    <div className="account-order-total">
                      <strong>{String(order.total)} ₽</strong>
                      <span className="status-badge">{String(order.status)}</span>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </Layout>
  );
}
