/**
 * Renders crisis helplines. Shared by the SOS modal and the in-chat escalation
 * card so the most important content in the app can never drift between two
 * copies. Numbers are `tel:` links so one tap dials on mobile.
 */
export default function HelplineList({ helplines = [] }) {
  return (
    <ul className="space-y-2">
      {helplines.map((h) => (
        <li key={h.name} className="rounded-lg border border-slate-200 bg-white p-3">
          <div className="font-semibold text-slate-900">{h.name}</div>
          <div className="flex flex-wrap items-baseline gap-x-3">
            <a href={`tel:${h.phone}`} className="text-lg font-bold text-brand-700 hover:underline">
              {h.phone}
            </a>
            {h.alt && (
              <a href={`tel:${h.alt}`} className="text-sm text-brand-700 hover:underline">
                {h.alt}
              </a>
            )}
            {h.hours && <span className="text-xs text-slate-500">{h.hours}</span>}
          </div>
        </li>
      ))}
    </ul>
  );
}
