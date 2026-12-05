import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { ABBREVIATIONS } from '../data/content';
import { useStore } from '../lib/store';
import { EASE } from './Motion';
import { IconCheckCircle, IconClose, IconMenu, IconSearch } from './Icons';

export function Header() {
  const { reports, showToast } = useStore();
  const [open, setOpen] = useState(false);
  const loc = useLocation();
  useEffect(() => setOpen(false), [loc.pathname, loc.search]);
  const openCount = reports.filter((r) => r.step < 3).length;

  return (
    <header className="header">
      <div className="container header__inner">
        <Link to="/" className="brand" aria-label="Déjà vu – home">
          <span className="brand__crest" aria-hidden>
            DH
          </span>
          <span>
            <span className="brand__name">Den Haag</span>
            <span className="brand__tag">Déjà vu · KCC knowledge search</span>
          </span>
        </Link>
        <button className="nav__menu-btn" aria-label="Menu" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
          <IconMenu />
        </button>
        <nav className={`nav${open ? ' is-open' : ''}`} aria-label="Main">
          <NavLink to="/topics" className="nav__link">
            Topics
          </NavLink>
          <NavLink to="/abbreviations" className="nav__link">
            Abbreviations
          </NavLink>
          {/* Research (task 6): "why is it in the footer?" → My reports now lives in the main navigation */}
          <NavLink to="/reports" className="nav__link">
            My reports
            {openCount > 0 && <span className="nav__count" aria-label={`${openCount} open`}>{openCount}</span>}
          </NavLink>
          <NavLink to="/about" className="nav__link">
            The municipality
          </NavLink>
          <button
            type="button"
            className="nav__link"
            onClick={() => showToast({ text: 'De Nederlandse versie komt in de volgende sprint.' })}
          >
            Nederlands
          </button>
        </nav>
      </div>
    </header>
  );
}

export function Footer() {
  return (
    <footer className="footer">
      <div className="container footer__inner">
        <div>
          <p className="t-strong">Déjà vu</p>
          <p className="t-meta">Prototype knowledge search for the KCC customer service. Not an official website of the municipality.</p>
        </div>
        <div className="row" style={{ gap: 'var(--space-3)' }}>
          <Link className="t-meta" to="/design-system">
            Design system
          </Link>
          <Link className="t-meta" to="/reports">
            My reports
          </Link>
          <Link className="t-meta" to="/about">
            About this tool
          </Link>
        </div>
      </div>
    </footer>
  );
}

