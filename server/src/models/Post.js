import mongoose from 'mongoose';

const commentSchema = new mongoose.Schema(
  {
    author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    authorAnon: { type: String, required: true }, // snapshot of anonId at post time
    body: { type: String, required: true, maxlength: 4000 },
    flagged: { type: Boolean, default: false }, // auto/report flag for moderation
    hidden: { type: Boolean, default: false },
  },
  { timestamps: true },
);

// Moderated peer-support forum post. Authors are shown by anonId only.
const postSchema = new mongoose.Schema(
  {
    author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    authorAnon: { type: String, required: true },
    title: { type: String, required: true, trim: true, maxlength: 160 },
    body: { type: String, required: true, maxlength: 8000 },
    topic: { type: String, index: true },
    upvotes: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    comments: [commentSchema],

    // Moderation state.
    flagged: { type: Boolean, default: false, index: true },
    flagReasons: [{ type: String }], // e.g. "crisis", "reported", "abuse"
    hidden: { type: Boolean, default: false, index: true },
  },
  { timestamps: true },
);

postSchema.index({ createdAt: -1 });
// Full-text search over the forum (title weighted above body).
postSchema.index({ title: 'text', body: 'text' }, { weights: { title: 3, body: 1 } });

export const POST_TOPICS = ['stress', 'anxiety', 'academics', 'relationships', 'sleep', 'general'];

export const Post = mongoose.model('Post', postSchema);
