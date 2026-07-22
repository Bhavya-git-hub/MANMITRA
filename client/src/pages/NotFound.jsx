import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="py-20 text-center">
      <p className="text-5xl font-bold text-brand-600">404</p>
      <h1 className="mt-2 text-xl font-semibold text-slate-900">Page not found</h1>
      <p className="mt-1 text-sm text-slate-600">The page you’re looking for doesn’t exist.</p>
      <Link to="/" className="btn-brand mt-6">
        Back home
      </Link>
    </div>
  );
}
