const API_BASE_URL = 'http://localhost:5000';

export const broadcastService = {
  async getBroadcasts() {
    const response = await fetch(`${API_BASE_URL}/broadcasts`);
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to fetch broadcasts');
    }
    return await response.json();
  },

  async getBroadcast(id) {
    const response = await fetch(`${API_BASE_URL}/broadcasts/${id}`);
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to fetch broadcast');
    }
    return await response.json();
  },

  async createBroadcast(token, broadcastData) {
    const response = await fetch(`${API_BASE_URL}/broadcasts`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify(broadcastData)
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to create broadcast');
    }
    return await response.json();
  },

  async updateBroadcast(token, broadcastID, updates) {
    const response = await fetch(`${API_BASE_URL}/broadcasts/${broadcastID}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify(updates)
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to update broadcast');
    }
    return await response.json();
  },

  async deleteBroadcast(token, broadcastID) {
    const response = await fetch(`${API_BASE_URL}/broadcasts/${broadcastID}`, {
      method: 'DELETE',
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to delete broadcast');
    }
    return await response.json();
  },

  async getMyBroadcasts(token) {
    const response = await fetch(`${API_BASE_URL}/broadcasts/my-broadcasts`, {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to fetch your broadcasts');
    }
    return await response.json();
  },
};