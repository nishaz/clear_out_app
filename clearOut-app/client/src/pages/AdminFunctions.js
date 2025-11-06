import React, { useEffect, useMemo, useState } from 'react';
import Navigation from '../components/Navigation';
import Button from '../components/Button';
import Dropdown from '../components/Dropdown';
import Input from '../components/Input';
import { supabase } from '../services/supabaseClient';
import { reportService } from '../services/reportService';
import '../styles/AdminFunctions.css';
import '../components/AdminComponents/AdminComponents.css';

const safeStringify = (obj) => {
  try {
    return JSON.stringify(obj);
  } catch {
    try {
      return JSON.stringify(obj, Object.getOwnPropertyNames(obj));
    } catch {
      return String(obj);
    }
  }
};

const errMsg = (e) => {
  if (!e) return 'Unknown error';
  if (typeof e === 'string') return e;
  if (e.message) return e.message;
  if (e.details) return e.details;
  return safeStringify(e);
};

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
      console.error('Error checking admin access:', safeStringify(error));
      setAccessDenied(true);
    } finally {
      setAccessLoading(false);
    }
  };

  // ------------------------------- Manage Flagged Posts --------------------------------------------
  const [flaggedListings, setFlaggedListings] = useState([]);
  const [flagsLoading, setFlagsLoading] = useState(true);
  const [modalListing, setModalListing] = useState(null);
  const [modalBroadcast, setModalBroadcast] = useState(null);
  const [modalBusy, setModalBusy] = useState(false);
  const [notifyType, setNotifyType] = useState('warning');
  const [notifyMessage, setNotifyMessage] = useState('');

  const fetchFlaggedListings = async () => {
    try {
      setFlagsLoading(true);

      // Only open/confirmed 
      const { data: reportsData, error: reportsError } = await supabase
        .from('reports')
        .select('*')
        .in('status', ['open', 'confirmed'])
        .order('created_at', { ascending: false });
      if (reportsError) throw reportsError;

      if (!reportsData || reportsData.length === 0) {
        setFlaggedListings([]);
        setFlagsLoading(false);
        return;
      }

      const listingIds = [...new Set(reportsData.map((r) => r.listing_id))];

      const { data: listingsData, error: listingsError } = await supabase
        .from('listings')
        .select('*')
        .in('"listingID"', listingIds);
      if (listingsError) throw listingsError;

      const ownerIds = [...new Set((listingsData || []).map((l) => l.ownerID))];

      const { data: usersData, error: usersError } = await supabase
        .from('users')
        .select('id, email, name')
        .in('id', ownerIds);
      if (usersError) throw usersError;

      const listingsMap = new Map();
      (listingsData || []).forEach((l) => listingsMap.set(l.listingID, l));

      const usersMap = new Map();
      (usersData || []).forEach((u) => usersMap.set(u.id, { email: u.email, name: u.name }));

      const map = new Map();
      for (const r of reportsData) {
        const key = r.listing_id;
        const rawListing = listingsMap.get(r.listing_id) || {};
        const listingTitle = rawListing.title || '(Untitled)';
        const listingDesc = rawListing.description || '';
        const listingOwnerId = rawListing.ownerID || 'Unknown';
        const ownerInfo = usersMap.get(listingOwnerId) || { email: 'Unknown', name: 'Unknown' };

        if (!map.has(key)) {
          map.set(key, {
            id: r.listing_id,
            listing_id: r.listing_id,
            owner_id: listingOwnerId,
            user_email: ownerInfo.email,
            user_name: ownerInfo.name,
            raw_listing: rawListing,
            title: listingTitle,
            description: listingDesc,
            reports: [],
            reports_count: 0,
            latest_reason: r.reason,
            first_reported_at: r.created_at,
            last_reported_at: r.created_at,
            any_confirmed: r.status === 'confirmed',
            latest_confirmed_at: r.status === 'confirmed' ? r.created_at : null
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
      console.error('Error fetching flagged reports:', safeStringify(error));
      alert('Error loading flagged reports: ' + errMsg(error));
    } finally {
      setFlagsLoading(false);
    }
  };

  // Dismiss 
  const unflagListing = async (listingId) => {
    try {
      const now = new Date().toISOString();

      // 1) Ensure listing is active (restored)
      const { error: lErr } = await supabase
        .from('listings')
        .update({ status: 'active', updated_at: now })
        .eq('"listingID"', listingId);
      if (lErr) throw lErr;

      // 2) Dismiss reports
      const { error } = await supabase
        .from('reports')
        .update({ status: 'dismissed', dismissed_at: now })
        .eq('listing_id', listingId)
        .in('status', ['open', 'confirmed']);
      if (error) throw error;

      alert('Report(s) dismissed. Listing remains visible.');
      fetchFlaggedListings();
    } catch (error) {
      console.error('Error dismissing reports:', safeStringify(error));
      alert('Error: ' + errMsg(error));
    }
  };

  //increment owner's users.flagged_count
  const incrementOwnerFlagCount = async (listingId) => {
    try {
      const { data: listing, error: lErr } = await supabase
        .from('listings')
        .select('"ownerID"')
        .eq('"listingID"', listingId)
        .single();
      if (lErr || !listing?.ownerID) return;

      const { data: userRow, error: uErr } = await supabase
        .from('users')
        .select('flagged_count')
        .eq('id', listing.ownerID)
        .single();
      if (uErr) return;

      const current = Number(userRow?.flagged_count ?? 0);
      await supabase
        .from('users')
        .update({ flagged_count: current + 1 })
        .eq('id', listing.ownerID);
    } catch (e) {
      console.warn('[incrementOwnerFlagCount] ignored:', safeStringify(e));
    }
  };

  // Confirm 
  const handleConfirmFlag = async () => {
    if (!modalListing) return;
    try {
      setModalBusy(true);
      const now = new Date().toISOString();

      // Confirm open reports
      const { error } = await supabase
        .from('reports')
        .update({ status: 'confirmed', confirmed_at: now })
        .eq('listing_id', modalListing.listing.listing_id)
        .eq('status', 'open');
      if (error) throw error;

      // Increment owner's flagged_count
      await incrementOwnerFlagCount(modalListing.listing.listing_id);

      // Notify (best-effort)
      try {
        await reportService.notifyListingOwner(
          modalListing.listing.listing_id,
          'confirmed',
          notifyMessage ||
            `Your post "${modalListing.listing.title}" has been flagged for: ${modalListing.listing.latest_reason}`
        );
      } catch (nerr) {
        console.warn('Notify listing owner failed (non-fatal):', safeStringify(nerr));
      }

      alert('Report confirmed and owner notified.');
      setModalListing(null);
      setNotifyMessage('');
      fetchFlaggedListings();
    } catch (error) {
      console.error('Error confirming report(s):', safeStringify(error));
      alert('Error confirming report(s): ' + errMsg(error));
    } finally {
      setModalBusy(false);
    }
  };

  // Delete = soft-delete listing + mark all related reports removed
  const handleRemovePost = async () => {
    if (!modalListing) return;
    try {
      setModalBusy(true);
      const now = new Date().toISOString();

      // 1) Mark related reports as 'removed'
      const { error: repErr } = await supabase
        .from('reports')
        .update({ status: 'removed', dismissed_at: now })
        .eq('listing_id', modalListing.listing.listing_id)
        .in('status', ['open', 'confirmed', 'dismissed']);
      if (repErr) throw repErr;

      // 2) Soft-delete listing
      const { error: listErr } = await supabase
        .from('listings')
        .update({ status: 'removed', updated_at: now })
        .eq('"listingID"', modalListing.listing.listing_id);
      if (listErr) throw listErr;

      try {
        await reportService.notifyListingOwner(
          modalListing.listing.listing_id,
          'removed',
          notifyMessage || `Your post "${modalListing.listing.title}" has been removed for policy violations.`
        );
      } catch (nerr) {
        console.warn('Notify listing owner failed (non-fatal):', safeStringify(nerr));
      }

      alert('Post deleted and owner notified.');
      setModalListing(null);
      setNotifyMessage('');
      fetchFlaggedListings();
    } catch (error) {
      console.error('Error removing post:', safeStringify(error));
      alert('Error removing post: ' + errMsg(error));
    } finally {
      setModalBusy(false);
    }
  };

  // --------------------------------------------- Manage Flagged Broadcasts ----------------------
  const [flaggedBroadcasts, setFlaggedBroadcasts] = useState([]);
  const [broadcastsLoading, setBroadcastsLoading] = useState(true);

  const fetchFlaggedBroadcasts = async () => {
    try {
      setBroadcastsLoading(true);

      const { data: reportsData, error: reportsError } = await supabase
        .from('broadcast_reports')
        .select('*')
        .in('status', ['open', 'confirmed'])
        .order('created_at', { ascending: false });
      if (reportsError) throw reportsError;

      if (!reportsData || reportsData.length === 0) {
        setFlaggedBroadcasts([]);
        setBroadcastsLoading(false);
        return;
      }

      const broadcastIds = [...new Set(reportsData.map((r) => r.broadcast_id))];

      const { data: broadcastsData, error: broadcastsError } = await supabase
        .from('broadcasts')
        .select('*')
        .in('"broadcastID"', broadcastIds);
      if (broadcastsError) throw broadcastsError;

      const ownerIds = [...new Set((broadcastsData || []).map((b) => b.ownerID))];

      const { data: usersData, error: usersError } = await supabase
        .from('users')
        .select('id, email')
        .in('id', ownerIds);
      if (usersError) throw usersError;

      const broadcastsMap = new Map();
      (broadcastsData || []).forEach((b) => broadcastsMap.set(b.broadcastID, b));

      const usersMap = new Map();
      (usersData || []).forEach((u) => usersMap.set(u.id, u.email));

      const map = new Map();
      for (const r of reportsData) {
        const key = r.broadcast_id;
        const rawBroadcast = broadcastsMap.get(r.broadcast_id) || {};
        const broadcastTitle = rawBroadcast.title || '(Untitled Broadcast)';
        const broadcastDescription = rawBroadcast.description || '';
        const broadcastAddress = rawBroadcast.address || '';
        const broadcastOwnerId = rawBroadcast.ownerID || 'Unknown';
        const ownerEmail = usersMap.get(broadcastOwnerId) || 'Unknown';

        if (!map.has(key)) {
          map.set(key, {
            id: r.broadcast_id,
            broadcast_id: r.broadcast_id,
            owner_id: broadcastOwnerId,
            owner_email: ownerEmail,
            raw_broadcast: rawBroadcast,
            title: broadcastTitle,
            description: broadcastDescription,
            address: broadcastAddress,
            reports: [],
            reports_count: 0,
            latest_reason: r.reason,
            first_reported_at: r.created_at,
            last_reported_at: r.created_at,
            any_confirmed: r.status === 'confirmed',
            latest_confirmed_at: r.status === 'confirmed' ? r.created_at : null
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

      setFlaggedBroadcasts(grouped);
    } catch (error) {
      console.error('Error fetching flagged broadcast reports:', safeStringify(error));
      alert('Error loading flagged broadcast reports: ' + errMsg(error));
    } finally {
      setBroadcastsLoading(false);
    }
  };

  const unflagBroadcast = async (broadcastId) => {
    try {
      const now = new Date().toISOString();

      const { error } = await supabase
        .from('broadcast_reports')
        .update({ status: 'dismissed', dismissed_at: now })
        .eq('broadcast_id', broadcastId)
        .in('status', ['open', 'confirmed']);
      if (error) throw error;

      alert('Broadcast report(s) dismissed.');
      fetchFlaggedBroadcasts();
    } catch (error) {
      console.error('Error dismissing broadcast reports:', safeStringify(error));
      alert('Error: ' + errMsg(error));
    }
  };

  const handleConfirmBroadcastFlag = async () => {
    if (!modalBroadcast) return;
    try {
      setModalBusy(true);
      const now = new Date().toISOString();

      const { error } = await supabase
        .from('broadcast_reports')
        .update({ status: 'confirmed', confirmed_at: now })
        .eq('broadcast_id', modalBroadcast.broadcast.broadcast_id)
        .eq('status', 'open');
      if (error) throw error;

      try {
        await reportService.notifyBroadcastOwner(
          modalBroadcast.broadcast.broadcast_id,
          'confirmed',
          notifyMessage ||
            `Your broadcast "${modalBroadcast.broadcast.title}" has been flagged for: ${modalBroadcast.broadcast.latest_reason}`
        );
      } catch (nerr) {
        console.warn('Notify broadcast owner failed (non-fatal):', safeStringify(nerr));
      }

      alert('Broadcast report confirmed and owner notified.');
      setModalBroadcast(null);
      setNotifyMessage('');
      fetchFlaggedBroadcasts();
    } catch (error) {
      console.error('Error confirming broadcast report(s):', safeStringify(error));
      alert('Error confirming broadcast report(s): ' + errMsg(error));
    } finally {
      setModalBusy(false);
    }
  };

  const handleRemoveBroadcast = async () => {
    if (!modalBroadcast) return;
    try {
      setModalBusy(true);
      const now = new Date().toISOString();

      // 1) Mark related broadcast reports as 'removed'
      const { error: repErr } = await supabase
        .from('broadcast_reports')
        .update({ status: 'removed', dismissed_at: now })
        .eq('broadcast_id', modalBroadcast.broadcast.broadcast_id)
        .in('status', ['open', 'confirmed', 'dismissed']);
      if (repErr) throw repErr;

      // 2) Soft-delete broadcast
      const { error: bErr } = await supabase
        .from('broadcasts')
        .update({ status: 'removed', updated_at: now })
        .eq('"broadcastID"', modalBroadcast.broadcast.broadcast_id);
      if (bErr) throw bErr;

      try {
        await reportService.notifyBroadcastOwner(
          modalBroadcast.broadcast.broadcast_id,
          'removed',
          notifyMessage || `Your broadcast "${modalBroadcast.broadcast.title}" has been removed for policy violations.`
        );
      } catch (nerr) {
        console.warn('Notify broadcast owner failed (non-fatal):', safeStringify(nerr));
      }

      alert('Broadcast deleted and owner notified.');
      setModalBroadcast(null);
      setNotifyMessage('');
      fetchFlaggedBroadcasts();
    } catch (error) {
      console.error('Error removing broadcast:', safeStringify(error));
      alert('Error removing broadcast: ' + errMsg(error));
    } finally {
      setModalBusy(false);
    }
  };

  // ---------------- Manage Suspensions ------------------------------------------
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

      const { data: reportsData, error: repErr } = await supabase
        .from('reports')
        .select('listing_id')
        .in('status', ['open', 'confirmed']);
      if (repErr) throw repErr;

      const listingIds = [...new Set((reportsData ?? []).map((r) => r.listing_id))];

      let listingsForReports = [];
      if (listingIds.length) {
        const { data: ldata, error: lerr } = await supabase
          .from('listings')
          .select('"listingID","ownerID"')
          .in('"listingID"', listingIds);
        if (lerr) throw lerr;
        listingsForReports = ldata ?? [];
      }

      const ownerByListing = new Map(listingsForReports.map((l) => [l.listingID, l.ownerID]));

      const countMap = new Map();
      (reportsData ?? []).forEach((r) => {
        const owner = ownerByListing.get(r.listing_id);
        if (!owner) return;
        countMap.set(owner, (countMap.get(owner) ?? 0) + 1);
      });

      const merged = (usersData || []).map((u) => ({
        ...u,
        flagged_count: countMap.get(u.id) || 0
      }));

      setUsers(merged);
    } catch (error) {
      console.error('Error fetching users/flag counts:', safeStringify(error));
      alert('Error loading users: ' + errMsg(error));
    } finally {
      setSuspensionsLoading(false);
    }
  };

  const unsuspendedUsers = useMemo(
    () => users.filter((u) => u.status === 'active'),
    [users]
  );

  const suspendedUsers = useMemo(
    () => users.filter((u) => u.status === 'suspended'),
    [users]
  );

  const usersByMinFlags = useMemo(
    () =>
      [...users]
        .filter((u) => (u.flagged_count || 0) >= Number(minFlagCount))
        .sort((a, b) => (b.flagged_count || 0) - (a.flagged_count || 0)),
    [users, minFlagCount]
  );

  const suspendUser = async () => {
    if (!selectedUserToSuspend || !suspensionReason) return;
    try {
      const endsAt = new Date();
      endsAt.setDate(endsAt.getDate() + Number(suspensionDays));

      const { error } = await supabase
        .from('users')
        .update({
          status: 'suspended',
          suspension_reason: suspensionReason,
          suspended_until: endsAt.toISOString()
        })
        .eq('id', selectedUserToSuspend);
      if (error) throw error;

      alert(`User suspended for ${suspensionDays} day(s) successfully`);
      setSelectedUserToSuspend('');
      setSuspensionReason('');
      fetchUsersWithFlagCounts();
    } catch (error) {
      console.error('Error suspending user:', safeStringify(error));
      alert('Error suspending user: ' + errMsg(error));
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
      console.error('Error lifting suspension:', safeStringify(error));
      alert('Error lifting suspension: ' + errMsg(error));
    }
  };

  // ----------------------------------- Ban / Unban Users ----------------
  const [banUsers, setBanUsers] = useState([]);
  const [banSelectedUser, setBanSelectedUser] = useState('');
  const [banReason, setBanReason] = useState('');
  const [banLoading, setBanLoading] = useState(true);

  // Unban dropdown state
  const [unbanSelectedUser, setUnbanSelectedUser] = useState('');

  const fetchUsersForBan = async () => {
    try {
      setBanLoading(true);
      const { data, error } = await supabase
        .from('users')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;

      setBanUsers(data || []);
    } catch (error) {
      console.error('Error fetching users for ban:', safeStringify(error));
      alert('Error loading users: ' + errMsg(error));
    } finally {
      setBanLoading(false);
    }
  };

  const handleBan = async () => {
    if (!banSelectedUser || !banReason) return;
    if (!window.confirm('Ban this user? This action cannot be undone.')) return;
    try {
      // Set banned + clear suspension fields
      const { error } = await supabase
        .from('users')
        .update({
          status: 'banned',
          ban_reason: banReason,
          banned_at: new Date().toISOString(),
          suspension_reason: null,
          suspended_until: null
        })
        .eq('id', banSelectedUser);
      if (error) throw error;

      alert('User banned successfully');
      setBanSelectedUser('');
      setBanReason('');
      fetchUsersForBan();
      fetchUsersWithFlagCounts();
    } catch (error) {
      console.error('Error banning user:', safeStringify(error));
      alert('Error banning user: ' + errMsg(error));
    }
  };

  const handleUnban = async (userId) => {
    if (!userId) return;
    try {
      const { error } = await supabase
        .from('users')
        .update({
          status: 'active',
          ban_reason: null,
          banned_at: null
        })
        .eq('id', userId);
      if (error) throw error;

      alert('User unbanned successfully');
      setUnbanSelectedUser('');
      fetchUsersForBan();
      fetchUsersWithFlagCounts();
    } catch (error) {
      console.error('Error unbanning user:', safeStringify(error));
      alert('Error unbanning user: ' + errMsg(error));
    }
  };

  useEffect(() => {
    if (!accessLoading && !accessDenied) {
      fetchFlaggedListings();
      fetchFlaggedBroadcasts();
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
  const bannedUsers = banUsers.filter((u) => u.status === 'banned');
  const selectedBannedUser = bannedUsers.find((u) => u.id === unbanSelectedUser);

  return (
    <div className="admin-page">
      <Navigation
        activeTab={activeTab}
        onTabChange={(t) => setActiveTab(t)}
        onLogout={onLogout}
        onNavigate={onNavigate}
        user={user}
      />

      <div className="admin-content-wrapper">
        <div className="admin-sidebar">
          <h2 className="admin-sidebar-title">Admin Panel</h2>
          <div className="user-display">
            <p>Logged in as: <strong>{currentUser?.email}</strong></p>
            <p>Role: <strong>{currentUser?.role}</strong></p>
          </div>
          <nav className="admin-sidebar-nav">
            <button
              className={`admin-nav-btn ${activeTab === 'listings' ? 'active' : ''}`}
              onClick={() => setActiveTab('listings')}
            >
              Manage Flagged Posts
            </button>
            <button
              className={`admin-nav-btn ${activeTab === 'broadcasts' ? 'active' : ''}`}
              onClick={() => setActiveTab('broadcasts')}
            >
              Manage Flagged Broadcasts
            </button>
            <button
              className={`admin-nav-btn ${activeTab === 'suspension' ? 'active' : ''}`}
              onClick={() => setActiveTab('suspension')}
            >
              Suspend Users
            </button>
            <button
              className={`admin-nav-btn ${activeTab === 'ban' ? 'active' : ''}`}
              onClick={() => setActiveTab('ban')}
            >
              Ban Users
            </button>
          </nav>
        </div>

        <div className="admin-main-content">
          {/* Listings */}
          {activeTab === 'listings' &&
            (flagsLoading ? (
              <div className="admin-section">
                <div className="loading-state">Loading flagged reports...</div>
              </div>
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
                          {listing.raw_listing?.price && (
                            <span className="listing-price">${listing.raw_listing.price}</span>
                          )}
                          <div className="listing-meta">
                            <span className="user-info">Posted by: <strong>{listing.user_email}</strong></span>
                            <span className="flag-count">Reports on this listing: <strong>{listing.reports_count}</strong></span>
                          </div>
                        </div>

                        {listing.raw_listing?.image_url && (
                          <div className="listing-thumb-wrapper">
                            <img className="listing-thumb" src={listing.raw_listing.image_url} alt={listing.title} />
                          </div>
                        )}

                        <div className="listing-details">
                          <div className="detail-item"><label>Latest Reason:</label><span>{listing.latest_reason}</span></div>
                          <div className="detail-item"><label>First Reported:</label><span>{new Date(listing.first_reported_at).toLocaleString()}</span></div>
                          <div className="detail-item"><label>Last Reported:</label><span>{new Date(listing.last_reported_at).toLocaleString()}</span></div>
                          {listing.any_confirmed && (
                            <div className="detail-item">
                              <label>Last Confirmed:</label>
                              <span>{listing.latest_confirmed_at ? new Date(listing.latest_confirmed_at).toLocaleString() : '-'}</span>
                            </div>
                          )}
                          <div className="detail-item">
                            <label>Description:</label>
                            <p className="listing-description">{listing.description}</p>
                          </div>
                        </div>

                        <div className="listing-actions">
                          <div className="flag-actions">
                            <Button
                              variant="success"
                              size="small"
                              onClick={() => {
                                setModalListing({ listing, type: 'confirm' });
                                setNotifyType('warning');
                                setNotifyMessage(`Your post "${listing.title}" has been flagged for: ${listing.latest_reason}`);
                              }}
                            >
                              Confirm Flag
                            </Button>
                            <Button
                              variant="danger"
                              size="small"
                              onClick={() => {
                                setModalListing({ listing, type: 'remove' });
                                setNotifyType('warning');
                                setNotifyMessage(`Your post "${listing.title}" has been removed for policy violations.`);
                              }}
                            >
                              Delete Post
                            </Button>
                          </div>

                          <Button
                            variant="secondary"
                            size="small"
                            onClick={() => unflagListing(listing.listing_id)}
                          >
                            Dismiss Flag
                          </Button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            ))}

          {/* Broadcasts */}
          {activeTab === 'broadcasts' &&
            (broadcastsLoading ? (
              <div className="admin-section">
                <div className="loading-state">Loading flagged broadcasts...</div>
              </div>
            ) : (
              <div className="admin-section">
                <div className="admin-section-header">
                  <h2>Manage Flagged Broadcasts</h2>
                  <p>Review and take action on reported broadcasts</p>
                </div>

                <div className="listings-container">
                  {flaggedBroadcasts.length === 0 ? (
                    <div className="empty-state"><p>No flagged broadcasts to review</p></div>
                  ) : (
                    flaggedBroadcasts.map((broadcast) => (
                      <div key={broadcast.broadcast_id} className="listing-card">
                        <div className="listing-header">
                          <h3 className="listing-title">{broadcast.title}</h3>
                          <div className="listing-meta">
                            <span className="user-info">Broadcast by: <strong>{broadcast.owner_email}</strong></span>
                            <span className="flag-count">Reports on this broadcast: <strong>{broadcast.reports_count}</strong></span>
                          </div>
                        </div>

                        <div className="listing-details">
                          <div className="detail-item"><label>Latest Reason:</label><span>{broadcast.latest_reason}</span></div>
                          <div className="detail-item"><label>First Reported:</label><span>{new Date(broadcast.first_reported_at).toLocaleString()}</span></div>
                          <div className="detail-item"><label>Last Reported:</label><span>{new Date(broadcast.last_reported_at).toLocaleString()}</span></div>
                          {broadcast.any_confirmed && (
                            <div className="detail-item">
                              <label>Last Confirmed:</label>
                              <span>{broadcast.latest_confirmed_at ? new Date(broadcast.latest_confirmed_at).toLocaleString() : '-'}</span>
                            </div>
                          )}
                          <div className="detail-item">
                            <label>Description:</label>
                            <p className="listing-description">{broadcast.description}</p>
                          </div>
                          <div className="detail-item">
                            <label>Address:</label>
                            <p className="listing-description">{broadcast.address}</p>
                          </div>
                        </div>

                        <div className="listing-actions">
                          <div className="flag-actions">
                            <Button
                              variant="success"
                              size="small"
                              onClick={() => {
                                setModalBroadcast({ broadcast, type: 'confirm' });
                                setNotifyType('warning');
                                setNotifyMessage(`Your broadcast "${broadcast.title}" has been flagged for: ${broadcast.latest_reason}`);
                              }}
                            >
                              Confirm Flag
                            </Button>
                            <Button
                              variant="danger"
                              size="small"
                              onClick={() => {
                                setModalBroadcast({ broadcast, type: 'remove' });
                                setNotifyType('warning');
                                setNotifyMessage(`Your broadcast "${broadcast.title}" has been removed for policy violations.`);
                              }}
                            >
                              Delete Broadcast
                            </Button>
                          </div>

                          <Button
                            variant="secondary"
                            size="small"
                            onClick={() => unflagBroadcast(broadcast.broadcast_id)}
                          >
                            Dismiss Flag
                          </Button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            ))}

          {/* Suspension */}
          {activeTab === 'suspension' &&
            (suspensionsLoading ? (
              <div className="admin-section">
                <div className="loading-state">Loading users...</div>
              </div>
            ) : (
              <div className="admin-section">
                <div className="admin-section-header">
                  <h2>Suspend Users</h2>
                  <p>Suspend users that had violated terms of conditions.</p>
                </div>

                <div className="flag-overview">
                  <h3>Flag Overview</h3>
                  <Dropdown
                    label="Minimum Flag Count"
                    value={minFlagCount}
                    onChange={(e) => setMinFlagCount(Number(e.target.value))}
                    options={[
                      { value: 1, label: 'Flag count: 1+' },
                      { value: 2, label: 'Flag count: 2+' },
                      { value: 3, label: 'Flag count: 3+' }
                    ]}
                  />
                  {usersByMinFlags.length === 0 ? (
                    <p>No users match this flag count.</p>
                  ) : (
                    <ul className="flag-overview-list">
                      {usersByMinFlags.map((u) => (
                        <li key={u.id}>
                          <strong>{u.email}</strong> — {u.flagged_count} flag(s) — <em>{u.status}</em>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="suspension-grid">
                  <div className="suspension-form">
                    <h3>Suspend User</h3>

                    <Dropdown
                      label="Select User to Suspend"
                      value={selectedUserToSuspend}
                      onChange={(e) => setSelectedUserToSuspend(e.target.value)}
                      options={unsuspendedUsers.map((user) => ({
                        value: user.id,
                        label: `${user.email} - ${user.name} (${user.role}) • ${user.flagged_count} flags`
                      }))}
                      placeholder="Choose a user..."
                    />

                    <Input
                      label="Suspension Reason"
                      type="textarea"
                      value={suspensionReason}
                      onChange={(e) => setSuspensionReason(e.target.value)}
                      placeholder="Reason for suspension..."
                      rows={3}
                    />

                    <Dropdown
                      label="Suspension Duration"
                      value={suspensionDays}
                      onChange={(e) => setSuspensionDays(parseInt(e.target.value))}
                      options={suspensionOptions}
                    />

                    <Button
                      variant="warning"
                      onClick={suspendUser}
                      disabled={!selectedUserToSuspend || !suspensionReason}
                      width="full"
                    >
                      Suspend User
                    </Button>
                  </div>

                  <div className="suspended-users">
                    <h3>Currently Suspended Users</h3>
                    {suspendedUsers.length === 0 ? (
                      <div className="empty-state"><p>No active suspensions</p></div>
                    ) : (
                      suspendedUsers.map((user) => (
                        <div key={user.id} className="suspended-user-card">
                          <div className="user-header">
                            <h4>{user.email}</h4>
                            <span className="flag-badge">{user.flagged_count} flag(s)</span>
                          </div>
                          <div className="user-details">
                            <p>
                              <strong>Suspended Until:</strong>{' '}
                              {user.suspended_until ? new Date(user.suspended_until).toLocaleDateString() : '-'}
                            </p>
                            <p><strong>Reason:</strong> {user.suspension_reason || '-'}</p>
                          </div>
                          <Button variant="success" size="small" onClick={() => liftSuspension(user.id)}>
                            Lift Suspension
                          </Button>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            ))}

          {/* Ban and Unban */}
          {activeTab === 'ban' &&
            (banLoading ? (
              <div className="admin-section">
                <div className="loading-state">Loading users...</div>
              </div>
            ) : (
              <div className="admin-section">
                <div className="admin-section-header">
                  <h2>Ban Users</h2>
                  <p className="warning-text">
                    Use this for serious violations only.
                  </p>
                </div>

                {/* Ban a user */}
                <div className="ban-form-container">
                  <Dropdown
                    label="Select User to Ban"
                    value={banSelectedUser}
                    onChange={(e) => setBanSelectedUser(e.target.value)}
                    options={activeUsersForBan.map((u) => ({
                      value: u.id,
                      label: `${u.email} - ${u.name} (${u.role})`
                    }))}
                    placeholder="Choose a user..."
                  />
                  <Input
                    label="Ban Reason"
                    type="textarea"
                    value={banReason}
                    onChange={(e) => setBanReason(e.target.value)}
                    placeholder="Reason for ban..."
                    rows={4}
                  />
                  <Button
                    variant="danger"
                    onClick={handleBan}
                    disabled={!banSelectedUser || !banReason}
                    width="full"
                  >
                    Ban User
                  </Button>
                </div>

                {/* Unban DROPDOWN */}
                <div className="banned-users-list">
                  <h3>Unban Users</h3>
                  {bannedUsers.length === 0 ? (
                    <div className="empty-state"><p>No banned users</p></div>
                  ) : (
                    <>
                      <Dropdown
                        label="Select Banned User"
                        value={unbanSelectedUser}
                        onChange={(e) => setUnbanSelectedUser(e.target.value)}
                        options={bannedUsers.map((u) => ({
                          value: u.id,
                          label: `${u.email} - ${u.name} (${u.role})`
                        }))}
                        placeholder="Choose a banned user..."
                      />
                      {selectedBannedUser && (
                        <div className="banned-user-details">
                          <p><strong>Banned At:</strong> {selectedBannedUser.banned_at ? new Date(selectedBannedUser.banned_at).toLocaleString() : '-'}</p>
                          <p><strong>Reason:</strong> {selectedBannedUser.ban_reason || '-'}</p>
                        </div>
                      )}
                      <Button
                        variant="secondary"
                        size="small"
                        onClick={() => handleUnban(unbanSelectedUser)}
                        disabled={!unbanSelectedUser}
                        width="full"
                      >
                        Unban Selected User
                      </Button>
                    </>
                  )}
                </div>
              </div>
            ))}
        </div>
      </div>

      {/* Modal for Listings */}
      {modalListing && (
        <div className="modal-overlay">
          <div className="modal">
            <h3 className="modal-title">
              {modalListing.type === 'confirm' ? 'Confirm Flag' : 'Delete Post'}
            </h3>

            {modalListing.type === 'confirm' ? (
              <>
                <p className="modal-text">
                  This will mark the report(s) for this post as <b>confirmed</b> and notify the listing owner.
                </p>
                <div className="notify-user-section">
                  <h4>Custom Notification Message (Optional)</h4>
                  <Dropdown
                    label="Notification Type"
                    value={notifyType}
                    onChange={(e) => setNotifyType(e.target.value)}
                    options={[
                      { value: 'warning', label: 'Warning' },
                      { value: 'violation', label: 'Policy Violation' },
                      { value: 'removal', label: 'Content Removal' }
                    ]}
                  />
                  <Input
                    label="Message"
                    type="textarea"
                    value={notifyMessage}
                    onChange={(e) => setNotifyMessage(e.target.value)}
                    placeholder="Enter custom notification message (optional)..."
                    rows={3}
                  />
                </div>
              </>
            ) : (
              <>
                <p className="modal-text">
                  This will soft-delete the post (status <code>removed</code>) and mark its reports as <code>removed</code>.
                </p>
                <p className="warning-text">
                  <strong>Warning:</strong> This action cannot be undone.
                </p>
                <div className="notify-user-section">
                  <h4>Custom Notification Message (Optional)</h4>
                  <Dropdown
                    label="Notification Type"
                    value={notifyType}
                    onChange={(e) => setNotifyType(e.target.value)}
                    options={[
                      { value: 'warning', label: 'Warning' },
                      { value: 'violation', label: 'Policy Violation' },
                      { value: 'removal', label: 'Content Removal' }
                    ]}
                  />
                  <Input
                    label="Message"
                    type="textarea"
                    value={notifyMessage}
                    onChange={(e) => setNotifyMessage(e.target.value)}
                    placeholder="Enter custom notification message (optional)..."
                    rows={3}
                  />
                </div>
              </>
            )}

            <div className="modal-actions">
              <Button
                variant={modalListing.type === 'confirm' ? 'success' : 'danger'}
                onClick={modalListing.type === 'confirm' ? handleConfirmFlag : handleRemovePost}
                disabled={modalBusy}
              >
                {modalBusy
                  ? 'Working…'
                  : modalListing.type === 'confirm'
                  ? 'Confirm Flag & Notify Owner'
                  : 'Delete Post & Notify Owner'}
              </Button>
              <Button
                variant="cancel"
                onClick={() => {
                  setModalListing(null);
                  setNotifyMessage('');
                }}
              >
                Cancel
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Modal for Broadcasts */}
      {modalBroadcast && (
        <div className="modal-overlay">
          <div className="modal">
            <h3 className="modal-title">
              {modalBroadcast.type === 'confirm' ? 'Confirm Broadcast Flag' : 'Delete Broadcast'}
            </h3>

            {modalBroadcast.type === 'confirm' ? (
              <>
                <p className="modal-text">
                  This will mark the report(s) for this broadcast as <b>confirmed</b> and notify the broadcast owner.
                </p>
                <div className="notify-user-section">
                  <h4>Custom Notification Message (Optional)</h4>
                  <Dropdown
                    label="Notification Type"
                    value={notifyType}
                    onChange={(e) => setNotifyType(e.target.value)}
                    options={[
                      { value: 'warning', label: 'Warning' },
                      { value: 'violation', label: 'Policy Violation' },
                      { value: 'removal', label: 'Content Removal' }
                    ]}
                  />
                  <Input
                    label="Message"
                    type="textarea"
                    value={notifyMessage}
                    onChange={(e) => setNotifyMessage(e.target.value)}
                    placeholder="Enter custom notification message (optional)..."
                    rows={3}
                  />
                </div>
              </>
            ) : (
              <>
                <p className="modal-text">
                  This will soft-delete the broadcast (status <code>removed</code>) and mark its reports as <code>removed</code>.
                </p>
                <p className="warning-text">
                  <strong>Warning:</strong> This action cannot be undone.
                </p>
                <div className="notify-user-section">
                  <h4>Custom Notification Message (Optional)</h4>
                  <Dropdown
                    label="Notification Type"
                    value={notifyType}
                    onChange={(e) => setNotifyType(e.target.value)}
                    options={[
                      { value: 'warning', label: 'Warning' },
                      { value: 'violation', label: 'Policy Violation' },
                      { value: 'removal', label: 'Content Removal' }
                    ]}
                  />
                  <Input
                    label="Message"
                    type="textarea"
                    value={notifyMessage}
                    onChange={(e) => setNotifyMessage(e.target.value)}
                    placeholder="Enter custom notification message (optional)..."
                    rows={3}
                  />
                </div>
              </>
            )}

            <div className="modal-actions">
              <Button
                variant={modalBroadcast.type === 'confirm' ? 'success' : 'danger'}
                onClick={modalBroadcast.type === 'confirm' ? handleConfirmBroadcastFlag : handleRemoveBroadcast}
                disabled={modalBusy}
              >
                {modalBusy
                  ? 'Working…'
                  : modalBroadcast.type === 'confirm'
                  ? 'Confirm Flag & Notify Owner'
                  : 'Delete Broadcast & Notify Owner'}
              </Button>
              <Button
                variant="cancel"
                onClick={() => {
                  setModalBroadcast(null);
                  setNotifyMessage('');
                }}
              >
                Cancel
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminFunctions;
