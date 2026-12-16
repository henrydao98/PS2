import { useState } from 'react';
import { IconChevron, IconMic, IconSearch } from '../components/Icons';
import { Reveal } from '../components/Motion';
import { Breadcrumb, Segmented, SourceBadge } from '../components/ui';
import { SRC } from '../data/content';

const COLORS: [string, string, string][] = [
  ['--green-600', '#3b7d47', 'Primary action'],
  ['--green-700', '#2f6b3a', 'Primary hover'],
  ['--green-100', '#e3efe4', 'Selected / soft'],
  ['--yellow-500', '#ffd500', 'Crest, panel rule'],
  ['--yellow-100', '#fff5cc', 'Warnings, terms'],
  ['--blue-600', '#3a6ea5', 'Links, result titles'],
  ['--red-100', '#fbe4e0', 'Kennisbank badge'],
  ['--ink-900', '#141414', 'Headings'],
  ['--ink-800', '#1f1f1f', 'Body text'],
  ['--ink-500', '#666666', 'Meta text'],
  ['--line-200', '#e6e3dd', 'Borders'],
  ['--sand-100', '#f5f4f0', 'Quiet surfaces'],
];

const SPACE: [string, number][] = [
  ['--space-0-5', 4],
  ['--space-1', 8],
  ['--space-2', 16],
  ['--space-3', 24],
  ['--space-4', 32],
  ['--space-5', 40],
  ['--space-6', 48],
  ['--space-8', 64],
  ['--space-10', 80],
  ['--space-12', 96],
];

const TYPE: [string, string, string, string][] = [
  ['t-display', 'Display', '40 / 48 · 700', 'What are you looking for?'],
  ['t-headline', 'Headline', '28 / 40 · 600', 'A dormer on the rear roof does not need a permit.'],
  ['t-title', 'Title', '24 / 32 · 600', 'What it says'],
  ['t-subtitle', 'Subtitle', '20 / 32 · 600', 'Most asked today'],
  ['t-lead', 'Lead', '18 / 32 · 400', 'From 1 July 2023 residents need a parking permit.'],
  ['t-body', 'Body', '16 / 24 · 400', 'Which checks to do before you send the caller to the online form.'],
  ['t-meta', 'Meta', '14 / 24 · 400', 'Environmental Permit Handbook § 4.2 · Permits team'],
  ['t-overline', 'Overline', '12 / 16 · 600 · caps', 'Direct answer'],
];

const FIXES: [string, string, string][] = [
  ['Header height', '68–69px', '64px (8 × 8)'],
  ['Breadcrumb band', '44–45px', '48px'],
  ['Crest', '40 × 36px', '40 × 40px'],
  ['Header nav gap', '28px', '32px'],
  ['Card padding (reports, sources)', '19px / 15px / 13px', '24px / 16px'],
  ['Search button', '111 × 52px', 'auto × 48px'],
  ['Chip text inset', '15px / 9px', '16px, height 32px'],
  ['Report step connector', '44 × 12px', 'fluid, aligned to 24px dot'],
  ['Most asked row text inset', '20px / 14px', '24px / 16px, row min 64px'],
  ['Line-heights', '15, 17, 18, 21, 23, 26, 27px', '16, 24, 32, 40, 48px only'],
  ['Small text (research: “source line too small”)', '11–12px', '14px minimum for meta and sources'],
  ['Narrow panel', '300px, 16.67px insets', '304px, 16px insets'],
];

