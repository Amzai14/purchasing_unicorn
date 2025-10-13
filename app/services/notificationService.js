/**
 * Service pour gérer les notifications
 */

const NOTIFICATIONS_STORAGE_KEY = 'achatnews_notifications';
const CACHE_VERSION = '1.0.0';

/**
 * Récupère les notifications de l'utilisateur
 */
export async function getNotifications() {
  try {
    console.log('[NotificationService] Fetching notifications...');
    
    const response = await fetch('/api/notifications', {
      method: 'GET',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-store'
      },
    });
    
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    
    const data = await response.json();
    
    if (!data.success) {
      throw new Error(data.error || 'Erreur lors de la récupération des notifications');
    }
    
    console.log('[NotificationService] Notifications fetched:', data.notifications.length);
    
    // Cache the notifications
    if (typeof window !== 'undefined') {
      localStorage.setItem(NOTIFICATIONS_STORAGE_KEY, JSON.stringify({
        notifications: data.notifications,
        unreadCount: data.unreadCount,
        timestamp: Date.now()
      }));
    }
    
    return {
      notifications: data.notifications || [],
      unreadCount: data.unreadCount || 0
    };
    
  } catch (error) {
    console.error('[NotificationService] Error fetching notifications:', error);
    
    // Fallback to cached data
    if (typeof window !== 'undefined') {
      try {
        const cached = localStorage.getItem(NOTIFICATIONS_STORAGE_KEY);
        if (cached) {
          const parsed = JSON.parse(cached);
          console.log('[NotificationService] Using cached notifications');
          return {
            notifications: parsed.notifications || [],
            unreadCount: parsed.unreadCount || 0
          };
        }
      } catch (cacheError) {
        console.error('[NotificationService] Error reading cache:', cacheError);
      }
    }
    
    return {
      notifications: [],
      unreadCount: 0
    };
  }
}

/**
 * Marque les notifications comme lues
 */
export async function markNotificationsAsRead(notificationIds = null) {
  try {
    console.log('[NotificationService] Marking notifications as read:', notificationIds);
    
    const body = notificationIds 
      ? { notificationIds }
      : { markAllAsRead: true };
    
    const response = await fetch('/api/notifications', {
      method: 'PUT',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-store'
      },
      body: JSON.stringify(body),
    });
    
    console.log('[NotificationService] Response status:', response.status);
    
    if (!response.ok) {
      const errorText = await response.text();
      console.error('[NotificationService] Error response:', errorText);
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    
    const data = await response.json();
    console.log('[NotificationService] Response data:', data);
    
    if (!data.success) {
      throw new Error(data.error || 'Erreur lors de la mise à jour des notifications');
    }
    
    console.log('[NotificationService] Notifications marked as read:', data.modifiedCount);
    
    // Helper function to extract consistent ID
    const getId = (notif) => (notif._id || notif.id)?.toString();
    
    // Update cache synchronously to prevent race conditions
    if (typeof window !== 'undefined') {
      try {
        const cached = localStorage.getItem(NOTIFICATIONS_STORAGE_KEY);
        if (cached) {
          const parsed = JSON.parse(cached);
          if (notificationIds && Array.isArray(notificationIds)) {
            // Mark specific notifications as read
            const normalizedIds = notificationIds.map(id => id.toString());
            parsed.notifications = parsed.notifications.map(notif => {
              const notifId = getId(notif);
              return normalizedIds.includes(notifId) 
                ? { ...notif, read: true, readAt: new Date().toISOString() }
                : notif;
            });
            parsed.unreadCount = parsed.notifications.reduce((acc, n) => acc + (n.read ? 0 : 1), 0);
          } else {
            // Mark all as read
            parsed.notifications = parsed.notifications.map(notif => ({
              ...notif,
              read: true,
              readAt: new Date().toISOString()
            }));
            parsed.unreadCount = 0;
          }
          localStorage.setItem(NOTIFICATIONS_STORAGE_KEY, JSON.stringify(parsed));
          console.log('[NotificationService] Cache updated, unread count:', parsed.unreadCount);
        }
      } catch (cacheError) {
        console.error('[NotificationService] Error updating cache:', cacheError);
        // If cache update fails, revert the optimistic update by throwing error
        throw new Error('Failed to update local cache');
      }
    }

    return data;
    
  } catch (error) {
    console.error('[NotificationService] Error marking notifications as read:', error);
    throw error;
  }
}

/**
 * Récupère le nombre de notifications non lues depuis le cache
 */
export function getUnreadCount() {
  if (typeof window === 'undefined') return 0;
  
  try {
    const cached = localStorage.getItem(NOTIFICATIONS_STORAGE_KEY);
    if (cached) {
      const parsed = JSON.parse(cached);
      return parsed.unreadCount || 0;
    }
  } catch (error) {
    console.error('[NotificationService] Error reading unread count from cache:', error);
  }
  
  return 0;
}

/**
 * Efface le cache des notifications
 */
export function clearNotificationCache() {
  if (typeof window !== 'undefined') {
    localStorage.removeItem(NOTIFICATIONS_STORAGE_KEY);
  }
}
