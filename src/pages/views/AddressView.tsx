import { lazy, Suspense, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { IconChevron, IconExternal, IconPin, IconWarning } from '../../components/Icons';
import { Reveal } from '../../components/Motion';
import { ADDRESS_NEXT, ADDRESS_TOPICS } from '../../data/address';
import type { Ctx } from '../../data/expoQuestions';
import { pick, useLang } from '../../lib/i18n';
import { toHref } from '../../lib/search';
import { areaNameIn, checkProtectedTrees, type TreeCheck } from '../../map/checks';
import { geocode, writeCaller, type CallerAt } from '../../map/geo';

const MiniMap = lazy(() => import('../../map/MiniMap'));

/* The caller says their address ("Statenlaan 84"). The address is found, remembered for the rest
   of the call (the next map answer fills it in) and, for a tree question, checked in the WebGIS
   straight away. What happens next depends on the topic of the call. */

const LAYERS: Record<Ctx | 'none', string[]> = {
  tree: ['cityscapes', 'green', 'trees'],
  waste: ['waste-areas', 'dropoff'],
  care: ['neighbourhoods'],
  none: ['neighbourhoods'],
};

type State = { s: 'finding' } | { s: 'notfound' } | { s: 'found'; c: CallerAt };

export default function AddressView({ query, ctx }: { query: string; ctx: Ctx | null }) {
  const { lang, t } = useLang();
  const [st, setSt] = useState<State>({ s: 'finding' });
  const [trees, setTrees] = useState<TreeCheck | null | 'error'>(null);
  const topic = ctx ?? 'none';

  useEffect(() => {
    let live = true;
    setSt({ s: 'finding' });
    setTrees(null);
    geocode(query)
      .then((c) => {
        if (!live) return;
        if (!c) return setSt({ s: 'notfound' });
        setSt({ s: 'found', c });
        writeCaller(c);
        if (ctx === 'tree')
          checkProtectedTrees(c.at)
            .then((r) => live && setTrees(r))
            .catch(() => live && setTrees('error'));
      })
      .catch(() => live && setSt({ s: 'notfound' }));
    return () => {
      live = false;
    };
  }, [query, ctx]);

  if (st.s === 'finding') {
    return (
      <div className="card" style={{ maxWidth: 704, marginTop: 'var(--space-3)' }} aria-busy="true">
        <p className="t-strong row">
          <IconPin size={16} /> {t('Looking up the address…')}
        </p>
      </div>
    );
  }

  if (st.s === 'notfound') {
    return (
      <div style={{ maxWidth: 704 }}>
        <Reveal delay={0.04}>
          <div className="callout callout--warning" style={{ marginTop: 'var(--space-3)' }}>
            <p className="callout__title">
              <IconWarning /> {t('Address not found in Den Haag.')}
            </p>
            <p style={{ marginTop: 'var(--space-1)' }}>{t('Check the spelling with the caller: street name and house number, for example “Statenlaan 84”.')}</p>
          </div>
        </Reveal>
        <p className="t-meta" style={{ marginTop: 'var(--space-2)' }}>
          {t('Was it a question instead?')}{' '}
          <Link className="link" to={`/search?q=${encodeURIComponent(query)}&literal=1`}>
            {t('Search the words')}
          </Link>
        </p>
      </div>
    );
  }

  const c = st.c;
  const mapHref = `/map?layers=${LAYERS[topic].join(',')}&at=${c.at.join(',')}&z=17&pin=1&label=${encodeURIComponent(c.label)}`;
  const next = pick(lang, ADDRESS_NEXT[topic].en, ADDRESS_NEXT[topic].nl);

  return (
    <div className="grid-answer">
      <div className="stack-3" style={{ minWidth: 0 }}>
        <Reveal delay={0.04} className="stack-1">
          <span className="t-overline t-overline--green row">
            <IconPin size={16} /> {t('Caller’s address')}
          </span>
          <h1 className="t-headline">{c.label}</h1>
          <p className="t-meta">{t('Remembered for the rest of this call: the next map answer fills it in.')}</p>
        </Reveal>

        {ctx === 'tree' && (
          <Reveal delay={0.08}>
            {trees === null ? (
              <div className="card card--quiet">
                <p className="t-meta">{t('Checking in the WebGIS…')}</p>
              </div>
            ) : trees === 'error' ? (
              <div className="callout callout--warning">
                <p className="callout__title">
                  <IconWarning /> {t('The WebGIS could not be reached. Check the map later, or ask if the house is in a protected area.')}
                </p>
              </div>
            ) : (
              <div className={`callout ${trees.protected ? 'callout--warning' : 'callout--ok'}`}>
                <p className="callout__title">
                  {trees.protected ? `${t('Protected area')}: ${trees.name ? areaNameIn(trees.name, lang) : ''}` : t('Not a protected area')}
                </p>
                <p style={{ marginTop: 'var(--space-1)' }}>
                  {trees.protected
                    ? t('Here a tree felling permit is needed from a trunk of 10 cm.')
                    : t('Here a tree felling permit is needed from a trunk of 20 cm.')}
                </p>
                {trees.closest && (
                  <p className="t-meta" style={{ marginTop: 'var(--space-1)' }}>
                    {t('Closest protected tree row')}: {trees.closest}
                  </p>
                )}
              </div>
            )}
          </Reveal>
        )}

        <Reveal delay={0.12}>
          <Suspense fallback={<div className="minimap" style={{ height: 320 }} />}>
            <MiniMap layers={LAYERS[topic]} center={c.at} zoom={16} pin={{ at: c.at, label: c.label }} height={320} />
          </Suspense>
        </Reveal>

        <Reveal delay={0.16}>
          <div className="row" style={{ gap: 'var(--space-2)' }}>
            {next.map((n, i) => (
              <Link key={n.to} className={`btn ${i === 0 ? 'btn--primary' : 'btn--secondary'} btn--sm`} to={toHref(n.to)}>
                {n.q} <IconChevron />
              </Link>
            ))}
            <Link className="btn btn--ghost btn--sm" to={mapHref}>
              <IconExternal /> {t('What applies here (WebGIS)')}
            </Link>
          </div>
        </Reveal>
      </div>
      <div>
        {!ctx && (
          <Reveal delay={0.2}>
            <aside className="panel" aria-label={t('What is the question about?')}>
              <h2 className="panel__head">{t('What is the question about?')}</h2>
              {pick(lang, ADDRESS_TOPICS.en, ADDRESS_TOPICS.nl).map((r) => (
                <Link key={r.to} to={toHref(r.to)} className="panel__row">
                  <span className="t-body">{r.q}</span>
                  <IconChevron className="chev" />
                </Link>
              ))}
            </aside>
          </Reveal>
        )}
      </div>
    </div>
  );
}

