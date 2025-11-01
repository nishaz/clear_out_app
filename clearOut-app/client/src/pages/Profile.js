import React, { useState, useEffect } from 'react';
import Navigation from '../components/Navigation';
import Button from '../components/Button';
import '../styles/Profile.css';
import { authService } from '../services/authService';

const Profile = ({ onLogout, onNavigate, user }) => {  // ADD user prop
  const [activeTab, setActiveTab] = useState('Profile');
  const [activeFilter, setActiveFilter] = useState('All');
  const [profileUser, setProfileUser] = useState(user);  // Use the user from props
  const [loading, setLoading] = useState(!user);  // Only load if user not provided

  const handleTabChange = (tabId) => {
    setActiveTab(tabId.charAt(0).toUpperCase() + tabId.slice(1));
  };

  useEffect(() => {
    // Only fetch user data if not provided via props
    if (!user) {
      const fetchUserData = async () => {
        try {
          const token = localStorage.getItem('supabase_token');
          console.log("Fetched token:", token);
          const currentUser = await authService.getCurrentUser(token);
          setProfileUser(currentUser.user);
        } catch (error) {
          console.error('Failed to fetch user:', error);
        } finally {
          setLoading(false);
        }
      };

      fetchUserData();
    } else {
      setProfileUser(user);
      setLoading(false);
    }
  }, [user]);  // Add user as dependency

  const userData = profileUser ? {
    name: profileUser.name || 'No name',
    email: profileUser.email || 'No email',
    address: profileUser.address || 'No address provided',
    stats: {
      itemsPurchased: profileUser.myOrders ? profileUser.myOrders.length : 0,
      itemsListed: profileUser.myListings ? profileUser.myListings.length : 0,
      eventsBroadcasted: profileUser.myBroadcasts ? profileUser.myBroadcasts.length : 0,
      memberSince: profileUser.created_at || 'Unknown'
    }
  } : null;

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

  // initialise states for page for data to be properly fetched before error
  if (loading) {
    return <div className="loading">Loading profile...</div>;
  }
  if (!profileUser) {
    return <div className="error">Failed to load user data</div>;
  }

  return (
    <div className="profile-page">
      <Navigation 
        activeTab={activeTab} 
        onTabChange={handleTabChange} 
        onLogout={onLogout} 
        onNavigate={onNavigate} 
        user={profileUser}  // Use profileUser here
      />

      <main className="profile-content">
        <div className="profile-layout">
          {/* Profile sidebar */}
          <div className="profile-sidebar">
            <div className="profile-info">
              <div className="profile-avatar">
              </div>
              <h2 className="profile-name">{userData.name}</h2>
              <p className="profile-email">{userData.email}</p>
              <p className="profile-email">{userData.address}</p>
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
                  <span className="stat-label">Events Broadcasted</span>
                  <span className="stat-value">{userData.stats.eventsBroadcasted}</span>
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