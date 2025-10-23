import React, { useState, useEffect } from 'react';
import Dropdown from '../../Dropdown';
import Input from '../../Input';
import Button from '../../Button';
import '../AdminComponents.css';

const BanUser = () => {
  const [users, setUsers] = useState([]);
  const [selectedUser, setSelectedUser] = useState('');
  const [banReason, setBanReason] = useState('');
  const [loading, setLoading] = useState(true);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      
      if (!token) {
        throw new Error('No authentication token found. Please log in again.');
      }

      console.log('Fetching users from backend...');
      
      // Used full URL to backend
      const response = await fetch('http://localhost:5000/api/admin/users', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });
      
      console.log('Response status:', response.status);
      
      if (!response.ok) {
        if (response.status === 401) {
          throw new Error('Authentication failed. Please log in again.');
        } else if (response.status === 403) {
          throw new Error('Admin access required.');
        } else {
          throw new Error(`Server error: ${response.status}`);
        }
      }
      
      const data = await response.json();
      console.log(' Users data received:', data);
      setUsers(data);
    } catch (error) {
      console.error(' Error fetching users:', error);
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
      const token = localStorage.getItem('token');
      
      if (!token) {
        throw new Error('No authentication token found. Please log in again.');
      }

      console.log(' Banning user:', selectedUser);
      
      const response = await fetch('http://localhost:5000/api/admin/ban-user', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          userId: selectedUser,
          reason: banReason
        }),
      });

      console.log(' Ban response status:', response.status);

      if (response.ok) {
        const result = await response.json();
        alert('User banned permanently');
        setSelectedUser('');
        setBanReason('');
        fetchUsers(); // Refresh the list
      } else {
        const errorData = await response.json();
        throw new Error(errorData.error || `Server error: ${response.status}`);
      }
    } catch (error) {
      console.error(' Error banning user:', error);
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

      {/* Debug info - TO REMOVE!!!!*/}
      <div style={{ marginTop: '20px', padding: '10px', background: '#f5f5f5', borderRadius: '4px' }}>
        <h4>Debug:</h4>
        <p>Total users: {users.length}</p>
        <p>Active users: {activeUsers.length}</p>
        <p>Selected user: {selectedUser}</p>
      </div>
    </div>
  );
};

export default BanUser;




/* 
import React, { useState, useEffect } from 'react';
import Dropdown from '../../Dropdown';
import Input from '../../Input';
import Button from '../../Button';
import '../AdminComponents.css';

const BanUser = () => {
  const [users, setUsers] = useState([]);
  const [selectedUser, setSelectedUser] = useState('');
  const [banReason, setBanReason] = useState('');
  const [loading, setLoading] = useState(true);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      
      // ADD the full backend URL
      const response = await fetch('http://localhost:5000/api/admin/users', {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });
      
      console.log('Response status:', response.status); // Debug log
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const data = await response.json();
      console.log('Users data received:', data); // Debug log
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
    if (!window.confirm('Are you sure you want to permanently ban this user? This action cannot be undone.')) {
      return;
    }

    try {
      const token = localStorage.getItem('token');
      
      // ADD the full backend URL
      const response = await fetch('http://localhost:5000/api/admin/ban-user', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          userId: selectedUser,
          reason: banReason
        }),
      });

      if (response.ok) {
        alert('User banned permanently');
        setSelectedUser('');
        setBanReason('');
        fetchUsers();
      } else {
        const error = await response.json();
        alert('Error: ' + error.error);
      }
    } catch (error) {
      console.error('Error banning user:', error);
      alert('Error banning user');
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

export default BanUser; */

/*
import React, { useState, useEffect } from 'react';
import Dropdown from '../../Dropdown';
import Input from '../../Input';
import Button from '../../Button';
import '../AdminComponents.css';

const BanUser = () => {
  const [users, setUsers] = useState([]);
  const [selectedUser, setSelectedUser] = useState('');
  const [banReason, setBanReason] = useState('');
  const [loading, setLoading] = useState(true);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      const response = await fetch('/api/admin/users', {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });
      const data = await response.json();
      setUsers(data);
    } catch (error) {
      console.error('Error fetching users:', error);
      alert('Error loading users');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const activeUsers = users.filter(user => user.status !== 'banned');

  const handleBan = async () => {
    if (!window.confirm('Are you sure you want to permanently ban this user? This action cannot be undone.')) {
      return;
    }

    try {
      const token = localStorage.getItem('token');
      const response = await fetch('/api/admin/ban-user', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          userId: selectedUser,
          reason: banReason
        }),
      });

      if (response.ok) {
        alert('User banned permanently');
        setSelectedUser('');
        setBanReason('');
        fetchUsers();
      } else {
        const error = await response.json();
        alert('Error: ' + error.error);
      }
    } catch (error) {
      console.error('Error banning user:', error);
      alert('Error banning user');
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

export default BanUser;*/