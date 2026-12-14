import type { PointerEvent, ReactNode } from "react";
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "framer-motion";

interface InteractiveCardProps {
  children: ReactNode;
  className: string;
}

const springConfig = { stiffness: 220, damping: 24, mass: 0.7 };

const normalize = (value: number): number =>
  Math.max(-1, Math.min(1, value));

export function InteractiveCard({
  children,
  className,
}: InteractiveCardProps): React.JSX.Element {
  const reduceMotion = useReducedMotion();
  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const springX = useSpring(pointerX, springConfig);
  const springY = useSpring(pointerY, springConfig);
  const spotlightX = useSpring(0, springConfig);
  const spotlightY = useSpring(0, springConfig);
  const spotlightOpacity = useSpring(0, springConfig);
  const rotateX = useTransform(springY, [-1, 1], [4, -4]);
  const rotateY = useTransform(springX, [-1, 1], [-4, 4]);

  const handlePointerMove = (event: PointerEvent<HTMLElement>): void => {
    if (reduceMotion || event.pointerType !== "mouse") return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const x = event.clientX - bounds.left;
    const y = event.clientY - bounds.top;

    pointerX.set(normalize((x / bounds.width) * 2 - 1));
    pointerY.set(normalize((y / bounds.height) * 2 - 1));
    spotlightX.set(x - bounds.width / 2);
    spotlightY.set(y - bounds.height / 2);
  };

  const handlePointerEnter = (event: PointerEvent<HTMLElement>): void => {
    if (!reduceMotion && event.pointerType === "mouse") {
      spotlightOpacity.set(1);
    }
  };

  const handlePointerLeave = (): void => {
    pointerX.set(0);
    pointerY.set(0);
    spotlightX.set(0);
    spotlightY.set(0);
    spotlightOpacity.set(0);
  };

  return (
    <motion.article
      className={`interactive-card ${className}`}
      style={{
        transformPerspective: 900,
        rotateX: reduceMotion ? 0 : rotateX,
        rotateY: reduceMotion ? 0 : rotateY,
      }}
      onPointerEnter={handlePointerEnter}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      whileHover={
        reduceMotion
          ? undefined
          : {
              y: -6,
              scale: 1.015,
              transition: { duration: 0.28, ease: [0.22, 1, 0.36, 1] },
            }
      }
      whileTap={reduceMotion ? undefined : { scale: 0.98 }}
    >
      <motion.span
        className="card-spotlight"
        aria-hidden="true"
        style={{
          x: reduceMotion ? 0 : spotlightX,
          y: reduceMotion ? 0 : spotlightY,
          opacity: reduceMotion ? 0 : spotlightOpacity,
        }}
      />
      {children}
    </motion.article>
  );
}
