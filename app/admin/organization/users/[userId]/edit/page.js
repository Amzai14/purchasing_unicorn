'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { 
  ArrowLeft,
  Save,
  User,
  Building2,
  Shield,
  Mail,
  Phone,
  MapPin,
  Calendar,
  Clock,
  CheckCircle,
  XCircle,
  AlertCircle
} from 'lucide-react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { useTenant } from '@/contexts/TenantContext';
import UserAvatar from '@/components/admin/users/UserAvatar';
import UserStatusBadge from '@/components/admin/users/UserStatusBadge';
import UserRoleBadge from '@/components/admin/users/UserRoleBadge';
import { toast } from 'sonner';

export default function UserEditPage() {
  const { tenantInfo } = useTenant();
  const router = useRouter();
  const params = useParams();
  const userId = params.userId;

  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    jobTitle: '',
    department: 'Other',
    phone: '',
    mobilePhone: '',
    officeLocation: '',
    organizationRole: 'member',
    canCreateCollections: true,
    canShareCollections: true,
    canInviteUsers: false,
    canManageFeeds: true,
    emailNotifications: true,
    notificationFrequency: 'daily',
    languagePreference: 'fr',
    timezone: 'Europe/Paris'
  });

  const departments = [
    'Purchasing',
    'IT & Telecom', 
    'Logistics & Transport',
    'Marketing & Communication',
    'HR & Training',
    'General Services',
    'Finance',
    'Legal',
    'Operations',
    'Executive',
    'Other'
  ];

  const roles = [
    { value: 'viewer', label: 'Viewer', description: 'Can view and comment only' },
    { value: 'member', label: 'Member', description: 'Can create collections and manage feeds' },
    { value: 'admin', label: 'Admin', description: 'Can manage users and organization settings' }
  ];

  const notificationFrequencies = [
    { value: 'realtime', label: 'Real-time' },
    { value: 'daily', label: 'Daily' },
    { value: 'weekly', label: 'Weekly' },
    { value: 'never', label: 'Never' }
  ];

  const languages = [
    { value: 'fr', label: 'Français' },
    { value: 'en', label: 'English' }
  ];

  const timezones = [
    { value: 'Europe/Paris', label: 'Europe/Paris' },
    { value: 'Europe/London', label: 'Europe/London' },
    { value: 'America/New_York', label: 'America/New_York' },
    { value: 'UTC', label: 'UTC' }
  ];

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
        const userData = data.data;
        setUser(userData);
        
        setFormData({
          firstName: userData.firstName || '',
          lastName: userData.lastName || '',
          email: userData.email || '',
          jobTitle: userData.jobTitle || '',
          department: userData.department || 'Other',
          phone: userData.phone || '',
          mobilePhone: userData.mobilePhone || '',
          officeLocation: userData.officeLocation || '',
          organizationRole: userData.organizationRole || 'member',
          canCreateCollections: userData.canCreateCollections ?? true,
          canShareCollections: userData.canShareCollections ?? true,
          canInviteUsers: userData.canInviteUsers ?? false,
          canManageFeeds: userData.canManageFeeds ?? true,
          emailNotifications: userData.emailNotifications ?? true,
          notificationFrequency: userData.notificationFrequency || 'daily',
          languagePreference: userData.languagePreference || 'fr',
          timezone: userData.timezone || 'Europe/Paris'
        });
      } else {
        toast.error('Failed to load user details');
        router.push('/admin/organization/users');
      }
    } catch (error) {
      console.error('Error fetching user:', error);
      toast.error('Error loading user details');
    } finally {
      setIsLoading(false);
    }
  };

  const handleInputChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handlePermissionChange = (field, checked) => {
    setFormData(prev => ({
      ...prev,
      [field]: checked
    }));
  };

  const handleSave = async () => {
    try {
      setIsSaving(true);
      const response = await fetch(`/api/admin/organization/users/${userId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      });

      if (response.ok) {
        toast.success('User updated successfully');
        router.push(`/admin/organization/users/${userId}`);
      } else {
        const error = await response.json();
        toast.error(error.error || 'Failed to update user');
      }
    } catch (error) {
      console.error('Error updating user:', error);
      toast.error('Error updating user');
    } finally {
      setIsSaving(false);
    }
  };

  const getUserStatus = (user) => {
    if (user.status === 'deactivated') return 'deactivated';
    if (user.status === 'pending') return 'pending';
    return 'active';
  };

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
          <p className="text-gray-600 mb-4">The user you're looking for doesn't exist or you don't have permission to view it.</p>
          <Button onClick={() => router.push('/admin/organization/users')}>
            Back to Users
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-4 mb-6">
            <Button 
              variant="outline" 
              onClick={() => router.push(`/admin/organization/users/${userId}`)}
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to User Details
            </Button>
          </div>

          <div className="flex items-start justify-between">
            <div className="flex items-center gap-4">
              <UserAvatar user={user} size="xl" />
              <div>
                <h1 className="text-2xl font-bold text-gray-900">
                  Edit User: {user.firstName} {user.lastName}
                </h1>
                <p className="text-gray-600">{user.email}</p>
                <div className="flex items-center gap-2 mt-2">
                  <UserRoleBadge role={user.organizationRole} size="sm" />
                  <UserStatusBadge status={getUserStatus(user)} size="sm" />
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Button 
                variant="outline" 
                onClick={() => router.push(`/admin/organization/users/${userId}`)}
              >
                Cancel
              </Button>
              <Button 
                onClick={handleSave}
                disabled={isSaving}
              >
                {isSaving ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    Saving...
                  </>
                ) : (
                  <>
                    <Save className="h-4 w-4 mr-2" />
                    Save Changes
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>

        {/* Form */}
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
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="firstName">First Name *</Label>
                  <Input
                    id="firstName"
                    value={formData.firstName}
                    onChange={(e) => handleInputChange('firstName', e.target.value)}
                    placeholder="Enter first name"
                  />
                </div>
                <div>
                  <Label htmlFor="lastName">Last Name *</Label>
                  <Input
                    id="lastName"
                    value={formData.lastName}
                    onChange={(e) => handleInputChange('lastName', e.target.value)}
                    placeholder="Enter last name"
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="email">Email Address *</Label>
                <Input
                  id="email"
                  type="email"
                  value={formData.email}
                  onChange={(e) => handleInputChange('email', e.target.value)}
                  placeholder="Enter email address"
                />
              </div>

              <div>
                <Label htmlFor="jobTitle">Job Title</Label>
                <Input
                  id="jobTitle"
                  value={formData.jobTitle}
                  onChange={(e) => handleInputChange('jobTitle', e.target.value)}
                  placeholder="Enter job title"
                />
              </div>

              <div>
                <Label htmlFor="department">Department</Label>
                <Select value={formData.department} onValueChange={(value) => handleInputChange('department', value)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select department" />
                  </SelectTrigger>
                  <SelectContent>
                    {departments.map((dept) => (
                      <SelectItem key={dept} value={dept}>
                        {dept}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>

          {/* Contact Information */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Phone className="h-5 w-5" />
                Contact Information
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="phone">Phone</Label>
                <Input
                  id="phone"
                  value={formData.phone}
                  onChange={(e) => handleInputChange('phone', e.target.value)}
                  placeholder="Enter phone number"
                />
              </div>

              <div>
                <Label htmlFor="mobilePhone">Mobile Phone</Label>
                <Input
                  id="mobilePhone"
                  value={formData.mobilePhone}
                  onChange={(e) => handleInputChange('mobilePhone', e.target.value)}
                  placeholder="Enter mobile number"
                />
              </div>

              <div>
                <Label htmlFor="officeLocation">Office Location</Label>
                <Input
                  id="officeLocation"
                  value={formData.officeLocation}
                  onChange={(e) => handleInputChange('officeLocation', e.target.value)}
                  placeholder="Enter office location"
                />
              </div>
            </CardContent>
          </Card>

          {/* Access & Role */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="h-5 w-5" />
                Access & Role
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="organizationRole">Organization Role *</Label>
                <Select value={formData.organizationRole} onValueChange={(value) => handleInputChange('organizationRole', value)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select role" />
                  </SelectTrigger>
                  <SelectContent>
                    {roles.map((role) => (
                      <SelectItem key={role.value} value={role.value}>
                        <div>
                          <div className="font-medium">{role.label}</div>
                          <div className="text-sm text-gray-500">{role.description}</div>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-3">
                <Label>Permissions</Label>
                <div className="space-y-2">
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="canCreateCollections"
                      checked={formData.canCreateCollections}
                      onCheckedChange={(checked) => handlePermissionChange('canCreateCollections', checked)}
                    />
                    <Label htmlFor="canCreateCollections" className="text-sm">
                      Create Collections
                    </Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="canShareCollections"
                      checked={formData.canShareCollections}
                      onCheckedChange={(checked) => handlePermissionChange('canShareCollections', checked)}
                    />
                    <Label htmlFor="canShareCollections" className="text-sm">
                      Share Collections
                    </Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="canInviteUsers"
                      checked={formData.canInviteUsers}
                      onCheckedChange={(checked) => handlePermissionChange('canInviteUsers', checked)}
                    />
                    <Label htmlFor="canInviteUsers" className="text-sm">
                      Invite Users
                    </Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="canManageFeeds"
                      checked={formData.canManageFeeds}
                      onCheckedChange={(checked) => handlePermissionChange('canManageFeeds', checked)}
                    />
                    <Label htmlFor="canManageFeeds" className="text-sm">
                      Manage Feeds
                    </Label>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Preferences */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="h-5 w-5" />
                Preferences
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="languagePreference">Language</Label>
                <Select value={formData.languagePreference} onValueChange={(value) => handleInputChange('languagePreference', value)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select language" />
                  </SelectTrigger>
                  <SelectContent>
                    {languages.map((lang) => (
                      <SelectItem key={lang.value} value={lang.value}>
                        {lang.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="timezone">Timezone</Label>
                <Select value={formData.timezone} onValueChange={(value) => handleInputChange('timezone', value)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select timezone" />
                  </SelectTrigger>
                  <SelectContent>
                    {timezones.map((tz) => (
                      <SelectItem key={tz.value} value={tz.value}>
                        {tz.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="notificationFrequency">Email Notifications</Label>
                <Select value={formData.notificationFrequency} onValueChange={(value) => handleInputChange('notificationFrequency', value)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select frequency" />
                  </SelectTrigger>
                  <SelectContent>
                    {notificationFrequencies.map((freq) => (
                      <SelectItem key={freq.value} value={freq.value}>
                        {freq.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="flex items-center space-x-2">
                <Checkbox
                  id="emailNotifications"
                  checked={formData.emailNotifications}
                  onCheckedChange={(checked) => handlePermissionChange('emailNotifications', checked)}
                />
                <Label htmlFor="emailNotifications" className="text-sm">
                  Enable email notifications
                </Label>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
