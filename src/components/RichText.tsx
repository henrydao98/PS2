import { AnimatePresence, motion } from 'motion/react';
import { Fragment, useEffect, useRef, useState } from 'react';
import { ABBREVIATIONS, TERMS } from '../data/content';
import { useLang } from '../lib/i18n';
import { useStore } from '../lib/store';
import { IconClose } from './Icons';
import { EASE } from './Motion';

/* Answer text with two kinds of markers:
   [[term]]  → a difficult municipal word, click for the plain meaning (research: "Difficult term")
   {{ABBR}}  → an abbreviation, click to look it up in the abbreviations quick search */
export default function RichText({ text }: { text: string }) {
  const parts = text.split(/(\[\[[^\]]+\]\]|\{\{[^}]+\}\})/g);
  return (
    <>
      {parts.map((p, i) => {
        const term = p.match(/^\[\[(.+)\]\]$/);
        if (term && TERMS[term[1]]) return <Term key={i} id={term[1]} />;
        const ab = p.match(/^\{\{(.+)\}\}$/);
        if (ab) return <Abbr key={i} code={ab[1]} />;
        return <Fragment key={i}>{p}</Fragment>;
      })}
    </>
  );
}

function Abbr({ code }: { code: string }) {
  const { openAbbr } = useStore();
  const { t } = useLang();
  const a = ABBREVIATIONS.find((x) => x.code.toLowerCase() === code.toLowerCase());
  return (
    <button type="button" className="abbr-inline" onClick={() => openAbbr(code)} title={a ? `${a.full} — ${t('click to look it up')}` : t('Look up this abbreviation')} style={{ font: 'inherit' }}>
      {code}
    </button>
  );
}

export function Term({ id }: { id: string }) {
  const term = TERMS[id];
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLSpanElement>(null);
  const { showToast, openReport } = useStore();
  const { t } = useLang();

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDoc);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <span ref={ref} style={{ position: 'relative' }}>
      <button type="button" className="term" aria-expanded={open} onClick={() => setOpen((v) => !v)} title={t('Difficult word — click for the meaning')} style={{ font: 'inherit' }}>
        {term.word}
      </button>
      <AnimatePresence>
        {open && (
          <motion.span
            role="dialog"
            aria-label={`${t('Meaning of')} ${term.word}`}
            className="popover"
            style={{ left: 0, top: 'calc(100% + var(--space-1))', display: 'block' }}
            initial={{ opacity: 0, y: -8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={{ duration: 0.24, ease: EASE }}
          >
            <span className="row row--between" style={{ display: 'flex' }}>
              <span className="t-subtitle">{term.word}</span>
              <span className="row">
                <span className="tag tag--outline">{t('municipality word')}</span>
                <button type="button" className="icon-btn" aria-label={t('Close')} onClick={() => setOpen(false)} style={{ width: 32, height: 32 }}>
                  <IconClose />
                </button>
              </span>
            </span>
            <span className="t-lead" style={{ display: 'block', marginTop: 'var(--space-1)', color: 'var(--color-text)' }}>
              {term.plain}
            </span>
            {term.also.length > 0 && (
              <>
                <span className="t-overline" style={{ display: 'block', marginTop: 'var(--space-2)' }}>
                  {t('Also called')}
                </span>
                <span className="chips" style={{ marginTop: 'var(--space-1)' }}>
                  {term.also.map((a) => (
                    <span key={a} className="chip chip--white" style={{ pointerEvents: 'none' }}>
                      {a}
                    </span>
                  ))}
                </span>
              </>
            )}
            {term.others.length > 0 && (
              <>
                <span className="t-overline" style={{ display: 'block', marginTop: 'var(--space-2)' }}>
                  {t('In other municipalities')}
                </span>
                <span className="t-meta" style={{ display: 'block', color: 'var(--color-text)' }}>
                  {term.others.join(' · ')}
                </span>
              </>
            )}
            <span className="row" style={{ marginTop: 'var(--space-2)', gap: 'var(--space-1)' }}>
              <button
                type="button"
                className="btn btn--primary btn--sm"
                onClick={() => {
                  setOpen(false);
                  showToast({ text: t('Thanks. We keep explanations that help.') });
                }}
              >
                {t('This helped')}
              </button>
              <button
                type="button"
                className="btn btn--secondary btn--sm"
                onClick={() => {
                  setOpen(false);
                  openReport({ title: `${t('Better wording for')} “${term.word}”` });
                }}
              >
                {t('Suggest a better wording')}
              </button>
            </span>
          </motion.span>
        )}
      </AnimatePresence>
    </span>
  );
}
