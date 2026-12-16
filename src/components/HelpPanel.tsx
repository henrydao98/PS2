import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { HELP_STARTERS, helpById, type HelpAction, type HelpTopic } from '../data/help';
import type { L } from '../data/tours';
import { askHelp, type Reply } from '../lib/helpBot';
import { useLang } from '../lib/i18n';
import { useOnboarding } from '../lib/onboarding';
import { useStore } from '../lib/store';
import { IconArrowRight, IconClose, IconHelp, IconSearch, IconSend, IconSparkle } from './Icons';
import { EASE } from './Motion';

/* Help: a small assistant for "how does this work again?", plus the tour.
   It answers from a fixed set of help topics (src/data/help.ts) — it works offline and never
   makes anything up. A question it does not know can be searched in the knowledge base instead. */

type Msg = { id: number; from: 'me'; text: string } | { id: number; from: 'bot'; reply: Reply; asked?: string };

const KEY = 'dejavu.help.v1';
const MAX = 40;

function loadMsgs(): Msg[] {
  try {
    const v = JSON.parse(sessionStorage.getItem(KEY) || '[]') as { id: number; from: 'me' | 'bot'; text?: string; topic?: string; also?: string; kind?: Reply['kind']; lang?: 'en' | 'nl'; sugg?: string[]; asked?: string }[];
    return v
      .map((m): Msg | null => {
        if (m.from === 'me') return { id: m.id, from: 'me', text: m.text ?? '' };
        const lang = m.lang ?? 'en';
        if (m.kind === 'topic') {
          const topic = m.topic ? helpById(m.topic) : undefined;
          return topic ? { id: m.id, from: 'bot', reply: { kind: 'topic', topic, also: m.also ? helpById(m.also) : undefined, lang } } : null;
        }
        if (m.kind === 'unknown') return { id: m.id, from: 'bot', asked: m.asked, reply: { kind: 'unknown', suggestions: (m.sugg ?? []).map(helpById).filter((x): x is HelpTopic => !!x), lang } };
        if (m.kind === 'hello' || m.kind === 'thanks' || m.kind === 'about') return { id: m.id, from: 'bot', reply: { kind: m.kind, lang } };
        return null;
      })
      .filter((m): m is Msg => !!m);
  } catch {
    return [];
  }
}

function saveMsgs(msgs: Msg[]) {
  try {
    const out = msgs.slice(-MAX).map((m) =>
      m.from === 'me'
        ? { id: m.id, from: 'me', text: m.text }
        : {
            id: m.id,
            from: 'bot',
            kind: m.reply.kind,
            lang: m.reply.lang,
            asked: m.asked,
            topic: m.reply.kind === 'topic' ? m.reply.topic.id : undefined,
            also: m.reply.kind === 'topic' ? m.reply.also?.id : undefined,
            sugg: m.reply.kind === 'unknown' ? m.reply.suggestions.map((x) => x.id) : undefined,
          },
    );
    sessionStorage.setItem(KEY, JSON.stringify(out));
  } catch {
    /* private mode */
  }
}

