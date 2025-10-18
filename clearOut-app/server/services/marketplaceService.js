require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

// Initialize Supabase client
const supabase = createClient(
  process.env.supabaseUrl,
  process.env.supabaseKey
);

// Get all available listings
async function getListings() {
  try {
    const { data, error } = await supabase
      .from('listings')
      .select('*')
      .gt('quantity', 0)
      .eq('status', 'active')
      .order('created_at', { ascending: false });

    if (error) throw error;
    return { data, error: null };
  } catch (error) {
    console.error('Error getting listings:', error);
    return { data: null, error };
  }
}

// Get single listing by ID
async function getListingById(listingId) {
  try {
    const { data, error } = await supabase
      .from('listings')
      .select('*')
      .eq('listingID', listingId)
      .single();

    if (error) throw error;
    return { data, error: null };
  } catch (error) {
    console.error('Error getting listing:', error);
    return { data: null, error };
  }
}

// Add or update item in cart
async function upsertCartItem(userId, listingId, quantity) {
  try {
    // First check if listing exists and has sufficient stock
    const { data: listing, error: listingError } = await getListingById(listingId);
    if (listingError || !listing) {
      throw new Error('Listing not found');
    }

    if (listing.quantity < quantity) {
      throw new Error('Insufficient stock');
    }

    // Upsert cart item
    const { data, error } = await supabase
      .from('cart_items')
      .upsert({
        user_id: userId,
        listing_id: listingId,
        quantity: quantity
      }, {
        onConflict: 'user_id,listing_id'
      })
      .select();

    if (error) throw error;
    return { data, error: null };
  } catch (error) {
    console.error('Error upserting cart item:', error);
    return { data: null, error };
  }
}

// Get cart with listing details
async function getCartWithDetails(userId) {
  try {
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

    if (error) throw error;
    return { data, error: null };
  } catch (error) {
    console.error('Error getting cart:', error);
    return { data: null, error };
  }
}

// Update cart item quantity
async function updateCartItem(userId, listingId, quantity) {
  try {
    if (quantity <= 0) {
      // Remove item if quantity is 0 or negative
      return await removeCartItem(userId, listingId);
    }

    // Check stock availability
    const { data: listing, error: listingError } = await getListingById(listingId);
    if (listingError || !listing) {
      throw new Error('Listing not found');
    }

    if (listing.quantity < quantity) {
      throw new Error('Insufficient stock');
    }

    const { data, error } = await supabase
      .from('cart_items')
      .update({ quantity })
      .eq('user_id', userId)
      .eq('listing_id', listingId)
      .select();

    if (error) throw error;
    return { data, error: null };
  } catch (error) {
    console.error('Error updating cart item:', error);
    return { data: null, error };
  }
}

// Remove item from cart
async function removeCartItem(userId, listingId) {
  try {
    const { data, error } = await supabase
      .from('cart_items')
      .delete()
      .eq('user_id', userId)
      .eq('listing_id', listingId)
      .select();

    if (error) throw error;
    return { data, error: null };
  } catch (error) {
    console.error('Error removing cart item:', error);
    return { data: null, error };
  }
}

// Create orders from cart items (one order per seller)
async function createOrdersFromCart(userId) {
  try {
    // Get cart items with listing details
    const { data: cartItems, error: cartError } = await getCartWithDetails(userId);
    if (cartError) throw cartError;

    if (!cartItems || cartItems.length === 0) {
      throw new Error('Cart is empty');
    }

    // Group cart items by seller (ownerID)
    const ordersBySeller = {};
    cartItems.forEach(item => {
      const sellerId = item.listings.ownerID;
      if (!ordersBySeller[sellerId]) {
        ordersBySeller[sellerId] = [];
      }
      ordersBySeller[sellerId].push(item);
    });

    const createdOrders = [];

    // Create one order per seller
    for (const [sellerId, items] of Object.entries(ordersBySeller)) {
      let totalAmount = 0;
      const orderItems = [];

      // Calculate total and prepare order items
      items.forEach(item => {
        const itemTotal = item.listings.price * item.quantity;
        totalAmount += itemTotal;
        orderItems.push({
          listingId: item.listing_id,
          price: item.listings.price,
          quantity: item.quantity
        });
      });

      // Create order
      const { data: order, error: orderError } = await supabase
        .from('order')
        .insert({
          listingID: orderItems[0].listingId, // Using first item's listingId as primary
          buyerID: userId,
          status: 'pending_payment',
          total_amount: totalAmount,
          quantity: orderItems.reduce((sum, item) => sum + item.quantity, 0)
        })
        .select()
        .single();

      if (orderError) throw orderError;

      createdOrders.push({
        orderId: order.orderID,
        sellerId: sellerId,
        totalAmount: totalAmount,
        items: orderItems,
        paynow_qr_url: items[0].listings.paynow_qr_url,
        paynow_recipient: items[0].listings.paynow_recipient
      });
    }

    // Clear cart after successful order creation
    const { error: clearError } = await supabase
      .from('cart_items')
      .delete()
      .eq('user_id', userId);

    if (clearError) {
      console.warn('Warning: Could not clear cart after order creation:', clearError);
    }

    return { data: createdOrders, error: null };
  } catch (error) {
    console.error('Error creating orders from cart:', error);
    return { data: null, error };
  }
}

