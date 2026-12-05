import { Link } from 'react-router-dom';
import { IconChevron } from '../components/Icons';
import { Item, Reveal, Stagger } from '../components/Motion';
import { Breadcrumb } from '../components/ui';
import { TOPIC_INFO } from '../data/content';

const TOPIC_QUERY: Record<string, string> = {
  Building: 'can I put a dormer on the back of my roof?',
  Parking: 'parking permit',
  Business: 'terrace permit',
  Events: 'events permit',
  Housing: 'rent out a room',
  Mobility: 'charging points',
  Objections: 'how long does an objection take?',
  Trees: 'chop down a tree in my garden',
  Care: 'Wmo',
  Waste: 'waste',
};

export function Topics() {
  return (
    <>
      <Breadcrumb items={[{ label: 'Home', to: '/' }, { label: 'Topics' }]} />
      <div className="page">
        <div className="container container--narrow">
          <Reveal>
            <h1 className="t-display" style={{ marginTop: 'var(--space-3)' }}>Topics</h1>
            <p className="t-lead" style={{ marginTop: 'var(--space-1)', color: 'var(--ink-600)' }}>
              Start from a subject when the caller is not sure what to ask.
            </p>
          </Reveal>
          <Stagger className="ds-topic-grid" delay={0.08}>
            {Object.entries(TOPIC_INFO).filter(([, info]) => !info.parent).map(([t, info]) => (
              <Item key={t}>
                <Link className="card card--interactive" to={`/search?q=${encodeURIComponent(TOPIC_QUERY[t] ?? t)}`} style={{ height: '100%' }}>
                  <div className="row row--between">
                    <h2 className="t-subtitle">{t}</h2>
                    <IconChevron className="chev" />
                  </div>
                  <p className="t-meta" style={{ marginTop: 'var(--space-1)' }}>{info.desc}</p>
                </Link>
              </Item>
            ))}
          </Stagger>
        </div>
      </div>
    </>
  );
}

export function About() {
  const principles = [
    ['One input', 'A question or a single word — the agent types what the caller says, or speaks it.'],
    ['An answer, with where it comes from', 'Every answer shows its source, its owner and when it was last checked, so agents can trust it.'],
    ['Plain language on demand', 'One switch between the official wording and a simpler version for the caller.'],
    ['Honest when unsure', 'When sources disagree or nothing is written down, the tool says so and gives the words to tell the caller.'],
    ['Close the loop', 'Gaps and conflicts are reported in one click and followed in My reports.'],
  ];
  return (
    <>
      <Breadcrumb items={[{ label: 'Home', to: '/' }, { label: 'The municipality' }]} />
      <div className="page">
        <div className="container container--narrow">
          <Reveal>
            <p className="t-overline t-overline--green" style={{ marginTop: 'var(--space-3)' }}>About this tool</p>
            <h1 className="t-display" style={{ marginTop: 'var(--space-1)', maxWidth: 800 }}>
              Déjà vu helps customer service find the right answer — and say where it comes from.
            </h1>
            <p className="t-lead" style={{ marginTop: 'var(--space-3)', maxWidth: 800, color: 'var(--ink-600)' }}>
              Built for agents of the KCC (Klant Contact Centrum) during a live call. This is a research prototype; it is not an official website of the municipality, and the content is for testing only.
            </p>
          </Reveal>
          <Stagger as="ol" className="stack-2" delay={0.1}>
            {principles.map(([t, d], i) => (
              <Item as="li" key={t}>
                <div className="card" style={{ display: 'flex', gap: 'var(--space-3)', marginTop: i === 0 ? 'var(--space-5)' : 0 }}>
                  <span className="t-title" style={{ color: 'var(--color-primary)', minWidth: 'var(--space-4)' }}>0{i + 1}</span>
                  <div>
                    <h2 className="t-subtitle">{t}</h2>
                    <p style={{ marginTop: 'var(--space-0-5)' }}>{d}</p>
                  </div>
                </div>
              </Item>
            ))}
          </Stagger>
        </div>
      </div>
    </>
  );
}