export default function HelpPanel() {
  const { helpOpen, setHelpOpen, scenario } = useStore();
  const { startGuide, pointAt } = useOnboarding();
  const { lang, t } = useLang();
  const navigate = useNavigate();
  const loc = useLocation();
  const reduce = useReducedMotion();
  const [msgs, setMsgs] = useState<Msg[]>(loadMsgs);
  const [text, setText] = useState('');
  const [typing, setTyping] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const log = useRef<HTMLDivElement>(null);
  const back = useRef<HTMLElement | null>(null);
  const nextId = useRef(Date.now());
  const tr = (x: L) => (lang === 'nl' ? x.nl : x.en);

  useEffect(() => saveMsgs(msgs), [msgs]);

  // Open: focus the question box. Close: back to where the user was.
  useEffect(() => {
    if (helpOpen) {
      back.current = document.activeElement as HTMLElement | null;
      const h = window.setTimeout(() => input.current?.focus(), 120);
      return () => window.clearTimeout(h);
    }
    back.current?.focus?.({ preventScroll: true });
    back.current = null;
  }, [helpOpen]);

  // Close on a page change made outside the panel, and on Escape.
  useEffect(() => setHelpOpen(false), [loc.pathname]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!helpOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setHelpOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [helpOpen, setHelpOpen]);

  // Keep the newest message in view.
  useEffect(() => {
    const el = log.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: reduce ? 'auto' : 'smooth' });
  }, [msgs, typing, helpOpen, reduce]);

  const push = (m: Msg) => setMsgs((x) => [...x, m].slice(-MAX));

  const ask = (q: string) => {
    const clean = q.trim();
    if (!clean || typing) return;
    push({ id: ++nextId.current, from: 'me', text: clean });
    setText('');
    const reply = askHelp(clean, lang);
    setTyping(true);
    window.setTimeout(
      () => {
        setTyping(false);
        push({ id: ++nextId.current, from: 'bot', reply, asked: clean });
      },
      reduce ? 0 : 420,
    );
  };

  const takeTour = () => {
    setHelpOpen(false);
    window.setTimeout(startGuide, 280);
  };

  const open = (topic: HelpTopic) => {
    push({ id: ++nextId.current, from: 'me', text: tr(topic.title) });
    push({ id: ++nextId.current, from: 'bot', reply: { kind: 'topic', topic, lang } });
  };

  const run = (a: HelpAction, topic: HelpTopic) => {
    if (a.to === '#tour') {
      takeTour();
      return;
    }
    setHelpOpen(false);
    const here = loc.pathname + loc.search;
    if (a.to !== here) navigate(a.to);
    if (a.point) pointAt(a.point, topic.title, topic.answer);
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    ask(text);
  };

  const trap = (e: ReactKeyboardEvent<HTMLElement>) => {
    if (e.key !== 'Tab') return;
    const items = [...e.currentTarget.querySelectorAll<HTMLElement>('button:not([disabled]), input, a[href]')];
    if (!items.length) return;
    if (e.shiftKey && document.activeElement === items[0]) {
      e.preventDefault();
      items[items.length - 1].focus();
    } else if (!e.shiftKey && document.activeElement === items[items.length - 1]) {
      e.preventDefault();
      items[0].focus();
    }
  };

  const clear = () => {
    setMsgs([]);
    input.current?.focus();
  };

  const starters = HELP_STARTERS.map(helpById).filter((x): x is HelpTopic => !!x);

  return (
    <AnimatePresence>
      {helpOpen && (
        <>
          <motion.div className="scrim help-scrim" onClick={() => setHelpOpen(false)} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
          <motion.aside
            className="help"
            role="dialog"
            aria-modal="true"
            aria-labelledby="help-title"
            onKeyDown={trap}
            initial={{ x: reduce ? 0 : '100%', opacity: reduce ? 0 : 1 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: reduce ? 0 : '100%', opacity: reduce ? 0 : 1 }}
            transition={{ duration: 0.36, ease: EASE }}
          >
            <header className="help__head">
              <span className="help__avatar" aria-hidden="true">
                <IconHelp size={20} />
              </span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <h2 id="help-title" className="help__title">
                  {t('Help')}
                </h2>
                <p className="help__sub">{t('How does WEGWIJS work again? Ask it here.')}</p>
              </div>
              <button type="button" className="icon-btn" aria-label={t('Close help')} onClick={() => setHelpOpen(false)}>
                <IconClose />
              </button>
            </header>

            <div className="help__tools">
              <button type="button" className="help__tool" disabled={!!scenario} onClick={takeTour}>
                <IconSparkle size={16} /> {t('Take the tour again')} <span className="help__tool-meta">· {t('about 1 minute')}</span>
              </button>
              {scenario && <p className="help__note">{t('A demo scenario is running: the tour can start when it ends.')}</p>}
            </div>

            <div className="help__log" ref={log} aria-live="polite" aria-relevant="additions">
              <div className="bubble bubble--bot">
                <p>{t('Hi! I can explain how anything in WEGWIJS works. Ask in your own words, in English or Dutch, or pick a question:')}</p>
                <div className="help__chips">
                  {starters.map((s) => (
                    <button key={s.id} type="button" className="chip chip--white" onClick={() => open(s)}>
                      {tr(s.title)}
                    </button>
                  ))}
                </div>
              </div>

              {msgs.map((m) =>
                m.from === 'me' ? (
                  <div key={m.id} className="bubble bubble--me">
                    <p>{m.text}</p>
                  </div>
                ) : (
                  <BotReply key={m.id} reply={m.reply} asked={m.asked} onTopic={open} onRun={run} onSearch={(q) => (setHelpOpen(false), navigate(`/search?q=${encodeURIComponent(q)}`))} />
                ),
              )}

              {typing && (
                <div className="bubble bubble--bot bubble--typing" aria-label={t('Writing an answer…')}>
                  <span />
                  <span />
                  <span />
                </div>
              )}
            </div>

            <form className="help__form" onSubmit={onSubmit}>
              <label htmlFor="help-q" className="sr-only">
                {t('Ask how something works')}
              </label>
              <input
                ref={input}
                id="help-q"
                className="help__input"
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder={t('For example: how do I report a mistake?')}
                autoComplete="off"
                maxLength={200}
              />
              <button type="submit" className="help__send" aria-label={t('Send')} disabled={!text.trim() || typing}>
                <IconSend size={20} />
              </button>
            </form>
            <div className="help__foot">
              <span>{t('Answers come from the help pages of this tool.')}</span>
              {msgs.length > 0 && (
                <button type="button" className="link" onClick={clear}>
                  {t('Clear conversation')}
                </button>
              )}
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}

function BotReply({ reply, asked, onTopic, onRun, onSearch }: { reply: Reply; asked?: string; onTopic: (t: HelpTopic) => void; onRun: (a: HelpAction, t: HelpTopic) => void; onSearch: (q: string) => void }) {
  const { t } = useLang();
  const l = reply.lang;
  const tr = (x: L) => (l === 'nl' ? x.nl : x.en);
  const reduce = useReducedMotion();
  const anim = { initial: { opacity: 0, y: reduce ? 0 : 8 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.24, ease: EASE } };

  if (reply.kind !== 'topic' && reply.kind !== 'unknown') {
    const text = {
      hello: { en: 'Hello! What would you like to know about WEGWIJS?', nl: 'Hallo! Wat wilt u weten over WEGWIJS?' },
      thanks: { en: 'You’re welcome. Ask me anything else, any time.', nl: 'Graag gedaan. Vraag gerust nog iets, op elk moment.' },
      about: {
        en: 'I explain how WEGWIJS works: searching, answers, the map, reports, abbreviations and more. I don’t answer the caller’s questions themselves — those you search in the knowledge base.',
        nl: 'Ik leg uit hoe WEGWIJS werkt: zoeken, antwoorden, de kaart, meldingen, afkortingen en meer. De vragen van de beller zelf beantwoord ik niet — die zoekt u in de kennisbank.',
      },
    }[reply.kind];
    return (
      <motion.div className="bubble bubble--bot" {...anim}>
        <p>{tr(text)}</p>
      </motion.div>
    );
  }

  if (reply.kind === 'unknown') {
    return (
      <motion.div className="bubble bubble--bot" {...anim}>
        <p>{l === 'nl' ? 'Dat weet ik niet zeker. Bedoelt u een van deze?' : 'I’m not sure I understood. Did you mean one of these?'}</p>
        <div className="help__chips">
          {(reply.suggestions.length ? reply.suggestions : HELP_STARTERS.slice(0, 3).map(helpById).filter((x): x is HelpTopic => !!x)).map((s) => (
            <button key={s.id} type="button" className="chip chip--white" onClick={() => onTopic(s)}>
              {tr(s.title)}
            </button>
          ))}
        </div>
        {asked && (
          <div className="bubble__search">
            <p>{l === 'nl' ? 'Is het een vraag van een beller? Zoek het in de kennisbank:' : 'Is it a question from a caller? Search the knowledge base:'}</p>
            <button type="button" className="btn btn--secondary btn--sm" onClick={() => onSearch(asked)}>
              <IconSearch size={16} /> “{asked.length > 48 ? `${asked.slice(0, 46)}…` : asked}”
            </button>
          </div>
        )}
      </motion.div>
    );
  }

  const { topic, also } = reply;
  const steps = topic.steps ? (l === 'nl' ? topic.steps.nl : topic.steps.en) : null;
  const related = (topic.related ?? []).map(helpById).filter((x): x is HelpTopic => !!x && x.id !== also?.id);
  return (
    <motion.div className="bubble bubble--bot" {...anim}>
      <p className="bubble__title">{tr(topic.title)}</p>
      <p>{tr(topic.answer)}</p>
      {steps && (
        <ol className="bubble__steps">
          {steps.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ol>
      )}
      {topic.actions && topic.actions.length > 0 && (
        <div className="bubble__actions">
          {topic.actions.map((a, i) => (
            <button key={a.to + i} type="button" className={`btn ${i === 0 ? 'btn--primary' : 'btn--secondary'} btn--sm`} onClick={() => onRun(a, topic)}>
              {tr(a.label)} <IconArrowRight size={16} />
            </button>
          ))}
        </div>
      )}
      {also && (
        <p className="bubble__also">
          {l === 'nl' ? 'Of bedoelde u: ' : 'Or did you mean: '}
          <button type="button" className="link link--green" onClick={() => onTopic(also)}>
            {tr(also.title)}
          </button>
        </p>
      )}
      {related.length > 0 && (
        <div className="bubble__related">
          <span>{t('Related')}</span>
          <div className="help__chips">
            {related.slice(0, 3).map((r) => (
              <button key={r.id} type="button" className="chip chip--white" onClick={() => onTopic(r)}>
                {tr(r.title)}
              </button>
            ))}
          </div>
        </div>
      )}
    </motion.div>
  );
}
