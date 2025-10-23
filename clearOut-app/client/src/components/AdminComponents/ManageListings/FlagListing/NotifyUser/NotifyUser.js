import React, { useState } from 'react';
import Dropdown from '../../../../Dropdown';
import Input from '../../../../Input';
import Button from '../../../../Button';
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
      const token = localStorage.getItem('token');
      const response = await fetch('/api/admin/notify-user', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          userId,
          listingId,
          message: notificationMessage,
          type: notificationType
        }),
      });

      if (response.ok) {
        alert('Notification sent successfully');
        setNotificationMessage('');
      } else {
        const error = await response.json();
        alert('Error: ' + error.error);
      }
    } catch (error) {
      console.error('Error sending notification:', error);
      alert('Error sending notification');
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