import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { IconCheck, IconCheckCircle, IconChevron, IconChevronDown, IconClock, IconPhone, IconWarning } from '../../components/Icons';
import { EASE, Item, Reveal, Stagger } from '../../components/Motion';
import { RelatedPanel, Segmented, SourceBadge } from '../../components/ui';
import RichText from '../../components/RichText';
import type { Answer, Related } from '../../data/content';
import { useLang, type Lang } from '../../lib/i18n';
import { toHref } from '../../lib/search';
import { useStore } from '../../lib/store';

/* Narrowing questions that sit on top of a direct answer ("Narrow this answer · n questions").
   An override replaces the general answer once what is filled in changes it; it can add next steps. */
type Narrow = { id: string; label: string; options: string[] }[];
interface Override {
  headline: string;
  body: string;
  /** Next steps shown under the answer. */
  links?: Related[];
  /** A "report" button, e.g. for information that is missing. */
  report?: { label: string; title: string; note?: string };
}
const NARROW: Record<string, { questions: Narrow; override: (s: Record<string, string>, lang: Lang) => Override | null }> = {
  dormer: {
    questions: [
      { id: 'roof', label: 'Which side of the roof?', options: ['Rear', 'Front or side', 'Doesn’t know'] },
      { id: 'monument', label: 'Is the house a listed monument?', options: ['No', 'Yes', 'Doesn’t know'] },
      { id: 'height', label: 'How high will it be?', options: ['Up to 1.75 m', 'Higher than 1.75 m', 'Doesn’t know'] },
      { id: 'kind', label: 'Private or business?', options: ['Private', 'Business'] },
    ],
    override: (s) => {
      if (s.monument === 'Yes') return { headline: 'A permit is needed: the house is a listed monument.', body: 'Any dormer on a listed monument needs an environmental permit, also on the rear roof. Refer the caller to the Permits team for the heritage check.' };
      if (s.roof === 'Front or side') return { headline: 'A permit is needed for a dormer on the front or side roof.', body: 'Only a dormer on the rear roof can be permit-free. On the front or side roof an environmental permit is always required.' };
      if (s.height === 'Higher than 1.75 m') return { headline: 'A permit is needed: the dormer is higher than 1.75 m.', body: 'Above 1.75 m the dormer is no longer permit-free. An environmental permit is required.' };
      return null;
    },
  },
  'dormer-height': { questions: [], override: () => null },
  'second-car': {
    questions: [
      { id: 'when', label: 'When was the application made?', options: ['Before 1 January 2026', 'On or after 1 January 2026', 'Not applied yet'] },
      { id: 'zone', label: 'Which zone?', options: ['Centrum', 'Rivierenbuurt', 'Other zone'] },
      { id: 'lease', label: 'Is the second car a lease car?', options: ['No', 'Yes'] },
      { id: 'disabled', label: 'Disabled parking card?', options: ['No', 'Has a card'] },
    ],
    override: (s) => {
      if (s.when === 'Before 1 January 2026') return { headline: 'This application is still handled with the old rule: the second permit is given directly.', body: 'Applications made before 1 January 2026 follow the rule that was valid then. No waiting list.' };
      if (s.disabled === 'Has a card') return { headline: 'With a disabled parking card, ask for a disabled parking space instead.', body: 'A disabled parking card holder can request a personal disabled parking space near the home. This is not on the second-permit waiting list.' };
      return null;
    },
  },
  objection: { questions: [], override: () => null },

  /* EXPO scenario 2: what the agent asks the caller */
  'bulky-pickup': {
    questions: [
      { id: 'resident', label: 'Does the person live in Den Haag?', options: ['Yes', 'Yes, family arranges it', 'No'] },
      { id: 'what', label: 'What has to go?', options: ['Furniture and mattresses', 'Also a fridge or other appliance'] },
      { id: 'amount', label: 'How much is it?', options: ['Up to 2 m³ (a small trailer)', 'More, like a small van full', 'Doesn’t know'] },
      { id: 'when', label: 'When must it be gone?', options: ['No rush', 'This month'] },
    ],
    override: (s, lang) => {
      const nl = lang === 'nl';
      if (s.resident === 'No') {
        return nl
          ? { headline: 'Alleen inwoners van Den Haag kunnen grofvuil laten ophalen.', body: 'De spullen staan in een andere gemeente. Die gemeente regelt het grofvuil daar.' }
          : { headline: 'Only residents of Den Haag can book a bulky waste pickup.', body: 'The things are in another municipality. That municipality arranges bulky waste there.' };
      }
      const late = s.when === 'This month';
      const big = s.amount?.startsWith('More');
      const fridge = s.what?.startsWith('Also');
      const family = s.resident === 'Yes, family arranges it';
      if (!late && !big && !fridge && !family) return null;
      const parts: string[] = [];
      const links: Related[] = [];
      if (family) parts.push(nl ? 'Een familielid mag de afspraak maken voor de bewoner, met het adres van de bewoner.' : 'A family member can book the pickup for the resident, with the resident’s address.');
      if (big) parts.push(nl ? 'Meer dan 2 m³ zijn twee ophaalbeurten: boek twee data, of breng het naar een afvalbrengstation. Een bestelbus mag daar.' : 'More than 2 m³ is two pickups: book two dates, or bring it to a drop-off point. A van is allowed there.');
      if (late) parts.push(nl ? 'Aan het eind van de maand is de eerste vrije dag vaak 2 tot 3 weken later. Moet het deze maand weg, breng het dan zelf naar een afvalbrengstation.' : 'At the end of the month the first free day is often 2 to 3 weeks away. If it must be gone this month, bring it to a drop-off point.');
      if (fridge) parts.push(nl ? 'Over koelkasten en andere apparaten staat niets op de pagina. Ga niet gokken: meld de ontbrekende informatie en zeg dat we erop terugkomen.' : 'The page says nothing about fridges or other appliances. Don’t guess: report the missing information and tell the caller you will get back to them.');
      if (late || big) links.push({ q: nl ? 'Waar is het dichtstbijzijnde afvalbrengstation?' : 'Where is the nearest drop-off point?', to: nl ? 'waar is het dichtstbijzijnde afvalbrengstation?' : 'where is the nearest waste drop-off point?' });
      const headline = late
        ? nl
          ? 'Ophalen is deze maand waarschijnlijk te laat. Zelf wegbrengen is sneller.'
          : 'A pickup is probably too late this month. Bringing it yourself is faster.'
        : big
          ? nl
            ? 'Ja, het kan worden opgehaald — maar meer dan 2 m³ zijn twee ophaalbeurten.'
            : 'Yes, it can be picked up — but more than 2 m³ needs two pickups.'
          : fridge
            ? nl
              ? 'De meubels kunnen worden opgehaald. Over de koelkast staat niets.'
              : 'The furniture can be picked up. Nothing is written about the fridge.'
            : nl
              ? 'Ja, het wordt gratis opgehaald. Een familielid mag de afspraak maken.'
              : 'Yes, it is picked up for free. A family member can book it.';
      return {
        headline,
        body: parts.join(' '),
        links,
        report: fridge
          ? { label: nl ? 'Meld ontbrekende informatie' : 'Report missing information', title: 'Missing information on “Book a bulky waste pickup”', note: 'Fridges, freezers and other electrical appliances are not mentioned on this page.' }
          : undefined,
      };
    },
  },

  /* EXPO scenario 3: what the agent asks the caller */
  'wmo-help': {
    questions: [
      { id: 'lives', label: 'Does he live in Den Haag?', options: ['Yes', 'No', 'Doesn’t know'] },
      { id: 'family', label: 'Can family or neighbours help?', options: ['No', 'Sometimes', 'Yes, every day'] },
      { id: 'who', label: 'Who is calling?', options: ['He himself', 'A family member', 'Someone else (neighbour, carer)'] },
    ],
    override: (s, lang) => {
      const nl = lang === 'nl';
      if (s.lives === 'No') {
        return nl
          ? { headline: 'De gemeente waar hij woont regelt dit.', body: 'Wmo-ondersteuning komt van de gemeente waar iemand ingeschreven staat (BRP). Geef de beller het nummer van die gemeente.' }
          : { headline: 'The municipality where he lives handles this.', body: 'Wmo support comes from the municipality where the person is registered (BRP). Give the caller the number of that municipality.' };
      }
      const familyCalls = s.who === 'A family member';
      const other = s.who?.startsWith('Someone else');
      const tail = familyCalls
        ? nl
          ? ' Als familielid mag de beller de [[melding]] nu voor hem doen.'
          : ' As a family member, the caller can make the [[melding]] for him now.'
        : other
          ? nl
            ? ' Een buur of mantelzorger mag de vraag doorgeven; het Wmo-team belt hem daarna zelf om het te bevestigen.'
            : ' A neighbour or carer can pass the question on; the Wmo team then calls him to confirm.'
          : '';
      const links: Related[] = familyCalls ? [{ q: nl ? 'Mag ik de melding doen voor mijn vader?' : 'Can I make the report for my father?', to: nl ? 'mag ik de melding doen voor mijn vader?' : 'can I make the report for my father?' }] : [];
      if (s.family === 'Yes, every day') {
        return {
          headline: nl ? 'Hij kan nog steeds hulp krijgen, maar wat familie doet telt mee.' : 'He can still get support, but what family already does counts.',
          body:
            (nl
              ? 'In het [[keukentafelgesprek]] kijkt de consulent eerst wat familie en buren al doen. Ondersteuning is voor wat zij niet kunnen, zoals een traplift.'
              : 'In the [[keukentafelgesprek]] the consultant first looks at what family and neighbours already do. Support is for what they cannot do, such as a stairlift.') + tail,
          links,
        };
      }
      if (s.lives === 'Yes' && (s.family === 'No' || s.family === 'Sometimes')) {
        return {
          headline: nl ? 'Ja. Hij voldoet aan de eerste voorwaarden voor Wmo-ondersteuning, zoals een traplift.' : 'Yes. He meets the first conditions for Wmo support, such as a stairlift.',
          body:
            (nl
              ? 'Hij woont in Den Haag en familie of buren kunnen niet genoeg helpen. Na de melding heeft de gemeente binnen 6 weken een [[keukentafelgesprek]] met hem en beslist daarna.'
              : 'He lives in Den Haag and family or neighbours cannot help enough. After the report the municipality has a [[keukentafelgesprek]] with him within 6 weeks, and then decides.') + tail,
          links,
        };
      }
      if (familyCalls || other) {
        return { headline: nl ? 'Ja, de gemeente kan helpen. De melding kan via de beller.' : 'Yes, the municipality can help. The report can go through the caller.', body: (nl ? 'Vul ook in of hij in Den Haag woont en of familie kan helpen.' : 'Also fill in whether he lives in Den Haag and whether family can help.') + tail, links };
      }
      return null;
    },
  },
};

