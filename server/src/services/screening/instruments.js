/**
 * Standardised self-assessment instruments. Definitions + scoring live here so
 * the controller stays thin and the client can render questions from one source.
 *
 * These are validated public-domain screening tools. Scoring and severity bands
 * follow the published cut-offs. Screening is NOT a diagnosis — every result is
 * paired with a recommendation to seek appropriate support.
 */

// Shared 0–3 Likert scale used by PHQ-9 and GAD-7.
const FREQ_OPTIONS = [
  { value: 0, label: 'Not at all' },
  { value: 1, label: 'Several days' },
  { value: 2, label: 'More than half the days' },
  { value: 3, label: 'Nearly every day' },
];

export const INSTRUMENTS = {
  PHQ9: {
    tool: 'PHQ9',
    name: 'PHQ-9 (Depression)',
    description: 'Over the last 2 weeks, how often have you been bothered by the following?',
    options: FREQ_OPTIONS,
    min: 0,
    max: 27,
    // Item index 8 (the 9th question) screens for self-harm — drives escalation.
    riskItemIndex: 8,
    questions: [
      'Little interest or pleasure in doing things',
      'Feeling down, depressed, or hopeless',
      'Trouble falling or staying asleep, or sleeping too much',
      'Feeling tired or having little energy',
      'Poor appetite or overeating',
      'Feeling bad about yourself — or that you are a failure or have let yourself or your family down',
      'Trouble concentrating on things, such as reading or watching TV',
      'Moving or speaking so slowly that others noticed — or being restless and fidgety',
      'Thoughts that you would be better off dead, or of hurting yourself in some way',
    ],
    bands: [
      { max: 4, severity: 'Minimal', advice: 'Your responses suggest minimal symptoms. Keep up self-care and check in again if things change.' },
      { max: 9, severity: 'Mild', advice: 'Mild symptoms. Try the coping resources in the hub and consider talking to someone you trust.' },
      { max: 14, severity: 'Moderate', advice: 'Moderate symptoms. Consider booking a session with a campus counsellor to talk things through.' },
      { max: 19, severity: 'Moderately severe', advice: 'Moderately severe symptoms. We strongly encourage booking a counsellor and reaching out for support.' },
      { max: 27, severity: 'Severe', advice: 'Severe symptoms. Please reach out for professional support soon — you deserve help and it is available.' },
    ],
  },

  GAD7: {
    tool: 'GAD7',
    name: 'GAD-7 (Anxiety)',
    description: 'Over the last 2 weeks, how often have you been bothered by the following?',
    options: FREQ_OPTIONS,
    min: 0,
    max: 21,
    riskItemIndex: null,
    questions: [
      'Feeling nervous, anxious, or on edge',
      'Not being able to stop or control worrying',
      'Worrying too much about different things',
      'Trouble relaxing',
      'Being so restless that it is hard to sit still',
      'Becoming easily annoyed or irritable',
      'Feeling afraid, as if something awful might happen',
    ],
    bands: [
      { max: 4, severity: 'Minimal', advice: 'Minimal anxiety. Keep practising the relaxation techniques you find helpful.' },
      { max: 9, severity: 'Mild', advice: 'Mild anxiety. Breathing and grounding exercises in the hub may help.' },
      { max: 14, severity: 'Moderate', advice: 'Moderate anxiety. Consider talking to a counsellor about what is worrying you.' },
      { max: 21, severity: 'Severe', advice: 'Severe anxiety. We encourage booking a counsellor and using the support resources soon.' },
    ],
  },

  GHQ12: {
    tool: 'GHQ12',
    name: 'GHQ-12 (General wellbeing)',
    description: 'We would like to know how your health has been over the past few weeks.',
    // GHQ bimodal 0-0-1-1 scoring: the two "worse-than-usual" options score 1.
    options: [
      { value: 0, label: 'Better than usual' },
      { value: 0, label: 'Same as usual' },
      { value: 1, label: 'Less than usual' },
      { value: 1, label: 'Much less than usual' },
    ],
    min: 0,
    max: 12,
    riskItemIndex: null,
    questions: [
      'Been able to concentrate on what you are doing',
      'Lost much sleep over worry',
      'Felt that you are playing a useful part in things',
      'Felt capable of making decisions about things',
      'Felt constantly under strain',
      'Felt you could not overcome your difficulties',
      'Been able to enjoy your normal day-to-day activities',
      'Been able to face up to your problems',
      'Been feeling unhappy and depressed',
      'Been losing confidence in yourself',
      'Been thinking of yourself as a worthless person',
      'Been feeling reasonably happy, all things considered',
    ],
    bands: [
      { max: 2, severity: 'Low distress', advice: 'Low psychological distress. Keep looking after your wellbeing.' },
      { max: 5, severity: 'Some distress', advice: 'Some distress. The resource hub and a chat with Mitra may help.' },
      { max: 12, severity: 'High distress', advice: 'Higher distress. Please consider reaching out to a counsellor for support.' },
    ],
  },
};

export const SCREENING_TOOLS = Object.keys(INSTRUMENTS);

/**
 * Score a set of answers for a tool.
 * @returns {{ score, severity, advice, flaggedRisk, maxScore }}
 * @throws  {Error} 'INVALID_LENGTH' | 'INVALID_VALUE' if answers don't fit the tool.
 */
export function scoreScreening(tool, answers) {
  const inst = INSTRUMENTS[tool];
  if (!inst) throw new Error('UNKNOWN_TOOL');

  if (!Array.isArray(answers) || answers.length !== inst.questions.length) {
    throw new Error('INVALID_LENGTH');
  }

  const maxPerItem = Math.max(...inst.options.map((o) => o.value));
  for (const a of answers) {
    if (!Number.isInteger(a) || a < 0 || a > maxPerItem) throw new Error('INVALID_VALUE');
  }

  const score = answers.reduce((sum, a) => sum + a, 0);
  const band = inst.bands.find((b) => score <= b.max) ?? inst.bands.at(-1);

  // Flag when the dedicated self-harm item (PHQ-9 Q9) is answered above zero.
  const flaggedRisk = inst.riskItemIndex != null && answers[inst.riskItemIndex] > 0;

  return { score, severity: band.severity, advice: band.advice, flaggedRisk, maxScore: inst.max };
}

/** Public-safe instrument (questions + options), without scoring internals. */
export function getInstrument(tool) {
  const inst = INSTRUMENTS[tool];
  if (!inst) return null;
  const { bands, riskItemIndex, ...pub } = inst;
  return pub;
}
