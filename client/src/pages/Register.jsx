import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { register } from '../lib/api.js';

export default function Register() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    email: '',
    password: '',
    displayName: '',
    language: 'en',
    consent: false,
  });
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  const set = (k) => (e) =>
    setForm((f) => ({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));

  async function onSubmit(e) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      // Only send an optional displayName if one was entered.
      const payload = { ...form };
      if (!payload.displayName.trim()) delete payload.displayName;
      await register(payload);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err.message || 'Could not create your account');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-sm">
      <h1 className="text-2xl font-bold text-slate-900">Create your account</h1>
      <p className="mt-1 text-sm text-slate-600">
        You’ll appear to counsellors and peers only by an anonymous handle.
      </p>

      <form onSubmit={onSubmit} className="mt-6 space-y-4">
        {error && (
          <div className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">
            {error}
          </div>
        )}
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700" htmlFor="email">
            Email
          </label>
          <input id="email" type="email" autoComplete="email" required className="field"
            value={form.email} onChange={set('email')} />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700" htmlFor="password">
            Password
          </label>
          <input id="password" type="password" autoComplete="new-password" required className="field"
            value={form.password} onChange={set('password')} />
          <p className="mt-1 text-xs text-slate-500">
            At least 8 characters, with a letter and a number.
          </p>
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700" htmlFor="displayName">
            Display name <span className="text-slate-400">(optional, private)</span>
          </label>
          <input id="displayName" type="text" className="field"
            value={form.displayName} onChange={set('displayName')} />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700" htmlFor="language">
            Preferred language
          </label>
          <select id="language" className="field" value={form.language} onChange={set('language')}>
            <option value="en">English</option>
            <option value="hi">हिन्दी (Hindi)</option>
            <option value="pa">ਪੰਜਾਬੀ (Punjabi)</option>
          </select>
        </div>
        <label className="flex items-start gap-2 text-sm text-slate-600">
          <input type="checkbox" required className="mt-0.5" checked={form.consent} onChange={set('consent')} />
          <span>
            I accept the privacy terms and understand MannMitra is a supportive tool, not a
            substitute for professional or emergency care.
          </span>
        </label>
        <button type="submit" className="btn-brand w-full" disabled={busy}>
          {busy ? 'Creating…' : 'Create account'}
        </button>
      </form>

      <p className="mt-4 text-center text-sm text-slate-600">
        Already have an account?{' '}
        <Link to="/login" className="font-semibold text-brand-700">
          Log in
        </Link>
      </p>
    </div>
  );
}
