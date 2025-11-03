const express = require('express');

// Export a function that takes the supabase client
module.exports = (supabase) => {
   const router = express.Router();

  // Helper function to check if user is admin
  async function checkAdmin(req) {
    try {
      const token = req.headers.authorization?.replace('Bearer ', '');
      if (!token) {
        return { error: 'No token provided', status: 401 };
      }

      const { data: { user }, error: authError } = await supabase.auth.getUser(token);
      if (authError || !user) {
        return { error: 'Invalid token', status: 401 };
      }

      const { data: userData, error: userError } = await supabase
        .from('users')
        .select('*')
        .eq('id', user.id)
        .single();

      if (userError || !userData) {
        return { error: 'User not found', status: 401 };
      }

      if (userData.role !== 'admin') {
        return { error: 'Admin access required', status: 403 };
      }

      return { user: userData };
    } catch (error) {
      return { error: 'Authentication failed', status: 500 };
    }
  }

  // Get flaggedlistings
  router.get('/flagged-listings', async (req, res) => {
    try {
      const adminCheck = await checkAdmin(req);
      if (adminCheck.error) {
        return res.status(adminCheck.status).json({ error: adminCheck.error });
      }

      const { data, error } = await supabase
        .from('listings')
        .select(`
          *,
          users:user_id (email, name)
        `)
        .eq('flagged', true)
        .order('flagged_at', { ascending: false });

      if (error) throw error;

      // Get flaggedcount user
      const listingsWithCount = await Promise.all(
        data.map(async (listing) => {
          const { count } = await supabase
            .from('listings')
            .select('*', { count: 'exact', head: true })
            .eq('user_id', listing.user_id)
            .eq('flagged', true);

          return {
            ...listing,
            user_email: listing.users?.email,
            user_flagged_count: count || 0
          };
        })
      );

      res.json(listingsWithCount);
    } catch (error) {
      console.error('Error fetching flagged listings:', error);
      res.status(500).json({ error: error.message });
    }
  });

  // Unflag listing
  router.post('/unflag-listing', async (req, res) => {
    try {
      const adminCheck = await checkAdmin(req);
      if (adminCheck.error) {
        return res.status(adminCheck.status).json({ error: adminCheck.error });
      }

      const { listingId } = req.body;

      const { error } = await supabase
        .from('listings')
        .update({ 
          flagged: false,
          flag_reason: null,
          flagged_at: null
        })
        .eq('id', listingId);

      if (error) throw error;

      res.json({ success: true, message: 'Listing unflagged successfully' });
    } catch (error) {
      console.error('Error unflagging listing:', error);
      res.status(500).json({ error: error.message });
    }
  });

  // Confirm flag notify 
  router.post('/confirm-flag', async (req, res) => {
    try {
      const adminCheck = await checkAdmin(req);
      if (adminCheck.error) {
        return res.status(adminCheck.status).json({ error: adminCheck.error });
      }

      const { listingId, userId } = req.body;

      // Mark listing as confirmed flagged
      const { error } = await supabase
        .from('listings')
        .update({ 
          flag_confirmed: true,
          flag_confirmed_at: new Date().toISOString()
        })
        .eq('id', listingId);

      if (error) throw error;

      // notify listing owner about flag confirmation
      try {
        const { data: listingData } = await supabase.from('listings').select('id, ownerID, title').eq('id', listingId).single();
        if (listingData && listingData.ownerID) {
          const notif = {
            userID: listingData.ownerID,
            listing_id: listingId,
            title: 'Listing flagged',
            message: `Your listing "${listingData.title || ''}" has been flagged by the community and confirmed by an admin.`,
            type: 'warning',
            read: false,
            created_at: new Date().toISOString()
          };
          await supabase.from('notifications').insert([notif]);
        }
      } catch (e) { console.warn('Could not create flag notification:', e); }

      res.json({ success: true, message: 'Flag confirmed successfully' });
    } catch (error) {
      console.error('Error confirming flag:', error);
      res.status(500).json({ error: error.message });
    }
  });

  // Remove listing
  router.post('/remove-listing', async (req, res) => {
    try {
      const adminCheck = await checkAdmin(req);
      if (adminCheck.error) {
        return res.status(adminCheck.status).json({ error: adminCheck.error });
      }

      const { listingId } = req.body;

      // fetch listing first to get owner
      const { data: listingData, error: listingFetchErr } = await supabase
        .from('listings')
        .select('id, ownerID, title')
        .eq('id', listingId)
        .single();
      if (listingFetchErr) console.warn('Could not fetch listing before delete:', listingFetchErr);

      const { error } = await supabase
        .from('listings')
        .delete()
        .eq('id', listingId);

      if (error) throw error;

      // notify owner about deletion
      try {
        if (listingData && listingData.ownerID) {
          const notif = {
            userID: listingData.ownerID,
            listing_id: listingId,
            title: 'Listing removed',
            message: `Your listing "${listingData.title || ''}" was removed by an admin.`,
            type: 'warning',
            read: false,
            created_at: new Date().toISOString()
          };
          await supabase.from('notifications').insert([notif]);
        }
      } catch (e) { console.warn('Could not create removal notification:', e); }

      res.json({ success: true, message: 'Listing removed successfully' });
    } catch (error) {
      console.error('Error removing listing:', error);
      res.status(500).json({ error: error.message });
    }
  });

  // Get users with flagged post count
  router.get('/users-flagged-count', async (req, res) => {
    try {
      const adminCheck = await checkAdmin(req);
      if (adminCheck.error) {
        return res.status(adminCheck.status).json({ error: adminCheck.error });
      }

      // Get all users with their flagged post count
      const { data: users, error: usersError } = await supabase
        .from('users')
        .select('*');

      if (usersError) throw usersError;

      const usersWithFlagCount = await Promise.all(
        users.map(async (user) => {
          const { count } = await supabase
            .from('listings')
            .select('*', { count: 'exact', head: true })
            .eq('user_id', user.id)
            .eq('flagged', true);

          // Check if user is currently suspended
          const { data: activeSuspension } = await supabase
            .from('suspensions')
            .select('*')
            .eq('user_id', user.id)
            .gt('ends_at', new Date().toISOString())
            .single();

          return {
            ...user,
            flagged_count: count || 0,
            status: activeSuspension ? 'suspended' : user.status,
            suspended_until: activeSuspension?.ends_at,
            suspension_reason: activeSuspension?.reason
          };
        })
      );

      res.json(usersWithFlagCount);
    } catch (error) {
      console.error('Error fetching users with flag count:', error);
      res.status(500).json({ error: error.message });
    }
  });

  // Suspend user
  router.post('/suspend-user', async (req, res) => {
    try {
      const adminCheck = await checkAdmin(req);
      if (adminCheck.error) {
        return res.status(adminCheck.status).json({ error: adminCheck.error });
      }

      const { userId, reason, days } = req.body;

      const endsAt = new Date();
      endsAt.setDate(endsAt.getDate() + days);

      const { error } = await supabase
        .from('suspensions')
        .insert({
          user_id: userId,
          reason: reason,
          ends_at: endsAt.toISOString(),
          suspended_by: adminCheck.user.id,
          created_at: new Date().toISOString()
        });

      if (error) throw error;

      // Update user status
      await supabase
        .from('users')
        .update({ status: 'suspended' })
        .eq('id', userId);

      // send notification to user
      try {
        const notif = {
          userID: userId,
          listing_id: null,
          title: 'Account suspended',
          message: `Your account has been suspended for ${days} days. Reason: ${reason || 'No reason provided'}`,
          type: 'warning',
          read: false,
          created_at: new Date().toISOString()
        };
        await supabase.from('notifications').insert([notif]);
      } catch (e) { console.warn('Could not create suspension notification:', e); }

      res.json({ success: true, message: `User suspended for ${days} days` });
    } catch (error) {
      console.error('Error suspending user:', error);
      res.status(500).json({ error: error.message });
    }
  });

  // Lift suspension
  router.post('/lift-suspension', async (req, res) => {
    try {
      const adminCheck = await checkAdmin(req);
      if (adminCheck.error) {
        return res.status(adminCheck.status).json({ error: adminCheck.error });
      }

      const { userId } = req.body;

      // End all active suspensions
      const { error } = await supabase
        .from('suspensions')
        .update({ ends_at: new Date().toISOString() })
        .eq('user_id', userId)
        .gt('ends_at', new Date().toISOString());

      if (error) throw error;

      // Update user status
      await supabase
        .from('users')
        .update({ status: 'active' })
        .eq('id', userId);

      res.json({ success: true, message: 'Suspension lifted successfully' });
    } catch (error) {
      console.error('Error lifting suspension:', error);
      res.status(500).json({ error: error.message });
    }
  });

  // Ban user (permanent)
  router.post('/ban-user', async (req, res) => {
    try {
      const adminCheck = await checkAdmin(req);
      if (adminCheck.error) {
        return res.status(adminCheck.status).json({ error: adminCheck.error });
      }

      const { userId, reason } = req.body;

      const { error } = await supabase
        .from('bans')
        .insert({
          user_id: userId,
          reason: reason,
          banned_by: adminCheck.user.id,
          created_at: new Date().toISOString()
        });

      if (error) throw error;

      // Update user status
      await supabase
        .from('users')
        .update({ status: 'banned' })
        .eq('id', userId);

      // notify user
      try {
        const notif = {
          userID: userId,
          listing_id: null,
          title: 'Account banned',
          message: `Your account has been permanently banned. Reason: ${reason || 'No reason provided'}`,
          type: 'warning',
          read: false,
          created_at: new Date().toISOString()
        };
        await supabase.from('notifications').insert([notif]);
      } catch (e) { console.warn('Could not create ban notification:', e); }

      res.json({ success: true, message: 'User banned permanently' });
    } catch (error) {
      console.error('Error banning user:', error);
      res.status(500).json({ error: error.message });
    }
  });

  // Notify user
  router.post('/notify-user', async (req, res) => {
    try {
      const adminCheck = await checkAdmin(req);
      if (adminCheck.error) {
        return res.status(adminCheck.status).json({ error: adminCheck.error });
      }

      const { userId, listingId, message, type } = req.body;

      const payload = {
        userID: userId,
        listing_id: listingId || null,
        title: (type === 'warning') ? 'Admin Notice' : 'Notice',
        message: message || '',
        type: type || 'info',
        read: false,
        created_at: new Date().toISOString()
      };

      const { data, error } = await supabase
        .from('notifications')
        .insert([payload]);

      if (error) throw error;

      res.json({ success: true, message: 'Notification sent successfully' });
    } catch (error) {
      console.error('Error sending notification:', error);
      res.status(500).json({ error: error.message });
    }
  });

  // Get all users
  router.get('/users', async (req, res) => {
    try {
      const adminCheck = await checkAdmin(req);
      if (adminCheck.error) {
        return res.status(adminCheck.status).json({ error: adminCheck.error });
      }

      const { data, error } = await supabase
        .from('users')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      res.json(data);
    } catch (error) {
      console.error('Error fetching users:', error);
      res.status(500).json({ error: error.message });
    }
  });

  return router;
};
