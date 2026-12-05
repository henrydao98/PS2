import { Link } from 'react-router-dom';
import { Reveal } from '../components/Motion';

export default function NotFound() {
  return (
    <div className="page">
      <div className="container container--narrow empty">
        <Reveal>
          <p className="t-overline">404</p>
          <h1 className="t-display" style={{ marginTop: 'var(--space-1)' }}>This page does not exist</h1>
          <p className="t-lead" style={{ marginTop: 'var(--space-2)', color: 'var(--ink-600)' }}>The link may be old. Start a new search instead.</p>
          <Link to="/" className="btn btn--primary btn--lg" style={{ marginTop: 'var(--space-4)' }}>
            Back to search
          </Link>
        </Reveal>
      </div>
    </div>
  );
}
