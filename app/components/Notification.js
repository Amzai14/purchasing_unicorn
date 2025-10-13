'use client';

import { useState, useEffect, useCallback } from 'react';
import { CheckCircle, AlertCircle, X, Info } from 'lucide-react';

const Notification = ({ 
  type = 'info', 
  title, 
  message, 
  details = null,
  duration = 5000,
  onClose,
  show = true,
  onRetry = null,
  retryLabel = 'Réessayer'
}) => {
  const [isVisible, setIsVisible] = useState(show);

  useEffect(() => {
    setIsVisible(show);
  }, [show]);

  useEffect(() => {
    // If there is a retry action, give the user more time.
    const effectiveDuration = onRetry ? Math.max(duration, 10000) : duration;

    if (isVisible && effectiveDuration > 0) {
      const timer = setTimeout(() => {
        setIsVisible(false);
        if (onClose) onClose();
      }, effectiveDuration);

      return () => clearTimeout(timer);
    }
  }, [isVisible, duration, onClose, onRetry]);

  if (!isVisible) return null;

  const getIcon = () => {
    switch (type) {
      case 'success':
        return <CheckCircle className="h-5 w-5 text-green-600" />;
      case 'error':
        return <AlertCircle className="h-5 w-5 text-red-600" />;
      case 'warning':
        return <AlertCircle className="h-5 w-5 text-yellow-600" />;
      default:
        return <Info className="h-5 w-5 text-blue-600" />;
    }
  };

  const getBackgroundColor = () => {
    switch (type) {
      case 'success':
        return 'bg-green-50 border-green-200';
      case 'error':
        return 'bg-red-50 border-red-200';
      case 'warning':
        return 'bg-yellow-50 border-yellow-200';
      default:
        return 'bg-blue-50 border-blue-200';
    }
  };

  const getRetryButtonStyles = () => {
    switch (type) {
      case 'error':
        return 'border-red-300 text-red-700 hover:bg-red-100';
      case 'warning':
        return 'border-yellow-300 text-yellow-700 hover:bg-yellow-100';
      default:
        return 'border-blue-300 text-blue-700 hover:bg-blue-100';
    }
  }

  const getTextColor = () => {
    switch (type) {
      case 'success':
        return 'text-green-800';
      case 'error':
        return 'text-red-800';
      case 'warning':
        return 'text-yellow-800';
      default:
        return 'text-blue-800';
    }
  };

  const handleClose = () => {
    setIsVisible(false);
    if (onClose) onClose();
  };

  return (
    <div className={`fixed top-4 right-4 z-50 max-w-md w-full animate-in slide-in-from-right-2`}>
      <div className={`rounded-lg border p-4 shadow-lg ${getBackgroundColor()}`}>
        <div className="flex items-start space-x-3">
          <div className="flex-shrink-0">
            {getIcon()}
          </div>
          
          <div className="flex-1 min-w-0">
            {title && (
              <h4 className={`text-sm font-medium ${getTextColor()}`}>
                {title}
              </h4>
            )}
            
            <p className={`text-sm ${getTextColor()} mt-1`}>
              {message}
            </p>
            
            {details && (
              <details className="mt-2">
                <summary className={`text-xs cursor-pointer ${getTextColor()} opacity-75 hover:opacity-100`}>
                  Voir les détails
                </summary>
                <p className={`text-xs mt-1 ${getTextColor()} opacity-75`}>
                  {details}
                </p>
              </details>
            )}

            {onRetry && (
              <div className="mt-3">
                <button
                  onClick={(e) => { e.stopPropagation(); onRetry(); handleClose(); }}
                  className={`w-full px-3 py-2 text-sm font-medium rounded-md border transition-colors ${getRetryButtonStyles()}`}
                >
                  {retryLabel}
                </button>
              </div>
            )}
          </div>
          
          <div className="flex-shrink-0">
            <button
              onClick={handleClose}
              className={`p-1 rounded-md hover:bg-opacity-20 ${getBackgroundColor().replace('bg-', 'hover:bg-')}`}
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

// Hook pour gérer les notifications
export const useNotification = () => {
  const [notifications, setNotifications] = useState([]);

  const addNotification = (notification) => {
    const id = Date.now() + Math.random();
    const newNotification = { id, ...notification };
    setNotifications(prev => [...prev, newNotification]);
    
    // Auto-remove after duration
    const duration = notification.onRetry ? Math.max(notification.duration || 5000, 10000) : (notification.duration || 5000);
    if (duration !== 0) {
      setTimeout(() => {
        removeNotification(id);
      }, duration);
    }
    
    return id;
  };

  const removeNotification = (id) => {
    setNotifications(prev => prev.filter(n => n.id !== id));
  };

  const showSuccess = useCallback((message, title = 'Succès', details = null) => {
    return addNotification({ type: 'success', title, message, details });
  }, [addNotification]);

  const showError = useCallback((message, title = 'Erreur', details = null, onRetry = null) => {
    return addNotification({ type: 'error', title, message, details, onRetry });
  }, [addNotification]);

  const showWarning = useCallback((message, title = 'Attention', details = null, onRetry = null) => {
    return addNotification({ type: 'warning', title, message, details, onRetry });
  }, [addNotification]);

  const showInfo = useCallback((message, title = 'Information', details = null) => {
    return addNotification({ type: 'info', title, message, details });
  }, [addNotification]);

  return {
    notifications,
    addNotification,
    removeNotification,
    showSuccess,
    showError,
    showWarning,
    showInfo
  };
};

// Composant pour afficher toutes les notifications
export const NotificationContainer = ({ notifications, onRemove }) => {
  return (
    <div className="fixed top-4 right-4 z-50 space-y-2">
      {notifications.map((notification) => (
        <Notification
          key={notification.id}
          {...notification}
          onClose={() => onRemove(notification.id)}
        />
      ))}
    </div>
  );
};

export default Notification; 