import React, { useState, useEffect } from 'react';
import Navigation from '../components/Navigation';
import ManageListings from '../components/AdminComponents/ManageListings/ManageListings';
import ManageSuspension from '../components/AdminComponents/ManageSuspension/ManageSuspension';
import BanUser from '../components/AdminComponents/BanUser/BanUser';
import { supabase } from '../services/supabaseClient';
import '../styles/AdminFunctions.css';

const AdminFunctions = ({ onLogout, onNavigate, user }) => {
  const [activeTab, setActiveTab] = useState('listings');
  const [currentUser, setCurrentUser] = useState(user);
  const [loading, setLoading] = useState(true);
  const [accessDenied, setAccessDenied] = useState(false);
  
  const handleTabChange = (tabId) => {
    setActiveTab(tabId.charAt(0).toUpperCase() + tabId.slice(1));
  };

  useEffect(() => {
    checkAdminAccess();
  }, []);

  const checkAdminAccess = async () => {
    try {
      console.log('🔄 Checking admin access...');
      
      // If user is provided via props, check their role
      if (user) {
        setCurrentUser(user);
        
        if (user.role !== 'admin') {
          console.log('❌ User is not admin, role:', user.role);
          setAccessDenied(true);
        } else {
          console.log('✅ User is admin, granting access');
        }
        setLoading(false);
        return;
      }

      // No user prop, check from localStorage
      const userData = localStorage.getItem('user');
      if (userData) {
        const parsed = JSON.parse(userData);
        setCurrentUser(parsed);
        
        if (parsed.role !== 'admin') {
          console.log('❌ User is not admin, role:', parsed.role);
          setAccessDenied(true);
        } else {
          console.log('✅ User is admin, granting access');
        }
      } else {
        console.log('❌ No user data found');
        setAccessDenied(true);
      }
    } catch (error) {
      console.error('❌ Error checking admin access:', error);
      setAccessDenied(true);
    } finally {
      setLoading(false);
    }
  };

  const handleNavigation = (tabId) => {
    console.log('Navigate to:', tabId);
  };

  const handleLogout = () => {
    localStorage.removeItem('user');
    localStorage.removeItem('supabase_token');
    supabase.auth.signOut();
    window.location.href = '/login';
  };

  if (loading) {
    return (
      <div className="admin-page">
        <div className="loading-container">Checking admin access...</div>
      </div>
    );
  }

  if (accessDenied) {
    return (
      <div className="admin-page">
        <div className="access-denied">
          <h2>Access Denied</h2>
          <p>You need administrator privileges to access this page.</p>
          <p>Your role: {currentUser?.role || 'Not found'}</p>
          <button onClick={() => window.location.href = '/'}>
            Go to Home
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="admin-page">
      <Navigation 
        activeTab={activeTab} 
        onTabChange={handleTabChange} 
        onLogout={onLogout} 
        onNavigate={onNavigate} 
        user={user}
      />
      
      <div className="admin-content-wrapper">
        <div className="admin-sidebar">
          <h2 className="admin-sidebar-title">Admin Panel</h2>
          <div className="user-display">
            <p>Logged in as: <strong>{currentUser?.email}</strong></p>
            <p>Role: <strong>{currentUser?.role}</strong></p>
          </div>
          <nav className="admin-sidebar-nav">
            <button 
              className={`admin-nav-btn ${activeTab === 'listings' ? 'active' : ''}`}
              onClick={() => setActiveTab('listings')}
            >
              Manage Flagged Posts
            </button>
            <button 
              className={`admin-nav-btn ${activeTab === 'suspension' ? 'active' : ''}`}
              onClick={() => setActiveTab('suspension')}
            >
              Suspend Users
            </button>
            <button 
              className={`admin-nav-btn ${activeTab === 'ban' ? 'active' : ''}`}
              onClick={() => setActiveTab('ban')}
            >
              Ban Users
            </button>
          </nav>
        </div>

        <div className="admin-main-content">
          {activeTab === 'listings' && <ManageListings />}
          {activeTab === 'suspension' && <ManageSuspension />}
          {activeTab === 'ban' && <BanUser />}
        </div>
      </div>
    </div>
  );
};

export default AdminFunctions;