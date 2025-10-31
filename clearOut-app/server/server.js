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

// Initialize Supabase client using environment variables
const supabase = createClient(
  process.env.supabaseUrl,
  process.env.supabaseKey
);

// Define routes for use
const { router: authRoutes, supabase: authSupabase } = require('./routes/auth');
app.use('/auth', authRoutes);

// Use the same supabase instance from auth.js for admin routes
const adminRoutes = require('./routes/admin');
app.use('/api/admin', adminRoutes(authSupabase || supabase)); // Use authSupabase if available, otherwise fallback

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