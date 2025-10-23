import React, { useState, useEffect } from 'react';
import Dropdown from '../../Dropdown';
import Input from '../../Input';
import Button from '../../Button';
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
      const token = localStorage.getItem('token');
      const response = await fetch('/api/admin/users-flagged-count', {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });
      const data = await response.json();
      setUsersWithFlags(data);
    } catch (error) {
      console.error('Error fetching users with flags:', error);
      alert('Error loading user data');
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
      const token = localStorage.getItem('token');
      const response = await fetch('/api/admin/suspend-user', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          userId: selectedUser,
          reason: suspensionReason,
          days: suspensionDays
        }),
      });

      if (response.ok) {
        alert(`User suspended for ${suspensionDays} days successfully`);
        setSelectedUser('');
        setSuspensionReason('');
        fetchUsersWithFlags();
      } else {
        const error = await response.json();
        alert('Error: ' + error.error);
      }
    } catch (error) {
      console.error('Error suspending user:', error);
      alert('Error suspending user');
    }
  };

  const liftSuspension = async (userId) => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('/api/admin/lift-suspension', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({ userId }),
      });

      if (response.ok) {
        alert('Suspension lifted successfully');
        fetchUsersWithFlags();
      } else {
        const error = await response.json();
        alert('Error: ' + error.error);
      }
    } catch (error) {
      console.error('Error lifting suspension:', error);
      alert('Error lifting suspension');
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
        <p>Users with 3 or more flagged posts can be suspended</p>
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
              label: `${user.email} - ${user.flagged_count} flagged posts`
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
                  <span className="flag-badge">{user.flagged_count} flagged posts</span>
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