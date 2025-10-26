require('dotenv').config();
const express = require('express');
const { createClient } = require('@supabase/supabase-js');

const router = express.Router();

// Initialize Supabase client for auth
const supabase = createClient(
  process.env.supabaseUrl,
  process.env.supabaseKey
);

// Storage client with service role key (bypasses RLS)
const supabaseStorage = createClient(
  process.env.supabaseUrl,
  process.env.supabaseServiceRoleKey,
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false
    }
  }
);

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

// GET /marketplace/listings - Get all available listings
router.get('/listings', async (req, res) => {
  try {
    console.log('🔄 Querying listings from database...');
    
    const { data, error } = await supabase
      .from('listings')
      .select('*')
      .gt('quantity', 0)
      .eq('status', 'active')
      .order('created_at', { ascending: false });

    if (error) {
      console.log('Database error:', error);
      throw error;
    }

    console.log('Sending response with', data.length, 'listings');
    res.json({ listings: data });
    
  } catch (error) {
    console.log('Route error:', error);
    res.status(500).json({ error: error.message });
  }
});

// GET /marketplace/listings/:id - Get single listing
router.get('/listings/:id', async (req, res) => {
  try {
    const listingID = req.params.id;
    const { data, error } = await supabase
      .from('listings')
      .select('*')
      .eq('listingID', listingID)
      .single();

    if (error) throw error;
    res.json({ listing: data });
  } catch (error) {
    console.error('Error getting listing:', error);
    res.status(500).json({ error: error.message });
  }
});

// Listings CRUD and My Listings
router.post('/listings', authenticateUser, async (req, res) => {
  try {
    // Since we're using FormData, the listing data is in req.body.listingData as a JSON string
    let listingData = {};
    if (req.body.listingData) {
      listingData = JSON.parse(req.body.listingData);
    }

    const {
      title,
      description,
      price,
      quantity,
      condition,
      category,
      paynow_qr_url,
      paynow_recipient
    } = Object.keys(listingData).length ? listingData : (req.body || {});
    if (!title || !description || (!price && price !== 0) || quantity == null || !condition || !category) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    let image_url = null;

     // Handle image upload if files are present
    if (req.files && req.files.image) {
      const file = req.files.image;
      
      // Check file size
      if (file.size > 50 * 1024 * 1024) {
        return res.status(413).json({ error: 'Image file too large. Maximum size is 50MB.' });
      }

      const fileName = `${Date.now()}-${file.name}`;
      
      const { data, error } = await supabaseStorage.storage
        .from('listing-images')
        .upload(fileName, file.data, {
          contentType: file.mimetype
        });

      if (error) {
        console.error('Supabase upload error:', error);
        throw error;
      }

      const { data: { publicUrl } } = supabaseStorage.storage
        .from('listing-images')
        .getPublicUrl(fileName);

      image_url = publicUrl;
      console.log('Image uploaded successfully:', image_url);
    }

    const { data, error } = await supabase
      .from('listings')
      .insert({
        title,
        description,
        price,
        quantity,
        condition,
        category,
        ownerID: req.user.id,
        status: 'active',
        paynow_qr_url: paynow_qr_url || null,
        paynow_recipient: paynow_recipient || null,
        image_url: image_url || null
      })
      .select()
      .single();
    if (error) throw error;
    res.json({ listing: data });
  } catch (error) {
    console.error('Create listing error:', error);
    res.status(500).json({ error: 'Failed to create listing' });
  }
});

