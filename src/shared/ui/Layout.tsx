import { Link, NavLink } from "react-router-dom";
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
} from "framer-motion";
import type { ReactNode } from "react";
import { LivingBackground } from "./LivingBackground";
import { LangSwitch } from "./LangSwitch";
import { Sidebar } from "./Sidebar";
import { useI18n } from "@/shared/i18n";
import { useUser } from "@/app/providers/UserProvider";

/** Единый анимированный логотип iRose 🌸 (шапка и футер). */
export function Logo(): React.JSX.Element {
  const reduceMotion = useReducedMotion();
  return (
    <Link to="/" className="logo">
      <motion.span
        className="logo-i"
        whileHover={reduceMotion ? undefined : { rotate: [0, -16, 16, 0], scale: 1.28 }}
        transition={{ duration: 0.65 }}
      >
        i
      </motion.span>
      <motion.span
        className="logo-r"
        initial={reduceMotion ? false : { opacity: 0, y: -18, rotate: -20 }}
        animate={{ opacity: 1, y: 0, rotate: 0 }}
        transition={{ type: "spring", stiffness: 260, damping: 14 }}
        whileHover={reduceMotion ? undefined : {
          scale: 1.32,
          textShadow: "0 0 26px rgba(224, 92, 138, 0.95)",
          transition: { duration: 0.4 },
        }}
      >
        R
      </motion.span>
      <span className="logo-ose">ose</span>
      <motion.span
        className="logo-flower"
        animate={reduceMotion ? undefined : {
          rotate: [0, 18, -18, 0],
          scale: [1, 1.24, 1, 1],
        }}
        transition={reduceMotion ? undefined : { repeat: Infinity, duration: 3.8, ease: "easeInOut" }}
      >
        🌸
      </motion.span>
    </Link>
  );
}

export function Header(): React.JSX.Element {
  const { t } = useI18n();
  const { user } = useUser();
  const reduceMotion = useReducedMotion();

  return (
    <header>
      <ScrollProgress />
      <div className="container nav">
        <Logo />
        <nav>
          <ul>
            <li>
              <NavLink
                to="/"
                end
                className={({ isActive }) => (isActive ? "active" : "")}
              >
                {({ isActive }) => (
                  <>
                    {t.nav.home}
                    {isActive && (
                      <motion.span
                        className="nav-active-indicator"
                        layoutId={reduceMotion ? undefined : "header-nav"}
                        aria-hidden="true"
                      />
                    )}
                  </>
                )}
              </NavLink>
            </li>
            <li>
              <NavLink
                to="/catalog"
                className={({ isActive }) => (isActive ? "active" : "")}
              >
                {({ isActive }) => (
                  <>
                    {t.nav.catalog}
                    {isActive && (
                      <motion.span
                        className="nav-active-indicator"
                        layoutId={reduceMotion ? undefined : "header-nav"}
                        aria-hidden="true"
                      />
                    )}
                  </>
                )}
              </NavLink>
            </li>
          </ul>
        </nav>
        <div className="header-actions">
          <NavLink
            to="/profile"
            className={({ isActive }) =>
              `header-admin-link ${isActive ? "active" : ""}`
            }
            aria-label={t.common.profile}
          >
            <svg
              className="header-admin-icon"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path d="M12 12a4.2 4.2 0 1 0 0-8.4A4.2 4.2 0 0 0 12 12Zm0 2.1c-3.6 0-8 1.8-8 5.3V21h16v-1.6c0-3.5-4.4-5.3-8-5.3Z" />
            </svg>
            <span className="header-admin-label">
              {user ? user.name || user.username : t.common.profile}
            </span>
          </NavLink>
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

function ScrollProgress(): React.JSX.Element {
  const reduceMotion = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, {
    stiffness: 120,
    damping: 30,
    restDelta: 0.001,
  });

  return (
    <motion.div
      className="scroll-progress"
      style={{
        scaleX: reduceMotion ? scrollYProgress : progress,
        transformOrigin: "0% 50%",
      }}
      aria-hidden="true"
    />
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
  const reduceMotion = useReducedMotion();
  return (
    <>
      <LivingBackground />
      <Sidebar />
      <Header />
      <main style={{ minHeight: "70vh" }}>
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, ease: "easeOut" }}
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
  const reduceMotion = useReducedMotion();
  return (
    <AnimatePresence>
      {message && (
        <motion.div
          className="toast show"
          initial={reduceMotion ? false : { opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduceMotion ? undefined : { opacity: 0, y: 12 }}
          transition={{ duration: reduceMotion ? 0 : 0.22, ease: [0.22, 1, 0.36, 1] }}
        >
          {message}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
