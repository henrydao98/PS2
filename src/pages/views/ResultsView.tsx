import { AnimatePresence, LayoutGroup, motion } from 'motion/react';
import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { IconArrowRight, IconCheck, IconChevronDown, IconPin } from '../../components/Icons';
import { EASE, Reveal, Stagger } from '../../components/Motion';
import { RelatedPanel, ResultCard, SourceBadge } from '../../components/ui';
import { ELSEWHERE_PARKING, OFTEN_PARKING, SRC, TOPIC_INFO, type Doc } from '../../data/content';
import { useLang } from '../../lib/i18n';
import { hiddenFor, type Resolution } from '../../lib/search';
import { layersFor, placeIn, TOPIC_LAYERS, type Place } from '../../map/resultLayers';

const ResultsMap = lazy(() => import('../../map/ResultsMap'));

const WASTE_TOPICS = ['Waste', 'Household waste', 'Bulky waste', 'Garden waste', 'Hazardous waste', 'Drop-off points'];
const OFTEN_WASTE = [
  { q: 'Book a bulky waste pickup', to: '/result/bulky-pickup', hint: 'Most asked today' },
  { q: 'Where is the nearest drop-off point?', to: 'where is the nearest waste drop-off point?' },
  { q: 'And the fridge? Is that bulky waste too?', to: 'fridge' },
];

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
  const { t } = useLang();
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
  const isWaste = all.length > 0 && all.every((d) => WASTE_TOPICS.includes(d.topic));
  const word = topic !== 'All' ? TOPIC_INFO[topic]?.word : undefined;

  // The map next to the results: layers follow the topic filter, a place in the query zooms in.
  const layers = useMemo(() => layersFor(topic === 'All' ? all : list), [all, list, topic]);
  const [place, setPlace] = useState<Place | null>(null);
  useEffect(() => {
    let live = true;
    setPlace(null);
    placeIn(query).then((p) => live && setPlace(p));
    return () => {
      live = false;
    };
  }, [query]);
  const hasMap = layers.length > 0;

  return (
    <>
      {via && (
        <Reveal delay={0.04}>
          <div className="callout callout--warning callout--strip" style={{ marginTop: 'var(--space-2)' }} data-tour="searched-as">
            <span className="callout__label">{t('SEARCHED AS')}</span>
            <span>“{via}”</span>
            <IconArrowRight />
            <span className="t-strong">{res.term}</span>
          </div>
          <Link className="link" to={`/search?q=${encodeURIComponent(via)}&literal=1`} style={{ display: 'inline-block', marginTop: 'var(--space-1)', fontSize: 'var(--text-sm)' }}>
            {t('Not what you meant?')}
          </Link>
        </Reveal>
      )}

      <Reveal delay={0.08}>
        <div style={{ marginTop: 'var(--space-2)' }}>
          <p className="row t-meta" style={{ color: 'var(--ink-600)' }}>
            <span>
              {list.length} {list.length === 1 ? t('result') : t('results')} {t('for')} “{res.term}”
            </span>
            {!isTopics && (
              <>
                <span aria-hidden>·</span>
                <button type="button" className="link link--green" aria-expanded={sourcesOpen} onClick={() => setSourcesOpen((v) => !v)} style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--space-0-5)' }}>
                  {t('searched')} {sources} {t('sources')} <IconChevronDown style={{ transform: sourcesOpen ? 'rotate(180deg)' : undefined, transition: 'transform var(--dur-base) var(--ease-out)' }} />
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
            <label className="row" style={{ marginTop: 'var(--space-1)', cursor: 'pointer', fontSize: 'var(--text-sm)' }} data-tour="outdated">
              <input type="checkbox" className="sr-only" checked={showHidden} onChange={(e) => setShowHidden(e.target.checked)} />
              <span className={`checkbox${showHidden ? ' is-on' : ''}`} style={{ width: 'var(--space-2)', height: 'var(--space-2)', borderRadius: 2 }} aria-hidden>
                <IconCheck size={12} />
              </span>
              {t('Also show outdated and not verified information')}
            </label>
          )}
        </div>
      </Reveal>

      {isTopics && (
        <Reveal delay={0.1}>
          <div className="broad" role="note" data-tour="broad">
            <strong>
              “{res.term}” {t('is a broad word.')}
            </strong>{' '}
            {t('It is used in')} {topics.length} {t('topics. Pick the topic on the left that fits the question — each topic shows its official word.')}
          </div>
        </Reveal>
      )}

      <div className={`grid-results${hasMap ? ' grid-results--map' : ''}`}>
        <Reveal delay={0.12} as="aside">
          <nav aria-label="Filter by topic" className="facets" data-tour="facets">
            <button type="button" className={`facet${topic === 'All' ? ' is-active' : ''}`} onClick={() => setTopic('All')}>
              <span className="facet__name" style={{ paddingLeft: topic === 'All' ? 'var(--space-1)' : 0 }}>
                {t('All results')}
              </span>
              <span className="facet__count">{all.length}</span>
            </button>
            {topics.map(([tp, n]) => (
              <button key={tp} type="button" className={`facet${topic === tp ? ' is-active' : ''}`} onClick={() => setTopic(tp)}>
                <span className="facet__name" style={{ paddingLeft: topic === tp ? 'var(--space-1)' : 0 }}>
                  {t(tp)}
                </span>
                <span className="facet__count">
                  {TOPIC_LAYERS[tp] && <IconPin size={12} className="facet__pin" aria-label={t('on the map')} />}
                  {n}
                </span>
                <span className="facet__desc">
                  {t(TOPIC_INFO[tp]?.desc ?? '')}
                  {TOPIC_INFO[tp]?.word && isTopics && (
                    <>
                      {' · '}
                      <em className="facet__word">{TOPIC_INFO[tp].word}</em>
                    </>
                  )}
                </span>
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

        <div className="stack-3" style={{ minWidth: 0 }}>
          {hasMap && (
            <Reveal delay={0.14}>
              <Suspense fallback={<div className="rmap__frame" />}>
                <ResultsMap layers={layers} place={place} onClearPlace={() => setPlace(null)} docs={all} topics={topics.map(([tp]) => tp)} topic={topic} onTopic={setTopic} />
              </Suspense>
            </Reveal>
          )}
        <LayoutGroup>
          {hasMap && <p className="t-overline">{list.length} {list.length === 1 ? t('result') : t('results')}</p>}
          <Stagger className="stack-2" delay={0.16} key={topic + String(showHidden)}>
            {word && (
              <div className="official-word">
                <span className="t-meta">{t('Official word for this topic')}</span>
                <strong>{word}</strong>
                <Link className="btn btn--secondary btn--sm" to={`/search?q=${encodeURIComponent(word)}`}>
                  {t('Search for')} “{word}” <IconArrowRight />
                </Link>
              </div>
            )}
            {list.map((d, i) => (
              <ResultCard key={d.id} doc={d} showTopic={isTopics} tour={i === 0 ? 'results-list' : undefined} />
            ))}
          </Stagger>
        </LayoutGroup>
        </div>

        <div>
          {isTopics ? (
            <RelatedPanel
              compact={hasMap}
              title={t('People often search this instead')}
              items={
                isWaste
                  ? [
                      { q: 'grofvuil', to: 'grofvuil', hint: 'bulky waste' },
                      { q: 'afvalbrengstation', to: 'where is the nearest waste drop-off point?' },
                      { q: 'huisvuil', to: 'huisvuil' },
                    ]
                  : [
                      { q: 'parking permit', to: 'parking permit' },
                      { q: 'environmental permit', to: 'environmental permit' },
                      { q: 'evenementenvergunning', to: '/result/events-permit' },
                    ]
              }
              footer="Add what you were looking for."
              footerQuery={query}
            />
          ) : (
            <RelatedPanel compact={hasMap} title={t('Often needed with this')} items={isParking ? OFTEN_PARKING : isWaste ? OFTEN_WASTE : [{ q: t('Most asked today'), to: '/' }]} footer="Add what you were looking for." footerQuery={query} />
          )}
        </div>
      </div>
    </>
  );
}
