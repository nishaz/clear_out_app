import React, { useState } from 'react';
import Navigation from '../components/Navigation';
import '../styles/Dashboard.css';
import '../styles/BroadcastsSection.css';
import '../styles/RecyclingStats.css';

const Dashboard = ({ onLogout, onNavigate, onShowCreateBroadcast, user }) => { 
  const [activeTab, setActiveTab] = useState('Home');
  const [broadcastView, setBroadcastView] = useState('mine');
  const [statsView, setStatsView] = useState('month');

  const broadcasts = [
    {
      id: 1,
      title: 'Electronics Recycling Drive',
      description: 'Bring your old electronics for proper recycling and disposal.',
      time: '9:00 AM - 3:00 PM',
      date: '26 August 2025',
      location: 'Oasis@Elias',
      type: 'mine'
    },
    {
      id: 2,
      title: 'Composting',
      description: 'Bring your old electronics for proper recycling and disposal.',
      time: '9:00 AM - 3:00 PM',
      date: '26 August 2025',
      location: '3 Soon Lee St, Pioneer Junction, Singapore 627606',
      type: 'mine'
    },
    {
      id: 3,
      title: 'Punggol Swap Meet',
      description: 'Swap pre-loved items with your neighbours!',
      time: '9:00 AM - 3:00 PM',
      date: '10 September 2025',
      location: 'One Punggol L1',
      type: 'mine'
    }
  ];

  const statsData = {
    month: [
      { id: 1, category: 'Electronics', items: 487, percentage: 65, color: '#3B82F6' },
      { id: 2, category: 'Plastic', items: 292, percentage: 52, color: '#10B981' },
      { id: 3, category: 'Paper', items: 623, percentage: 78, color: '#F59E0B' },
      { id: 4, category: 'Metal', items: 345, percentage: 43, color: '#8B5CF6' }
    ],
    year: [
      { id: 1, category: 'Electronics', items: 5234, percentage: 72, color: '#3B82F6' },
      { id: 2, category: 'Plastic', items: 3456, percentage: 68, color: '#10B981' },
      { id: 3, category: 'Paper', items: 7890, percentage: 85, color: '#F59E0B' },
      { id: 4, category: 'Metal', items: 2134, percentage: 58, color: '#8B5CF6' }
    ]
  };

  const filteredBroadcasts = broadcasts.filter(b => broadcastView === 'all' || b.type === broadcastView);
  const currentStats = statsData[statsView];

  const handleTabChange = (tabId) => {
    setActiveTab(tabId.charAt(0).toUpperCase() + tabId.slice(1));
  };

  return (
    <div className="dashboard">
      <Navigation 
        activeTab={activeTab} 
        onTabChange={handleTabChange} 
        onNavigate={onNavigate} 
        onLogout={onLogout} 
        user={user}  // ADD user prop
      />

      <main className="dashboard-content">
        <section className="hero-section">
          <div className="hero-content">
            <h1 className="hero-title">Reduce Waste, Share Resources</h1>
            <p className="hero-description">Join your community in creating a sustainable future. Share, trade, and discover resources while reducing environmental impact.</p>
          </div>
        </section>

        <div className="content-grid">
          {/* Broadcasts (left) */}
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
                <button className={`toggle-btn ${broadcastView === 'mine' ? 'toggle-btn-active' : ''}`} onClick={() => setBroadcastView(broadcastView === 'mine' ? 'all' : 'mine')}> {broadcastView === 'mine' ? 'Mine' : 'All'} </button>
                <button
                  className="toggle-btn toggle-btn-create"
                  onClick={onShowCreateBroadcast}
                >
                  Create
                </button>
              </div>
            </div>

            <div className="broadcasts-list">
              {filteredBroadcasts.map((broadcast) => (
                <div key={broadcast.id} className="broadcast-item">
                  <h3 className="broadcast-title">{broadcast.title}</h3>
                  <p className="broadcast-description">{broadcast.description}</p>

                  <div className="broadcast-time">
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <path d="M8 14C11.3137 14 14 11.3137 14 8C14 4.68629 11.3137 2 8 2C4.68629 2 2 4.68629 2 8C2 11.3137 4.68629 14 8 14Z" stroke="black" strokeWidth="1.5"/>
                      <path d="M8 4V8L10.5 10.5" stroke="black" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                    <span className="time-text">{broadcast.time}</span>
                    <span className="date-text">{broadcast.date}</span>
                  </div>

                  <div className="broadcast-location">
                    <svg width="12" height="16" viewBox="0 0 12 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <path d="M6 8C6.4125 8 6.76575 7.84347 7.05975 7.5304C7.35375 7.21733 7.5005 6.84053 7.5 6.4C7.4995 5.95947 7.35275 5.58293 7.05975 5.2704C6.76675 4.95787 6.4135 4.80107 6 4.8C5.5865 4.79893 5.2335 4.95573 4.941 5.2704C4.6485 5.58507 4.5015 5.9616 4.5 6.4C4.4985 6.8384 4.6455 7.2152 4.941 7.5304C5.2365 7.8456 5.5895 8.00213 6 8ZM6 16C3.9875 14.1733 2.4845 12.4768 1.491 10.9104C0.4975 9.344 0.0005 7.89387 0 6.56C0 4.56 0.60325 2.96667 1.80975 1.78C3.01625 0.593333 4.413 0 6 0C7.587 0 8.984 0.593333 10.191 1.78C11.398 2.96667 12.001 4.56 12 6.56C12 7.89333 11.5032 9.34347 10.5097 10.9104C9.51625 12.4773 8.013 14.1739 6 16Z" fill="black"/>
                    </svg>
                    <span className="location-text">{broadcast.location}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Recycling Stats (right) */}
          <div className="recycling-stats">
            <div className="section-header">
              <div className="section-label">
                <div className="section-icon stats-icon">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M11 13H3L1 17H9L11 13ZM11 13L13 9H21M11 13H19L21 9M21 9L23 5M9 3V7M15 3V7" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                </div>
                <h2 className="section-title">Recycling Statistics</h2>
              </div>

              <div className="view-toggles">
                <button className={`toggle-btn ${statsView === 'month' ? 'toggle-btn-active' : ''}`} onClick={() => setStatsView('month')}>Month</button>
                <button className={`toggle-btn ${statsView === 'year' ? 'toggle-btn-active' : ''}`} onClick={() => setStatsView('year')}>Year</button>
              </div>
            </div>

            <div className="stats-list">
              {currentStats.map((stat) => (
                <div key={stat.id} className="stat-item">
                  <div className="stat-left">
                    <div className="stat-icon" style={{ backgroundColor: stat.color }} />
                    <div className="stat-info">
                      <h3 className="stat-category">{stat.category}</h3>
                      <p className="stat-items">{stat.items} items</p>
                    </div>
                  </div>

                  <div className="stat-right">
                    <div className="progress-bar">
                      <div className="progress-fill" style={{ width: `${stat.percentage}%`, backgroundColor: stat.color }} />
                    </div>
                    <span className="stat-percentage">{stat.percentage}%</span>
                  </div>
                </div>
              ))}
            </div>

            <button className="detailed-analytics-btn">View Detailed Analytics</button>
          </div>
        </div>
      </main>
    </div>
  );
};

export default Dashboard;