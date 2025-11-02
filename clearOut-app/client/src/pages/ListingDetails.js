import React, { useState, useEffect } from 'react';
import Navigation from '../components/Navigation';
import Button from '../components/Button';
import { marketService } from '../services/marketService';
import { cartOrderService } from '../services/cartOrderService';
import '../styles/ListingDetails.css';

const ListingDetails = ({ onLogout, onNavigate, listing, user }) => {  
  const [activeTab, setActiveTab] = useState('Marketplace');
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [listingData, setListingData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [sellerName, setSellerName] = useState('');

  const handleTabChange = (tabId) => {
    setActiveTab(tabId.charAt(0).toUpperCase() + tabId.slice(1));
  };

  const handleBack = () => {
    onNavigate('marketplace');
  };

  // Load listing details if not provided
  useEffect(() => {
    if (listing) {
      setListingData(listing);
      setLoading(false);
    } else {
      // If no listing provided, we could load from URL params
      setError('No listing provided');
      setLoading(false);
    }
  }, [listing]);

  useEffect(() => {
    const fetchSeller = async () => {
      try {
        if (listingData && listingData.ownerID) {
          const response = await marketService.getUser(listingData.ownerID);
          setSellerName(response.user?.name || '');
        }
      } catch (err) {
        console.error('Error fetching seller info:', err);
      }
    };
    fetchSeller();
  }, [listingData]);

  const addToCart = async () => {
    try {
      const token = localStorage.getItem('supabase_token');
      if (!token) {
        alert('Please login to add items to cart');
        return;
      }

      await cartOrderService.addToCart(token, listingData.listingID, 1);
      alert('Item added to cart successfully!');
    } catch (err) {
      console.error('Error adding to cart:', err);
      alert('Failed to add item to cart: ' + err.message);
    }
  };

  if (loading) {
    return (
      <div className="listing-details">
        <Navigation activeTab={activeTab} onTabChange={handleTabChange} onLogout={onLogout} onNavigate={onNavigate} />
        <main className="listing-details-content">
          <div className="loading">Loading listing details...</div>
        </main>
      </div>
    );
  }

  if (error || !listingData) {
    return (
      <div className="listing-details">
        <Navigation activeTab={activeTab} onTabChange={handleTabChange} onLogout={onLogout} onNavigate={onNavigate} />
        <main className="listing-details-content">
          <div className="error">Error: {error || 'Listing not found'}</div>
        </main>
      </div>
    );
  }

  return (
    <div className="listing-details">
      <Navigation 
        activeTab={activeTab} 
        onTabChange={handleTabChange} 
        onLogout={onLogout} 
        onNavigate={onNavigate} 
        user={user}  
      />

      <main className="listing-details-content">
        {/* Back button and flag */}
        <section className="back-section">
          <Button 
            variant="gray" 
            onClick={handleBack} 
            className="back-button"
          >
            back
          </Button>
          <button className="flag-button">
            <svg width="50" height="40" viewBox="0 0 50 40" fill="none" xmlns="http://www.w3.org/2000/svg">
              <rect y="0.904053" width="50" height="38.1919" rx="8" fill="#EF4444"/>
              <path fillRule="evenodd" clipRule="evenodd" d="M16.5162 15.0959V13.0779C16.5162 12.0979 17.0702 11.2009 17.9472 10.7619L18.2312 10.6199C19.2513 10.1098 20.3835 9.86533 21.5232 9.90903C22.6629 9.95273 23.7731 10.2832 24.7512 10.8699C25.3423 11.2247 26.0031 11.4475 26.6883 11.5229C27.3736 11.5984 28.0671 11.5247 28.7212 11.3069L32.0102 10.2109C32.2039 10.1465 32.4118 10.1372 32.6105 10.1842C32.8092 10.2311 32.9909 10.3325 33.1352 10.4769C33.2796 10.6212 33.381 10.8029 33.4279 11.0016C33.4749 11.2003 33.4656 11.4082 33.4012 11.6019L31.5812 17.0649L33.4052 21.6259C33.4608 21.7651 33.4875 21.9141 33.4835 22.0639C33.4795 22.2137 33.4449 22.3611 33.3819 22.4971C33.3189 22.6331 33.2287 22.7547 33.117 22.8546C33.0053 22.9545 32.8743 23.0305 32.7322 23.0779L29.3542 24.2039C28.4264 24.5132 27.4427 24.6181 26.4705 24.5114C25.4984 24.4048 24.5608 24.089 23.7222 23.5859C23.0327 23.1721 22.2499 22.939 21.4464 22.908C20.6428 22.8771 19.8445 23.0494 19.1252 23.4089L18.5162 23.7139V29.0959C18.5162 29.3611 18.4108 29.6155 18.2233 29.803C18.0357 29.9906 17.7814 30.0959 17.5162 30.0959C17.251 30.0959 16.9966 29.9906 16.8091 29.803C16.6215 29.6155 16.5162 29.3611 16.5162 29.0959V23.0959V15.0959Z" fill="white"/>
            </svg>
          </button>
        </section>

        {/* Main content */}
        <section className="listing-info">
          {/* Image gallery */}
          <div className="image-section">
            <img 
              src={listingData.image_url || 'https://via.placeholder.com/500x400?text=No+Image'} 
              alt={listingData.title} 
              className="main-image" 
            />
          </div>

          {/* Details section */}
          <div className="details-section">
            {/* Title and price */}
            <div className="header-info">
              <h1 className="listing-title">{listingData.title}</h1>
              <span className="listing-price">${listingData.price}</span>
            </div>

            {/* Category and date */}
            <div className="meta-info">
              <span className="category-badge">{listingData.category}</span>
              <span className="separator">•</span>
              <span className="posted-date">Posted {new Date(listingData.created_at).toLocaleDateString()}</span>
            </div>

            <div className="divider"></div>

            {/* Condition */}
            <div className="info-section">
              <h3 className="section-title">Condition</h3>
              <div className="condition-info">
                <div className="condition-status">{listingData.condition}</div>
                <span className="condition-description">Quantity available: {listingData.quantity}</span>
              </div>
            </div>

            <div className="divider"></div>

            {/* Description */}
            <div className="info-section">
              <h3 className="section-title">Description</h3>
              <p className="description-text">{listingData.description}</p>
            </div>

            <div className="divider"></div>

            {/* PayNow Information */}
            {/* {listingData.paynow_qr_url && (
              <div className="info-section">
                <h3 className="section-title">PayNow QR Code</h3>
                <div className="paynow-info">
                  <img src={listingData.paynow_qr_url} alt="PayNow QR Code" className="paynow-qr" />
                  {listingData.paynow_recipient && (
                    <p>Recipient: {listingData.paynow_recipient}</p>
                  )}
                </div>
              </div>
            )} */}

            <div className="divider"></div>

            <div className="seller-section">
              <h3 className="section-title">Seller Information</h3>
              <div className="seller-info">
                <div className="seller-avatar">
                  <div className="seller-initials">{sellerName ? sellerName.split(' ').map(n => n[0]).slice(0,2).join('') : (listingData.ownerID || '').toString().slice(0,2).toUpperCase()}</div>
                </div>
                <div className="seller-details">
                  <div className="seller-name">{sellerName || 'Seller'}</div>
                  <div className="seller-id">ID: {listingData.ownerID}</div>
                </div>
              </div>
            </div>

            <div className="divider"></div>

            {/* Action buttons */}
            <div className="action-buttons">
              {/* <Button variant="secondary" className="contact-button">
                Contact Seller
              </Button> */}
              <Button variant="primary" className="cart-button" onClick={addToCart}>
                Add to Cart
              </Button>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
};

export default ListingDetails;