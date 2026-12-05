import { AnimatePresence, LayoutGroup, motion } from 'motion/react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { IconArrowRight, IconCheck, IconChevronDown } from '../../components/Icons';
import { EASE, Reveal, Stagger } from '../../components/Motion';
import { RelatedPanel, ResultCard, SourceBadge } from '../../components/ui';
import { ELSEWHERE_PARKING, OFTEN_PARKING, SRC, TOPIC_INFO, type Doc } from '../../data/content';
import { hiddenFor, type Resolution } from '../../lib/search';

type R = Extract<Resolution, { kind: 'results' } | { kind: 'topics' }>;

const SEARCHED = [
  { s: SRC.web, d: 'Public website pages' },
  { s: SRC.kb, d: 'KCC work instructions and council decisions' },
  { s: SRC.gis, d: 'Maps: zones, charging points' },
  { s: SRC.teams, d: 'KCC channels (not verified)' },
  { s: SRC.ext, d: 'Dienst Toeslagen, Woonnet Haaglanden' },
  { s: { kind: 'kennisbank', label: 'Raadsinformatie' } as const, d: 'Council information system' },
];

export default function ResultsView({ res, query }: { res: R; query: string }) {
  const [showHidden, setShowHidden] = useState(false);
  const [topic, setTopic] = useState<string>('All');
  const [sourcesOpen, setSourcesOpen] = useState(false);
  const isTopics = res.kind === 'topics';
  const via = res.kind === 'results' ? res.via : undefined;
  const sources = res.kind === 'results' ? res.sources : 6;

  const all: Doc[] = useMemo(() => (showHidden ? [...res.docs, ...hiddenFor(res.term)] : res.docs), [res, showHidden]);
  const topics = useMemo(() => {
    const m = new Map<string, number>();
    all.forEach((d) => m.set(d.topic, (m.get(d.topic) || 0) + 1));
    return [...m.entries()].sort((a, b) => b[1] - a[1]);
  }, [all]);
  const list = topic === 'All' ? all : all.filter((d) => d.topic === topic);
  const isParking = all.some((d) => d.topic === 'Parking');

  return (
    <>
      {via && (
        <Reveal delay={0.04}>
          <div className="callout callout--warning callout--strip" style={{ marginTop: 'var(--space-2)' }}>
            <span className="callout__label">SEARCHED AS</span>
            <span>“{via}”</span>
            <IconArrowRight />
            <span className="t-strong">{res.term}</span>
          </div>
          <Link className="link" to={`/search?q=${encodeURIComponent(via)}&literal=1`} style={{ display: 'inline-block', marginTop: 'var(--space-1)', fontSize: 'var(--text-sm)' }}>
            Not what you meant?
          </Link>
        </Reveal>
      )}

      <Reveal delay={0.08}>
        <div style={{ marginTop: 'var(--space-2)' }}>
          <p className="row t-meta" style={{ color: 'var(--ink-600)' }}>
            <span>
              {list.length} {list.length === 1 ? 'result' : 'results'} for “{res.term}”
            </span>
            {!isTopics && (
              <>
                <span aria-hidden>·</span>
                <button type="button" className="link link--green" aria-expanded={sourcesOpen} onClick={() => setSourcesOpen((v) => !v)} style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--space-0-5)' }}>
                  searched {sources} sources <IconChevronDown style={{ transform: sourcesOpen ? 'rotate(180deg)' : undefined, transition: 'transform var(--dur-base) var(--ease-out)' }} />
                </button>
              </>
            )}
          </p>
          <AnimatePresence initial={false}>
            {sourcesOpen && (
              <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.32, ease: EASE }} style={{ overflow: 'hidden' }}>
                <div className="card card--quiet" style={{ marginTop: 'var(--space-1)', display: 'grid', gap: 'var(--space-1) var(--space-3)', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))' }}>
                  {SEARCHED.slice(0, sources).map((x) => (
                    <div key={x.s.label} className="row">
                      <SourceBadge source={x.s} />
                      <span className="t-meta" style={{ color: 'var(--ink-600)' }}>
                        {x.d}
                      </span>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
          {!isTopics && (
            <label className="row" style={{ marginTop: 'var(--space-1)', cursor: 'pointer', fontSize: 'var(--text-sm)' }}>
              <input type="checkbox" className="sr-only" checked={showHidden} onChange={(e) => setShowHidden(e.target.checked)} />
              <span className={`checkbox${showHidden ? ' is-on' : ''}`} style={{ width: 'var(--space-2)', height: 'var(--space-2)', borderRadius: 2 }} aria-hidden>
                <IconCheck size={12} />
              </span>
              Also show outdated and not verified information
            </label>
          )}
        </div>
      </Reveal>

      <div className="grid-results">
        <Reveal delay={0.12} as="aside">
          <nav aria-label="Filter by topic" className="facets">
            <button type="button" className={`facet${topic === 'All' ? ' is-active' : ''}`} onClick={() => setTopic('All')}>
              <span className="facet__name" style={{ paddingLeft: topic === 'All' ? 'var(--space-1)' : 0 }}>
                All results
              </span>
              <span className="facet__count">{all.length}</span>
            </button>
            {topics.map(([t, n]) => (
              <button key={t} type="button" className={`facet${topic === t ? ' is-active' : ''}`} onClick={() => setTopic(t)}>
                <span className="facet__name" style={{ paddingLeft: topic === t ? 'var(--space-1)' : 0 }}>
                  {t}
                </span>
                <span className="facet__count">{n}</span>
                <span className="facet__desc">{TOPIC_INFO[t]?.desc}</span>
              </button>
            ))}
            {isParking && !isTopics && (
              <div className="facets__more">
                <p className="t-overline">Elsewhere in parking</p>
                {ELSEWHERE_PARKING.map((e) => (
                  <Link key={e.to} to={e.to} className="link">
                    {e.label}
                  </Link>
                ))}
              </div>
            )}
          </nav>
        </Reveal>

        <LayoutGroup>
          <Stagger className="stack-2" delay={0.16} key={topic + String(showHidden)}>
            {list.map((d) => (
              <ResultCard key={d.id} doc={d} showTopic={isTopics} />
            ))}
          </Stagger>
        </LayoutGroup>

        <div>
          {isTopics ? (
            <RelatedPanel
              title="People often search this instead"
              items={[
                { q: 'parking permit', to: 'parking permit' },
                { q: 'environmental permit', to: 'environmental permit' },
                { q: 'evenementenvergunning', to: '/result/events-permit' },
              ]}
              footer="Add what you were looking for."
              footerQuery={query}
            />
          ) : (
            <RelatedPanel title="Often needed with this" items={isParking ? OFTEN_PARKING : [{ q: 'Most asked today', to: '/' }]} footer="Add what you were looking for." footerQuery={query} />
          )}
        </div>
      </div>
    </>
  );
}
