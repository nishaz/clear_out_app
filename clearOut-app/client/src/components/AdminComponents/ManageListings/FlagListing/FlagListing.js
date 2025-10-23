import React, { useState } from 'react';
import Button from '../../../Button';
import NotifyUser from './NotifyUser/NotifyUser';
import '../../AdminComponents.css';

const FlagListing = ({ listing, onAction }) => {
  const [showModal, setShowModal] = useState(false);
  const [modalType, setModalType] = useState('');

  const handleConfirmFlag = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('/api/admin/confirm-flag', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          listingId: listing.id,
          userId: listing.user_id
        }),
      });

      if (response.ok) {
        alert('Flag confirmed and user notified');
        setShowModal(false);
        onAction();
      } else {
        const error = await response.json();
        alert('Error: ' + error.error);
      }
    } catch (error) {
      console.error('Error confirming flag:', error);
      alert('Error confirming flag');
    }
  };

  const handleRemovePost = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('/api/admin/remove-listing', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          listingId: listing.id,
          userId: listing.user_id
        }),
      });

      if (response.ok) {
        alert('Post removed successfully');
        setShowModal(false);
        onAction();
      } else {
        const error = await response.json();
        alert('Error: ' + error.error);
      }
    } catch (error) {
      console.error('Error removing post:', error);
      alert('Error removing post');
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