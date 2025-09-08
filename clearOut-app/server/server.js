// Load environment variables
require('dotenv').config(); // must be first

// Import modules
const express = require('express');
const cors = require('cors');
const { createClient } = require('@supabase/supabase-js');

// Initialize Supabase client
const supabase = createClient(
  process.env.supabaseUrl, // from .env
  process.env.supabaseKey
);

// Initialize Express
const app = express();
app.use(cors());
app.use(express.json());

// Example route to get all users
app.get('/users', async (req, res) => {
  const { data, error } = await supabase.from('users').select('*');
  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
});

// Start server
const port = process.env.PORT || 5000;
app.listen(port, () => console.log(`Server running on port ${port}`));
