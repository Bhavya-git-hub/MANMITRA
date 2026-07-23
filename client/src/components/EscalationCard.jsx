import HelplineList from './HelplineList.jsx';

/**
 * Crisis / support content surfaced inline whenever the backend attaches an
 * `escalation` payload to a reply. It is never collapsed or dismissible — if the
 * safety layer decided this student should see helplines, the UI doesn't hide them.
 *
 * Tone follows `escalation.level`, and that distinction matters: the detector is
 * deliberately biased toward false positives, so even a mild "stressed about
 * exams" carries a low-risk escalation. Rendering a red emergency alarm on every
 * such message would desensitise students to it and blunt the signal exactly
 * when it's real. High risk shouts; everything else offers.
 */
const TONE = {
  high: {
    wrap: 'border-2 border-red-300 bg-red-50',
    heading: 'text-red-800',
    text: 'text-red-900',
    muted: 'text-red-700/80',
    icon: '🛟',
    title: 'Support is available right now',
    live: 'assertive',
  },
  default: {
    wrap: 'border border-amber-200 bg-amber-50',
    heading: 'text-amber-900',
    text: 'text-amber-900',
    muted: 'text-amber-800/70',
    icon: '💛',
    title: 'You don’t have to carry this alone',
    live: 'polite',
  },
};

export default function EscalationCard({ escalation }) {
  if (!escalation) return null;
  const { level, message, helplines = [], campus, disclaimer } = escalation;
  const t = level === 'high' ? TONE.high : TONE.default;

  return (
    <div className={`rounded-xl p-4 ${t.wrap}`} role="alert" aria-live={t.live}>
      <h3 className={`flex items-center gap-2 font-bold ${t.heading}`}>
        <span aria-hidden="true">{t.icon}</span> {t.title}
      </h3>
      {message && <p className={`mt-1 text-sm ${t.text}`}>{message}</p>}

      <div className="mt-3">
        <HelplineList helplines={helplines} />
      </div>

      {campus && (
        <p className={`mt-3 text-sm ${t.text}`}>
          <span className="font-semibold">{campus.name}:</span> {campus.note}
        </p>
      )}
      {disclaimer && <p className={`mt-3 text-xs ${t.muted}`}>{disclaimer}</p>}
    </div>
  );
}
