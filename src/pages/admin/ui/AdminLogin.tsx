import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { z } from "zod";
import { validate } from "@/shared/lib/validate";
import { api, ADMIN_TOKEN_KEY, isLocalMode } from "@/shared/api/client";
import { useI18n } from "@/shared/i18n";

const ADMIN_SESSION_KEY = "irose_admin_session";

/** Zod-схема формы входа */
const makeLoginSchema = (mUser: string, mPass: string) =>
  z.object({
    username: z.string().trim().min(1, mUser),
    password: z.string().min(1, mPass),
  });

export default function AdminLogin({
  onSuccess,
}: {
  onSuccess: () => void;
}): React.JSX.Element {
  const reduceMotion = useReducedMotion();
  const { t } = useI18n();
  const c = t.common;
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
    const validation = validate(
      makeLoginSchema(c.adminFillUser, c.adminFillPass),
      { username, password },
    );
    if (!validation.ok) {
      setErrors(validation.errors);
      return;
    }
    setErrors({});
    setLoading(true);
    void api.auth
      .login(validation.data!.username, validation.data!.password)
      .then((result) => {
        if (!result.ok || !result.data?.token) {
          setError(
            result.status === 401 ? c.adminWrongCreds : c.adminAuthError,
          );
          return;
        }
        try {
          sessionStorage.setItem(ADMIN_SESSION_KEY, "true");
          sessionStorage.setItem(ADMIN_TOKEN_KEY, result.data.token);
        } catch {
          setError(c.adminSaveError);
          return;
        }
        onSuccess();
      })
      .catch(() => setError(c.adminAuthError))
      .finally(() => setLoading(false));
  };

  const demoHint = c.adminDemoHint
    .replace("{login}", import.meta.env.VITE_ADMIN_USERNAME || "admin")
    .replace("{password}", import.meta.env.VITE_ADMIN_PASSWORD || "admin");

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
          <h2>{c.adminLoginTitle}</h2>
          <p className="login-sub">{c.adminLoginSub}</p>
          {isLocalMode && <p className="login-hint">{demoHint}</p>}
        </div>

        <form onSubmit={submit} noValidate>
          <div className="field">
            <label htmlFor="admin-username">{c.adminUsername}</label>
            <input
              id="admin-username"
              name="username"
              autoComplete="username"
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              placeholder={c.adminUsernamePlaceholder}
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
            <label htmlFor="admin-password">{c.adminPassword}</label>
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
                placeholder={c.adminPasswordPlaceholder}
                disabled={loading}
              />
              <button
                type="button"
                className="eye-btn"
                aria-label={showPassword ? c.adminHidePassword : c.adminShowPassword}
                onClick={() => setShowPassword((current) => !current)}
              >
                {showPassword ? "◉" : "◎"}
              </button>
            </div>
            {capsLock && <span className="caps-hint">{c.adminCapsLock}</span>}
            {errors.password && (
              <span className="login-error" role="alert">
                {errors.password}
              </span>
            )}
          </div>

          <AnimatePresence mode="wait" initial={false}>
            {error && (
              <motion.div
                key={error}
                className="login-error login-error-shake"
                role="alert"
                initial={reduceMotion ? false : { opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduceMotion ? undefined : { opacity: 0, y: -4 }}
                transition={{ duration: reduceMotion ? 0 : 0.28 }}
              >
                {error}
              </motion.div>
            )}
          </AnimatePresence>

          <button type="submit" className="btn login-btn" disabled={loading}>
            {loading ? c.adminCheck : c.adminEnter}
          </button>
        </form>
      </motion.div>
    </div>
  );
}
