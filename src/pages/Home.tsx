import { Link } from 'react-router-dom';
import { IconChevron } from '../components/Icons';
import { Item, Reveal, Stagger } from '../components/Motion';
import { SearchBar } from '../components/SearchBar';
import { Breadcrumb } from '../components/ui';
import { MOST_ASKED, SUGGESTIONS } from '../data/content';
import { pick, useLang } from '../lib/i18n';
import { toHref } from '../lib/search';

export default function Home() {
  const { lang, t } = useLang();
  return (
    <>
      <Breadcrumb items={[{ label: t('Home'), to: '/' }, { label: t('Search') }]} />
      <div className="page">
        <div className="container container--narrow">
          <Reveal>
            <h1 className="t-display" style={{ marginTop: 'var(--space-4)' }}>
              {t('What are you looking for?')}
            </h1>
          </Reveal>
          <Reveal delay={0.08}>
            <div style={{ marginTop: 'var(--space-4)' }}>
              <SearchBar autoFocus />
            </div>
          </Reveal>
          <Stagger className="chips home-chips" delay={0.16} step={0.032}>
            {SUGGESTIONS.map((s) => (
              <Item key={s.en}>
                <Link className="chip" to={toHref(s.to ?? pick(lang, s.en, s.nl))}>
                  {pick(lang, s.en, s.nl)}
                </Link>
              </Item>
            ))}
          </Stagger>
          <hr style={{ border: 0, borderTop: 'var(--border-1)', margin: 'var(--space-3) 0 var(--space-4)' }} />
          <Reveal delay={0.24}>
            <h2 className="t-subtitle" style={{ marginBottom: 'var(--space-2)' }}>{t('Most asked today')}</h2>
          </Reveal>
          <Stagger as="ul" className="qlist" delay={0.28} tour="most-asked">
            {MOST_ASKED.map((m) => (
              <Item as="li" key={m.q} className="qlist__item">
                <Link to={toHref(m.to)} className="qlist__link">
                  <span className="qlist__text">
                    <span className="qlist__q">{pick(lang, m.q, m.nl)}</span>
                    {m.trend && (
                      <span className="trend">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <path d="M3 17l6-6 4 4 8-8M15 7h6v6" />
                        </svg>
                        {pick(lang, m.trend, m.trendNl)}
                      </span>
                    )}
                  </span>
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
