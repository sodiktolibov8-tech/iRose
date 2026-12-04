import { useState } from "react";
import { NavLink } from "react-router-dom";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { useI18n } from "@/shared/i18n";

interface Item {
  to: string;
  icon: string;
  label: string;
  end?: boolean;
}

export function Sidebar(): React.JSX.Element {
  const { t } = useI18n();
  const reduceMotion = useReducedMotion();
  const [open, setOpen] = useState(false);

  const items: Item[] = [
    { to: "/", icon: "🏠", label: t.nav.home, end: true },
    { to: "/catalog", icon: "🌷", label: t.nav.catalog },
  ];

  const WHATSAPP_URL =
    "https://wa.me/992907161771?text=Здравствуйте!%20Хочу%20заказать%20букет%20🌷";
  const TELEGRAM_URL = "https://t.me/+992907161771";

  const contacts = [
    { href: WHATSAPP_URL, icon: "💬", label: t.home.whatsapp },
    { href: TELEGRAM_URL, icon: "✈️", label: t.home.telegram },
  ];

  const labelAnim = {
    initial: { opacity: 0, x: -14 },
    animate: { opacity: 1, x: 0 },
    exit: { opacity: 0, x: -14 },
    transition: { duration: 0.16 },
  };

  return (
    <motion.aside
      className={`sidebar-menu ${open ? "open" : ""}`}
      initial={reduceMotion ? false : { opacity: 0, x: -48 }}
      animate={{ opacity: 1, x: 0, width: open ? 200 : 64 }}
      transition={reduceMotion ? { duration: 0.2 } : { type: "spring", stiffness: 430, damping: 26 }}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <nav className="sidebar-nav">
        {items.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            title={item.label}
            className={({ isActive }) =>
              `sidebar-link ${isActive ? "active" : ""}`
            }
          >
            <span className="sidebar-icon">{item.icon}</span>
            <AnimatePresence>
              {open && (
                <motion.span {...labelAnim} className="sidebar-label">
                  {item.label}
                </motion.span>
              )}
            </AnimatePresence>
          </NavLink>
        ))}
      </nav>

      <div className="sidebar-separator" />

      <div className="sidebar-nav sidebar-contacts">
        {contacts.map((c) => (
          <a
            key={c.href}
            href={c.href}
            target="_blank"
            rel="noopener noreferrer"
            className="sidebar-link contact"
            title={c.label}
          >
            <span className="sidebar-icon">{c.icon}</span>
            <AnimatePresence>
              {open && (
                <motion.span {...labelAnim} className="sidebar-label">
                  {c.label}
                </motion.span>
              )}
            </AnimatePresence>
          </a>
        ))}
      </div>
    </motion.aside>
  );
}
