import React, { useState } from 'react';
import Navigation from '../components/Navigation';
import Button from '../components/Button';
import '../styles/ListingDetails.css';

const ListingDetails = ({ onLogout, onNavigate, listing, user }) => {  
  const [activeTab, setActiveTab] = useState('Marketplace');
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);

  const handleTabChange = (tabId) => {
    setActiveTab(tabId.charAt(0).toUpperCase() + tabId.slice(1));
  };

  const handleBack = () => {
    onNavigate('marketplace');
  };

  // Sample listing data (in a real app, this would come from props or API)
  const listingData = listing || {
    id: 1,
    title: 'MacBook Pro 16-inch',
    price: 499,
    category: 'Electronics',
    postedDate: '2 days ago',
    condition: {
      status: 'Excellent',
      description: 'Like new, minimal wear',
      color: '#10B981'
    },
    description: 'Excellent condition MacBook Pro with M2 chip, 16GB RAM, 512GB SSD. Perfect for professionals and creatives. This laptop has been my daily driver for the past year and has served me incredibly well. I\'m only selling because I\'m upgrading to the newer model. Comes with original charger, box, and documentation. No scratches or dents, screen is pristine. Battery health is still at 95%. This is a fantastic machine for video editing, programming, design work, or any demanding tasks.',
    location: {
      area: 'Downtown Seattle, WA',
      address: '1234 Pine Street, Seattle, WA 98101',
      notes: 'Pickup preferred, delivery available within 10 miles'
    },
    seller: {
      name: 'John Smith',
      initials: 'JS',
      rating: 4.8,
      reviews: 23,
      memberSince: '2022'
    },
    images: [
      'https://api.builder.io/api/v1/image/assets/TEMP/c3438e6a9889b33f55e07fcfebba3f327bcab737?width=1108',
      'https://api.builder.io/api/v1/image/assets/TEMP/9fc810470cd4f3dbb85c77ce420a1e9f897ae0db?width=154',
      'https://api.builder.io/api/v1/image/assets/TEMP/d0457e23c4f788c3cb13b61dbe3f05639ee05251?width=156',
      'https://api.builder.io/api/v1/image/assets/TEMP/a4b69e730b0f5c88981543cc422529af8d4249c3?width=156',
      'https://api.builder.io/api/v1/image/assets/TEMP/ab290dcd30c45cdb25a3f0d2d0b121afc04eb9d7?width=156'
    ]
  };

  return (
    <div className="listing-details">
      <Navigation 
        activeTab={activeTab} 
        onTabChange={handleTabChange} 
        onLogout={onLogout} 
        onNavigate={onNavigate} 
        user={user}  // ADD user prop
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
              src={listingData.images[selectedImageIndex]} 
              alt={listingData.title} 
              className="main-image" 
            />
            <div className="image-thumbnails">
              {listingData.images.slice(1).map((image, index) => (
                <img
                  key={index + 1}
                  src={image}
                  alt={`${listingData.title} view ${index + 2}`}
                  className={`thumbnail ${selectedImageIndex === index + 1 ? 'active' : ''}`}
                  onClick={() => setSelectedImageIndex(index + 1)}
                />
              ))}
            </div>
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
              <span className="posted-date">Posted {listingData.postedDate}</span>
            </div>

            <div className="divider"></div>

            {/* Condition */}
            <div className="info-section">
              <h3 className="section-title">Condition</h3>
              <div className="condition-info">
                <div 
                  className="condition-indicator" 
                  style={{ backgroundColor: listingData.condition.color }}
                ></div>
                <span className="condition-status">{listingData.condition.status}</span>
                <span className="condition-description">- {listingData.condition.description}</span>
              </div>
            </div>

            <div className="divider"></div>

            {/* Description */}
            <div className="info-section">
              <h3 className="section-title">Description</h3>
              <p className="description-text">{listingData.description}</p>
            </div>

            <div className="divider"></div>

            {/* Location */}
            <div className="info-section">
              <h3 className="section-title">Location</h3>
              <div className="location-info">
                <div className="location-header">
                  <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path fillRule="evenodd" clipRule="evenodd" d="M5.04999 4.05011C6.36281 2.73729 8.14338 1.99976 9.99999 1.99976C11.8566 1.99976 13.6372 2.73729 14.95 4.05011C16.2628 5.36293 17.0003 7.1435 17.0003 9.00011C17.0003 10.8567 16.2628 12.6373 14.95 13.9501L9.99999 18.9001L5.04999 13.9501C4.3999 13.3001 3.88422 12.5284 3.53239 11.6791C3.18057 10.8297 2.99948 9.91943 2.99948 9.00011C2.99948 8.0808 3.18057 7.17049 3.53239 6.32116C3.88422 5.47184 4.3999 4.70013 5.04999 4.05011ZM9.99999 11.0001C10.5304 11.0001 11.0391 10.7894 11.4142 10.4143C11.7893 10.0393 12 9.53055 12 9.00011C12 8.46968 11.7893 7.96097 11.4142 7.5859C11.0391 7.21083 10.5304 7.00011 9.99999 7.00011C9.46955 7.00011 8.96085 7.21083 8.58577 7.5859C8.2107 7.96097 7.99999 8.46968 7.99999 9.00011C7.99999 9.53055 8.2107 10.0393 8.58577 10.4143C8.96085 10.7894 9.46955 11.0001 9.99999 11.0001Z" fill="black"/>
                  </svg>
                  <span className="location-area">{listingData.location.area}</span>
                </div>
                <p className="location-address">{listingData.location.address}</p>
                <p className="location-notes">{listingData.location.notes}</p>
              </div>
            </div>

            <div className="divider"></div>

            {/* Seller information */}
            <div className="seller-section">
              <h3 className="section-title">Seller Information</h3>
              <div className="seller-info">
                <div className="seller-avatar">
                  <span className="seller-initials">{listingData.seller.initials}</span>
                </div>
                <div className="seller-details">
                  <div className="seller-name">{listingData.seller.name}</div>
                  <div className="seller-rating">
                    <svg width="16" height="17" viewBox="0 0 16 17" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <path d="M7.23919 2.84154C7.47919 2.10474 8.52159 2.10474 8.76079 2.84154L9.61679 5.47514C9.66908 5.63553 9.77075 5.77528 9.90724 5.87442C10.0437 5.97356 10.2081 6.02702 10.3768 6.02714H13.1464C13.9216 6.02714 14.2432 7.01914 13.6168 7.47514L11.3768 9.10234C11.24 9.20156 11.1382 9.34155 11.0859 9.50222C11.0335 9.6629 11.0334 9.83601 11.0856 9.99674L11.9416 12.6303C12.1816 13.3671 11.3376 13.9807 10.7096 13.5247L8.46959 11.8975C8.33295 11.7983 8.16843 11.7449 7.99959 11.7449C7.83074 11.7449 7.66622 11.7983 7.52959 11.8975L5.28959 13.5247C4.66239 13.9807 3.81919 13.3671 4.05839 12.6303L4.91439 9.99674C4.96652 9.83601 4.96643 9.6629 4.91412 9.50222C4.86181 9.34155 4.75996 9.20156 4.62319 9.10234L2.38399 7.47594C1.75759 7.01994 2.07999 6.02794 2.85439 6.02794H5.62319C5.79202 6.02798 5.95655 5.97461 6.0932 5.87546C6.22986 5.77631 6.33165 5.63646 6.38399 5.47594L7.23999 2.84234L7.23919 2.84154Z" fill="black"/>
                    </svg>
                    <span className="rating-value">{listingData.seller.rating}</span>
                    <span className="separator">•</span>
                    <span className="review-count">{listingData.seller.reviews} reviews</span>
                    <span className="separator">•</span>
                    <span className="member-since">Member since {listingData.seller.memberSince}</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="divider"></div>

            {/* Action buttons */}
            <div className="action-buttons">
              <Button variant="secondary" className="contact-button">
                Contact Seller
              </Button>
              <Button variant="primary" className="cart-button">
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