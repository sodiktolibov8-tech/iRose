import { useEffect, useRef, useState } from "react";
import { NavLink } from "react-router-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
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
  const sidebarRef = useRef<HTMLElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);

  const items: Item[] = [
    { to: "/", icon: "🏠", label: t.nav.home, end: true },
    { to: "/catalog", icon: "🌷", label: t.nav.catalog },
  ];

  const whatsappUrl =
    "https://wa.me/992907161771?text=Здравствуйте!%20Хочу%20заказать%20букет%20🌷";
  const telegramUrl = "https://t.me/+992907161771";

  const contacts = [
    { href: whatsappUrl, icon: "💬", label: t.home.whatsapp },
    { href: telegramUrl, icon: "✈️", label: t.home.telegram },
  ];

  useEffect(() => {
    if (!open) return;

    sidebarRef.current?.querySelector<HTMLElement>(".sidebar-link")?.focus();

    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key === "Escape") {
        event.preventDefault();
        setOpen(false);
        return;
      }

      if (event.key !== "Tab" || !sidebarRef.current) return;

      const focusable = Array.from(
        sidebarRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), a[href]',
        ),
      );
      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first?.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      toggleRef.current?.focus();
    };
  }, [open]);

  const closeMenu = (): void => setOpen(false);

  return (
    <>
      <AnimatePresence>
        {open && (
          <motion.div
            className="sidebar-backdrop"
            aria-hidden="true"
            onClick={closeMenu}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduceMotion ? 0 : 0.18 }}
          />
        )}
      </AnimatePresence>

      <motion.aside
        ref={sidebarRef}
        className={`sidebar-menu ${open ? "open" : ""}`}
        initial={reduceMotion ? false : { opacity: 0, x: -18 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: reduceMotion ? 0 : 0.2 }}
        role={open ? "dialog" : undefined}
        aria-modal={open || undefined}
        aria-label={open ? t.nav.menuLabel : undefined}
      >
        <button
          ref={toggleRef}
          type="button"
          className="sidebar-toggle"
          aria-label={open ? t.nav.closeMenu : t.nav.openMenu}
          aria-expanded={open}
          aria-controls="sidebar-navigation"
          onClick={() => setOpen((current) => !current)}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            {open ? (
              <path d="m6 6 12 12M18 6 6 18" />
            ) : (
              <path d="M4 6h16M4 12h16M4 18h16" />
            )}
          </svg>
        </button>

        <div
          id="sidebar-navigation"
          className="sidebar-panel"
          aria-hidden={!open}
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
                onClick={closeMenu}
              >
                {({ isActive }) =>
                  <>
                    {isActive && (
                      <motion.span
                        className="sidebar-active-indicator"
                        layoutId={reduceMotion ? undefined : "sidebar-active"}
                        aria-hidden="true"
                      />
                    )}
                    <span className="sidebar-icon" aria-hidden="true">
                      {item.icon}
                    </span>
                    <span className="sidebar-label">{item.label}</span>
                  </>
                }
              </NavLink>
            ))}
          </nav>

          <div className="sidebar-separator" />

          <div className="sidebar-nav sidebar-contacts">
            {contacts.map((contact) => (
              <a
                key={contact.href}
                href={contact.href}
                target="_blank"
                rel="noopener noreferrer"
                className="sidebar-link contact"
                title={contact.label}
                onClick={closeMenu}
              >
                <span className="sidebar-icon" aria-hidden="true">
                  {contact.icon}
                </span>
                <span className="sidebar-label">{contact.label}</span>
              </a>
            ))}
          </div>
        </div>
      </motion.aside>
    </>
  );
}
