import { detectCrisis } from '../safety/crisisDetector.js';
import { buildEscalation } from '../safety/helplines.js';

/**
 * Auto-moderation for peer-forum content.
 *
 * Every post/comment body is run through the same deterministic crisis detector
 * the chatbot uses (fast, offline, biased toward false positives). We do NOT
 * silence a struggling student — a crisis post stays visible so peers can respond
 * — but we FLAG it so staff see it fast, and we hand the author escalation
 * content (helplines) directly. Medium risk is flagged for review without an
 * author-facing helpline nudge; low/none pass through clean.
 *
 * @param {string} text  combined title + body (or comment body)
 * @returns {{ flagged: boolean, reasons: string[], escalation: object|null }}
 */
export function moderateText(text = '') {
  const { level } = detectCrisis(text);

  if (level === 'high') {
    return { flagged: true, reasons: ['crisis'], escalation: buildEscalation('high') };
  }
  if (level === 'medium') {
    return { flagged: true, reasons: ['distress'], escalation: null };
  }
  return { flagged: false, reasons: [], escalation: null };
}
