'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  ArrowLeft,
  Edit,
  MoreHorizontal,
  User,
  Building2,
  Shield,
  Activity,
  Mail,
  Phone,
  MapPin,
  Calendar,
  Clock,
  CheckCircle,
  XCircle,
  AlertCircle,
  FolderOpen,
  Rss
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useTenant } from '@/contexts/TenantContext';
import UserAvatar from '@/components/admin/users/UserAvatar';
import UserStatusBadge from '@/components/admin/users/UserStatusBadge';
import UserRoleBadge from '@/components/admin/users/UserRoleBadge';
import UserActivityTimeline from '@/components/admin/users/UserActivityTimeline';
import { toast } from 'sonner';

export default function UserDetailPage() {
  const { tenantInfo } = useTenant();
  const router = useRouter();
  const params = useParams();
  const userId = params.userId;

  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('details');
  const [isDeactivating, setIsDeactivating] = useState(false);

  useEffect(() => {
    if (userId && tenantInfo?.tenantId) {
      fetchUser();
    }
  }, [userId, tenantInfo]);

  const fetchUser = async () => {
    try {
      setIsLoading(true);
      const response = await fetch(`/api/admin/organization/users/${userId}`);
      if (response.ok) {
        const data = await response.json();
        setUser(data.data);
      } else {
        console.error('Failed to fetch user:', response.statusText);
        toast.error('Failed to load user details');
      }
    } catch (error) {
      console.error('Failed to fetch user:', error);
      toast.error('Failed to load user details');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeactivateUser = async () => {
    if (!confirm(`Are you sure you want to deactivate ${user.firstName} ${user.lastName}?`)) {
      return;
    }

    try {
      setIsDeactivating(true);
      const response = await fetch(`/api/admin/organization/users/${userId}/deactivate`, {
        method: 'POST',
      });

      if (response.ok) {
        toast.success('User deactivated successfully');
        fetchUser(); // Refresh user data
      } else {
        const error = await response.json();
        toast.error(error.error || 'Failed to deactivate user');
      }
    } catch (error) {
      console.error('Failed to deactivate user:', error);
      toast.error('Failed to deactivate user');
    } finally {
      setIsDeactivating(false);
    }
  };

  const handleReactivateUser = async () => {
    try {
      const response = await fetch(`/api/admin/organization/users/${userId}/reactivate`, {
        method: 'POST',
      });

      if (response.ok) {
        toast.success('User reactivated successfully');
        fetchUser(); // Refresh user data
      } else {
        const error = await response.json();
        toast.error(error.error || 'Failed to reactivate user');
      }
    } catch (error) {
      console.error('Failed to reactivate user:', error);
      toast.error('Failed to reactivate user');
    }
  };

  const handleResendInvitation = async () => {
    try {
      const response = await fetch(`/api/admin/organization/users/${userId}/resend-invitation`, {
        method: 'POST',
      });

      if (response.ok) {
        toast.success('Invitation resent successfully');
      } else {
        const error = await response.json();
        toast.error(error.error || 'Failed to resend invitation');
      }
    } catch (error) {
      console.error('Failed to resend invitation:', error);
      toast.error('Failed to resend invitation');
    }
  };

  const formatDate = (date) => {
    if (!date) return 'Never';
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getUserStatus = (user) => {
    if (user.deactivatedAt) return 'deactivated';
    if (user.status === 'pending') return 'pending';
    return 'active';
  };

  const tabs = [
    { id: 'details', label: 'Details', icon: User },
    { id: 'activity', label: 'Activity', icon: Activity },
    { id: 'permissions', label: 'Permissions', icon: Shield },
  ];

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4" />
          <p className="text-gray-600">Loading user details...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <AlertCircle className="h-12 w-12 text-red-400 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-gray-900 mb-2">User Not Found</h2>
          <p className="text-gray-600 mb-4">The user you're looking for doesn't exist or you don't have access.</p>
          <Button onClick={() => router.push('/admin/organization/users')}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Users
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-4 mb-4">
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={() => router.push('/admin/organization/users')}
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Users
            </Button>
          </div>

          <div className="flex items-start justify-between">
            <div className="flex items-center gap-4">
              <UserAvatar user={user} size="xl" />
              <div>
                <h1 className="text-2xl font-bold text-gray-900">
                  {user.firstName} {user.lastName}
                </h1>
                <p className="text-gray-600">{user.email}</p>
                <div className="flex items-center gap-2 mt-2">
                  <UserRoleBadge role={user.organizationRole} size="sm" />
                  <UserStatusBadge status={getUserStatus(user)} size="sm" />
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Button variant="outline" onClick={() => router.push(`/admin/organization/users/${userId}/edit`)}>
                <Edit className="h-4 w-4 mr-2" />
                Edit User
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline">
                    <MoreHorizontal className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  {user.status === 'pending' && (
                    <DropdownMenuItem onClick={handleResendInvitation}>
                      <Mail className="h-4 w-4 mr-2" />
                      Resend Invitation
                    </DropdownMenuItem>
                  )}
                  {getUserStatus(user) === 'active' && (
                    <DropdownMenuItem 
                      onClick={handleDeactivateUser}
                      className="text-red-600"
                      disabled={isDeactivating}
                    >
                      <XCircle className="h-4 w-4 mr-2" />
                      {isDeactivating ? 'Deactivating...' : 'Deactivate User'}
                    </DropdownMenuItem>
                  )}
                  {getUserStatus(user) === 'deactivated' && (
                    <DropdownMenuItem onClick={handleReactivateUser}>
                      <CheckCircle className="h-4 w-4 mr-2" />
                      Reactivate User
                    </DropdownMenuItem>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="border-b border-gray-200 mb-6">
          <nav className="-mb-px flex space-x-8">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-2 py-2 px-1 border-b-2 font-medium text-sm ${
                    activeTab === tab.id
                      ? 'border-blue-500 text-blue-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {tab.label}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Tab Content */}
        {activeTab === 'details' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* General Information */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <User className="h-5 w-5" />
                  General Information
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <label className="text-sm font-medium text-gray-500">Full Name</label>
                  <p className="text-sm text-gray-900">{user.firstName} {user.lastName}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-500">Email Address</label>
                  <p className="text-sm text-gray-900">{user.email}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-500">Job Title</label>
                  <p className="text-sm text-gray-900">{user.jobTitle || 'Not specified'}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-500">Phone</label>
                  <p className="text-sm text-gray-900">{user.phone || 'Not specified'}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-500">Mobile Phone</label>
                  <p className="text-sm text-gray-900">{user.mobilePhone || 'Not specified'}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-500">Office Location</label>
                  <p className="text-sm text-gray-900">{user.officeLocation || 'Not specified'}</p>
                </div>
              </CardContent>
            </Card>

            {/* Organization Context */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Building2 className="h-5 w-5" />
                  Organization Context
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <label className="text-sm font-medium text-gray-500">Department</label>
                  <p className="text-sm text-gray-900">{user.department || 'Not specified'}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-500">Role</label>
                  <div className="mt-1">
                    <UserRoleBadge role={user.organizationRole} size="sm" />
                  </div>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-500">Status</label>
                  <div className="mt-1">
                    <UserStatusBadge status={getUserStatus(user)} size="sm" />
                  </div>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-500">Language Preference</label>
                  <p className="text-sm text-gray-900">{user.languagePreference || 'French'}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-500">Timezone</label>
                  <p className="text-sm text-gray-900">{user.timezone || 'Europe/Paris'}</p>
                </div>
              </CardContent>
            </Card>

            {/* Access & Activity */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Shield className="h-5 w-5" />
                  Access & Activity
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <label className="text-sm font-medium text-gray-500">Last Login</label>
                  <p className="text-sm text-gray-900">{formatDate(user.lastLoginAt)}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-500">Account Created</label>
                  <p className="text-sm text-gray-900">{formatDate(user.createdAt)}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-500">Activated</label>
                  <p className="text-sm text-gray-900">{formatDate(user.activatedAt)}</p>
                </div>
                {user.invitedBy && (
                  <div>
                    <label className="text-sm font-medium text-gray-500">Invited By</label>
                    <p className="text-sm text-gray-900">{formatDate(user.invitedAt)}</p>
                  </div>
                )}
                {user.deactivatedAt && (
                  <div>
                    <label className="text-sm font-medium text-gray-500">Deactivated</label>
                    <p className="text-sm text-gray-900">{formatDate(user.deactivatedAt)}</p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Permissions */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Shield className="h-5 w-5" />
                  Permissions
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-900">Create Collections</span>
                  <Badge variant={user.canCreateCollections ? 'default' : 'secondary'}>
                    {user.canCreateCollections ? 'Allowed' : 'Denied'}
                  </Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-900">Share Collections</span>
                  <Badge variant={user.canShareCollections ? 'default' : 'secondary'}>
                    {user.canShareCollections ? 'Allowed' : 'Denied'}
                  </Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-900">Invite Users</span>
                  <Badge variant={user.canInviteUsers ? 'default' : 'secondary'}>
                    {user.canInviteUsers ? 'Allowed' : 'Denied'}
                  </Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-900">Manage Feeds</span>
                  <Badge variant={user.canManageFeeds ? 'default' : 'secondary'}>
                    {user.canManageFeeds ? 'Allowed' : 'Denied'}
                  </Badge>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {activeTab === 'activity' && (
          <UserActivityTimeline 
            userId={userId} 
            organizationId={tenantInfo?.tenantId} 
          />
        )}

        {activeTab === 'permissions' && (
          <div className="space-y-6">
            {/* User Permissions */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Shield className="h-5 w-5" />
                  User Permissions
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-3">
                    <h4 className="font-medium text-gray-900">Collection Permissions</h4>
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-gray-600">Create Collections</span>
                        <Badge variant={user.canCreateCollections ? "default" : "secondary"}>
                          {user.canCreateCollections ? "Allowed" : "Denied"}
                        </Badge>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-gray-600">Share Collections</span>
                        <Badge variant={user.canShareCollections ? "default" : "secondary"}>
                          {user.canShareCollections ? "Allowed" : "Denied"}
                        </Badge>
                      </div>
                    </div>
                  </div>
                  
                  <div className="space-y-3">
                    <h4 className="font-medium text-gray-900">User Management</h4>
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-gray-600">Invite Users</span>
                        <Badge variant={user.canInviteUsers ? "default" : "secondary"}>
                          {user.canInviteUsers ? "Allowed" : "Denied"}
                        </Badge>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-gray-600">Manage Feeds</span>
                        <Badge variant={user.canManageFeeds ? "default" : "secondary"}>
                          {user.canManageFeeds ? "Allowed" : "Denied"}
                        </Badge>
                      </div>
                    </div>
                  </div>
                </div>
                
                <div className="mt-6 pt-4 border-t">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-600">Email Notifications</span>
                    <Badge variant={user.emailNotifications ? "default" : "secondary"}>
                      {user.emailNotifications ? "Enabled" : "Disabled"}
                    </Badge>
                  </div>
                  {user.emailNotifications && (
                    <div className="mt-2">
                      <span className="text-sm text-gray-600">Frequency: </span>
                      <Badge variant="outline">{user.notificationFrequency}</Badge>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Collection Access */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FolderOpen className="h-5 w-5" />
                  Collection Access
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-center py-8 text-gray-500">
                  <FolderOpen className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                  <p>Collection access management will be implemented in the next phase.</p>
                  <p className="text-sm">This will show which collections the user has access to and their permission levels.</p>
                </div>
              </CardContent>
            </Card>

            {/* Feed Access */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Rss className="h-5 w-5" />
                  Feed Access
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-center py-8 text-gray-500">
                  <Rss className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                  <p>Feed access management will be implemented in the next phase.</p>
                  <p className="text-sm">This will show which feeds the user has access to and their subscription status.</p>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}
