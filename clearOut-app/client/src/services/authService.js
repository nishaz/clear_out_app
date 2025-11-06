import { supabase } from './supabaseClient';

const API_BASE_URL = 'http://localhost:5000';

export const authService = {
  async login(email, password) {
    const response = await fetch(`${API_BASE_URL}/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email, password }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error);
    }

    return await response.json();
  },

  async register(email, password, name, address) {
    const response = await fetch(`${API_BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, name, address }),
    });

    console.log('Raw response status:', response.status);
    const rawText = await response.text();
    console.log('Raw response text:', rawText);
    
    try {
      return JSON.parse(rawText);
    } catch (e) {
      throw new Error(`Invalid JSON: ${rawText}`);
    }
  },

  async getCurrentUser(token) {
    const response = await fetch(`${API_BASE_URL}/auth/user`, {
      headers: {
        'Authorization': `Bearer ${token}`,
      },
    });

    if (!response.ok) {
      if (response.status === 403) {
        // User is suspended or banned - clear local storage
        this.logout();
        const errorData = await response.json();
        throw new Error(errorData.error);
      }
      throw new Error('Failed to get user');
    }

    return await response.json();
  },

  async getSuspensionStatus(token) {
    const response = await fetch(`${API_BASE_URL}/auth/suspension-status`, {
      headers: {
        'Authorization': `Bearer ${token}`,
      },
    });

    if (!response.ok) {
      throw new Error('Failed to get suspension status');
    }

    return await response.json();
  },

  async forceCheckSuspension() {
    const token = localStorage.getItem('supabase_token');
    if (!token) return { suspended: false, banned: false };

    try {
      const response = await fetch(`${API_BASE_URL}/auth/force-check-suspension`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error('Failed to check suspension status');
      }

      const result = await response.json();
      
      if (result.suspended || result.banned) {
        // User is suspended or banned - force logout
        this.logout();
        return result;
      }
      
      return result;
    } catch (error) {
      console.error('Error checking suspension:', error);
      return { suspended: false, banned: false };
    }
  },

  logout() {
    localStorage.removeItem('supabase_token');
    localStorage.removeItem('user');
    // Also clear any session from Supabase
    return supabase.auth.signOut();
  },

  async updatePassword(newPassword, token) {
    const response = await fetch(`${API_BASE_URL}/auth/update-password`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ newPassword }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error);
    }

    return await response.json();
  },

  async resetPassword(email) {
    const response = await fetch(`${API_BASE_URL}/auth/reset-password`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error);
    }

    return await response.json();
  },

  // Check admin access with suspension validation
  async checkAdminAccess() {
    const { data: { session } } = await supabase.auth.getSession();
    
    if (!session) {
      return false;
    }

    try {
      const response = await fetch(`${API_BASE_URL}/auth/check-admin`, {
        headers: {
          'Authorization': `Bearer ${session.access_token}`,
        },
      });

      if (!response.ok) {
        if (response.status === 403) {
          // User is suspended or banned
          this.logout();
          return false;
        }
        return false;
      }

      const data = await response.json();
      return data.isAdmin;
    } catch (error) {
      console.error('Error checking admin access:', error);
      return false;
    }
  },

  // Check if current user is suspended (for ongoing session checks)
  async checkSuspensionStatus() {
    const { data: { session } } = await supabase.auth.getSession();
    
    if (!session) {
      return { suspended: false, banned: false };
    }

    try {
      const status = await this.getSuspensionStatus(session.access_token);
      return status;
    } catch (error) {
      console.error('Error checking suspension status:', error);
      return { suspended: false, banned: false };
    }
  },

  // Add this method to periodically check suspension status
  startSuspensionWatcher() {
    // Check every 30 seconds if user is suspended
    const intervalId = setInterval(async () => {
      const token = localStorage.getItem('supabase_token');
      if (token) {
        try {
          const status = await this.forceCheckSuspension();
          if (status.suspended || status.banned) {
            // Redirect to login page or show suspension message
            const message = status.banned ? 'banned' : 'suspended';
            window.location.href = `/login?message=${message}`;
          }
        } catch (error) {
          console.error('Suspension watcher error:', error);
        }
      }
    }, 30000); // Check every 30 seconds
    
    return intervalId;
  }
};