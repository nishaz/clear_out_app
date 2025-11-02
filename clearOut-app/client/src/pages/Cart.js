import React, { useState, useEffect } from 'react';
import Navigation from '../components/Navigation';
import Button from '../components/Button';
import Input from '../components/Input';
import { cartOrderService } from '../services/cartOrderService';
import '../styles/Cart.css';

const Cart = ({ onLogout, onNavigate, user }) => { 
  const [activeTab, setActiveTab] = useState('Food Rescue');
  const [promoCode, setPromoCode] = useState('');
  const [cartItems, setCartItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const handleTabChange = (tabId) => {
    setActiveTab(tabId.charAt(0).toUpperCase() + tabId.slice(1));
  };

  // Load cart items on component mount
  useEffect(() => {
    loadCartItems();
  }, []);

  const loadCartItems = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('supabase_token');
      if (!token) {
        setError('Please login to view cart');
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

  const updateQuantity = async (listingID, newQuantity) => {
    try {
      const token = localStorage.getItem('supabase_token');
      if (!token) {
        alert('Please login to update cart');
        return;
      }

      if (newQuantity <= 0) {
        await removeItem(listingID);
        return;
      }

      await cartOrderService.updateCartItem(token, listingID, newQuantity);
      setCartItems(items =>
        items.map(item =>
          item.listingID === listingID ? { ...item, quantity: newQuantity } : item
        )
      );
    } catch (err) {
      console.error('Error updating quantity:', err);
      alert('Failed to update quantity: ' + err.message);
    }
  };

  const removeItem = async (listingID) => {
    try {
      const token = localStorage.getItem('supabase_token');
      if (!token) {
        alert('Please login to remove items');
        return;
      }

      await cartOrderService.removeFromCart(token, listingID);
      setCartItems(items => items.filter(item => item.listingID !== listingID));
    } catch (err) {
      console.error('Error removing item:', err);
      alert('Failed to remove item: ' + err.message);
    }
  };

  const calculateSubtotal = () => {
    return cartItems.reduce((total, item) => {
      const price = item.listings?.price || 0;
      return total + (price * item.quantity);
    }, 0);
  };

  const calculateTax = () => {
    return Math.round(calculateSubtotal() * 0.08 * 100) / 100; // 8% tax
  };

  const calculateTotal = () => {
    return calculateSubtotal() + calculateTax();
  };

  const applyPromoCode = () => {
    // Handle promo code logic
    console.log('Applying promo code:', promoCode);
  };

  const proceedToCheckout = () => {
    onNavigate('checkout', { cartItems, total: calculateTotal() });
  };

  const continueShopping = () => {
    onNavigate('marketplace');
  };

  return (
    <div className="cart-page">
      <Navigation 
        activeTab={activeTab} 
        onTabChange={handleTabChange} 
        onLogout={onLogout} 
        onNavigate={onNavigate} 
        user={user}  
      />

      <main className="cart-content">
        <div className="cart-header">
          <h1 className="cart-title">Your Cart</h1>
          <span className="items-count">{cartItems.length} items</span>
        </div>

        <div className="cart-layout">
          {/* Cart Items */}
          <div className="cart-items-section">
            {loading ? (
              <div className="loading">Loading cart...</div>
            ) : error ? (
              <div className="error">Error: {error}</div>
            ) : cartItems.length > 0 ? (
              cartItems.map(item => (
                <div key={item.id} className="cart-item">
                  <div className="item-details">
                    <h3 className="item-name">{item.listings?.title || 'Unknown Item'}</h3>
                    <p className="item-seller">Seller ID: {item.listings?.ownerID}</p>
                    <div className="item-pricing">
                      <span className="discounted-price">${item.listings?.price || 0}</span>
                    </div>
                    <div className="pickup-info">
                      <span className="pickup-label">Category:</span>
                      <span className="pickup-time">{item.listings?.category || 'N/A'}</span>
                    </div>
                  </div>
                  
                  <div className="item-actions">
                    <button 
                      className="remove-btn"
                      onClick={() => removeItem(item.listingID)}
                    >
                      Remove
                    </button>
                    <div className="quantity-controls">
                      <button 
                        className="quantity-btn"
                        onClick={() => updateQuantity(item.listingID, item.quantity - 1)}
                      >
                        -
                      </button>
                      <span className="quantity">{item.quantity}</span>
                      <button 
                        className="quantity-btn"
                        onClick={() => updateQuantity(item.listingID, item.quantity + 1)}
                      >
                        +
                      </button>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="empty-cart">
                <p>Your cart is empty</p>
                <Button variant="primary" onClick={continueShopping}>
                  Continue Shopping
                </Button>
              </div>
            )}
          </div>

          {/* Order Summary */}
          <div className="order-summary">
            <h2 className="summary-title">Order Summary</h2>
            
            <div className="summary-row">
              <span className="summary-label">Subtotal</span>
              <span className="summary-value">${calculateSubtotal().toFixed(2)}</span>
            </div>
            
            <div className="summary-row">
              <span className="summary-label">Tax</span>
              <span className="summary-value">${calculateTax().toFixed(2)}</span>
            </div>
            
            <div className="summary-divider"></div>
            
            <div className="summary-row total-row">
              <span className="summary-label">Total</span>
              <span className="summary-value">${calculateTotal().toFixed(2)}</span>
            </div>

            <div className="promo-section">
              <div className="promo-input-container">
                <Input
                  placeholder="Promo code"
                  value={promoCode}
                  onChange={(e) => setPromoCode(e.target.value)}
                  className="promo-input"
                />
                <Button 
                  variant="primary" 
                  size="small"
                  onClick={applyPromoCode}
                  className="apply-btn"
                >
                  Apply
                </Button>
              </div>
            </div>

            <div className="checkout-actions">
              <Button 
                variant="success" 
                size="large" 
                width="full"
                onClick={proceedToCheckout}
                disabled={cartItems.length === 0}
              >
                Proceed to Checkout
              </Button>
              
              <button 
                className="continue-shopping-link"
                onClick={continueShopping}
              >
                Continue Shopping
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default Cart;