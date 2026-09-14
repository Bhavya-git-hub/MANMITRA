import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../store/auth.js';
import { listInstruments, getScreeningHistory } from '../lib/api.js';
import SeverityBadge from '../components/SeverityBadge.jsx';

/**
 * Screening hub: pick an instrument, and (when signed in) review your history.
 *
 * The instrument list is public on purpose — the server exposes it without auth
 * so a student can read exactly what they'd be asked before deciding to sign up.
 * Scoring is what needs an account, since a result is personal and persisted.
 */
export default function Screening() {
  const status = useAuth((s) => s.status);
  const isAuthed = status === 'authed';

  const [instruments, setInstruments] = useState(null);
  const [history, setHistory] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    listInstruments()
      .then((d) => setInstruments(d.instruments))
      .catch((err) => setError(err.message || 'Could not load the screenings.'));
  }, []);

  useEffect(() => {
    if (!isAuthed) return setHistory(null);
    // A non-student (counsellor/admin) gets 403 here — that's expected, not an
    // error worth shouting about, so history just stays hidden for them.
    getScreeningHistory()
      .then((d) => setHistory(d.history))
      .catch(() => setHistory([]));
  }, [isAuthed]);

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-900">Self-check</h1>
      <p className="mt-1 max-w-2xl text-sm text-slate-600">
        Validated questionnaires that help you put words to how you’ve been feeling. They take a
        couple of minutes, and only you ever see the result.
      </p>

      {error && (
        <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">
          {error}
        </p>
      )}

      {!instruments && !error && <p className="mt-6 text-sm text-slate-400">Loading…</p>}

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {instruments?.map((inst) => (
          <div key={inst.tool} className="card flex flex-col">
            <h2 className="font-semibold text-slate-900">{inst.name}</h2>
            <p className="mt-1 flex-1 text-sm text-slate-600">{inst.description}</p>
            <p className="mt-3 text-xs text-slate-500">
              {inst.questions.length} questions · about {Math.max(1, Math.round(inst.questions.length / 5))} min
            </p>
            <Link to={`/screening/${inst.tool}`} className="btn-brand mt-4 w-full">
              {isAuthed ? 'Start' : 'Read the questions'}
            </Link>
          </div>
        ))}
      </div>

      {isAuthed && history?.length > 0 && (
        <section className="mt-10">
          <h2 className="text-lg font-bold text-slate-900">Your past results</h2>
          <ul className="mt-3 space-y-2">
            {history.map((h) => (
              <li
                key={h._id || h.createdAt}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-4 py-3"
              >
                <div>
                  <span className="font-semibold text-slate-900">{h.tool}</span>
                  <span className="ml-2 text-sm text-slate-500">
                    {new Date(h.createdAt).toLocaleDateString()}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-sm text-slate-600">Score {h.score}</span>
                  <SeverityBadge severity={h.severity} />
                </div>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-slate-400">
            Scores move around — a single result is a snapshot, not a verdict. What matters is the
            direction over time.
          </p>
        </section>
      )}

      <p className="mt-10 text-xs text-slate-400">
        These tools screen for symptoms; they do not diagnose anything. A high score is a reason to
        talk to someone, not a label.
      </p>
    </div>
  );
}
