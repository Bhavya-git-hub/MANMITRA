/**
 * Colour-codes a screening severity band.
 *
 * Deliberately muted: even "Severe" is amber/red-tinted rather than an alarm.
 * A questionnaire score is not an emergency — the crisis surface (EscalationCard)
 * is what shouts, and only when the safety layer actually says so. Dressing a
 * PHQ-9 band as a red alert would both frighten students and dilute the real signal.
 */
const TONE = {
  Minimal: 'bg-emerald-50 text-emerald-800 ring-emerald-200',
  'Low distress': 'bg-emerald-50 text-emerald-800 ring-emerald-200',
  Mild: 'bg-sky-50 text-sky-800 ring-sky-200',
  'Some distress': 'bg-sky-50 text-sky-800 ring-sky-200',
  Moderate: 'bg-amber-50 text-amber-900 ring-amber-200',
  'Moderately severe': 'bg-orange-50 text-orange-900 ring-orange-200',
  'High distress': 'bg-orange-50 text-orange-900 ring-orange-200',
  Severe: 'bg-rose-50 text-rose-900 ring-rose-200',
};

export default function SeverityBadge({ severity }) {
  if (!severity) return null;
  const tone = TONE[severity] || 'bg-slate-100 text-slate-700 ring-slate-200';
  return (
    <span className={`rounded-full px-3 py-1 text-xs font-semibold ring-1 ${tone}`}>
      {severity}
    </span>
  );
}
