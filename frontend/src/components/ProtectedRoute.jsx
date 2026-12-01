import React, { useEffect } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

/**
 * Protege rutas que requieren rol 'admin'.
 * Si no hay sesión -> /login. Si hay sesión pero no es admin -> /.
 */
const ProtectedRoute = ({ children }) => {
  const { isAuthenticated, isAdmin, loading, sessionChecked, ensureSession } = useAuth();
  const location = useLocation();

  useEffect(() => {
    ensureSession();
  }, [ensureSession]);

  if (loading || !sessionChecked) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8F9FB]">
        <div className="w-8 h-8 border-4 border-[#364B5D] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (!isAdmin) {
    return <Navigate to="/" replace />;
  }

  return children;
};

export default ProtectedRoute;
