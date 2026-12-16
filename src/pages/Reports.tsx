import { Link } from 'react-router-dom';
import { IconCheck, IconChevron } from '../components/Icons';
import { Item, Reveal, Stagger } from '../components/Motion';
import { Breadcrumb } from '../components/ui';
import { REPORT_STEPS } from '../data/content';
import { useStore } from '../lib/store';

export default function Reports() {
  const { reports, openReport } = useStore();
  const open = reports.filter((r) => r.step < 3).length;

  return (
    <>
      <Breadcrumb items={[{ label: 'Home', to: '/' }, { label: 'My reports' }]} />
      <div className="page">
        <div className="container container--narrow">
          <Reveal>
            <div className="row row--between" style={{ marginTop: 'var(--space-3)' }}>
              <div>
                <h1 className="t-display">My reports</h1>
                <p className="t-meta" style={{ marginTop: 'var(--space-1)' }}>
                  {open} open · {reports.length - open} changed. You see what happened with everything you reported.
                </p>
              </div>
              <button type="button" className="btn btn--secondary" onClick={() => openReport({ title: '' })}>
                New report
              </button>
            </div>
          </Reveal>

          <Stagger className="stack-2" delay={0.08} step={0.064}>
            {reports.map((r, i) => (
              <Item key={r.id}>
                <article className="card" style={{ marginTop: i === 0 ? 'var(--space-4)' : 0 }} data-tour={i === 0 ? 'reports-list' : undefined}>
                  <div className="row row--between" style={{ alignItems: 'flex-start' }}>
                    <h2 className="t-subtitle" style={{ fontSize: 'var(--text-lg)', lineHeight: 'var(--lh-md)' }}>
                      {r.title}
                    </h2>
                    <span className="t-meta">
                      #{r.id} · {r.sent}
                    </span>
                  </div>
                  <ol className="steps" aria-label="Status">
                    {REPORT_STEPS.map((s, idx) => {
                      const done = idx < r.step || (r.step === 3 && idx === 3);
                      const current = idx === r.step && r.step < 3;
                      return (
                        <li key={s} className={`step${done ? ' is-done' : ''}${current ? ' is-current' : ''}`} aria-current={current ? 'step' : undefined}>
                          <span className="step__dot">{done && <IconCheck size={12} />}</span>
                          {s}
                        </li>
                      );
                    })}
                  </ol>
                  <div className="row row--between" style={{ marginTop: 'var(--space-3)' }}>
                    <p className="t-meta" style={{ color: 'var(--ink-600)' }}>
                      {r.who}
                    </p>
                    {r.query && (
                      <Link className="link-arrow" to={`/search?q=${encodeURIComponent(r.query)}`} style={{ fontSize: 'var(--text-sm)' }}>
                        Open the answer <IconChevron />
                      </Link>
                    )}
                  </div>
                </article>
              </Item>
            ))}
          </Stagger>
        </div>
      </div>
    </>
  );
}