export default function AnswerView({ answer: base, query }: { answer: Answer; query: string }) {
  const { lang, t } = useLang();
  // Dutch screen → the caller hears the Dutch version, where one exists
  const answer: Answer = lang === 'nl' && base.nl ? { ...base, ...base.nl, conflict: base.nl.conflict ?? base.conflict, current: base.nl.current ?? base.current } : base;
  const [mode, setMode] = useState<'simple' | 'official'>('official');
  const [narrowOpen, setNarrowOpen] = useState(false);
  const [sel, setSel] = useState<Record<string, string>>({});
  const { openReport, showToast } = useStore();
  const cfg = NARROW[answer.id];
  const override = cfg?.override(sel, lang) ?? null;
  const filled = Object.keys(sel).length;

  const headline = override ? override.headline : mode === 'simple' ? answer.simple.headline : answer.official.headline;
  const body = override ? override.body : mode === 'simple' ? answer.simple.body : answer.official.body;

  return (
    <>
      {cfg && cfg.questions.length > 0 && (
        <Reveal delay={0.04}>
          <button type="button" className="narrow-bar" data-tour="narrow" aria-expanded={narrowOpen} onClick={() => setNarrowOpen((v) => !v)}>
            <span>
              <span className="t-strong">{t('Narrow this answer')}</span>
              <span className="t-meta">
                {' '}
                · {filled ? `${filled} ${t('of')} ${cfg.questions.length} ${t('filled')}` : `${cfg.questions.length} ${t('questions')}`}
              </span>
            </span>
            <IconChevronDown />
          </button>
          <AnimatePresence initial={false}>
            {narrowOpen && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.32, ease: EASE }}
                style={{ overflow: 'hidden' }}
              >
                <div className="card" style={{ marginTop: 'var(--space-1)', display: 'grid', gap: 'var(--space-3)', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))' }}>
                  {cfg.questions.map((qq) => (
                    <div key={qq.id}>
                      <p className="t-strong" style={{ marginBottom: 'var(--space-1)' }}>
                        {t(qq.label)}
                      </p>
                      <div className="chips">
                        {qq.options.map((o) => (
                          <button
                            key={o}
                            type="button"
                            className={`chip chip--white${sel[qq.id] === o ? ' chip--active' : ''}`}
                            aria-pressed={sel[qq.id] === o}
                            onClick={() => setSel((s) => (s[qq.id] === o ? omit(s, qq.id) : { ...s, [qq.id]: o }))}
                          >
                            {sel[qq.id] === o && <IconCheck />}
                            {t(o)}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                  <div className="row" style={{ gridColumn: '1 / -1' }}>
                    <span className="t-meta">{t('Fill in what you know. You can skip the rest. Nothing is saved.')}</span>
                    {filled > 0 && (
                      <button type="button" className="link link--green" onClick={() => setSel({})}>
                        {t('Clear all')}
                      </button>
                    )}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </Reveal>
      )}

      <div className="grid-answer">
        <div className="stack-3">
          <Reveal delay={0.08} className="answer__head">
            <span className="t-overline t-overline--green">{t('Direct answer')}</span>
            <Segmented
              tour="wording"
              label={t('Wording')}
              value={mode}
              onChange={setMode}
              options={[
                { value: 'simple', label: t('Make it simpler') },
                { value: 'official', label: t('Official wording') },
              ]}
            />
          </Reveal>

          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={headline}
              data-tour="answer"
              className="stack-2"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.24, ease: EASE }}
            >
              <motion.h1 className="t-headline" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, ease: EASE, delay: 0.08 }}>
                <RichText text={headline} />
              </motion.h1>
              <p className="t-lead answer__body">
                <RichText text={body} />
              </p>
              {override && (override.links?.length || override.report) ? (
                <div className="row" style={{ gap: 'var(--space-2)' }}>
                  {override.links?.map((l) => (
                    <Link key={l.to} className="btn btn--secondary btn--sm" to={toHref(l.to)}>
                      {l.q} <IconChevron />
                    </Link>
                  ))}
                  {override.report && (
                    <button type="button" className="btn btn--primary btn--sm" onClick={() => openReport({ title: override.report!.title, note: override.report!.note, query })}>
                      {override.report.label}
                    </button>
                  )}
                </div>
              ) : null}
              {override && (
                <p className="t-meta">
                  {t('Based on what you filled in.')}{' '}
                  <button type="button" className="link link--green" onClick={() => setSel({})}>
                    {t('Show the general answer')}
                  </button>
                </p>
              )}
            </motion.div>
          </AnimatePresence>

          {mode === 'official' && !override && answer.official.conditions && (
            <Reveal delay={0.16}>
              <div className="card card--quiet">
                <p className="t-overline">{t('Conditions')}</p>
                <Stagger as="ul" className="checks stack-1 checks--spaced" delay={0.24}>
                  {answer.official.conditions.map((c) => (
                    <Item as="li" key={c}>
                      <IconCheck />
                      <span>{c}</span>
                    </Item>
                  ))}
                </Stagger>
              </div>
            </Reveal>
          )}

          {answer.ruleChange && !override && (
            <Reveal delay={0.16}>
              <div className="callout">
                <p className="callout__title">
                  <IconClock size={16} /> {answer.ruleChange.title}
                </p>
                <p style={{ marginTop: 'var(--space-1)' }}>{answer.ruleChange.text}</p>
                <div className="row" style={{ marginTop: 'var(--space-1)', gap: 'var(--space-2)' }}>
                  <Link className="link" to={`/result/${answer.ruleChange.earlierId ?? answer.procedureId}`}>
                    {t('Open earlier version')}
                  </Link>
                  <span className="t-meta">{answer.ruleChange.by}</span>
                </div>
              </div>
            </Reveal>
          )}

          {answer.conflict && (
            <Reveal delay={0.16}>
              <div className="callout callout--warning" data-tour="conflict">
                <p className="callout__title">
                  <IconWarning /> {answer.conflict.title}
                </p>
                <div className="stack-1" style={{ marginTop: 'var(--space-2)' }}>
                  {answer.conflict.rows.map((r) => (
                    <div key={r.value} className="row" style={{ gap: 'var(--space-2)' }}>
                      <SourceBadge source={r.source} />
                      <span className="t-strong">{r.value}</span>
                      <span className="t-meta">{r.updated}</span>
                      {r.docId ? (
                        <Link className="link" to={`/result/${r.docId}`} style={{ fontSize: 'var(--text-sm)' }}>
                          {r.note}
                        </Link>
                      ) : (
                        <span className="t-meta">· {r.note}</span>
                      )}
                    </div>
                  ))}
                </div>
                {/* Research (task 4): "don't know what to say to the caller" → give the words */}
                <div className="script">
                  <p className="t-overline t-overline--green row">
                    <IconPhone size={16} /> {t('What to say to the caller')}
                  </p>
                  <p style={{ marginTop: 'var(--space-1)' }}>{answer.conflict.script}</p>
                </div>
                <div className="row" style={{ marginTop: 'var(--space-2)', gap: 'var(--space-2)' }}>
                  <button type="button" className="btn btn--primary btn--sm" onClick={() => openReport({ title: answer.conflict!.title, query })}>
                    {t('Report this conflict')}
                  </button>
                  <span className="t-meta">{t('The knowledge officers decide which source is right.')}</span>
                </div>
              </div>
            </Reveal>
          )}

          <Reveal delay={0.2}>
            <div className="card source-box" data-tour="source">
              <div className="source-box__top">
                <SourceBadge source={answer.source.source} />
                <span className="t-meta" style={{ color: 'var(--ink-600)' }}>
                  {answer.source.ref} · {answer.source.team}
                </span>
              </div>
              <div className="source-box__bottom">
                <span className="meta-item">
                  <IconClock /> {t('Last updated')} {answer.updated}
                </span>
                <span className="meta-item meta-item--ok">
                  <IconCheckCircle /> {answer.current}
                </span>
              </div>
              <Link to={`/result/${answer.procedureId}`} className="link-arrow" style={{ marginTop: 'var(--space-1)' }}>
                {t('Open the full procedure')} <IconChevron />
              </Link>
            </div>
          </Reveal>
          <Reveal delay={0.24}>
            <button type="button" className="link" data-tour="report" onClick={() => openReport({ title: t('Something wrong or missing in this answer'), query })}>
              {t('Something wrong or missing? Report it')}
            </button>
          </Reveal>
        </div>

        <div>
          <RelatedPanel title={t('People usually ask this next')} items={answer.related} footerQuery={query} />
          <Reveal delay={0.3}>
            <button type="button" className="link" style={{ marginTop: 'var(--space-2)', fontSize: 'var(--text-sm)' }} onClick={() => showToast({ text: t('Thanks — this helps us rank answers.') })}>
              {t('This answer helped the caller')}
            </button>
          </Reveal>
        </div>
      </div>
    </>
  );
}

function omit(o: Record<string, string>, k: string) {
  const n = { ...o };
  delete n[k];
  return n;
}
