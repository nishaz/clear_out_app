require('dotenv').config();
const express = require('express');
const { createClient } = require('@supabase/supabase-js');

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
    console.log('🔄 Querying listings from database...');
    
    const { data, error } = await supabase
      .from('listings')
      .select('*')
      .gt('quantity', 0)
      .eq('status', 'active')
      .order('created_at', { ascending: false });

    if (error) {
      console.log('Database error:', error);
      throw error;
    }

    console.log('Sending response with', data.length, 'listings');
    res.json({ listings: data });
    
  } catch (error) {
    console.log('Route error:', error);
    res.status(500).json({ error: error.message });
  }
});

// GET /marketplace/listings/:id - Get single listing
router.get('/listings/:id', async (req, res) => {
  try {
    const listingId = req.params.id;
    const { data, error } = await supabase
      .from('listings')
      .select('*')
      .eq('listingID', listingId)
      .single();

    if (error) throw error;
    res.json({ listing: data });
  } catch (error) {
    console.error('Error getting listing:', error);
    res.status(500).json({ error: error.message });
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

    // Verify listing exists and stock is sufficient
    const { data: listing, error: listingError } = await supabase
      .from('listings')
      .select('*')
      .eq('listingID', listingId)
      .single();
    if (listingError || !listing) {
      return res.status(404).json({ error: 'Listing not found' });
    }
    if (listing.quantity < quantity) {
      return res.status(400).json({ error: 'Insufficient stock' });
    }

    const { data, error } = await supabase
      .from('cart_items')
      .upsert({
        user_id: userId,
        listing_id: listingId,
        quantity: quantity
      }, { onConflict: 'user_id,listing_id' })
      .select();
    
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
    const { data, error } = await supabase
      .from('cart_items')
      .select(`
        *,
        listings (
          listingID,
          title,
          description,
          price,
          quantity,
          condition,
          category,
          ownerID,
          paynow_qr_url,
          paynow_recipient
        )
      `)
      .eq('user_id', userId)
      .order('created_at', { ascending: false });
    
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

    if (quantity <= 0) {
      const { data, error } = await supabase
        .from('cart_items')
        .delete()
        .eq('user_id', userId)
        .eq('listing_id', listingId)
        .select();
      if (error) throw error;
      return res.json({ message: 'Item removed from cart', cartItem: data });
    }

    const { data: listing, error: listingError } = await supabase
      .from('listings')
      .select('*')
      .eq('listingID', listingId)
      .single();
    if (listingError || !listing) {
      return res.status(404).json({ error: 'Listing not found' });
    }
    if (listing.quantity < quantity) {
      return res.status(400).json({ error: 'Insufficient stock' });
    }

    const { data, error } = await supabase
      .from('cart_items')
      .update({ quantity })
      .eq('user_id', userId)
      .eq('listing_id', listingId)
      .select();
    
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

    const { data, error } = await supabase
      .from('cart_items')
      .delete()
      .eq('user_id', userId)
      .eq('listing_id', listingId)
      .select();
    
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
    // Get cart items with listing details
    const { data: cartItems, error: cartError } = await supabase
      .from('cart_items')
      .select(`
        *,
        listings (
          listingID,
          price,
          quantity,
          ownerID,
          paynow_qr_url,
          paynow_recipient
        )
      `)
      .eq('user_id', userId)
      .order('created_at', { ascending: false });
    if (cartError) throw cartError;
    if (!cartItems || cartItems.length === 0) {
      return res.status(400).json({ error: 'Cart is empty' });
    }

    const ordersBySeller = {};
    cartItems.forEach(item => {
      const sellerId = item.listings.ownerID;
      if (!ordersBySeller[sellerId]) ordersBySeller[sellerId] = [];
      ordersBySeller[sellerId].push(item);
    });

    const createdOrders = [];
    for (const [sellerId, items] of Object.entries(ordersBySeller)) {
      let totalAmount = 0;
      let totalQuantity = 0;
      items.forEach(item => {
        totalAmount += item.listings.price * item.quantity;
        totalQuantity += item.quantity;
      });

      const { data: order, error: orderError } = await supabase
        .from('order')
        .insert({
          listingID: items[0].listings.listingID,
          buyerID: userId,
          status: 'completed',
          total_amount: totalAmount,
          quantity: totalQuantity
        })
        .select()
        .single();
      if (orderError) throw orderError;

      // decrement inventory
      const newQuantity = Math.max(0, items[0].listings.quantity - totalQuantity);
      const { error: inventoryError } = await supabase
        .from('listings')
        .update({ quantity: newQuantity })
        .eq('listingID', items[0].listings.listingID);
      if (inventoryError) console.warn('Warning: Could not update inventory:', inventoryError);

      createdOrders.push({
        orderId: order.orderID,
        sellerId,
        totalAmount,
        items: items.map(i => ({ listingId: i.listing_id, price: i.listings.price, quantity: i.quantity })),
        paynow_qr_url: items[0].listings.paynow_qr_url,
        paynow_recipient: items[0].listings.paynow_recipient
      });
    }

    // Clear cart
    const { error: clearError } = await supabase
      .from('cart_items')
      .delete()
      .eq('user_id', userId);
    if (clearError) console.warn('Warning: Could not clear cart after order creation:', clearError);

    const data = createdOrders;
    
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

// GET /marketplace/orders - Get buyer's orders
router.get('/orders', authenticateUser, async (req, res) => {
  try {
    const userId = req.user.id;
    const { data, error } = await supabase
      .from('order')
      .select(`
        *,
        listings (
          listingID,
          title,
          description,
          price,
          condition,
          category,
          ownerID
        )
      `)
      .eq('buyerID', userId)
      .order('created_at', { ascending: false });
    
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
    const { data, error } = await supabase
      .from('order')
      .select(`
        *,
        listings (
          listingID,
          title,
          description,
          price,
          condition,
          category,
          ownerID
        ),
        users!order_buyerID_fkey (
          id,
          name,
          email
        )
      `)
      .eq('listings.ownerID', userId)
      .order('created_at', { ascending: false });
    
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

// Listings CRUD and My Listings
router.post('/listings', authenticateUser, async (req, res) => {
  try {
    const {
      title,
      description,
      price,
      quantity,
      condition,
      category,
      paynow_qr_url,
      paynow_recipient
    } = req.body;
    if (!title || !description || (!price && price !== 0) || quantity == null || !condition || !category) {
      return res.status(400).json({ error: 'Missing required fields' });
    }
    const { data, error } = await supabase
      .from('listings')
      .insert({
        title,
        description,
        price,
        quantity,
        condition,
        category,
        ownerID: req.user.id,
        status: 'active',
        paynow_qr_url: paynow_qr_url || null,
        paynow_recipient: paynow_recipient || null
      })
      .select()
      .single();
    if (error) throw error;
    res.json({ listing: data });
  } catch (error) {
    console.error('Create listing error:', error);
    res.status(500).json({ error: 'Failed to create listing' });
  }
});

router.put('/listings/:id', authenticateUser, async (req, res) => {
  try {
    const listingId = req.params.id;
    // Ensure listing belongs to user
    const { data: listing, error: getErr } = await supabase
      .from('listings')
      .select('ownerID')
      .eq('listingID', listingId)
      .single();
    if (getErr || !listing) return res.status(404).json({ error: 'Listing not found' });
    if (listing.ownerID !== req.user.id) return res.status(403).json({ error: 'Forbidden' });

    const allowed = ['title','description','price','quantity','condition','category','status','paynow_qr_url','paynow_recipient'];
    const updateData = {};
    for (const key of allowed) if (key in req.body) updateData[key] = req.body[key];

    const { data, error } = await supabase
      .from('listings')
      .update(updateData)
      .eq('listingID', listingId)
      .select()
      .single();
    if (error) throw error;
    res.json({ listing: data });
  } catch (error) {
    console.error('Update listing error:', error);
    res.status(500).json({ error: 'Failed to update listing' });
  }
});

router.delete('/listings/:id', authenticateUser, async (req, res) => {
  try {
    const listingId = req.params.id;
    const { data: listing, error: getErr } = await supabase
      .from('listings')
      .select('ownerID')
      .eq('listingID', listingId)
      .single();
    if (getErr || !listing) return res.status(404).json({ error: 'Listing not found' });
    if (listing.ownerID !== req.user.id) return res.status(403).json({ error: 'Forbidden' });

    // Soft delete for safety
    const { error } = await supabase
      .from('listings')
      .update({ status: 'deleted' })
      .eq('listingID', listingId);
    if (error) throw error;
    res.json({ success: true });
  } catch (error) {
    console.error('Delete listing error:', error);
    res.status(500).json({ error: 'Failed to delete listing' });
  }
});

router.get('/my-listings', authenticateUser, async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('listings')
      .select('*')
      .eq('ownerID', req.user.id)
      .order('created_at', { ascending: false });
    if (error) throw error;
    res.json({ listings: data || [] });
  } catch (error) {
    console.error('My listings error:', error);
    res.status(500).json({ error: 'Failed to fetch your listings' });
  }
});

module.exports = router;
