import React, { useState, useEffect } from 'react';
import './Navigation.css';

const Navigation = ({ activeTab = 'Home', onTabChange, onLogout, onNavigate }) => {
  const [user, setUser] = useState(null);

  useEffect(() => {
    // Get user from localStorage
    const getUser = () => {
      try {
        const userData = localStorage.getItem('user');
        console.log('Raw user data from localStorage:', userData);
        if (userData) {
          const parsed = JSON.parse(userData);
          console.log('Parsed user:', parsed);
          console.log('User role:', parsed?.role);
          setUser(parsed);
        } else {
          console.log('No user data found in localStorage');
        }
      } catch (error) {
        console.error('Error parsing user data:', error);
      }
    };
    
    getUser();
  }, []);

  const navigationItems = [
    { id: 'home', label: 'Home', href: '#' },
    { id: 'marketplace', label: 'Marketplace', href: '#' },
    { id: 'map', label: 'Map', href: '#' },
    { id: 'profile', label: 'Profile', href: '#' }
  ];

  // Add admin link if user is admin
  if (user && user.role === 'admin') {
    console.log('Adding Admin link to navigation');
    navigationItems.push({ id: 'admin', label: 'Admin', href: '#' });
  }

  const handleTabClick = (tabId, event) => {
    event.preventDefault();
    if (onTabChange) {
      onTabChange(tabId);
    }
    if (onNavigate) {
      onNavigate(tabId);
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
            <a
              key={item.id}
              href={item.href}
              className={`nav-link ${activeTab.toLowerCase() === item.id ? 'nav-link-active' : ''}`}
              onClick={(e) => handleTabClick(item.id, e)}
            >
              {item.label}
            </a>
          ))}
        </nav>

        <button className="logout-button" onClick={handleLogoutClick}>
          Logout
        </button>
      </div>
    </header>
  );
};

export default Navigation;