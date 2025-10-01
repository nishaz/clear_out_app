import React, { useState, useEffect } from 'react';
import { authService } from '../services/authService';

const ProtectedRoute = ({ children }) => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    const token = localStorage.getItem('supabase_token');
    
    if (!token) {
      setLoading(false);
      return;
    }

    try {
      const { user } = await authService.getCurrentUser(token);
      setIsAuthenticated(true);
    } catch (error) {
      // Token is invalid, clear storage
      authService.logout();
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="loading-container">
        <div>Loading...</div>
      </div>
    );
  }

  if (!isAuthenticated) {
    // Redirect to login or show login page
    window.location.href = '/login';
    return null;
  }

  return children;
};

export default ProtectedRoute;