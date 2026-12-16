import { AnimatePresence, motion } from 'motion/react';
import { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { scenarioById } from '../data/scenarios';
import { useLang } from '../lib/i18n';
import { useStore } from '../lib/store';
import { IconCheck, IconChevronDown, IconClose } from './Icons';
import { EASE } from './Motion';

/* A small presenter's guide while a demo scenario runs. It follows the screen:
   when the page matches a later step, it moves on. */
export default function ScenarioGuide() {
  const { scenario, setScenario } = useStore();
  const { lang } = useLang();
  const loc = useLocation();
  const s = scenario ? scenarioById(scenario.id) : undefined;

  useEffect(() => {
    if (!s || !scenario) return;
    const params = new URLSearchParams(loc.search);
    for (let i = s.steps.length - 1; i > scenario.step; i--) {
      if (s.steps[i].match?.(loc.pathname, params, lang)) {
        setScenario({ ...scenario, step: i });
        return;
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loc.pathname, loc.search, lang, s?.id]);

  if (!s || !scenario || loc.pathname === '/demo') return null;
  const min = scenario.min ?? loc.pathname === '/map';
  const step = s.steps[scenario.step];
  const go = (i: number) => setScenario({ ...scenario, step: Math.max(0, Math.min(s.steps.length - 1, i)) });

  return (
    <AnimatePresence>
      <motion.aside
        key={s.id}
        className={`guide${min ? ' guide--min' : ''}${loc.pathname === '/map' ? ' guide--map' : ''}`}
        aria-label={`Demo scenario ${s.n}`}
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 16 }}
        transition={{ duration: 0.32, ease: EASE }}
      >
        <header className="guide__head">
          <button type="button" className="guide__title" onClick={() => setScenario({ ...scenario, min: !min })} aria-expanded={!min}>
            <span className="guide__n">{s.n}</span>
            <span>
              <strong>{s.title}</strong>
              <small>
                Step {scenario.step + 1} of {s.steps.length}
                {min ? ` · ${step.feature}` : ''}
              </small>
            </span>
            <IconChevronDown size={16} style={{ transform: min ? 'rotate(180deg)' : undefined, transition: 'transform var(--dur-base)' }} />
          </button>
          <button type="button" className="guide__x" aria-label="End the scenario" onClick={() => setScenario(null)}>
            <IconClose size={16} />
          </button>
        </header>
        {!min && (
          <div className="guide__body">
            {scenario.step === 0 && <p className="guide__quote">{s.quote}</p>}
            <details className="guide__info">
              <summary>If they ask the caller</summary>
              <dl>
                {s.details.map((d) => (
                  <div key={d.ask}>
                    <dt>{d.ask}</dt>
                    <dd>{d.answer}</dd>
                  </div>
                ))}
              </dl>
              <p>
                <strong>Stuck?</strong> {s.hint}
              </p>
              {s.end && (
                <p>
                  <strong>Ends with</strong> {s.end}
                </p>
              )}
            </details>
            <ol className="guide__steps">
              {s.steps.map((st, i) => (
                <li key={i} className={i === scenario.step ? 'is-now' : i < scenario.step ? 'is-done' : ''}>
                  <button type="button" className="guide__dot" onClick={() => go(i)} aria-label={`Step ${i + 1}`}>
                    {i < scenario.step ? <IconCheck size={12} /> : i + 1}
                  </button>
                  <span>
                    {i === scenario.step && st.to ? <Link to={st.to}>{st.title}</Link> : st.title}
                    {i === scenario.step && st.detail && <em>{st.detail}</em>}
                    {i === scenario.step && <small>{st.feature}</small>}
                  </span>
                </li>
              ))}
            </ol>
            <div className="guide__foot">
              <button type="button" className="btn btn--ghost btn--sm" onClick={() => go(scenario.step - 1)} disabled={scenario.step === 0}>
                Back
              </button>
              {scenario.step < s.steps.length - 1 ? (
                <button type="button" className="btn btn--primary btn--sm" onClick={() => go(scenario.step + 1)}>
                  Next step
                </button>
              ) : (
                <Link to="/demo" className="btn btn--primary btn--sm" onClick={() => setScenario(null)}>
                  Done · back to scenarios
                </Link>
              )}
            </div>
          </div>
        )}
      </motion.aside>
    </AnimatePresence>
  );
}
