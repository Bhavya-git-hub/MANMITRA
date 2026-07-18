import { ChatSession } from '../models/ChatSession.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { generateMitraReply } from '../services/ai/chatService.js';
import { maxRisk } from '../services/safety/crisisDetector.js';
import { HELPLINES, CAMPUS_SUPPORT, buildEscalation } from '../services/safety/helplines.js';

const HISTORY_TURNS = 10; // how many prior messages to feed the LLM for context

/**
 * Locate a session the caller is allowed to use. Logged-in students own by
 * `user`; guests own by `guestKey`. Never leak one user's chat to another.
 */
async function findOwnedSession({ sessionId, user, guestKey }) {
  if (!sessionId) return null;
  const session = await ChatSession.findById(sessionId);
  if (!session) throw ApiError.notFound('Conversation not found');

  const ownedByUser = user && session.user && String(session.user) === String(user._id);
  const ownedByGuest = !user && guestKey && session.guestKey === guestKey;
  if (!ownedByUser && !ownedByGuest) throw ApiError.forbidden('Not your conversation');
  return session;
}

/**
 * POST /api/chat — send a message to Mitra. Works for authenticated students AND
 * anonymous guests (guest mode). Returns Mitra's reply + any crisis escalation.
 */
export const sendMessage = asyncHandler(async (req, res) => {
  const { message, sessionId, guestKey } = req.body;
  const user = req.user;
  const language = req.body.language || user?.language || 'en';

  if (!user && !guestKey) {
    throw ApiError.badRequest('guestKey is required for anonymous chat');
  }

  let session = await findOwnedSession({ sessionId, user, guestKey });
  if (!session) {
    session = new ChatSession({
      user: user?._id,
      guestKey: user ? undefined : guestKey,
      title: message.slice(0, 40),
    });
  }

  const history = session.messages.slice(-HISTORY_TURNS).map((m) => ({
    role: m.role,
    content: m.content,
  }));

  const result = await generateMitraReply({ message, history, language });

  // Persist both turns; stamp the user turn with its assessed risk.
  session.messages.push({ role: 'user', content: message, risk: result.risk });
  session.messages.push({ role: 'assistant', content: result.reply });
  session.highestRisk = maxRisk(session.highestRisk, result.risk);
  if (result.escalation) session.escalated = true;
  await session.save();

  res.status(201).json({
    sessionId: session._id,
    reply: result.reply,
    risk: result.risk,
    escalation: result.escalation, // null unless a risk signal fired
    sources: result.sources,
    llmUsed: result.llmUsed,
  });
});

/** GET /api/chat/sessions — list the caller's conversations (metadata only). */
export const listSessions = asyncHandler(async (req, res) => {
  const user = req.user;
  const { guestKey } = req.query;

  const filter = user ? { user: user._id } : guestKey ? { guestKey } : null;
  if (!filter) throw ApiError.badRequest('guestKey is required for anonymous access');

  const sessions = await ChatSession.find(filter)
    .select('title topic highestRisk escalated updatedAt createdAt')
    .sort({ updatedAt: -1 })
    .limit(50)
    .lean();

  res.json({ sessions });
});

/** GET /api/chat/sessions/:id — full transcript of one owned conversation. */
export const getSession = asyncHandler(async (req, res) => {
  const session = await findOwnedSession({
    sessionId: req.params.id,
    user: req.user,
    guestKey: req.query.guestKey,
  });
  res.json({ session });
});

/**
 * GET /api/sos — always-available crisis resources. No auth, no LLM, no DB write:
 * this must work even if everything else is down.
 */
export const getSos = asyncHandler(async (req, res) => {
  res.json({
    ...buildEscalation('high'),
    helplines: HELPLINES,
    campus: CAMPUS_SUPPORT,
  });
});
