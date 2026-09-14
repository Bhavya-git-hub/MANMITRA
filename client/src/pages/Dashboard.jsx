import { Link } from 'react-router-dom';
import { useAuth } from '../store/auth.js';

/**
 * Authenticated landing. Tiles light up as each feature screen lands; the rest
 * stay disabled rather than linking somewhere that doesn't exist yet.
 */
const TILES = [
  { title: 'Talk to Mitra', desc: 'Start a conversation with your AI companion.', to: '/chat' },
  { title: 'Self-check', desc: 'Take a validated screening.', to: '/screening' },
  { title: 'Book a counsellor', desc: 'Find an anonymous session slot.' },
  { title: 'Mood check-in', desc: 'Log how today felt.' },
  { title: 'Peer community', desc: 'Read and share in the forum.' },
  { title: 'Resources', desc: 'Browse coping skills.', to: '/resources' },
];

export default function Dashboard() {
  const user = useAuth((s) => s.user);

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-900">
        Welcome{user?.displayName ? `, ${user.displayName}` : ''}
      </h1>
      <p className="mt-1 text-sm text-slate-600">
        You’re signed in as <span className="font-mono text-brand-700">{user?.anonId}</span> — this
        is all anyone else ever sees.
      </p>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {TILES.map((t) =>
          t.to ? (
            <Link
              key={t.title}
              to={t.to}
              className="card block text-left transition hover:border-brand-300 hover:shadow"
            >
              <h3 className="font-semibold text-slate-900">{t.title}</h3>
              <p className="mt-1 text-sm text-slate-600">{t.desc}</p>
              <span className="mt-3 inline-block text-xs font-semibold text-brand-700">Open →</span>
            </Link>
          ) : (
            <div key={t.title} className="card text-left opacity-60">
              <h3 className="font-semibold text-slate-900">{t.title}</h3>
              <p className="mt-1 text-sm text-slate-600">{t.desc}</p>
              <span className="mt-3 inline-block text-xs text-slate-400">Coming soon</span>
            </div>
          ),
        )}
      </div>
    </div>
  );
}
