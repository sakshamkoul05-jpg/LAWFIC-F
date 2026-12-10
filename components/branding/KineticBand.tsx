"use client";

import { motion, useReducedMotion, useScroll, useTransform, type MotionStyle } from "motion/react";
import { useRef } from "react";

/**
 * A full-bleed band of enormous type that slides as you scroll — two rows,
 * opposite directions, the second one set in outline only. The loudest thing
 * on the page, and deliberately so: it breaks the rhythm between the service
 * cards and the process, and lists everything the studio does in one breath.
 *
 * Under reduced motion the rows simply sit there, fully legible.
 */

const ROW_A = ["CRM", "REVIEWS", "META ADS", "GOOGLE ADS", "SEO", "SOCIAL"];
const ROW_B = ["WEBSITES", "APPS", "PHOTOSHOOTS", "LEADS", "SOFTWARE", "BRANDS"];

const WORD =
  "inline-block transition-transform duration-300 hover:scale-[1.04] text-[clamp(3.6rem,12.5vw,11rem)] font-medium leading-none tracking-[-0.05em]";
const DOT = "inline-block align-middle text-[clamp(1.4rem,3vw,2.6rem)] text-primary/80";

function Row({ words, outline, style }: { words: string[]; outline?: boolean; style?: MotionStyle }) {
  /* two copies of the row, so the slide never runs out of words */
  const seq = [...words, ...words];
  return (
    <motion.div className="flex w-max items-center gap-[0.35em] whitespace-nowrap pr-[0.35em]" style={style} aria-hidden>
      {seq.map((w, i) => (
        <span key={`${w}-${i}`} className="contents">
          <span
            className={`${WORD} ${outline ? "text-transparent" : "text-foreground"}`}
            style={outline ? { WebkitTextStroke: "1.5px var(--fg)" } : undefined}
          >
            {w}
          </span>
          <span className={DOT}>✦</span>
        </span>
      ))}
    </motion.div>
  );
}

export default function KineticBand() {
  const reduced = !!useReducedMotion();
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const a = useTransform(scrollYProgress, [0, 1], ["6%", "-34%"]);
  const b = useTransform(scrollYProgress, [0, 1], ["-34%", "6%"]);

  return (
    <section ref={ref} aria-label="Everything the studio does" className="overflow-hidden border-t border-border py-20 sm:py-28">
      <div className="grid gap-[0.15em]">
        <Row words={ROW_A} style={reduced ? { transform: "translateX(-8%)" } : { x: a }} />
        <Row words={ROW_B} outline style={reduced ? { transform: "translateX(-18%)" } : { x: b }} />
      </div>
      <p className="mx-auto mt-10 max-w-[46ch] px-5 text-center text-[14.5px] leading-relaxed text-muted sm:px-10">
        Ten kinds of work, one team — and most projects end up using three or four of them at once.
      </p>
    </section>
  );
}
