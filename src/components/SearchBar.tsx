import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { scenarioById } from '../data/scenarios';
import { forgetSearch, POPULAR, recentSearches, rememberSearch, suggestAbbr, suggestPages, suggestQueries } from '../data/searchSuggestions';
import { pick, useLang } from '../lib/i18n';
import { toHref } from '../lib/search';
import { useStore } from '../lib/store';
import { IconBook, IconClock, IconClose, IconMic, IconSearch, IconStop } from './Icons';

interface Option {
  key: string;
  group: string;
  kind: 'recent' | 'query' | 'page' | 'abbr';
  label: string;
  meta?: string;
  /** Put in the field when chosen; also kept as a recent search. */
  query?: string;
  href: string;
}

/** Bold the start of each word that the person has typed. */
function Hit({ text, q }: { text: string; q: string }) {
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return <>{text}</>;
  const out: ReactNode[] = [];
  text.split(/(\s+)/).forEach((part, i) => {
    const w = words.filter((x) => part.toLowerCase().startsWith(x)).sort((a, b) => b.length - a.length)[0];
    out.push(
      w ? (
        <span key={i}>
          <mark className="suggest__hit">{part.slice(0, w.length)}</mark>
          {part.slice(w.length)}
        </span>
      ) : (
        part
      ),
    );
  });
  return <>{out}</>;
}

/* One input for questions and words (0.1), with voice input (0.1b / 0.1c).
   Uses the Web Speech API when the browser has it; otherwise a scripted demo
   transcript so the flow can still be tested. Audio is never stored. */

type SR = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  start: () => void;
  stop: () => void;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
};

const DEMO = 'can I put a dormer on the back of my roof?';
/* During a demo scenario the presenter "repeats what the caller says": the transcript is scripted
   so the demo never depends on the room's microphone. Outside a scenario the real Web Speech API is used. */

