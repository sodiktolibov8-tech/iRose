import { motion, useReducedMotion } from "framer-motion";
import { LANGUAGES, useI18n, type LangCode } from "@/shared/i18n";

/** SVG-флаги вместо эмодзи — Windows не рендерит флаги-эмодзи. */
function FlagRU(): React.JSX.Element {
  return (
    <svg className="flag" viewBox="0 0 30 20" aria-hidden>
      <rect width="30" height="20" fill="#fff" />
      <rect width="30" height="6.67" y="0" fill="#fff" />
      <rect width="30" height="6.67" y="6.67" fill="#0039a6" />
      <rect width="30" height="6.67" y="13.33" fill="#d52b1e" />
      <rect width="30" height="20" fill="none" stroke="rgba(0,0,0,.15)" strokeWidth="1" />
    </svg>
  );
}

function FlagGB(): React.JSX.Element {
  return (
    <svg className="flag" viewBox="0 0 30 20" aria-hidden>
      <rect width="30" height="20" fill="#012169" />
      <path d="M0,0 30,20 M30,0 0,20" stroke="#fff" strokeWidth="4" />
      <path d="M0,0 30,20 M30,0 0,20" stroke="#C8102E" strokeWidth="2" />
      <path d="M15,0 v20 M0,10 h30" stroke="#fff" strokeWidth="6.5" />
      <path d="M15,0 v20 M0,10 h30" stroke="#C8102E" strokeWidth="3.5" />
      <rect width="30" height="20" fill="none" stroke="rgba(0,0,0,.15)" strokeWidth="1" />
    </svg>
  );
}

function FlagEC(): React.JSX.Element {
  return (
    <svg className="flag" viewBox="0 0 30 20" aria-hidden>
      <rect width="30" height="6.67" y="0" fill="#ffdd00" />
      <rect width="30" height="6.67" y="6.67" fill="#034ea2" />
      <rect width="30" height="6.67" y="13.33" fill="#ed1c24" />
      <circle cx="15" cy="10" r="3.6" fill="#7b4a12" />
      <circle cx="15" cy="10" r="2.2" fill="#a6d785" />
      <rect width="30" height="20" fill="none" stroke="rgba(0,0,0,.15)" strokeWidth="1" />
    </svg>
  );
}

const FLAGS: Record<LangCode, () => React.JSX.Element> = {
  ru: FlagRU,
  en: FlagGB,
  es: FlagEC,
};

export function LangSwitch(): React.JSX.Element {
  const { lang, setLang } = useI18n();
  const reduceMotion = useReducedMotion();

  return (
    <div className="lang-switch" role="group" aria-label="Language">
      {LANGUAGES.map((l) => {
        const Flag = FLAGS[l.code];
        return (
          <motion.button
            key={l.code}
            className={`lang-btn ${lang === l.code ? "active" : ""}`}
            onClick={() => setLang(l.code as LangCode)}
            whileHover={reduceMotion ? undefined : { scale: 1.24, rotate: -9 }}
            whileTap={reduceMotion ? undefined : { scale: 0.78 }}
            title={l.name}
            aria-label={l.name}
          >
            {lang === l.code && (
              <motion.span
                className="lang-active-indicator"
                layoutId={reduceMotion ? undefined : "language-active"}
                aria-hidden="true"
              />
            )}
            <Flag />
          </motion.button>
        );
      })}
    </div>
  );
}
