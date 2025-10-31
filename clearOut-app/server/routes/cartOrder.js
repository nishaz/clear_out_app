require('dotenv').config();
const express = require('express');
const { createClient } = require('@supabase/supabase-js');

const router = express.Router();

// Optional Stripe integration - only load if package is installed
let stripe = null;
try {
  const stripeModule = require('stripe');
  stripe = stripeModule(process.env.STRIPE_SECRET_KEY || 'sk_test_mock_key_for_demonstration');
} catch (err) {
  console.log('Stripe module not installed, using mock mode');
}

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

// POST /marketplace/cart/add - Add item to cart
router.post('/cart/add', authenticateUser, async (req, res) => {
  try {
    const { listingID, quantity } = req.body;
    const userId = req.user.id;

    if (!listingID || !quantity || quantity <= 0) {
      return res.status(400).json({ error: 'Invalid listingID or quantity' });
    }

    // Verify listing exists and stock is sufficient
    const { data: listing, error: listingError } = await supabase
      .from('listings')
      .select('*')
      .eq('listingID', listingID)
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
        listingID: listingID,
        quantity: quantity
      }, { onConflict: 'user_id,listingID' })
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
    const { listingID, quantity } = req.body;
    const userId = req.user.id;

    if (!listingID || quantity < 0) {
      return res.status(400).json({ error: 'Invalid listingID or quantity' });
    }

    if (quantity <= 0) {
      const { data, error } = await supabase
        .from('cart_items')
        .delete()
        .eq('user_id', userId)
        .eq('listingID', listingID)
        .select();
      if (error) throw error;
      return res.json({ message: 'Item removed from cart', cartItem: data });
    }

    const { data: listing, error: listingError } = await supabase
      .from('listings')
      .select('*')
      .eq('listingID', listingID)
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
      .eq('listingID', listingID)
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
    const { listingID } = req.body;
    const userId = req.user.id;

    if (!listingID) {
      return res.status(400).json({ error: 'Invalid listingID' });
    }

    const { data, error } = await supabase
      .from('cart_items')
      .delete()
      .eq('user_id', userId)
      .eq('listingID', listingID)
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

// POST /marketplace/stripe/payment-intent - Create a mock Stripe PaymentIntent
router.post('/stripe/payment-intent', authenticateUser, async (req, res) => {
  try {
    const { amount, currency, cardNumber, cardExpiry, cardCVC, cardName, cardZip } = req.body;
    
    if (!amount || amount <= 0) {
      return res.status(400).json({ error: 'Invalid payment amount' });
    }

    // Mock card validation
    if (!cardNumber || cardNumber.replace(/\s/g, '').length < 16) {
      return res.status(400).json({ error: 'Invalid card number' });
    }

    if (!cardExpiry || !cardCVC || !cardName) {
      return res.status(400).json({ error: 'Missing required card details' });
    }

    // Mock payment processing - simulate Stripe API call
    // In a real implementation, you would use:
    // const paymentIntent = await stripe.paymentIntents.create({
    //   amount: amount,
    //   currency: currency || 'sgd',
    //   metadata: { integration_check: 'accept_a_payment' }
    // });

    // Mock successful payment
    const mockPaymentIntent = {
      id: 'pi_mock_' + Date.now(),
      amount: amount,
      currency: currency || 'sgd',
      status: 'succeeded',
      client_secret: 'pi_mock_secret_' + Date.now()
    };

    res.json({
      success: true,
      paymentIntent: mockPaymentIntent,
      message: 'Payment processed successfully (mock)'
    });
  } catch (error) {
    console.error('Stripe payment intent error:', error);
    res.status(500).json({ error: 'Failed to create payment intent' });
  }
});

// POST /marketplace/checkout - Create orders from cart
router.post('/checkout', authenticateUser, async (req, res) => {
  try {
    console.log('🛒 CHECKOUT: Starting checkout process');
    const userId = req.user.id;
    console.log('🛒 CHECKOUT: User ID:', userId);
    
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
    
    console.log('🛒 CHECKOUT: Cart items query result:', { cartItems, cartError });
    
    if (cartError) {
      console.error('🛒 CHECKOUT: Cart query error:', cartError);
      throw cartError;
    }
    
    if (!cartItems || cartItems.length === 0) {
      console.log('🛒 CHECKOUT: Cart is empty');
      return res.status(400).json({ error: 'Cart is empty' });
    }

    console.log('🛒 CHECKOUT: Processing', cartItems.length, 'cart items');

    const ordersBySeller = {};
    cartItems.forEach(item => {
      const sellerId = item.listings.ownerID;
      if (!ordersBySeller[sellerId]) ordersBySeller[sellerId] = [];
      ordersBySeller[sellerId].push(item);
    });

    console.log('🛒 CHECKOUT: Orders by seller:', Object.keys(ordersBySeller));

    const createdOrders = [];
    for (const [sellerId, items] of Object.entries(ordersBySeller)) {
      console.log('🛒 CHECKOUT: Processing seller:', sellerId, 'with', items.length, 'items');
      
      let totalAmount = 0;
      let totalQuantity = 0;
      items.forEach(item => {
        totalAmount += item.listings.price * item.quantity;
        totalQuantity += item.quantity;
      });

      console.log('🛒 CHECKOUT: Creating order for seller', sellerId, '- Amount:', totalAmount, 'Quantity:', totalQuantity);

      const { data: order, error: orderError } = await supabase
        .from('order')
        .insert({
          listingiD: items[0].listings.listingID,
          buyerID: userId,
          status: 'completed',
          total_amount: totalAmount,
          quantity: totalQuantity
        })
        .select()
        .single();
      
      console.log('🛒 CHECKOUT: Order creation result:', { order, orderError });
      
      if (orderError) {
        console.error('🛒 CHECKOUT: Order creation error:', orderError);
        throw orderError;
      }

      // Update listing status to 'sold' and decrement inventory for all unique listings in this order
      const listingUpdates = {};
      items.forEach(item => {
        const listingID = item.listings.listingID;
        if (!listingUpdates[listingID]) {
          listingUpdates[listingID] = { quantityOrdered: 0 };
        }
        listingUpdates[listingID].quantityOrdered += item.quantity;
      });

      // Process each unique listing
      for (const [listingID, updateInfo] of Object.entries(listingUpdates)) {
        // Get current listing to check quantity
        const { data: currentListing, error: getListingError } = await supabase
          .from('listings')
          .select('quantity')
          .eq('listingID', listingID)
          .single();

        if (getListingError) {
          console.warn('Warning: Could not fetch listing', listingID, 'for update:', getListingError);
          continue;
        }

        // Update status to 'sold'
        const { error: statusError } = await supabase
          .from('listings')
          .update({ status: 'sold' })
          .eq('listingID', listingID);
        
        if (statusError) {
          console.warn('Warning: Could not update listing status to sold for listingID:', listingID, statusError);
        } else {
          console.log('✅ Updated listing', listingID, 'status to sold');
        }

        // Decrement inventory
        const newQuantity = Math.max(0, (currentListing.quantity || 0) - updateInfo.quantityOrdered);
        const { error: inventoryError } = await supabase
          .from('listings')
          .update({ quantity: newQuantity })
          .eq('listingID', listingID);
        
        if (inventoryError) {
          console.warn('Warning: Could not update inventory for listingID:', listingID, inventoryError);
        } else {
          console.log('✅ Updated listing', listingID, 'inventory to', newQuantity);
        }
      }

      createdOrders.push({
        orderId: order.orderID || order.id, // Fix: use correct field name
        sellerId,
        totalAmount,
        items: items.map(i => ({ listingID: i.listingID, price: i.listings.price, quantity: i.quantity })),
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
    
    console.log('🛒 CHECKOUT: Successfully created', createdOrders.length, 'orders');
    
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
    console.error('🛒 CHECKOUT: Checkout endpoint error:', error);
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

module.exports = router;