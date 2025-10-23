import React, { useState, useEffect } from 'react';
import { authService } from '../services/authService';

const ProtectedRoute = ({ children, requireAdmin = false }) => {
  const [authState, setAuthState] = useState({
    isAuthenticated: false,
    isAdmin: false,
    loading: true
  });

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    const token = localStorage.getItem('supabase_token');
    
    if (!token) {
      setAuthState({ isAuthenticated: false, isAdmin: false, loading: false });
      return;
    }

    try {
      const { user } = await authService.getCurrentUser(token);
      setAuthState({ 
        isAuthenticated: true, 
        isAdmin: user.role === 'admin', 
        loading: false 
      });
    } catch (error) {
      console.error('Auth check failed:', error);
      authService.logout();
      setAuthState({ isAuthenticated: false, isAdmin: false, loading: false });
    }
  };

  const { isAuthenticated, isAdmin, loading } = authState;

  if (loading) {
    return (
      <div className="loading-container">
        <div>Loading...</div>
      </div>
    );
  }

  if (!isAuthenticated) {
    window.location.href = '/login';
    return null;
  }

  if (requireAdmin && !isAdmin) {
    return (
      <div className="access-denied">
        <h2>Access Denied</h2>
        <p>You need administrator privileges to access this page.</p>
      </div>
    );
  }

  return children;
};

export default ProtectedRoute;