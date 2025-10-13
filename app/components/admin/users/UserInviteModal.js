
'use client';

import { useState, useRef, useEffect } from 'react';
import { X, UserPlus, Mail } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { cn } from '@/lib/utils';

/**
 * UserInviteModal component - professional user invitation modal
 * Features: form validation, email preview, professional fields
 */
export default function UserInviteModal({ 
  isOpen, 
  onClose, 
  onSubmit, 
  isLoading = false,
  className = '' 
}) {
  const emailInputRef = useRef(null);
  const [formData, setFormData] = useState({
    email: '',
    firstName: '',
    lastName: '',
    jobTitle: '',
    department: 'Other',
    organizationRole: 'member',
    sendInvitationEmail: true,
    permissions: {
      canCreateCollections: true,
      canShareCollections: true,
      canInviteUsers: false,
      canManageFeeds: true
    }
  });

  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (isOpen) {
      // Focus the email field when the modal opens
      setTimeout(() => emailInputRef.current?.focus(), 0);
    }
  }, [isOpen]);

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
    { value: 'viewer', label: 'Viewer', description: 'View and comment only' },
    { value: 'member', label: 'Member', description: 'Create and share content' },
    { value: 'admin', label: 'Admin', description: 'Manage users and settings' }
  ];

  const handleInputChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
    
    // Clear error when user starts typing
    if (errors[field]) {
      setErrors(prev => ({
        ...prev,
        [field]: null
      }));
    }
  };

  const handlePermissionChange = (permission, value) => {
    setFormData(prev => ({
      ...prev,
      permissions: {
        ...prev.permissions,
        [permission]: value
      }
    }));
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.email.trim()) {
      newErrors.email = 'Email is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = 'Please enter a valid email address';
    }

    if (!formData.firstName.trim()) {
      newErrors.firstName = 'First name is required';
    }

    if (!formData.lastName.trim()) {
      newErrors.lastName = 'Last name is required';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    onSubmit(formData);
  };

  const handleClose = () => {
    setFormData({
      email: '',
      firstName: '',
      lastName: '',
      jobTitle: '',
      department: 'Other',
      organizationRole: 'member',
      sendInvitationEmail: true,
      permissions: {
        canCreateCollections: true,
        canShareCollections: true,
        canInviteUsers: false,
        canManageFeeds: true
      }
    });
    setErrors({});
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
      role="dialog"
      aria-modal="true"
      onKeyDown={(e) => e.stopPropagation()}
    >
      <div className={cn(
        'bg-white rounded-lg shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto',
        className
      )}>
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-100 rounded-lg">
              <UserPlus className="h-5 w-5 text-blue-600" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-gray-900">
                Add User to Organization
              </h2>
              <p className="text-sm text-gray-500">
                Invite a new user to join your organization
              </p>
            </div>
          </div>
          <Button variant="ghost" size="sm" onClick={handleClose}>
            <X className="h-4 w-4" />
          </Button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Email Address */}
          <div className="space-y-2">
            <Label htmlFor="email" className="text-sm font-medium">
              Email Address *
            </Label>
            <Input
              id="email"
              type="email"
              placeholder="user@company.com"
              value={formData.email}
              onChange={(e) => handleInputChange('email', e.target.value)}
              ref={emailInputRef}
              autoFocus
              className={cn(errors.email && 'border-red-500')}
            />
            {errors.email && (
              <p className="text-sm text-red-600">{errors.email}</p>
            )}
          </div>

          {/* Name Fields */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="firstName" className="text-sm font-medium">
                First Name *
              </Label>
              <Input
                id="firstName"
                placeholder="John"
                value={formData.firstName}
                onChange={(e) => handleInputChange('firstName', e.target.value)}
                className={cn(errors.firstName && 'border-red-500')}
              />
              {errors.firstName && (
                <p className="text-sm text-red-600">{errors.firstName}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="lastName" className="text-sm font-medium">
                Last Name *
              </Label>
              <Input
                id="lastName"
                placeholder="Doe"
                value={formData.lastName}
                onChange={(e) => handleInputChange('lastName', e.target.value)}
                className={cn(errors.lastName && 'border-red-500')}
              />
              {errors.lastName && (
                <p className="text-sm text-red-600">{errors.lastName}</p>
              )}
            </div>
          </div>

          {/* Job Title */}
          <div className="space-y-2">
            <Label htmlFor="jobTitle" className="text-sm font-medium">
              Job Title
            </Label>
            <Input
              id="jobTitle"
              placeholder="Purchasing Manager"
              value={formData.jobTitle}
              onChange={(e) => handleInputChange('jobTitle', e.target.value)}
            />
          </div>

          {/* Department */}
          <div className="space-y-2">
            <Label htmlFor="department" className="text-sm font-medium">
              Department
            </Label>
            <Select 
              value={formData.department} 
              onValueChange={(value) => handleInputChange('department', value)}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select department" />
              </SelectTrigger>
              <SelectContent>
                {departments.map(dept => (
                  <SelectItem key={dept} value={dept}>
                    {dept}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Role */}
          <div className="space-y-2">
            <Label htmlFor="role" className="text-sm font-medium">
              Role *
            </Label>
            <Select 
              value={formData.organizationRole} 
              onValueChange={(value) => handleInputChange('organizationRole', value)}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select role" />
              </SelectTrigger>
              <SelectContent>
                {roles.map(role => (
                  <SelectItem key={role.value} value={role.value}>
                    <div>
                      <div className="font-medium">{role.label}</div>
                      <div className="text-xs text-gray-500">{role.description}</div>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Permissions */}
          <div className="space-y-3">
            <Label className="text-sm font-medium">Permissions</Label>
            <div className="space-y-2">
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="canCreateCollections"
                  checked={formData.permissions.canCreateCollections}
                  onCheckedChange={(checked) => handlePermissionChange('canCreateCollections', checked)}
                />
                <Label htmlFor="canCreateCollections" className="text-sm">
                  Create Collections
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="canShareCollections"
                  checked={formData.permissions.canShareCollections}
                  onCheckedChange={(checked) => handlePermissionChange('canShareCollections', checked)}
                />
                <Label htmlFor="canShareCollections" className="text-sm">
                  Share Collections
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="canInviteUsers"
                  checked={formData.permissions.canInviteUsers}
                  onCheckedChange={(checked) => handlePermissionChange('canInviteUsers', checked)}
                />
                <Label htmlFor="canInviteUsers" className="text-sm">
                  Invite Users
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="canManageFeeds"
                  checked={formData.permissions.canManageFeeds}
                  onCheckedChange={(checked) => handlePermissionChange('canManageFeeds', checked)}
                />
                <Label htmlFor="canManageFeeds" className="text-sm">
                  Manage Feeds
                </Label>
              </div>
            </div>
          </div>

          {/* Send Invitation Email */}
          <div className="flex items-center space-x-2">
            <Checkbox
              id="sendInvitationEmail"
              checked={formData.sendInvitationEmail}
              onCheckedChange={(checked) => handleInputChange('sendInvitationEmail', checked)}
            />
            <Label htmlFor="sendInvitationEmail" className="text-sm">
              Send invitation email
            </Label>
          </div>

          {/* Email Preview */}
          {formData.sendInvitationEmail && formData.email && (
            <div className="p-4 bg-gray-50 rounded-lg border">
              <div className="flex items-center gap-2 mb-2">
                <Mail className="h-4 w-4 text-gray-500" />
                <span className="text-sm font-medium text-gray-700">Email Preview</span>
              </div>
              <div className="text-sm text-gray-600">
                <p><strong>To:</strong> {formData.email}</p>
                <p><strong>Subject:</strong> You're invited to join our organization on AchatNews</p>
                <p className="mt-2">
                  Hi {formData.firstName || 'there'},<br />
                  You've been invited to join our organization as a {formData.organizationRole}. 
                  Click the link below to accept your invitation and set up your account.
                </p>
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="flex justify-end gap-3 pt-4 border-t">
            <Button type="button" variant="outline" onClick={handleClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={isLoading}>
              {isLoading ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2" />
                  Adding User...
                </>
              ) : (
                <>
                  <UserPlus className="h-4 w-4 mr-2" />
                  Add User & Send Invite
                </>
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
