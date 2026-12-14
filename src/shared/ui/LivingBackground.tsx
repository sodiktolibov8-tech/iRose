import {
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from "framer-motion";

const PETALS = [
  { left: "5%", duration: 14, delay: 0, size: 16 },
  { left: "18%", duration: 18, delay: 3, size: 22 },
  { left: "32%", duration: 12, delay: 6, size: 14 },
  { left: "47%", duration: 20, delay: 1.5, size: 24 },
  { left: "61%", duration: 15, delay: 8, size: 18 },
  { left: "74%", duration: 17, delay: 4.5, size: 15 },
  { left: "86%", duration: 13, delay: 10, size: 20 },
  { left: "94%", duration: 19, delay: 7, size: 17 },
];

/** Светлячки-боке: дрейфующие светящиеся точки. */
const FIREFLIES = [
  { top: "18%", left: "12%", drift: 26, blink: 4.6, delay: 0 },
  { top: "34%", left: "78%", drift: 31, blink: 5.4, delay: 1.2 },
  { top: "56%", left: "26%", drift: 24, blink: 3.8, delay: 2.6 },
  { top: "72%", left: "62%", drift: 34, blink: 6.1, delay: 0.8 },
  { top: "44%", left: "50%", drift: 28, blink: 4.2, delay: 3.4 },
  { top: "64%", left: "88%", drift: 22, blink: 5.0, delay: 2.0 },
  { top: "12%", left: "44%", drift: 30, blink: 3.6, delay: 1.7 },
  { top: "82%", left: "10%", drift: 27, blink: 5.8, delay: 4.1 },
];

/** Живой фон: фото с эффектом Ken Burns + градиентная вуаль + падающие лепестки. */
export function LivingBackground(): React.JSX.Element {
  const reduceMotion = useReducedMotion();
  const { scrollY } = useScroll();
  // Параллакс: фоновое фото уезжает медленнее контента
  const animatedY = useTransform(scrollY, [0, 900], [0, 160]);
  const animatedScale = useTransform(scrollY, [0, 900], [1, 1.14]);

  return (
    <>
      <motion.div
        className="bg-photo"
        style={{
          y: reduceMotion ? 0 : animatedY,
          scale: reduceMotion ? 1.08 : animatedScale,
          transformOrigin: "center",
        }}
      />
      <div className="bg-overlay" />
      {/* Дышащее розовое сияние */}
      {!reduceMotion && <div className="bg-aura" aria-hidden />}
      {/* Светлячки-боке */}
      {!reduceMotion &&
        FIREFLIES.map((f, i) => (
          <span
            key={i}
            className="firefly"
            aria-hidden
            style={{
              top: f.top,
              left: f.left,
              animationDelay: `${f.delay}s, ${f.delay}s`,
              ["--drift" as string]: `${f.drift}s`,
              ["--blink" as string]: `${f.blink}s`,
            }}
          />
        ))}
      {PETALS.map((p, i) => (
        <span
          key={i}
          className="petal"
          style={{
            left: p.left,
            fontSize: p.size,
            animationDuration: `${p.duration}s, ${3 + (p.size % 5) * 0.6}s`,
            animationDelay: `${p.delay}s, ${p.delay * 0.4}s`,
          }}
          aria-hidden
        >
          🌸
        </span>
      ))}
    </>
  );
}
