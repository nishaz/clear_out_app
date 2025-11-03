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

module.exports = router;
