
import React, { useState, useEffect } from 'react';
import Button from '../../Button';
import FlagListing from './FlagListing/FlagListing';
import { supabase } from '../../../services/supabaseClient';
import '../AdminComponents.css';

const ManageListings = () => {
  const [flaggedListings, setFlaggedListings] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchFlaggedListings = async () => {
    try {
      setLoading(true);
      
      // Get flagged listings with user information
      const { data, error } = await supabase
        .from('listings')
        .select(`
          *,
          users:user_id (email, name)
        `)
        .eq('flagged', true)
        .order('flagged_at', { ascending: false });

      if (error) throw error;

      // Get flagged count for each user
      const listingsWithCount = await Promise.all(
        data.map(async (listing) => {
          const { count } = await supabase
            .from('listings')
            .select('*', { count: 'exact', head: true })
            .eq('user_id', listing.user_id)
            .eq('flagged', true);

          return {
            ...listing,
            user_email: listing.users?.email,
            user_flagged_count: count || 0
          };
        })
      );

      setFlaggedListings(listingsWithCount);
    } catch (error) {
      console.error('Error fetching flagged listings:', error);
      alert('Error loading flagged listings: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFlaggedListings();
  }, []);

  const unflagListing = async (listingId) => {
    try {
      // Remove flag from listing
      const { error } = await supabase
        .from('listings')
        .update({ 
          flagged: false,
          flag_reason: null,
          flagged_at: null,
          flag_confirmed: false,
          flag_confirmed_at: null
        })
        .eq('id', listingId);

      if (error) throw error;

      alert('Listing unflagged successfully');
      fetchFlaggedListings();
    } catch (error) {
      console.error('Error unflagging listing:', error);
      alert('Error unflagging listing: ' + error.message);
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
                {listing.flag_confirmed && (
                  <div className="detail-item">
                    <label>Flag Confirmed:</label>
                    <span>{new Date(listing.flag_confirmed_at).toLocaleString()}</span>
                  </div>
                )}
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