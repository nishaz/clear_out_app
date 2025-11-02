import React, { useState, useEffect } from 'react';
import Dropdown from '../../Dropdown';
import Input from '../../Input';
import Button from '../../Button';
import { supabase } from '../../../services/supabaseClient';
import '../AdminComponents.css';

const ManageSuspension = () => {
  const [users, setUsers] = useState([]);
  const [selectedUser, setSelectedUser] = useState('');
  const [suspensionReason, setSuspensionReason] = useState('');
  const [suspensionDays, setSuspensionDays] = useState(7);
  const [minFlagCount, setMinFlagCount] = useState(1); // 👈 show users with >= this many flags
  const [loading, setLoading] = useState(true);

  const suspensionOptions = [
    { value: 1, label: '1 Day' },
    { value: 3, label: '3 Days' },
    { value: 7, label: '1 Week' },
    { value: 30, label: '1 Month' }
  ];

  const fetchUsersWithFlagCounts = async () => {
    try {
      setLoading(true);
      const { data: usersData, error: usersError } = await supabase
        .from('users')
        .select('*')
        .order('created_at', { ascending: false });

      if (usersError) throw new Error(usersError.message);

      const { data: flagAgg, error: flagErr } = await supabase
        .from('reports')
        .select('listing_owner_id, count:reportID')
        .in('status', ['open', 'confirmed']);

      if (flagErr) throw new Error(flagErr.message);

      const countMap = new Map();
      (flagAgg || []).forEach(row => {
        countMap.set(row.listing_owner_id, Number(row.count) || 0);
      });

      const merged = (usersData || []).map(u => ({
        ...u,
        flagged_count: countMap.get(u.id) || 0
      }));

      setUsers(merged);
    } catch (error) {
      console.error('Error fetching users/flag counts:', error);
      alert('Error loading users: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsersWithFlagCounts();
  }, []);

  const unsuspendedUsers = users.filter(u => u.status !== 'suspended');
  const suspendedUsers = users.filter(u => u.status === 'suspended');

  // Applied minimum flag filter to the overview list
  const usersByMinFlags = [...users]
    .filter(u => (u.flagged_count || 0) >= Number(minFlagCount))
    .sort((a, b) => (b.flagged_count || 0) - (a.flagged_count || 0));

  const suspendUser = async () => {
    if (!selectedUser || !suspensionReason) return;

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
        .eq('id', selectedUser);

      if (error) throw new Error(error.message);

      alert(`User suspended for ${suspensionDays} day(s) successfully`);
      setSelectedUser('');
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
        .update({
          status: 'active',
          suspension_reason: null,
          suspended_until: null
        })
        .eq('id', userId);

      if (error) throw new Error(error.message);

      alert('Suspension lifted successfully');
      fetchUsersWithFlagCounts();
    } catch (error) {
      console.error('Error lifting suspension:', error);
      alert('Error lifting suspension: ' + error.message);
    }
  };

  if (loading) {
    return (
      <div className="admin-section">
        <div className="loading-state">Loading users...</div>
      </div>
    );
  }

  return (
    <div className="admin-section">
      <div className="admin-section-header">
        <h2>Suspend Users</h2>
        <p>Pick any user to temporarily suspend. Filter by minimum flag count for context.</p>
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
            { value: 3, label: 'Flag count: 3+' },
          ]}
        />

        {usersByMinFlags.length === 0 ? (
          <p>No users match this flag count.</p>
        ) : (
          <ul className="flag-overview-list">
            {usersByMinFlags.map(u => (
              <li key={u.id}>
                <strong>{u.email}</strong> — {u.flagged_count} flag(s)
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
            value={selectedUser}
            onChange={(e) => setSelectedUser(e.target.value)}
            options={unsuspendedUsers.map(user => ({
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
            disabled={!selectedUser || !suspensionReason}
            width="full"
          >
            Suspend User
          </Button>
        </div>

        <div className="suspended-users">
          <h3>Currently Suspended Users</h3>
          {suspendedUsers.length === 0 ? (
            <div className="empty-state">
              <p>No active suspensions</p>
            </div>
          ) : (
            suspendedUsers.map(user => (
              <div key={user.id} className="suspended-user-card">
                <div className="user-header">
                  <h4>{user.email}</h4>
                  <span className="flag-badge">{user.flagged_count} flag(s)</span>
                </div>
                <div className="user-details">
                  <p><strong>Suspended Until:</strong> {user.suspended_until ? new Date(user.suspended_until).toLocaleDateString() : '-'}</p>
                  <p><strong>Reason:</strong> {user.suspension_reason || '-'}</p>
                </div>
                <Button
                  variant="success"
                  size="small"
                  onClick={() => liftSuspension(user.id)}
                >
                  Lift Suspension
                </Button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default ManageSuspension;


/*

import React, { useState, useEffect } from 'react';
import Dropdown from '../../Dropdown';
import Input from '../../Input';
import Button from '../../Button';
import { supabase } from '../../../services/supabaseClient';
import '../AdminComponents.css';

const ManageSuspension = () => {
  const [usersWithFlags, setUsersWithFlags] = useState([]);
  const [selectedUser, setSelectedUser] = useState('');
  const [suspensionReason, setSuspensionReason] = useState('');
  const [suspensionDays, setSuspensionDays] = useState(7);
  const [loading, setLoading] = useState(true);

  const suspensionOptions = [
    { value: 1, label: '1 Day' },
    { value: 3, label: '3 Days' },
    { value: 7, label: '1 Week' },
    { value: 30, label: '1 Month' }
  ];

  const fetchUsersWithFlags = async () => {
    try {
      setLoading(true);
      
      const { data: users, error: usersError } = await supabase
        .from('users')
        .select('*');

      if (usersError) throw usersError;

      const usersWithFlagCount = await Promise.all(
        users.map(async (user) => {
          const { count } = await supabase
            .from('reports')
            .select('*', { count: 'exact', head: true })
            .eq('user_id', user.id)
            .eq('flagged', true);

          return {
            ...user,
            flagged_count: count || 0
          };
        })
      );

      setUsersWithFlags(usersWithFlagCount);
    } catch (error) {
      console.error('Error fetching users with flag count:', error);
      alert('Error loading user data: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsersWithFlags();
  }, []);

  const suspendableUsers = usersWithFlags.filter(user => 
    user.flagged_count >= 3 && user.status !== 'suspended'
  );

  const suspendedUsers = usersWithFlags.filter(user => 
    user.status === 'suspended'
  );

  const suspendUser = async () => {
    try {
      const endsAt = new Date();
      endsAt.setDate(endsAt.getDate() + suspensionDays);

      const { error } = await supabase
        .from('users')
        .update({ 
          status: 'suspended',
          suspension_reason: suspensionReason,
          suspended_until: endsAt.toISOString()
        })
        .eq('id', selectedUser);

      if (error) throw error;

      alert(`User suspended for ${suspensionDays} days successfully`);
      setSelectedUser('');
      setSuspensionReason('');
      fetchUsersWithFlags();
    } catch (error) {
      console.error('Error suspending user:', error);
      alert('Error suspending user: ' + error.message);
    }
  };

  const liftSuspension = async (userId) => {
    try {
      const { error } = await supabase
        .from('users')
        .update({ 
          status: 'active',
          suspension_reason: null,
          suspended_until: null
        })
        .eq('id', userId);

      if (error) throw error;

      alert('Suspension lifted successfully');
      fetchUsersWithFlags();
    } catch (error) {
      console.error('Error lifting suspension:', error);
      alert('Error lifting suspension: ' + error.message);
    }
  };

  if (loading) {
    return (
      <div className="admin-section">
        <div className="loading-state">Loading user data...</div>
      </div>
    );
  }

  return (
    <div className="admin-section">
      <div className="admin-section-header">
        <h2>Suspend Users</h2>
        <p>Users with 3 or more flagged reports can be suspended</p>
      </div>

      <div className="suspension-grid">
        <div className="suspension-form">
          <h3>Suspend User</h3>
          
          <Dropdown
            label="Select User to Suspend"
            value={selectedUser}
            onChange={(e) => setSelectedUser(e.target.value)}
            options={suspendableUsers.map(user => ({
              value: user.id,
              label: `${user.email} - ${user.flagged_count} flagged reports`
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
            disabled={!selectedUser || !suspensionReason}
            width="full"
          >
            Suspend User
          </Button>
        </div>

        <div className="suspended-users">
          <h3>Currently Suspended Users</h3>
          {suspendedUsers.length === 0 ? (
            <div className="empty-state">
              <p>No active suspensions</p>
            </div>
          ) : (
            suspendedUsers.map(user => (
              <div key={user.id} className="suspended-user-card">
                <div className="user-header">
                  <h4>{user.email}</h4>
                  <span className="flag-badge">{user.flagged_count} flagged reports</span>
                </div>
                <div className="user-details">
                  <p><strong>Suspended Until:</strong> {new Date(user.suspended_until).toLocaleDateString()}</p>
                  <p><strong>Reason:</strong> {user.suspension_reason}</p>
                </div>
                <Button 
                  variant="success"
                  size="small"
                  onClick={() => liftSuspension(user.id)}
                >
                  Lift Suspension
                </Button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default ManageSuspension;

*/