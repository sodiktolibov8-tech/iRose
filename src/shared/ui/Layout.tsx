import { Link, NavLink } from "react-router-dom";
import { motion } from "framer-motion";
import type { ReactNode } from "react";
import { LivingBackground } from "./LivingBackground";
import { LangSwitch } from "./LangSwitch";
import { Sidebar } from "./Sidebar";
import { useI18n } from "@/shared/i18n";

/** Единый анимированный логотип iRose 🌸 (шапка и футер). */
export function Logo(): React.JSX.Element {
  return (
    <Link to="/" className="logo">
      <motion.span
        className="logo-i"
        whileHover={{ rotate: [0, -10, 10, 0], scale: 1.2 }}
        transition={{ duration: 0.5 }}
      >
        i
      </motion.span>
      <motion.span
        className="logo-r"
        initial={{ opacity: 0, y: -18, rotate: -20 }}
        animate={{ opacity: 1, y: 0, rotate: 0 }}
        transition={{ type: "spring", stiffness: 260, damping: 14 }}
        whileHover={{
          scale: 1.25,
          textShadow: "0 0 18px rgba(224, 92, 138, 0.8)",
          transition: { duration: 0.3 },
        }}
      >
        R
      </motion.span>
      <span className="logo-ose">ose</span>
      <motion.span
        className="logo-flower"
        animate={{
          rotate: [0, 12, -12, 0],
          scale: [1, 1.15, 1, 1],
        }}
        transition={{ repeat: Infinity, duration: 5, ease: "easeInOut" }}
      >
        🌸
      </motion.span>
    </Link>
  );
}

export function Header(): React.JSX.Element {
  const { t } = useI18n();
  const linkClass = ({ isActive }: { isActive: boolean }): string =>
    isActive ? "active" : "";

  return (
    <header>
      <div className="container nav">
        <Logo />
        <nav>
          <ul>
            <li>
              <NavLink to="/" end className={linkClass}>
                {t.nav.home}
              </NavLink>
            </li>
            <li>
              <NavLink to="/catalog" className={linkClass}>
                {t.nav.catalog}
              </NavLink>
            </li>
            <li>
              <NavLink to="/account" className={linkClass}>
                {t.nav.account}
              </NavLink>
            </li>
          </ul>
        </nav>
        <div className="header-actions">
          <NavLink
            to="/admin"
            className={({ isActive }) =>
              `header-admin-link ${isActive ? "active" : ""}`
            }
            aria-label={t.nav.admin}
          >
            <svg
              className="header-admin-icon"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path d="M14.7 6.3a4 4 0 0 0-5-5l2.1 2.1-2.8 2.8-2.1-2.1a4 4 0 0 0 5 5l6.7 6.7a1.8 1.8 0 1 0 2.5-2.5l-6.4-6.9Z" />
              <path d="M7.1 12.1 12 17l-5 5H2v-5l5.1-4.9Z" />
            </svg>
            <span className="header-admin-label">{t.nav.admin}</span>
          </NavLink>
          <LangSwitch />
        </div>
      </div>
    </header>
  );
}

export function Footer(): React.JSX.Element {
  const { t } = useI18n();
  return (
    <footer>
      <div className="container">
        <Logo />
        <p>{t.footer}</p>
      </div>
    </footer>
  );
}

export function Layout({
  children,
}: {
  children: ReactNode;
}): React.JSX.Element {
  return (
    <>
      <LivingBackground />
      <Sidebar />
      <Header />
      <main style={{ minHeight: "70vh" }}>
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: "easeOut" }}
        >
          {children}
        </motion.div>
      </main>
      <Footer />
    </>
  );
}

export function Toast({
  message,
}: {
  message: string | null;
}): React.JSX.Element | null {
  if (!message) return null;
  return (
    <motion.div
      className="toast show"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 20 }}
    >
      {message}
    </motion.div>
  );
}