// Mark order as paid by buyer
async function markBuyerPaid(orderId, buyerId) {
  try {
    // Verify order belongs to buyer and is in correct status
    const { data: order, error: orderError } = await supabase
      .from('order')
      .select('*')
      .eq('orderID', orderId)
      .eq('buyerID', buyerId)
      .single();

    if (orderError || !order) {
      throw new Error('Order not found or unauthorized');
    }

    if (order.status !== 'pending_payment') {
      throw new Error('Order is not in pending payment status');
    }

    // Update order status
    const { data, error } = await supabase
      .from('order')
      .update({
        status: 'awaiting_seller_confirmation',
        buyer_paid_at: new Date().toISOString()
      })
      .eq('orderID', orderId)
      .select()
      .single();

    if (error) throw error;
    return { data, error: null };
  } catch (error) {
    console.error('Error marking buyer paid:', error);
    return { data: null, error };
  }
}

// Seller confirms payment
async function sellerConfirmOrder(orderId, sellerId, note = '') {
  try {
    // Get order with listing details to verify seller ownership
    const { data: order, error: orderError } = await supabase
      .from('order')
      .select(`
        *,
        listings (
          ownerID,
          quantity,
          listingID
        )
      `)
      .eq('orderID', orderId)
      .single();

    if (orderError || !order) {
      throw new Error('Order not found');
    }

    if (order.listings.ownerID !== sellerId) {
      throw new Error('Unauthorized: Not your order');
    }

    if (order.status !== 'awaiting_seller_confirmation') {
      throw new Error('Order is not awaiting seller confirmation');
    }

    // Check if already confirmed
    const { data: existingConfirmation } = await supabase
      .from('payment_confirmations')
      .select('*')
      .eq('order_id', orderId)
      .single();

    if (existingConfirmation) {
      throw new Error('Order already has a confirmation');
    }

    // Create payment confirmation
    const { error: confirmationError } = await supabase
      .from('payment_confirmations')
      .insert({
        order_id: orderId,
        confirmer_user_id: sellerId,
        outcome: 'confirmed',
        note: note
      });

    if (confirmationError) throw confirmationError;

    // Update order status
    const { data, error } = await supabase
      .from('order')
      .update({
        status: 'paid',
        seller_confirmed_at: new Date().toISOString()
      })
      .eq('orderID', orderId)
      .select()
      .single();

    if (error) throw error;

    // Decrement inventory
    const newQuantity = Math.max(0, order.listings.quantity - order.quantity);
    const { error: inventoryError } = await supabase
      .from('listings')
      .update({ quantity: newQuantity })
      .eq('listingID', order.listingID);

    if (inventoryError) {
      console.warn('Warning: Could not update inventory:', inventoryError);
    }

    return { data, error: null };
  } catch (error) {
    console.error('Error confirming order:', error);
    return { data: null, error };
  }
}

// Seller rejects payment
async function sellerRejectOrder(orderId, sellerId, note = '') {
  try {
    // Get order to verify seller ownership
    const { data: order, error: orderError } = await supabase
      .from('order')
      .select(`
        *,
        listings (
          ownerID
        )
      `)
      .eq('orderID', orderId)
      .single();

    if (orderError || !order) {
      throw new Error('Order not found');
    }

    if (order.listings.ownerID !== sellerId) {
      throw new Error('Unauthorized: Not your order');
    }

    if (order.status !== 'awaiting_seller_confirmation') {
      throw new Error('Order is not awaiting seller confirmation');
    }

    // Create payment confirmation
    const { error: confirmationError } = await supabase
      .from('payment_confirmations')
      .insert({
        order_id: orderId,
        confirmer_user_id: sellerId,
        outcome: 'rejected',
        note: note
      });

    if (confirmationError) throw confirmationError;

    // Update order status
    const { data, error } = await supabase
      .from('order')
      .update({
        status: 'rejected'
      })
      .eq('orderID', orderId)
      .select()
      .single();

    if (error) throw error;
    return { data, error: null };
  } catch (error) {
    console.error('Error rejecting order:', error);
    return { data: null, error };
  }
}

// Get buyer's orders
async function getBuyerOrders(buyerId) {
  try {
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
      .eq('buyerID', buyerId)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return { data, error: null };
  } catch (error) {
    console.error('Error getting buyer orders:', error);
    return { data: null, error };
  }
}

// Get seller's orders (sales)
async function getSellerOrders(sellerId) {
  try {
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
      .eq('listings.ownerID', sellerId)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return { data, error: null };
  } catch (error) {
    console.error('Error getting seller orders:', error);
    return { data: null, error };
  }
}

module.exports = {
  getListings,
  getListingById,
  upsertCartItem,
  getCartWithDetails,
  updateCartItem,
  removeCartItem,
  createOrdersFromCart,
  markBuyerPaid,
  sellerConfirmOrder,
  sellerRejectOrder,
  getBuyerOrders,
  getSellerOrders
};
