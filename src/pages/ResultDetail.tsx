import { motion } from 'motion/react';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { IconArrowLeft, IconCheckCircle, IconChevron, IconClock, IconWarning } from '../components/Icons';
import { Item, Reveal, Stagger } from '../components/Motion';
import { Breadcrumb, SourceBadge } from '../components/ui';
import { docById } from '../data/content';
import { useStore } from '../lib/store';
import NotFound from './NotFound';

type Tab = 'says' | 'docs' | 'history';

export default function ResultDetail() {
  const { id = '' } = useParams();
  const doc = docById(id);
  const [tab, setTab] = useState<Tab>('says');
  const navigate = useNavigate();
  const { openReport, showToast } = useStore();
  if (!doc) return <NotFound />;

  const docs = doc.documents ?? [];
  const history = doc.history ?? [{ date: doc.updated, text: 'Published in this version.' }];
  const meta = doc.meta ?? `${doc.path}`;
  const statusText = doc.status === 'unverified' ? 'Not verified' : doc.status === 'outdated' ? 'Outdated' : doc.source.kind === 'kennisbank' && doc.meta ? 'Still the current decision' : 'Still current';

  const tabs: { id: Tab; label: string; count?: number }[] = [
    { id: 'says', label: 'What it says' },
    { id: 'docs', label: 'Documents', count: docs.length },
    { id: 'history', label: 'History', count: history.length },
  ];

  return (
    <>
      <Breadcrumb items={[{ label: 'Home', to: '/' }, { label: 'Search', to: '/' }, { label: doc.topic, to: `/search?q=${encodeURIComponent(doc.topic === 'Parking' ? 'parking permit' : doc.title)}` }, { label: doc.title }]} />
      <div className="page">
        <div className="container container--narrow">
          <Reveal>
            <button type="button" className="link-arrow link-arrow--back" onClick={() => (window.history.length > 1 ? navigate(-1) : navigate('/'))}>
              <IconArrowLeft /> Back to results
            </button>
          </Reveal>
          <Reveal delay={0.04}>
            <h1 className="t-display" style={{ marginTop: 'var(--space-3)', fontSize: 'var(--text-3xl)', lineHeight: 'var(--lh-3xl)' }}>
              {doc.title}
            </h1>
            <p className="t-meta" style={{ marginTop: 'var(--space-1)' }}>
              {meta}
            </p>
          </Reveal>

          <Reveal delay={0.08}>
            <div className="card source-box" style={{ marginTop: 'var(--space-3)' }}>
              <div className="source-box__top">
                <SourceBadge source={doc.source} />
                <span className="t-meta" style={{ color: 'var(--ink-600)' }}>
                  {doc.path}
                </span>
              </div>
              <div className="source-box__bottom">
                <span className="meta-item">
                  <IconClock /> {doc.updated.startsWith('Synced') ? doc.updated : `Last updated ${doc.updated}`}
                </span>
                <span className={`meta-item${doc.status ? '' : ' meta-item--ok'}`}>
                  {doc.status ? <IconWarning /> : <IconCheckCircle />} {statusText}
                </span>
              </div>
            </div>
          </Reveal>

          {doc.warning && (
            <Reveal delay={0.12}>
              <div className="callout callout--warning" style={{ marginTop: 'var(--space-2)' }}>
                <p className="callout__title">
                  <IconWarning /> {doc.warning.title}
                </p>
                <p style={{ marginTop: 'var(--space-1)' }}>{doc.warning.text}</p>
                {doc.warning.linkTo && (
                  <Link to={doc.warning.linkTo} className="link-arrow" style={{ marginTop: 'var(--space-1)' }}>
                    {doc.warning.linkLabel} <IconChevron />
                  </Link>
                )}
              </div>
            </Reveal>
          )}

          <Reveal delay={0.16}>
            <div className="tabs" role="tablist" style={{ marginTop: 'var(--space-4)' }}>
              {tabs.map((t) => (
                <button key={t.id} role="tab" aria-selected={tab === t.id} className="tab" onClick={() => setTab(t.id)}>
                  {t.label}
                  {t.count !== undefined && <span className="tab__count">{t.count}</span>}
                  {tab === t.id && <motion.span layoutId="tab-ink" className="tab__ink" transition={{ type: 'spring', stiffness: 480, damping: 40 }} />}
                </button>
              ))}
            </div>
          </Reveal>

          <motion.div key={tab} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.32 }} style={{ marginTop: 'var(--space-4)' }} role="tabpanel">
            {tab === 'says' && (
              <section className="stack-2" style={{ maxWidth: 800 }}>
                <h2 className="t-title">What it says</h2>
                {doc.body.map((p) => (
                  <p key={p} className="t-lead">
                    {p}
                  </p>
                ))}
                {docs.length > 0 && (
                  <button type="button" className="link-arrow" onClick={() => setTab('docs')}>
                    {docs.length > 1 ? `See the ${docs.length} documents` : 'See the document'} <IconChevron />
                  </button>
                )}
              </section>
            )}
            {tab === 'docs' && (
              <section>
                <h2 className="t-title">Documents</h2>
                {docs.length === 0 && <p className="t-meta" style={{ marginTop: 'var(--space-2)' }}>No documents are attached.</p>}
                <Stagger className="stack-1" delay={0.04}>
                  {docs.map((d, i) => (
                    <Item key={d.title}>
                      <button
                        type="button"
                        className="card card--interactive doc"
                        style={{ width: '100%', textAlign: 'left', marginTop: i === 0 ? 'var(--space-2)' : 0 }}
                        onClick={() => showToast({ text: `${d.title} opens in the document viewer.` })}
                      >
                        <span className="doc__type">{d.type}</span>
                        <span className="doc__main">
                          <span className="doc__title" style={{ display: 'block' }}>
                            {d.title}
                          </span>
                          <span className="t-meta">{d.meta}</span>
                        </span>
                        <span className="doc__open">
                          Open <IconChevron className="chev" />
                        </span>
                      </button>
                    </Item>
                  ))}
                </Stagger>
              </section>
            )}
            {tab === 'history' && (
              <section>
                <h2 className="t-title">History</h2>
                <Stagger as="ol" className="timeline" delay={0.04}>
                  {history.map((h, i) => (
                    <Item as="li" key={h.date + h.text} className="timeline__item">
                      <p className="t-meta" style={{ marginTop: i === 0 ? 'var(--space-2)' : 0 }}>
                        {h.date}
                      </p>
                      <p>{h.text}</p>
                    </Item>
                  ))}
                </Stagger>
              </section>
            )}
          </motion.div>

          <hr style={{ border: 0, borderTop: 'var(--border-1)', margin: 'var(--space-6) 0 var(--space-3)' }} />
          <button type="button" className="link" onClick={() => openReport({ title: `Something wrong on “${doc.title}”` })}>
            Something wrong or missing? Report it
          </button>
        </div>
      </div>
    </>
  );
}
