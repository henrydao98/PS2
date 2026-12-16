import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { SEED_REPORTS, type Report } from '../data/content';

interface Toast { id: number; text: string; link?: { to: string; label: string } }

interface Store {
  reports: Report[];
  addReport: (r: { title: string; query?: string }) => Report;
  toast: Toast | null;
  showToast: (t: Omit<Toast, 'id'>) => void;
  hideToast: () => void;
  drawerOpen: boolean;
  setDrawerOpen: (v: boolean) => void;
  reportDraft: { title: string; query?: string; note?: string } | null;
  openReport: (d: { title: string; query?: string; note?: string }) => void;
  closeReport: () => void;
  /** Text to search in the abbreviation drawer when it opens (e.g. a clicked "Wmo"). */
  drawerQuery: string;
  openAbbr: (q?: string) => void;
  /** Demo scenario the presenter is running (see data/scenarios.ts). */
  scenario: ScenarioState | null;
  setScenario: (s: ScenarioState | null) => void;
  resetDemo: () => void;
  /** The help panel (assistant, introduction, tips). */
  helpOpen: boolean;
  setHelpOpen: (v: boolean) => void;
}

export interface ScenarioState { id: string; step: number; min?: boolean }

const Ctx = createContext<Store | null>(null);
const KEY = 'dejavu.reports.v1';
const SKEY = 'dejavu.scenario.v1';

export function StoreProvider({ children }: { children: ReactNode }) {
  const [reports, setReports] = useState<Report[]>(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) return JSON.parse(raw);
    } catch {
      /* ignore */
    }
    return SEED_REPORTS;
  });
  const [toast, setToast] = useState<Toast | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [reportDraft, setReportDraft] = useState<{ title: string; query?: string; note?: string } | null>(null);
  const [drawerQuery, setDrawerQuery] = useState('');
  const [scenario, setScenarioState] = useState<ScenarioState | null>(() => {
    try {
      const raw = sessionStorage.getItem(SKEY);
      if (raw) return JSON.parse(raw);
    } catch {
      /* ignore */
    }
    return null;
  });
  const setScenario = useCallback((sc: ScenarioState | null) => {
    setScenarioState(sc);
    try {
      if (sc) sessionStorage.setItem(SKEY, JSON.stringify(sc));
      else sessionStorage.removeItem(SKEY);
    } catch {
      /* ignore */
    }
  }, []);
  const timer = useRef<number>();
  const [helpOpen, setHelpOpen] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(reports));
    } catch {
      /* ignore */
    }
  }, [reports]);

  const showToast = useCallback((t: Omit<Toast, 'id'>) => {
    window.clearTimeout(timer.current);
    setToast({ ...t, id: Date.now() });
    timer.current = window.setTimeout(() => setToast(null), 5600);
  }, []);

  const addReport = useCallback((r: { title: string; query?: string }) => {
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    const report: Report = {
      id: Math.max(2481, ...reports.map((x) => x.id)) + 1,
      title: r.title,
      query: r.query,
      sent: `sent today ${hh}:${mm}`,
      step: 0,
      who: 'Waiting for a knowledge officer · usually picked up within 1 working day',
    };
    setReports((prev) => [report, ...prev]);
    return report;
  }, [reports]);

  const value = useMemo<Store>(
    () => ({
      reports,
      addReport,
      toast,
      showToast,
      hideToast: () => setToast(null),
      drawerOpen,
      setDrawerOpen,
      reportDraft,
      openReport: (d) => setReportDraft(d),
      closeReport: () => setReportDraft(null),
      drawerQuery,
      openAbbr: (q = '') => {
        setDrawerQuery(q);
        setDrawerOpen(true);
      },
      scenario,
      setScenario,
      resetDemo: () => setReports(SEED_REPORTS),
      helpOpen,
      setHelpOpen,
    }),
    [reports, addReport, toast, showToast, drawerOpen, reportDraft, drawerQuery, scenario, setScenario, helpOpen],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore() {
  const s = useContext(Ctx);
  if (!s) throw new Error('useStore outside provider');
  return s;
}
