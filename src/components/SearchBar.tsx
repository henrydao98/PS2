import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { scenarioById } from '../data/scenarios';
import { useLang } from '../lib/i18n';
import { useStore } from '../lib/store';
import { IconClose, IconMic, IconSearch, IconStop } from './Icons';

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

export function SearchBar({ initial = '', autoFocus = false, showHint = false }: { initial?: string; autoFocus?: boolean; showHint?: boolean }) {
  const [q, setQ] = useState(initial);
  const [live, setLive] = useState(false);
  const [missed, setMissed] = useState(false);
  const heard = useRef('');
  const navigate = useNavigate();
  const rec = useRef<SR | null>(null);
  const demoTimer = useRef<number>();
  const input = useRef<HTMLInputElement>(null);
  const { t, lang } = useLang();
  const { scenario } = useStore();
  const script = scenario ? scenarioById(scenario.id)?.say : undefined;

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
    <div>
      <form className="search" role="search" onSubmit={submit}>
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
          }}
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
      <AnimatePresence mode="wait" initial={false}>
        {live ? (
          <motion.p key="live" className="search-hint search-hint--live" aria-live="polite" initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <span className="wave" aria-hidden>
              <i /><i /><i /><i /><i />
            </span>
            {t('Listening through your headset. Click stop to finish. Audio is not saved.')}
          </motion.p>
        ) : missed ? (
          <motion.p key="missed" className="search-hint search-hint--warn" role="status" initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <IconMic /> {t('Nothing was heard. Check that the headset is connected and the browser may use the microphone — or type instead.')}
          </motion.p>
        ) : showHint ? (
          <motion.p key="hint" className="search-hint" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <IconMic /> {t('Say it instead of typing — click the microphone, click again to stop. Check the text before you search.')}
          </motion.p>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
