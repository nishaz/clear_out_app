import React, { useState, useEffect } from 'react';
import './Navigation.css';

const Navigation = ({ activeTab = 'Home', onTabChange, onLogout, onNavigate, user }) => {
  const [currentUser, setCurrentUser] = useState(user);

  useEffect(() => {
    if (user) {
      setCurrentUser(user);
    } else {
      // Fallback to localStorage
      try {
        const userData = localStorage.getItem('user');
        if (userData) {
          const parsed = JSON.parse(userData);
          setCurrentUser(parsed);
        }
      } catch (error) {
        console.error('Error parsing user data:', error);
      }
    }
  }, [user]);

  const navigationItems = [
    { id: 'home', label: 'Home' },
    { id: 'marketplace', label: 'Marketplace' },
    { id: 'map', label: 'Map' },
    { id: 'profile', label: 'Profile' }
  ];

  // Add admin link if user is admin 
  if (currentUser && currentUser.role === 'admin') {
    console.log('Adding Admin link to navigation for user:', currentUser.email);
    navigationItems.push({ id: 'admin', label: 'Admin' });
  }

  const handleTabClick = (tabId, event) => {
    event.preventDefault();
    console.log('Tab clicked:', tabId);
    
    if (onNavigate) {
      onNavigate(tabId);
    }
    
    if (onTabChange) {
      onTabChange(tabId);
    }
  };

  const handleLogoutClick = (event) => {
    event.preventDefault();
    if (onLogout) {
      onLogout();
    }
  };

  return (
    <header className="navigation-header">
      <div className="nav-container">
        <div className="nav-brand">
          <div className="brand-icon"></div>
          <h1 className="brand-title">ClearOut</h1>
        </div>

        <nav className="nav-menu">
          {navigationItems.map((item) => (
            <button
              key={item.id}
              className={`nav-link ${activeTab.toLowerCase() === item.id ? 'nav-link-active' : ''}`}
              onClick={(e) => handleTabClick(item.id, e)}
            >
              {item.label}
            </button>
          ))}
        </nav>

        <div className="user-info">
          <span className="user-email">{currentUser?.email}</span>
          <span className="user-role">({currentUser?.role})</span>
          <button className="logout-button" onClick={handleLogoutClick}>
            Logout
          </button>
        </div>
      </div>
    </header>
  );
};

export default Navigation;