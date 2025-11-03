import React, { useEffect, useMemo, useState } from 'react';
import Navigation from '../components/Navigation';
import Button from '../components/Button';
import Dropdown from '../components/Dropdown';
import Input from '../components/Input';
import { supabase } from '../services/supabaseClient';
import { api } from '../utils/api';
import '../styles/AdminFunctions.css';
import '../components/AdminComponents/AdminComponents.css';

const AdminFunctions = ({ onLogout, onNavigate, user }) => {
  const [activeTab, setActiveTab] = useState('listings');
  const [currentUser, setCurrentUser] = useState(user);
  const [accessLoading, setAccessLoading] = useState(true);
  const [accessDenied, setAccessDenied] = useState(false);

  useEffect(() => {
    checkAdminAccess();
  }, []);

  const checkAdminAccess = async () => {
    try {
      if (user) {
        setCurrentUser(user);
        setAccessDenied(user.role !== 'admin');
        setAccessLoading(false);
        return;
      }

      const userData = localStorage.getItem('user');
      if (userData) {
        const parsed = JSON.parse(userData);
        setCurrentUser(parsed);
        setAccessDenied(parsed.role !== 'admin');
      } else {
        setAccessDenied(true);
      }
    } catch (error) {
      console.error('Error checking admin access:', error);
      setAccessDenied(true);
    } finally {
      setAccessLoading(false);
    }
  };

  // ---------------- Manage Flagged Posts ----------------
  const [flaggedListings, setFlaggedListings] = useState([]);
  const [flagsLoading, setFlagsLoading] = useState(true);
  const [modalListing, setModalListing] = useState(null);
  const [modalBusy, setModalBusy] = useState(false);
  const [notifyType, setNotifyType] = useState('warning');
  const [notifyMessage, setNotifyMessage] = useState('');

  const fetchFlaggedListings = async () => {
    try {
      setFlagsLoading(true);

      const { data, error } = await supabase
        .from('reports')
        .select(`
          "reportID",
          created_at,
          reason,
          status,
          listing_id,
          listing_owner_id,
          users:listing_owner_id ( email, name ),
          listings:listing_id ( * )
        `)
        .in('status', ['open', 'confirmed'])
        .order('created_at', { ascending: false });

      if (error) throw error;

      const map = new Map();
      for (const r of data || []) {
        const key = r.listing_id;
        const ownerEmail = r.users?.email || 'Unknown';
        const rawListing = r.listings || {};
        const listingTitle = rawListing.title || '(Untitled)';
        const listingDesc = rawListing.description || '';

        if (!map.has(key)) {
          map.set(key, {
            id: r.listing_id,
            listing_id: r.listing_id,
            owner_id: r.listing_owner_id,
            user_email: ownerEmail,
            raw_listing: rawListing,
            title: listingTitle,
            description: listingDesc,
            reports: [],
            reports_count: 0,
            latest_reason: r.reason,
            first_reported_at: r.created_at,
            last_reported_at: r.created_at,
            any_confirmed: r.status === 'confirmed',
            latest_confirmed_at: r.status === 'confirmed' ? r.created_at : null,
          });
        }

        const bucket = map.get(key);
        bucket.reports.push(r);
        bucket.reports_count += 1;

        if (new Date(r.created_at) > new Date(bucket.last_reported_at)) {
          bucket.last_reported_at = r.created_at;
          bucket.latest_reason = r.reason;
        }
        if (new Date(r.created_at) < new Date(bucket.first_reported_at)) {
          bucket.first_reported_at = r.created_at;
        }
        if (r.status === 'confirmed') {
          bucket.any_confirmed = true;
          if (!bucket.latest_confirmed_at || new Date(r.created_at) > new Date(bucket.latest_confirmed_at)) {
            bucket.latest_confirmed_at = r.created_at;
          }
        }
      }

      const grouped = Array.from(map.values()).sort(
        (a, b) => new Date(b.last_reported_at) - new Date(a.last_reported_at)
      );

      setFlaggedListings(grouped);
    } catch (error) {
      console.error('Error fetching flagged reports:', error);
      alert('Error loading flagged reports: ' + error.message);
    } finally {
      setFlagsLoading(false);
    }
  };

  const unflagListing = async (listingId) => {
    try {
      const now = new Date().toISOString();
      const { error } = await supabase
        .from('reports')
        .update({ status: 'dismissed', dismissed_at: now })
        .eq('listing_id', listingId)
        .in('status', ['open', 'confirmed']);

      if (error) throw error;

      alert('Reports dismissed for this listing');
      fetchFlaggedListings();
    } catch (error) {
      console.error('Error dismissing reports:', error);
      alert('Error: ' + error.message);
    }
  };

  const handleConfirmFlag = async () => {
    if (!modalListing) return;
    try {
      setModalBusy(true);
      const now = new Date().toISOString();
      const { error } = await supabase
        .from('reports')
        .update({ status: 'confirmed', confirmed_at: now })
        .eq('listing_id', modalListing.listing.listing_id)
        .eq('status', 'open');

      if (error) throw error;

      alert('Report(s) confirmed. Consider notifying the user below.');
      setModalListing(null);
      fetchFlaggedListings();
    } catch (error) {
      console.error('Error confirming report(s):', error);
      alert('Error confirming report(s): ' + error.message);
    } finally {
      setModalBusy(false);
    }
  };

  const handleRemovePost = async () => {
    if (!modalListing) return;
    try {
      setModalBusy(true);
      const { error } = await supabase
        .from('listings')
        .delete()
        .eq('"listingID"', modalListing.listing.listing_id);

      if (error) throw error;

      alert('Post removed successfully');
      setModalListing(null);
      fetchFlaggedListings();
    } catch (error) {
      console.error('Error removing post:', error);
      alert('Error removing post: ' + error.message);
    } finally {
      setModalBusy(false);
    }
  };

  const sendNotification = async () => {
    if (!modalListing) return;
    try {
      const payload = {
        userID: modalListing.listing.owner_id,
        listingID: modalListing.listing.listing_id,
        title: 'Admin Notice',
        message: notifyMessage,
        type: notifyType,
      };

      await api.post('/notifications/create', payload);

      alert('Notification sent successfully');
      setNotifyMessage('');
    } catch (error) {
      console.error('Error sending notification:', error);
      alert('Error sending notification: ' + error.message);
    }
  };

  // ---------------- Manage Suspensions ----------------
  const [users, setUsers] = useState([]);
  const [suspensionsLoading, setSuspensionsLoading] = useState(true);
  const [selectedUserToSuspend, setSelectedUserToSuspend] = useState('');
  const [suspensionReason, setSuspensionReason] = useState('');
  const [suspensionDays, setSuspensionDays] = useState(7);
  const [minFlagCount, setMinFlagCount] = useState(1);

  const suspensionOptions = useMemo(
    () => [
      { value: 1, label: '1 Day' },
      { value: 3, label: '3 Days' },
      { value: 7, label: '1 Week' },
      { value: 30, label: '1 Month' }
    ],
    []
  );

  const fetchUsersWithFlagCounts = async () => {
    try {
      setSuspensionsLoading(true);

      const { data: usersData, error: usersError } = await supabase
        .from('users')
        .select('*')
        .order('created_at', { ascending: false });

      if (usersError) throw usersError;

      const { data: flagAgg, error: flagErr } = await supabase
        .from('reports')
        .select('listing_owner_id, count:reportID')
        .in('status', ['open', 'confirmed']);

      if (flagErr) throw flagErr;

      const countMap = new Map();
      (flagAgg || []).forEach(row => {
        countMap.set(row.listing_owner_id, Number(row.count) || 0);
      });

      const merged = (usersData || []).map(u => ({ ...u, flagged_count: countMap.get(u.id) || 0 }));
      setUsers(merged);
    } catch (error) {
      console.error('Error fetching users/flag counts:', error);
      alert('Error loading users: ' + error.message);
    } finally {
      setSuspensionsLoading(false);
    }
  };

  const unsuspendedUsers = useMemo(() => users.filter(u => u.status !== 'suspended'), [users]);
  const suspendedUsers = useMemo(() => users.filter(u => u.status === 'suspended'), [users]);

  const usersByMinFlags = useMemo(() => {
    return [...users].filter(u => (u.flagged_count || 0) >= Number(minFlagCount)).sort((a, b) => (b.flagged_count || 0) - (a.flagged_count || 0));
  }, [users, minFlagCount]);

  const suspendUser = async () => {
    if (!selectedUserToSuspend || !suspensionReason) return;
    try {
      const endsAt = new Date();
      endsAt.setDate(endsAt.getDate() + Number(suspensionDays));

      const { error } = await supabase
        .from('users')
        .update({ status: 'suspended', suspension_reason: suspensionReason, suspended_until: endsAt.toISOString() })
        .eq('id', selectedUserToSuspend);

      if (error) throw error;

      alert(`User suspended for ${suspensionDays} day(s) successfully`);
      setSelectedUserToSuspend('');
      setSuspensionReason('');
      fetchUsersWithFlagCounts();
    } catch (error) {
      console.error('Error suspending user:', error);
      alert('Error suspending user: ' + error.message);
    }
  };

  const liftSuspension = async (userId) => {
    try {
      const { error } = await supabase
        .from('users')
        .update({ status: 'active', suspension_reason: null, suspended_until: null })
        .eq('id', userId);

      if (error) throw error;

      alert('Suspension lifted successfully');
      fetchUsersWithFlagCounts();
    } catch (error) {
      console.error('Error lifting suspension:', error);
      alert('Error lifting suspension: ' + error.message);
    }
  };

  // ---------------- Ban Users ----------------
  const [banUsers, setBanUsers] = useState([]);
  const [banSelectedUser, setBanSelectedUser] = useState('');
  const [banReason, setBanReason] = useState('');
  const [banLoading, setBanLoading] = useState(true);

  const fetchUsersForBan = async () => {
    try {
      setBanLoading(true);
      const { data, error } = await supabase.from('users').select('*').neq('status', 'banned').order('created_at', { ascending: false });
      if (error) throw error;
      setBanUsers(data || []);
    } catch (error) {
      console.error('Error fetching users for ban:', error);
      alert('Error loading users: ' + error.message);
    } finally {
      setBanLoading(false);
    }
  };

  const handleBan = async () => {
    if (!window.confirm('Permanently ban this user? This action cannot be undone.')) return;
    try {
      const { error } = await supabase
        .from('users')
        .update({ status: 'banned', ban_reason: banReason, banned_at: new Date().toISOString() })
        .eq('id', banSelectedUser);

      if (error) throw error;
      alert('User banned permanently');
      setBanSelectedUser('');
      setBanReason('');
      fetchUsersForBan();
    } catch (error) {
      console.error('Error banning user:', error);
      alert('Error banning user: ' + error.message);
    }
  };

  useEffect(() => {
    if (!accessLoading && !accessDenied) {
      fetchFlaggedListings();
      fetchUsersWithFlagCounts();
      fetchUsersForBan();
    }
  }, [accessLoading, accessDenied]);

  if (accessLoading) {
    return (
      <div className="admin-page">
        <div className="loading-container">Checking admin access...</div>
      </div>
    );
  }

  if (accessDenied) {
    return (
      <div className="admin-page">
        <div className="access-denied">
          <h2>Access Denied</h2>
          <p>You need administrator privileges to access this page.</p>
          <p>Your role: {currentUser?.role || 'Not found'}</p>
          <button onClick={() => (window.location.href = '/')}>Go to Home</button>
        </div>
      </div>
    );
  }

  const activeUsersForBan = banUsers.filter((u) => u.status !== 'banned');

  return (
    <div className="admin-page">
      <Navigation activeTab={activeTab} onTabChange={(t) => setActiveTab(t)} onLogout={onLogout} onNavigate={onNavigate} user={user} />

      <div className="admin-content-wrapper">
        <div className="admin-sidebar">
          <h2 className="admin-sidebar-title">Admin Panel</h2>
          <div className="user-display">
            <p>Logged in as: <strong>{currentUser?.email}</strong></p>
            <p>Role: <strong>{currentUser?.role}</strong></p>
          </div>
          <nav className="admin-sidebar-nav">
            <button className={`admin-nav-btn ${activeTab === 'listings' ? 'active' : ''}`} onClick={() => setActiveTab('listings')}>
              Manage Flagged Posts
            </button>
            <button className={`admin-nav-btn ${activeTab === 'suspension' ? 'active' : ''}`} onClick={() => setActiveTab('suspension')}>
              Suspend Users
            </button>
            <button className={`admin-nav-btn ${activeTab === 'ban' ? 'active' : ''}`} onClick={() => setActiveTab('ban')}>
              Ban Users
            </button>
          </nav>
        </div>

        <div className="admin-main-content">
          {activeTab === 'listings' && (
            flagsLoading ? (
              <div className="admin-section"><div className="loading-state">Loading flagged reports...</div></div>
            ) : (
              <div className="admin-section">
                <div className="admin-section-header">
                  <h2>Manage Flagged Posts</h2>
                  <p>Review and take action on reported content</p>
                </div>

                <div className="listings-container">
                  {flaggedListings.length === 0 ? (
                    <div className="empty-state"><p>No flagged listings to review</p></div>
                  ) : (
                    flaggedListings.map((listing) => (
                      <div key={listing.listing_id} className="listing-card">
                        <div className="listing-header">
                          <h3 className="listing-title">{listing.title}</h3>
                          {listing.raw_listing?.price && <span className="listing-price">${listing.raw_listing.price}</span>}
                          <div className="listing-meta">
                            <span className="user-info">Posted by: <strong>{listing.user_email}</strong></span>
                            <span className="flag-count">Reports on this listing: <strong>{listing.reports_count}</strong></span>
                          </div>
                        </div>

                        {listing.raw_listing?.images && listing.raw_listing.images.length > 0 && (
                          <div className="listing-thumb-wrapper">
                            <img className="listing-thumb" src={Array.isArray(listing.raw_listing.images) ? listing.raw_listing.images[0] : listing.raw_listing.images} alt={listing.title} />
                          </div>
                        )}

                        <div className="listing-details">
                          <div className="detail-item"><label>Latest Reason:</label><span>{listing.latest_reason}</span></div>
                          <div className="detail-item"><label>First Reported:</label><span>{new Date(listing.first_reported_at).toLocaleString()}</span></div>
                          <div className="detail-item"><label>Last Reported:</label><span>{new Date(listing.last_reported_at).toLocaleString()}</span></div>
                          {listing.any_confirmed && (<div className="detail-item"><label>Last Confirmed:</label><span>{new Date(listing.latest_confirmed_at).toLocaleString()}</span></div>)}
                          <div className="detail-item"><label>Description:</label><p className="listing-description">{listing.description}</p></div>
                        </div>

                        <div className="listing-actions">
                          <div className="flag-actions">
                            <Button variant="success" size="small" onClick={() => { setModalListing({ listing, type: 'confirm' }); setNotifyType('warning'); setNotifyMessage(`Your post "${listing.title}" has been flagged down for: ${listing.latest_reason}`); }}>Confirm Flag</Button>
                            <Button variant="danger" size="small" onClick={() => {setModalListing({ listing, type: 'remove' }); setNotifyType('warning'); setNotifyMessage(`Your post "${listing.title}" has been removed`); }}>Remove Post</Button>
                          </div>

                          <Button variant="secondary" size="small" onClick={() => unflagListing(listing.listing_id)}>Dismiss Reports</Button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )
          )}

          {activeTab === 'suspension' && (
            suspensionsLoading ? (
              <div className="admin-section"><div className="loading-state">Loading users...</div></div>
            ) : (
              <div className="admin-section">
                <div className="admin-section-header">
                  <h2>Suspend Users</h2>
                  <p>Pick any user to temporarily suspend. Filter by minimum flag count for context.</p>
                </div>

                <div className="flag-overview">
                  <h3>Flag Overview</h3>
                  <Dropdown label="Minimum Flag Count" value={minFlagCount} onChange={(e) => setMinFlagCount(Number(e.target.value))} options={[{ value: 1, label: 'Flag count: 1+' }, { value: 2, label: 'Flag count: 2+' }, { value: 3, label: 'Flag count: 3+' }]} />
                  {usersByMinFlags.length === 0 ? (<p>No users match this flag count.</p>) : (
                    <ul className="flag-overview-list">{usersByMinFlags.map(u => (<li key={u.id}><strong>{u.email}</strong> — {u.flagged_count} flag(s)</li>))}</ul>
                  )}

                </div>

                <div className="suspension-grid">
                  <div className="suspension-form">
                    <h3>Suspend User</h3>

                    <Dropdown label="Select User to Suspend" value={selectedUserToSuspend} onChange={(e) => setSelectedUserToSuspend(e.target.value)} options={unsuspendedUsers.map(user => ({ value: user.id, label: `${user.email} - ${user.name} (${user.role}) • ${user.flagged_count} flags` }))} placeholder="Choose a user..." />

                    <Input label="Suspension Reason" type="textarea" value={suspensionReason} onChange={(e) => setSuspensionReason(e.target.value)} placeholder="Reason for suspension..." rows={3} />

                    <Dropdown label="Suspension Duration" value={suspensionDays} onChange={(e) => setSuspensionDays(parseInt(e.target.value))} options={suspensionOptions} />

                    <Button variant="warning" onClick={suspendUser} disabled={!selectedUserToSuspend || !suspensionReason} width="full">Suspend User</Button>
                  </div>

                  <div className="suspended-users">
                    <h3>Currently Suspended Users</h3>
                    {suspendedUsers.length === 0 ? (<div className="empty-state"><p>No active suspensions</p></div>) : (
                      suspendedUsers.map(user => (
                        <div key={user.id} className="suspended-user-card">
                          <div className="user-header"><h4>{user.email}</h4><span className="flag-badge">{user.flagged_count} flag(s)</span></div>
                          <div className="user-details"><p><strong>Suspended Until:</strong> {user.suspended_until ? new Date(user.suspended_until).toLocaleDateString() : '-'}</p><p><strong>Reason:</strong> {user.suspension_reason || '-'}</p></div>
                          <Button variant="success" size="small" onClick={() => liftSuspension(user.id)}>Lift Suspension</Button>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            )
          )}

          {activeTab === 'ban' && (
            banLoading ? (
              <div className="admin-section"><div className="loading-state">Loading users...</div></div>
            ) : (
              <div className="admin-section">
                <div className="admin-section-header"><h2>Permanently Ban Users</h2><p className="warning-text">Use this for serious violations only. This action is permanent and cannot be undone.</p></div>

                <div className="ban-form-container">
                  <Dropdown label="Select User to Ban" value={banSelectedUser} onChange={(e) => setBanSelectedUser(e.target.value)} options={activeUsersForBan.map((u) => ({ value: u.id, label: `${u.email} - ${u.name} (${u.role})` }))} placeholder="Choose a user..." />
                  <Input label="Ban Reason" type="textarea" value={banReason} onChange={(e) => setBanReason(e.target.value)} placeholder="Reason for permanent ban..." rows={4} />
                  <Button variant="danger" onClick={handleBan} disabled={!banSelectedUser || !banReason} width="full">Permanently Ban User</Button>
                </div>
              </div>
            )
          )}

        </div>
      </div>

      {modalListing && (
        <div className="modal-overlay">
          <div className="modal">
            <h3 className="modal-title">{modalListing.type === 'confirm' ? 'Confirm Flag' : 'Remove Post'}</h3>

            {modalListing.type === 'confirm' ? (
              <>
                <p className="modal-text">This will mark the report(s) for this post as <b>confirmed</b>. You may notify the user below.</p>
                <div className="notify-user-section">
                  <h4>Notify User</h4>
                  <Dropdown label="Notification Type" value={notifyType} onChange={(e) => setNotifyType(e.target.value)} options={[{ value: 'warning', label: 'Warning' }, { value: 'violation', label: 'Policy Violation' }, { value: 'removal', label: 'Content Removal' }]} />
                  <Input label="Message" type="textarea" value={notifyMessage} onChange={(e) => setNotifyMessage(e.target.value)} placeholder="Enter notification message..." rows={3} />
                  <Button variant="primary" onClick={sendNotification} width="fit">Send Notification</Button>
                </div>
              </>
            ) : (
              <p className="modal-text">This will permanently remove the post from the platform. This action cannot be undone.</p>
            )}

            <div className="modal-actions">
              <Button variant={modalListing.type === 'confirm' ? 'success' : 'danger'} onClick={modalListing.type === 'confirm' ? handleConfirmFlag : handleRemovePost} disabled={modalBusy}>{modalBusy ? 'Working…' : (modalListing.type === 'confirm' ? 'Confirm Flag' : 'Remove Post')}</Button>
              <Button variant="cancel" onClick={() => setModalListing(null)}>Cancel</Button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default AdminFunctions;
