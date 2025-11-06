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
          ownerID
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
          ownerID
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
    let buyerPointsToAdd = 0;

    for (const [sellerId, items] of Object.entries(ordersBySeller)) {
      console.log('🛒 CHECKOUT: Processing seller:', sellerId, 'with', items.length, 'items');
      
      let totalAmount = 0;
      let totalQuantity = 0;
      items.forEach(item => {
        totalAmount += item.listings.price * item.quantity;
        totalQuantity += item.quantity;
      });

      buyerPointsToAdd += totalQuantity * 5;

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

      try {
        const { data: sellerData, error: sellerErr } = await supabase
          .from('users')
          .select('points')
          .eq('id', sellerId)
          .single();
        if (!sellerErr && sellerData) {
          const currentPoints = sellerData.points || 0;
          const sellerPointsToAdd = totalQuantity * 5; // 5 points per item
          const updatedPoints = currentPoints + sellerPointsToAdd;
          const { error: updateSellerErr } = await supabase
            .from('users')
            .update({ points: updatedPoints })
            .eq('id', sellerId);
          if (updateSellerErr) console.warn('Could not update seller points:', updateSellerErr);
          else console.log(`✅ Seller ${sellerId} awarded ${sellerPointsToAdd} points (now ${updatedPoints})`);
        }
      } catch (e) {
        console.warn('Error awarding points to seller:', e);
      }
      
      const listingUpdates = {};
      items.forEach(item => {
        const listingID = item.listings.listingID;
        if (!listingUpdates[listingID]) {
          listingUpdates[listingID] = { 
            quantityOrdered: 0,
            currentQuantity: item.listings.quantity // Store original quantity
          };
        }
        listingUpdates[listingID].quantityOrdered += item.quantity;
      });

      for (const [listingID, updateInfo] of Object.entries(listingUpdates)) {
        console.log('🛒 CHECKOUT: Updating listing', listingID, '- Ordered:', updateInfo.quantityOrdered, 'Current:', updateInfo.currentQuantity);
        
        const newQuantity = Math.max(0, updateInfo.currentQuantity - updateInfo.quantityOrdered);
        
        const updateData = { 
          quantity: newQuantity 
        };
        
        if (newQuantity === 0) {
          updateData.status = 'sold';
          console.log('✅ Marking listing', listingID, 'as SOLD (quantity reached 0)');
        } else {
          console.log('✅ Updating listing', listingID, 'quantity to', newQuantity, '(still available)');
        }

        const { error: updateError } = await supabase
          .from('listings')
          .update(updateData)
          .eq('listingID', listingID);
        
        if (updateError) {
          console.warn('Warning: Could not update listing', listingID, ':', updateError);
        } else {
          console.log('✅ Successfully updated listing', listingID);
        }
      }

      createdOrders.push({
        orderId: order.orderID || order.id,
        sellerId,
        totalAmount,
        items: items.map(i => ({ listingID: i.listingID, price: i.listings.price, quantity: i.quantity })),
      });

      // Create notifications for seller and buyer about the sale
      try {
        const listingId = items[0].listings.listingID;
        const buyerId = userId;
        // Get buyer name for message
        const { data: buyerUser } = await supabase.from('users').select('id, name').eq('id', buyerId).single();
        const buyerName = (buyerUser && buyerUser.name) ? buyerUser.name : 'A buyer';

        // Normalize notification type to match DB constraint
        const normalizeType = (t) => {
          const allowed = ['info', 'warning', 'error'];
          return allowed.includes(t) ? t : 'info';
        };

        const sellerNotif = {
          userID: sellerId,
          listingID: listingId,
          title: 'Item sold',
          message: `${buyerName} purchased your item (Order ${order.orderID || order.id})`,
          type: normalizeType('success'),
          read: false,
          created_at: new Date().toISOString()
        };

        const buyerNotif = {
          userID: buyerId,
          listingID: listingId,
          title: 'Purchase successful',
          message: `You purchased an item (Order ${order.orderID || order.id})`,
          type: normalizeType('success'),
          read: false,
          created_at: new Date().toISOString()
        };

        const { data: notifData, error: notifErr } = await supabase.from('notifications').insert([sellerNotif, buyerNotif]);
        if (notifErr) console.warn('Could not create notifications:', notifErr);
      } catch (e) {
        console.warn('Error creating notifications for order:', e);
      }
    }

    try {
      if (buyerPointsToAdd > 0) {
        const { data: buyerData, error: buyerErr } = await supabase
          .from('users')
          .select('points')
          .eq('id', userId)
          .single();
        if (!buyerErr && buyerData) {
          const currentBuyerPoints = buyerData.points || 0;
          const updatedBuyerPoints = currentBuyerPoints + buyerPointsToAdd;
          const { error: updateBuyerErr } = await supabase
            .from('users')
            .update({ points: updatedBuyerPoints })
            .eq('id', userId);
          if (updateBuyerErr) console.warn('Could not update buyer points:', updateBuyerErr);
          else console.log(`✅ Buyer ${userId} awarded ${buyerPointsToAdd} points (now ${updatedBuyerPoints})`);
        }
      }
    } catch (e) {
      console.warn('Error awarding points to buyer:', e);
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
      pointsAwarded: {
        buyer: buyerPointsToAdd,
      },
      paymentInstructions: data.map(order => ({
        orderId: order.orderId,
        sellerId: order.sellerId,
        totalAmount: order.totalAmount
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
