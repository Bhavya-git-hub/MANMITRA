import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { listResources, listResourceTopics } from '../lib/api.js';
import ResourceCard from '../components/ResourceCard.jsx';

const TYPES = [
  { value: '', label: 'All formats' },
  { value: 'article', label: 'Reading' },
  { value: 'exercise', label: 'Exercise' },
  { value: 'audio', label: 'Audio' },
  { value: 'video', label: 'Video' },
];

const LANGUAGES = [
  { value: '', label: 'All languages' },
  { value: 'en', label: 'English' },
  { value: 'hi', label: 'हिन्दी' },
  { value: 'pa', label: 'ਪੰਜਾਬੀ' },
];

const PAGE_SIZE = 9;

/**
 * The psychoeducational library — deliberately public, since there is no good
 * reason to put coping skills behind a signup form.
 *
 * Filter state lives in the URL, not component state: a search someone found
 * useful is then shareable, survives a reload, and the browser's back button
 * steps through filters instead of leaving the page.
 */
export default function Resources() {
  const [params, setParams] = useSearchParams();
  const q = params.get('q') || '';
  const topic = params.get('topic') || '';
  const type = params.get('type') || '';
  const language = params.get('language') || '';
  const page = Number(params.get('page') || 1);

  // The text box is uncontrolled by the URL while typing, then debounced into
  // it — otherwise every keystroke would push a history entry and refire a search.
  const [draft, setDraft] = useState(q);
  const [topics, setTopics] = useState([]);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    listResourceTopics()
      .then((d) => setTopics(d.topics))
      .catch(() => setTopics([])); // filters degrade to "All topics", not an error
  }, []);

  // Keep the box in sync when the URL changes from somewhere else (back button).
  useEffect(() => setDraft(q), [q]);

  useEffect(() => {
    if (draft === q) return; // includes first render and back-button syncs
    const t = setTimeout(() => update({ q: draft || null, page: null }), 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draft]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    listResources({ q, topic, type, language, page, limit: PAGE_SIZE })
      .then((d) => !cancelled && setData(d))
      .catch((err) => !cancelled && setError(err.message || 'Could not load the library.'))
      .finally(() => !cancelled && setLoading(false));
    // Ignore a response that arrived after the filters moved on.
    return () => {
      cancelled = true;
    };
  }, [q, topic, type, language, page]);

  /** Merge a filter change into the URL; null clears a key. Any change resets paging. */
  function update(patch) {
    const next = new URLSearchParams(params);
    for (const [k, v] of Object.entries(patch)) {
      if (v === null || v === '') next.delete(k);
      else next.set(k, v);
    }
    setParams(next, { replace: true });
  }

  const resources = data?.resources ?? [];
  const pagination = data?.pagination;
  const filtered = Boolean(q || topic || type || language);

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-900">Resources</h1>
      <p className="mt-1 max-w-2xl text-sm text-slate-600">
        Coping skills, explanations, and practical exercises — written to be read on a bad day.
        Nothing here needs an account.
      </p>

      {/* Search + format/language filters */}
      <div className="mt-6 flex flex-wrap gap-2">
        <input
          type="search"
          className="field flex-1 sm:min-w-[16rem]"
          placeholder="Search — try “can’t sleep”, “panic”, “exams”…"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          aria-label="Search resources"
        />
        <select
          className="field w-auto"
          value={type}
          onChange={(e) => update({ type: e.target.value || null, page: null })}
          aria-label="Filter by format"
        >
          {TYPES.map((t) => (
            <option key={t.value} value={t.value}>
              {t.label}
            </option>
          ))}
        </select>
        <select
          className="field w-auto"
          value={language}
          onChange={(e) => update({ language: e.target.value || null, page: null })}
          aria-label="Filter by language"
        >
          {LANGUAGES.map((l) => (
            <option key={l.value} value={l.value}>
              {l.label}
            </option>
          ))}
        </select>
      </div>

      {/* Topic chips come from the API, so we never offer a topic with no content. */}
      {topics.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-2">
          <button
            onClick={() => update({ topic: null, page: null })}
            className={`rounded-full px-3 py-1 text-xs font-medium ring-1 transition ${
              topic
                ? 'bg-white text-slate-600 ring-slate-200 hover:bg-slate-50'
                : 'bg-brand-600 text-white ring-brand-600'
            }`}
          >
            All topics
          </button>
          {topics.map((t) => (
            <button
              key={t.topic}
              onClick={() => update({ topic: t.topic === topic ? null : t.topic, page: null })}
              className={`rounded-full px-3 py-1 text-xs font-medium ring-1 transition ${
                t.topic === topic
                  ? 'bg-brand-600 text-white ring-brand-600'
                  : 'bg-white text-slate-600 ring-slate-200 hover:bg-slate-50'
              }`}
            >
              {t.topic.replace(/-/g, ' ')} <span className="opacity-60">{t.count}</span>
            </button>
          ))}
        </div>
      )}

      {error && (
        <p className="mt-6 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">
          {error}
        </p>
      )}

      <div className="mt-6" aria-live="polite" aria-busy={loading}>
        {loading && <p className="text-sm text-slate-400">Searching…</p>}

        {!loading && resources.length === 0 && !error && (
          <div className="card text-center">
            <p className="text-sm text-slate-600">
              {filtered
                ? 'Nothing matched that.'
                : 'The library is empty — run `npm run seed` to load the starter content.'}
            </p>
            {filtered && (
              <button
                onClick={() => setParams(new URLSearchParams(), { replace: true })}
                className="btn-ghost mt-3"
              >
                Clear filters
              </button>
            )}
            <p className="mt-3 text-xs text-slate-500">
              You can also just{' '}
              <Link to="/chat" className="font-semibold text-brand-700">
                ask Mitra
              </Link>
              .
            </p>
          </div>
        )}

        {!loading && resources.length > 0 && (
          <>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {resources.map((r) => (
                <ResourceCard key={r._id} resource={r} />
              ))}
            </div>

            {pagination?.pages > 1 && (
              <div className="mt-6 flex items-center justify-center gap-3">
                <button
                  className="btn-ghost"
                  disabled={page <= 1}
                  onClick={() => update({ page: page - 1 })}
                >
                  ← Previous
                </button>
                <span className="text-sm text-slate-500">
                  Page {pagination.page} of {pagination.pages}
                </span>
                <button
                  className="btn-ghost"
                  disabled={page >= pagination.pages}
                  onClick={() => update({ page: page + 1 })}
                >
                  Next →
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
