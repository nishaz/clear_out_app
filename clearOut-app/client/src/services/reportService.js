import { supabase } from './supabaseClient';
import { api } from '../utils/api';

// Safe stringify for unknown error shapes (no circulars)
const safeStringify = (obj) => {
  try {
    return JSON.stringify(obj);
  } catch {
    try {
      return JSON.stringify(obj, Object.getOwnPropertyNames(obj));
    } catch {
      return String(obj);
    }
  }
};

async function createNotification({ userID, listingID = null, title, message, type = 'info' }) {
  try {
    await api.post('/notifications/create', {
      userID,
      listingID,
      title,
      message,
      type
    });
  } catch (e) {
    console.error('createNotification failed:', safeStringify(e));

  }
}

export const reportService = {
  // Report a listing
  reportListing: async (listingId, reason, reporterId) => {
    try {
      // Get owner of listing
      const { data: listingRow, error: lErr } = await supabase
        .from('listings')
        .select('"ownerID", title')
        .eq('"listingID"', listingId)
        .single();
      if (lErr) throw lErr;

      const ownerID = listingRow?.ownerID ?? null;

      const { data, error } = await supabase
        .from('reports')
        .insert([{
          listing_id: listingId,
          listing_owner_id: ownerID,
          reason,
          reporter_id: reporterId,
          status: 'open',
          created_at: new Date().toISOString()
        }]);
      if (error) throw error;

      // Immediately notify owner that their listing was reported/flagged
      if (ownerID) {
        await createNotification({
          userID: ownerID,
          listingID: listingId,
          title: 'Listing Flagged',
          message: `Your listing "${listingRow?.title ?? ''}" has been reported. Reason: ${reason}`,
          type: 'warning'
        });
      }

      return data;
    } catch (error) {
      console.error('Error reporting listing:', safeStringify(error));
      throw error;
    }
  },

  // Report a broadcast
  reportBroadcast: async (broadcastId, reason, reporterId) => {
    try {
      const { data: inserted, error } = await supabase
        .from('broadcast_reports')
        .insert([{
          broadcast_id: broadcastId,
          reason,
          reporter_id: reporterId,
          status: 'open',
          created_at: new Date().toISOString()
        }]);
      if (error) throw error;

      // Also notify the broadcast owner that it was reported
      const { data: broadcastRow, error: bErr } = await supabase
        .from('broadcasts')
        .select('"ownerID", title')
        .eq('"broadcastID"', broadcastId)
        .single();
      if (!bErr && broadcastRow?.ownerID) {
        await createNotification({
          userID: broadcastRow.ownerID,
          // No listingID for broadcast notifications
          listingID: null,
          title: 'Broadcast Flagged',
          message: `Your broadcast "${broadcastRow?.title ?? ''}" has been reported. Reason: ${reason}`,
          type: 'warning'
        });
      }

      return inserted;
    } catch (error) {
      console.error('Error reporting broadcast:', safeStringify(error));
      throw error;
    }
  },

  // Already reported?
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
      console.error('Error checking report:', safeStringify(error));
      throw error;
    }
  },

  // Already reported?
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
      console.error('Error checking broadcast report:', safeStringify(error));
      throw error;
    }
  },


  notifyListingOwner: async (listingId, action, adminMessage = '') => {
    try {
      const { data: listing, error: listingError } = await supabase
        .from('listings')
        .select('"ownerID", title')
        .eq('"listingID"', listingId)
        .single();
      if (listingError) throw listingError;

      let title, message, type = 'warning';
      switch (action) {
        case 'flagged':
          title = 'Listing Flagged';
          message = `Your listing "${listing?.title ?? ''}" has been flagged by our moderation team.`; break;
        case 'removed':
          title = 'Listing Removed';
          type = 'removal';
          message = `Your listing "${listing?.title ?? ''}" has been removed for violating our policies.`; break;
        case 'confirmed':
          title = 'Report Confirmed';
          type = 'violation';
          message = `A report on your listing "${listing?.title ?? ''}" has been confirmed by our team.`; break;
        default:
          title = 'Listing Update';
          type = 'info';
          message = `There has been an update regarding your listing "${listing?.title ?? ''}".`;
      }

      if (adminMessage) message += ` ${adminMessage}`;

      await createNotification({
        userID: listing.ownerID,
        listingID: listingId,
        title,
        message,
        type
      });
    } catch (e) {
      console.error('notifyListingOwner error:', safeStringify(e));
      // swallow
    }
  },


  notifyBroadcastOwner: async (broadcastId, action, adminMessage = '') => {
    try {
      const { data: broadcast, error: broadcastError } = await supabase
        .from('broadcasts')
        .select('"ownerID", title')
        .eq('"broadcastID"', broadcastId)
        .single();
      if (broadcastError) throw broadcastError;

      let title, message, type = 'warning';
      switch (action) {
        case 'flagged':
          title = 'Broadcast Flagged';
          message = `Your broadcast "${broadcast?.title ?? ''}" has been flagged by our moderation team.`; break;
        case 'removed':
          title = 'Broadcast Removed';
          type = 'removal';
          message = `Your broadcast "${broadcast?.title ?? ''}" has been removed for violating our policies.`; break;
        case 'confirmed':
          title = 'Report Confirmed';
          type = 'violation';
          message = `A report on your broadcast "${broadcast?.title ?? ''}" has been confirmed by our team.`; break;
        default:
          title = 'Broadcast Update';
          type = 'info';
          message = `There has been an update regarding your broadcast "${broadcast?.title ?? ''}".`;
      }

      if (adminMessage) message += ` ${adminMessage}`;

      await createNotification({
        userID: broadcast.ownerID,
        listingID: null,
        title,
        message,
        type
      });
    } catch (e) {
      console.error('notifyBroadcastOwner error:', safeStringify(e));

    }
  }
};
