import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Layout } from "@/shared/ui/Layout";
import { useUser, type UserProfile } from "@/app/providers/UserProvider";
import { useI18n } from "@/shared/i18n";
import { Reveal } from "@/shared/ui/Reveal";

type Mode = "auth" | "register";

/** Страница профиля: регистрация/вход, аватар и живое редактирование. */
export default function ProfilePage(): React.JSX.Element {
  const { user, register, login, logout, updateProfile } = useUser();

  return (
    <Layout>
      <div className="container profile-page">
        {user ? (
          <ProfileEditor
            user={user}
            onUpdate={updateProfile}
            onLogout={logout}
          />
        ) : (
          <Reveal className="profile-auth-reveal">
            <AuthPanel onLogin={login} onRegister={register} />
          </Reveal>
        )}
      </div>
    </Layout>
  );
}

/* ---------------------- Регистрация и вход ---------------------- */

function AuthPanel({
  onLogin,
  onRegister,
}: {
  onLogin: (u: string, p: string) => Promise<boolean>;
  onRegister: (u: string, e: string, p: string) => Promise<boolean>;
}): React.JSX.Element {
  const { t } = useI18n();
  const reduceMotion = useReducedMotion();
  const p = t.profile;
  const [mode, setMode] = useState<Mode>("auth");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = (event: React.FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    setError("");
    if (!username.trim() || !password) {
      setError(p.errFill);
      return;
    }
    if (mode === "register" && !email.trim()) {
      setError(p.errEmail);
      return;
    }
    setBusy(true);
    const action =
      mode === "register"
        ? onRegister(username, email, password)
        : onLogin(username, password);
    void action.then((ok) => {
      setBusy(false);
      if (!ok) setError(mode === "register" ? p.errTaken : p.errWrong);
    });
  };

  return (
    <div className="panel profile-auth ios-auth">
      <div className="ios-auth-head">
        <div className="ios-auth-badge" aria-hidden>
          🌸
        </div>
        <h1 className="ios-auth-title">
          {mode === "register" ? p.authCreateTitle : p.authWelcomeTitle}
        </h1>
        <p className="ios-auth-sub">
          {mode === "register" ? p.authCreateSub : p.authWelcomeSub}
        </p>
      </div>
      <div className="profile-tabs" role="tablist">
        <button
          role="tab"
          aria-selected={mode === "auth"}
          className={mode === "auth" ? "profile-tab active" : "profile-tab"}
          onClick={() => {
            setMode("auth");
            setError("");
          }}
          type="button"
        >
          {mode === "auth" && (
            <motion.span
              className="profile-tab-indicator"
              layoutId={reduceMotion ? undefined : "profile-tab"}
              aria-hidden="true"
            />
          )}
          {p.tabLogin}
        </button>
        <button
          role="tab"
          aria-selected={mode === "register"}
          className={mode === "register" ? "profile-tab active" : "profile-tab"}
          onClick={() => {
            setMode("register");
            setError("");
          }}
          type="button"
        >
          {mode === "register" && (
            <motion.span
              className="profile-tab-indicator"
              layoutId={reduceMotion ? undefined : "profile-tab"}
              aria-hidden="true"
            />
          )}
          {p.tabRegister}
        </button>
      </div>

      <form onSubmit={submit} noValidate>
        <div className="field">
          <label htmlFor="pu-name">{p.loginLabel}</label>
          <input
            id="pu-name"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder={p.loginPlaceholder}
            autoComplete="username"
            disabled={busy}
          />
        </div>
        {mode === "register" && (
          <div className="field">
            <label htmlFor="pu-email">Email</label>
            <input
              id="pu-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              autoComplete="email"
              disabled={busy}
            />
          </div>
        )}
        <div className="field">
          <label htmlFor="pu-pass">{p.passwordLabel}</label>
          <div className="pass-wrap">
            <input
              id="pu-pass"
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              autoComplete={
                mode === "register" ? "new-password" : "current-password"
              }
              disabled={busy}
            />
            <button
              type="button"
              className="eye-btn"
              aria-label={showPassword ? p.hidePassword : p.showPassword}
              onClick={() => setShowPassword((v) => !v)}
            >
              {showPassword ? "👁" : "🙈"}
            </button>
          </div>
        </div>
        <AnimatePresence mode="wait" initial={false}>
          {error && (
            <motion.div
              key={error}
              className="login-error"
              role="alert"
              initial={reduceMotion ? false : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduceMotion ? undefined : { opacity: 0, y: -4 }}
              transition={{ duration: reduceMotion ? 0 : 0.18 }}
            >
              {error}
            </motion.div>
          )}
        </AnimatePresence>
        <button
          className="btn-glass btn-glass-wide"
          type="submit"
          disabled={busy}
        >
          {busy ? "…" : mode === "register" ? p.authCreateTitle : p.submitLogin}
        </button>
        <p className="ios-footnote">{p.authFootnote}</p>
      </form>
    </div>
  );
}

/* ---------------- Аватар: круглая фото с камерой ---------------- */

