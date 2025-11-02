import React, { useState } from 'react';
import Dropdown from '../../../../Dropdown';
import Input from '../../../../Input';
import Button from '../../../../Button';
import { supabase } from '../../../../../services/supabaseClient';
import '../../../AdminComponents.css';

const NotifyUser = ({ userId, listingId, defaultMessage = '' }) => {
  const [notificationMessage, setNotificationMessage] = useState(defaultMessage);
  const [notificationType, setNotificationType] = useState('warning');

  const notificationTypes = [
    { value: 'warning', label: 'Warning' },
    { value: 'violation', label: 'Policy Violation' },
    { value: 'removal', label: 'Content Removal' }
  ];

  const sendNotification = async () => {
    try {
      const { error } = await supabase
        .from('notifications')
        .insert({
          user_id: userId,
          listing_id: listingId, 
          message: notificationMessage,
          type: notificationType,
          created_at: new Date().toISOString()
        });

      if (error) throw error;

      alert('Notification sent successfully');
      setNotificationMessage('');
    } catch (error) {
      console.error('Error sending notification:', error);
      alert('Error sending notification: ' + error.message);
    }
  };

  return (
    <div className="notify-user-section">
      <h4>Notify User</h4>
      
      <Dropdown
        label="Notification Type"
        value={notificationType}
        onChange={(e) => setNotificationType(e.target.value)}
        options={notificationTypes}
      />
      
      <Input
        label="Message"
        type="textarea"
        value={notificationMessage}
        onChange={(e) => setNotificationMessage(e.target.value)}
        placeholder="Enter notification message..."
        rows={3}
      />
      
      <Button 
        variant="primary"
        onClick={sendNotification}
        width="fit"
      >
        Send Notification
      </Button>
    </div>
  );
};

export default NotifyUser;


/*

import React, { useState } from 'react';
import Dropdown from '../../../../Dropdown';
import Input from '../../../../Input';
import Button from '../../../../Button';
import { supabase } from '../../../../../services/supabaseClient';
import '../../../AdminComponents.css';

const NotifyUser = ({ userId, listingId, defaultMessage = '' }) => {
  const [notificationMessage, setNotificationMessage] = useState(defaultMessage);
  const [notificationType, setNotificationType] = useState('warning');

  const notificationTypes = [
    { value: 'warning', label: 'Warning' },
    { value: 'violation', label: 'Policy Violation' },
    { value: 'removal', label: 'Content Removal' }
  ];

  const sendNotification = async () => {
    try {
      // Create notification in database
      const { data, error } = await supabase
        .from('notifications')
        .insert({
          user_id: userId,
          listing_id: listingId,
          message: notificationMessage,
          type: notificationType,
          created_at: new Date().toISOString()
        });

      if (error) throw error;

      alert('Notification sent successfully');
      setNotificationMessage('');
    } catch (error) {
      console.error('Error sending notification:', error);
      alert('Error sending notification: ' + error.message);
    }
  };

  return (
    <div className="notify-user-section">
      <h4>Notify User</h4>
      
      <Dropdown
        label="Notification Type"
        value={notificationType}
        onChange={(e) => setNotificationType(e.target.value)}
        options={notificationTypes}
      />
      
      <Input
        label="Message"
        type="textarea"
        value={notificationMessage}
        onChange={(e) => setNotificationMessage(e.target.value)}
        placeholder="Enter notification message..."
        rows={3}
      />
      
      <Button 
        variant="primary"
        onClick={sendNotification}
        width="fit"
      >
        Send Notification
      </Button>
    </div>
  );
};

export default NotifyUser;

*/