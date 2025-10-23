// Load environment variables
require('dotenv').config();

// Import modules
const express = require('express');
const cors = require('cors');
const { createClient } = require('@supabase/supabase-js');

// Initialize Express
const app = express();

// CORS
app.use(cors({
  origin: 'http://localhost:3000',
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS']
}));

app.use(express.json());

// Middleware
app.use((req, res, next) => {
  console.log('🌐 INCOMING REQUEST:', {
    method: req.method,
    url: req.url,
    time: new Date().toISOString()
  });
  next();
});

// Initialize Supabase client
const supabase = createClient(
  process.env.supabaseUrl,
  process.env.supabaseKey
);

// Define routes for use
const authRoutes = require('./routes/auth');
app.use('/auth', authRoutes);

// ADDED admin routes - CORRECTEDD
const adminRoutes = require('./routes/admin');
app.use('/api/admin', adminRoutes(supabase)); // Call the function with supabase

// verify admin routes are working
app.get('/api/admin/test', (req, res) => {
  res.json({ message: 'Admin routes are working!' });
});

// check
app.get('/health', (req, res) => {
  res.json({ status: 'Server is running', timestamp: new Date().toISOString() });
});

// Server listen
const port = process.env.PORT || 5000;
app.listen(port, () => {
  console.log(`Server running on port ${port}`);
});











/*
// Load environment variables
require('dotenv').config();

// Import modules
const express = require('express');
const cors = require('cors');
const { createClient } = require('@supabase/supabase-js');
const path = require('path');

// Initialize Express
const app = express();

// CORS configuration
app.use(cors({
  origin: 'http://localhost:3000',
  credentials: true
}));

app.use(express.json());

// Middleware
app.use((req, res, next) => {
  console.log('🌐 INCOMING REQUEST:', {
    method: req.method,
    url: req.url,
    time: new Date().toISOString()
  });
  next();
});

// Initialize Supabase client
const supabase = createClient(
  process.env.supabaseUrl,
  process.env.supabaseKey
);

// Define routes for use
const authRoutes = require('./routes/auth');
app.use('/auth', authRoutes);

// ADDED admin routes - FIXED
const adminRoutes = require('./routes/admin');
app.use('/api/admin', adminRoutes(supabase));

// Test route to verify admin routes are working
app.get('/api/admin/test', (req, res) => {
  res.json({ message: 'Admin routes are working!' });
});

// Server listen
const port = process.env.PORT || 5000;
app.listen(port, () => {
  console.log(`Server running on port ${port}`);
  console.log('Available routes:');
  console.log('  GET  /api/admin/test');
  console.log('  GET  /api/admin/users');
  console.log('  POST /api/admin/ban-user');
  
}); */





/*
// Load environment variables
require('dotenv').config(); // must be first

// Import modules
const express = require('express');
const cors = require('cors');
const { createClient } = require('@supabase/supabase-js');

// Initialize Express
const app = express();
app.use(cors({
  origin: 'http://localhost:3000',
  credentials: true
}));
app.use(cors());
app.use(express.json());

// Middleware
app.use((req, res, next) => {
  console.log('🌐 INCOMING REQUEST:', {
    method: req.method,
    url: req.url,
    body: req.body,
    time: new Date().toISOString()
  });
  next();
});

// Initialize Supabase client
const supabase = createClient(
  process.env.supabaseUrl, // from .env
  process.env.supabaseKey
);

// Define routes for use
const authRoutes = require('./routes/auth');
app.use('/auth', authRoutes);

// Get all users
app.get('/users', async (req, res) => {
  const { data, error } = await supabase.from('users').select('*');
  if (error) return res.status(500).json({ error: error .message });
  res.json(data);
});

//ADDED admin routes
const adminRoutes = require('./routes/admin');
app.use('/api/admin', adminRoutes(supabase));


// Server listen
const port = process.env.PORT || 5000;
app.listen(port, () => console.log(`Server running on port ${port}`)); */