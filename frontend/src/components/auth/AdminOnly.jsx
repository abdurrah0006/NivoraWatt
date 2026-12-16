import { useAuth } from '../../context/AuthContext.jsx';

export function AdminOnly({ children, fallback = null }) {
  const { isAdmin, loading } = useAuth();
  return !loading && isAdmin ? children : fallback;
}
