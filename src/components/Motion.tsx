import { motion, useReducedMotion, type Variants } from 'motion/react';
import type { ReactNode } from 'react';

/* Motion language
   - Appear: content rises 16px (2 × 8) and fades in, 400ms, ease-out-quint.
   - Lists stagger 48ms per item so the eye reads top → bottom.
   - Everything collapses to a plain fade when the user prefers reduced motion. */

export const EASE = [0.22, 1, 0.36, 1] as const;

export const fadeUp: Variants = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: { duration: 0.4, ease: EASE } },
};

export const fade: Variants = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { duration: 0.3, ease: EASE } },
};

export function Reveal({
  children,
  delay = 0,
  className,
  as = 'div',
  inView = false,
  tour,
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
  as?: 'div' | 'section' | 'li' | 'aside' | 'header';
  inView?: boolean;
  /** Target for the onboarding tips (`data-tour`). */
  tour?: string;
}) {
  const reduce = useReducedMotion();
  const M = motion[as];
  const v: Variants = reduce
    ? { hidden: { opacity: 0 }, show: { opacity: 1, transition: { duration: 0.3, delay } } }
    : { hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0, transition: { duration: 0.4, ease: EASE, delay } } };
  return (
    <M
      className={className}
      data-tour={tour}
      variants={v}
      initial="hidden"
      {...(inView ? { whileInView: 'show', viewport: { once: true, margin: '-48px' } } : { animate: 'show' })}
    >
      {children}
    </M>
  );
}

export function Stagger({
  children,
  className,
  as = 'div',
  delay = 0,
  step = 0.048,
  tour,
}: {
  children: ReactNode;
  className?: string;
  as?: 'div' | 'ul' | 'ol' | 'section';
  delay?: number;
  step?: number;
  /** Target for the onboarding tips (`data-tour`). */
  tour?: string;
}) {
  const M = motion[as];
  return (
    <M
      className={className}
      data-tour={tour}
      initial="hidden"
      animate="show"
      variants={{ hidden: {}, show: { transition: { staggerChildren: step, delayChildren: delay } } }}
    >
      {children}
    </M>
  );
}

export function Item({ children, className, as = 'div', layout = false }: { children: ReactNode; className?: string; as?: 'div' | 'li' | 'article'; layout?: boolean }) {
  const reduce = useReducedMotion();
  const M = motion[as];
  return (
    <M className={className} variants={reduce ? fade : fadeUp} layout={layout ? 'position' : undefined}>
      {children}
    </M>
  );
}
