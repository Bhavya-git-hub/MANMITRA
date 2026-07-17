import mongoose from 'mongoose';

export const RESOURCE_TYPES = ['article', 'audio', 'video', 'exercise'];

// Psychoeducational content. `embedding` powers lightweight RAG for the chatbot;
// `body` is the retrievable text snippet grounding Mitra's answers.
const resourceSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    type: { type: String, enum: RESOURCE_TYPES, default: 'article' },
    topic: { type: String, index: true }, // anxiety | depression | sleep | stress | ...
    language: { type: String, default: 'en', index: true },
    summary: { type: String, maxlength: 400 },
    body: { type: String }, // article text OR transcript/description
    url: { type: String }, // external link for audio/video
    durationMin: { type: Number },
    tags: [{ type: String }],
    published: { type: Boolean, default: true, index: true },
    // Optional precomputed embedding for RAG retrieval (cosine similarity).
    embedding: { type: [Number], select: false },
  },
  { timestamps: true },
);

resourceSchema.index({ title: 'text', summary: 'text', body: 'text', tags: 'text' });

export const Resource = mongoose.model('Resource', resourceSchema);
