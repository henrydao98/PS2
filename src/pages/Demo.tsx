import { Link, useNavigate } from 'react-router-dom';
import { IconArrowRight, IconCheck, IconPin } from '../components/Icons';
import { Item, Reveal, Stagger } from '../components/Motion';
import { Breadcrumb } from '../components/ui';
import { COVERAGE, SCENARIOS, type Scenario } from '../data/scenarios';
import { useLang } from '../lib/i18n';
import { useStore } from '../lib/store';

/** Map results for "areas where a rule applies": one search per kind of area. */
const AREA_EXAMPLES: [string, string][] = [
  ['Waste collection areas', 'scheveningen waste collection'],
  ['Pickup day at an address', 'which day is bulky waste picked up?'],
  ['Parking zones', 'which parking zone am I in?'],
  ['Parking norms', 'parking norm for a new building'],
  ['Fireworks-free zone', 'can I set off fireworks here?'],
  ['Camera surveillance', 'where are the cameras?'],
  ['Neighbourhoods', 'which neighbourhood is this address in?'],
];
const PLACE_EXAMPLES: [string, string][] = [
  ['Town hall and district offices', 'where is the district office?'],
  ['Work squares', 'werkplein'],
  ['Libraries', 'library'],
  ['Swimming pools', 'swimming pool'],
  ['Parking garages', 'parking garage'],
  ['Public toilets', 'public toilet'],
  ['Hospitals and GGD', 'hospital'],
  ['Waste drop-off points', 'where is the nearest waste drop-off point?'],
];
const ZONE_EXAMPLES: [string, string][] = [
  ['Districts and neighbourhoods', 'which neighbourhood is this address in?'],
  ['Soil and groundwater', 'groundwater'],
  ['Heritage and archaeology', 'monument'],
];
const PERMIT_EXAMPLES: [string, string][] = [['Night, business and horeca permits', 'can this cafe stay open late?']];

/* Presenter's page: the three final scenarios, a "Start" per scenario (resets the demo state
   and opens a guide that follows along), the coverage check and the map note. */
