import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';

// Pages
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import PostEditor from './pages/PostEditor';

function App() {
  return (
    <AuthProvider>
      <Router>
        <Routes>
          {/* Public Auth routes */}
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          {/* Secure Admin/Editor CMS routes */}
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            }
          />
          
          <Route
            path="/editor"
            element={
              <ProtectedRoute allowedRoles={['Admin', 'Editor']}>
                <PostEditor />
              </ProtectedRoute>
            }
          />
          
          <Route
            path="/editor/:id"
            element={
              <ProtectedRoute allowedRoles={['Admin', 'Editor']}>
                <PostEditor />
              </ProtectedRoute>
            }
          />

          {/* Fallback routing */}
          {/* If users hit the base domain, they go straight to the dashboard. */}
          {/* If they are authenticated, it opens. If not, ProtectedRoute redirects them to /login. */}
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          
          {/* Wildcard 404 handler redirecting to dashboard */}
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </Router>
    </AuthProvider>
  );
}

export default App;
