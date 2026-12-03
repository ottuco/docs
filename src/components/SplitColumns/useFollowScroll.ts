// Keeps a `position: sticky` column in view while its neighbour scrolls past,
// in both directions, as on Stripe (#161111 R23).
//
// A column that fits the window needs nothing: plain CSS sticky holds it under
// the navbar. A taller one would hide its own end, so its `top` moves with the
// scroll: going down it stops once its end shows, going up once its start does.
import { useEffect, type RefObject } from "react";

/** Room kept under the navbar and above the window's bottom (px). */
const MARGIN = 16;

export function useFollowScroll(ref: RefObject<HTMLElement | null>): void {
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    let last = window.scrollY;
    let top: number | undefined;

    const update = () => {
      const navbar = document.querySelector<HTMLElement>(".navbar")?.offsetHeight ?? 60;
      const highest = navbar + MARGIN;
      const lowest = window.innerHeight - el.offsetHeight - MARGIN;
      const moved = window.scrollY - last;
      last = window.scrollY;
      if (lowest >= highest) {
        // It fits: the stylesheet's own `top` applies.
        top = undefined;
        el.style.top = "";
        return;
      }
      top = Math.min(highest, Math.max(lowest, (top ?? highest) - moved));
      el.style.top = `${top}px`;
    };

    const observer = new ResizeObserver(update);
    observer.observe(el);
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [ref]);
}
