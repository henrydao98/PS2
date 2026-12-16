import { useEffect, useMemo } from 'react';
import { Link, Navigate, useSearchParams } from 'react-router-dom';
import { Reveal } from '../components/Motion';
import { SearchBar } from '../components/SearchBar';
import { Breadcrumb } from '../components/ui';
import { ANSWERS } from '../data/content';
import { FLOWS } from '../data/flows';
import { GLOSSARY } from '../data/glossary';
import { MAP_ANSWERS } from '../data/mapAnswers';
import { pick, useLang } from '../lib/i18n';
import { readCtx, resolve, topicOf, writeCtx, type Ctx, type Resolution } from '../lib/search';
import AbbrView from './views/AbbrView';
import AddressView from './views/AddressView';
import AnswerView from './views/AnswerView';
import MapAnswerView from './views/MapAnswerView';
import NarrowView from './views/NarrowView';
import NoMatchView from './views/NoMatchView';
import ResultsView from './views/ResultsView';
import TranslateView from './views/TranslateView';

/* The topic of the call so far, so a short follow-up ("And the whole street?", "How much per month?")
   is answered in context. Kept in this tab for 30 minutes; `noctx=1` searches without it. */
const TOPIC: Record<Ctx, { en: string; nl: string }> = {
  tree: { en: 'the tree', nl: 'de boom' },
  waste: { en: 'the bulky waste', nl: 'het grofvuil' },
  care: { en: 'help at home', nl: 'hulp thuis' },
};

export default function SearchPage() {
  const [params] = useSearchParams();
  const { lang, t } = useLang();
  const q = params.get('q') ?? '';
  const literal = params.get('literal') === '1';
  const noctx = params.get('noctx') === '1';
  // Read once per question: the context the question was asked in.
  const ctx = useMemo(() => (noctx || literal ? null : readCtx()), [q, noctx, literal]); // eslint-disable-line react-hooks/exhaustive-deps
  const res: Resolution = useMemo(() => {
    if (literal) {
      const r = resolve('thing you need ' + q); // force "did you mean" with parking-style suggestions
      return r.kind === 'nomatch' ? { ...r, term: q } : r;
    }
    return resolve(q, ctx);
  }, [q, literal, ctx]);

  // This question sets the context for the next one.
  useEffect(() => {
    if (literal || res.kind === 'empty') return;
    const next = topicOf(res);
    if (next !== 'keep') writeCtx(next);
  }, [res, literal]);


  if (res.kind === 'empty') return <Navigate to="/" replace />;

  const crumb =
    res.kind === 'answer'
      ? pick(lang, ANSWERS[res.id].crumb, ANSWERS[res.id].nl?.crumb)
      : res.kind === 'map'
        ? pick(lang, MAP_ANSWERS[res.id].crumb, MAP_ANSWERS[res.id].nl?.crumb)
        : res.kind === 'flow'
          ? FLOWS[res.id].crumb
          : res.kind === 'nomatch'
            ? res.mode === 'nothing-written'
              ? q
              : t('no match')
            : res.kind === 'results'
              ? res.via
                ? q
                : res.term
              : res.kind === 'abbr'
                ? res.codes.join(', ')
                : res.kind === 'translate'
                  ? res.topic
                    ? `${t('in Dutch')}: ${pick(lang, GLOSSARY[res.topic].title.en, GLOSSARY[res.topic].title.nl).toLowerCase()}`
                    : t('in Dutch')
                  : res.kind === 'address'
                    ? t('address')
                    : q;

  return (
    <>
      <Breadcrumb items={[{ label: t('Home'), to: '/' }, { label: t('Search'), to: '/' }, { label: crumb }]} />
      <div className="page" key={q + literal + noctx}>
        <div className="container">
          <Reveal>
            <SearchBar initial={q} />
          </Reveal>
          {res.followUp && (
            <Reveal delay={0.02}>
              <p className="followup" data-tour="followup">
                <span className="followup__dot" aria-hidden />
                <span>
                  {t('Read as a follow-up about')} <span className="t-strong">{pick(lang, TOPIC[res.followUp].en, TOPIC[res.followUp].nl)}</span>.
                </span>
                <Link className="link" to={`/search?q=${encodeURIComponent(q)}&noctx=1`}>
                  {t('Search it on its own')}
                </Link>
              </p>
            </Reveal>
          )}
          {res.kind === 'answer' && <AnswerView answer={ANSWERS[res.id]} query={q} />}
          {res.kind === 'flow' && <NarrowView flow={FLOWS[res.id]} query={q} via={res.via} term={res.term} />}
          {res.kind === 'map' && <MapAnswerView a={MAP_ANSWERS[res.id]} query={q} />}
          {(res.kind === 'results' || res.kind === 'topics') && <ResultsView res={res} query={q} />}
          {res.kind === 'nomatch' && <NoMatchView res={res} query={q} />}
          {res.kind === 'abbr' && <AbbrView codes={res.codes} query={q} />}
          {res.kind === 'translate' && <TranslateView topic={res.topic} />}
          {res.kind === 'address' && <AddressView query={res.query} ctx={ctx} />}
        </div>
      </div>
    </>
  );
}
