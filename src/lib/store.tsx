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
  reportDraft: { title: string; query?: string } | null;
  openReport: (d: { title: string; query?: string }) => void;
  closeReport: () => void;
}

const Ctx = createContext<Store | null>(null);
const KEY = 'dejavu.reports.v1';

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
  const [reportDraft, setReportDraft] = useState<{ title: string; query?: string } | null>(null);
  const timer = useRef<number>();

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
    }),
    [reports, addReport, toast, showToast, drawerOpen, reportDraft],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore() {
  const s = useContext(Ctx);
  if (!s) throw new Error('useStore outside provider');
  return s;
}