function Avatar({
  user,
  onChange,
}: {
  user: UserProfile;
  onChange?: (dataUrl: string) => void;
}): React.JSX.Element {
  const { t } = useI18n();
  const p = t.profile;
  const fileRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const initials = (user.name || user.username)
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");

  const pick = (event: React.ChangeEvent<HTMLInputElement>): void => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || !onChange) return;
    if (!file.type.startsWith("image/")) {
      setError(p.errNotImage);
      return;
    }
    if (file.size > 3 * 1024 * 1024) {
      setError(p.errTooBig);
      return;
    }
    setError("");
    const reader = new FileReader();
    reader.onload = () => {
      onChange(String(reader.result));
      setOpen(false);
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="avatar-wrap">
      {user.avatar ? (
        <img className="avatar-img" src={user.avatar} alt={p.avatarAlt} />
      ) : (
        <div className="avatar-img avatar-fallback" aria-hidden>
          {initials || "🌸"}
        </div>
      )}
      {onChange && (
        <>
          <button
            type="button"
            className="avatar-cam"
            aria-label={p.changePhoto}
            aria-expanded={open}
            onClick={() => setOpen((o) => !o)}
          >
            📷
          </button>

          {/* Мини-панель управления фото профиля */}
          {open && (
            <div className="avatar-pop" role="menu">
              <p className="avatar-pop-title">{p.photoTitle}</p>
              <button
                type="button"
                role="menuitem"
                onClick={() => fileRef.current?.click()}
              >
                {p.uploadPhoto}
              </button>
              {user.avatar && (
                <button
                  type="button"
                  role="menuitem"
                  className="avatar-pop-danger"
                  onClick={() => {
                    onChange("");
                    setOpen(false);
                  }}
                >
                  {p.deletePhoto}
                </button>
              )}
              {error && (
                <span className="login-error" role="alert">
                  {error}
                </span>
              )}
            </div>
          )}
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            className="avatar-file"
            onChange={pick}
            aria-hidden
            tabIndex={-1}
          />
        </>
      )}
    </div>
  );
}

/* ------------- Профиль: редактирование в реальном времени ------------- */

