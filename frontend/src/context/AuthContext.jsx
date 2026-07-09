import React, { createContext, useState, useEffect, useContext } from 'react';
import axios from 'axios';

// Create the Context object
const AuthContext = createContext(null);

// Configure Axios defaults globally.
// This is a practical choice: it ensures that HttpOnly cookies (which contain our JWT)
// are automatically included in every request the client sends to the backend.
axios.defaults.withCredentials = true;

// Define a default fallback API URL in case environmental configuration is missing.
const API_URL = '/api/auth';

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Check if user is authenticated when the application boots up.
  // This verifies cookies against the backend JWT validator immediately.
  useEffect(() => {
    const fetchCurrentUser = async () => {
      try {
        const response = await axios.get(`${API_URL}/me`);
        if (response.data && response.data.success) {
          setUser(response.data.user);
        }
      } catch (err) {
        // If a 401 occurs on boot, it just means the guest has no active session.
        // We catch it silently to prevent console error noise.
        if (err.response && err.response.status !== 401) {
          console.error('[Auth Init Error] Failed to fetch current user session:', err.message);
        }
      } finally {
        setLoading(false);
      }
    };

    fetchCurrentUser();
  }, []);

  /**
   * Login action. Saves session in cookie and sets state.
   */
  const login = async (email, password) => {
    setLoading(true);
    setError(null);
    try {
      const response = await axios.post(`${API_URL}/login`, { email, password });
      if (response.data && response.data.success) {
        setUser(response.data.user);
        return response.data.user;
      }
    } catch (err) {
      const errMsg = err.response?.data?.message || 'Login failed. Please check credentials.';
      setError(errMsg);
      throw new Error(errMsg);
    } finally {
      setLoading(false);
    }
  };

  /**
   * Registration action. Creates new user and logs them in.
   */
  const register = async (username, email, password, role = 'Viewer') => {
    setLoading(true);
    setError(null);
    try {
      const response = await axios.post(`${API_URL}/register`, {
        username,
        email,
        password,
        role,
      });
      if (response.data && response.data.success) {
        setUser(response.data.user);
        return response.data.user;
      }
    } catch (err) {
      const errMsg = err.response?.data?.message || 'Registration failed.';
      setError(errMsg);
      throw new Error(errMsg);
    } finally {
      setLoading(false);
    }
  };

  /**
   * Logout action. Destroys backend session cookie and resets local state.
   */
  const logout = async () => {
    try {
      await axios.post(`${API_URL}/logout`);
    } catch (err) {
      console.error('[Auth Error] Server logout failed:', err.message);
    } finally {
      // We always clear local session state regardless of whether the server connection
      // succeeded, ensuring the user is visually logged out.
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        error,
        login,
        register,
        logout,
        isAuthenticated: !!user,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

// Custom hook to consume the AuthContext without writing repetitive useContext boilerplate.
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be consumed inside an AuthProvider wrapper.');
  }
  return context;
};
