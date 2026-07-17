import mongoose from 'mongoose';

// Standardised self-assessment results. We store the tool, the raw answers,
// the computed score, and a derived severity band so history/analytics are cheap.
export const SCREENING_TOOLS = ['PHQ9', 'GAD7', 'GHQ12'];

const screeningSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    tool: { type: String, enum: SCREENING_TOOLS, required: true },
    answers: { type: [Number], required: true }, // per-item Likert responses
    score: { type: Number, required: true },
    severity: { type: String, required: true }, // e.g. "Moderate", "Severe"
    // Was the "self-harm" item flagged? (PHQ-9 item 9) — drives escalation.
    flaggedRisk: { type: Boolean, default: false },
  },
  { timestamps: true },
);

screeningSchema.index({ user: 1, createdAt: -1 });

export const Screening = mongoose.model('Screening', screeningSchema);
