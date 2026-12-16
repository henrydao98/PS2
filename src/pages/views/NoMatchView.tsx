import { Link } from 'react-router-dom';
import { IconChevron, IconPhone } from '../../components/Icons';
import { Item, Reveal, Stagger } from '../../components/Motion';
import { toHref, type Resolution } from '../../lib/search';
import { useStore } from '../../lib/store';

type R = Extract<Resolution, { kind: 'nomatch' }>;

export default function NoMatchView({ res, query }: { res: R; query: string }) {
  const { openReport } = useStore();
  const nothing = res.mode === 'nothing-written';

  return (
    <div style={{ maxWidth: 704 }}>
      <Reveal delay={0.04}>
        <div className="callout callout--warning callout--strip" style={{ marginTop: 'var(--space-2)' }}>
          <span className="callout__label">NO RESULTS</span>
          <span>Nothing matches “{res.term}”</span>
        </div>
      </Reveal>

      {res.suggestions.length > 0 && (
        <section style={{ marginTop: 'var(--space-4)' }}>
          <Reveal delay={0.08}>
            <h2 className="t-subtitle">Did you mean</h2>
          </Reveal>
          <Stagger className="boxlist" delay={0.12} tour="didyoumean">
            {res.suggestions.map((s) => (
              <Item key={s.word}>
                <Link to={toHref(s.to)} className="card card--interactive boxlist__link" style={{ marginTop: 'var(--space-1)' }}>
                  <span style={{ flex: 1 }}>
                    <span className="boxlist__title" style={{ display: 'block' }}>
                      {s.word}
                    </span>
                    <span className="boxlist__desc">{s.desc}</span>
                  </span>
                  <IconChevron className="chev" />
                </Link>
              </Item>
            ))}
          </Stagger>
        </section>
      )}

      <section style={{ marginTop: 'var(--space-4)' }}>
        <Reveal delay={0.16}>
          <h2 className="t-subtitle">{nothing ? 'The closest thing people have asked' : 'People have asked these'}</h2>
        </Reveal>
        <Stagger className="boxlist" delay={0.2} tour="asked">
          {res.asked.map((a) => (
            <Item key={a.q}>
              <Link to={toHref(a.to)} className="card card--interactive qlist__link" style={{ marginTop: 'var(--space-1)' }}>
                <span className="qlist__text">
                  <span className="qlist__q" style={{ display: 'block' }}>
                    {a.q}
                  </span>
                  <span className="t-meta">{a.meta}</span>
                </span>
                <IconChevron className="chev" />
              </Link>
            </Item>
          ))}
        </Stagger>
      </section>

      {/* Research (task 5): "kinda hard to read" → one clear box that tells the agent what to do and say */}
      <Reveal delay={0.28} inView>
        <div className="card card--quiet" style={{ marginTop: 'var(--space-4)' }} data-tour="dont-guess">
          <h2 className="t-subtitle">{nothing ? 'Nothing is written down about this yet' : 'Still not it? Don’t guess.'}</h2>
          <div className="script">
            <p className="t-overline t-overline--green row">
              <IconPhone size={16} /> Tell the caller
            </p>
            <p style={{ marginTop: 'var(--space-1)' }}>“I don’t have a confirmed answer for this yet. I’m passing your question on, and we will get back to you.”</p>
          </div>
          {res.team && (
            <p className="t-body" style={{ marginTop: 'var(--space-2)' }}>
              {res.team}
            </p>
          )}
          <div className="row" style={{ marginTop: 'var(--space-2)', gap: 'var(--space-2)' }}>
            <button type="button" className="btn btn--primary" onClick={() => openReport({ title: nothing ? `Nothing written down: ${query}` : `No answer found for: ${query}`, query })}>
              {nothing ? 'Report this gap' : 'Report this'}
            </button>
            <span className="t-meta">Reports go to the team that owns the subject. Follow it in My reports.</span>
          </div>
        </div>
      </Reveal>
    </div>
  );
}
