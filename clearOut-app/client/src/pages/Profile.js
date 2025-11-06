import React, { useEffect, useState } from 'react';
import Navigation from '../components/Navigation';
import Button from '../components/Button';
import Input from '../components/Input';
import '../styles/Profile.css';
import { authService } from '../services/authService';
import { cartOrderService } from '../services/cartOrderService';

const Profile = ({ onLogout, onNavigate, user }) => {  
  const [profileUser, setProfileUser] = useState(user);
  const [loading, setLoading] = useState(!user);
  const [orders, setOrders] = useState([]);
  const [myBroadcasts, setMyBroadcasts] = useState([]);
  const [showEditModal, setShowEditModal] = useState(false);
  const [form, setForm] = useState({ name: '', address: '', email: '', currentPassword: '', newPassword: '', confirmPassword: '' });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!user) {
      const fetchUserData = async () => {
        try {
          const token = localStorage.getItem('supabase_token');
          const currentUser = await authService.getCurrentUser(token);
          setProfileUser(currentUser.user);
        } catch (error) {
          console.error('Failed to fetch user:', error);
        } finally {
          setLoading(false);
        }
      };

      fetchUserData();
    } else {
      setProfileUser(user);
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    const fetchOrders = async () => {
      try {
        const token = localStorage.getItem('supabase_token');
        if (!token) return;
        const res = await cartOrderService.getOrders(token);
        setOrders(res.orders || []);
      } catch (err) {
        console.error('Failed to fetch orders:', err);
      }
    };

    if (profileUser) fetchOrders();
  }, [profileUser]);

  // Fetch broadcasts for this user
  useEffect(() => {
    const fetchBroadcasts = async () => {
      try {
        const token = localStorage.getItem('supabase_token');
        if (!token) return;
        const response = await fetch('http://localhost:5000/broadcasts/my-broadcasts', {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (!response.ok) {
          console.warn('Failed to fetch broadcasts', response.status);
          return;
        }
        const data = await response.json();
        setMyBroadcasts(data.broadcasts || []);
      } catch (err) {
        console.error('Failed to fetch broadcasts:', err);
      }
    };

    if (profileUser) fetchBroadcasts();
  }, [profileUser]);

  const handleOpenEdit = () => {
    setForm({
      name: profileUser.name || '',
      address: profileUser.address || '',
      email: profileUser.email || '',
      currentPassword: '',
      newPassword: '',
      confirmPassword: ''
    });
    setShowEditModal(true);
  };

  const handleChange = (field) => (e) => setForm(prev => ({ ...prev, [field]: e.target.value }));

  const handleSaveProfile = async () => {
    try {
      setSaving(true);
      // validate confirm password
      if (form.newPassword) {
        if (form.newPassword.length < 8) {
          alert('New password must be at least 8 characters');
          setSaving(false);
          return;
        }
        if (form.newPassword !== form.confirmPassword) {
          alert('New password and confirm password do not match');
          setSaving(false);
          return;
        }
      }

      const token = localStorage.getItem('supabase_token');
      // Update profile (name/address/email)
      const profilePayload = { name: form.name, address: form.address };
      if (form.email && form.email !== profileUser.email) profilePayload.email = form.email;

      const response = await fetch('http://localhost:5000/auth/update-profile', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(profilePayload)
      });

      if (!response.ok) {
        const err = await response.json().catch(() => ({}));
        throw new Error(err.error || 'Failed to update profile');
      }

      // If password change requested
      if (form.newPassword) {
        const pwdRes = await fetch('http://localhost:5000/auth/update-password', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({ newPassword: form.newPassword })
        });

        if (!pwdRes.ok) {
          const err = await pwdRes.json().catch(() => ({}));
          throw new Error(err.error || 'Failed to update password');
        }
      }

      // Refresh user
      const currentUser = await authService.getCurrentUser(token);
      setProfileUser(currentUser.user);
      setShowEditModal(false);
      alert('Profile updated successfully');
    } catch (error) {
      console.error('Save profile error:', error);
      alert(error.message || 'Failed to save profile');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="loading">Loading profile...</div>;
  if (!profileUser) return <div className="error">Failed to load user data</div>;

  const userData = {
    name: profileUser.name || 'No name',
    email: profileUser.email || 'No email',
    address: profileUser.address || 'No address provided',
    stats: {
      itemsPurchased: orders.length || 0,
      //itemsListed: profileUser.myListings ? profileUser.myListings.length : 0,
      eventsBroadcasted: myBroadcasts ? myBroadcasts.length : 0,
      memberSince: profileUser.created_at || 'Unknown'
    }
  };

  return (
    <div className="profile-page">
      <Navigation
        onNavigate={onNavigate}
        onLogout={onLogout}
        user={profileUser}
      />

      <main className="profile-content">
        <div className="profile-layout">
          <div className="profile-sidebar">
            <div className="profile-info">
              <div className="profile-avatar">
                <div className="profile-initials">{(userData.name || 'U').charAt(0).toUpperCase()}</div>
              </div>
              <h2 className="profile-name">{userData.name}</h2>
              <p className="profile-email">{userData.email}</p>
              <p className="profile-email">{userData.address}</p>
              <Button variant="primary" className="edit-profile-btn" onClick={handleOpenEdit}>
                Edit Profile
              </Button>

              <div className="account-stats">
                <h3 className="stats-title">Account Stats</h3>
                <div className="stat-item">
                  <span className="stat-label">Items Purchased</span>
                  <span className="stat-value">{userData.stats.itemsPurchased}</span>
                </div>
                {/* <div className="stat-item">
                  <span className="stat-label">Items Listed</span>
                  <span className="stat-value">{userData.stats.itemsListed}</span>
                </div> */}
                <div className="stat-item">
                  <span className="stat-label">Events Broadcasted</span>
                  <span className="stat-value">{userData.stats.eventsBroadcasted}</span>
                </div>
                <div className="stat-item">
                  <span className="stat-label">Member Since</span>
                  <span className="stat-value">{userData.stats.memberSince}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="activity-section">
            <div className="activity-header">
              <h1 className="activity-title">My Profile</h1>
              <p className="activity-subtitle">Manage your account and view your marketplace activity</p>
            </div>

            <div className="history-container">
              <div className="history-content">
                <div className="history-header">
                  <h3 className="history-title">Purchase History</h3>
                  <p className="history-subtitle">Your completed purchases</p>
                </div>

                <div className="order-history">
                  {orders.length > 0 ? (
                    orders.map(order => {
                      const title = order.listings?.title || 'Order';
                      const orderId = order.orderID || order.id || order.orderId;
                      const date = order.created_at ? new Date(order.created_at).toLocaleDateString() : 'Unknown';
                      const total = order.total_amount != null ? order.total_amount : order.totalAmount;
                      const quantity = order.quantity || (order.items ? order.items.reduce((s,i)=>s+(i.quantity||0),0) : 0);

                      return (
                        <div key={orderId || JSON.stringify(order)} className="history-item">
                          <div className="order-details">
                            <h4 className="order-title">{title}</h4>
                            <p className="order-seller">Order ID: {orderId}</p>
                            <p className="order-price">${(total || 0).toLocaleString()}</p>
                          </div>

                          <div className="order-status">
                            <p className="order-date">{date}</p>
                            <p className="order-seller">Qty: {quantity}</p>
                          </div>
                        </div>
                      );
                    })
                  ) : (
                    <div className="no-orders">
                      <p>No purchase history found.</p>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="history-content">
              <div className="history-header">
                <h3 className="history-title">My Broadcasts</h3>
                <p className="history-subtitle">Events you have broadcasted</p>
              </div>

              <div className="broadcast-history">
                {myBroadcasts.length > 0 ? (
                  myBroadcasts.map(b => (
                    <div key={b.broadcastID || b.id} className="history-item">
                      <div className="order-details">
                        <h4 className="order-title">{b.title}</h4>
                        <p className="order-seller">Status: {b.status || 'Unknown'}</p>
                        <p className="order-price">{b.address || ''}</p>
                      </div>
                      <div className="order-status">
                        <p className="order-date">{b.startDate ? new Date(b.startDate).toLocaleString() : 'Unknown'}</p>
                        <p className="order-seller">Ends: {b.endDate ? new Date(b.endDate).toLocaleString() : 'Unknown'}</p>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="no-orders">
                    <p>No broadcasts found.</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </main>

      {showEditModal && (
        <div className="edit-modal-overlay">
          <div className="edit-modal">
            <h3 className="history-title">Edit Profile</h3>
            <div className="form-row">
              <Input label="Name" value={form.name} onChange={handleChange('name')} />
            </div>
            <div className="form-row">
              <Input label="Address" value={form.address} onChange={handleChange('address')} />
            </div>
            <div className="form-row">
              <Input label="Email (optional)" value={form.email} onChange={handleChange('email')} />
            </div>
            <div className="form-row">
              <Input label="New Password (optional)" type="password" value={form.newPassword} onChange={handleChange('newPassword')} minLength={8} />
            </div>
            <div className="form-row">
              <Input label="Confirm New Password" type="password" value={form.confirmPassword} onChange={handleChange('confirmPassword')} minLength={8} />
            </div>

            <div className="modal-actions">
              <Button variant="secondary" onClick={() => setShowEditModal(false)}>Cancel</Button>
              <Button variant="primary" onClick={handleSaveProfile} disabled={saving}>{saving ? 'Saving...' : 'Save'}</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Profile;
