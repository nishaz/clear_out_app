import React from 'react';
import './Navigation.css';

const Navigation = ({ activeTab = 'Home', onTabChange, onLogout, onNavigate }) => {
  const navigationItems = [
    { id: 'home', label: 'Home', href: '#' },
    { id: 'marketplace', label: 'Marketplace', href: '#' },
    { id: 'seller-dashboard', label: 'Seller Dashboard', href: '#' },
    { id: 'map', label: 'Map', href: '#' },
    //{ id: 'food-rescue', label: 'Food Rescue', href: '#' },
    { id: 'profile', label: 'Profile', href: '#' }
  ];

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
          <div className="brand-icon">
            
          </div>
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
