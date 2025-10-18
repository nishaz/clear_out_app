require('dotenv').config();
const express = require('express');
const { createClient } = require('@supabase/supabase-js');
const marketplaceService = require('../services/marketplaceService');

const router = express.Router();

// Initialize Supabase client for auth
const supabase = createClient(
  process.env.supabaseUrl,
  process.env.supabaseKey
);

// Middleware to authenticate user
const authenticateUser = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.replace('Bearer ', '');
    if (!token) {
      return res.status(401).json({ error: 'No token provided' });
    }

    const { data: { user }, error } = await supabase.auth.getUser(token);
    if (error || !user) {
      return res.status(401).json({ error: 'Invalid token' });
    }

    req.user = user;
    next();
  } catch (error) {
    console.error('Auth error:', error);
    res.status(401).json({ error: 'Authentication failed' });
  }
};

// GET /marketplace/listings - Get all available listings
router.get('/listings', async (req, res) => {
  try {
    const { data, error } = await marketplaceService.getListings();
    
    if (error) {
      console.error('Error fetching listings:', error);
      return res.status(500).json({ error: error.message });
    }

    res.json({ listings: data });
  } catch (error) {
    console.error('Listings endpoint error:', error);
    res.status(500).json({ error: 'Failed to fetch listings' });
  }
});

// GET /marketplace/listings/:id - Get single listing
router.get('/listings/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { data, error } = await marketplaceService.getListingById(id);
    
    if (error) {
      console.error('Error fetching listing:', error);
      return res.status(500).json({ error: error.message });
    }

    if (!data) {
      return res.status(404).json({ error: 'Listing not found' });
    }

    res.json({ listing: data });
  } catch (error) {
    console.error('Listing detail endpoint error:', error);
    res.status(500).json({ error: 'Failed to fetch listing' });
  }
});

// POST /marketplace/cart/add - Add item to cart
router.post('/cart/add', authenticateUser, async (req, res) => {
  try {
    const { listingId, quantity } = req.body;
    const userId = req.user.id;

    if (!listingId || !quantity || quantity <= 0) {
      return res.status(400).json({ error: 'Invalid listingId or quantity' });
    }

    const { data, error } = await marketplaceService.upsertCartItem(userId, listingId, quantity);
    
    if (error) {
      console.error('Error adding to cart:', error);
      return res.status(500).json({ error: error.message });
    }

    res.json({ message: 'Item added to cart', cartItem: data });
  } catch (error) {
    console.error('Add to cart endpoint error:', error);
    res.status(500).json({ error: 'Failed to add item to cart' });
  }
});

// GET /marketplace/cart - Get user's cart
router.get('/cart', authenticateUser, async (req, res) => {
  try {
    const userId = req.user.id;
    const { data, error } = await marketplaceService.getCartWithDetails(userId);
    
    if (error) {
      console.error('Error fetching cart:', error);
      return res.status(500).json({ error: error.message });
    }

    res.json({ cart: data || [] });
  } catch (error) {
    console.error('Cart endpoint error:', error);
    res.status(500).json({ error: 'Failed to fetch cart' });
  }
});

// POST /marketplace/cart/update - Update cart item quantity
router.post('/cart/update', authenticateUser, async (req, res) => {
  try {
    const { listingId, quantity } = req.body;
    const userId = req.user.id;

    if (!listingId || quantity < 0) {
      return res.status(400).json({ error: 'Invalid listingId or quantity' });
    }

    const { data, error } = await marketplaceService.updateCartItem(userId, listingId, quantity);
    
    if (error) {
      console.error('Error updating cart:', error);
      return res.status(500).json({ error: error.message });
    }

    res.json({ message: 'Cart updated', cartItem: data });
  } catch (error) {
    console.error('Update cart endpoint error:', error);
    res.status(500).json({ error: 'Failed to update cart' });
  }
});

// POST /marketplace/cart/remove - Remove item from cart
router.post('/cart/remove', authenticateUser, async (req, res) => {
  try {
    const { listingId } = req.body;
    const userId = req.user.id;

    if (!listingId) {
      return res.status(400).json({ error: 'Invalid listingId' });
    }

    const { data, error } = await marketplaceService.removeCartItem(userId, listingId);
    
    if (error) {
      console.error('Error removing from cart:', error);
      return res.status(500).json({ error: error.message });
    }

    res.json({ message: 'Item removed from cart', cartItem: data });
  } catch (error) {
    console.error('Remove from cart endpoint error:', error);
    res.status(500).json({ error: 'Failed to remove item from cart' });
  }
});

