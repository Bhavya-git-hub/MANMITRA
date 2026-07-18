import { Resource } from '../../models/Resource.js';

/**
 * Lightweight RAG retrieval. To stay zero-cost and dependency-free we use
 * MongoDB's built-in full-text index rather than an external vector DB. This
 * keeps Mitra's answers grounded in the curated resource library.
 *
 * (Swap this for cosine-similarity over `embedding` if you later add an
 * embeddings provider — the interface stays the same.)
 *
 * @returns {Promise<{context: string, sources: Array<{id, title, topic}>}>}
 */
export async function retrieveContext(query, { language = 'en', limit = 3 } = {}) {
  if (!query || query.trim().length < 3) return { context: '', sources: [] };

  let docs = [];
  try {
    docs = await Resource.find(
      { $text: { $search: query }, published: true, language },
      { score: { $meta: 'textScore' }, title: 1, topic: 1, summary: 1, body: 1 },
    )
      .sort({ score: { $meta: 'textScore' } })
      .limit(limit)
      .lean();
  } catch {
    docs = [];
  }

  // Fallback: if language-specific search finds nothing, try any language.
  if (docs.length === 0) {
    docs = await Resource.find(
      { $text: { $search: query }, published: true },
      { score: { $meta: 'textScore' }, title: 1, topic: 1, summary: 1, body: 1 },
    )
      .sort({ score: { $meta: 'textScore' } })
      .limit(limit)
      .lean()
      .catch(() => []);
  }

  const context = docs
    .map((d) => `• ${d.title}${d.topic ? ` (${d.topic})` : ''}: ${d.summary || d.body?.slice(0, 300) || ''}`)
    .join('\n');

  const sources = docs.map((d) => ({ id: String(d._id), title: d.title, topic: d.topic }));
  return { context, sources };
}
