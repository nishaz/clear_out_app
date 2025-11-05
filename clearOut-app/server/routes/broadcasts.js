require('dotenv').config();
const express = require('express');
const { createClient } = require('@supabase/supabase-js');

const router = express.Router();

// Initialize Supabase client
const supabase = createClient(
  process.env.supabaseUrl,
  process.env.supabaseKey
);

const updateExpiredBroadcasts = async () => {
  try {
    const now = new Date().toISOString();
    
    const { data, error } = await supabase
      .from('broadcasts')
      .update({ 
        status: 'expired', 
        updated_at: now 
      })
      .lt('endDate', now)
      .eq('status', 'active');

    if (error) throw error;
    
    if (data && data.length > 0) {
      console.log(`🔄 Auto-updated ${data.length} expired broadcasts`);
    }
  } catch (error) {
    console.error('Error auto-updating broadcasts:', error);
  }
};

setInterval(updateExpiredBroadcasts, 10000);
setTimeout(updateExpiredBroadcasts, 2000);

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

// Broadcast status
const getBroadcastStatus = (endDate) => {
  const now = new Date();
  const end = new Date(endDate);
  return end < now ? 'expired' : 'active';
};

// GET /broadcasts - Get all broadcasts 
router.get('/', async (req, res) => {
  try {
    const { data: allBroadcasts, error } = await supabase
      .from('broadcasts')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw error;

    const now = new Date();
    const updatePromises = [];
    const updatedBroadcasts = [];

    allBroadcasts.forEach(broadcast => {
      const endDate = new Date(broadcast.endDate);
      const shouldBeExpired = endDate < now;
      
      if (shouldBeExpired && broadcast.status === 'active') {
        updatePromises.push(
          supabase
            .from('broadcasts')
            .update({ status: 'expired', updated_at: new Date().toISOString() })
            .eq('broadcastID', broadcast.broadcastID)
        );
        updatedBroadcasts.push({
          ...broadcast,
          status: 'expired'
        });
      } else {
        updatedBroadcasts.push(broadcast);
      }
    });

    if (updatePromises.length > 0) {
      await Promise.all(updatePromises);
      console.log(`Updated ${updatePromises.length} broadcasts to expired status`);
    }

    const activeBroadcasts = updatedBroadcasts.filter(broadcast => broadcast.status === 'active');
    
    res.json({ broadcasts: activeBroadcasts });
  } catch (error) {
    console.error('Get broadcasts error:', error);
    res.status(500).json({ error: error.message });
  }
});

// GET /broadcasts/my-broadcasts - Get user's broadcasts 
router.get('/my-broadcasts', authenticateUser, async (req, res) => {
  try {
    const { data: userBroadcasts, error } = await supabase
      .from('broadcasts')
      .select('*')
      .eq('ownerID', req.user.id)
      .order('created_at', { ascending: false });
    
    if (error) throw error;

    const now = new Date();
    const updatePromises = [];
    const updatedBroadcasts = [];

    userBroadcasts.forEach(broadcast => {
      const endDate = new Date(broadcast.endDate);
      const shouldBeExpired = endDate < now;
      
      if (shouldBeExpired && broadcast.status === 'active') {
        updatePromises.push(
          supabase
            .from('broadcasts')
            .update({ status: 'expired', updated_at: new Date().toISOString() })
            .eq('broadcastID', broadcast.broadcastID)
        );
        updatedBroadcasts.push({
          ...broadcast,
          status: 'expired'
        });
      } else {
        updatedBroadcasts.push(broadcast);
      }
    });

    if (updatePromises.length > 0) {
      await Promise.all(updatePromises);
      console.log(`Updated ${updatePromises.length} user broadcasts to expired status`);
    }

    res.json({ broadcasts: updatedBroadcasts });
  } catch (error) {
    console.error('My broadcasts error:', error);
    res.status(500).json({ error: 'Failed to fetch your broadcasts' });
  }
});

