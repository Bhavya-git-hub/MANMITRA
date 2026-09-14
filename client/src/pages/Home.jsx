import { Link } from 'react-router-dom';
import { useAuth } from '../store/auth.js';

const FEATURES = [
  { title: 'Talk to Mitra', desc: 'An empathetic AI companion, available any time.', to: '/chat' },
  { title: 'Self-check', desc: 'Validated screening (PHQ-9, GAD-7, GHQ-12).', to: '/screening' },
  { title: 'Book a counsellor', desc: 'Confidential, anonymous campus sessions.', soon: true },
  { title: 'Resources', desc: 'Coping skills and psychoeducation.', to: '/resources' },
  { title: 'Peer community', desc: 'A moderated, anonymous support forum.', soon: true },
  { title: 'Mood tracker', desc: 'A private daily check-in and trends.', soon: true },
];

export default function Home() {
  const status = useAuth((s) => s.status);

  return (
    <div>
      <section className="rounded-2xl bg-gradient-to-br from-brand-600 to-brand-700 p-8 text-white sm:p-12">
        <h1 className="max-w-2xl text-3xl font-bold sm:text-4xl">
          A confidential, stigma-free space for your mind.
        </h1>
        <p className="mt-3 max-w-xl text-brand-50">
          Talk to an empathetic AI companion, screen yourself with validated tools, book a
          counsellor anonymously, and track your mood — all in one place.
        </p>
        <div className="mt-6 flex gap-3">
          {status === 'authed' ? (
            <Link to="/dashboard" className="btn bg-white text-brand-700 hover:bg-brand-50">
              Go to your dashboard
            </Link>
          ) : (
            <>
              <Link to="/register" className="btn bg-white text-brand-700 hover:bg-brand-50">
                Get started
              </Link>
              <Link to="/login" className="btn border border-white/60 text-white hover:bg-white/10">
                Log in
              </Link>
            </>
          )}
        </div>
      </section>

      <section className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {FEATURES.map((f) => {
          const inner = (
            <>
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-slate-900">{f.title}</h3>
                {f.soon && (
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-500">
                    Coming soon
                  </span>
                )}
              </div>
              <p className="mt-1 text-sm text-slate-600">{f.desc}</p>
            </>
          );
          return f.to ? (
            <Link
              key={f.title}
              to={f.to}
              className="card block transition hover:border-brand-300 hover:shadow"
            >
              {inner}
            </Link>
          ) : (
            <div key={f.title} className="card">
              {inner}
            </div>
          );
        })}
      </section>

      <p className="mt-8 text-center text-xs text-slate-400">
        MannMitra is a supportive first-aid tool, not a substitute for professional care. In an
        emergency, use the “Need help now” button.
      </p>
    </div>
  );
}
