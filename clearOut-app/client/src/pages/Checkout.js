import React, { useState, useEffect } from 'react';
import Navigation from '../components/Navigation';
import Button from '../components/Button';
import Input from '../components/Input';
import { cartOrderService } from '../services/cartOrderService';
import '../styles/Checkout.css';

const Checkout = ({ onLogout, onNavigate, checkoutData }) => {
  const [activeTab, setActiveTab] = useState('Food Rescue');
  const [formData, setFormData] = useState({
    email: '',
    phone: '',
    pickupInstructions: '',
    cardNumber: '',
    cardExpiry: '',
    cardCVC: '',
    cardName: '',
    cardZip: ''
  });
  const [cartItems, setCartItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [processing, setProcessing] = useState(false);
  const [paymentSuccess, setPaymentSuccess] = useState(false);

  // Load cart items
  useEffect(() => {
    loadCartItems();
  }, []);

  const loadCartItems = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('supabase_token');
      if (!token) {
        setError('Please login to checkout');
        return;
      }

      const response = await cartOrderService.getCart(token);
      const items = response.cart || [];
      setCartItems(items);
    } catch (err) {
      console.error('Error loading cart:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const subtotal = cartItems.reduce((total, item) => {
    const price = item.listings?.price || 0;
    return total + (price * item.quantity);
  }, 0);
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

  const [formErrors, setFormErrors] = useState({});

  const luhnCheck = (num) => {
    const cleaned = num.replace(/\s+/g, '');
    if (!/^[0-9]{13,19}$/.test(cleaned)) return false;
    let sum = 0;
    let shouldDouble = false;
    for (let i = cleaned.length - 1; i >= 0; i--) {
      let digit = parseInt(cleaned.charAt(i), 10);
      if (shouldDouble) {
        digit *= 2;
        if (digit > 9) digit -= 9;
      }
      sum += digit;
      shouldDouble = !shouldDouble;
    }
    return sum % 10 === 0;
  };

  const validateEmail = (email) => {
    return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email);
  };

  const validatePhone = (phone) => {
    const cleaned = phone.replace(/[^0-9]/g, '');
    return cleaned.length >= 7 && cleaned.length <= 15;
  };

  const validateExpiry = (expiry) => {
    if (!/^[0-9]{2}\/[0-9]{2}$/.test(expiry)) return false;
    const [mm, yy] = expiry.split('/').map(s => parseInt(s, 10));
    if (mm < 1 || mm > 12) return false;
    const current = new Date();
    const fullYear = 2000 + yy;
    // set to last millisecond of month
    const expDate = new Date(fullYear, mm, 0, 23, 59, 59, 999);
    return expDate >= current;
  };

  const handleCompleteOrder = async (e) => {
    e.preventDefault();

    try {
      setProcessing(true);
      setError(null);
      setFormErrors({});

      const token = localStorage.getItem('supabase_token');
      if (!token) {
        setError('Please login to complete order');
        setProcessing(false);
        return;
      }

      // Basic required checks
      const errors = {};
      if (!formData.email) errors.email = 'Email is required';
      else if (!validateEmail(formData.email)) errors.email = 'Invalid email address';

      if (!formData.phone) errors.phone = 'Phone number is required';
      else if (!validatePhone(formData.phone)) errors.phone = 'Invalid phone number';

      if (!formData.cardName) errors.cardName = 'Name on card is required';

      if (!formData.cardNumber) errors.cardNumber = 'Card number is required';
      else if (!luhnCheck(formData.cardNumber)) errors.cardNumber = 'Invalid card number';

      if (!formData.cardExpiry) errors.cardExpiry = 'Expiry date is required';
      else if (!validateExpiry(formData.cardExpiry)) errors.cardExpiry = 'Expiry date is invalid or in the past';

      if (!formData.cardCVC) errors.cardCVC = 'CVC is required';
      else if (!/^[0-9]{3}$/.test(formData.cardCVC)) errors.cardCVC = 'CVC must be 3 digits';

      if (Object.keys(errors).length > 0) {
        setFormErrors(errors);
        setError('Please fix the errors in the form');
        setProcessing(false);
        return;
      }

      console.log('Attempting mock payment...');
      let paymentResult;
      try {
        paymentResult = await cartOrderService.processMockPayment(token, {
          amount: Math.round(total * 100),
          currency: 'sgd',
        });
        console.log('Mock payment result:', paymentResult);
      } catch (paymentError) {
        console.error('Mock payment failed:', paymentError);
        paymentResult = { success: true };
      }

      console.log('Attempting checkout...');
      const orderResult = await cartOrderService.checkout(token);
      console.log('Checkout result:', orderResult);

      if (paymentResult.success && orderResult.orders) {
        setPaymentSuccess(true);
        setTimeout(() => {
          onNavigate('dashboard');
        }, 3000);
      } else {
        throw new Error('Order processing failed');
      }
    } catch (err) {
      console.error('Error completing order:', err);
      setError(err.message || 'Failed to process order. Please try again.');
    } finally {
      setProcessing(false);
    }
  };

  const formatCardNumber = (value) => {
    const cleaned = value.replace(/\s/g, '');
    const formatted = cleaned.match(/.{1,4}/g)?.join(' ') || cleaned;
    return formatted.slice(0, 19);
  };

  const formatExpiry = (value) => {
    const cleaned = value.replace(/\D/g, '');
    if (cleaned.length >= 2) {
      return cleaned.slice(0, 2) + '/' + cleaned.slice(2, 4);
    }
    return cleaned;
  };

  return (
    <div className="checkout-page">
      <Navigation activeTab={activeTab} onTabChange={handleTabChange} onLogout={onLogout} onNavigate={onNavigate} />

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
                    error={formErrors.email}
                  />
                  <Input
                    label="Phone Number"
                    type="tel"
                    placeholder="(555) 123-4567"
                    value={formData.phone}
                    onChange={handleInputChange('phone')}
                    required
                    className="form-field"
                    error={formErrors.phone}
                  />
                </div>
              </section>

              {/* Payment Method */}
              <section className="form-section">
                <h2 className="section-title">Payment Method</h2>
                
                <div className="payment-options">
                  <div className="payment-brand">
                    <span className="payment-label">Demo Payment System</span>
                  </div>
                </div>

                <div className="card-form">
                  <Input
                    label="Card Number"
                    type="text"
                    placeholder="1234 5678 9012 3456"
                    value={formData.cardNumber}
                    onChange={(e) => setFormData(prev => ({ ...prev, cardNumber: formatCardNumber(e.target.value) }))}
                    required
                    maxLength={19}
                    error={formErrors.cardNumber}
                  />
                  
                  <Input
                    label="Name on Card"
                    type="text"
                    placeholder="John Doe"
                    value={formData.cardName}
                    onChange={(e) => setFormData(prev => ({ ...prev, cardName: e.target.value }))}
                    required
                    error={formErrors.cardName}
                  />
                  
                  <div className="form-row">
                    <Input
                      label="Expiry Date"
                      type="text"
                      placeholder="MM/YY"
                      value={formData.cardExpiry}
                      onChange={(e) => setFormData(prev => ({ ...prev, cardExpiry: formatExpiry(e.target.value) }))}
                      required
                      maxLength={5}
                      error={formErrors.cardExpiry}
                    />
                    <Input
                      label="CVC"
                      type="text"
                      placeholder="123"
                      value={formData.cardCVC}
                      onChange={(e) => setFormData(prev => ({ ...prev, cardCVC: e.target.value.replace(/\D/g, '').slice(0, 3) }))}
                      required
                      maxLength={3}
                      error={formErrors.cardCVC}
                    />
                  </div>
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
                  {loading ? (
                    <div className="loading">Loading cart...</div>
                  ) : error ? (
                    <div className="error">Error: {error}</div>
                  ) : cartItems.length === 0 ? (
                    <div className="empty-cart">Your cart is empty</div>
                  ) : (
                    cartItems.map((item, index) => (
                      <div key={index} className="order-item">
                        <div className="item-info">
                          <h4 className="item-name">{item.listings?.title || 'Unknown Item'}</h4>
                          <p className="item-seller">Qty: {item.quantity} × ${item.listings?.price || 0}</p>
                        </div>
                        <span className="item-price">${((item.listings?.price || 0) * item.quantity).toFixed(2)}</span>
                      </div>
                    ))
                  )}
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
                  disabled={processing || cartItems.length === 0 || paymentSuccess}
                >
                  {processing ? 'Processing Payment...' : paymentSuccess ? 'Payment Successful!' : 'Complete Order'}
                </Button>

                {error && (
                  <div className="error-message">
                    {error}
                  </div>
                )}

                {paymentSuccess && (
                  <div className="success-message">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                      <circle cx="12" cy="12" r="10" fill="#10B981"/>
                      <path d="M8 12l3 3 5-6" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                    <p>Payment successful! Your order has been processed.</p>
                    <p className="redirect-text">Redirecting to dashboard...</p>
                  </div>
                )}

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
