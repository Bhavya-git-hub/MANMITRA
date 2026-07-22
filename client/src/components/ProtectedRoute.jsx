import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../store/auth.js';

/**
 * Gate for authenticated routes. While the boot-time refresh is in flight we
 * hold on a spinner rather than bouncing to /login (which would flash the login
 * screen on every reload for a logged-in user).
 */
export default function ProtectedRoute({ children }) {
  const status = useAuth((s) => s.status);
  const location = useLocation();

  if (status === 'loading') {
    return (
      <div className="flex justify-center py-20 text-slate-400" role="status">
        Loading…
      </div>
    );
  }
  if (status === 'anon') {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }
  return children;
}