export default function DesignSystem() {
  const [mode, setMode] = useState<'simple' | 'official'>('official');
  return (
    <>
      <Breadcrumb items={[{ label: 'Home', to: '/' }, { label: 'Design system' }]} />
      <div className="page">
        <div className="container">
          <Reveal>
            <p className="t-overline t-overline--green" style={{ marginTop: 'var(--space-3)' }}>WEGWIJS · v1.0</p>
            <h1 className="t-display" style={{ marginTop: 'var(--space-1)' }}>Design system</h1>
            <p className="t-lead" style={{ marginTop: 'var(--space-2)', maxWidth: 800, color: 'var(--ink-600)' }}>
              Calm, official and quick to scan during a call. Every size, gap and line-height sits on an 8px grid; a 4px half-step is only used for optical gaps inside compact controls.
            </p>
          </Reveal>

          <section className="ds-section" style={{ marginTop: 'var(--space-6)' }}>
            <h2 className="t-title">Colour</h2>
            <div className="ds-swatches" style={{ marginTop: 'var(--space-3)' }}>
              {COLORS.map(([v, hex, use]) => (
                <div key={v} className="ds-swatch">
                  <div className="ds-swatch__color" style={{ background: `var(${v})` }} />
                  <div className="ds-swatch__meta">
                    <div className="t-strong">{v}</div>
                    <div className="t-meta">{hex} · {use}</div>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="ds-section">
            <h2 className="t-title">Typography — Inter</h2>
            <table className="ds-table" style={{ marginTop: 'var(--space-3)' }}>
              <thead>
                <tr><th>Token</th><th>Size / line-height</th><th>Sample</th></tr>
              </thead>
              <tbody>
                {TYPE.map(([cls, name, spec, sample]) => (
                  <tr key={cls}>
                    <td><code>.{cls}</code><div className="t-meta">{name}</div></td>
                    <td>{spec}</td>
                    <td><span className={cls}>{sample}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          <section className="ds-section">
            <h2 className="t-title">Spacing — 8px grid</h2>
            <div className="stack-1" style={{ marginTop: 'var(--space-3)' }}>
              {SPACE.map(([v, px]) => (
                <div key={v} className="ds-space">
                  <code style={{ width: 128 }} className="t-meta">{v}</code>
                  <span className="t-meta" style={{ width: 48 }}>{px}px</span>
                  <span className="ds-space__bar" style={{ width: px * 4 }} />
                </div>
              ))}
            </div>
            <h3 className="t-subtitle" style={{ marginTop: 'var(--space-5)' }}>Fixed from the Figma file</h3>
            <p className="t-meta">Values in the prototype that were off the grid, and what the build uses instead.</p>
            <table className="ds-table" style={{ marginTop: 'var(--space-2)' }}>
              <thead><tr><th>Where</th><th>Figma</th><th>Now</th></tr></thead>
              <tbody>
                {FIXES.map(([w, a, b]) => (
                  <tr key={w}><td>{w}</td><td style={{ color: 'var(--red-700)' }}>{a}</td><td style={{ color: 'var(--green-700)', fontWeight: 600 }}>{b}</td></tr>
                ))}
              </tbody>
            </table>
          </section>

          <section className="ds-section">
            <h2 className="t-title">Components</h2>
            <div className="stack-3" style={{ marginTop: 'var(--space-3)' }}>
              <div className="ds-demo ds-grid-bg">
                <p className="t-overline" style={{ marginBottom: 'var(--space-2)' }}>Buttons</p>
                <div className="row" style={{ gap: 'var(--space-2)' }}>
                  <button className="btn btn--primary btn--lg">Search</button>
                  <button className="btn btn--primary">This helped</button>
                  <button className="btn btn--secondary">Suggest a better wording</button>
                  <button className="btn btn--ghost">Cancel</button>
                  <button className="btn btn--primary btn--sm">Report this gap</button>
                  <button className="mic" aria-label="Microphone"><IconMic size={24} /></button>
                </div>
              </div>
              <div className="ds-demo ds-grid-bg">
                <p className="t-overline" style={{ marginBottom: 'var(--space-2)' }}>Search field</p>
                <div className="search">
                  <IconSearch className="search__icon" />
                  <input className="search__input" placeholder="a question, or a word…" aria-label="Demo search" />
                  <button className="mic" aria-label="Microphone"><IconMic size={24} /></button>
                  <button className="btn btn--primary btn--lg">Search</button>
                </div>
              </div>
              <div className="ds-demo ds-grid-bg">
                <p className="t-overline" style={{ marginBottom: 'var(--space-2)' }}>Chips, badges, tags, toggle</p>
                <div className="stack-2">
                  <div className="chips"><span className="chip">parking permit</span><span className="chip chip--white">permit</span><span className="chip chip--active">Owner, lives there</span></div>
                  <div className="row"><SourceBadge source={SRC.web} /><SourceBadge source={SRC.kb} /><SourceBadge source={SRC.gis} /><SourceBadge source={SRC.teams} /><SourceBadge source={SRC.ext} /></div>
                  <div className="row"><span className="tag">Parking</span><span className="tag tag--warn">Not verified</span><span className="tag tag--hint">most looked at next</span><span className="tag tag--outline">municipality word</span></div>
                  <Segmented label="demo" value={mode} onChange={setMode} options={[{ value: 'simple', label: 'Simpler' }, { value: 'official', label: 'Official wording' }]} />
                </div>
              </div>
              <div className="ds-demo ds-grid-bg">
                <p className="t-overline" style={{ marginBottom: 'var(--space-2)' }}>Cards & lists (hover me)</p>
                <div style={{ display: 'grid', gap: 'var(--space-3)', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))' }}>
                  <a className="card card--interactive" href="#demo" onClick={(e) => e.preventDefault()}>
                    <h3 className="result__title">Apply for or renew a resident parking permit</h3>
                    <div className="result__source"><SourceBadge source={SRC.web} /><span className="result__path">denhaag.nl › parkeren</span></div>
                    <p className="result__desc">Do you live in a paid parking zone?</p>
                  </a>
                  <ul className="qlist">
                    <li className="qlist__item"><a className="qlist__link" href="#demo" onClick={(e) => e.preventDefault()}><span className="qlist__text qlist__q">Can a second car get a parking permit?</span><IconChevron className="chev" /></a></li>
                  </ul>
                </div>
              </div>
              <div className="ds-demo ds-grid-bg">
                <p className="t-overline" style={{ marginBottom: 'var(--space-2)' }}>Callouts</p>
                <div className="stack-2">
                  <div className="callout callout--warning callout--strip"><span className="callout__label">SEARCHED AS</span><span>“car sticker for my street” → parkeervergunning</span></div>
                  <div className="callout"><p className="callout__title">This rule changed on 1 January 2026</p><p>Before that date a second permit was given directly.</p></div>
                </div>
              </div>
            </div>
          </section>

          <section className="ds-section">
            <h2 className="t-title">Motion</h2>
            <table className="ds-table" style={{ marginTop: 'var(--space-3)' }}>
              <thead><tr><th>Pattern</th><th>Spec</th><th>Used for</th></tr></thead>
              <tbody>
                <tr><td>Appear</td><td>opacity 0→1, y 16→0, 400ms, cubic-bezier(0.22, 1, 0.36, 1)</td><td>Page content, panels, answers</td></tr>
                <tr><td>Stagger</td><td>48ms between items (32ms for chips)</td><td>Result lists, chips, most asked</td></tr>
                <tr><td>Re-rank</td><td>Shared layout, 480ms</td><td>Results moving when the situation is narrowed</td></tr>
                <tr><td>Hover — card</td><td>lift 2px, shadow-2, border darkens, 400ms</td><td>Result cards, did-you-mean</td></tr>
                <tr><td>Hover — row</td><td>accent bar grows to full height, chevron +4px</td><td>Most asked, side panels</td></tr>
                <tr><td>Hover — link</td><td>underline draws left → right, 200ms</td><td>Text links, navigation</td></tr>
                <tr><td>Press</td><td>scale 0.98, 120ms</td><td>Buttons, chips</td></tr>
                <tr><td>Toggle</td><td>spring thumb (stiffness 520, damping 40)</td><td>Simpler / Official wording, tabs</td></tr>
                <tr><td>Reduced motion</td><td>all movement removed, fades only</td><td>prefers-reduced-motion</td></tr>
              </tbody>
            </table>
          </section>
        </div>
      </div>
    </>
  );
}
