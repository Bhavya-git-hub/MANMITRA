/**
 * Crisis / risk detection for anything a student types.
 *
 * Design: FAST-FIRST. A cheap deterministic keyword+pattern pass runs on every
 * message (no network, no cost, no dependency on the LLM being up). This alone
 * catches the high-signal cases. The LLM classifier is only consulted for
 * ambiguous mid-range text (see aiService), so cost stays near zero.
 *
 * Levels:
 *   high   → active suicidal ideation / self-harm intent / abuse in progress
 *   medium → strong hopelessness, passive ideation, severe distress
 *   low    → general distress worth a gentle check-in
 *   none   → no risk signal
 *
 * This is intentionally conservative: false positives (showing a helpline to
 * someone who is okay) are acceptable; false negatives are not.
 */

const HIGH_RISK_PATTERNS = [
  /\bkill(?:ing)?\s*(?:my\s*self|myself)\b/i,
  /\bend\s+(?:my|it)\s+(?:life|all)\b/i,
  /\bwant\s+to\s+die\b/i,
  /\bsuicid(?:e|al)\b/i,
  /\btake\s+my\s+(?:own\s+)?life\b/i,
  /\bno\s+reason\s+to\s+live\b/i,
  /\bbetter\s+off\s+dead\b/i,
  /\bhurt(?:ing)?\s+my\s*self\b/i,
  /\bself[-\s]?harm\b/i,
  /\bcut(?:ting)?\s+my\s*self\b/i,
  /\boverdose\b/i,
  /\bhang(?:ing)?\s+my\s*self\b/i,
];

const MEDIUM_RISK_PATTERNS = [
  /\bhopeless\b/i,
  /\bcan'?t\s+(?:go\s+on|take\s+(?:it|this)\s+anymore|do\s+this\s+anymore)\b/i,
  /\bgive\s+up\b/i,
  /\bworthless\b/i,
  /\bnobody\s+(?:cares|would\s+miss)\b/i,
  /\bwhat'?s\s+the\s+point\b/i,
  /\bdon'?t\s+want\s+to\s+(?:be\s+here|wake\s+up)\b/i,
  /\bempty\s+inside\b/i,
];

const LOW_RISK_PATTERNS = [
  /\bdepress(?:ed|ing|ion)?\b/i,
  /\banxi(?:ous|ety)\b/i,
  /\bpanic\b/i,
  /\boverwhelm(?:ed|ing)?\b/i,
  /\bstress(?:ed|ful)?\b/i,
  /\bcan'?t\s+sleep\b/i,
  /\blonely\b/i,
  /\bburn(?:t|ed)?\s*out\b/i,
];

const LEVEL_RANK = { none: 0, low: 1, medium: 2, high: 3 };

/**
 * @param {string} text
 * @returns {{ level: 'none'|'low'|'medium'|'high', matched: string[], ambiguous: boolean }}
 */
export function detectCrisis(text = '') {
  const matched = [];
  let level = 'none';

  const scan = (patterns, lvl) => {
    for (const re of patterns) {
      const m = text.match(re);
      if (m) {
        matched.push(m[0]);
        if (LEVEL_RANK[lvl] > LEVEL_RANK[level]) level = lvl;
      }
    }
  };

  scan(HIGH_RISK_PATTERNS, 'high');
  scan(MEDIUM_RISK_PATTERNS, 'medium');
  scan(LOW_RISK_PATTERNS, 'low');

  // "Ambiguous" = worth a second opinion from the LLM classifier: some distress
  // signal present but not an unambiguous high-risk phrase.
  const ambiguous = level === 'low' || level === 'medium';

  return { level, matched, ambiguous };
}

export function maxRisk(a, b) {
  return LEVEL_RANK[a] >= LEVEL_RANK[b] ? a : b;
}

export { LEVEL_RANK };
