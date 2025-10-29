const API_BASE_URL = 'http://localhost:5000';

// Helper function to safely parse error responses
async function parseErrorResponse(response) {
  const contentType = response.headers.get('content-type');
  
  if (contentType && contentType.includes('application/json')) {
    try {
      const error = await response.json();
      return error.error || `Server error: ${response.status} ${response.statusText}`;
    } catch (parseError) {
      console.error('Failed to parse JSON error response:', parseError);
      return `Server error: ${response.status} ${response.statusText}`;
    }
  } else {
    // Not JSON, read as text
    const text = await response.text();
    console.error('Non-JSON error response:', text.substring(0, 200));
    return `Server error: ${response.status} ${response.statusText}`;
  }
}

export const cartOrderService = {

    // Add item to cart
  async addToCart(token, listingID, quantity) {
    const response = await fetch(`${API_BASE_URL}/cartOrder/cart/add`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ listingID, quantity })
    });

    if (!response.ok) {
      const errorMessage = await parseErrorResponse(response);
      throw new Error(errorMessage);
    }

    return await response.json();
  },

  // Get user's cart
  async getCart(token) {
    const response = await fetch(`${API_BASE_URL}/cartOrder/cart`, {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });

    if (!response.ok) {
      const errorMessage = await parseErrorResponse(response);
      throw new Error(errorMessage);
    }

    return await response.json();
  },

  // Update cart item quantity
  async updateCartItem(token, listingID, quantity) {
    const response = await fetch(`${API_BASE_URL}/cartOrder/cart/update`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ listingID, quantity })
    });

    if (!response.ok) {
      const errorMessage = await parseErrorResponse(response);
      throw new Error(errorMessage);
    }

    return await response.json();
  },

  // Remove item from cart
  async removeFromCart(token, listingID) {
    const response = await fetch(`${API_BASE_URL}/cartOrder/cart/remove`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ listingID })
    });

    if (!response.ok) {
      const errorMessage = await parseErrorResponse(response);
      throw new Error(errorMessage);
    }

    return await response.json();
  },

  // Process Stripe payment (mock)
  async processStripePayment(token, paymentData) {
    const response = await fetch(`${API_BASE_URL}/cartOrder/stripe/payment-intent`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify(paymentData)
    });

    if (!response.ok) {
      const errorMessage = await parseErrorResponse(response);
      throw new Error(errorMessage);
    }

    return await response.json();
  },

  // Checkout - create orders from cart
  async checkout(token) {
    const response = await fetch(`${API_BASE_URL}/cartOrder/checkout`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      }
    });

    if (!response.ok) {
      const errorMessage = await parseErrorResponse(response);
      throw new Error(errorMessage);
    }

    return await response.json();
  },

  // Mark order as paid by buyer
  async markBuyerPaid(token, orderId) {
    const response = await fetch(`${API_BASE_URL}/cartOrder/order/${orderId}/buyer-paid`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      }
    });

    if (!response.ok) {
      const errorMessage = await parseErrorResponse(response);
      throw new Error(errorMessage);
    }

    return await response.json();
  },

  // Seller confirms payment
  async sellerConfirm(token, orderId, note = '') {
    const response = await fetch(`${API_BASE_URL}/cartOrder/order/${orderId}/seller-confirm`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ note })
    });

    if (!response.ok) {
      const errorMessage = await parseErrorResponse(response);
      throw new Error(errorMessage);
    }

    return await response.json();
  },

  // Seller rejects payment
  async sellerReject(token, orderId, note = '') {
    const response = await fetch(`${API_BASE_URL}/cartOrder/order/${orderId}/seller-reject`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ note })
    });

    if (!response.ok) {
      const errorMessage = await parseErrorResponse(response);
      throw new Error(errorMessage);
    }

    return await response.json();
  },

  // Get buyer's orders
  async getOrders(token) {
    const response = await fetch(`${API_BASE_URL}/cartOrder/orders`, {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });

    if (!response.ok) {
      const errorMessage = await parseErrorResponse(response);
      throw new Error(errorMessage);
    }

    return await response.json();
  },

  // Get seller's sales
  async getSales(token) {
    const response = await fetch(`${API_BASE_URL}/cartOrder/sales`, {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });

    if (!response.ok) {
      const errorMessage = await parseErrorResponse(response);
      throw new Error(errorMessage);
    }

    return await response.json();
  }
}