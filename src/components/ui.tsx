import { motion } from 'motion/react';
import { Link } from 'react-router-dom';
import type { Doc, Related, Source } from '../data/content';
import { toHref } from '../lib/search';
import { useLang } from '../lib/i18n';
import { useStore } from '../lib/store';
import { EASE, Item } from './Motion';
import { IconBook, IconChat, IconChevron, IconExternal, IconGlobe, IconPin } from './Icons';

export function SourceBadge({ source }: { source: Source }) {
  const icon = {
    kennisbank: <IconBook size={16} />,
    web: <IconGlobe size={16} />,
    gis: <IconPin size={16} />,
    teams: <IconChat size={16} />,
    external: <IconExternal size={16} />,
  }[source.kind];
  const cls = { kennisbank: 'kennisbank', web: 'web', gis: 'gis', teams: 'teams', external: 'external' }[source.kind];
  return (
    <span className={`badge badge--${cls}`}>
      {icon}
      {source.label}
    </span>
  );
}

export function Breadcrumb({ items }: { items: { label: string; to?: string }[] }) {
  return (
    <nav className="breadcrumb" aria-label="Breadcrumb">
      <div className="container">
        <ol>
          {items.map((it, i) => (
            <li key={i}>
              {it.to && i < items.length - 1 ? <Link to={it.to}>{it.label}</Link> : <span aria-current="page">{it.label}</span>}
            </li>
          ))}
        </ol>
      </div>
    </nav>
  );
}

export function ResultCard({ doc, showTopic = false, tour }: { doc: Doc; showTopic?: boolean; tour?: string }) {
  return (
    <Item as="article" layout>
      <Link to={`/result/${doc.id}`} className="card card--interactive" data-tour={tour}>
        {(showTopic || doc.status) && (
          <div className="row result__tag">
            {showTopic && <span className="tag">{doc.topic}</span>}
            {doc.status === 'outdated' && <span className="tag tag--warn">Outdated</span>}
            {doc.status === 'unverified' && <span className="tag tag--warn">Not verified</span>}
          </div>
        )}
        <h3 className="result__title">{doc.title}</h3>
        <div className="result__source">
          {!showTopic && <SourceBadge source={doc.source} />}
          <span className="result__path">{doc.path}</span>
        </div>
        <p className="result__desc">{doc.desc}</p>
      </Link>
    </Item>
  );
}

export function RelatedPanel({ title, items, footer = 'Add a question that is missing.', footerQuery, compact = false, tour = 'related' }: { title: string; items: Related[]; footer?: string; footerQuery?: string; compact?: boolean; tour?: string }) {
  const { openReport } = useStore();
  const { t } = useLang();
  return (
    <motion.aside
      className={`panel${compact ? ' panel--compact' : ''}`}
      data-tour={tour}
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: EASE, delay: 0.16 }}
      aria-label={title}
    >
      <h2 className="panel__head">{title}</h2>
      {items.map((r) => (
        <Link key={r.q} to={toHref(r.to)} className="panel__row">
          <span>
            <span className="t-body">{r.q}</span>
            {r.hint && (
              <span style={{ display: 'block', marginTop: 'var(--space-1)' }}>
                <span className="tag tag--hint">{r.hint}</span>
              </span>
            )}
          </span>
          <IconChevron className="chev" />
        </Link>
      ))}
      <button type="button" className="panel__foot" onClick={() => openReport({ title: footer === 'Add a question that is missing.' ? 'Missing question' : 'Missing information', query: footerQuery })}>
        {t(footer)}
      </button>
    </motion.aside>
  );
}

export function Segmented<T extends string>({ options, value, onChange, label, tour }: { options: { value: T; label: string }[]; value: T; onChange: (v: T) => void; label: string; tour?: string }) {
  return (
    <div className="segmented" role="group" aria-label={label} data-tour={tour}>
      {options.map((o) => (
        <button key={o.value} type="button" className="segmented__btn" aria-pressed={value === o.value} onClick={() => onChange(o.value)}>
          {value === o.value && (
            <motion.span layoutId={`seg-${label}`} className="segmented__thumb" transition={{ type: 'spring', stiffness: 520, damping: 40 }} />
          )}
          {o.label}
        </button>
      ))}
    </div>
  );
}
