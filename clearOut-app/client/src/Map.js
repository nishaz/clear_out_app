import React, { useState } from 'react';
import Navigation from '../components/Navigation';
import '../styles/Map.css';

const Map = ({ onLogout, onNavigate, user }) => { 
  const [activeTab] = useState('Map');
  const [selectedFilter, setSelectedFilter] = useState('all');

  const locationTypes = [
    { id: 'all', emoji: '🗺️', name: 'All Locations', count: '8 total', color: '#64748B' },
    { id: 'recycling', emoji: '♻️', name: 'Recycling Centers', count: '2 locations', color: '#10B981' },
    { id: 'ewaste', emoji: '💻', name: 'E-Waste Bins', count: '2 locations', color: '#3B82F6' },
    { id: 'community', emoji: '🏘️', name: 'Community Sites', count: '1 locations', color: '#8B5CF6' },
    { id: 'donation', emoji: '🎁', name: 'Donation Centers', count: '2 locations', color: '#F59E0B' },
    { id: 'repair', emoji: '🔧', name: 'Repair Cafes', count: '1 locations', color: '#EF4444' }
  ];

  const nearbyLocations = [
    {
      id: 1,
      initial: 'D',
      name: 'Downtown Recycling Center',
      address: '123 Main St, New York, NY',
      type: 'Recycling Centers',
      color: '#10B981'
    },
    {
      id: 2,
      initial: 'B',
      name: 'Best Buy E-Waste Drop-off',
      address: '456 Tech Ave, New York, NY',
      type: 'E-Waste Bins',
      color: '#3B82F6'
    },
    {
      id: 3,
      initial: 'C',
      name: 'Central Park Community Garden',
      address: '789 Park Rd, New York, NY',
      type: 'Community Sites',
      color: '#8B5CF6'
    },
    {
      id: 4,
      initial: 'G',
      name: 'Goodwill Donation Center',
      address: '321 Charity Blvd, New York, NY',
      type: 'Donation Centers',
      color: '#F59E0B'
    },
    {
      id: 5,
      initial: 'F',
      name: 'Fix-It Cafe',
      address: '654 Repair St, New York, NY',
      type: 'Repair Cafes',
      color: '#EF4444'
    }
  ];

  const legendItems = [
    { name: 'Recycling Centers', color: '#10B981' },
    { name: 'E-Waste Bins', color: '#3B82F6' },
    { name: 'Community Sites', color: '#8B5CF6' },
    { name: 'Donation Centers', color: '#F59E0B' },
    { name: 'Repair Cafes', color: '#EF4444' }
  ];

  const handleTabChange = (tabId) => {
    onNavigate(tabId);
  };

  return (
    <div className="map-page">
      <Navigation 
        activeTab={activeTab} 
        onTabChange={handleTabChange} 
        onNavigate={onNavigate} 
        onLogout={onLogout} 
        user={user}  // ADD user prop
      />

      <main className="map-container">
        <aside className="map-sidebar">
          <div className="filter-section">
            <h2 className="filter-title">Filter Locations</h2>

            <div className="filter-list">
              {locationTypes.map((location) => (
                <button
                  key={location.id}
                  className={`filter-item ${selectedFilter === location.id ? 'filter-item-active' : ''}`}
                  onClick={() => setSelectedFilter(location.id)}
                >
                  <span className="filter-emoji">{location.emoji}</span>
                  <div className="filter-info">
                    <span className="filter-name">{location.name}</span>
                    <span className="filter-count">{location.count}</span>
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="nearby-section">
            <h2 className="nearby-title">Nearby Locations</h2>

            <div className="nearby-list">
              {nearbyLocations.map((location) => (
                <div key={location.id} className="nearby-item">
                  <div className="nearby-avatar" style={{ backgroundColor: location.color }}>
                    <span className="avatar-initial">{location.initial}</span>
                  </div>
                  <div className="nearby-details">
                    <h3 className="nearby-name">{location.name}</h3>
                    <p className="nearby-address">{location.address}</p>
                    <span className="nearby-badge" style={{ backgroundColor: location.color }}>
                      {location.type}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            <button className="view-all-btn">View all 8 locations</button>
          </div>
        </aside>

        <div className="map-content">
          <div className="map-display">
            <div className="map-placeholder">
              <p className="map-message">Map integration would go here</p>
              <p className="map-hint">(Google Maps, Mapbox, or OpenStreetMap)</p>
            </div>

            <div className="map-controls">
              <button className="control-btn" aria-label="Zoom in">
                <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path fillRule="evenodd" clipRule="evenodd" d="M10 3C10.2652 3 10.5196 3.10536 10.7071 3.29289C10.8946 3.48043 11 3.73478 11 4V9H16C16.2652 9 16.5196 9.10536 16.7071 9.29289C16.8946 9.48043 17 9.73478 17 10C17 10.2652 16.8946 10.5196 16.7071 10.7071C16.5196 10.8946 16.2652 11 16 11H11V16C11 16.2652 10.8946 16.5196 10.7071 16.7071C10.5196 16.8946 10.2652 17 10 17C9.73478 17 9.48043 16.8946 9.29289 16.7071C9.10536 16.5196 9 16.2652 9 16V11H4C3.73478 11 3.48043 10.8946 3.29289 10.7071C3.10536 10.5196 3 10.2652 3 10C3 9.73478 3.10536 9.48043 3.29289 9.29289C3.48043 9.10536 3.73478 9 4 9H9V4C9 3.73478 9.10536 3.48043 9.29289 3.29289C9.48043 3.10536 9.73478 3 10 3Z" fill="black"/>
                </svg>
              </button>
              <button className="control-btn" aria-label="Zoom out">
                <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path fillRule="evenodd" clipRule="evenodd" d="M3 10C3 9.73478 3.10536 9.48043 3.29289 9.29289C3.48043 9.10536 3.73478 9 4 9H16C16.2652 9 16.5196 9.10536 16.7071 9.29289C16.8946 9.48043 17 9.73478 17 10C17 10.2652 16.8946 10.5196 16.7071 10.7071C16.5196 10.8946 16.2652 11 16 11H4C3.73478 11 3.48043 10.8946 3.29289 10.7071C3.10536 10.5196 3 10.2652 3 10Z" fill="black"/>
                </svg>
              </button>
              <button className="control-btn" aria-label="Center map">
                <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path fillRule="evenodd" clipRule="evenodd" d="M5.05002 4.04999C6.36284 2.73717 8.14341 1.99963 10 1.99963C11.8566 1.99963 13.6372 2.73717 14.95 4.04999C16.2628 5.36281 17.0004 7.14338 17.0004 8.99999C17.0004 10.8566 16.2628 12.6372 14.95 13.95L10 18.9L5.05002 13.95C4.39993 13.3 3.88425 12.5283 3.53242 11.6789C3.1806 10.8296 2.99951 9.9193 2.99951 8.99999C2.99951 8.08068 3.1806 7.17037 3.53242 6.32104C3.88425 5.47172 4.39993 4.70001 5.05002 4.04999ZM10 11C10.5304 11 11.0392 10.7893 11.4142 10.4142C11.7893 10.0391 12 9.53042 12 8.99999C12 8.46956 11.7893 7.96085 11.4142 7.58578C11.0392 7.2107 10.5304 6.99999 10 6.99999C9.46958 6.99999 8.96088 7.2107 8.5858 7.58578C8.21073 7.96085 8.00002 8.46956 8.00002 8.99999C8.00002 9.53042 8.21073 10.0391 8.5858 10.4142C8.96088 10.7893 9.46958 11 10 11Z" fill="black"/>
                </svg>
              </button>
            </div>

            <div className="map-legend">
              <div className="legend-header">
                <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path fillRule="evenodd" clipRule="evenodd" d="M18 10C18 12.1217 17.1571 14.1566 15.6569 15.6569C14.1566 17.1571 12.1217 18 10 18C7.87827 18 5.84344 17.1571 4.34315 15.6569C2.84285 14.1566 2 12.1217 2 10C2 7.87827 2.84285 5.84344 4.34315 4.34315C5.84344 2.84285 7.87827 2 10 2C12.1217 2 14.1566 2.84285 15.6569 4.34315C17.1571 5.84344 18 7.87827 18 10ZM11 6C11 6.26522 10.8946 6.51957 10.7071 6.70711C10.5196 6.89464 10.2652 7 10 7C9.73478 7 9.48043 6.89464 9.29289 6.70711C9.10536 6.51957 9 6.26522 9 6C9 5.73478 9.10536 5.48043 9.29289 5.29289C9.48043 5.10536 9.73478 5 10 5C10.2652 5 10.5196 5.10536 10.7071 5.29289C10.8946 5.48043 11 5.73478 11 6ZM9 9C8.73478 9 8.48043 9.10536 8.29289 9.29289C8.10536 9.48043 8 9.73478 8 10C8 10.2652 8.10536 10.5196 8.29289 10.7071C8.48043 10.8946 8.73478 11 9 11V14C9 14.2652 9.10536 14.5196 9.29289 14.7071C9.48043 14.8946 9.73478 15 10 15H11C11.2652 15 11.5196 14.8946 11.7071 14.7071C11.8946 14.5196 12 14.2652 12 14C12 13.7348 11.8946 13.4804 11.7071 13.2929C11.5196 13.1054 11.2652 13 11 13V10C11 9.73478 10.8946 9.48043 10.7071 9.29289C10.5196 9.10536 10.2652 9 10 9H9Z" fill="black"/>
                </svg>
                <h3 className="legend-title">Legend</h3>
              </div>
              <div className="legend-list">
                {legendItems.map((item, index) => (
                  <div key={index} className="legend-item">
                    <span className="legend-dot" style={{ backgroundColor: item.color }}></span>
                    <span className="legend-label">{item.name}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default Map;