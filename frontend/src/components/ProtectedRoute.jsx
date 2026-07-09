import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

/**
 * Route guard component to protect private areas.
 * Checks global auth context state. 
 * If loading, shows a centered loading spinner to avoid flashes of unauthorized states.
 * If unauthorized, redirects to /login but remembers the target path in state to redirect
 * the user back there upon successful login.
 */
const ProtectedRoute = ({ children, allowedRoles }) => {
  const { user, loading, isAuthenticated } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="spinner-container" style={{ minHeight: '60vh' }}>
        <div className="spinner"></div>
      </div>
    );
  }

  if (!isAuthenticated) {
    // Save target path in router state to enable redirection post-login
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // If role checking is required for this route (e.g. Creator vs Viewer restriction)
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return (
      <div className="main-content" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
        <div className="card" style={{ maxWidth: '500px', textAlign: 'center' }}>
          <h2 style={{ color: 'var(--primary)', marginBottom: '1rem' }}>Restricted Access</h2>
          <p style={{ color: 'var(--text-secondary)', marginBottom: '1.5rem' }}>
            Your account role <strong>({user.role})</strong> does not have permission to view this page.
          </p>
          <Navigate to="/dashboard" replace />
        </div>
      </div>
    );
  }

  return children;
};

export default ProtectedRoute;
