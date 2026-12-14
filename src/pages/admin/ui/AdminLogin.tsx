import { useState } from "react";
import { motion } from "framer-motion";
import { z } from "zod";
import { validate } from "@/shared/lib/validate";
import { ADMIN_TOKEN_KEY } from "@/shared/api/client";

const ADMIN_SESSION_KEY = "irose_admin_session";

/** Постоянные данные входа в админку (локальная проверка, без сервера). */
const ADMIN_USERNAME = "admin";
const ADMIN_PASSWORD = "irose2026";
const ADMIN_LOCAL_TOKEN = "local-admin-token";

/** Zod-схема формы входа */
const loginSchema = z.object({
  username: z.string().trim().min(1, "Введите имя пользователя"),
  password: z.string().min(1, "Введите пароль"),
});

export default function AdminLogin({
  onSuccess,
}: {
  onSuccess: () => void;
}): React.JSX.Element {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [capsLock, setCapsLock] = useState(false);

  const submit = (event: React.FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    setError("");

    // Валидация формы через zod
    const validation = validate(loginSchema, { username, password });
    if (!validation.ok) {
      setErrors(validation.errors);
      return;
    }
    setErrors({});
    setLoading(true);

    // Постоянный пароль: проверяем локально, без запроса к серверу
    const okAuth =
      validation.data!.username.toLowerCase() === ADMIN_USERNAME &&
      validation.data!.password === ADMIN_PASSWORD;
    setLoading(false);

    if (!okAuth) {
      setError("Неверное имя или пароль");
      return;
    }

    sessionStorage.setItem(ADMIN_SESSION_KEY, "true");
    sessionStorage.setItem(ADMIN_TOKEN_KEY, ADMIN_LOCAL_TOKEN);
    onSuccess();
  };

  return (
    <div className="login-overlay">
      <motion.div
        className="login-card"
        initial={{ opacity: 0, y: 18, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.24, ease: "easeOut" }}
      >
        <div className="login-head">
          <div className="login-icon" aria-hidden="true">
            🔐
          </div>
          <h2>Вход в админку</h2>
          <p className="login-sub">Введите данные администратора iRose</p>
        </div>

        <form onSubmit={submit} noValidate>
          <div className="field">
            <label htmlFor="admin-username">Имя пользователя</label>
            <input
              id="admin-username"
              name="username"
              autoComplete="username"
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              placeholder="али"
              disabled={loading}
              autoFocus
            />
            {errors.username && (
              <span className="login-error" role="alert">
                {errors.username}
              </span>
            )}
          </div>

          <div className="field">
            <label htmlFor="admin-password">Пароль</label>
            <div className="pass-wrap">
              <input
                id="admin-password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                onKeyUp={(event) =>
                  setCapsLock(event.getModifierState("CapsLock"))
                }
                placeholder="али"
                disabled={loading}
              />
              <button
                type="button"
                className="eye-btn"
                aria-label={showPassword ? "Скрыть пароль" : "Показать пароль"}
                onClick={() => setShowPassword((current) => !current)}
              >
                {showPassword ? "◉" : "◎"}
              </button>
            </div>
            {capsLock && <span className="caps-hint">Caps Lock включён</span>}
            {errors.password && (
              <span className="login-error" role="alert">
                {errors.password}
              </span>
            )}
          </div>

          {error && (
            <div className="login-error" role="alert">
              {error}
            </div>
          )}

          <button type="submit" className="btn login-btn" disabled={loading}>
            {loading ? "Проверка..." : "Войти"}
          </button>
        </form>
      </motion.div>
    </div>
  );
}
