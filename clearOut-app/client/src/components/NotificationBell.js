import React, { useEffect, useState, useRef } from 'react';
import './NotificationBell.css';
import { api } from '../utils/api';

const NotificationBell = ({ user }) => {
  const [notifications, setNotifications] = useState([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const ref = useRef();

  const isAdmin = user?.role === 'admin';

  useEffect(() => {
    const handleOutside = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('click', handleOutside);
    return () => document.removeEventListener('click', handleOutside);
  }, []);

  useEffect(() => {
    if (!user) return;
    fetchNotifications();
  }, [user]);

  const fetchNotifications = async () => {
    try {
      setLoading(true);
      const data = await api.get('/notifications');
      
      // Filter notifications based on user role
      let filteredNotifications = data.notifications || [];
      
      if (isAdmin) {
        // Admins only see admin-specific notifications (new reports)
        filteredNotifications = filteredNotifications.filter(notification => 
          notification.is_admin_notification === true
        );
      } else {
        // Regular users only see their own user notifications
        filteredNotifications = filteredNotifications.filter(notification => 
          notification.is_admin_notification !== true
        );
      }
      
      setNotifications(filteredNotifications);
    } catch (e) {
      console.error('Failed to load notifications', e);
    } finally {
      setLoading(false);
    }
  };

  const unreadCount = notifications.filter((n) => !n.read).length;

  const toggleOpen = () => setOpen(!open);

  const markRead = async (id) => {
    try {
      await api.post('/notifications/mark-read', { id });
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
    } catch (e) {
      console.error('Failed to mark read', e);
    }
  };

  const markAllRead = async () => {
    try {
      await api.post('/notifications/mark-all-read', {});
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    } catch (e) {
      console.error('Failed to mark all read', e);
    }
  };

  return (
    <div className="notification-bell" ref={ref}>
      <button className="bell-button" onClick={toggleOpen} aria-label="Notifications">
        <img src="/notification-svgrepo-com.svg" alt="Notifications" className="bell-icon" />
        {unreadCount > 0 && <span className="bell-badge">{unreadCount}</span>}
      </button>

      {open && (
        <div className="notif-popover">
          <div className="notif-header">
            <strong>Notifications</strong>
            <button className="mark-all" onClick={markAllRead}>Mark all read</button>
          </div>

          <div className="notif-list">
            {loading ? (
              <div className="notif-empty">Loading...</div>
            ) : notifications.length === 0 ? (
              <div className="notif-empty">No notifications</div>
            ) : (
              notifications.map((n) => (
                <div
                  key={n.id}
                  className={`notif-item ${n.read ? 'read' : 'unread'}`}
                  onClick={() => markRead(n.id)}
                >
                  <div className={`notif-title ${n.type === 'warning' ? 'warning' : (n.type === 'info' ? 'info' : (n.type === 'violation' ? 'violation' : (n.type === 'removal' ? 'removal' : '')) )}`}>
                    {n.title}
                  </div>
                  <div className="notif-message">{n.message}</div>
                  <div className="notif-date">{new Date(n.created_at).toLocaleString()}</div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default NotificationBell;