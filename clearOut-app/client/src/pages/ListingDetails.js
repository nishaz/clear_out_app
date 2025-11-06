import React, { useState, useEffect } from 'react';
import Navigation from '../components/Navigation';
import Button from '../components/Button';
import { marketService } from '../services/marketService';
import { cartOrderService } from '../services/cartOrderService';
import { reportService } from '../services/reportService';
import '../styles/ListingDetails.css';

const ListingDetails = ({ onLogout, onNavigate, listing, user }) => {  
  const [activeTab, setActiveTab] = useState('Marketplace');
  const [listingData, setListingData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [sellerName, setSellerName] = useState('');
  const [hasReported, setHasReported] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [reportReason, setReportReason] = useState('');
  const [reporting, setReporting] = useState(false);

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

  // Load listing details if not provided
  useEffect(() => {
    if (listing) {
      setListingData(listing);
      setLoading(false);
    } else {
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

  // Check if user has already reported this listing
  useEffect(() => {
    const checkReportStatus = async () => {
      if (user && listingData) {
        try {
          const reported = await reportService.checkIfReported(listingData.listingID, user.id);
          setHasReported(reported);
        } catch (err) {
          console.error('Error checking report status:', err);
          setHasReported(false); // Reset on error
        }
      }
    };
    checkReportStatus();
  }, [user, listingData]);

  // Reset reported status when listing changes
  useEffect(() => {
    setHasReported(false);
  }, [listing]);

  const handleTabChange = (tabId) => {
    setActiveTab(tabId.charAt(0).toUpperCase() + tabId.slice(1));
  };

  const handleBack = () => {
    onNavigate('marketplace');
  };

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

  const handleFlagClick = () => {
    if (!user) {
      alert('Please login to report a listing');
      return;
    }
    
    if (hasReported) {
      alert('You have already reported this listing. Our team will review it shortly.');
      return;
    }

    setShowReportModal(true);
  };

  const submitReport = async () => {
    if (!reportReason.trim()) {
      alert('Please provide a reason for reporting this listing');
      return;
    }

    try {
      setReporting(true);
      await reportService.reportListing(
        listingData.listingID, 
        reportReason, 
        user.id
      );
      
      setHasReported(true);
      setShowReportModal(false);
      setReportReason('');
      alert('Thank you for reporting this listing. Our team will review it shortly.');
    } catch (err) {
      console.error('Error submitting report:', err);
      alert('Failed to submit report: ' + err.message);
    } finally {
      setReporting(false);
    }
  };

  const closeReportModal = () => {
    setShowReportModal(false);
    setReportReason('');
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
          <button 
            className={`flag-button ${hasReported ? 'reported' : ''}`}
            onClick={handleFlagClick}
            title={hasReported ? "You've reported this listing" : "Report this listing"}
          >
            <svg width="50" height="40" viewBox="0 0 50 40" fill="none" xmlns="http://www.w3.org/2000/svg">
              <rect y="0.904053" width="50" height="38.1919" rx="8" fill={hasReported ? "#6B7280" : "#EF4444"}/>
              <path fillRule="evenodd" clipRule="evenodd" d="M16.5162 15.0959V13.0779C16.5162 12.0979 17.0702 11.2009 17.9472 10.7619L18.2312 10.6199C19.2513 10.1098 20.3835 9.86533 21.5232 9.90903C22.6629 9.95273 23.7731 10.2832 24.7512 10.8699C25.3423 11.2247 26.0031 11.4475 26.6883 11.5229C27.3736 11.5984 28.0671 11.5247 28.7212 11.3069L32.0102 10.2109C32.2039 10.1465 32.4118 10.1372 32.6105 10.1842C32.8092 10.2311 32.9909 10.3325 33.1352 10.4769C33.2796 10.6212 33.381 10.8029 33.4279 11.0016C33.4749 11.2003 33.4656 11.4082 33.4012 11.6019L31.5812 17.0649L33.4052 21.6259C33.4608 21.7651 33.4875 21.9141 33.4835 22.0639C33.4795 22.2137 33.4449 22.3611 33.3819 22.4971C33.3189 22.6331 33.2287 22.7547 33.117 22.8546C33.0053 22.9545 32.8743 23.0305 32.7322 23.0779L29.3542 24.2039C28.4264 24.5132 27.4427 24.6181 26.4705 24.5114C25.4984 24.4048 24.5608 24.089 23.7222 23.5859C23.0327 23.1721 22.2499 22.939 21.4464 22.908C20.6428 22.8771 19.8445 23.0494 19.1252 23.4089L18.5162 23.7139V29.0959C18.5162 29.3611 18.4108 29.6155 18.2233 29.803C18.0357 29.9906 17.7814 30.0959 17.5162 30.0959C17.251 30.0959 16.9966 29.9906 16.8091 29.803C16.6215 29.6155 16.5162 29.3611 16.5162 29.0959V23.0959V15.0959Z" fill="white"/>
            </svg>
          </button>
        </section>

        {/* Report Modal with fixed class names */}
        {showReportModal && (
          <div className="report-modal-overlay">
            <div className="report-modal">
              <h3 className="report-modal-title">Report Listing</h3>
              <p className="report-modal-text">
                Please provide a reason for reporting "{listingData.title}"
              </p>
              <textarea
                className="report-reason-input"
                value={reportReason}
                onChange={(e) => setReportReason(e.target.value)}
                placeholder="Please describe the issue with this listing..."
                rows="4"
              />
              <div className="report-modal-actions">
                <Button 
                  variant="danger" 
                  onClick={submitReport}
                  disabled={reporting}
                >
                  {reporting ? 'Submitting...' : 'Submit Report'}
                </Button>
                <Button variant="cancel" onClick={closeReportModal}>
                  Cancel
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Rest of your existing JSX remains the same */}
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
            {!isAdmin && (
              <div className="action-buttons">
                <Button variant="primary" className="cart-button" onClick={addToCart}>
                  Add to Cart
                </Button>
              </div>
            )}
          </div>
        </section>
      </main>
    </div>
  );
};

export default ListingDetails;