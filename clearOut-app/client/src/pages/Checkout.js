import React, { useState } from 'react';
import Navigation from '../components/Navigation';
import Button from '../components/Button';
import Input from '../components/Input';
import '../styles/Checkout.css';

const Checkout = ({ onLogout, onNavigate, checkoutData, user }) => { 
  const [activeTab, setActiveTab] = useState('Food Rescue');
  const [paymentMethod, setPaymentMethod] = useState('card');
  const [formData, setFormData] = useState({
    email: '',
    phone: '',
    cardName: '',
    cardNumber: '',
    expiryDate: '',
    cvv: '',
    pickupInstructions: ''
  });

  // Default order data if none provided
  const defaultOrders = [
    { name: 'Fresh Salad Mix', seller: 'Green Garden Bistro', quantity: 2, price: 8.00 },
    { name: 'Assorted Pastries', seller: 'Sunrise Bakery', quantity: 1, price: 15.00 },
    { name: 'Grilled Fish Portions', seller: 'Ocean View Seafood', quantity: 1, price: 25.00 }
  ];

  const orderItems = checkoutData?.cartItems || defaultOrders;
  const subtotal = orderItems.reduce((total, item) => total + item.price, 0);
  const tax = Math.round(subtotal * 0.08 * 100) / 100;
  const total = subtotal + tax;

  const handleTabChange = (tabId) => {
    setActiveTab(tabId.charAt(0).toUpperCase() + tabId.slice(1));
  };

  const handleInputChange = (field) => (e) => {
    setFormData(prev => ({
      ...prev,
      [field]: e.target.value
    }));
  };

  const handleBackToCart = () => {
    onNavigate('cart');
  };

  const handleCompleteOrder = (e) => {
    e.preventDefault();
    // Handle order completion
    console.log('Order completed with data:', formData);
    // In a real app, this would submit to an API
    alert('Order completed successfully!');
    onNavigate('home');
  };

  return (
    <div className="checkout-page">
      <Navigation 
        activeTab={activeTab} 
        onTabChange={handleTabChange} 
        onLogout={onLogout} 
        onNavigate={onNavigate} 
        user={user}  // ADD user prop
      />

      <main className="checkout-content">
        <div className="checkout-header">
          <button className="back-to-cart" onClick={handleBackToCart}>
            ← Back to Cart
          </button>
          <h1 className="checkout-title">Checkout</h1>
        </div>

        <form onSubmit={handleCompleteOrder} className="checkout-form">
          <div className="checkout-layout">
            {/* Left Column */}
            <div className="form-sections">
              {/* Contact Information */}
              <section className="form-section">
                <h2 className="section-title">Contact Information</h2>
                <div className="form-row">
                  <Input
                    label="Email Address"
                    type="email"
                    placeholder="your@email.com"
                    value={formData.email}
                    onChange={handleInputChange('email')}
                    required
                    className="form-field"
                  />
                  <Input
                    label="Phone Number"
                    type="tel"
                    placeholder="(555) 123-4567"
                    value={formData.phone}
                    onChange={handleInputChange('phone')}
                    required
                    className="form-field"
                  />
                </div>
              </section>

              {/* Payment Method */}
              <section className="form-section">
                <h2 className="section-title">Payment Method</h2>
                
                <div className="payment-options">
                  <label className="payment-option">
                    <input
                      type="radio"
                      name="paymentMethod"
                      value="card"
                      checked={paymentMethod === 'card'}
                      onChange={(e) => setPaymentMethod(e.target.value)}
                    />
                    <span className="payment-label">Credit/Debit Card</span>
                  </label>
                </div>

                {paymentMethod === 'card' && (
                  <div className="card-details">
                    <Input
                      label="Name on Card"
                      placeholder="John Doe"
                      value={formData.cardName}
                      onChange={handleInputChange('cardName')}
                      required
                    />
                    
                    <Input
                      label="Card Number"
                      placeholder="1234 5678 9012 3456"
                      value={formData.cardNumber}
                      onChange={handleInputChange('cardNumber')}
                      required
                    />
                    
                    <div className="form-row">
                      <Input
                        label="Expiry Date"
                        placeholder="MM/YY"
                        value={formData.expiryDate}
                        onChange={handleInputChange('expiryDate')}
                        required
                        className="form-field"
                      />
                      <Input
                        label="CVV"
                        placeholder="123"
                        value={formData.cvv}
                        onChange={handleInputChange('cvv')}
                        required
                        className="form-field"
                      />
                    </div>
                  </div>
                )}

                <div className="payment-options">
                  <label className="payment-option">
                    <input
                      type="radio"
                      name="paymentMethod"
                      value="cash"
                      checked={paymentMethod === 'cash'}
                      onChange={(e) => setPaymentMethod(e.target.value)}
                    />
                    <span className="payment-label">Pay with Cash at Pickup</span>
                  </label>
                </div>
              </section>

              {/* Pickup Instructions */}
              <section className="form-section">
                <h2 className="section-title">Pickup Instructions</h2>
                <Input
                  type="textarea"
                  placeholder="Enter any special pickup instructions..."
                  value={formData.pickupInstructions}
                  onChange={handleInputChange('pickupInstructions')}
                  rows={4}
                />
              </section>
            </div>

            {/* Right Column - Order Summary */}
            <div className="order-summary-section">
              <div className="order-summary">
                <h2 className="summary-title">Order Summary</h2>
                
                <div className="order-items">
                  {orderItems.map((item, index) => (
                    <div key={index} className="order-item">
                      <div className="item-info">
                        <h4 className="item-name">{item.name}</h4>
                        <p className="item-seller">{item.seller} × {item.quantity}</p>
                      </div>
                      <span className="item-price">${item.price.toFixed(2)}</span>
                    </div>
                  ))}
                </div>

                <div className="summary-calculations">
                  <div className="summary-row">
                    <span className="summary-label">Subtotal</span>
                    <span className="summary-value">${subtotal.toFixed(2)}</span>
                  </div>
                  
                  <div className="summary-row">
                    <span className="summary-label">Tax</span>
                    <span className="summary-value">${tax.toFixed(2)}</span>
                  </div>
                  
                  <div className="summary-divider"></div>
                  
                  <div className="summary-row total-row">
                    <span className="summary-label">Total</span>
                    <span className="summary-value">${total.toFixed(2)}</span>
                  </div>
                </div>

                <Button
                  type="submit"
                  variant="success"
                  size="large"
                  width="full"
                  className="complete-order-btn"
                >
                  Complete Order
                </Button>

                <p className="terms-text">
                  By completing your order, you agree to our Terms of Service and Privacy Policy
                </p>
              </div>
            </div>
          </div>
        </form>
      </main>
    </div>
  );
};

export default Checkout;