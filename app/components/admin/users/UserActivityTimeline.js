'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/badge';
import { 
  Activity, 
  User, 
  LogIn, 
  LogOut, 
  Plus, 
  Edit, 
  Trash2, 
  Eye,
  Calendar,
  Clock,
  UserPlus,
  UserMinus,
  Settings,
  FileText,
  Rss
} from 'lucide-react';

export default function UserActivityTimeline({ userId, organizationId }) {
  const [activities, setActivities] = useState([]);
  const [stats, setStats] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (userId) {
      fetchUserActivity();
    }
  }, [userId]);

  const fetchUserActivity = async () => {
    try {
      setIsLoading(true);
      const response = await fetch(`/api/admin/organization/users/${userId}/activity?limit=100`);
      
      if (response.ok) {
        const data = await response.json();
        setActivities(data.data.activities || []);
        setStats(data.data.stats || {});
      } else {
        const errorData = await response.json();
        setError(errorData.error || 'Failed to fetch user activity');
      }
    } catch (err) {
      console.error('Error fetching user activity:', err);
      setError('Error loading user activity');
    } finally {
      setIsLoading(false);
    }
  };

  const getActionIcon = (action) => {
    switch (action) {
      case 'login':
      case 'user_activated':
        return <LogIn className="h-4 w-4 text-green-600" />;
      case 'logout':
        return <LogOut className="h-4 w-4 text-gray-600" />;
      case 'create':
      case 'add_user':
        return <Plus className="h-4 w-4 text-blue-600" />;
      case 'update':
      case 'update_user_role':
        return <Edit className="h-4 w-4 text-yellow-600" />;
      case 'delete':
      case 'remove_user':
        return <Trash2 className="h-4 w-4 text-red-600" />;
      case 'view':
        return <Eye className="h-4 w-4 text-gray-600" />;
      case 'invite_user':
        return <UserPlus className="h-4 w-4 text-purple-600" />;
      case 'deactivate_user':
        return <UserMinus className="h-4 w-4 text-red-600" />;
      case 'update_organization':
        return <Settings className="h-4 w-4 text-blue-600" />;
      default:
        return <Activity className="h-4 w-4 text-gray-600" />;
    }
  };

  const getActionBadgeVariant = (action) => {
    switch (action) {
      case 'login':
      case 'user_activated':
        return 'default';
      case 'create':
      case 'add_user':
        return 'secondary';
      case 'update':
      case 'update_user_role':
        return 'outline';
      case 'delete':
      case 'remove_user':
        return 'destructive';
      case 'invite_user':
        return 'default';
      default:
        return 'outline';
    }
  };

  const getResourceIcon = (resourceType) => {
    switch (resourceType) {
      case 'user':
        return <User className="h-4 w-4" />;
      case 'collection':
        return <FileText className="h-4 w-4" />;
      case 'feed':
        return <Rss className="h-4 w-4" />;
      case 'organization':
        return <Settings className="h-4 w-4" />;
      default:
        return <Activity className="h-4 w-4" />;
    }
  };

  const formatTimestamp = (timestamp) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffInHours = (now - date) / (1000 * 60 * 60);
    
    if (diffInHours < 1) {
      return 'Just now';
    } else if (diffInHours < 24) {
      return `${Math.floor(diffInHours)} hours ago`;
    } else if (diffInHours < 48) {
      return 'Yesterday';
    } else {
      return date.toLocaleDateString('fr-FR', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    }
  };

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Activity className="h-5 w-5" />
            Activity History
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="animate-pulse">
                <div className="h-16 bg-gray-200 rounded"></div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Activity className="h-5 w-5" />
            Activity History
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-6">
            <Activity className="h-12 w-12 text-gray-300 mx-auto mb-3" />
            <p className="text-red-600">{error}</p>
            <button 
              onClick={fetchUserActivity}
              className="mt-2 text-sm text-blue-600 hover:text-blue-800"
            >
              Try again
            </button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* User Stats */}
      {stats && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <User className="h-5 w-5" />
              User Information
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <p className="text-sm font-medium text-gray-700">Account Created</p>
                <p className="text-sm text-gray-900">
                  {stats.accountCreated ? new Date(stats.accountCreated).toLocaleDateString('fr-FR') : 'N/A'}
                </p>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-700">Last Login</p>
                <p className="text-sm text-gray-900">
                  {stats.lastLogin ? formatTimestamp(stats.lastLogin) : 'Never'}
                </p>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-700">Activated</p>
                <p className="text-sm text-gray-900">
                  {stats.activatedAt ? new Date(stats.activatedAt).toLocaleDateString('fr-FR') : 'Pending'}
                </p>
              </div>
              {stats.invitedByUser && (
                <div>
                  <p className="text-sm font-medium text-gray-700">Invited By</p>
                  <p className="text-sm text-gray-900">
                    {stats.invitedByUser.name} ({stats.invitedByUser.email})
                  </p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Activity Timeline */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Activity className="h-5 w-5" />
            Activity History ({activities.length} events)
          </CardTitle>
        </CardHeader>
        <CardContent>
          {activities.length > 0 ? (
            <div className="space-y-4">
              {activities.map((activity, index) => (
                <div key={index} className="flex items-start gap-3 p-3 border rounded-lg hover:bg-gray-50">
                  <div className="flex items-center gap-2 mt-1">
                    {getActionIcon(activity.action)}
                    {getResourceIcon(activity.resourceType)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-medium text-gray-900">
                        {activity.action.replace(/_/g, ' ')} {activity.resourceType}
                      </span>
                      <Badge variant={getActionBadgeVariant(activity.action)}>
                        {activity.action}
                      </Badge>
                    </div>
                    {activity.metadata && (
                      <div className="text-sm text-gray-600 mb-1">
                        {Object.entries(activity.metadata).map(([key, value]) => (
                          <span key={key} className="mr-4">
                            <span className="font-medium">{key}:</span> {String(value)}
                          </span>
                        ))}
                      </div>
                    )}
                    <div className="flex items-center gap-2 text-xs text-gray-500">
                      <Clock className="h-3 w-3" />
                      {formatTimestamp(activity.timestamp)}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <Activity className="h-12 w-12 text-gray-300 mx-auto mb-3" />
              <p className="text-gray-500">No activity found</p>
              <p className="text-sm text-gray-400 mt-1">
                Activity will appear here as the user interacts with the platform
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
