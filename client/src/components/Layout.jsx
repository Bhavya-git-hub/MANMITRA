import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../store/auth.js';
import { logout } from '../lib/api.js';
import SosButton from './SosButton.jsx';

const navItem = ({ isActive }) =>
  `rounded-lg px-3 py-2 text-sm font-medium ${
    isActive ? 'bg-brand-50 text-brand-700' : 'text-slate-600 hover:bg-slate-100'
  }`;

export default function Layout() {
  const { user, status } = useAuth();
  const navigate = useNavigate();

  async function onLogout() {
    await logout();
    navigate('/login');
  }

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
          <Link to="/" className="flex items-center gap-2 font-bold text-brand-700">
            <img src="/icon.svg" alt="" className="h-7 w-7" />
            MannMitra
          </Link>

          <nav className="flex items-center gap-1">
            <NavLink to="/" end className={navItem}>
              Home
            </NavLink>
            <NavLink to="/chat" className={navItem}>
              Chat
            </NavLink>
            <NavLink to="/screening" className={navItem}>
              Self-check
            </NavLink>
            <NavLink to="/resources" className={navItem}>
              Resources
            </NavLink>
            {status === 'authed' ? (
              <>
                <span className="ml-2 hidden text-sm text-slate-500 sm:inline">
                  {user?.anonId}
                </span>
                <button onClick={onLogout} className="btn-ghost ml-1">
                  Log out
                </button>
              </>
            ) : (
              <>
                <NavLink to="/login" className={navItem}>
                  Log in
                </NavLink>
                <Link to="/register" className="btn-brand ml-1">
                  Sign up
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-8">
        <Outlet />
      </main>

      <SosButton />
    </div>
  );
}
