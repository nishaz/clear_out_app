import React, { useState } from 'react';
import Navigation from '../components/Navigation';
import ManageListings from '../components/AdminComponents/ManageListings/ManageListings';
import ManageSuspension from '../components/AdminComponents/ManageSuspension/ManageSuspension';
import BanUser from '../components/AdminComponents/BanUser/BanUser';
import '../pages/AdminFunctions.css';

const AdminFunctions = ({ onLogout, onNavigate, user }) => {
  const [activeTab, setActiveTab] = useState('listings');

  console.log('AdminFunctions loaded with user:', user);

  return (
    <div className="admin-page">
      <Navigation 
        activeTab="admin" 
        onNavigate={onNavigate}
        onLogout={onLogout}
        user={user}
      />
      
      <div className="admin-content-wrapper">
        <div className="admin-sidebar">
          <h2 className="admin-sidebar-title">Admin Panel</h2>
          <div className="user-display">
            <p>Logged in as: <strong>{user?.email}</strong></p>
            <p>Role: <strong>{user?.role}</strong></p>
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





/*
import React, { useState } from 'react';
import Navigation from '../components/Navigation';
import ManageListings from '../components/AdminComponents/ManageListings/ManageListings';
import ManageSuspension from '../components/AdminComponents/ManageSuspension/ManageSuspension';
import BanUser from '../components/AdminComponents/BanUser/BanUser';
import '../pages/AdminFunctions.css';

const AdminFunctions = (user) => {
  const [activeTab, setActiveTab] = useState('listings');

  const handleNavigation = (tabId) => {
    console.log('Navigate to:', tabId);
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    window.location.href = '/login';
  };

  return (
    <div className="admin-page">
      <Navigation 
        activeTab="admin" 
        onNavigate={handleNavigation}
        onLogout={handleLogout}
        user={user}
      />
      
      <div className="admin-content-wrapper">
        <div className="admin-sidebar">
          <h2 className="admin-sidebar-title">Admin Panel</h2>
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

*/