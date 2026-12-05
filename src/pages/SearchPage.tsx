import { useMemo } from 'react';
import { Navigate, useSearchParams } from 'react-router-dom';
import { Reveal } from '../components/Motion';
import { SearchBar } from '../components/SearchBar';
import { Breadcrumb } from '../components/ui';
import { ANSWERS } from '../data/content';
import { FLOWS } from '../data/flows';
import { MAP_ANSWERS } from '../data/mapAnswers';
import { pick, useLang } from '../lib/i18n';
import { resolve, type Resolution } from '../lib/search';
import AnswerView from './views/AnswerView';
import MapAnswerView from './views/MapAnswerView';
import NarrowView from './views/NarrowView';
import NoMatchView from './views/NoMatchView';
import ResultsView from './views/ResultsView';

export default function SearchPage() {
  const [params] = useSearchParams();
  const { lang, t } = useLang();
  const q = params.get('q') ?? '';
  const literal = params.get('literal') === '1';
  const res: Resolution = useMemo(() => {
    if (literal) {
      const r = resolve('thing you need ' + q); // force "did you mean" with parking-style suggestions
      return r.kind === 'nomatch' ? { ...r, term: q } : r;
    }
    return resolve(q);
  }, [q, literal]);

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
            : q;

  return (
    <>
      <Breadcrumb items={[{ label: t('Home'), to: '/' }, { label: t('Search'), to: '/' }, { label: crumb }]} />
      <div className="page" key={q + literal}>
        <div className="container">
          <Reveal>
            <SearchBar initial={q} />
          </Reveal>
          {res.kind === 'answer' && <AnswerView answer={ANSWERS[res.id]} query={q} />}
          {res.kind === 'flow' && <NarrowView flow={FLOWS[res.id]} query={q} via={res.via} term={res.term} />}
          {res.kind === 'map' && <MapAnswerView a={MAP_ANSWERS[res.id]} query={q} />}
          {(res.kind === 'results' || res.kind === 'topics') && <ResultsView res={res} query={q} />}
          {res.kind === 'nomatch' && <NoMatchView res={res} query={q} />}
        </div>
      </div>
    </>
  );
}