export default function Demo() {
  const { setScenario, resetDemo, scenario } = useStore();
  const { setLang, t } = useLang();
  const navigate = useNavigate();

  const start = (s: Scenario) => {
    resetDemo();
    setLang(s.lang ?? 'en');
    setScenario({ id: s.id, step: 0 });
    navigate(s.steps[0].to ?? '/');
  };

  return (
    <>
      <Breadcrumb items={[{ label: t('Home'), to: '/' }, { label: t('Demo scenarios') }]} />
      <div className="page">
        <div className="container">
          <Reveal>
            <p className="t-overline t-overline--green" style={{ marginTop: 'var(--space-3)' }}>
              PS2 · Sprint 3 · {t('final demo')}
            </p>
            <h1 className="t-display" style={{ marginTop: 'var(--space-1)' }}>
              {t('Three calls, start to finish')}
            </h1>
            <p className="t-lead" style={{ marginTop: 'var(--space-1)', color: 'var(--ink-600)', maxWidth: 720 }}>
              {t('Each scenario is a real kind of call. Press Start: the demo state is reset and a small guide follows you through the steps. It moves on by itself when the screen gets there.')}
            </p>
          </Reveal>

          <Stagger className="demo-grid" delay={0.08}>
            {SCENARIOS.map((s) => {
              const running = scenario?.id === s.id;
              return (
                <Item key={s.id} as="article" className={`demo-card${running ? ' is-running' : ''}`}>
                  <div className="demo-card__head">
                    <span className="demo-card__n">{s.n}</span>
                    <div>
                      <h2 className="t-title">{t(s.title)}</h2>
                      <p className="t-meta">{t(s.caller)}</p>
                    </div>
                  </div>
                  <blockquote className="demo-card__quote">{s.quote}</blockquote>
                  <div className="demo-card__info">
                    <p className="t-overline">{t('If they ask the caller')}</p>
                    <dl>
                      {s.details.map((d) => (
                        <div key={d.ask}>
                          <dt>{t(d.ask)}</dt>
                          <dd>{d.answer}</dd>
                        </div>
                      ))}
                    </dl>
                    <p className="t-meta">
                      <strong>{t('Stuck?')}</strong> {s.hint}
                    </p>
                    {s.end && (
                      <p className="t-meta">
                        <strong>{t('Ends with')}</strong> {s.end}
                      </p>
                    )}
                  </div>
                  <ol className="demo-steps">
                    {s.steps.map((st, i) => (
                      <li key={i}>
                        <span className="demo-steps__i">{i + 1}</span>
                        <span>
                          {st.to ? (
                            <Link to={st.to} onClick={() => setScenario({ id: s.id, step: i })}>
                              {st.title}
                            </Link>
                          ) : (
                            st.title
                          )}
                          <span className="demo-steps__f">{st.feature}</span>
                        </span>
                      </li>
                    ))}
                  </ol>
                  <div className="demo-card__foot">
                    <button type="button" className="btn btn--primary" onClick={() => start(s)}>
                      {running ? t('Restart') : t('Start scenario')} {s.n} <IconArrowRight />
                    </button>
                    {s.lang === 'nl' && <span className="t-meta">{t('Starts with the screen in Dutch')}</span>}
                    {s.id === 'dad' && <span className="t-meta">{t('Starts in English, ends with the screen in Dutch')}</span>}
                  </div>
                </Item>
              );
            })}
          </Stagger>

          <div className="demo-two">
            <Reveal delay={0.1}>
              <section className="card">
                <h2 className="t-title">{t('Coverage check')}</h2>
                <p className="t-meta" style={{ marginTop: 'var(--space-0-5)' }}>
                  {t('Every feature is shown in at least one scenario.')}
                </p>
                <table className="cov">
                  <thead>
                    <tr>
                      <th scope="col">{t('Feature')}</th>
                      {SCENARIOS.map((s) => (
                        <th key={s.id} scope="col">
                          {s.n}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {COVERAGE.map(([f, ns]) => (
                      <tr key={f}>
                        <th scope="row">{f}</th>
                        {SCENARIOS.map((s) => (
                          <td key={s.id}>{ns.includes(s.n) ? <IconCheck size={16} /> : null}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </section>
            </Reveal>

            <Reveal delay={0.16}>
              <section className="card demo-map">
                <p className="t-overline t-overline--green row">
                  <IconPin size={16} /> WebGIS
                </p>
                <h2 className="t-title" style={{ marginTop: 'var(--space-1)' }}>
                  {t('When to use a map, and how')}
                </h2>
                <p style={{ marginTop: 'var(--space-1)' }}>{t('A map is used when the question is about a place or an area — not about a person’s situation or a procedure.')}</p>
                <dl className="demo-map__dl">
                  <div>
                    <dt>{t('Areas where a rule applies')}</dt>
                    <dd className="demo-map__links">
                      {AREA_EXAMPLES.map(([label, q]) => (
                        <Link key={q} to={`/search?q=${encodeURIComponent(q)}`}>
                          {t(label)}
                        </Link>
                      ))}
                    </dd>
                  </div>
                  <div>
                    <dt>{t('Places')}</dt>
                    <dd className="demo-map__links">
                      {PLACE_EXAMPLES.map(([label, q]) => (
                        <Link key={q} to={`/search?q=${encodeURIComponent(q)}`}>
                          {t(label)}
                        </Link>
                      ))}
                    </dd>
                  </div>
                  <div>
                    <dt>{t('Zones and background layers')}</dt>
                    <dd className="demo-map__links">
                      {ZONE_EXAMPLES.map(([label, q]) => (
                        <Link key={q} to={`/search?q=${encodeURIComponent(q)}`}>
                          {t(label)}
                        </Link>
                      ))}
                    </dd>
                  </div>
                  <div>
                    <dt>{t('Permits with a location')}</dt>
                    <dd className="demo-map__links">
                      {PERMIT_EXAMPLES.map(([label, q]) => (
                        <Link key={q} to={`/search?q=${encodeURIComponent(q)}`}>
                          {t(label)}
                        </Link>
                      ))}
                    </dd>
                  </div>
                </dl>
                <p className="t-meta">{t('Areas and places are flat data → 2D. Soil and groundwater have depth → 3D.')}</p>
                <div className="row" style={{ gap: 'var(--space-1)', marginTop: 'var(--space-2)', flexWrap: 'wrap' }}>
                  <Link className="btn btn--primary btn--sm" to="/map">
                    {t('Open the WebGIS')}
                  </Link>
                  <Link className="btn btn--secondary btn--sm" to="/map?soil=1&at=4.27399,52.09337&z=17.5&mode=3d">
                    {t('Look underground (3D)')}
                  </Link>
                  <Link className="btn btn--secondary btn--sm" to="/map?layers=waste-areas,dropoff&at=4.29,52.07&z=11.6">
                    {t('Waste areas')}
                  </Link>
                  <Link className="btn btn--secondary btn--sm" to="/map?layers=horeca,night,business&at=4.31,52.078&z=13.5&mode=3d">
                    {t('Permits in 3D')}
                  </Link>
                </div>
              </section>
            </Reveal>
          </div>
        </div>
      </div>
    </>
  );
}
