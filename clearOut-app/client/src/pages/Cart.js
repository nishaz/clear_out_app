import React, { useState } from 'react';
import Navigation from '../components/Navigation';
import Button from '../components/Button';
import Input from '../components/Input';
import '../styles/Cart.css';

const Cart = ({ onLogout, onNavigate, user }) => { 
  const [activeTab, setActiveTab] = useState('Food Rescue');
  const [promoCode, setPromoCode] = useState('');
  const [cartItems, setCartItems] = useState([
    {
      id: 1,
      name: 'Fresh Salad Mix',
      seller: 'Green Garden Bistro',
      originalPrice: 12,
      discountedPrice: 4,
      quantity: 2,
      pickupTime: '5:00 PM - 7:00 PM'
    }
  ]);

  const handleTabChange = (tabId) => {
    setActiveTab(tabId.charAt(0).toUpperCase() + tabId.slice(1));
  };

  const updateQuantity = (itemId, newQuantity) => {
    if (newQuantity <= 0) {
      removeItem(itemId);
      return;
    }
    setCartItems(items =>
      items.map(item =>
        item.id === itemId ? { ...item, quantity: newQuantity } : item
      )
    );
  };

  const removeItem = (itemId) => {
    setCartItems(items => items.filter(item => item.id !== itemId));
  };

  const calculateSubtotal = () => {
    return cartItems.reduce((total, item) => total + (item.discountedPrice * item.quantity), 0);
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
        user={user}  // ADD user prop
      />

      <main className="cart-content">
        <div className="cart-header">
          <h1 className="cart-title">Your Cart</h1>
          <span className="items-count">{cartItems.length} items</span>
        </div>

        <div className="cart-layout">
          {/* Cart Items */}
          <div className="cart-items-section">
            {cartItems.length > 0 ? (
              cartItems.map(item => (
                <div key={item.id} className="cart-item">
                  <div className="item-details">
                    <h3 className="item-name">{item.name}</h3>
                    <p className="item-seller">{item.seller}</p>
                    <div className="item-pricing">
                      <span className="original-price">${item.originalPrice}</span>
                      <span className="discounted-price">${item.discountedPrice}</span>
                    </div>
                    <div className="pickup-info">
                      <span className="pickup-label">Pickup:</span>
                      <span className="pickup-time">{item.pickupTime}</span>
                    </div>
                  </div>
                  
                  <div className="item-actions">
                    <button 
                      className="remove-btn"
                      onClick={() => removeItem(item.id)}
                    >
                      Remove
                    </button>
                    <div className="quantity-controls">
                      <button 
                        className="quantity-btn"
                        onClick={() => updateQuantity(item.id, item.quantity - 1)}
                      >
                        -
                      </button>
                      <span className="quantity">{item.quantity}</span>
                      <button 
                        className="quantity-btn"
                        onClick={() => updateQuantity(item.id, item.quantity + 1)}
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