function ProfileEditor({
  user,
  onUpdate,
  onLogout,
}: {
  user: UserProfile;
  onUpdate: (patch: Partial<Omit<UserProfile, "id">>) => Promise<boolean>;
  onLogout: () => void;
}): React.JSX.Element {
  const { t, lang } = useI18n();
  const reduceMotion = useReducedMotion();
  const p = t.profile;
  const { changePassword, deleteAccount } = useUser();
  const [draft, setDraft] = useState({
    name: user.name,
    username: user.username,
    email: user.email,
    phone: user.phone,
    bio: user.bio,
  });
  const [saved, setSaved] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [oldPass, setOldPass] = useState("");
  const [newPass, setNewPass] = useState("");
  const [showOld, setShowOld] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [passMsg, setPassMsg] = useState("");

  const flashSaved = (): void => {
    setSaved(true);
    window.setTimeout(() => setSaved(false), 1400);
  };

  // Живое сохранение: любое изменение поля сразу пишется в localStorage
  useEffect(() => {
    const timer = window.setTimeout(() => {
      void onUpdate(draft).then(flashSaved);
    }, 500);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draft]);

  const set =
    (key: keyof typeof draft) =>
    (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>): void =>
      setDraft((d) => ({ ...d, [key]: event.target.value }));

  const submitPassword = (event: React.FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    setPassMsg("");
    if (newPass.length < 6) {
      setPassMsg(p.passTooShort);
      return;
    }
    void changePassword(oldPass, newPass).then((ok) => {
      setPassMsg(ok ? p.passChanged : p.passWrong);
      if (ok) {
        setOldPass("");
        setNewPass("");
      }
    });
  };

  const locale = lang === "en" ? "en-GB" : lang === "es" ? "es-EC" : "ru-RU";
  const memberSince = new Date(user.createdAt).toLocaleDateString(locale, {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  return (
    <div className="profile-layout">
      {/* ----- Шапка профиля с аватаром ----- */}
      <Reveal className="profile-hero-reveal">
        <div className="panel profile-hero ios-hero">
          <div className="hero-shine" aria-hidden />
          <Avatar
            user={user}
            onChange={(dataUrl) => {
              void onUpdate({ avatar: dataUrl }).then(flashSaved);
            }}
          />
          <div className="hero-info">
            <div className="hero-name-row">
              <h1>{draft.name || user.username}</h1>
              <span className="hero-status" title={p.online}>
                <span className="status-dot" />
                {p.online}
              </span>
            </div>
            <p className="hero-username">@{draft.username}</p>
            <div className="hero-meta">
              <span className="hero-since">
                🌸 {p.memberSince.replace("{date}", memberSince)}
              </span>
              <span className="hero-bio" title={user.bio}>
                {user.bio || p.noBio}
              </span>
            </div>
          </div>
          <div className="hero-actions">
            <span className={saved ? "profile-saved visible" : "profile-saved"}>
              {p.saved}
            </span>
            <button
              className="btn-glass"
              onClick={() => setShowSettings((s) => !s)}
            >
              {p.settings}
            </button>
          </div>
        </div>
      </Reveal>

      {/* ----- Панель настроек ----- */}
      <AnimatePresence initial={false}>
        {showSettings && (
          <motion.div
            className="panel profile-settings"
            initial={reduceMotion ? false : { opacity: 0, y: -8, height: 0 }}
            animate={{ opacity: 1, y: 0, height: "auto" }}
            exit={reduceMotion ? undefined : { opacity: 0, y: -6, height: 0 }}
            transition={{
              duration: reduceMotion ? 0 : 0.28,
              ease: [0.22, 1, 0.36, 1],
            }}
            style={{ overflow: "hidden" }}
          >
            <h2>{p.settingsTitle}</h2>
            <form className="pass-form" onSubmit={submitPassword}>
              <div className="field">
                <label htmlFor="ps-old">{p.currentPassword}</label>
                <div className="pass-wrap">
                  <input
                    id="ps-old"
                    type={showOld ? "text" : "password"}
                    value={oldPass}
                    onChange={(e) => setOldPass(e.target.value)}
                    autoComplete="current-password"
                  />
                  <button
                    type="button"
                    className="eye-btn"
                    aria-label={showOld ? p.hidePassword : p.showPassword}
                    onClick={() => setShowOld((v) => !v)}
                  >
                    {showOld ? "👁" : "🙈"}
                  </button>
                </div>
              </div>
              <div className="field">
                <label htmlFor="ps-new">{p.newPassword}</label>
                <div className="pass-wrap">
                  <input
                    id="ps-new"
                    type={showNew ? "text" : "password"}
                    value={newPass}
                    onChange={(e) => setNewPass(e.target.value)}
                    autoComplete="new-password"
                  />
                  <button
                    type="button"
                    className="eye-btn"
                    aria-label={showNew ? p.hidePassword : p.showPassword}
                    onClick={() => setShowNew((v) => !v)}
                  >
                    {showNew ? "👁" : "🙈"}
                  </button>
                </div>
              </div>
              <AnimatePresence mode="wait" initial={false}>
                {passMsg && (
                  <motion.div
                    key={passMsg}
                    className="login-error"
                    role="alert"
                    initial={reduceMotion ? false : { opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={reduceMotion ? undefined : { opacity: 0, y: -4 }}
                    transition={{ duration: reduceMotion ? 0 : 0.18 }}
                  >
                    {passMsg}
                  </motion.div>
                )}
              </AnimatePresence>
              <button className="btn btn-sm" type="submit">
                {p.changePassword}
              </button>
            </form>
            <div className="danger-zone">
              <button
                className="btn btn-outline btn-sm danger-btn"
                onClick={() => {
                  if (window.confirm(p.deleteAccountConfirm)) deleteAccount();
                }}
              >
                {p.deleteAccount}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ----- Данные профиля: модульная панель как в iOS Settings ----- */}
      <Reveal className="profile-card-reveal">
        <div className="panel profile-card ios-groups">
          <div className="profile-head">
            <div>
              <h2>{p.personalData}</h2>
              <p className="profile-sub">{p.autoSave}</p>
            </div>
          </div>

          <div className="ios-group">
            <p className="ios-group-label">{p.groupIdentity}</p>
            <div className="ios-row">
              <span className="ios-row-icon i-blue">👤</span>
              <label htmlFor="pp-name">{p.nameLabel}</label>
              <input id="pp-name" value={draft.name} onChange={set("name")} />
            </div>
            <div className="ios-row">
              <span className="ios-row-icon i-purple">＠</span>
              <label htmlFor="pp-username">{p.loginName}</label>
              <input
                id="pp-username"
                value={draft.username}
                onChange={set("username")}
              />
            </div>
          </div>

          <div className="ios-group">
            <p className="ios-group-label">{p.groupContacts}</p>
            <div className="ios-row">
              <span className="ios-row-icon i-red">✉️</span>
              <label htmlFor="pp-email">Email</label>
              <input
                id="pp-email"
                type="email"
                value={draft.email}
                onChange={set("email")}
              />
            </div>
            <div className="ios-row">
              <span className="ios-row-icon i-green">📞</span>
              <label htmlFor="pp-phone">{p.phoneLabel}</label>
              <input
                id="pp-phone"
                value={draft.phone}
                onChange={set("phone")}
                placeholder="+7 900 000-00-00"
              />
            </div>
          </div>

          <div className="ios-group">
            <p className="ios-group-label">{p.groupAbout}</p>
            <textarea
              id="pp-bio"
              rows={3}
              value={draft.bio}
              onChange={set("bio")}
              placeholder={p.bioPlaceholder}
            />
          </div>

          <button className="btn-glass btn-glass-wide" onClick={onLogout}>
            {p.logout}
          </button>
        </div>
      </Reveal>
    </div>
  );
}