router.put('/listings/:id', authenticateUser, async (req, res) => {
  try {
    const listingID = req.params.id;
    
    console.log('🔄 Updating listing:', listingID);
    console.log('Request body:', req.body);
    console.log('Request files:', req.files ? Object.keys(req.files) : 'No files');

    // Verify ownership and get current image
    const { data: existingListing, error: getErr } = await supabase
      .from('listings')
      .select('ownerID, image_url')
      .eq('listingID', listingID)
      .single();
      
    if (getErr || !existingListing) return res.status(404).json({ error: 'Listing not found' });
    if (existingListing.ownerID !== req.user.id) return res.status(403).json({ error: 'Forbidden' });

    // Parse FormData
    let listingData = {};
    if (req.body.listingData) {
      listingData = JSON.parse(req.body.listingData);
    }

    const {
      title,
      description,
      price,
      quantity,
      condition,
      category,
      paynow_qr_url,
      paynow_recipient
    } = listingData;

    let image_url = existingListing.image_url;

    // Handle image upload if new file is provided
    if (req.files && req.files.image) {
      const file = req.files.image;
      
      // Delete old image if exists
      if (existingListing.image_url) {
        const oldFileName = existingListing.image_url.split('/').pop();
        await supabaseStorage.storage
          .from('listing-images')
          .remove([oldFileName]);
      }

      // Upload new image
      const fileName = `${Date.now()}-${file.name}`;
      
      const { data, error } = await supabaseStorage.storage
        .from('listing-images')
        .upload(fileName, file.data, {
          contentType: file.mimetype
        });

      if (error) {
        console.error('Supabase upload error:', error);
        throw error;
      }

      const { data: { publicUrl } } = supabaseStorage.storage
        .from('listing-images')
        .getPublicUrl(fileName);

      image_url = publicUrl;
      console.log('Image updated successfully:', image_url);
    }

    const updateData = {
      title,
      description,
      price,
      quantity,
      condition,
      category,
      paynow_qr_url: paynow_qr_url || null,
      paynow_recipient: paynow_recipient || null,
      image_url,
      updated_at: new Date().toISOString()
    };

    console.log('💾 Updating with data:', updateData);

    const { data, error } = await supabase
      .from('listings')
      .update(updateData)
      .eq('listingID', listingID)

    if (error) throw error;
    
    if (!data) {
      return res.json({ message: 'Listing updated successfully' });
    }
    
    res.json({ listing: data });
  } catch (error) {
    console.error('Update listing error:', error);
    res.status(500).json({ error: 'Failed to update listing' });
  }
});

router.delete('/listings/:id', authenticateUser, async (req, res) => {
  try {
    const listingID = req.params.id;
    
    // Verify listing exists and get image URL
    const { data: listing, error: getErr } = await supabase
      .from('listings')
      .select('ownerID, image_url')
      .eq('listingID', listingID)
      .single();
      
    if (getErr || !listing) return res.status(404).json({ error: 'Listing not found' });
    if (listing.ownerID !== req.user.id) return res.status(403).json({ error: 'Forbidden' });

    // Delete image from storage if exists
    if (listing.image_url) {
      const fileName = listing.image_url.split('/').pop();
      await supabaseStorage.storage
        .from('listing-images')
        .remove([fileName]);
    }

    // Delete the listing
    const { error } = await supabase
      .from('listings')
      .delete()
      .eq('listingID', listingID);

    if (error) throw error;

    res.json({ success: true });
  } catch (error) {
    console.error('Delete listing error:', error);
    res.status(500).json({ error: 'Failed to delete listing' });
  }
});

router.get('/my-listings', authenticateUser, async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('listings')
      .select('*')
      .eq('ownerID', req.user.id)
      .order('created_at', { ascending: false });
    if (error) throw error;
    res.json({ listings: data || [] });
  } catch (error) {
    console.error('My listings error:', error);
    res.status(500).json({ error: 'Failed to fetch your listings' });
  }
});

// GET /marketplace/user/:id - Get public user info
router.get('/user/:id', async (req, res) => {
  try {
    const userId = req.params.id;
    const { data, error } = await supabase
      .from('users')
      .select('id, name')
      .eq('id', userId)
      .single();
    if (error) {
      console.error('Error fetching user:', error);
      return res.status(500).json({ error: error.message });
    }
    if (!data) {
      return res.status(404).json({ error: 'User not found' });
    }
    res.json({ user: data });
  } catch (error) {
    console.error('User endpoint error:', error);
    res.status(500).json({ error: 'Failed to fetch user' });
  }
});

module.exports = router;
