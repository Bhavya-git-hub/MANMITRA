import mongoose from 'mongoose';

const messageSchema = new mongoose.Schema(
  {
    role: { type: String, enum: ['user', 'assistant'], required: true },
    content: { type: String, required: true },
    // Risk assessment attached to user messages by the safety layer.
    risk: { type: String, enum: ['none', 'low', 'medium', 'high'], default: 'none' },
  },
  { timestamps: true, _id: false },
);

// A Mitra chat conversation. `topic` is a coarse label used for anonymised
// analytics (what students most need help with) — never the raw transcript.
const chatSessionSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true }, // null for guests
    guestKey: { type: String, index: true }, // random client id for anonymous sessions
    title: { type: String, default: 'New conversation' },
    messages: { type: [messageSchema], default: [] },
    topic: { type: String, index: true },
    highestRisk: { type: String, enum: ['none', 'low', 'medium', 'high'], default: 'none' },
    escalated: { type: Boolean, default: false }, // crisis flow was shown
  },
  { timestamps: true },
);

export const ChatSession = mongoose.model('ChatSession', chatSessionSchema);
