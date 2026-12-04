import { animate, stagger, utils } from "animejs";
import { useEffect, type RefObject } from "react";

/**
 * Анимации на anime.js v4 (вместо framer-motion для появления элементов).
 */

export { animate, stagger, utils };

/** Появление одного элемента (fade + slide-up + опциональный scale). */
export function useAnimeEnter(
  ref: RefObject<HTMLElement | null>,
  options: { delay?: number; translateY?: number; scale?: number } = {},
): void {
  const { delay = 0, translateY = 46, scale = 0 } = options;
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      utils.set(el, { opacity: 1, translateY: 0, scale: 1 });
      return;
    }
    utils.set(el, { opacity: 0 });
    const anim = animate(el, {
      opacity: [0, 1],
      translateY: [translateY, 0],
      scale: scale ? [scale, 1] : [1, 1],
      duration: 1000,
      delay,
      ease: "outExpo",
    });
    return () => {
      anim.pause();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}

/** Каскадное появление детей контейнера. */
export function useAnimeStagger(
  ref: RefObject<HTMLElement | null>,
  options: { selector?: string; delay?: number; translateY?: number } = {},
): void {
  const { selector = ":scope > *", delay = 165, translateY = 40 } = options;
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const targets = el.querySelectorAll(selector);
    if (targets.length === 0) return;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      utils.set(targets, { opacity: 1, translateY: 0 });
      return;
    }
    utils.set(targets, { opacity: 0 });

    const anim = animate(targets, {
      opacity: [0, 1],
      translateY: [translateY, 0],
      delay: stagger(delay),
      duration: 900,
      ease: "outExpo",
    });

    return () => {
      anim.pause();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}

/** Hover-отклик для карточек. */
export function animeHover(el: Element, up = true): void {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  animate(el, {
    translateY: up ? -12 : 0,
    scale: up ? 1.05 : 1,
    duration: 320,
    ease: "outBack",
  });
}
