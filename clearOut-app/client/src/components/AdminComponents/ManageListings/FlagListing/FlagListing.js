import React, { useState } from 'react';
import Button from '../../../Button';
import NotifyUser from './NotifyUser/NotifyUser';
import { supabase } from '../../../../services/supabaseClient';
import '../../AdminComponents.css';

const FlagListing = ({ listing, onAction }) => {
  const [showModal, setShowModal] = useState(false);
  const [modalType, setModalType] = useState('');
  const [busy, setBusy] = useState(false);

  const handleConfirmFlag = async () => {
    try {
      setBusy(true);
      const now = new Date().toISOString();

      // Confirm all OPEN reports for this listing
      const { error } = await supabase
        .from('reports')
        .update({ status: 'confirmed', confirmed_at: now })
        .eq('listing_id', listing.listing_id)
        .eq('status', 'open');

      if (error) throw error;

      alert('Report(s) confirmed. Consider notifying the user below.');
      setShowModal(false);
      onAction();
    } catch (error) {
      console.error('Error confirming report(s):', error);
      alert('Error confirming report(s): ' + error.message);
    } finally {
      setBusy(false);
    }
  };

  const handleRemovePost = async () => {
    try {
      setBusy(true);

      // Remove the listing itself (consumer content)
      const { error } = await supabase
        .from('listings')
        .delete()
        .eq('"listingID"', listing.listing_id); // PK is "listingID"

      if (error) throw error;

      alert('Post removed successfully');
      setShowModal(false);
      onAction();
    } catch (error) {
      console.error('Error removing post:', error);
      alert('Error removing post: ' + error.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <div className="flag-actions">
        <Button
          variant="success"
          size="small"
          onClick={() => { setModalType('confirm'); setShowModal(true); }}
        >
          Confirm Flag
        </Button>
        <Button
          variant="danger"
          size="small"
          onClick={() => { setModalType('remove'); setShowModal(true); }}
        >
          Remove Post
        </Button>
      </div>

      {showModal && (
        <div className="modal-overlay">
          <div className="modal">
            <h3 className="modal-title">
              {modalType === 'confirm' ? 'Confirm Flag' : 'Remove Post'}
            </h3>

            {modalType === 'confirm' ? (
              <>
                <p className="modal-text">
                  This will mark the report(s) for this post as <b>confirmed</b>. You may notify the user below.
                </p>
                <NotifyUser
                  userId={listing.owner_id}
                  listingId={listing.listing_id}
                  defaultMessage={`Your post "${listing.title}" has been reported for: ${listing.latest_reason}`}
                />
              </>
            ) : (
              <p className="modal-text">
                This will permanently remove the post from the platform. This action cannot be undone.
              </p>
            )}

            <div className="modal-actions">
              <Button
                variant={modalType === 'confirm' ? 'success' : 'danger'}
                onClick={modalType === 'confirm' ? handleConfirmFlag : handleRemovePost}
                disabled={busy}
              >
                {busy ? 'Working…' : (modalType === 'confirm' ? 'Confirm Flag' : 'Remove Post')}
              </Button>
              <Button variant="cancel" onClick={() => setShowModal(false)}>
                Cancel
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default FlagListing;




/*
import React, { useState } from 'react';
import Button from '../../../Button';
import NotifyUser from './NotifyUser/NotifyUser';
import { supabase } from '../../../../services/supabaseClient';
import '../../AdminComponents.css';

const FlagListing = ({ listing, onAction }) => {
  const [showModal, setShowModal] = useState(false);
  const [modalType, setModalType] = useState('');

  const handleConfirmFlag = async () => {
    try {
      // Update listing to mark flag as confirmed
      const { error } = await supabase
        .from('listings')
        .update({ 
          flag_confirmed: true,
          flag_confirmed_at: new Date().toISOString()
        })
        .eq('id', listing.id);

      if (error) throw error;

      alert('Flag confirmed and user notified');
      setShowModal(false);
      onAction();
    } catch (error) {
      console.error('Error confirming flag:', error);
      alert('Error confirming flag: ' + error.message);
    }
  };

  const handleRemovePost = async () => {
    try {
      // Delete the listing directly
      const { error } = await supabase
        .from('listings')
        .delete()
        .eq('id', listing.id);

      if (error) throw error;

      alert('Post removed successfully');
      setShowModal(false);
      onAction();
    } catch (error) {
      console.error('Error removing post:', error);
      alert('Error removing post: ' + error.message);
    }
  };

  return (
    <>
      <div className="flag-actions">
        <Button 
          variant="success"
          size="small"
          onClick={() => {
            setModalType('confirm');
            setShowModal(true);
          }}
        >
          Confirm Flag
        </Button>
        <Button 
          variant="danger"
          size="small"
          onClick={() => {
            setModalType('remove');
            setShowModal(true);
          }}
        >
          Remove Post
        </Button>
      </div>

      {showModal && (
        <div className="modal-overlay">
          <div className="modal">
            <h3 className="modal-title">
              {modalType === 'confirm' ? 'Confirm Flag' : 'Remove Post'}
            </h3>
            
            {modalType === 'confirm' ? (
              <>
                <p className="modal-text">
                  This will confirm the flag and notify the user. The post will remain visible but marked as flagged.
                </p>
                <NotifyUser 
                  userId={listing.user_id}
                  listingId={listing.id}
                  defaultMessage={`Your post "${listing.title}" has been flagged for: ${listing.flag_reason}`}
                />
              </>
            ) : (
              <p className="modal-text">
                This will permanently remove the post from the platform. This action cannot be undone.
              </p>
            )}

            <div className="modal-actions">
              <Button 
                variant={modalType === 'confirm' ? 'success' : 'danger'}
                onClick={modalType === 'confirm' ? handleConfirmFlag : handleRemovePost}
              >
                {modalType === 'confirm' ? 'Confirm Flag' : 'Remove Post'}
              </Button>
              <Button 
                variant="cancel"
                onClick={() => setShowModal(false)}
              >
                Cancel
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default FlagListing;
*/