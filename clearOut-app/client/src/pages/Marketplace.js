import React, { useState, useEffect } from 'react';
import Navigation from '../components/Navigation';
import Button from '../components/Button';
import Dropdown from '../components/Dropdown';
import Checkbox from '../components/Checkbox';
import { marketService } from '../services/marketService';
import { cartOrderService } from '../services/cartOrderService';
import '../styles/Marketplace.css';

const Marketplace = ({ onLogout, onNavigate, onShowCreateListing, user }) => {  
  const [activeTab, setActiveTab] = useState('Marketplace');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedCondition, setSelectedCondition] = useState('');
  const [freeItemsOnly, setFreeItemsOnly] = useState(false);
  const [view, setView] = useState('all'); // all, my-listings
  const [cartCount, setCartCount] = useState(0);
  const [listings, setListings] = useState([]);
  const [myListings, setMyListings] = useState([]);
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

  // Load listings on component mount
  useEffect(() => {
    loadCurrentUser();
    loadListings();
    loadMyListings();
    loadCartCount();
  }, []);

  // Load current user from token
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

  const loadListings = async () => {
    try {
      setLoading(true);
      const response = await marketService.getListings();
      const listingsArray = response.listings || [];
      
      console.log('All listings:', listingsArray);
      setListings(listingsArray);
      
    } catch (err) {
      console.error('Error loading listings:', err);
      setError(err.message);
      setListings([]);
    } finally {
      setLoading(false);
    }
  };

  const loadMyListings = async () => {
    try {
      const token = localStorage.getItem('supabase_token');
      if (!token) {
        setMyListings([]);
        return;
      }
      const response = await marketService.getMyListings(token);
      const myListingsArray = response.listings || [];
      console.log('My listings (all statuses):', myListingsArray);
      setMyListings(myListingsArray);
    } catch (err) {
      console.error('Error loading my listings:', err);
      setMyListings([]);
    }
  };

  const loadCartCount = async () => {
    try {
      const token = localStorage.getItem('supabase_token');
      if (!token) return;
      
      const response = await cartOrderService.getCart(token);
      const cartItems = response.cart || [];
      setCartCount(cartItems.length);
    } catch (err) {
      console.error('Error loading cart count:', err);
    }
  };

  const handleDelete = async (listingID) => {
    if (!window.confirm('Are you sure you want to delete this listing?')) return;
    
    try {
      const token = localStorage.getItem('supabase_token');
      await marketService.deleteListing(token, listingID);
      
      // Refresh listings
      await Promise.all([loadListings(), loadMyListings()]);
      alert('Listing deleted successfully!');
    } catch (err) {
      console.error('Error deleting listing:', err);
      alert('Failed to delete listing: ' + err.message);
    }
  };

  const categories = ['Electronics',
    'Furniture', 
    'Clothing',
    'Music',
    'Books',
    'Sports',
    'Home & Garden',
    'Other'];
  const conditions = ['Excellent',
    'Very Good',
    'Good',
    'Fair',
    'Poor'];

  const getFilteredListings = () => {
    let baseListings = listings;

    if (view === 'my-listings') {
      // Show only user's listings in my-listings view
      console.log('Filtering my listings. Current user ID:', currentUserId);
      baseListings = listings.filter(listing => {
        const isOwnListing = currentUserId && listing.ownerID === currentUserId;
        console.log(`Listing ${listing.listingID}: ownerID=${listing.ownerID}, currentUserId=${currentUserId}, isOwnListing=${isOwnListing}`);
        return isOwnListing;
      });
      console.log('My listings after filter:', baseListings);
    } else {
      // In all listings view, show all listings except user's own
      baseListings = listings.filter(listing => {
        const isOwnListing = currentUserId && listing.ownerID === currentUserId;
        return !isOwnListing;
      });
    }

    // Apply search and filter criteria
    return baseListings.filter(listing => {
      const matchesSearch = listing.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          listing.description?.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesCategory = !selectedCategory || listing.category === selectedCategory;
      const matchesCondition = !selectedCondition || listing.condition === selectedCondition;
      const matchesFreeFilter = !freeItemsOnly || listing.price === 0;
      
      return matchesSearch && matchesCategory && matchesCondition && matchesFreeFilter;
    });
  };

  const getFilteredSoldListings = () => {
    const baseListings = myListings.filter(l => l.quantity === 0);
    return baseListings.filter(listing => {
      const matchesSearch = listing.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                            listing.description?.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesCategory = !selectedCategory || listing.category === selectedCategory;
      const matchesCondition = !selectedCondition || listing.condition === selectedCondition;
      return matchesSearch && matchesCategory && matchesCondition;
    });
  };

  const filteredListings = getFilteredListings();
  const filteredSoldListings = getFilteredSoldListings();

  const clearFilters = () => {
    setSelectedCategory('');
    setSelectedCondition('');
    setFreeItemsOnly(false);
    setSearchQuery('');
  };

  const addToCart = async (listing) => {
    try {
      const token = localStorage.getItem('supabase_token');
      if (!token) {
        alert('Please login to add items to cart');
        return;
      }

      await cartOrderService.addToCart(token, listing.listingID, 1);
      setCartCount(prev => prev + 1);
      console.log('Added to cart:', listing.title);
      alert('Item added to cart successfully!');
    } catch (err) {
      console.error('Error adding to cart:', err);
      alert('Failed to add item to cart: ' + err.message);
    }
  };

  return (
    <div className="marketplace">
      <Navigation 
        activeTab={activeTab} 
        onTabChange={handleTabChange} 
        onLogout={onLogout} 
        onNavigate={onNavigate} 
        user={user}  
      />

      <main className="marketplace-content">
        {/* Search & Action Buttons */}
        <section className="search-section">
          <div className="search-bar">
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path fillRule="evenodd" clipRule="evenodd" d="M8 4.00003C6.93913 4.00003 5.92172 4.42146 5.17157 5.17161C4.42143 5.92175 4 6.93917 4 8.00003C4 9.0609 4.42143 10.0783 5.17157 10.8285C5.92172 11.5786 6.93913 12 8 12C9.06087 12 10.0783 11.5786 10.8284 10.8285C11.5786 10.0783 12 9.0609 12 8.00003C12 6.93917 11.5786 5.92175 10.8284 5.17161C10.0783 4.42146 9.06087 4.00003 8 4.00003ZM2 8.00003C1.99988 7.05574 2.22264 6.12475 2.65017 5.28278C3.0777 4.4408 3.69792 3.71163 4.4604 3.15456C5.22287 2.59749 6.10606 2.22825 7.03815 2.07687C7.97023 1.92549 8.92488 1.99625 9.82446 2.28338C10.724 2.57052 11.5432 3.06594 12.2152 3.72933C12.8872 4.39272 13.3931 5.20537 13.6919 6.10117C13.9906 6.99697 14.0737 7.95063 13.9343 8.88459C13.795 9.81855 13.4372 10.7064 12.89 11.476L17.707 16.293C17.8892 16.4816 17.99 16.7342 17.9877 16.9964C17.9854 17.2586 17.8802 17.5094 17.6948 17.6949C17.5094 17.8803 17.2586 17.9854 16.9964 17.9877C16.7342 17.99 16.4816 17.8892 16.293 17.707L11.477 12.891C10.5794 13.5293 9.52335 13.9082 8.42468 13.9862C7.326 14.0641 6.22707 13.8381 5.2483 13.333C4.26953 12.8279 3.44869 12.0631 2.87572 11.1224C2.30276 10.1817 1.99979 9.10147 2 8.00003Z" fill="black"/>
            </svg>
            <input
              type="text"
              placeholder="Search listings..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="search-input"
            />
          </div>

          <div className="action-buttons">
            <Button
              variant={view === 'my-listings' ? 'primary' : 'gray'}
              width="fixed"
              onClick={() => setView(view === 'my-listings' ? 'all' : 'my-listings')}
            >
              {view === 'my-listings' ? 'All Listings' : 'My Listings'}
            </Button>
            <Button
              variant="success"
              width="fixed"
              onClick={() => onShowCreateListing(null)}
            >Create
            </Button>
            {!isAdmin && (
              <Button
                variant="primary"
                width="fixed"
                onClick={() => onNavigate('cart')}
                className="cart-btn-wrapper"
              >
                <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M3 1C2.73478 1 2.48043 1.10536 2.29289 1.29289C2.10536 1.48043 2 1.73478 2 2C2 2.26522 2.10536 2.51957 2.29289 2.70711C2.48043 2.89464 2.73478 3 3 3H4.22L4.525 4.222C4.52803 4.23607 4.53136 4.25007 4.535 4.264L5.893 9.694L5 10.586C3.74 11.846 4.632 14 6.414 14H15C15.2652 14 15.5196 13.8946 15.7071 13.7071C15.8946 13.5196 16 13.2652 16 13C16 12.7348 15.8946 12.4804 15.7071 12.2929C15.5196 12.1054 15.2652 12 15 12H6.414L7.414 11H14C14.1857 10.9999 14.3676 10.9481 14.5255 10.8504C14.6834 10.7528 14.811 10.6131 14.894 10.447L17.894 4.447C17.9702 4.29458 18.0061 4.12522 17.9985 3.95501C17.9908 3.78479 17.9398 3.61935 17.8502 3.47439C17.7606 3.32944 17.6355 3.20977 17.4867 3.12674C17.3379 3.04372 17.1704 3.00009 17 3H6.28L5.97 1.757C5.91583 1.54075 5.79095 1.34881 5.61521 1.21166C5.43946 1.0745 5.22293 1.00001 5 1H3ZM16 16.5C16 16.8978 15.842 17.2794 15.5607 17.5607C15.2794 17.842 14.8978 18 14.5 18C14.1022 18 13.7206 17.842 13.4393 17.5607C13.158 17.2794 13 16.8978 13 16.5C13 16.1022 13.158 15.7206 13.4393 15.4393C13.7206 15.158 14.1022 15 14.5 15C14.8978 15 15.2794 15.158 15.5607 15.4393C15.842 15.7206 16 16.1022 16 16.5ZM6.5 18C6.89782 18 7.27936 17.842 7.56066 17.5607C7.84196 17.2794 8 16.8978 8 16.5C8 16.1022 7.84196 15.7206 7.56066 15.4393C7.27936 15.158 6.89782 15 6.5 15C6.10218 15 5.72064 15.158 5.43934 15.4393C5.15804 15.7206 5 16.1022 5 16.5C5 16.8978 5.15804 17.2794 5.43934 17.5607C5.72064 17.842 6.10218 18 6.5 18Z" fill="currentColor"/>
                </svg>
                <span>Cart ({cartCount})</span>
                {cartCount > 0 && (
                  <div className="cart-badge">
                    <span>{cartCount}</span>
                  </div>
                )}
              </Button>
            )}
          </div>
        </section>

        {/* Filters */}
        <section className="filters-section">
          <div className="filter-group">
            <Dropdown
              label="Category"
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              options={categories.map(category => ({ value: category, label: category }))}
              placeholder="Choose option..."
            />
          </div>

          <div className="filter-group">
            <Dropdown
              label="Condition"
              value={selectedCondition}
              onChange={(e) => setSelectedCondition(e.target.value)}
              options={conditions.map(condition => ({ value: condition, label: condition }))}
              placeholder="Choose option..."
            />
          </div>

          <div className="filter-group">
            <Checkbox
              label="Free items only"
              checked={freeItemsOnly}
              onChange={(e) => setFreeItemsOnly(e.target.checked)}
            />
          </div>

          <button className="clear-filters-btn" onClick={clearFilters}>
            Clear Filters
          </button>
        </section>

        {/* Listings Header */}
        <section className="listings-header">
          <h2 className="listings-title">Available Listings</h2>
          <span className="listings-count">{filteredListings.length} items found</span>
        </section>

        {/* Product Grid */}
        <section className="product-grid">
          {loading ? (
            <div className="loading">Loading listings...</div>
          ) : error ? (
            <div className="error">Error loading listings: {error}</div>
          ) : filteredListings.length === 0 ? (
            <div className="no-results">
              {view === 'my-listings' ? 'You have no listings' : 'No listings found'}
            </div>
          ) : (
            filteredListings.map(listing => (
              <div key={listing.listingID} className="product-card">
                <img 
                  src={listing.image_url || 'https://via.placeholder.com/300x200?text=No+Image'} 
                  alt={listing.title} 
                  className="product-image" 
                />
                
                <div className="product-header">
                  <h3 className="product-title">{listing.title}</h3>
                  <span className={`product-price ${listing.price === 0 ? 'free-price' : ''}`}>
                    {listing.price === 0 ? 'FREE' : `$${listing.price}`}
                  </span>
                </div>
                
                <p className="product-description">{listing.description}</p>
                
                <div className="product-actions">
                  {view === 'my-listings' ? (
                    // My Listings view - Show Edit and Delete buttons
                    <>
                      <Button
                        variant="secondary"
                        size="medium"
                        width="flex"
                        onClick={() => {
                          console.log('Edit button clicked, listing:', listing);
                          onShowCreateListing(listing);
                        }}
                        className="edit-btn"
                      >
                        Edit
                      </Button>
                      <Button
                        variant="danger"
                        size="medium"
                        width="flex"
                        onClick={() => handleDelete(listing.listingID)}
                        className="delete-btn"
                      >
                        Delete
                      </Button>
                    </>
                  ) : (
                    // All Listings view - Show View Details and Add to Cart buttons
                    <>
                      <Button
                        variant="secondary"
                        size="medium"
                        width="flex"
                        onClick={() => onNavigate('listing-details', listing)}
                        className="view-details-btn"
                      >
                        <span className="button-text-nowrap">View Details</span>
                      </Button>
                      {!isAdmin && (
                        <Button
                          variant="primary"
                          size="medium"
                          width="flex"
                          onClick={() => addToCart(listing)}
                          className="add-to-cart-btn"
                        >
                          Add to Cart
                        </Button>
                      )}
                    </>
                  )}
                </div>
              </div>
            ))
          )}
        </section>

        {view === 'my-listings' && (
          <>
            <section className="listings-header">
              <h2 className="listings-title">Sold Listings</h2>
              <span className="listings-count">{filteredSoldListings.length} items found</span>
            </section>

            <section className="product-grid">
              {filteredSoldListings.length === 0 ? (
                <div className="no-results">No sold listings</div>
              ) : (
                filteredSoldListings.map(listing => (
                  <div key={listing.listingID} className="product-card">
                    <img 
                      src={listing.image_url || 'https://via.placeholder.com/300x200?text=No+Image'} 
                      alt={listing.title} 
                      className="product-image" 
                    />
                    
                    <div className="product-header">
                      <h3 className="product-title">{listing.title}</h3>
                      <span className={`product-price ${listing.price === 0 ? 'free-price' : ''}`}>
                        {listing.price === 0 ? 'FREE' : `$${listing.price}`}
                      </span>
                    </div>
                    
                    <p className="product-description">{listing.description}</p>
                  </div>
                ))
              )}
            </section>
          </>
        )}
      </main>
    </div>
  );
};

export default Marketplace;
