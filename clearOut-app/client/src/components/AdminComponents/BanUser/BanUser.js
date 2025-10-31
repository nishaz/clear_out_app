
import React, { useState, useEffect } from 'react';
import Dropdown from '../../Dropdown';
import Input from '../../Input';
import Button from '../../Button';
import { supabase } from '../../../services/supabaseClient';
import '../AdminComponents.css';

const BanUser = () => {
  const [users, setUsers] = useState([]);
  const [selectedUser, setSelectedUser] = useState('');
  const [banReason, setBanReason] = useState('');
  const [loading, setLoading] = useState(true);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      
      console.log('Fetching users from Supabase...');
      
      // Get all users from Supabase (excluding already banned ones)
      const { data, error } = await supabase
        .from('users')
        .select('*')
        .neq('status', 'banned')
        .order('created_at', { ascending: false });

      console.log('Response from Supabase:', { data, error });
      
      if (error) {
        throw new Error(`Supabase error: ${error.message}`);
      }
      
      console.log('Users data received:', data);
      setUsers(data);
    } catch (error) {
      console.error('Error fetching users:', error);
      alert('Error loading users: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleBan = async () => {
    if (!window.confirm('Permanently ban this user? This action cannot be undone.')) {
      return;
    }

    try {
      console.log('Banning user:', selectedUser);
      
      // Update user status directly in Supabase
      const { data, error } = await supabase
        .from('users')
        .update({ 
          status: 'banned',
          ban_reason: banReason,
          banned_at: new Date().toISOString()
        })
        .eq('id', selectedUser);

      console.log('Ban response:', { data, error });

      if (error) {
        throw new Error(error.message);
      }

      alert('User banned permanently');
      setSelectedUser('');
      setBanReason('');
      fetchUsers(); // Refresh the list
    } catch (error) {
      console.error('Error banning user:', error);
      alert('Error banning user: ' + error.message);
    }
  };

  const activeUsers = users.filter(user => user.status !== 'banned');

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
        <h2>Permanently Ban Users</h2>
        <p className="warning-text">
          Use this for serious violations only. This action is permanent and cannot be undone.
        </p>
      </div>

      <div className="ban-form-container">
        <Dropdown
          label="Select User to Ban"
          value={selectedUser}
          onChange={(e) => setSelectedUser(e.target.value)}
          options={activeUsers.map(user => ({
            value: user.id,
            label: `${user.email} - ${user.name} (${user.role})`
          }))}
          placeholder="Choose a user..."
        />

        <Input
          label="Ban Reason"
          type="textarea"
          value={banReason}
          onChange={(e) => setBanReason(e.target.value)}
          placeholder="Reason for permanent ban..."
          rows={4}
        />

        <Button 
          variant="danger"
          onClick={handleBan}
          disabled={!selectedUser || !banReason}
          width="full"
        >
          Permanently Ban User
        </Button>
      </div>
    </div>
  );
};

export default BanUser;
