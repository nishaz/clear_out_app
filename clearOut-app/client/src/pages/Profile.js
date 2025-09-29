import React, { useState } from 'react';
import Navigation from '../components/Navigation';
import Button from '../components/Button';
import '../styles/Profile.css';

const Profile = ({ onLogout, onNavigate }) => {
  const [activeTab, setActiveTab] = useState('Profile');
  const [activeFilter, setActiveFilter] = useState('All');

  const handleTabChange = (tabId) => {
    setActiveTab(tabId.charAt(0).toUpperCase() + tabId.slice(1));
  };

  // Sample user data
  const userData = {
    name: 'John Doe',
    email: 'john.doe@email.com',
    initials: 'JD',
    stats: {
      itemsPurchased: 12,
      itemsListed: 8,
      memberSince: 'Jan 2024'
    }
  };

  // Sample order history data
  const orderHistory = [
    {
      id: 1,
      itemName: 'Beef Noodles',
      seller: 'AsianHouse',
      price: 9,
      date: '2025-08-15',
      status: 'Ongoing',
      statusColor: '#F59E0B'
    },
    {
      id: 2,
      itemName: 'MacBook Pro 14-inch',
      seller: 'TechDeals NYC',
      price: 2199,
      date: '2024-01-15',
      status: 'Completed',
      statusColor: '#10B981'
    },
    {
      id: 3,
      itemName: 'MacBook Pro 16-inch',
      seller: 'TechDeals NYC',
      price: 2899,
      date: '2024-01-15',
      status: 'Cancelled',
      statusColor: '#EF4444'
    }
  ];

  const filters = ['All', 'Ongoing', 'Completed', 'Cancelled'];

  const filteredOrders = orderHistory.filter(order => {
    if (activeFilter === 'All') return true;
    return order.status === activeFilter;
  });

  const getStatusBadgeClass = (status) => {
    switch (status) {
      case 'Ongoing':
        return 'status-ongoing';
      case 'Completed':
        return 'status-completed';
      case 'Cancelled':
        return 'status-cancelled';
      default:
        return '';
    }
  };

  return (
    <div className="profile-page">
      <Navigation activeTab={activeTab} onTabChange={handleTabChange} onLogout={onLogout} onNavigate={onNavigate} />

      <main className="profile-content">
        <div className="profile-layout">
          {/* Profile sidebar */}
          <div className="profile-sidebar">
            <div className="profile-info">
              <div className="profile-avatar">
                <span className="profile-initials">{userData.initials}</span>
              </div>
              <h2 className="profile-name">{userData.name}</h2>
              <p className="profile-email">{userData.email}</p>
              <Button variant="primary" className="edit-profile-btn">
                Edit Profile
              </Button>
              
              <div className="account-stats">
                <h3 className="stats-title">Account Stats</h3>
                <div className="stat-item">
                  <span className="stat-label">Items Purchased</span>
                  <span className="stat-value">{userData.stats.itemsPurchased}</span>
                </div>
                <div className="stat-item">
                  <span className="stat-label">Items Listed</span>
                  <span className="stat-value">{userData.stats.itemsListed}</span>
                </div>
                <div className="stat-item">
                  <span className="stat-label">Member Since</span>
                  <span className="stat-value">{userData.stats.memberSince}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Activity section */}
          <div className="activity-section">
            <div className="activity-header">
              <h1 className="activity-title">My Profile</h1>
              <p className="activity-subtitle">Manage your account and view your marketplace activity</p>
            </div>

            <div className="history-container">
              <div className="history-content">
                <div className="history-header">
                  <h3 className="history-title">Purchase & Reservation History</h3>
                  <p className="history-subtitle">Track your marketplace transactions and reservations</p>
                </div>

                {/* Status filter tabs */}
                <div className="status-filters">
                  {filters.map(filter => (
                    <button
                      key={filter}
                      className={`filter-tab ${activeFilter === filter ? 'active' : ''}`}
                      onClick={() => setActiveFilter(filter)}
                    >
                      {filter}
                    </button>
                  ))}
                </div>

                {/* Order history list */}
                <div className="order-history">
                  {filteredOrders.length > 0 ? (
                    filteredOrders.map(order => (
                      <div key={order.id} className="history-item">
                        <div className="order-details">
                          <h4 className="order-title">{order.itemName}</h4>
                          <p className="order-seller">by {order.seller}</p>
                          <p className="order-price">${order.price.toLocaleString()}</p>
                        </div>
                        <div className="order-status">
                          <p className="order-date">{order.date}</p>
                          <span 
                            className={`status-badge ${getStatusBadgeClass(order.status)}`}
                            style={{ backgroundColor: order.statusColor }}
                          >
                            {order.status}
                          </span>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="no-orders">
                      <p>No orders found for the selected filter.</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default Profile;