/* ---- Floating language tools + abbreviation drawer ---------------------- */
export function LanguageTools() {
  const { drawerOpen, setDrawerOpen } = useStore();
  const [q, setQ] = useState('');
  const [dept, setDept] = useState('All');

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setDrawerOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [setDrawerOpen]);

  const depts = useMemo(() => {
    const m = new Map<string, number>();
    ABBREVIATIONS.forEach((a) => m.set(a.dept, (m.get(a.dept) || 0) + 1));
    return [['All', ABBREVIATIONS.length] as [string, number], ...[...m.entries()].sort((a, b) => b[1] - a[1])];
  }, []);

  const norm = (s: string) => s.toLowerCase().replace(/[.\s]/g, '');
  const list = ABBREVIATIONS.filter((a) => (dept === 'All' || a.dept === dept) && (!q || norm(a.code + a.full + (a.en || '')).includes(norm(q))));

  return (
    <>
      <AnimatePresence>
        {!drawerOpen && (
          <motion.button
            className="fab"
            aria-label="Language tools: abbreviations"
            onClick={() => setDrawerOpen(true)}
            initial={{ scale: 0.6, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.6, opacity: 0 }}
            transition={{ duration: 0.24, ease: EASE }}
          >
            <IconMenu />
            <span className="fab__label">Abbreviations</span>
          </motion.button>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {drawerOpen && (
          <>
            <motion.div className="scrim" onClick={() => setDrawerOpen(false)} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
            <motion.aside
              className="drawer"
              role="dialog"
              aria-modal="true"
              aria-label="All abbreviations"
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ duration: 0.4, ease: EASE }}
            >
              <div className="drawer__head">
                <h2 className="t-subtitle">All abbreviations</h2>
                <button className="icon-btn" aria-label="Close" onClick={() => setDrawerOpen(false)}>
                  <IconClose />
                </button>
              </div>
              <div className="drawer__body stack-2">
                <div className="search" style={{ height: 'var(--size-control-lg)', borderWidth: 1, paddingInline: 'var(--space-2)' }}>
                  <IconSearch size={16} className="search__icon" />
                  <input autoFocus className="search__input" style={{ fontSize: 'var(--text-md)' }} placeholder="Search for an abbreviation" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search for an abbreviation" />
                </div>
                <p className="t-meta">Dots, spaces and capitals do not matter.</p>
                <div className="chips">
                  {depts.slice(0, 5).map(([d, n]) => (
                    <button key={d} className={`chip chip--white${dept === d ? ' chip--active' : ''}`} onClick={() => setDept(d)}>
                      {d === 'All' ? 'All departments' : d} {n}
                    </button>
                  ))}
                </div>
                <div>
                  <AnimatePresence initial={false}>
                    {list.map((a) => (
                      <motion.div
                        key={a.code}
                        layout="position"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        style={{ padding: 'var(--space-2) 0', borderBottom: 'var(--border-1)' }}
                      >
                        <div className="row">
                          <span className="abbr-code">{a.code}</span>
                          <span className="tag tag--muted">{a.dept}</span>
                          {a.confirmed === false && <span className="tag tag--warn">not confirmed</span>}
                        </div>
                        <p className="t-body" style={{ marginTop: 'var(--space-0-5)' }}>{a.full}</p>
                        {a.en && <p className="t-meta">{a.en}</p>}
                      </motion.div>
                    ))}
                  </AnimatePresence>
                  {list.length === 0 && <p className="t-meta" style={{ paddingBlock: 'var(--space-3)' }}>No abbreviation found.</p>}
                </div>
                <Link to="/abbreviations" className="link-arrow" onClick={() => setDrawerOpen(false)}>
                  Open the full list
                </Link>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}

/* ---- Toast -------------------------------------------------------------- */
export function ToastHost() {
  const { toast, hideToast } = useStore();
  return (
    <div className="toast-wrap" aria-live="polite">
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.id}
            className="toast"
            initial={{ opacity: 0, y: 16, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.32, ease: EASE }}
          >
            <IconCheckCircle />
            <span>{toast.text}</span>
            {toast.link && (
              <Link to={toast.link.to} onClick={hideToast}>
                {toast.link.label}
              </Link>
            )}
            <button className="icon-btn" style={{ color: 'inherit', width: 32, height: 32 }} aria-label="Dismiss" onClick={hideToast}>
              <IconClose />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ---- Report modal ------------------------------------------------------- */
export function ReportModal() {
  const { reportDraft, closeReport, addReport, showToast } = useStore();
  const [title, setTitle] = useState('');
  const [note, setNote] = useState('');
  useEffect(() => {
    if (reportDraft) {
      setTitle(reportDraft.title);
      setNote('');
    }
  }, [reportDraft]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const r = addReport({ title: note ? `${title}: ${note}` : title, query: reportDraft?.query });
    closeReport();
    showToast({ text: `Report #${r.id} sent. A knowledge officer picks it up.`, link: { to: '/reports', label: 'See My reports' } });
  };

  return (
    <AnimatePresence>
      {reportDraft && (
        <>
          <motion.div className="scrim" onClick={closeReport} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
          <div className="modal-wrap">
            <motion.form
              className="modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="report-title"
              onSubmit={submit}
              initial={{ opacity: 0, y: 24, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 16, scale: 0.98 }}
              transition={{ duration: 0.32, ease: EASE }}
            >
              <div className="row row--between">
                <h2 id="report-title" className="t-title">
                  Report this
                </h2>
                <button type="button" className="icon-btn" aria-label="Close" onClick={closeReport}>
                  <IconClose />
                </button>
              </div>
              <p className="t-meta" style={{ marginTop: 'var(--space-1)' }}>
                Reports go to the knowledge officers, then to the team that owns the subject. You can follow it in My reports.
              </p>
              <div style={{ marginTop: 'var(--space-3)' }}>
                <div className="field">
                  <label htmlFor="r-title">What is wrong or missing?</label>
                  <input id="r-title" className="text-input" value={title} onChange={(e) => setTitle(e.target.value)} required />
                </div>
                <div className="field">
                  <label htmlFor="r-note">Anything the caller said that helps? (optional)</label>
                  <textarea id="r-note" className="text-input" value={note} onChange={(e) => setNote(e.target.value)} placeholder="No names or personal details" />
                </div>
                {reportDraft.query && (
                  <p className="t-meta" style={{ marginTop: 'var(--space-2)' }}>
                    Your search “{reportDraft.query}” is added to the report.
                  </p>
                )}
              </div>
              <div className="row" style={{ marginTop: 'var(--space-4)', justifyContent: 'flex-end', gap: 'var(--space-2)' }}>
                <button type="button" className="btn btn--ghost" onClick={closeReport}>
                  Cancel
                </button>
                <button type="submit" className="btn btn--primary">
                  Send report
                </button>
              </div>
            </motion.form>
          </div>
        </>
      )}
    </AnimatePresence>
  );
}

