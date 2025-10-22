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

  // Create a new listing
  async createListing(token, listing) {
    const response = await fetch(`${API_BASE_URL}/marketplace/listings`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify(listing)
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to create listing');
    }
    return await response.json();
  },

  // Update an existing listing
  async updateListing(token, listingId, updates) {
    const response = await fetch(`${API_BASE_URL}/marketplace/listings/${listingId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify(updates)
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to update listing');
    }
    return await response.json();
  },

  // Delete a listing
  async deleteListing(token, listingId) {
    const response = await fetch(`${API_BASE_URL}/marketplace/listings/${listingId}`, {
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

  // Add item to cart
  async addToCart(token, listingId, quantity) {
    const response = await fetch(`${API_BASE_URL}/marketplace/cart/add`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ listingId, quantity })
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to add item to cart');
    }

    return await response.json();
  },

  // Get user's cart
  async getCart(token) {
    const response = await fetch(`${API_BASE_URL}/marketplace/cart`, {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to fetch cart');
    }

    return await response.json();
  },

  // Update cart item quantity
  async updateCartItem(token, listingId, quantity) {
    const response = await fetch(`${API_BASE_URL}/marketplace/cart/update`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ listingId, quantity })
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to update cart item');
    }

    return await response.json();
  },

  // Remove item from cart
  async removeFromCart(token, listingId) {
    const response = await fetch(`${API_BASE_URL}/marketplace/cart/remove`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ listingId })
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to remove item from cart');
    }

    return await response.json();
  },

  // Checkout - create orders from cart
  async checkout(token) {
    const response = await fetch(`${API_BASE_URL}/marketplace/checkout`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      }
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to process checkout');
    }

    return await response.json();
  },

  // Mark order as paid by buyer
  async markBuyerPaid(token, orderId) {
    const response = await fetch(`${API_BASE_URL}/marketplace/order/${orderId}/buyer-paid`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      }
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to mark order as paid');
    }

    return await response.json();
  },

  // Seller confirms payment
  async sellerConfirm(token, orderId, note = '') {
    const response = await fetch(`${API_BASE_URL}/marketplace/order/${orderId}/seller-confirm`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ note })
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to confirm order');
    }

    return await response.json();
  },

  // Seller rejects payment
  async sellerReject(token, orderId, note = '') {
    const response = await fetch(`${API_BASE_URL}/marketplace/order/${orderId}/seller-reject`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ note })
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to reject order');
    }

    return await response.json();
  },

  // Get buyer's orders
  async getOrders(token) {
    const response = await fetch(`${API_BASE_URL}/marketplace/orders`, {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to fetch orders');
    }

    return await response.json();
  },

  // Get seller's sales
  async getSales(token) {
    const response = await fetch(`${API_BASE_URL}/marketplace/sales`, {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to fetch sales');
    }

    return await response.json();
  }
};
