// Load environment variables
require('dotenv').config(); // must be first

// Import modules
const express = require('express');
const cors = require('cors');
const { createClient } = require('@supabase/supabase-js');

// Initialize Express
const app = express();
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
const marketplaceRoutes = require('./routes/marketplace');

app.use('/auth', authRoutes);
app.use('/marketplace', marketplaceRoutes);

// Get all users
app.get('/users', async (req, res) => {
  const { data, error } = await supabase.from('users').select('*');
  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
});

// Server listen
const port = process.env.PORT || 5000;
app.listen(port, () => console.log(`Server running on port ${port}`));