// POST /broadcasts - Create broadcast 
router.post('/', authenticateUser, async (req, res) => {
  try {
    const {
      title,
      description,
      address,
      startDate,
      endDate
    } = req.body;

    if (!title || !description || !address || !startDate || !endDate) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const start = new Date(startDate);
    const end = new Date(endDate);
    const now = new Date();

    if (start >= end) {
      return res.status(400).json({ error: 'End date must be after start date' });
    }

    if (start < now) {
      return res.status(400).json({ error: 'Cannot set event in the past' });
    }

    const status = end < now ? 'expired' : 'active';

    const { data, error } = await supabase
      .from('broadcasts')
      .insert({
        title,
        description,
        address,
        startDate: startDate,
        endDate: endDate,
        ownerID: req.user.id,
        status: status
      })
      .select()
      .single();

    if (error) throw error;
    res.json({ broadcast: data });
  } catch (error) {
    console.error('Create broadcast error:', error);
    res.status(500).json({ error: 'Failed to create broadcast' });
  }
});

// PUT /broadcasts/:id - Update broadcast
router.put('/:id', authenticateUser, async (req, res) => {
  try {
    const broadcastID = req.params.id;

    const { data: existingBroadcast, error: getErr } = await supabase
      .from('broadcasts')
      .select('ownerID')
      .eq('broadcastID', broadcastID)
      .single();
      
    if (getErr || !existingBroadcast) return res.status(404).json({ error: 'Broadcast not found' });
    if (existingBroadcast.ownerID !== req.user.id) return res.status(403).json({ error: 'Forbidden' });

    const {
      title,
      description,
      address,
      startDate,
      endDate
    } = req.body;

    if (startDate && endDate) {
      const start = new Date(startDate);
      const end = new Date(endDate);
      const now = new Date();

      if (start >= end) {
        return res.status(400).json({ error: 'End date must be after start date' });
      }

      if (start < now) {
        return res.status(400).json({ error: 'Cannot set event in the past' });
      }
    }

    const status = endDate ? (new Date(endDate) < new Date() ? 'expired' : 'active') : existingBroadcast.status;

    const updateData = {
      ...(title && { title }),
      ...(description && { description }),
      ...(address && { address }),
      ...(startDate && { startDate }),
      ...(endDate && { endDate }),
      status: status,
      updated_at: new Date().toISOString()
    };

    const { data, error } = await supabase
      .from('broadcasts')
      .update(updateData)
      .eq('broadcastID', broadcastID)
      .select()
      .single();

    if (error) throw error;
    res.json({ broadcast: data });
  } catch (error) {
    console.error('Update broadcast error:', error);
    res.status(500).json({ error: 'Failed to update broadcast' });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const broadcastID = req.params.id;
    const { data, error } = await supabase
      .from('broadcasts')
      .select('*')
      .eq('broadcastID', broadcastID)
      .single();

    if (error) throw error;
    res.json({ broadcast: data });
  } catch (error) {
    console.error('Error getting broadcast:', error);
    res.status(500).json({ error: error.message });
  }
});

router.delete('/:id', authenticateUser, async (req, res) => {
  try {
    const broadcastID = req.params.id;
    
    const { data: broadcast, error: getErr } = await supabase
      .from('broadcasts')
      .select('ownerID')
      .eq('broadcastID', broadcastID)
      .single();
      
    if (getErr || !broadcast) return res.status(404).json({ error: 'Broadcast not found' });
    if (broadcast.ownerID !== req.user.id) return res.status(403).json({ error: 'Forbidden' });

    const { error } = await supabase
      .from('broadcasts')
      .delete()
      .eq('broadcastID', broadcastID);

    if (error) throw error;
    res.json({ success: true });
  } catch (error) {
    console.error('Delete broadcast error:', error);
    res.status(500).json({ error: 'Failed to delete broadcast' });
  }
});

module.exports = router;
