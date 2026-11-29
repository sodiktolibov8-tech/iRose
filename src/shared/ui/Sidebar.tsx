import { useState } from "react";
import { NavLink } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { useI18n } from "@/shared/i18n";

interface Item {
  to: string;
  icon: string;
  label: string;
  end?: boolean;
}

export function Sidebar(): React.JSX.Element {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);

  const items: Item[] = [
    { to: "/", icon: "🏠", label: t.nav.home, end: true },
    { to: "/catalog", icon: "🌷", label: t.nav.catalog },
    { to: "/account", icon: "👤", label: t.nav.account },
    { to: "/admin", icon: "🛠️", label: t.nav.admin },
  ];

  return (
    <motion.aside
      className={`sidebar ${open ? "open" : ""}`}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      animate={{ width: open ? 200 : 64 }}
      transition={{ type: "spring", stiffness: 260, damping: 26 }}
    >
      <div className="sidebar-handle">
        <motion.span
          animate={{ rotate: open ? 180 : 0 }}
          transition={{ duration: 0.3 }}
        >
          ❯
        </motion.span>
      </div>

      <nav className="sidebar-nav">
        {items.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) =>
              `sidebar-link ${isActive ? "active" : ""}`
            }
          >
            <span className="sidebar-icon">{item.icon}</span>
            <AnimatePresence>
              {open && (
                <motion.span
                  className="sidebar-label"
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -8 }}
                  transition={{ duration: 0.18 }}
                >
                  {item.label}
                </motion.span>
              )}
            </AnimatePresence>
          </NavLink>
        ))}
      </nav>
    </motion.aside>
  );
}
