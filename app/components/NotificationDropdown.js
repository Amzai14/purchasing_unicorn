'use client';

import { useState, useEffect, useRef } from 'react';
import { Bell, Check, X, ExternalLink } from 'lucide-react';
import { getNotifications, markNotificationsAsRead } from '../services/notificationService';

export default function NotificationDropdown() {
  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const dropdownRef = useRef(null);
  const isFetchingRef = useRef(false);
  const lastFetchedAtRef = useRef(0);
  const debounceTimeoutRef = useRef(null);

  // Helper function to get consistent notification ID
  const getNotificationId = (notif) => {
    const id = (notif._id || notif.id)?.toString();
    if (!id) {
      console.warn('[NotificationDropdown] No ID found for notification:', notif);
    }
    return id;
  };

  // Fetch notifications with debouncing
  const fetchNotifications = async () => {
    if (isFetchingRef.current) {
      console.log('[NotificationDropdown] Fetch already in progress, skipping');
      return;
    }

    isFetchingRef.current = true;
    setIsLoading(true);
    try {
      const data = await getNotifications();
      console.log('[NotificationDropdown] Fetched notifications:', data.notifications.map(n => ({
        id: getNotificationId(n),
        title: n.content?.title,
        read: n.read
      })));
      setNotifications(data.notifications);
      setUnreadCount(data.unreadCount);
      lastFetchedAtRef.current = Date.now();
    } catch (error) {
      console.error('[NotificationDropdown] Error fetching notifications:', error);
    } finally {
      setIsLoading(false);
      isFetchingRef.current = false;
    }
  };

  // Mark notification as read
  const markAsRead = async (notificationId) => {
    try {
      console.log('[NotificationDropdown] Marking notification as read:', notificationId);
      
      if (!notificationId) {
        console.error('[NotificationDropdown] No notification ID provided');
        return;
      }

      // Optimistic update
      setNotifications(prev => 
        prev.map(notif => 
          getNotificationId(notif) === notificationId.toString()
            ? { ...notif, read: true, readAt: new Date().toISOString() }
            : notif
        )
      );
      setUnreadCount(prev => Math.max(0, prev - 1));
      
      const response = await markNotificationsAsRead([notificationId]);
      
      // If response includes updated notifications, merge them into local state
      if (response && response.notifications) {
        setNotifications(response.notifications);
        setUnreadCount(response.notifications.reduce((acc, n) => acc + (n.read ? 0 : 1), 0));
        console.log('[NotificationDropdown] Updated local state with fresh notifications from server');
      }
      
      console.log('[NotificationDropdown] Notification marked as read successfully');
    } catch (error) {
      console.error('[NotificationDropdown] Error marking notification as read:', error);
      // Revert optimistic update on error
      fetchNotifications();
    }
  };

  // Mark all as read
  const markAllAsRead = async () => {
    try {
      // Optimistic update
      setNotifications(prev => 
        prev.map(notif => ({ ...notif, read: true, readAt: new Date().toISOString() }))
      );
      setUnreadCount(0);
      
      const response = await markNotificationsAsRead();
      
      // If response includes updated notifications, merge them into local state
      if (response && response.notifications) {
        setNotifications(response.notifications);
        setUnreadCount(response.notifications.reduce((acc, n) => acc + (n.read ? 0 : 1), 0));
        console.log('[NotificationDropdown] Updated local state with fresh notifications from server');
      }
      
      console.log('[NotificationDropdown] All notifications marked as read successfully');
    } catch (error) {
      console.error('[NotificationDropdown] Error marking all notifications as read:', error);
      // Revert optimistic update on error
      fetchNotifications();
    }
  };

  // Load notifications on mount
  useEffect(() => {
    fetchNotifications();
  }, []);

  // Listen for notification updates from other components with debouncing
  useEffect(() => {
    const handleNotificationUpdate = () => {
      console.log('[NotificationDropdown] Notification updated event received, scheduling refetch');
      
      // Clear existing timeout
      if (debounceTimeoutRef.current) {
        clearTimeout(debounceTimeoutRef.current);
      }
      
      // Schedule refetch after 200ms of no events
      debounceTimeoutRef.current = setTimeout(() => {
        fetchNotifications();
      }, 200);
    };

    window.addEventListener('notification-updated', handleNotificationUpdate);
    return () => {
      window.removeEventListener('notification-updated', handleNotificationUpdate);
      if (debounceTimeoutRef.current) {
        clearTimeout(debounceTimeoutRef.current);
      }
    };
  }, []);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Format date
  const formatDate = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInHours = (now - date) / (1000 * 60 * 60);
    
    if (diffInHours < 1) {
      return 'À l\'instant';
    } else if (diffInHours < 24) {
      return `Il y a ${Math.floor(diffInHours)}h`;
    } else if (diffInHours < 48) {
      return 'Hier';
    } else {
      return date.toLocaleDateString('fr-FR');
    }
  };

  // Get priority color
  const getPriorityColor = (priority) => {
    switch (priority) {
      case 'urgent':
        return 'text-red-600 bg-red-50 border-red-200';
      case 'high':
        return 'text-orange-600 bg-orange-50 border-orange-200';
      case 'normal':
        return 'text-blue-600 bg-blue-50 border-blue-200';
      case 'low':
        return 'text-gray-600 bg-gray-50 border-gray-200';
      default:
        return 'text-blue-600 bg-blue-50 border-blue-200';
    }
  };

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Notification Bell Button */}
      <button
        onClick={() => {
          setIsOpen(!isOpen);
          // Only fetch if opening dropdown AND notifications are empty or stale (older than 60 seconds)
          if (!isOpen && (notifications.length === 0 || Date.now() - lastFetchedAtRef.current > 60000)) {
            fetchNotifications();
          }
        }}
        className="relative p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"
      >
        <Bell className="h-5 w-5" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 h-4 w-4 bg-red-500 text-white text-xs rounded-full flex items-center justify-center">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {/* Dropdown */}
      {isOpen && (
        <div className="absolute right-0 mt-2 w-80 bg-white rounded-lg shadow-lg border border-gray-200 z-50">
          {/* Header */}
          <div className="p-4 border-b border-gray-200">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-gray-900">
                Notifications
                {unreadCount > 0 && (
                  <span className="ml-2 text-sm text-red-600">({unreadCount} non lues)</span>
                )}
              </h3>
              {unreadCount > 0 && (
                <button
                  onClick={markAllAsRead}
                  className="text-sm text-blue-600 hover:text-blue-800"
                >
                  Tout marquer comme lu
                </button>
              )}
            </div>
          </div>

          {/* Content */}
          <div className="max-h-96 overflow-y-auto">
            {isLoading ? (
              <div className="p-4 text-center text-gray-500">
                Chargement des notifications...
              </div>
            ) : notifications.length === 0 ? (
              <div className="p-4 text-center text-gray-500">
                Aucune notification
              </div>
            ) : (
              <div className="divide-y divide-gray-100">
                {notifications.map((notification) => (
                  <div
                    key={notification._id}
                    className={`p-4 hover:bg-gray-50 transition-colors ${
                      !notification.read ? 'bg-blue-50' : ''
                    }`}
                  >
                    <div className="flex items-start space-x-3">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <h4 className="text-sm font-medium text-gray-900 truncate">
                            {notification.content.title}
                          </h4>
                          <div className="flex items-center space-x-2">
                            <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium border ${getPriorityColor(notification.priority)}`}>
                              {notification.priority}
                            </span>
                          {!notification.read && (
                            <button
                              onClick={() => {
                                const notificationId = getNotificationId(notification);
                                console.log('[NotificationDropdown] Button clicked for notification:', {
                                  notificationId,
                                  notification: notification,
                                  hasId: !!(notification._id || notification.id)
                                });
                                markAsRead(notificationId);
                              }}
                              className="text-gray-400 hover:text-gray-600"
                              title="Marquer comme lu"
                            >
                              <Check className="h-4 w-4" />
                            </button>
                          )}
                          </div>
                        </div>
                        <p className="mt-1 text-sm text-gray-600 line-clamp-2">
                          {notification.content.message}
                        </p>
                        <div className="mt-2 flex items-center justify-between">
                          <span className="text-xs text-gray-400">
                            {formatDate(notification.createdAt)}
                          </span>
                          {notification.resource && notification.resource.url && (
                            <a
                              href={notification.resource.url}
                              className="text-xs text-blue-600 hover:text-blue-800 flex items-center"
                            >
                              Voir
                              <ExternalLink className="h-3 w-3 ml-1" />
                            </a>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Footer */}
          {notifications.length > 0 && (
            <div className="p-4 border-t border-gray-200">
              <button
                onClick={() => {
                  setIsOpen(false);
                  // Navigate to full notifications page if it exists
                  window.location.href = '/notifications';
                }}
                className="w-full text-sm text-blue-600 hover:text-blue-800"
              >
                Voir toutes les notifications
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
