import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { GUIDE, type L, type TourStep } from '../data/tours';
import { writeCtx } from './search';
import { useStore } from './store';

/* Onboarding, all at once.
   - On the first visit: one welcome card, then one guided tour through the features of the three
     EXPO scenarios. Each step opens an example search and points at one part of the screen.
   - "Skip tutorial" is on every step. When the tour ends it returns to the page it started on and
     puts back the call memory (topic and caller address), so the example searches leave no trace.
   - Nothing appears by itself after that, so it never gets in the way during a call.
   - The help panel can start the tour again, or point at one element ("Show me"). */

const KEY = 'dejavu.onboarding.v2';
const QUIET_PATHS = ['/demo', '/design-system'];
/** What the example searches change in the tab: the topic of the call and the caller's address. */
const CALL_KEYS = ['dejavu.ctx.v1', 'dejavu.caller.v1'];

export interface ActiveTour {
  /** `guide`: the tour. `point`: one pointer from the help assistant. */
  kind: 'guide' | 'point';
  steps: TourStep[];
  index: number;
  /** The direction of the last move, to skip a missing step the same way. */
  dir: 1 | -1;
}

interface Ctx {
  welcomeOpen: boolean;
  tour: ActiveTour | null;
  openWelcome: () => void;
  /** Close the welcome: start the tour, or skip it. */
  closeWelcome: (how: 'tour' | 'skip') => void;
  startGuide: () => void;
  /** Point at one element, e.g. from the help assistant. */
  pointAt: (target: string, title: L, body: L) => void;
  go: (index: number) => void;
  /** Finish or skip: back to where the tour started. */
  endTour: () => void;
}

const OnboardingCtx = createContext<Ctx | null>(null);

function loadDone(): boolean {
  try {
    return (JSON.parse(localStorage.getItem(KEY) || 'null') as { done?: boolean } | null)?.done === true;
  } catch {
    return false;
  }
}

/** The first element with this tour target that is visible now. */
export function findTarget(target: string): HTMLElement | null {
  const all = document.querySelectorAll<HTMLElement>(`[data-tour="${CSS.escape(target)}"]`);
  for (const el of all) {
    const r = el.getBoundingClientRect();
    if (r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden') return el;
  }
  return null;
}

const here = () => window.location.pathname + window.location.search;
const sameUrl = (a: string, b: string) => {
  try {
    return decodeURIComponent(a) === decodeURIComponent(b);
  } catch {
    return a === b;
  }
};

export function OnboardingProvider({ children }: { children: ReactNode }) {
  const [done, setDone] = useState(loadDone);
  const [welcomeOpen, setWelcomeOpen] = useState(false);
  const [tour, setTour] = useState<ActiveTour | null>(null);
  const { scenario, helpOpen } = useStore();
  const loc = useLocation();
  const navigate = useNavigate();
  const quiet = !!scenario || QUIET_PATHS.includes(loc.pathname);
  const tourRef = useRef(tour);
  tourRef.current = tour;
  /** Where the tour started and what the call memory was then. */
  const start = useRef<{ url: string; saved: (string | null)[] } | null>(null);

  const markDone = useCallback(() => {
    setDone(true);
    try {
      localStorage.setItem(KEY, JSON.stringify({ done: true }));
    } catch {
      /* private mode */
    }
  }, []);

  // The welcome, once, on the first visit (not during a demo).
  useEffect(() => {
    if (done || quiet || helpOpen || tour) return;
    const h = window.setTimeout(() => setWelcomeOpen(true), 600);
    return () => window.clearTimeout(h);
  }, [done, quiet, helpOpen, tour]);

  /** Put back what the example searches changed. `go`: also return to the page the tour started on. */
  const restore = useCallback(
    (go: boolean) => {
      const s = start.current;
      start.current = null;
      if (!s) return;
      CALL_KEYS.forEach((k, i) => {
        try {
          const v = s.saved[i];
          if (v === null) sessionStorage.removeItem(k);
          else sessionStorage.setItem(k, v);
        } catch {
          /* private mode */
        }
      });
      if (go && !sameUrl(here() + window.location.hash, s.url)) navigate(s.url, { replace: true });
    },
    [navigate],
  );

  const endTour = useCallback(() => {
    const t = tourRef.current;
    setTour(null);
    if (t?.kind === 'guide') restore(true);
  }, [restore]);

  // A demo scenario starting closes everything.
  useEffect(() => {
    if (!quiet) return;
    setWelcomeOpen(false);
    if (tourRef.current) {
      setTour(null);
      restore(false);
    }
  }, [quiet, restore]);

  // A pointer from the help assistant belongs to its page; the tour changes pages itself.
  useEffect(() => {
    setTour((t) => (t?.kind === 'point' ? null : t));
  }, [loc.pathname, loc.search]);

  // Each step of the tour opens its example page (replacing history, so Back still works as before).
  useEffect(() => {
    if (tour?.kind !== 'guide') return;
    const st = tour.steps[tour.index];
    if (!st.to || sameUrl(here(), st.to)) return;
    if (st.ctx) writeCtx(st.ctx);
    navigate(st.to, { replace: true });
  }, [tour, navigate]);

  const startGuide = useCallback(() => {
    if (!start.current) {
      start.current = {
        url: here() + window.location.hash,
        saved: CALL_KEYS.map((k) => {
          try {
            return sessionStorage.getItem(k);
          } catch {
            return null;
          }
        }),
      };
    }
    setWelcomeOpen(false);
    markDone();
    setTour({ kind: 'guide', steps: GUIDE, index: 0, dir: 1 });
  }, [markDone]);

  const closeWelcome = useCallback(
    (how: 'tour' | 'skip') => {
      setWelcomeOpen(false);
      markDone();
      if (how === 'tour') window.setTimeout(startGuide, 280);
    },
    [markDone, startGuide],
  );

  // "Show me" from the help assistant: the element may still be rendering after a page change.
  const pointTimer = useRef(0);
  const pointAt = useCallback((target: string, title: L, body: L) => {
    window.clearTimeout(pointTimer.current);
    setWelcomeOpen(false);
    let tries = 0;
    const attempt = () => {
      if (findTarget(target)) setTour({ kind: 'point', steps: [{ target, title, body }], index: 0, dir: 1 });
      else if (++tries < 20) pointTimer.current = window.setTimeout(attempt, 150);
    };
    pointTimer.current = window.setTimeout(attempt, 200);
  }, []);
  useEffect(() => () => window.clearTimeout(pointTimer.current), []);

  const value = useMemo<Ctx>(
    () => ({
      welcomeOpen,
      tour,
      openWelcome: () => {
        if (tourRef.current) endTour();
        setWelcomeOpen(true);
      },
      closeWelcome,
      startGuide,
      pointAt,
      go: (index) =>
        setTour((t) => {
          if (!t) return t;
          const i = Math.max(0, Math.min(t.steps.length - 1, index));
          return { ...t, index: i, dir: i < t.index ? -1 : 1 };
        }),
      endTour,
    }),
    [welcomeOpen, tour, closeWelcome, startGuide, pointAt, endTour],
  );

  return <OnboardingCtx.Provider value={value}>{children}</OnboardingCtx.Provider>;
}

export function useOnboarding() {
  const c = useContext(OnboardingCtx);
  if (!c) throw new Error('useOnboarding outside provider');
  return c;
}
