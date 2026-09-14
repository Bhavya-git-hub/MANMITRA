import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getResource } from '../lib/api.js';

const TYPE_LABEL = { article: 'Reading', exercise: 'Exercise', audio: 'Audio', video: 'Video' };
const LANG_LABEL = { en: 'English', hi: 'हिन्दी', pa: 'ਪੰਜਾਬੀ' };

/**
 * One resource, in full.
 *
 * The body is plain text from the library, so it's rendered as paragraphs
 * rather than as HTML — content is admin-authored, but rendering it as markup
 * would make the hub an XSS surface the moment an admin account is compromised
 * or content is imported from elsewhere. Plain text can't do that.
 */
export default function ResourceDetail() {
  const { id } = useParams();
  const [resource, setResource] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    setResource(null);
    setError(null);
    getResource(id)
      .then((d) => setResource(d.resource))
      .catch((err) =>
        setError(err.status === 404 ? 'That resource no longer exists.' : err.message),
      );
  }, [id]);

  if (error) {
    return (
      <div className="mx-auto max-w-2xl">
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">
          {error}
        </p>
        <Link to="/resources" className="btn-ghost mt-4">
          ← Back to resources
        </Link>
      </div>
    );
  }

  if (!resource) return <p className="text-sm text-slate-400">Loading…</p>;

  const paragraphs = (resource.body || '').split(/\n{2,}/).filter(Boolean);

  return (
    <article className="mx-auto max-w-2xl">
      <Link to="/resources" className="text-sm text-slate-500 hover:text-slate-700">
        ← All resources
      </Link>

      <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-500">
        <span>{TYPE_LABEL[resource.type] || resource.type}</span>
        {resource.durationMin ? <span>· {resource.durationMin} min</span> : null}
        {resource.language && <span>· {LANG_LABEL[resource.language] || resource.language}</span>}
      </div>

      <h1 className="mt-1 text-2xl font-bold text-slate-900">{resource.title}</h1>
      {resource.summary && <p className="mt-2 text-slate-600">{resource.summary}</p>}

      {resource.url && (
        <a
          href={resource.url}
          target="_blank"
          rel="noopener noreferrer"
          className="btn-brand mt-4"
        >
          Open {TYPE_LABEL[resource.type]?.toLowerCase() || 'link'} ↗
        </a>
      )}

      <div className="mt-6 space-y-4">
        {paragraphs.map((p, i) => (
          <p key={i} className="whitespace-pre-wrap leading-relaxed text-slate-800">
            {p}
          </p>
        ))}
      </div>

      {resource.tags?.length > 0 && (
        <div className="mt-8 flex flex-wrap gap-2">
          {resource.tags.map((tag) => (
            <Link
              key={tag}
              to={`/resources?q=${encodeURIComponent(tag)}`}
              className="rounded-full bg-slate-100 px-2.5 py-1 text-xs text-slate-600 hover:bg-slate-200"
            >
              {tag}
            </Link>
          ))}
        </div>
      )}

      <div className="mt-10 rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="font-semibold text-slate-900">Want to talk it through?</h2>
        <p className="mt-1 text-sm text-slate-600">
          Reading only goes so far. Mitra is available any time, and campus counselling is
          confidential.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Link to="/chat" className="btn-brand">
            Talk to Mitra
          </Link>
          <Link to="/screening" className="btn-ghost">
            Take a self-check
          </Link>
        </div>
      </div>

      <p className="mt-6 text-xs text-slate-400">
        General wellbeing information — not medical advice, and not a substitute for talking to a
        professional about your own situation.
      </p>
    </article>
  );
}
