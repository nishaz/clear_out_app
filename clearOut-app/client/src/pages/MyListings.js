import React, { useEffect, useState } from 'react';
import { marketService } from '../services/marketService';

const MyListings = ({ onLogout, onNavigate, onShowCreateListing }) => {
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    try {
      const token = localStorage.getItem('supabase_token');
      if (!token) throw new Error('Not authenticated');
      const { listings } = await marketService.getMyListings(token);
      setListings(listings || []);
    } catch (e) {
      setError(e.message || 'Failed to load listings');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const handleDelete = async (listingId) => {
    if (!window.confirm('Delete this listing?')) return;
    try {
      const token = localStorage.getItem('supabase_token');
      await marketService.deleteListing(token, listingId);
      await load();
    } catch (e) {
      alert(e.message || 'Failed to delete listing');
    }
  };

  const handleEdit = async (listing) => {
    const title = window.prompt('Title', listing.title);
    if (title == null) return;
    try {
      const token = localStorage.getItem('supabase_token');
      await marketService.updateListing(token, listing.listingID, { title });
      await load();
    } catch (e) {
      alert(e.message || 'Failed to update listing');
    }
  };

  if (loading) return <div className="page-container"><div>Loading...</div></div>;
  if (error) return <div className="page-container"><div>{error}</div></div>;

  return (
    <div className="page-container">
      <div className="page-header">
        <h2>My Listings</h2>
        <button onClick={onShowCreateListing}>Create Listing</button>
      </div>
      {listings.length === 0 ? (
        <div>No listings yet.</div>
      ) : (
        <div className="listings-grid">
          {listings.map(l => (
            <div key={l.listingID} className="listing-card">
              <div className="listing-title">{l.title}</div>
              <div className="listing-meta">
                <span>${Number(l.price).toFixed(2)}</span>
                <span>Qty: {l.quantity}</span>
                <span>Status: {l.status}</span>
              </div>
              <div className="listing-actions">
                <button onClick={() => handleEdit(l)}>Edit</button>
                <button onClick={() => handleDelete(l.listingID)}>Delete</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default MyListings;






