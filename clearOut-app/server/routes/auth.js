const express = require('express');
const { createClient } = require('@supabase/supabase-js');
const router = express.Router();

// Initialize Supabase using environment variables
const supabase = createClient(
  process.env.supabaseUrl,
  process.env.supabaseKey
);

const notificationsRoute = require('./notifications');

// Login route with enhanced suspension check
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    console.log('Login attempt for:', email);

    // FIRST: Check suspension status in custom users table BEFORE authentication
    const { data: userCheck, error: userCheckError } = await supabase
      .from('users')
      .select('id, status, suspended_until, suspension_reason, email')
      .eq('email', email)
      .maybeSingle();

    if (userCheckError) {
      console.log('User check error:', userCheckError);
      return res.status(500).json({ error: 'Database error' });
    }

    // If user exists and is suspended, block login immediately
    if (userCheck && (userCheck.status === 'suspended' || userCheck.status === 'banned')) {
      const suspendedUntil = userCheck.suspended_until;
      let suspensionMessage = `Your account has been ${userCheck.status}.`;
      
      if (userCheck.status === 'suspended' && suspendedUntil) {
        const suspendedDate = new Date(suspendedUntil);
        const now = new Date();
        
        if (suspendedDate > now) {
          // Account is still suspended
          suspensionMessage += ` Suspension ends on ${suspendedDate.toLocaleDateString()}.`;
          if (userCheck.suspension_reason) {
            suspensionMessage += ` Reason: ${userCheck.suspension_reason}`;
          }
        } else {
          // Suspension period has ended, update status automatically
          suspensionMessage = 'Your suspension period has ended. Please try logging in again.';
          
          await supabase
            .from('users')
            .update({
              status: 'active',
              suspension_reason: null,
              suspended_until: null
            })
            .eq('id', userCheck.id);
          
          // After updating status, allow authentication to proceed
          console.log('Auto-lifted suspension for user:', email);
        }
      } else if (userCheck.status === 'banned') {
        suspensionMessage += ' Please contact support for more information.';
        if (userCheck.ban_reason) {
          suspensionMessage += ` Reason: ${userCheck.ban_reason}`;
        }
      } else {
        suspensionMessage += ' Please contact support for more information.';
      }
      
      // If still suspended or banned after checks, block login
      if (userCheck.status === 'suspended' || userCheck.status === 'banned') {
        console.log('Login blocked -', userCheck.status, 'user:', email);
        return res.status(403).json({ error: suspensionMessage });
      }
    }

    // Only proceed with Supabase authentication if user is not suspended/banned
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    console.log('Auth response:', { data, error });

    if (error) {
      console.log('Auth failed:', error.message);
      return res.status(400).json({ error: error.message });
    }

    console.log('Auth successful, user ID:', data.user.id);

    // SECOND: Double-check suspension status after authentication
    const { data: userData, error: userError } = await supabase
      .from('users')
      .select('id, email, name, role, address, created_at, points, status, suspended_until, suspension_reason, ban_reason, banned_at, flagged_count, profilePic, updated_at')
      .eq('id', data.user.id);

    if (userError) {
      console.log('Database error:', userError);
      throw userError;
    }

    if (!userData || userData.length === 0) {
      console.log('No user found in custom table');
      // Clean up auth session since user doesn't exist in custom table
      await supabase.auth.signOut();
      return res.status(400).json({ error: 'User account not found. Please register first.' });
    }

    const user = userData[0];
    
    // Final suspension/banned check
    if (user.status === 'suspended' || user.status === 'banned') {
      let blockMessage = `Your account has been ${user.status}.`;
      
      if (user.status === 'suspended') {
        if (user.suspended_until) {
          const suspendedDate = new Date(user.suspended_until);
          blockMessage += ` Suspension ends on ${suspendedDate.toLocaleDateString()}.`;
        }
        if (user.suspension_reason) {
          blockMessage += ` Reason: ${user.suspension_reason}`;
        }
      } else if (user.status === 'banned') {
        blockMessage += ' Please contact support for more information.';
        if (user.ban_reason) {
          blockMessage += ` Reason: ${user.ban_reason}`;
        }
      }
      
      // Sign out the user immediately
      await supabase.auth.signOut();
      console.log('Login revoked - user', user.status, 'after auth:', email);
      return res.status(403).json({ error: blockMessage });
    }

    console.log('Login successful! User:', user);
    
    // Trigger old-listings notification job on login (non-blocking)
    try {
      console.log('🔔 Triggering notifyOldListings (login)');

      if (notificationsRoute && typeof notificationsRoute.notifyOldListings === 'function') {
        notificationsRoute.notifyOldListings(supabase).then(result => {
          console.log('notifyOldListings (triggered on login) result:', result);
        }).catch(err => console.error('notifyOldListings error (login trigger):', err));
      } else {
        console.warn('notifyOldListings not available on notifications route');
      }
    } catch (e) {
      console.warn('Could not trigger notifyOldListings on login:', e);
    }

    res.json({ 
      user: user,
      session: data.session 
    });
  } catch (error) {
    console.log('Login error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Enhanced register route to ensure status field
router.post('/register', async (req, res) => {
  try {
    const { email, password, name, address } = req.body;
    console.log('Registration started for:', email);

    // Create auth user
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { name } }
    });

    console.log('Auth response:', { authData, authError });

    if (authError) {
      console.log('Auth error:', authError);
      return res.status(400).json({ error: authError.message });
    }

    console.log('Auth user created:', authData.user?.id);

    // Small delay to ensure auth user is created
    await new Promise(resolve => setTimeout(resolve, 1000));

    // Create user in custom table with explicit status and role
    const { data: userData, error: userError } = await supabase
      .from('users')
      .insert([{
        id: authData.user.id,
        email: authData.user.email,
        name: name,
        address: address,
        role: 'member', // Using 'member' as per schema
        status: 'active', // Explicitly set status
        created_at: new Date().toISOString(),
        points: 0,
        suspended_until: null,
        suspension_reason: null,
        ban_reason: null,
        banned_at: null,
        flagged_count: 0,
        profilePic: null,
        updated_at: new Date().toISOString()
      }])
      .select('id, email, name, address, role, created_at, points, status, suspended_until, suspension_reason, ban_reason, banned_at, flagged_count, profilePic, updated_at');

    console.log('Custom table result:', { userData, userError });

    if (userError) {
      console.log('Custom table error:', userError);
      
      // Clean up auth user if custom table insertion fails
      if (authData.user) {
        await supabase.auth.admin.deleteUser(authData.user.id);
      }
      
      throw userError;
    }

    console.log('Registration completed successfully');

    res.json({ 
      success: true,
      user: userData[0],
      message: 'Registration successful!'
    });

  } catch (error) {
    console.log('Registration catch error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Enhanced user endpoint with suspension check
router.get('/user', async (req, res) => {
  try {
    const token = req.headers.authorization?.replace('Bearer ', '');
    if (!token) return res.status(401).json({ error: 'No token' });

    // Verify the token and get user
    const { data: { user }, error } = await supabase.auth.getUser(token);
    if (error || !user) return res.status(401).json({ error: 'Invalid token' });

    // Get user data with suspension status
    const { data: userData, error: userError } = await supabase
      .from('users')
      .select('*')
      .eq('id', user.id)
      .single();

    console.log('Server userData:', userData);
    
    if (userError) throw userError;
    
    // Check if user is suspended or banned during session
    if (userData && (userData.status === 'suspended' || userData.status === 'banned')) {
      // Clear the session for suspended/banned users
      await supabase.auth.signOut();
      return res.status(403).json({ 
        error: `Your account has been ${userData.status}. Please contact support.` 
      });
    }
    
    res.json({ user: userData });
  } catch (error) {
    // If there's an error, sign out for safety
    await supabase.auth.signOut();
    res.status(500).json({ error: error.message });
  }
});

// Admin check with suspension validation
router.get('/check-admin', async (req, res) => {
  try {
    const token = req.headers.authorization?.replace('Bearer ', '');
    if (!token) return res.status(401).json({ error: 'No token' });

    const { data: { user }, error } = await supabase.auth.getUser(token);
    if (error || !user) return res.status(401).json({ error: 'Invalid token' });

    const { data: userData, error: userError } = await supabase
      .from('users')
      .select('role, status')
      .eq('id', user.id)
      .single();

    if (userError) throw userError;
    
    // Check if admin user is suspended or banned
    if (userData.status === 'suspended' || userData.status === 'banned') {
      return res.status(403).json({ 
        error: `Your account has been ${userData.status}.` 
      });
    }
    
    res.json({ 
      isAdmin: userData.role === 'admin',
      role: userData.role 
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update profile with suspension check
router.post('/update-profile', async (req, res) => {
  try {
    const token = req.headers.authorization?.replace('Bearer ', '');
    if (!token) return res.status(401).json({ error: 'No token' });

    const { data: { user }, error } = await supabase.auth.getUser(token);
    if (error || !user) return res.status(401).json({ error: 'Invalid token' });

    // Check if user is suspended or banned
    const { data: userStatus, error: statusError } = await supabase
      .from('users')
      .select('status')
      .eq('id', user.id)
      .single();

    if (statusError) throw statusError;
    
    if (userStatus.status === 'suspended' || userStatus.status === 'banned') {
      return res.status(403).json({ 
        error: `Your account has been ${userStatus.status}. Profile updates are not allowed.` 
      });
    }

    const { name, address, email, profilePic } = req.body;
    const updates = {};
    if (name !== undefined) updates.name = name;
    if (address !== undefined) updates.address = address;
    if (profilePic !== undefined) updates.profilePic = profilePic;
    updates.updated_at = new Date().toISOString();

    // Update custom users table
    if (Object.keys(updates).length) {
      const { data: updated, error: updateErr } = await supabase
        .from('users')
        .update(updates)
        .eq('id', user.id)
        .select()
        .single();
      if (updateErr) throw updateErr;
    }

    // If email provided, update auth user as well (requires admin privileges)
    if (email) {
      try {
        // Using admin API to update email
        const { data: authUpdate, error: authErr } = await supabase.auth.admin.updateUserById(user.id, { email });
        if (authErr) console.warn('Auth email update warning:', authErr);

        // Sync email in custom users table
        const { error: syncErr } = await supabase
          .from('users')
          .update({ email, updated_at: new Date().toISOString() })
          .eq('id', user.id);
        if (syncErr) console.warn('Could not sync email in users table:', syncErr);
      } catch (e) {
        console.warn('Email update error (ignored):', e);
      }
    }

    const { data: userData } = await supabase
      .from('users')
      .select('*')
      .eq('id', user.id)
      .single();

    res.json({ user: userData });
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Update password with suspension check
router.post('/update-password', async (req, res) => {
  try {
    const token = req.headers.authorization?.replace('Bearer ', '');
    if (!token) return res.status(401).json({ error: 'No token' });

    const { data: { user }, error } = await supabase.auth.getUser(token);
    if (error || !user) return res.status(401).json({ error: 'Invalid token' });

    // Check if user is suspended or banned
    const { data: userStatus, error: statusError } = await supabase
      .from('users')
      .select('status')
      .eq('id', user.id)
      .single();

    if (statusError) throw statusError;
    
    if (userStatus.status === 'suspended' || userStatus.status === 'banned') {
      return res.status(403).json({ 
        error: `Your account has been ${userStatus.status}. Password updates are not allowed.` 
      });
    }

    const { newPassword } = req.body;
    if (!newPassword) return res.status(400).json({ error: 'Missing newPassword' });

    // Use admin API to force-reset user's password
    const { data: authUpdate, error: authErr } = await supabase.auth.admin.updateUserById(user.id, { password: newPassword });
    if (authErr) {
      console.error('Password update error:', authErr);
      return res.status(500).json({ error: authErr.message || 'Failed to update password' });
    }

    res.json({ success: true, message: 'Password updated' });
  } catch (error) {
    console.error('Update password error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Get suspension status (for frontend checks)
router.get('/suspension-status', async (req, res) => {
  try {
    const token = req.headers.authorization?.replace('Bearer ', '');
    if (!token) return res.status(401).json({ error: 'No token' });

    const { data: { user }, error } = await supabase.auth.getUser(token);
    if (error || !user) return res.status(401).json({ error: 'Invalid token' });

    const { data: userData, error: userError } = await supabase
      .from('users')
      .select('status, suspended_until, suspension_reason, ban_reason, banned_at')
      .eq('id', user.id)
      .single();

    if (userError) throw userError;
    
    res.json({ 
      suspended: userData.status === 'suspended',
      banned: userData.status === 'banned',
      suspended_until: userData.suspended_until,
      suspension_reason: userData.suspension_reason,
      ban_reason: userData.ban_reason,
      banned_at: userData.banned_at
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Force check suspension endpoint
router.post('/force-check-suspension', async (req, res) => {
  try {
    const token = req.headers.authorization?.replace('Bearer ', '');
    if (!token) return res.status(401).json({ error: 'No token' });

    const { data: { user }, error } = await supabase.auth.getUser(token);
    if (error || !user) return res.status(401).json({ error: 'Invalid token' });

    const { data: userData, error: userError } = await supabase
      .from('users')
      .select('status, suspended_until, suspension_reason, ban_reason, banned_at')
      .eq('id', user.id)
      .single();

    if (userError) throw userError;
    
    if (userData.status === 'suspended' || userData.status === 'banned') {
      // Force sign out
      await supabase.auth.signOut();
      return res.json({ 
        suspended: userData.status === 'suspended',
        banned: userData.status === 'banned',
        suspended_until: userData.suspended_until,
        suspension_reason: userData.suspension_reason,
        ban_reason: userData.ban_reason,
        banned_at: userData.banned_at
      });
    }
    
    res.json({ suspended: false, banned: false });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Debug route
router.post('/debug-auth-users', async (req, res) => {
  try {
    const { email } = req.body;
    
    // Use admin API to list all auth users
    const { data, error } = await supabase.auth.admin.listUsers();
    
    const user = data.users.find(u => u.email === email);
    console.log('🔍 Auth user found:', {
      exists: !!user,
      email: user?.email,
      confirmed: user?.email_confirmed_at,
      created: user?.created_at
    });
    
    res.json({ user });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/debug-user-lookup', async (req, res) => {
  try {
    const { email } = req.body;
    console.log('Debug lookup for:', email);
    
    // Find user in auth table
    const { data: authUsers } = await supabase.auth.admin.listUsers();
    const authUser = authUsers.users.find(u => u.email === email);
    console.log('Auth user:', authUser ? authUser.id : 'Not found');
    
    const { data: userByEmail } = await supabase
      .from('users')
      .select('*')
      .eq('email', email);
    console.log('User by email:', userByEmail);
    
    if (authUser) {
      const { data: userById } = await supabase
        .from('users')
        .select('*')
        .eq('id', authUser.id);
      console.log('User by ID:', userById);
    }
    
    res.json({ authUser, userByEmail, userById });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;