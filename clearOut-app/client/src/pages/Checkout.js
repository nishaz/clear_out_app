import React, { useState, useEffect } from 'react';
import Navigation from '../components/Navigation';
import Button from '../components/Button';
import Input from '../components/Input';
import { cartOrderService } from '../services/cartOrderService';
import '../styles/Checkout.css';

const Checkout = ({ onLogout, onNavigate, checkoutData }) => {
  const [activeTab, setActiveTab] = useState('Food Rescue');
  const [paymentMethod, setPaymentMethod] = useState('paynow');
  const [formData, setFormData] = useState({
    email: '',
    phone: '',
    pickupInstructions: ''
  });
  const [cartItems, setCartItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [orders, setOrders] = useState([]);
  const [processing, setProcessing] = useState(false);

  // Load cart items on component mount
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

  const handleCompleteOrder = async (e) => {
    e.preventDefault();
    
    try {
      setProcessing(true);
      const token = localStorage.getItem('supabase_token');
      if (!token) {
        alert('Please login to complete order');
        return;
      }

      // Create orders from cart
      const response = await cartOrderService.checkout(token);
      setOrders(response.orders || []);
      
      alert('Orders created successfully! Please proceed with PayNow payment.');
    } catch (err) {
      console.error('Error completing order:', err);
      alert('Failed to create order: ' + err.message);
    } finally {
      setProcessing(false);
    }
  };

  const handleMarkPaid = async (orderId) => {
    try {
      const token = localStorage.getItem('supabase_token');
      if (!token) {
        alert('Please login to mark payment');
        return;
      }

      await cartOrderService.markBuyerPaid(token, orderId);
      alert('Payment marked successfully! Seller will confirm soon.');
      onNavigate('dashboard');
    } catch (err) {
      console.error('Error marking payment:', err);
      alert('Failed to mark payment: ' + err.message);
    }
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
                      value="paynow"
                      checked={paymentMethod === 'paynow'}
                      onChange={(e) => setPaymentMethod(e.target.value)}
                    />
                    <span className="payment-label">PayNow QR Code (Singapore)</span>
                  </label>
                </div>

                {paymentMethod === 'paynow' && (
                  <div className="paynow-info">
                    <p>After creating your order, you will receive PayNow QR codes for each seller. Scan the QR code with your banking app to complete payment.</p>
                  </div>
                )}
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
                  disabled={processing || cartItems.length === 0}
                >
                  {processing ? 'Processing...' : 'Complete Order'}
                </Button>

                {/* Show PayNow instructions after order creation */}
                {orders.length > 0 && (
                  <div className="paynow-instructions">
                    <h3>PayNow Payment Instructions</h3>
                    {orders.map(order => (
                      <div key={order.orderId} className="payment-instruction">
                        <h4>Order #{order.orderId}</h4>
                        <p>Total: ${order.totalAmount}</p>
                        {order.paynow_qr_url && (
                          <div className="qr-code">
                            <img src={order.paynow_qr_url} alt="PayNow QR Code" />
                          </div>
                        )}
                        {order.paynow_recipient && (
                          <p>PayNow Recipient: {order.paynow_recipient}</p>
                        )}
                        <Button
                          variant="primary"
                          onClick={() => handleMarkPaid(order.orderId)}
                          className="mark-paid-btn"
                        >
                          I've Paid via PayNow
                        </Button>
                      </div>
                    ))}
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
