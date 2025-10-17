'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useTenant } from '@/contexts/TenantContext';
import { useAuth } from '@/hooks/useAuth';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  Activity, 
  ArrowLeft,
  Calendar,
  User,
  Shield,
  FileText,
  Users,
  Settings
} from 'lucide-react';

export default function OrganizationActivity() {
  const router = useRouter();
  const { tenantInfo, isLoading: isTenantLoading } = useTenant();
  const { user, isAuthenticated, isLoading: isAuthLoading } = useAuth();
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);

  const isOwner = user?.organizationRole === 'owner';
  const isAdmin = user?.organizationRole === 'admin' || isOwner;

  useEffect(() => {
    const fetchActivityLogs = async () => {
      if (!isAuthLoading && !isAuthenticated) {
        router.push('/signin');
        return;
      }
      if (!isTenantLoading && !isAdmin) {
        router.push('/dashboard');
        return;
      }

      // Fetch real audit logs
      try {
        const response = await fetch('/api/admin/organization/activity');
        if (response.ok) {
          const data = await response.json();
          if (data.success) {
            setActivities(data.data || []);
          } else {
            console.error('Failed to fetch activity logs:', data.error);
            setActivities([]);
          }
        } else {
          console.error('Failed to fetch activity logs');
          setActivities([]);
        }
      } catch (error) {
        console.error('Error fetching activity logs:', error);
        setActivities([]);
      } finally {
        setLoading(false);
      }
    };

    fetchActivityLogs();
  }, [isAuthenticated, isAuthLoading, isTenantLoading, isAdmin, router]);

  const getActivityIcon = (type) => {
    switch (type) {
      case 'user_management':
        return <Users className="h-4 w-4" />;
      case 'content':
        return <FileText className="h-4 w-4" />;
      case 'settings':
        return <Settings className="h-4 w-4" />;
      default:
        return <Activity className="h-4 w-4" />;
    }
  };

  const getActivityColor = (type) => {
    switch (type) {
      case 'user_management':
        return 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200';
      case 'content':
        return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200';
      case 'settings':
        return 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200';
      default:
        return 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200';
    }
  };

  const formatTimestamp = (timestamp) => {
    const now = new Date();
    const diff = now - timestamp;
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 60) {
      return `${minutes} minutes ago`;
    } else if (hours < 24) {
      return `${hours} hours ago`;
    } else {
      return `${days} days ago`;
    }
  };

  if (isAuthLoading || isTenantLoading || loading) {
  return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100 dark:bg-gray-900">
        <p className="text-gray-700 dark:text-gray-300">Loading activity logs...</p>
        </div>
    );
  }

  if (!tenantInfo?.organization) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100 dark:bg-gray-900">
        <p className="text-gray-700 dark:text-gray-300">Organization not found.</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100 dark:bg-gray-900 p-6">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-4">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => router.push('/admin/organization')}
              className="flex items-center gap-2"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Organization
            </Button>
            </div>
          
          <div className="flex items-center gap-3">
            <Activity className="h-8 w-8 text-blue-600" />
            <div>
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
                Organization Activity
              </h1>
              <p className="text-gray-600 dark:text-gray-400">
                View recent activity and audit logs for {tenantInfo.organization.name}
              </p>
            </div>
          </div>
        </div>

        {/* Activity Logs */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
              <Calendar className="h-5 w-5" />
              Recent Activity
          </CardTitle>
        </CardHeader>
        <CardContent>
            {activities.length === 0 ? (
              <div className="text-center py-8">
                <Activity className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-500 dark:text-gray-400">No activity logs found</p>
                </div>
            ) : (
              <div className="space-y-4">
                {activities.map((activity) => (
                  <div
                    key={activity.id}
                    className="flex items-start gap-4 p-4 border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                  >
                    <div className={`p-2 rounded-full ${getActivityColor(activity.type)}`}>
                      {getActivityIcon(activity.type)}
            </div>
                    
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <p className="text-sm font-medium text-gray-900 dark:text-white">
                          {activity.description}
                        </p>
                        <Badge variant="outline" className="text-xs">
                          {activity.type.replace('_', ' ')}
                        </Badge>
                      </div>
                      
                      <div className="flex items-center gap-4 text-xs text-gray-500 dark:text-gray-400">
                        <div className="flex items-center gap-1">
                          <User className="h-3 w-3" />
                          {activity.user.name}
                        </div>
                        <div className="flex items-center gap-1">
                          <Calendar className="h-3 w-3" />
                          {formatTimestamp(activity.timestamp)}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            )}
          </CardContent>
        </Card>

        {/* Info Card */}
        <Card className="mt-6">
          <CardContent className="pt-6">
            <div className="flex items-start gap-3">
              <Shield className="h-5 w-5 text-blue-600 mt-0.5" />
              <div>
                <h3 className="font-medium text-gray-900 dark:text-white mb-1">
                  Audit Logging
                </h3>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  This page shows recent activity within your organization. For comprehensive audit logs 
                  and compliance reporting, contact your system administrator.
                </p>
              </div>
            </div>
        </CardContent>
      </Card>
      </div>
    </div>
  );
}