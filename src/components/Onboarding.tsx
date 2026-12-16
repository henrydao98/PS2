import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import { GUIDE, WELCOME, type L, type TourStep } from '../data/tours';
import { useLang } from '../lib/i18n';
import { findTarget, useOnboarding } from '../lib/onboarding';
import { IconArrowRight, IconCheck, IconClose, IconSearch } from './Icons';
import { EASE } from './Motion';

/* The welcome (one card, once) and the tour that points at parts of each screen. */

export default function Onboarding() {
  return (
    <>
      <Welcome />
      <CoachMarks />
    </>
  );
}

/** Keep Tab inside a dialog. */
function trapTab(e: ReactKeyboardEvent<HTMLElement>) {
  if (e.key !== 'Tab') return;
  const items = [...e.currentTarget.querySelectorAll<HTMLElement>('button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])')];
  if (!items.length) return;
  const first = items[0];
  const last = items[items.length - 1];
  if (e.shiftKey && document.activeElement === first) {
    e.preventDefault();
    last.focus();
  } else if (!e.shiftKey && document.activeElement === last) {
    e.preventDefault();
    first.focus();
  }
}

/* ---- Welcome ------------------------------------------------------------------------------- */
function Welcome() {
  const { welcomeOpen, closeWelcome } = useOnboarding();
  const { lang, t } = useLang();
  const reduce = useReducedMotion();
  const box = useRef<HTMLDivElement>(null);
  const back = useRef<HTMLElement | null>(null);
  const tr = (x: L) => (lang === 'nl' ? x.nl : x.en);

  useEffect(() => {
    if (!welcomeOpen) return;
    back.current = document.activeElement as HTMLElement | null;
    const h = window.setTimeout(() => box.current?.querySelector<HTMLElement>('[data-autofocus]')?.focus(), 60);
    document.body.classList.add('is-locked');
    return () => {
      window.clearTimeout(h);
      document.body.classList.remove('is-locked');
      back.current?.focus?.();
    };
  }, [welcomeOpen]);

  const onKey = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Escape') {
      e.stopPropagation();
      closeWelcome('skip');
    } else trapTab(e);
  };

  return (
    <AnimatePresence>
      {welcomeOpen && (
        <motion.div className="ob-scrim" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.24 }}>
          <motion.div
            ref={box}
            className="ob-welcome"
            role="dialog"
            aria-modal="true"
            aria-labelledby="ob-title"
            aria-describedby="ob-body"
            onKeyDown={onKey}
            initial={{ opacity: 0, y: reduce ? 0 : 24, scale: reduce ? 1 : 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: reduce ? 0 : 12 }}
            transition={{ duration: 0.36, ease: EASE }}
          >
            <button type="button" className="ob-welcome__x icon-btn" aria-label={t('Skip the tutorial')} onClick={() => closeWelcome('skip')}>
              <IconClose />
            </button>
            <div className="ob-welcome__art" aria-hidden="true">
              <div className="ob-art">
                <div className="ob-art__stack">
                  <span className="ob-art__crest">DH</span>
                  <div className="ob-art__search">
                    <IconSearch size={16} />
                    <span className="ob-art__typed">{lang === 'nl' ? 'Mag ik mijn boom kappen?' : 'Can I chop down my tree?'}</span>
                    <span className="ob-art__caret" />
                  </div>
                </div>
              </div>
            </div>
            <div className="ob-welcome__content">
              <h2 id="ob-title" className="ob-welcome__title">
                {tr(WELCOME.title)}
              </h2>
              <p id="ob-body" className="ob-welcome__body">
                {tr(WELCOME.body)}
              </p>
              <ul className="ob-welcome__points">
                {WELCOME.points.map((p) => (
                  <li key={p.en}>
                    <IconCheck size={16} />
                    <span>{tr(p)}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="ob-welcome__foot">
              <span className="t-meta">
                {GUIDE.length} {t('steps')} · {t('about 1 minute')}
              </span>
              <div className="ob-welcome__btns">
                <button type="button" className="btn btn--ghost" onClick={() => closeWelcome('skip')}>
                  {t('Skip tutorial')}
                </button>
                <button type="button" className="btn btn--primary" onClick={() => closeWelcome('tour')} data-autofocus="">
                  {t('Start the tour')} <IconArrowRight />
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* ---- Coach marks ----------------------------------------------------------------------------- */
type Rect = { top: number; left: number; width: number; height: number };
type Place = 'bottom' | 'top' | 'right' | 'left' | 'sheet';
const PAD = 8;
const GAP = 14;
const EDGE = 12;
const MOBILE = 640;

const same = (a: Rect | null, b: Rect | null) =>
  !!a && !!b && Math.abs(a.top - b.top) < 0.5 && Math.abs(a.left - b.left) < 0.5 && Math.abs(a.width - b.width) < 0.5 && Math.abs(a.height - b.height) < 0.5;

/** Bring the element into view, leaving room for the tip. */
function reveal(el: HTMLElement, reduce: boolean) {
  if (getComputedStyle(document.documentElement).overflow === 'hidden') return;
  const r = el.getBoundingClientRect();
  const mobile = window.innerWidth < MOBILE;
  const top = 88;
  const bottom = window.innerHeight - (mobile ? 260 : 24);
  if (r.top >= top && r.bottom <= bottom) return;
  if (getComputedStyle(el).position === 'fixed' || el.closest('.header, .fab, .gis')) return;
  const y = window.scrollY + r.top - (mobile ? top : Math.max(top, (window.innerHeight - r.height) / 2 - 80));
  window.scrollTo({ top: Math.max(0, y), behavior: reduce ? 'auto' : 'smooth' });
}

const sameUrl = (a: string, b: string) => {
  try {
    return decodeURIComponent(a) === decodeURIComponent(b);
  } catch {
    return a === b;
  }
};

function CoachMarks() {
  const { tour, go, endTour } = useOnboarding();
  const { lang, t } = useLang();
  const reduce = useReducedMotion();
  // The element's place, and the step it was measured for: a tip is never placed by another step's element.
  const [rect, setRect] = useState<{ step: TourStep; r: Rect } | null>(null);
  const [pos, setPos] = useState<{ place: Place; top: number; left: number; arrow: number } | null>(null);
  const pop = useRef<HTMLDivElement>(null);
  const back = useRef<HTMLElement | null>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const step = tour ? tour.steps[tour.index] : null;

  // The tip's own size changes with its text: place it again when it does.
  useEffect(() => {
    const el = pop.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => setSize((s) => (s.w === el.offsetWidth && s.h === el.offsetHeight ? s : { w: el.offsetWidth, h: el.offsetHeight })));
    ro.observe(el);
    return () => ro.disconnect();
  }, [tour !== null]); // eslint-disable-line react-hooks/exhaustive-deps

  // Keep placing it when the window changes size.
  const [vp, setVp] = useState(0);
  useEffect(() => {
    if (!tour) return;
    const on = () => setVp((n) => n + 1);
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, [tour !== null]); // eslint-disable-line react-hooks/exhaustive-deps
  const tr = (x: L) => (lang === 'nl' ? x.nl : x.en);

  // Follow the element: it may move while the page animates or scrolls. A step that opens a page
  // waits for it; when the element is not there (e.g. a header link on a phone) the step is skipped.
  useEffect(() => {
    if (!step || !tour) return setRect(null);
    // Don't leave the spotlight on the previous element while this one is not there (yet).
    const ready = !step.to || sameUrl(window.location.pathname + window.location.search, step.to);
    if (!ready || !findTarget(step.target)) setRect(null);
    let raf = 0;
    let prev: Rect | null = null;
    let found = false;
    let lostAt = 0;
    const t0 = performance.now();
    const patience = step.to ? 6000 : 800;
    const skip = () => {
      const i = tour.index + tour.dir;
      if (i >= 0 && i < tour.steps.length) go(i);
      else if (tour.dir < 0 && tour.index + 1 < tour.steps.length) go(tour.index + 1);
      else endTour();
    };
    // Until the step's own page is open, an element with the same name on the old page doesn't count.
    const onPage = () => !step.to || sameUrl(window.location.pathname + window.location.search, step.to);
    const tick = () => {
      const el = onPage() ? findTarget(step.target) : null;
      if (el) {
        lostAt = 0;
        if (!found) {
          found = true;
          reveal(el, !!reduce);
        }
        const r = el.getBoundingClientRect();
        const next = { top: r.top, left: r.left, width: r.width, height: r.height };
        if (!same(prev, next)) {
          prev = next;
          setRect({ step, r: next });
        }
      } else {
        const now = performance.now();
        if (found && !lostAt) lostAt = now;
        if (found ? now - lostAt > 800 : now - t0 > patience) return skip();
      }
      raf = requestAnimationFrame(tick);
    };
    tick();
    return () => cancelAnimationFrame(raf);
  }, [step, tour, go, endTour, reduce]);

  // Place the tip next to the element, on the side with the most room.
  useLayoutEffect(() => {
    const own = rect && rect.step === step ? rect.r : null;
    if (!own || !pop.current) return setPos(null);
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const pw = pop.current.offsetWidth;
    const ph = pop.current.offsetHeight;
    if (vw < MOBILE) return setPos({ place: 'sheet', top: 0, left: 0, arrow: 0 });
    const r = { top: own.top - PAD, left: own.left - PAD, right: own.left + own.width + PAD, bottom: own.top + own.height + PAD };
    const cx = own.left + own.width / 2;
    const cy = own.top + own.height / 2;
    const clampX = (x: number) => Math.max(EDGE, Math.min(vw - pw - EDGE, x));
    const clampY = (y: number) => Math.max(EDGE, Math.min(vh - ph - EDGE, y));
    const room = { bottom: vh - r.bottom, top: r.top, right: vw - r.right, left: r.left };
    const order: Exclude<Place, 'sheet'>[] = ['bottom', 'top', 'right', 'left'];
    const fits = order.find((p) => (p === 'bottom' || p === 'top' ? room[p] >= ph + GAP + EDGE : room[p] >= pw + GAP + EDGE));
    if (!fits) {
      // Nothing fits next to a very large element: put the tip inside the view, bottom centre.
      return setPos({ place: 'bottom', top: vh - ph - 24, left: clampX(cx - pw / 2), arrow: -1 });
    }
    if (fits === 'bottom' || fits === 'top') {
      const left = clampX(cx - pw / 2);
      const top = fits === 'bottom' ? r.bottom + GAP : r.top - GAP - ph;
      setPos({ place: fits, top, left, arrow: Math.max(20, Math.min(pw - 20, cx - left)) });
    } else {
      const top = clampY(cy - ph / 2);
      const left = fits === 'right' ? r.right + GAP : r.left - GAP - pw;
      setPos({ place: fits, top, left, arrow: Math.max(20, Math.min(ph - 20, cy - top)) });
    }
  }, [rect, step, lang, size, vp]);

  // Focus: into the tip when it opens, back to where it was when it closes.
  useEffect(() => {
    if (tour && !back.current) back.current = document.activeElement as HTMLElement | null;
    if (!tour && back.current) {
      back.current.focus?.({ preventScroll: true });
      back.current = null;
    }
  }, [tour]);
  // Once the tip is placed (a step may wait for its page), move the focus into it.
  const placed = pos !== null;
  useEffect(() => {
    if (!step || !placed) return;
    const h = window.setTimeout(() => pop.current?.querySelector<HTMLElement>('[data-autofocus]')?.focus({ preventScroll: true }), 80);
    return () => window.clearTimeout(h);
  }, [step, placed]);

  const next = useCallback(() => {
    if (!tour) return;
    if (tour.index < tour.steps.length - 1) go(tour.index + 1);
    else endTour();
  }, [tour, go, endTour]);

  useEffect(() => {
    if (!tour) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        endTour();
      } else if (e.key === 'ArrowRight') next();
      else if (e.key === 'ArrowLeft' && tour.index > 0) go(tour.index - 1);
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [tour, next, go, endTour]);

  // The spotlight glides to the next element on the same page, then follows it exactly while the page scrolls.
  const [glide, setGlide] = useState(false);
  useEffect(() => {
    if (!step) return;
    setGlide(true);
    const h = window.setTimeout(() => setGlide(false), 420);
    return () => window.clearTimeout(h);
  }, [step]);

  const single = !!tour && tour.steps.length === 1;
  const isLast = !!tour && tour.index === tour.steps.length - 1;
  const hole = rect && { top: rect.r.top - PAD, left: rect.r.left - PAD, width: rect.r.width + PAD * 2, height: rect.r.height + PAD * 2 };

  return (
    <AnimatePresence>
      {tour && step && (
        <motion.div key="coach" className="coach" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
          {/* Clicks outside the tip do nothing, so a tip is never closed by accident. */}
          <div className="coach__block" onClick={(e) => e.stopPropagation()} />
          {hole && <div className={`coach__hole${glide && !reduce ? ' coach__hole--anim' : ''}`} style={hole} aria-hidden="true" />}
          <div
            ref={pop}
            className={`coach__pop coach__pop--${pos?.place ?? 'bottom'}${pos ? '' : ' is-measuring'}`}
            style={pos && pos.place !== 'sheet' ? { top: pos.top, left: pos.left } : undefined}
            role="dialog"
            aria-modal="true"
            aria-labelledby="coach-title"
            aria-describedby="coach-body"
            onKeyDown={trapTab}
          >
            {pos && pos.place !== 'sheet' && pos.arrow >= 0 && (
              <span className="coach__arrow" style={pos.place === 'top' || pos.place === 'bottom' ? { left: pos.arrow } : { top: pos.arrow }} aria-hidden="true" />
            )}
            <div className="coach__head">
              {!single && (
                <span className="coach__count">
                  {t('Step')} {tour.index + 1} {t('of')} {tour.steps.length}
                </span>
              )}
              <button type="button" className="coach__x" aria-label={single ? t('Close') : t('Skip the tutorial')} onClick={endTour}>
                <IconClose size={16} />
              </button>
            </div>
            {/* The new step's text fades in at once: never the text of a step that was skipped. */}
            <motion.div key={step.target} initial={{ opacity: 0, y: reduce ? 0 : 4 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.18 }}>
              <h2 id="coach-title" className="coach__title">
                {tr(step.title)}
              </h2>
              <p id="coach-body" className="coach__body">
                {tr(step.body)}
              </p>
            </motion.div>
            {!single && (
              <div className="coach__dots" aria-hidden="true">
                {tour.steps.map((s, n) => (
                  <span key={s.target} className={n === tour.index ? 'is-on' : n < tour.index ? 'is-done' : ''} />
                ))}
              </div>
            )}
            <div className="coach__foot">
              {single || isLast ? (
                <span />
              ) : (
                <button type="button" className="link" onClick={endTour}>
                  {t('Skip tutorial')}
                </button>
              )}
              <div className="row">
                {!single && tour.index > 0 && (
                  <button type="button" className="btn btn--ghost btn--sm" onClick={() => go(tour.index - 1)}>
                    {t('Back')}
                  </button>
                )}
                <button type="button" className="btn btn--primary btn--sm" onClick={next} data-autofocus="">
                  {single ? t('Got it') : isLast ? t('Done') : t('Next')}
                </button>
              </div>
            </div>
            {isLast && !single && <p className="coach__note">{t('The tour ends on the page where you started.')}</p>}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
