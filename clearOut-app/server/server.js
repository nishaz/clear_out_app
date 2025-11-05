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


// Body parsers and file upload must be configured before routes
app.use(express.json({ limit: '100mb' }));
app.use(express.urlencoded({ limit: '100mb', extended: true }));
const fileUpload = require('express-fileupload');
app.use(fileUpload({
  limits: { fileSize: 50 * 1024 * 1024 },
  abortOnLimit: true,
  createParentPath: true
}));

// Logging middleware (safe for large upload bodies)
app.use((req, res, next) => {
  const isUploadRoute = req.url && req.url.includes('/marketplace/upload');
  console.log('🌐 INCOMING REQUEST:', {
    method: req.method,
    url: req.url,
    body: isUploadRoute ? '[omitted large body]' : req.body,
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
const authRoutes = require('./routes/auth');
const marketplaceRoutes = require('./routes/marketplace');
const cartOrderRoutes = require('./routes/cartOrder');
const mapRoutes = require('./routes/mapRoutes');
const adminRoutes = require('./routes/admin');
const notificationsRoutes = require('./routes/notifications');
const broadcastRoutes = require('./routes/broadcasts');

app.use('/auth', authRoutes);
app.use('/marketplace', marketplaceRoutes);
app.use('/cartOrder', cartOrderRoutes);
app.use('/notifications', notificationsRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/map', mapRoutes);
app.use('/broadcasts', broadcastRoutes);

// Server listen
const port = process.env.PORT || 5000;
app.listen(port, () => console.log(`Server running on port ${port}`));