export function SearchBar({ initial = '', autoFocus = false }: { initial?: string; autoFocus?: boolean; showHint?: boolean }) {
  const [q, setQ] = useState(initial);
  const [live, setLive] = useState(false);
  const [missed, setMissed] = useState(false);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [recent, setRecent] = useState<string[]>([]);
  const heard = useRef('');
  const navigate = useNavigate();
  const rec = useRef<SR | null>(null);
  const demoTimer = useRef<number>();
  const input = useRef<HTMLInputElement>(null);
  const { t, lang } = useLang();
  const { scenario } = useStore();
  const script = scenario ? scenarioById(scenario.id)?.say : undefined;

  const options = useMemo<Option[]>(() => {
    const v = q.trim();
    if (!v) {
      return [
        ...recent.map((r) => ({ key: `r:${r}`, group: t('Recent searches'), kind: 'recent' as const, label: r, query: r, href: toHref(r) })),
        ...POPULAR.filter((p) => !recent.includes(pick(lang, p.en, p.nl))).map((p) => {
          const label = pick(lang, p.en, p.nl);
          return { key: `p:${p.en}`, group: t('Popular searches'), kind: 'query' as const, label, query: label, href: toHref(p.to ?? label) };
        }),
      ].slice(0, 8);
    }
    const queries = suggestQueries(v, lang).map((s) => {
      const label = pick(lang, s.en, s.nl);
      const to = s.to ?? label;
      return { key: `q:${s.en}`, group: t('Suggestions'), kind: 'query' as const, label, query: to.startsWith('/') ? undefined : to, href: toHref(to) };
    });
    const pages = suggestPages(v).map((d) => ({ key: `d:${d.id}`, group: t('Pages'), kind: 'page' as const, label: d.title, meta: t(d.topic), href: `/result/${d.id}` }));
    const abbr = suggestAbbr(v).map((a) => ({
      key: `a:${a.code}`,
      group: t('Abbreviations'),
      kind: 'abbr' as const,
      label: a.code,
      meta: a.full,
      href: `/abbreviations?q=${encodeURIComponent(a.code)}`,
    }));
    return [...abbr, ...queries, ...pages];
  }, [q, recent, lang, t]);

  const show = open && !live && options.length > 0;
  useEffect(() => setActive(-1), [q]);

  const choose = (o: Option) => {
    setOpen(false);
    if (o.query) {
      setQ(o.query);
      rememberSearch(o.query);
    }
    stop();
    navigate(o.href);
  };

  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      if (show) {
        e.preventDefault();
        setOpen(false);
      }
      return;
    }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!show) {
        setOpen(true);
        return;
      }
      const d = e.key === 'ArrowDown' ? 1 : -1;
      // -1 is the field itself; moving past either end comes back to it
      setActive((i) => {
        const n = i + d;
        return n >= options.length ? -1 : n < -1 ? options.length - 1 : n;
      });
      return;
    }
    if (e.key === 'Enter' && show && active >= 0 && options[active]) {
      e.preventDefault();
      choose(options[active]);
    }
  };

  useEffect(() => setQ(initial), [initial]);
  useEffect(() => () => stop(), []); // eslint-disable-line react-hooks/exhaustive-deps

  const submit = (e?: FormEvent, value = q) => {
    e?.preventDefault();
    const v = value.trim();
    if (!v) {
      input.current?.focus();
      return;
    }
    stop();
    setOpen(false);
    rememberSearch(v);
    navigate(`/search?q=${encodeURIComponent(v)}`);
  };

  function stop() {
    window.clearInterval(demoTimer.current);
    try {
      rec.current?.stop();
    } catch {
      /* ignore */
    }
    rec.current = null;
    setLive(false);
  }

  function start() {
    const W = window as unknown as { SpeechRecognition?: new () => SR; webkitSpeechRecognition?: new () => SR };
    const Ctor = W.SpeechRecognition || W.webkitSpeechRecognition;
    setLive(true);
    setMissed(false);
    heard.current = '';
    setQ('');
    if (script) {
      demo(script);
      return;
    }
    if (Ctor) {
      try {
        const r = new Ctor();
        r.lang = lang === 'nl' ? 'nl-NL' : 'en-GB';
        r.interimResults = true;
        r.continuous = false;
        r.onresult = (e) => {
          let t = '';
          for (let i = 0; i < e.results.length; i++) t += e.results[i][0].transcript;
          heard.current = t;
          setQ(t);
        };
        r.onend = () => {
          setLive(false);
          if (!heard.current) setMissed(true);
        };
        r.onerror = () => {
          setLive(false);
          setMissed(true);
        };
        rec.current = r;
        r.start();
        return;
      } catch {
        /* fall through to demo */
      }
    }
    demo();
  }

  function demo(text = DEMO) {
    let i = 0;
    window.clearInterval(demoTimer.current);
    // a short pause first, like a person starting to speak
    demoTimer.current = window.setInterval(() => {
      i += 2;
      setQ(text.slice(0, Math.max(0, i - 8)));
      if (i - 8 >= text.length) {
        window.clearInterval(demoTimer.current);
        window.setTimeout(() => setLive(false), 480);
      }
    }, 56);
  }

  return (
    <div className="search-wrap">
      <form className={`search${show ? ' is-suggesting' : ''}`} role="search" onSubmit={submit} data-tour="search">
        <IconSearch className="search__icon" />
        <label htmlFor="q" className="sr-only">
          {t('Search for a question or a word')}
        </label>
        <input
          ref={input}
          id="q"
          className="search__input"
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setMissed(false);
            setOpen(true);
          }}
          onFocus={() => setRecent(recentSearches())}
          onClick={() => setOpen(true)}
          onBlur={() => setOpen(false)}
          onKeyDown={onKey}
          role="combobox"
          aria-expanded={show}
          aria-controls="q-suggest"
          aria-autocomplete="list"
          aria-activedescendant={show && active >= 0 ? `q-opt-${active}` : undefined}
          placeholder={live ? t('Listening…') : t('a question, or a word…')}
          autoComplete="off"
          autoFocus={autoFocus}
          enterKeyHint="search"
        />
        <AnimatePresence>
          {q && !live && (
            <motion.button
              type="button"
              className="icon-btn search__clear"
              aria-label={t('Clear')}
              onClick={() => {
                setQ('');
                input.current?.focus();
              }}
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8 }}
              transition={{ duration: 0.16 }}
            >
              <IconClose />
            </motion.button>
          )}
        </AnimatePresence>
        <button
          type="button"
          className={`mic${live ? ' is-live' : ''}`}
          data-tour="mic"
          aria-pressed={live}
          aria-label={live ? t('Stop listening') : t('Say it instead of typing')}
          title={live ? t('Stop listening') : t('Say it instead of typing')}
          onClick={() => (live ? stop() : start())}
        >
          {live ? <IconStop /> : <IconMic size={24} />}
        </button>
        <button type="submit" className="btn btn--primary btn--lg">
          {t('Search')}
        </button>
      </form>
      <AnimatePresence>
        {show && (
          <motion.div
            key="suggest"
            id="q-suggest"
            className="suggest"
            role="listbox"
            aria-label={t('Search suggestions')}
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.14 }}
            onMouseDown={(e) => e.preventDefault()}
          >
            {options.map((o, i) => (
              <div key={o.key}>
                {(i === 0 || options[i - 1].group !== o.group) && (
                  <div className="suggest__group" role="presentation">
                    {o.group}
                  </div>
                )}
                <div
                  id={`q-opt-${i}`}
                  role="option"
                  aria-selected={i === active}
                  className={`suggest__opt suggest__opt--${o.kind}${i === active ? ' is-active' : ''}`}
                  onMouseEnter={() => setActive(i)}
                  onClick={() => choose(o)}
                >
                  <span className="suggest__icon" aria-hidden="true">
                    {o.kind === 'recent' ? <IconClock size={16} /> : o.kind === 'page' ? <IconBook size={16} /> : o.kind === 'abbr' ? <span className="suggest__abbr">Aa</span> : <IconSearch size={16} />}
                  </span>
                  <span className="suggest__text">
                    <span className="suggest__label">
                      <Hit text={o.label} q={q.trim()} />
                    </span>
                    {o.meta && <span className="suggest__meta">{o.meta}</span>}
                  </span>
                  {o.kind === 'recent' && (
                    <button
                      type="button"
                      className="icon-btn suggest__x"
                      aria-label={`${t('Remove')} ${o.label}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        forgetSearch(o.label);
                        setRecent(recentSearches());
                      }}
                    >
                      <IconClose size={14} />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
      <AnimatePresence mode="wait" initial={false}>
        {missed && !live ? (
          <motion.p key="missed" className="search-hint search-hint--warn" role="status" initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <IconMic /> {t('Nothing was heard.')}
          </motion.p>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
