/**
 * Crisis resources shown during escalation. India-first (matching the target
 * users) with campus + international fallbacks. Keep this list reviewed and
 * accurate — it is the most important content in the whole app.
 */
export const HELPLINES = [
  {
    name: 'Tele-MANAS (Govt. of India)',
    phone: '14416',
    alt: '1-800-891-4416',
    hours: '24×7',
    languages: ['en', 'hi', '+20 Indian languages'],
  },
  {
    name: 'KIRAN Mental Health Helpline',
    phone: '1800-599-0019',
    hours: '24×7',
    languages: ['en', 'hi', '13 languages'],
  },
  {
    name: 'Vandrevala Foundation',
    phone: '1860-266-2345',
    hours: '24×7',
    languages: ['en', 'hi'],
  },
  {
    name: 'iCall (TISS)',
    phone: '9152987821',
    hours: 'Mon–Sat, 8am–10pm',
    languages: ['en', 'hi'],
  },
];

// Filled from campus config / env in a real deployment.
export const CAMPUS_SUPPORT = {
  name: 'Campus Counselling Cell',
  note: 'Book a confidential session with a campus counsellor from the Booking page.',
};

/** Standard escalation payload returned to the client whenever risk is detected. */
export function buildEscalation(level) {
  return {
    level,
    message:
      level === 'high'
        ? 'It sounds like you may be going through something very serious. You are not alone, and immediate help is available. Please reach out to one of these right now.'
        : 'It sounds like you are carrying a lot right now. Talking to someone can help — these lines are free and confidential.',
    helplines: HELPLINES,
    campus: CAMPUS_SUPPORT,
    disclaimer:
      'MannMitra is a supportive tool, not a substitute for professional or emergency care. If you are in immediate danger, call your local emergency number.',
  };
}
