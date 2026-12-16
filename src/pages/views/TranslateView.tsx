import { Link, useNavigate } from 'react-router-dom';
import { IconChevron, IconCopy, IconGlobe, IconPhone } from '../../components/Icons';
import { Item, Reveal, Stagger } from '../../components/Motion';
import type { Ctx } from '../../data/expoQuestions';
import { GLOSSARY } from '../../data/glossary';
import { useLang } from '../../lib/i18n';
import { toHref } from '../../lib/search';
import { useStore } from '../../lib/store';

/* "My dad only reads Dutch. What is this called in Dutch?" — the words for the topic of the call,
   one sentence to read out or send, and the same answer with the screen in Dutch.
   Without a topic (asked on its own) the agent first picks one. */

export default function TranslateView({ topic }: { topic: Ctx | null }) {
  const { lang, setLang, t } = useLang();
  const { showToast } = useStore();
  const navigate = useNavigate();

  if (!topic) {
    return (
      <div style={{ maxWidth: 704 }}>
        <Reveal delay={0.04}>
          <span className="t-overline t-overline--green row">
            <IconGlobe size={16} /> {t('In Dutch')}
          </span>
          <h1 className="t-headline" style={{ marginTop: 'var(--space-1)' }}>
            {t('Which topic should be in Dutch?')}
          </h1>
          <p className="t-lead" style={{ marginTop: 'var(--space-1)', color: 'var(--ink-600)' }}>
            {t('Pick the topic of the call. You get the Dutch words and a sentence you can read out or send.')}
          </p>
        </Reveal>
        <Stagger className="boxlist" delay={0.1}>
          {(Object.keys(GLOSSARY) as Ctx[]).map((k) => (
            <Item key={k}>
              <Link to={toHref(GLOSSARY[k].ask)} className="card card--interactive boxlist__link" style={{ marginTop: 'var(--space-1)' }}>
                <span style={{ flex: 1 }}>
                  <span className="boxlist__title" style={{ display: 'block' }}>
                    {lang === 'nl' ? GLOSSARY[k].title.nl : GLOSSARY[k].title.en}
                  </span>
                  <span className="boxlist__desc">{GLOSSARY[k].words.slice(0, 3).map((w) => w.nl).join(' · ')}</span>
                </span>
                <IconChevron className="chev" />
              </Link>
            </Item>
          ))}
        </Stagger>
        <p className="t-meta" style={{ marginTop: 'var(--space-3)' }}>
          {t('Tip: the whole screen can also switch to Dutch with the language button at the top.')}
        </p>
      </div>
    );
  }

  const g = GLOSSARY[topic];
  const copy = () => {
    navigator.clipboard?.writeText(g.sentence.nl).catch(() => {});
    showToast({ text: t('Dutch sentence copied') });
  };
  const openInDutch = () => {
    setLang('nl');
    navigate(toHref(g.queryNl));
  };

  return (
    <div className="grid-answer">
      <div className="stack-3">
        <Reveal delay={0.04}>
          <span className="t-overline t-overline--green row">
            <IconGlobe size={16} /> {t('In Dutch')}
          </span>
          <h1 className="t-headline" style={{ marginTop: 'var(--space-1)' }}>
            {lang === 'nl' ? `${g.title.nl}: de woorden in het Nederlands` : `${g.title.en}: the words in Dutch`}
          </h1>
          <p className="t-lead" style={{ marginTop: 'var(--space-1)', color: 'var(--ink-600)' }}>
            {t('For a caller who passes it on to someone who only reads Dutch.')}
          </p>
        </Reveal>

        <Reveal delay={0.08}>
          <div className="card">
            <table className="gloss">
              <thead>
                <tr>
                  <th scope="col">{t('English')}</th>
                  <th scope="col">{t('Dutch')}</th>
                </tr>
              </thead>
              <tbody>
                {g.words.map((w) => (
                  <tr key={w.nl}>
                    <td>{w.en}</td>
                    <td lang="nl">
                      <span className="t-strong">{w.nl}</span>
                      {w.note && <span className="gloss__note">{lang === 'nl' ? w.note.nl : w.note.en}</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Reveal>

        <Reveal delay={0.14}>
          <div className="card card--quiet">
            <div className="script" style={{ marginTop: 0 }}>
              <p className="t-overline t-overline--green row">
                <IconPhone size={16} /> {t('In Dutch, to read out or send')}
              </p>
              <p lang="nl" style={{ marginTop: 'var(--space-1)' }}>
                “{g.sentence.nl}”
              </p>
              {lang === 'en' && <p className="t-meta" style={{ marginTop: 'var(--space-1)' }}>{g.sentence.en}</p>}
            </div>
            <div className="row" style={{ marginTop: 'var(--space-2)', gap: 'var(--space-2)' }}>
              <button type="button" className="btn btn--primary btn--sm" onClick={copy}>
                <IconCopy /> {t('Copy the Dutch sentence')}
              </button>
              {lang === 'en' ? (
                <button type="button" className="btn btn--secondary btn--sm" onClick={openInDutch}>
                  {t('Show the answer in Dutch')} <IconChevron />
                </button>
              ) : (
                <Link className="btn btn--secondary btn--sm" to={toHref(g.queryNl)}>
                  {t('Show the answer in Dutch')} <IconChevron />
                </Link>
              )}
            </div>
          </div>
        </Reveal>
      </div>

      <div>
        <Reveal delay={0.16}>
          <aside className="panel" aria-label={t('Back to the answer')}>
            <h2 className="panel__head">{t('Back to the answer')}</h2>
            <Link to={toHref(g.queryEn)} className="panel__row">
              <span className="t-body">{lang === 'nl' ? 'Het antwoord in het Engels' : 'The answer in English'}</span>
              <IconChevron className="chev" />
            </Link>
            <Link to={toHref(g.queryNl)} className="panel__row" lang="nl">
              <span className="t-body">{lang === 'nl' ? 'Het antwoord in het Nederlands' : 'The answer in Dutch'}</span>
              <IconChevron className="chev" />
            </Link>
          </aside>
        </Reveal>
      </div>
    </div>
  );
}
