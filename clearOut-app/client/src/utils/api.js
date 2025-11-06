const API_BASE_URL = 'http://localhost:5000';

class ApiClient {
  constructor() {
    this.baseURL = API_BASE_URL;
  }

  async request(endpoint, options = {}) {
    const token = localStorage.getItem('token') || localStorage.getItem('supabase_token');
    const url = `${this.baseURL}${endpoint}`;
    
    const config = {
      headers: {
        'Content-Type': 'application/json',
        ...(token && { 'Authorization': `Bearer ${token}` }),
        ...options.headers,
      },
      ...options,
    };

    console.log(' Making API request to:', url);
    
    try {
      const response = await fetch(url, config);
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: 'Unknown error' }));
        throw new Error(errorData.error || `HTTP error! status: ${response.status}`);
      }
      
      return await response.json();
    } catch (error) {
      console.error('API Request failed:', error);
      throw error;
    }
  }

  get(endpoint) {
    return this.request(endpoint);
  }

  post(endpoint, data) {
    return this.request(endpoint, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  put(endpoint, data) {
    return this.request(endpoint, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  delete(endpoint) {
    return this.request(endpoint, {
      method: 'DELETE',
    });
  }

  // Notification-specific methods
  notifications = {
    // Get all notifications for current user
    get: () => this.get('/notifications'),

    // Mark a specific notification as read
    markRead: (id) => this.post('/notifications/mark-read', { id }),

    // Mark all notifications as read
    markAllRead: () => this.post('/notifications/mark-all-read', {}),

    // Create a new notification (admin only)
    create: (notificationData) => this.post('/notifications', notificationData),

    // Get unread notification count
    getUnreadCount: () => this.get('/notifications/unread-count'),
  };

  // Reports specific methods
  reports = {
    // Report a listing
    create: (reportData) => this.post('/reports', reportData),

    // Check if user has reported a listing
    check: (listingId) => this.get(`/reports/check?listingId=${listingId}`),

    // Get reports for admin
    get: (status = 'open') => this.get(`/reports?status=${status}`),

    // Update report status
    update: (reportId, status) => this.put(`/reports/${reportId}`, { status }),

    createBroadcast: (reportData) => this.post('/broadcast-reports', reportData),

    // Check if user has reported a broadcast
    checkBroadcast: (broadcastId) => this.get(`/broadcast-reports/check?broadcastId=${broadcastId}`),

    // Get broadcast reports for admin
    getBroadcast: (status = 'open') => this.get(`/broadcast-reports?status=${status}`),
  };
    
  
}

export const api = new ApiClient();