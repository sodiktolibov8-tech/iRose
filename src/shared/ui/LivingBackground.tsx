import { useEffect } from "react";
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from "framer-motion";

export function LivingBackground(): React.JSX.Element {
  const reduceMotion = useReducedMotion();
  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const pointerOpacity = useMotionValue(0);
  const springConfig = { stiffness: 55, damping: 24, mass: 1.4 };
  const springX = useSpring(pointerX, springConfig);
  const springY = useSpring(pointerY, springConfig);
  const springOpacity = useSpring(pointerOpacity, {
    stiffness: 90,
    damping: 28,
  });

  useEffect(() => {
    if (reduceMotion) return;

    const handlePointerMove = (event: PointerEvent): void => {
      if (event.pointerType !== "mouse") return;
      pointerX.set(event.clientX);
      pointerY.set(event.clientY);
      pointerOpacity.set(1);
    };
    const handlePointerOut = (event: PointerEvent): void => {
      if (!event.relatedTarget) pointerOpacity.set(0);
    };
    const handleBlur = (): void => pointerOpacity.set(0);

    window.addEventListener("pointermove", handlePointerMove, {
      passive: true,
    });
    window.addEventListener("pointerout", handlePointerOut, {
      passive: true,
    });
    window.addEventListener("blur", handleBlur);
    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerout", handlePointerOut);
      window.removeEventListener("blur", handleBlur);
    };
  }, [pointerOpacity, pointerX, pointerY, reduceMotion]);

  return (
    <div
      className={`living-background${reduceMotion ? " is-static" : ""}`}
      aria-hidden="true"
    >
      <div className="bg-base" />
      <div className="bg-orb bg-orb-rose" />
      <div className="bg-orb bg-orb-peach" />
      <div className="bg-orb bg-orb-lilac" />
      <div className="bg-texture" />
      <motion.div
        className="bg-cursor-glow"
        style={{
          x: reduceMotion ? 0 : springX,
          y: reduceMotion ? 0 : springY,
          opacity: reduceMotion ? 0 : springOpacity,
        }}
      />
    </div>
  );
}
