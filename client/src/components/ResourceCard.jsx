import { Link } from 'react-router-dom';

const TYPE_META = {
  article: { icon: '📖', label: 'Read' },
  exercise: { icon: '🧘', label: 'Exercise' },
  audio: { icon: '🎧', label: 'Listen' },
  video: { icon: '▶️', label: 'Watch' },
};

const LANG_LABEL = { en: 'English', hi: 'हिन्दी', pa: 'ਪੰਜਾਬੀ' };

/** One resource in the hub grid. Kept link-only — the body is read on its own page. */
export default function ResourceCard({ resource }) {
  const meta = TYPE_META[resource.type] || TYPE_META.article;

  return (
    <Link
      to={`/resources/${resource._id}`}
      className="card flex flex-col transition hover:border-brand-300 hover:shadow"
    >
      <div className="flex items-center gap-2 text-xs text-slate-500">
        <span aria-hidden="true">{meta.icon}</span>
        <span>{meta.label}</span>
        {resource.durationMin ? <span>· {resource.durationMin} min</span> : null}
        {resource.language && resource.language !== 'en' && (
          <span className="ml-auto rounded-full bg-slate-100 px-2 py-0.5">
            {LANG_LABEL[resource.language] || resource.language}
          </span>
        )}
      </div>

      <h3 className="mt-2 font-semibold text-slate-900">{resource.title}</h3>
      {resource.summary && <p className="mt-1 flex-1 text-sm text-slate-600">{resource.summary}</p>}

      {resource.topic && (
        <span className="mt-3 self-start rounded-full bg-brand-50 px-2 py-0.5 text-xs font-medium text-brand-700">
          {resource.topic.replace(/-/g, ' ')}
        </span>
      )}
    </Link>
  );
}
