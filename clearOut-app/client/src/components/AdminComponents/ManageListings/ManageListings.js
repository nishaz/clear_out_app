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

      // Pull all "flagged" reports
      const { data, error } = await supabase
        .from('reports')
        .select(`
          "reportID",
          created_at,
          reason,
          status,
          listing_id,
          listing_owner_id,
          users:listing_owner_id ( email, name ),
          listings:listing_id ( "listingID", title, description )
        `)
        .in('status', ['open', 'confirmed'])
        .order('created_at', { ascending: false });

      if (error) throw error;

      // Group reports by listing_id to render one per listing
      const map = new Map();
      for (const r of data) {
        const key = r.listing_id;
        const ownerEmail = r.users?.email || 'Unknown';
        const listingTitle = r.listings?.title || '(Untitled)';
        const listingDesc = r.listings?.description || '';

        if (!map.has(key)) {
          map.set(key, {
            
            id: r.listing_id,                 
            listing_id: r.listing_id,
            owner_id: r.listing_owner_id,
            user_email: ownerEmail,
            title: listingTitle,
            description: listingDesc,

            
            reports: [],
            reports_count: 0,
            latest_reason: r.reason,
            first_reported_at: r.created_at,
            last_reported_at: r.created_at,
            any_confirmed: r.status === 'confirmed',
            latest_confirmed_at: r.status === 'confirmed' ? r.created_at : null,
          });
        }

        const bucket = map.get(key);
        bucket.reports.push(r);
        bucket.reports_count += 1;

        // track latest / earliest timestamps & latest reason
        if (new Date(r.created_at) > new Date(bucket.last_reported_at)) {
          bucket.last_reported_at = r.created_at;
          bucket.latest_reason = r.reason;
        }
        if (new Date(r.created_at) < new Date(bucket.first_reported_at)) {
          bucket.first_reported_at = r.created_at;
        }
        if (r.status === 'confirmed') {
          bucket.any_confirmed = true;
          if (
            !bucket.latest_confirmed_at ||
            new Date(r.created_at) > new Date(bucket.latest_confirmed_at)
          ) {
            bucket.latest_confirmed_at = r.created_at;
          }
        }
      }

      // newest first
      const grouped = Array.from(map.values()).sort(
        (a, b) => new Date(b.last_reported_at) - new Date(a.last_reported_at)
      );

      setFlaggedListings(grouped);
    } catch (error) {
      console.error('Error fetching flagged reports:', error);
      alert('Error loading flagged reports: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFlaggedListings();
  }, []);

  // "Remove Flag" dismisses all reports for that listing
  const unflagListing = async (listingId) => {
    try {
      const now = new Date().toISOString();
      const { error } = await supabase
        .from('reports')
        .update({ status: 'dismissed', dismissed_at: now })
        .eq('listing_id', listingId)
        .in('status', ['open', 'confirmed']);

      if (error) throw error;

      alert('Reports dismissed for this listing');
      fetchFlaggedListings();
    } catch (error) {
      console.error('Error dismissing reports:', error);
      alert('Error: ' + error.message);
    }
  };

  if (loading) {
    return (
      <div className="admin-section">
        <div className="loading-state">Loading flagged reports...</div>
      </div>
    );
  }

  return (
    <div className="admin-section">
      <div className="admin-section-header">
        <h2>Manage Flagged Posts</h2>
        <p>Review and take action on reported content</p>
      </div>

      <div className="listings-container">
        {flaggedListings.length === 0 ? (
          <div className="empty-state">
            <p>No flagged listings to review</p>
          </div>
        ) : (
          flaggedListings.map(listing => (
            <div key={listing.listing_id} className="listing-card">
              <div className="listing-header">
                <h3 className="listing-title">{listing.title}</h3>
                <div className="listing-meta">
                  <span className="user-info">
                    Posted by: <strong>{listing.user_email}</strong>
                  </span>
                  <span className="flag-count">
                    Reports on this listing: <strong>{listing.reports_count}</strong>
                  </span>
                </div>
              </div>

              <div className="listing-details">
                <div className="detail-item">
                  <label>Latest Reason:</label>
                  <span>{listing.latest_reason}</span>
                </div>
                <div className="detail-item">
                  <label>First Reported:</label>
                  <span>{new Date(listing.first_reported_at).toLocaleString()}</span>
                </div>
                <div className="detail-item">
                  <label>Last Reported:</label>
                  <span>{new Date(listing.last_reported_at).toLocaleString()}</span>
                </div>
                {listing.any_confirmed && (
                  <div className="detail-item">
                    <label>Last Confirmed:</label>
                    <span>{new Date(listing.latest_confirmed_at).toLocaleString()}</span>
                  </div>
                )}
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
                  onClick={() => unflagListing(listing.listing_id)}
                >
                  Dismiss Reports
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


/*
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
*/