const express = require('express');
const { createClient } = require('@supabase/supabase-js');

const router = express.Router();

// Initialize Supabase client
const supabase = createClient(
  process.env.supabaseUrl,
  process.env.supabaseKey
);

// Middleware to authenticate user (same logic as other routes)
const authenticateUser = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.replace('Bearer ', '');
    if (!token) return res.status(401).json({ error: 'No token provided' });

    const { data: { user }, error } = await supabase.auth.getUser(token);
    if (error || !user) return res.status(401).json({ error: 'Invalid token' });

    req.user = user;
    next();
  } catch (error) {
    console.error('Auth error:', error);
    res.status(401).json({ error: 'Authentication failed' });
  }
};

// GET /notifications - get user's notifications
router.get('/', authenticateUser, async (req, res) => {
  try {
    const userId = req.user.id;
    const { data, error } = await supabase
      .from('notifications')
      .select('*')
      .eq('userID', userId)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching notifications:', error);
      return res.status(500).json({ error: error.message });
    }

    res.json({ notifications: data || [] });
  } catch (error) {
    console.error('Notifications error:', error);
    res.status(500).json({ error: 'Failed to fetch notifications' });
  }
});

// POST /notifications/mark-read - mark a notification as read
router.post('/mark-read', authenticateUser, async (req, res) => {
  try {
    const { id } = req.body; // notification id
    if (!id) return res.status(400).json({ error: 'Missing notification id' });

    const { data, error } = await supabase
      .from('notifications')
      .update({ read: true })
      .eq('id', id)
      .select()
      .single();

    if (error) {
      console.error('Error marking read:', error);
      return res.status(500).json({ error: error.message });
    }

    res.json({ notification: data });
  } catch (error) {
    console.error('Mark read error:', error);
    res.status(500).json({ error: 'Failed to mark notification as read' });
  }
});

// POST /notifications/mark-all-read
router.post('/mark-all-read', authenticateUser, async (req, res) => {
  try {
    const userId = req.user.id;
    const { error } = await supabase
      .from('notifications')
      .update({ read: true })
      .eq('userID', userId);

    if (error) {
      console.error('Error marking all read:', error);
      return res.status(500).json({ error: error.message });
    }

    res.json({ success: true });
  } catch (error) {
    console.error('Mark all read error:', error);
    res.status(500).json({ error: 'Failed to mark notifications as read' });
  }
});

// POST /notifications/create - helper to create a notification (admin/test)
router.post('/create', authenticateUser, async (req, res) => {
  try {
    const { userID, listingID, title, message, type } = req.body;
    const payload = {
      userID: userID || req.user.id,
      listingID: listingID || null,
      title: title || 'Notification',
      message: message || '',
      type: type || 'info',
      read: false,
      created_at: new Date().toISOString()
    };

    const { data, error } = await supabase
      .from('notifications')
      .insert([payload])
      .select()
      .single();

    if (error) {
      console.error('Error creating notification:', error);
      return res.status(500).json({ error: error.message });
    }

    res.json({ notification: data });
  } catch (error) {
    console.error('Create notification error:', error);
    res.status(500).json({ error: 'Failed to create notification' });
  }
});

// Implement notifyOldListings directly on this router so other routes can call it
router.notifyOldListings = async function(supabaseClient) {
  try {
    const twoMonthsAgo = new Date();
    twoMonthsAgo.setMonth(twoMonthsAgo.getMonth() - 2);

    console.log('🔍 [notifyOldListings] Checking for listings older than:', twoMonthsAgo.toISOString());

    // Find listings older than 2 months that are still active
    const { data: oldListings, error: listingsError } = await supabaseClient
      .from('listings')
      .select('listingID, title, ownerID, created_at, status')
      .eq('status', 'active') // Only active listings
      .lt('created_at', twoMonthsAgo.toISOString());

    if (listingsError) {
      console.error('❌ [notifyOldListings] Error fetching old listings:', listingsError);
      throw listingsError;
    }

    console.log(`📦 [notifyOldListings] Found ${oldListings?.length || 0} old listings`);

    if (!oldListings || oldListings.length === 0) {
      return { success: true, created: 0, skipped: 0 };
    }

    const notificationsToInsert = [];
    let skipped = 0;

    for (const listing of oldListings) {
      // Check if we already notified about this listing
      const { data: existingNotification } = await supabaseClient
        .from('notifications')
        .select('id')
        .eq('listingID', listing.listingID)
        .eq('type', 'info')
        .single();

      if (existingNotification) {
        console.log(`⏭️ [notifyOldListings] Already notified about listing ${listing.listingID}`);
        skipped++;
        continue;
      }

      // Create notification
      notificationsToInsert.push({
        userID: listing.ownerID,
        listingID: listing.listingID,
        title: 'Listing Getting Old',
        message: `Your listing "${listing.title}" has been up for 2+ months. Consider donating or recycling if no longer needed.`,
        type: 'info',
        read: false,
        created_at: new Date().toISOString()
      });
    }

    if (notificationsToInsert.length === 0) {
      console.log('✅ [notifyOldListings] No new notifications to create');
      return { success: true, created: 0, skipped };
    }

    // Insert all notifications at once
    const { error: insertError } = await supabaseClient
      .from('notifications')
      .insert(notificationsToInsert);

    if (insertError) {
      console.error('❌ [notifyOldListings] Error creating notifications:', insertError);
      throw insertError;
    }

    console.log(`✅ [notifyOldListings] Created ${notificationsToInsert.length} notifications`);
    return {
      success: true,
      created: notificationsToInsert.length,
      skipped
    };

  } catch (error) {
    console.error('💥 [notifyOldListings] failed:', error);
    return { success: false, error: (error && error.message) || String(error) };
  }
};

// routes/notifications.js - Add this route
router.post('/check-old-listings', async (req, res) => {
  try {
    console.log('🔄 Checking for old listings...');
    
    const result = await router.notifyOldListings(supabase);
    
    if (!result.success) {
      return res.status(500).json({ 
        error: result.error || 'Failed to check old listings' 
      });
    }

    res.json({ 
      success: true, 
      message: `Created ${result.created} notifications, skipped ${result.skipped} listings`,
      created: result.created,
      skipped: result.skipped
    });

  } catch (error) {
    console.error('Error in check-old-listings:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
