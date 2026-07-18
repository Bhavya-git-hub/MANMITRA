import { Screening } from '../models/Screening.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { INSTRUMENTS, getInstrument, scoreScreening } from '../services/screening/instruments.js';
import { buildEscalation } from '../services/safety/helplines.js';

/** GET /api/screening/instruments — list available tools (questions + options). */
export const listInstruments = asyncHandler(async (req, res) => {
  const instruments = Object.keys(INSTRUMENTS).map((t) => getInstrument(t));
  res.json({ instruments });
});

/** GET /api/screening/instruments/:tool — one instrument's full question set. */
export const getInstrumentByTool = asyncHandler(async (req, res) => {
  const instrument = getInstrument(req.params.tool);
  if (!instrument) throw ApiError.notFound('Unknown screening tool');
  res.json({ instrument });
});

/**
 * POST /api/screening — submit answers, score them, persist, and return the
 * result. Requires a logged-in student (history is tied to the account).
 * If the self-harm item is flagged, we attach crisis escalation content.
 */
export const submitScreening = asyncHandler(async (req, res) => {
  const { tool, answers } = req.body;

  let result;
  try {
    result = scoreScreening(tool, answers);
  } catch (err) {
    if (err.message === 'INVALID_LENGTH') {
      throw ApiError.badRequest(`Wrong number of answers for ${tool}`);
    }
    if (err.message === 'INVALID_VALUE') {
      throw ApiError.badRequest('An answer is out of the allowed range');
    }
    throw err;
  }

  const doc = await Screening.create({
    user: req.user._id,
    tool,
    answers,
    score: result.score,
    severity: result.severity,
    flaggedRisk: result.flaggedRisk,
  });

  res.status(201).json({
    result: {
      id: doc._id,
      tool,
      score: result.score,
      maxScore: result.maxScore,
      severity: result.severity,
      advice: result.advice,
      flaggedRisk: result.flaggedRisk,
    },
    // Self-harm item answered above zero → surface helplines immediately.
    escalation: result.flaggedRisk ? buildEscalation('high') : null,
  });
});

/** GET /api/screening/history — the student's past results (newest first). */
export const getHistory = asyncHandler(async (req, res) => {
  const history = await Screening.find({ user: req.user._id })
    .select('tool score severity flaggedRisk createdAt')
    .sort({ createdAt: -1 })
    .limit(100)
    .lean();
  res.json({ history });
});
