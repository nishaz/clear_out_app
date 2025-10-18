import React, { useState, useEffect } from 'react';
import Navigation from '../components/Navigation';
import Button from '../components/Button';
import { marketService } from '../services/marketService';

const SellerDashboard = ({ onLogout, onNavigate }) => {
  const [activeTab, setActiveTab] = useState('Dashboard');
  const [sales, setSales] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const handleTabChange = (tabId) => {
    setActiveTab(tabId.charAt(0).toUpperCase() + tabId.slice(1));
  };

  // Load seller's orders on component mount
  useEffect(() => {
    loadSales();
  }, []);

  const loadSales = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('supabase_token');
      if (!token) {
        setError('Please login to view sales');
        return;
      }

      const response = await marketService.getSales(token);
      setSales(response.sales || []);
    } catch (err) {
      console.error('Error loading sales:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmOrder = async (orderId, note = '') => {
    try {
      const token = localStorage.getItem('supabase_token');
      if (!token) {
        alert('Please login to confirm orders');
        return;
      }

      await marketService.sellerConfirm(token, orderId, note);
      alert('Order confirmed successfully!');
      loadSales(); // Refresh the list
    } catch (err) {
      console.error('Error confirming order:', err);
      alert('Failed to confirm order: ' + err.message);
    }
  };

  const handleRejectOrder = async (orderId, note = '') => {
    const reason = prompt('Please provide a reason for rejection:');
    if (!reason) return;

    try {
      const token = localStorage.getItem('supabase_token');
      if (!token) {
        alert('Please login to reject orders');
        return;
      }

      await marketService.sellerReject(token, orderId, reason);
      alert('Order rejected successfully!');
      loadSales(); // Refresh the list
    } catch (err) {
      console.error('Error rejecting order:', err);
      alert('Failed to reject order: ' + err.message);
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'pending_payment': return '#f59e0b';
      case 'awaiting_seller_confirmation': return '#3b82f6';
      case 'paid': return '#10b981';
      case 'rejected': return '#ef4444';
      case 'cancelled': return '#6b7280';
      default: return '#6b7280';
    }
  };

  return (
    <div className="seller-dashboard">
      <Navigation activeTab={activeTab} onTabChange={handleTabChange} onLogout={onLogout} onNavigate={onNavigate} />

      <main className="dashboard-content">
        <div className="dashboard-header">
          <h1 className="dashboard-title">Seller Dashboard</h1>
          <span className="orders-count">{sales.length} orders</span>
        </div>

        <div className="orders-section">
          {loading ? (
            <div className="loading">Loading sales...</div>
          ) : error ? (
            <div className="error">Error: {error}</div>
          ) : sales.length === 0 ? (
            <div className="no-orders">No orders found</div>
          ) : (
            <div className="orders-list">
              {sales.map(order => (
                <div key={order.orderID} className="order-card">
                  <div className="order-header">
                    <h3 className="order-id">Order #{order.orderID}</h3>
                    <span 
                      className="order-status"
                      style={{ backgroundColor: getStatusColor(order.status) }}
                    >
                      {order.status.replace('_', ' ').toUpperCase()}
                    </span>
                  </div>

                  <div className="order-details">
                    <div className="order-info">
                      <p><strong>Buyer:</strong> {order.users?.name || order.users?.email || 'Unknown'}</p>
                      <p><strong>Listing:</strong> {order.listings?.title || 'Unknown Item'}</p>
                      <p><strong>Quantity:</strong> {order.quantity}</p>
                      <p><strong>Total:</strong> ${order.total_amount}</p>
                      <p><strong>Created:</strong> {new Date(order.created_at).toLocaleDateString()}</p>
                      {order.buyer_paid_at && (
                        <p><strong>Paid:</strong> {new Date(order.buyer_paid_at).toLocaleDateString()}</p>
                      )}
                    </div>

                    <div className="order-actions">
                      {order.status === 'awaiting_seller_confirmation' && (
                        <>
                          <Button
                            variant="success"
                            onClick={() => handleConfirmOrder(order.orderID)}
                            className="confirm-btn"
                          >
                            Confirm Payment
                          </Button>
                          <Button
                            variant="danger"
                            onClick={() => handleRejectOrder(order.orderID)}
                            className="reject-btn"
                          >
                            Reject Order
                          </Button>
                        </>
                      )}
                      {order.status === 'pending_payment' && (
                        <p className="pending-message">Waiting for buyer payment...</p>
                      )}
                      {order.status === 'paid' && (
                        <p className="completed-message">✓ Order completed</p>
                      )}
                      {order.status === 'rejected' && (
                        <p className="rejected-message">✗ Order rejected</p>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default SellerDashboard;
