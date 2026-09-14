import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useAuth } from '../store/auth.js';
import { getInstrument, submitScreening } from '../lib/api.js';
import EscalationCard from '../components/EscalationCard.jsx';
import SeverityBadge from '../components/SeverityBadge.jsx';

/**
 * Take one screening instrument.
 *
 * Note on state: we track the *option index* chosen per question, never the
 * option's value. GHQ-12 uses bimodal 0-0-1-1 scoring, so two different options
 * share the value 0 — keying the radio group on value would make picking
 * "Better than usual" light up "Same as usual" too. Values are derived from the
 * indices only at submit time.
 */
export default function ScreeningTool() {
  const { tool } = useParams();
  const status = useAuth((s) => s.status);
  const isAuthed = status === 'authed';

  const [instrument, setInstrument] = useState(null);
  const [selected, setSelected] = useState([]);
  const [result, setResult] = useState(null);
  const [escalation, setEscalation] = useState(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const resultRef = useRef(null);

  useEffect(() => {
    setInstrument(null);
    setResult(null);
    setEscalation(null);
    setError(null);
    getInstrument(tool)
      .then((d) => {
        setInstrument(d.instrument);
        setSelected(Array(d.instrument.questions.length).fill(null));
      })
      .catch((err) => setError(err.message || 'That screening could not be loaded.'));
  }, [tool]);

  const answeredCount = useMemo(() => selected.filter((s) => s !== null).length, [selected]);
  const complete = instrument && answeredCount === instrument.questions.length;

  function choose(qIndex, optIndex) {
    setSelected((prev) => {
      const next = [...prev];
      next[qIndex] = optIndex;
      return next;
    });
  }

  async function onSubmit(e) {
    e.preventDefault();
    if (!complete || busy) return;
    setError(null);
    setBusy(true);
    try {
      const answers = selected.map((optIndex) => instrument.options[optIndex].value);
      const data = await submitScreening(instrument.tool, answers);
      setResult(data.result);
      setEscalation(data.escalation);
      // Move focus to the result so a screen reader announces it instead of
      // leaving the user at the bottom of a form that just vanished.
      requestAnimationFrame(() => resultRef.current?.focus());
    } catch (err) {
      setError(err.message || 'Could not score your answers. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  function retake() {
    setResult(null);
    setEscalation(null);
    setSelected(Array(instrument.questions.length).fill(null));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  if (error && !instrument) {
    return (
      <div className="mx-auto max-w-2xl">
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">
          {error}
        </p>
        <Link to="/screening" className="btn-ghost mt-4">
          ← Back to self-check
        </Link>
      </div>
    );
  }

  if (!instrument) return <p className="text-sm text-slate-400">Loading…</p>;

  // --- Result view ------------------------------------------------------------
  if (result) {
    const pct = Math.round((result.score / result.maxScore) * 100);
    return (
      <div className="mx-auto max-w-2xl">
        <div className="card" tabIndex={-1} ref={resultRef} aria-labelledby="result-heading">
          <h1 id="result-heading" className="text-xl font-bold text-slate-900">
            Your {instrument.name} result
          </h1>

          <div className="mt-4 flex items-baseline gap-3">
            <span className="text-4xl font-bold text-brand-700">{result.score}</span>
            <span className="text-slate-500">out of {result.maxScore}</span>
            <span className="ml-auto">
              <SeverityBadge severity={result.severity} />
            </span>
          </div>

          <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-brand-500"
              style={{ width: `${pct}%` }}
              role="meter"
              aria-valuenow={result.score}
              aria-valuemin={0}
              aria-valuemax={result.maxScore}
              aria-label="Screening score"
            />
          </div>

          <p className="mt-4 text-sm text-slate-700">{result.advice}</p>

          <p className="mt-4 text-xs text-slate-400">
            This is a screening result, not a diagnosis. It reflects the last two weeks — how you
            feel today can be different, and it can change again.
          </p>

          <div className="mt-5 flex flex-wrap gap-2">
            <Link to="/chat" className="btn-brand">
              Talk it through with Mitra
            </Link>
            <button onClick={retake} className="btn-ghost">
              Take it again
            </button>
            <Link to="/screening" className="btn-ghost">
              All screenings
            </Link>
          </div>
        </div>

        {/* Self-harm item flagged → helplines, unconditionally and un-dismissibly. */}
        {escalation && (
          <div className="mt-4">
            <EscalationCard escalation={escalation} />
          </div>
        )}
      </div>
    );
  }

  // --- Questionnaire ----------------------------------------------------------
  return (
    <div className="mx-auto max-w-2xl">
      <Link to="/screening" className="text-sm text-slate-500 hover:text-slate-700">
        ← All screenings
      </Link>
      <h1 className="mt-2 text-2xl font-bold text-slate-900">{instrument.name}</h1>
      <p className="mt-1 text-sm text-slate-600">{instrument.description}</p>

      {!isAuthed && (
        <p className="mt-4 rounded-lg bg-brand-50 px-3 py-2 text-sm text-brand-800">
          You can read every question here. To score and save a result you’ll need an account —
          your answers are private to you.{' '}
          <Link to="/login" state={{ from: `/screening/${tool}` }} className="font-semibold underline">
            Log in
          </Link>{' '}
          or{' '}
          <Link to="/register" className="font-semibold underline">
            sign up
          </Link>
          .
        </p>
      )}

      <form onSubmit={onSubmit} className="mt-6 space-y-4">
        {instrument.questions.map((question, qi) => (
          <fieldset key={qi} className="card">
            <legend className="text-sm font-semibold text-slate-900">
              {qi + 1}. {question}
            </legend>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {instrument.options.map((opt, oi) => {
                const checked = selected[qi] === oi;
                return (
                  <label
                    key={oi}
                    className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm transition ${
                      checked
                        ? 'border-brand-500 bg-brand-50 text-brand-800'
                        : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <input
                      type="radio"
                      name={`q${qi}`}
                      className="accent-brand-600"
                      checked={checked}
                      onChange={() => choose(qi, oi)}
                    />
                    {opt.label}
                  </label>
                );
              })}
            </div>
          </fieldset>
        ))}

        {error && (
          <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">
            {error}
          </p>
        )}

        {/* Progress + submit stay reachable without scrolling back down. */}
        <div className="sticky bottom-4 flex items-center gap-3 rounded-xl border border-slate-200 bg-white/95 p-3 shadow-sm backdrop-blur">
          <div className="flex-1">
            <div className="h-2 overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-brand-500 transition-all"
                style={{ width: `${(answeredCount / instrument.questions.length) * 100}%` }}
              />
            </div>
            <p className="mt-1 text-xs text-slate-500" aria-live="polite">
              {answeredCount} of {instrument.questions.length} answered
            </p>
          </div>
          <button type="submit" className="btn-brand" disabled={!complete || busy || !isAuthed}>
            {busy ? 'Scoring…' : 'See my result'}
          </button>
        </div>
      </form>
    </div>
  );
}
