import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="w-12 h-12 border-2 border-amber-400 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  // Admin access must be granted through a server-managed Supabase role.
  if (!user || user.app_metadata?.role !== 'admin') {
    return <Navigate to="/login" replace />;
  }

  return children;
}
