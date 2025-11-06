
import { supabase } from './supabaseClient';
import { api } from '../utils/api';

export const reportService = {
  // Report a listing (your existing function)
  reportListing: async (listingId, reason, reporterId) => {
    try {
      const { data, error } = await supabase
        .from('reports')
        .insert([
          {
            listing_id: listingId,
            reason: reason,
            reporter_id: reporterId,
            status: 'open',
            created_at: new Date().toISOString()
          }
        ]);

      if (error) throw error;

      // Send notification to admin about the new report
      await reportService.notifyAdminsAboutReport(listingId, reason);
      
      return data;
    } catch (error) {
      console.error('Error reporting listing:', error);
      throw error;
    }
  },

  // Report a broadcast (NEW FUNCTION)
  reportBroadcast: async (broadcastId, reason, reporterId) => {
    try {
      const { data, error } = await supabase
        .from('broadcast_reports') // New table for broadcast reports
        .insert([
          {
            broadcast_id: broadcastId,
            reason: reason,
            reporter_id: reporterId,
            status: 'open',
            created_at: new Date().toISOString()
          }
        ]);

      if (error) throw error;

      // Send notification to admin about the new broadcast report
      await reportService.notifyAdminsAboutBroadcastReport(broadcastId, reason);
      
      return data;
    } catch (error) {
      console.error('Error reporting broadcast:', error);
      throw error;
    }
  },

  // Check if user has already reported this listing (your existing function)
  checkIfReported: async (listingId, userId) => {
    try {
      const { data, error } = await supabase
        .from('reports')
        .select('*')
        .eq('listing_id', listingId)
        .eq('reporter_id', userId)
        .eq('status', 'open')
        .single();

      if (error && error.code !== 'PGRST116') throw error;
      return !!data;
    } catch (error) {
      console.error('Error checking report:', error);
      throw error;
    }
  },

  // Check if user has already reported this broadcast (NEW FUNCTION)
  checkIfReportedBroadcast: async (broadcastId, userId) => {
    try {
      const { data, error } = await supabase
        .from('broadcast_reports')
        .select('*')
        .eq('broadcast_id', broadcastId)
        .eq('reporter_id', userId)
        .eq('status', 'open')
        .single();

      if (error && error.code !== 'PGRST116') throw error;
      return !!data;
    } catch (error) {
      console.error('Error checking broadcast report:', error);
      throw error;
    }
  },

  // Notify admins about new report (your existing function)
  notifyAdminsAboutReport: async (listingId, reason) => {
    try {
      // Get listing details to include in notification
      const { data: listing, error: listingError } = await supabase
        .from('listings')
        .select('title, owner_id')
        .eq('listingID', listingId)
        .single();

      if (listingError) throw listingError;

      // Get all admin users
      const { data: admins, error: adminError } = await supabase
        .from('users')
        .select('id')
        .eq('role', 'admin');

      if (adminError) throw adminError;

      // Send notification to each admin
      const notificationPromises = admins.map(admin => 
        api.post('/notifications', {
          user_id: admin.id,
          title: 'New Listing Report',
          message: `Listing "${listing.title}" has been reported. Reason: ${reason}`,
          type: 'warning',
          listing_id: listingId,
          created_at: new Date().toISOString()
        })
      );

      await Promise.all(notificationPromises);
    } catch (error) {
      console.error('Error notifying admins:', error);
      // Don't throw error here - we don't want report submission to fail because of notification
    }
  },

  // Notify admins about new broadcast report (NEW FUNCTION)
  notifyAdminsAboutBroadcastReport: async (broadcastId, reason) => {
    try {
      // Get broadcast details to include in notification
      const { data: broadcast, error: broadcastError } = await supabase
        .from('broadcasts')
        .select('title, owner_id')
        .eq('broadcastID', broadcastId)
        .single();

      if (broadcastError) throw broadcastError;

      // Get all admin users
      const { data: admins, error: adminError } = await supabase
        .from('users')
        .select('id')
        .eq('role', 'admin');

      if (adminError) throw adminError;

      // Send notification to each admin
      const notificationPromises = admins.map(admin => 
        api.post('/notifications', {
          user_id: admin.id,
          title: 'New Broadcast Report',
          message: `Broadcast "${broadcast.title}" has been reported. Reason: ${reason}`,
          type: 'warning',
          broadcast_id: broadcastId,
          created_at: new Date().toISOString()
        })
      );

      await Promise.all(notificationPromises);
    } catch (error) {
      console.error('Error notifying admins about broadcast report:', error);
      // Don't throw error here - we don't want report submission to fail because of notification
    }
  },

  // Notify listing owner when their listing is flagged/removed (your existing function)
  notifyListingOwner: async (listingId, action, adminMessage = '') => {
    try {
      // Get listing and owner details
      const { data: listing, error: listingError } = await supabase
        .from('listings')
        .select('title, owner_id')
        .eq('listingID', listingId)
        .single();

      if (listingError) throw listingError;

      let title, message;
      
      switch (action) {
        case 'flagged':
          title = 'Listing Flagged';
          message = `Your listing "${listing.title}" has been flagged by our moderation team.`;
          break;
        case 'removed':
          title = 'Listing Removed';
          message = `Your listing "${listing.title}" has been removed for violating our policies.`;
          break;
        case 'confirmed':
          title = 'Report Confirmed';
          message = `A report on your listing "${listing.title}" has been confirmed by our team.`;
          break;
        default:
          title = 'Listing Update';
          message = `There has been an update regarding your listing "${listing.title}".`;
      }

      if (adminMessage) {
        message += ` Additional details: ${adminMessage}`;
      }

      // Send notification to listing owner
      await api.post('/notifications', {
        user_id: listing.owner_id,
        title: title,
        message: message,
        type: 'warning',
        listing_id: listingId,
        created_at: new Date().toISOString()
      });

    } catch (error) {
      console.error('Error notifying listing owner:', error);
      throw error;
    }
  },

  // Notify broadcast owner when their broadcast is flagged/removed (NEW FUNCTION)
  notifyBroadcastOwner: async (broadcastId, action, adminMessage = '') => {
    try {
      // Get broadcast and owner details
      const { data: broadcast, error: broadcastError } = await supabase
        .from('broadcasts')
        .select('title, owner_id')
        .eq('broadcastID', broadcastId)
        .single();

      if (broadcastError) throw broadcastError;

      let title, message;
      
      switch (action) {
        case 'flagged':
          title = 'Broadcast Flagged';
          message = `Your broadcast "${broadcast.title}" has been flagged by our moderation team.`;
          break;
        case 'removed':
          title = 'Broadcast Removed';
          message = `Your broadcast "${broadcast.title}" has been removed for violating our policies.`;
          break;
        case 'confirmed':
          title = 'Report Confirmed';
          message = `A report on your broadcast "${broadcast.title}" has been confirmed by our team.`;
          break;
        default:
          title = 'Broadcast Update';
          message = `There has been an update regarding your broadcast "${broadcast.title}".`;
      }

      if (adminMessage) {
        message += ` Additional details: ${adminMessage}`;
      }

      // Send notification to broadcast owner
      await api.post('/notifications', {
        user_id: broadcast.owner_id,
        title: title,
        message: message,
        type: 'warning',
        broadcast_id: broadcastId,
        created_at: new Date().toISOString()
      });

    } catch (error) {
      console.error('Error notifying broadcast owner:', error);
      throw error;
    }
  }
};

