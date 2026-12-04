import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";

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
      {PETALS.map((p, i) => (
        <span
          key={i}
          className="petal"
          style={{
            left: p.left,
            fontSize: p.size,
            animationDuration: `${p.duration}s`,
            animationDelay: `${p.delay}s`,
          }}
          aria-hidden
        >
          🌸
        </span>
      ))}
    </>
  );
}
