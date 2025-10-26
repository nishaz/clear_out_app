const API_BASE_URL = 'http://localhost:5000';

export const marketService = {
  // Get all available listings
  async getListings() {
    const response = await fetch(`${API_BASE_URL}/marketplace/listings`);
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to fetch listings');
    }

    return await response.json();
  },

  // Get single listing by ID
  async getListing(id) {
    const response = await fetch(`${API_BASE_URL}/marketplace/listings/${id}`);
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to fetch listing');
    }

    return await response.json();
  },

  // Get public user info by id for listing display
  async getUser(userId) {
    const response = await fetch(`${API_BASE_URL}/marketplace/user/${userId}`);
    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Failed to fetch user' }));
      throw new Error(error.error || 'Failed to fetch user');
    }
    return await response.json();
  },

  // Create listing with image (using FormData)
  async createListing(token, listingData, imageFile = null) {
    const formData = new FormData();
    
    // Append all listing data as JSON
    formData.append('listingData', JSON.stringify(listingData));
    
    // Append image file if exists
    if (imageFile) {
      formData.append('image', imageFile); // Send the actual File object
    }

    const response = await fetch(`${API_BASE_URL}/marketplace/listings`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`
        // Don't set Content-Type - let browser set it with boundary
      },
      body: formData
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to create listing');
    }

    return await response.json();
  },

  // Update listing
  async updateListing(token, listingID, updates, imageFile = null) {
    const formData = new FormData();
    formData.append('listingData', JSON.stringify(updates));
    
    if (imageFile) {
      formData.append('image', imageFile);
    }

    const response = await fetch(`${API_BASE_URL}/marketplace/listings/${listingID}`, {
      method: 'PUT',
      headers: {
        'Authorization': `Bearer ${token}`
      },
      body: formData
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to update listing');
    }
    return await response.json();
  },

  // Delete a listing
  async deleteListing(token, listingID) {
    const response = await fetch(`${API_BASE_URL}/marketplace/listings/${listingID}`, {
      method: 'DELETE',
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to delete listing');
    }
    return await response.json();
  },

  // Get authenticated user's listings
  async getMyListings(token) {
    const response = await fetch(`${API_BASE_URL}/marketplace/my-listings`, {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to fetch your listings');
    }
    return await response.json();
  },
};
