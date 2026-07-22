import { useState } from 'react';
import { getSos } from '../lib/api.js';

// Hard-coded fallback so the crisis surface still works fully offline / if the
// API is unreachable — a network failure must never leave a student with nothing.
const FALLBACK = {
  message: 'You are not alone. These lines are free, confidential, and open 24×7.',
  helplines: [
    { name: 'Tele-MANAS (Govt. of India)', phone: '14416', hours: '24×7' },
    { name: 'KIRAN Mental Health Helpline', phone: '1800-599-0019', hours: '24×7' },
  ],
  disclaimer:
    'MannMitra is a supportive tool, not a substitute for professional or emergency care. If you are in immediate danger, call your local emergency number.',
};

/**
 * Always-available crisis button. No auth, no LLM — one tap surfaces real
 * helplines. Fetches the live list from /api/sos but degrades to a baked-in
 * list so it can never fail closed.
 */
export default function SosButton() {
  const [open, setOpen] = useState(false);
  const [data, setData] = useState(null);

  async function show() {
    setOpen(true);
    try {
      setData(await getSos());
    } catch {
      setData(FALLBACK);
    }
  }

  const content = data || FALLBACK;

  return (
    <>
      <button
        onClick={show}
        className="fixed bottom-5 right-5 z-40 rounded-full bg-red-600 px-5 py-3 font-bold text-white shadow-lg transition hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-400 focus:ring-offset-2"
        aria-label="Get urgent help"
      >
        Need help now
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-4 sm:items-center"
          role="dialog"
          aria-modal="true"
          aria-label="Crisis helplines"
          onClick={() => setOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-lg font-bold text-slate-900">You’re not alone</h2>
            <p className="mt-1 text-sm text-slate-600">{content.message}</p>

            <ul className="mt-4 space-y-2">
              {content.helplines.map((h) => (
                <li key={h.name} className="rounded-lg border border-slate-200 p-3">
                  <div className="font-semibold text-slate-900">{h.name}</div>
                  <a href={`tel:${h.phone}`} className="text-lg font-bold text-brand-700">
                    {h.phone}
                  </a>
                  {h.hours && <span className="ml-2 text-xs text-slate-500">{h.hours}</span>}
                </li>
              ))}
            </ul>

            <p className="mt-4 text-xs text-slate-400">{content.disclaimer}</p>
            <button onClick={() => setOpen(false)} className="btn-brand mt-4 w-full">
              Close
            </button>
          </div>
        </div>
      )}
    </>
  );
}