// POST /marketplace/checkout - Create orders from cart
router.post('/checkout', authenticateUser, async (req, res) => {
  try {
    const userId = req.user.id;
    const { data, error } = await marketplaceService.createOrdersFromCart(userId);
    
    if (error) {
      console.error('Error during checkout:', error);
      return res.status(500).json({ error: error.message });
    }

    res.json({ 
      message: 'Orders created successfully', 
      orders: data,
      paymentInstructions: data.map(order => ({
        orderId: order.orderId,
        sellerId: order.sellerId,
        totalAmount: order.totalAmount,
        paynow_qr_url: order.paynow_qr_url,
        paynow_recipient: order.paynow_recipient
      }))
    });
  } catch (error) {
    console.error('Checkout endpoint error:', error);
    res.status(500).json({ error: 'Failed to process checkout' });
  }
});

// POST /marketplace/order/:orderId/buyer-paid - Mark order as paid by buyer
router.post('/order/:orderId/buyer-paid', authenticateUser, async (req, res) => {
  try {
    const { orderId } = req.params;
    const userId = req.user.id;

    const { data, error } = await marketplaceService.markBuyerPaid(orderId, userId);
    
    if (error) {
      console.error('Error marking buyer paid:', error);
      return res.status(500).json({ error: error.message });
    }

    res.json({ message: 'Order marked as paid', order: data });
  } catch (error) {
    console.error('Buyer paid endpoint error:', error);
    res.status(500).json({ error: 'Failed to mark order as paid' });
  }
});

// POST /marketplace/order/:orderId/seller-confirm - Seller confirms payment
router.post('/order/:orderId/seller-confirm', authenticateUser, async (req, res) => {
  try {
    const { orderId } = req.params;
    const { note } = req.body;
    const userId = req.user.id;

    const { data, error } = await marketplaceService.sellerConfirmOrder(orderId, userId, note);
    
    if (error) {
      console.error('Error confirming order:', error);
      return res.status(500).json({ error: error.message });
    }

    res.json({ message: 'Order confirmed successfully', order: data });
  } catch (error) {
    console.error('Seller confirm endpoint error:', error);
    res.status(500).json({ error: 'Failed to confirm order' });
  }
});

// POST /marketplace/order/:orderId/seller-reject - Seller rejects payment
router.post('/order/:orderId/seller-reject', authenticateUser, async (req, res) => {
  try {
    const { orderId } = req.params;
    const { note } = req.body;
    const userId = req.user.id;

    const { data, error } = await marketplaceService.sellerRejectOrder(orderId, userId, note);
    
    if (error) {
      console.error('Error rejecting order:', error);
      return res.status(500).json({ error: error.message });
    }

    res.json({ message: 'Order rejected', order: data });
  } catch (error) {
    console.error('Seller reject endpoint error:', error);
    res.status(500).json({ error: 'Failed to reject order' });
  }
});

// GET /marketplace/orders - Get buyer's orders
router.get('/orders', authenticateUser, async (req, res) => {
  try {
    const userId = req.user.id;
    const { data, error } = await marketplaceService.getBuyerOrders(userId);
    
    if (error) {
      console.error('Error fetching orders:', error);
      return res.status(500).json({ error: error.message });
    }

    res.json({ orders: data || [] });
  } catch (error) {
    console.error('Orders endpoint error:', error);
    res.status(500).json({ error: 'Failed to fetch orders' });
  }
});

// GET /marketplace/sales - Get seller's orders (sales)
router.get('/sales', authenticateUser, async (req, res) => {
  try {
    const userId = req.user.id;
    const { data, error } = await marketplaceService.getSellerOrders(userId);
    
    if (error) {
      console.error('Error fetching sales:', error);
      return res.status(500).json({ error: error.message });
    }

    res.json({ sales: data || [] });
  } catch (error) {
    console.error('Sales endpoint error:', error);
    res.status(500).json({ error: 'Failed to fetch sales' });
  }
});

module.exports = router;
