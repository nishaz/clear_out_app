import React, { useState, useEffect } from 'react';
import Navigation from '../components/Navigation';
import { broadcastService } from '../services/broadcastService';
import '../styles/Dashboard.css';
import '../styles/BroadcastsSection.css';
import '../styles/RecyclingStats.css';

const Dashboard = ({ onLogout, onNavigate, onShowCreateBroadcast, user, onEditBroadcast }) => { 
  const [activeTab, setActiveTab] = useState('Home');
  const [broadcastView, setBroadcastView] = useState('all');
  const [broadcasts, setBroadcasts] = useState([]);
  const [myBroadcasts, setMyBroadcasts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [currentUserId, setCurrentUserId] = useState(null);

  const isAdmin = (() => {
    if (user && user.role) return user.role === 'admin';
    try {
      const u = localStorage.getItem('user');
      if (u) return JSON.parse(u).role === 'admin';
    } catch (e) {
      // ignore
    }
    return false;
  })();

  const handleTabChange = (tabId) => {
    setActiveTab(tabId.charAt(0).toUpperCase() + tabId.slice(1));
  };

  useEffect(() => {
    loadCurrentUser();
    loadBroadcasts();
    loadMyBroadcasts();
  }, []);

  const loadCurrentUser = () => {
    try {
      const token = localStorage.getItem('supabase_token');
      if (token) {
        const payload = JSON.parse(atob(token.split('.')[1]));
        console.log('Current user payload:', payload);
        setCurrentUserId(payload.sub);
      }
    } catch (err) {
      console.error('Error loading current user:', err);
    }
  };

  const loadBroadcasts = async () => {
    try {
      setLoading(true);
      const response = await broadcastService.getBroadcasts();
      const broadcastsArray = response.broadcasts || [];
      
      console.log('All broadcasts:', broadcastsArray);
      setBroadcasts(broadcastsArray);
      
    } catch (err) {
      console.error('Error loading broadcasts:', err);
      setError(err.message);
      setBroadcasts([]);
    } finally {
      setLoading(false);
    }
  };

  const loadMyBroadcasts = async () => {
    try {
      const token = localStorage.getItem('supabase_token');
      if (!token) {
        setMyBroadcasts([]);
        return;
      }
      const response = await broadcastService.getMyBroadcasts(token);
      const myBroadcastsArray = response.broadcasts || [];
      console.log('My broadcasts:', myBroadcastsArray);
      setMyBroadcasts(myBroadcastsArray);
    } catch (err) {
      console.error('Error loading my broadcasts:', err);
      setMyBroadcasts([]);
    }
  };

  const handleDeleteBroadcast = async (broadcastId) => {
    if (!window.confirm('Are you sure you want to delete this broadcast?')) {
      return;
    }

    try {
      const token = localStorage.getItem('supabase_token');
      if (!token) {
        throw new Error('Not authenticated');
      }

      await broadcastService.deleteBroadcast(token, broadcastId);

      await Promise.all([loadBroadcasts(), loadMyBroadcasts()]);
      
      alert('Broadcast deleted successfully');
    } catch (err) {
      console.error('Error deleting broadcast:', err);
      alert('Failed to delete broadcast: ' + err.message);
    }
  };

  const handleEditBroadcast = (broadcast) => {
    if (onEditBroadcast) {
      onEditBroadcast(broadcast);
    }
  };

  const toggleBroadcastView = () => {
    setBroadcastView(broadcastView === 'all' ? 'mine' : 'all');
  };

  const getFilteredBroadcasts = () => {
    if (broadcastView === 'mine') {
      console.log('Filtering my broadcasts. Current user ID:', currentUserId);
      return myBroadcasts.filter(broadcast => {
        const isOwnBroadcast = currentUserId && broadcast.ownerID === currentUserId;
        return isOwnBroadcast;
      });
    } else {
      return broadcasts.filter(broadcast => broadcast.status === 'active');
    }
  };

  const filteredBroadcasts = getFilteredBroadcasts();

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-SG', {
      timeZone: 'Asia/Singapore',
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });
  };

  const formatTime = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleTimeString('en-SG', {
      timeZone: 'Asia/Singapore',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    });
  };

  const isBroadcastActive = (broadcast) => {
    const now = new Date();
    const endDate = new Date(broadcast.endDate);
    return endDate > now;
  };

  // Reward tier logic
  const tiers = [
    { name: 'Seedling', min: 0, max: 49 },
    { name: 'Eco Helper', min: 50, max: 199 },
    { name: 'Green Guardian', min: 200, max: 499 },
    { name: 'Planet Protector', min: 500, max: 999 },
    { name: 'Sustainability Sage', min: 1000, max: Infinity }
  ];

  const getTier = (points = 0) => {
    const p = Number(points || 0);
    return tiers.find(t => p >= t.min && p <= t.max) || tiers[0];
  };

  const points = user?.points || 0;
  const currentTier = getTier(points);
  const nextTier = tiers.find(t => t.min > currentTier.min) || null;
  const progressToNext = nextTier ? Math.min(100, Math.round(((points - currentTier.min) / (nextTier.min - currentTier.min)) * 100)) : 100;

  return (
    <div className="dashboard">
      <Navigation
        activeTab={activeTab}
        onTabChange={handleTabChange}
        onNavigate={onNavigate}
        onLogout={onLogout}
        user={user}
      />

      <main className="dashboard-content">
        <section className="hero-section">
          <div className="hero-content">
            <h1 className="hero-title">Reduce Waste, Share Resources</h1>
            <p className="hero-description">Join your community in creating a sustainable future. Share, trade, and discover resources while reducing environmental impact.</p>
          </div>
        </section>

        <div className={`content-grid ${isAdmin ? 'single-column' : ''}`}>
          <div className="broadcasts-section">
            <div className="section-header">
              <div className="section-label">
                <div className="section-icon broadcasts-icon">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M8 2V5M16 2V5M3.5 9.09H20.5M21 8.5V17C21 20 19.5 22 16 22H8C4.5 22 3 20 3 17V8.5C3 5.5 4.5 3.5 8 3.5H16C19.5 3.5 21 5.5 21 8.5Z" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                </div>
                <h2 className="section-title">Broadcasts</h2>
              </div>

              <div className="view-toggles">
                <button 
                  className={`toggle-btn ${broadcastView === 'all' ? 'toggle-btn-active' : ''}`} 
                  onClick={toggleBroadcastView}
                >
                  {broadcastView === 'all' ? 'My Broadcasts' : 'All Broadcasts'}
                </button>
                <button
                  className="toggle-btn toggle-btn-create"
                  onClick={onShowCreateBroadcast}
                >
                  Create
                </button>
              </div>
            </div>

            {loading ? (
              <div className="loading-message">Loading broadcasts...</div>
            ) : error ? (
              <div className="error-message">Error loading broadcasts: {error}</div>
            ) : filteredBroadcasts.length === 0 ? (
              <div className="no-broadcasts">
                {broadcastView === 'mine' 
                  ? "You haven't created any broadcasts yet." 
                  : "No broadcasts available."
                }
              </div>
            ) : (
              <div className="broadcasts-list">
                {filteredBroadcasts.map((broadcast) => {
                  const isActive = isBroadcastActive(broadcast);
                  const displayStatus = isActive ? 'active' : 'expired';
                  
                  return (
                    <div key={broadcast.broadcastID} className="broadcast-item">
                      <div className="broadcast-header">
                        <h3 className="broadcast-title">{broadcast.title}</h3>
                      </div>
                      
                      <p className="broadcast-description">{broadcast.description}</p>

                      <div className="broadcast-time">
                        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                          <path d="M8 14C11.3137 14 14 11.3137 14 8C14 4.68629 11.3137 2 8 2C4.68629 2 2 4.68629 2 8C2 11.3137 4.68629 14 8 14Z" stroke="black" strokeWidth="1.5"/>
                          <path d="M8 4V8L10.5 10.5" stroke="black" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                        </svg>
                        <span className="time-text">
                          {formatTime(broadcast.startDate)} - {formatTime(broadcast.endDate)}
                        </span>
                        <span className="date-text">{formatDate(broadcast.startDate)}</span>
                      </div>

                      <div className="broadcast-location">
                        <svg width="12" height="16" viewBox="0 0 12 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                          <path d="M6 8C6.4125 8 6.76575 7.84347 7.05975 7.5304C7.35375 7.21733 7.5005 6.84053 7.5 6.4C7.4995 5.95947 7.35275 5.58293 7.05975 5.2704C6.76675 4.95787 6.4135 4.80107 6 4.8C5.5865 4.79893 5.2335 4.95573 4.941 5.2704C4.6485 5.58507 4.5015 5.9616 4.5 6.4C4.4985 6.8384 4.6455 7.2152 4.941 7.5304C5.2365 7.8456 5.5895 8.00213 6 8ZM6 16C3.9875 14.1733 2.4845 12.4768 1.491 10.9104C0.4975 9.344 0.0005 7.89387 0 6.56C0 4.56 0.60325 2.96667 1.80975 1.78C3.01625 0.593333 4.413 0 6 0C7.587 0 8.984 0.593333 10.191 1.78C11.398 2.96667 12.001 4.56 12 6.56C12 7.89333 11.5032 9.34347 10.5097 10.9104C9.51625 12.4773 8.013 14.1739 6 16Z" fill="black"/>
                        </svg>
                        <span className="location-text">{broadcast.address}</span>
                      </div>

                      <div className="broadcast-status">
                        <span className={`status-badge ${displayStatus === 'active' ? 'status-active' : 'status-expired'}`}>
                          {displayStatus}
                        </span>
                      </div>

                      {/* Edit/Delete buttons moved below all details */}
                      {broadcastView === 'mine' && (
                        <div className="broadcast-actions">
                          <button 
                            className="action-btn edit-btn"
                            onClick={() => handleEditBroadcast(broadcast)}
                          >
                            Edit
                          </button>
                          <button 
                            className="action-btn delete-btn"
                            onClick={() => handleDeleteBroadcast(broadcast.broadcastID)}
                          >
                            Delete
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {!isAdmin && (
            <div className="recycling-stats">
              <div className="section-header">
                <div className="section-label">
                  <div className="section-icon stats-icon">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <path d="M11 13H3L1 17H9L11 13ZM11 13L13 9H21M11 13H19L21 9M21 9L23 5M9 3V7M15 3V7" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                  </div>
                  <h2 className="section-title">Rank</h2>
                </div>
              </div>

              <div className="rewards-card">
                <h3 className="stat-category">{currentTier.name}</h3>
                <p className="stat-items">Rank: {currentTier.name}</p>

                <div className="progress-bar">
                  <div className="progress-fill" style={{ width: `${progressToNext}%`, backgroundColor: '#10B981' }} />
                </div>

                {nextTier ? (
                  <p className="stat-items">Progress to {nextTier.name}: {progressToNext}%</p>
                ) : (
                  <p className="stat-items">You have reached the highest tier. Well done!</p>
                )}

                <div className="tier-list">
                  {tiers.map(t => (
                    <div key={t.name} className={`tier-item ${t.name === currentTier.name ? 'tier-current' : ''}`}>
                      <span className="tier-name">{t.name}</span>
                      <span className="tier-range">{t.min}{t.max !== Infinity ? ` - ${t.max}` : '+'}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default Dashboard;