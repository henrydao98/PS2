import { Link } from 'react-router-dom';
import { IconBook, IconChevron, IconCopy, IconPhone } from '../../components/Icons';
import { Item, Reveal, Stagger } from '../../components/Motion';
import { RelatedPanel } from '../../components/ui';
import { ABBREVIATIONS, type Abbr, type Related } from '../../data/content';
import { ABBR_CARE_RELATED, ABBR_NEXT, ABBR_PLAIN_NL, CARE_CODES } from '../../data/glossary';
import { pick, useLang } from '../../lib/i18n';
import { toHref } from '../../lib/search';
import { useStore } from '../../lib/store';

/* "Who is the CAK? And what does Wmo mean?" — the abbreviations the caller asked about, answered
   on the search page itself, with the words to say. The full list lives on /abbreviations. */

function sayIt(a: Abbr, lang: 'en' | 'nl') {
  const plain = lang === 'nl' ? ABBR_PLAIN_NL[a.code] : a.plain;
  if (lang === 'nl') return `“${a.code} staat voor ${a.full}.${plain ? ` ${plain}` : ''}”`;
  return `“${a.code} stands for ${a.full}${a.en ? `, the ${a.en}` : ''}.${plain ? ` ${plain}` : ''}”`;
}

export default function AbbrView({ codes, query }: { codes: string[]; query: string }) {
  const { lang, t } = useLang();
  const { showToast } = useStore();
  const found = codes.map((c) => ABBREVIATIONS.find((a) => a.code === c)).filter((a): a is Abbr => !!a);
  const care = found.some((a) => CARE_CODES.includes(a.code));

  const related: Related[] = care ? pick(lang, ABBR_CARE_RELATED.en, ABBR_CARE_RELATED.nl) : [{ q: t('All abbreviations, by department'), to: '/abbreviations' }];

  const copy = (a: Abbr) => {
    navigator.clipboard?.writeText(`${a.code}: ${a.full}${a.en ? ` (${a.en})` : ''}`).catch(() => {});
    showToast({ text: `${t('Copied')}: ${a.code}` });
  };

  return (
    <div className="grid-answer">
      <div className="stack-3">
        <Reveal delay={0.04}>
          <span className="t-overline t-overline--green">{t('Abbreviations')}</span>
          <h1 className="t-headline" style={{ marginTop: 'var(--space-1)' }}>
            {found.length > 1 ? `${t('What')} ${found.map((a) => a.code).join(` ${t('and')} `)} ${t('mean')}` : `${t('What')} ${found[0]?.code ?? ''} ${t('means')}`}
          </h1>
        </Reveal>

        <Stagger className="stack-2" delay={0.08} tour="abbr-answer">
          {found.map((a) => {
            const plain = lang === 'nl' ? ABBR_PLAIN_NL[a.code] ?? a.plain : a.plain;
            const next = ABBR_NEXT[a.code] && pick(lang, ABBR_NEXT[a.code].en, ABBR_NEXT[a.code].nl);
            return (
              <Item key={a.code}>
                <article className="card stack-2" aria-labelledby={`abbr-${a.code}`}>
                  <div className="row" style={{ gap: 'var(--space-2)', alignItems: 'baseline', flexWrap: 'wrap' }}>
                    <h2 id={`abbr-${a.code}`} className="t-title" style={{ margin: 0 }}>
                      {a.code}
                    </h2>
                    <span className="t-strong">{a.full}</span>
                    <span className="tag tag--muted">{a.dept}</span>
                    {a.confirmed === false && <span className="tag tag--warn">{t('Not confirmed')}</span>}
                  </div>
                  {a.en && (
                    <p className="t-meta">
                      {t('In English')}: {a.en}
                    </p>
                  )}
                  {plain && <p className="t-lead">{plain}</p>}
                  {a.example && (
                    <p className="t-meta">
                      {t('As written in a file')}: <i>{a.example}</i>
                    </p>
                  )}
                  <div className="script">
                    <p className="t-overline t-overline--green row">
                      <IconPhone size={16} /> {t('What to say to the caller')}
                    </p>
                    <p style={{ marginTop: 'var(--space-1)' }}>{sayIt(a, lang)}</p>
                  </div>
                  <div className="row" style={{ gap: 'var(--space-2)', flexWrap: 'wrap' }}>
                    {next && (
                      <Link className="btn btn--secondary btn--sm" to={toHref(next.to)}>
                        {next.q} <IconChevron />
                      </Link>
                    )}
                    <button type="button" className="btn btn--ghost btn--sm" onClick={() => copy(a)}>
                      <IconCopy /> {t('Copy meaning')}
                    </button>
                    <Link className="link" to={`/abbreviations?q=${encodeURIComponent(a.code)}`} style={{ fontSize: 'var(--text-sm)' }}>
                      <IconBook size={16} /> {t('Open in the abbreviation list')}
                    </Link>
                  </div>
                </article>
              </Item>
            );
          })}
        </Stagger>
      </div>
      <div>
        <RelatedPanel title={t('People usually ask this next')} items={related} footerQuery={query} />
      </div>
    </div>
  );
}
