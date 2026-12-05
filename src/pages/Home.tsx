import { Link } from 'react-router-dom';
import { IconChevron } from '../components/Icons';
import { Item, Reveal, Stagger } from '../components/Motion';
import { SearchBar } from '../components/SearchBar';
import { Breadcrumb } from '../components/ui';
import { MOST_ASKED, SUGGESTIONS } from '../data/content';
import { toHref } from '../lib/search';

export default function Home() {
  return (
    <>
      <Breadcrumb items={[{ label: 'Home', to: '/' }, { label: 'Search' }]} />
      <div className="page">
        <div className="container container--narrow">
          <Reveal>
            <h1 className="t-display" style={{ marginTop: 'var(--space-4)' }}>
              What are you looking for?
            </h1>
          </Reveal>
          <Reveal delay={0.08}>
            <div style={{ marginTop: 'var(--space-4)' }}>
              <SearchBar autoFocus showHint />
            </div>
          </Reveal>
          <Stagger className="chips home-chips" delay={0.16} step={0.032}>
            {SUGGESTIONS.map((s) => (
              <Item key={s}>
                <Link className="chip" to={toHref(s)}>
                  {s}
                </Link>
              </Item>
            ))}
          </Stagger>
          <hr style={{ border: 0, borderTop: 'var(--border-1)', margin: 'var(--space-3) 0 var(--space-4)' }} />
          <Reveal delay={0.24}>
            <h2 className="t-subtitle" style={{ marginBottom: 'var(--space-2)' }}>Most asked today</h2>
          </Reveal>
          <Stagger as="ul" className="qlist" delay={0.28}>
            {MOST_ASKED.map((m) => (
              <Item as="li" key={m.q} className="qlist__item">
                <Link to={toHref(m.to)} className="qlist__link">
                  <span className="qlist__text qlist__q">{m.q}</span>
                  <IconChevron className="chev" />
                </Link>
              </Item>
            ))}
          </Stagger>
        </div>
      </div>
    </>
  );
}
