require('dotenv').config();
const express = require('express');
const { createClient } = require('@supabase/supabase-js');
const router = express.Router();

// Initialize Supabase using environment variables
const supabase = createClient(
  process.env.supabaseUrl,  // Use environment variable
  process.env.supabaseKey   // Use environment variable
);

// Export the supabase client so it can be used in other backend files
module.exports.supabase = supabase;
module.exports.router = router;

// Login route
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    console.log('Login attempt for:', email);

    // Supabase authentication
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

    // Get user from custom users table
    const { data: userData, error: userError } = await supabase
      .from('users')
      .select('id, email, name, role, address, created_at')
      .eq('id', data.user.id);

    if (userError) {
      console.log('Database error:', userError);
      throw userError;
    }

    if (!userData || userData.length === 0) {
      console.log('No user found in custom table');
      return res.status(400).json({ error: 'User account not found. Please register first.' });
    }

    console.log('Login successful! User:', userData[0]);
    
    res.json({ 
      user: userData[0],
      session: data.session 
    });
  } catch (error) {
    console.log('Login error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Register route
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

    // Small delay
    await new Promise(resolve => setTimeout(resolve, 500));

    // Create user in custom table 
    const { data: userData, error: userError } = await supabase
      .from('users')
      .insert([{
        id: authData.user.id,
        email: authData.user.email,
        name: name,
        address: address,
        role: 'user', // added - set default role
        created_at: new Date().toISOString()
      }])
      .select('id, email, name, address, role, created_at'); // added role

    console.log('Custom table result:', { userData, userError });

    if (userError) {
      console.log('Custom table error:', userError);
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

// Get current user
router.get('/user', async (req, res) => {
  try {
    const token = req.headers.authorization?.replace('Bearer ', '');
    if (!token) return res.status(401).json({ error: 'No token' });

    const { data: { user }, error } = await supabase.auth.getUser(token);
    if (error || !user) return res.status(401).json({ error: 'Invalid token' });

    const { data: userData, error: userError } = await supabase
      .from('users')
      .select('*')
      .eq('id', user.id)
      .single();

    console.log(' Server userData:', userData);
    if (userError) throw userError;
    res.json({ user: userData });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// added
router.get('/check-admin', async (req, res) => {
  try {
    const token = req.headers.authorization?.replace('Bearer ', '');
    if (!token) return res.status(401).json({ error: 'No token' });

    const { data: { user }, error } = await supabase.auth.getUser(token);
    if (error || !user) return res.status(401).json({ error: 'Invalid token' });

    const { data: userData, error: userError } = await supabase
      .from('users')
      .select('role')
      .eq('id', user.id)
      .single();

    if (userError) throw userError;
    
    res.json({ 
      isAdmin: userData.role === 'admin',
      role: userData.role 
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// debug route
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