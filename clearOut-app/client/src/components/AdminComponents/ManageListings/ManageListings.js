import React, { useState, useEffect } from 'react';
import Button from '../../Button';
import FlagListing from './FlagListing/FlagListing';
import '../AdminComponents.css';

const ManageListings = () => {
  const [flaggedListings, setFlaggedListings] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchFlaggedListings = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      const response = await fetch('/api/admin/flagged-listings', {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });
      const data = await response.json();
      setFlaggedListings(data);
    } catch (error) {
      console.error('Error fetching flagged listings:', error);
      alert('Error loading flagged listings');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFlaggedListings();
  }, []);

  const unflagListing = async (listingId) => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('/api/admin/unflag-listing', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({ listingId }),
      });

      if (response.ok) {
        alert('Listing unflagged successfully');
        fetchFlaggedListings();
      } else {
        const error = await response.json();
        alert('Error: ' + error.error);
      }
    } catch (error) {
      console.error('Error unflagging listing:', error);
      alert('Error unflagging listing');
    }
  };

  if (loading) {
    return (
      <div className="admin-section">
        <div className="loading-state">Loading flagged listings...</div>
      </div>
    );
  }

  return (
    <div className="admin-section">
      <div className="admin-section-header">
        <h2>Manage Flagged Posts</h2>
        <p>Review and take action on flagged content</p>
      </div>

      <div className="listings-container">
        {flaggedListings.length === 0 ? (
          <div className="empty-state">
            <p>No flagged listings to review</p>
          </div>
        ) : (
          flaggedListings.map(listing => (
            <div key={listing.id} className="listing-card">
              <div className="listing-header">
                <h3 className="listing-title">{listing.title}</h3>
                <div className="listing-meta">
                  <span className="user-info">
                    Posted by: <strong>{listing.user_email}</strong>
                  </span>
                  <span className="flag-count">
                    User's Flagged Posts: <strong>{listing.user_flagged_count}</strong>
                  </span>
                </div>
              </div>

              <div className="listing-details">
                <div className="detail-item">
                  <label>Flag Reason:</label>
                  <span>{listing.flag_reason}</span>
                </div>
                <div className="detail-item">
                  <label>Flagged At:</label>
                  <span>{new Date(listing.flagged_at).toLocaleString()}</span>
                </div>
                <div className="detail-item">
                  <label>Description:</label>
                  <p className="listing-description">{listing.description}</p>
                </div>
              </div>

              <div className="listing-actions">
                <FlagListing listing={listing} onAction={fetchFlaggedListings} />
                <Button 
                  variant="secondary"
                  size="small"
                  onClick={() => unflagListing(listing.id)}
                >
                  Remove Flag
                </Button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default ManageListings;