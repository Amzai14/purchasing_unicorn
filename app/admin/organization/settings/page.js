'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useTenant } from '@/contexts/TenantContext';
import { useAuth } from '@/hooks/useAuth';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { 
  Building2, 
  Save,
  ArrowLeft,
  Settings as SettingsIcon
} from 'lucide-react';
import toast from 'react-hot-toast';

export default function OrganizationSettings() {
  const router = useRouter();
  const { tenantInfo, isLoading: isTenantLoading } = useTenant();
  const { user, isAuthenticated, isLoading: isAuthLoading } = useAuth();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    company: {
      name: '',
      industry: '',
      size: ''
    },
    settings: {
      allowMemberInvites: true,
      requireApprovalForInvites: false,
      allowPublicCollections: false
    }
  });

  const isOwner = user?.organizationRole === 'owner';
  const isAdmin = user?.organizationRole === 'admin' || isOwner;

  useEffect(() => {
    if (!isAuthLoading && !isAuthenticated) {
      router.push('/signin');
      return;
    }
    if (!isTenantLoading && !isAdmin) {
      toast.error('You must be an organization admin to access this page.');
      router.push('/dashboard');
      return;
    }

    if (tenantInfo?.organization) {
      setFormData({
        name: tenantInfo.organization.name || '',
        description: tenantInfo.organization.description || '',
        company: {
          name: tenantInfo.organization.company?.name || '',
          industry: tenantInfo.organization.company?.industry || '',
          size: tenantInfo.organization.company?.size || ''
        },
        settings: {
          allowMemberInvites: tenantInfo.organization.settings?.allowMemberInvites ?? true,
          requireApprovalForInvites: tenantInfo.organization.settings?.requireApprovalForInvites ?? false,
          allowPublicCollections: tenantInfo.organization.settings?.allowPublicCollections ?? false
        }
      });
    }
  }, [isAuthenticated, isAuthLoading, isTenantLoading, tenantInfo, isAdmin, router]);

  const handleInputChange = (field, value) => {
    if (field.includes('.')) {
      const [parent, child] = field.split('.');
      setFormData(prev => ({
        ...prev,
        [parent]: {
          ...prev[parent],
          [child]: value
        }
      }));
    } else {
      setFormData(prev => ({
        ...prev,
        [field]: value
      }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const response = await fetch(`/api/organizations/${tenantInfo.organization._id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      });

      const data = await response.json();

      if (data.success) {
        toast.success('Organization settings updated successfully!');
        // Refresh tenant info
        window.location.reload();
      } else {
        toast.error(data.error || 'Failed to update organization settings');
      }
    } catch (error) {
      console.error('Error updating organization settings:', error);
      toast.error('An unexpected error occurred');
    } finally {
      setLoading(false);
    }
  };

  if (isAuthLoading || isTenantLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100 dark:bg-gray-900">
        <p className="text-gray-700 dark:text-gray-300">Loading organization settings...</p>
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
      <div className="max-w-4xl mx-auto">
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
            <SettingsIcon className="h-8 w-8 text-blue-600" />
            <div>
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
                Organization Settings
              </h1>
              <p className="text-gray-600 dark:text-gray-400">
                Configure your organization preferences
              </p>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Basic Information */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Building2 className="h-5 w-5" />
                Basic Information
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="name">Organization Name</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => handleInputChange('name', e.target.value)}
                  placeholder="Enter organization name"
                  required
                />
              </div>
              
              <div>
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) => handleInputChange('description', e.target.value)}
                  placeholder="Enter organization description"
                  rows={3}
                />
              </div>
            </CardContent>
          </Card>

          {/* Company Information */}
          <Card>
            <CardHeader>
              <CardTitle>Company Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="companyName">Company Name</Label>
                <Input
                  id="companyName"
                  value={formData.company.name}
                  onChange={(e) => handleInputChange('company.name', e.target.value)}
                  placeholder="Enter company name"
                />
              </div>
              
              <div>
                <Label htmlFor="industry">Industry</Label>
                <Input
                  id="industry"
                  value={formData.company.industry}
                  onChange={(e) => handleInputChange('company.industry', e.target.value)}
                  placeholder="Enter industry"
                />
              </div>
              
              <div>
                <Label htmlFor="size">Company Size</Label>
                <select
                  id="size"
                  value={formData.company.size}
                  onChange={(e) => handleInputChange('company.size', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Select company size</option>
                  <option value="startup">Startup (1-10 employees)</option>
                  <option value="sme">SME (11-50 employees)</option>
                  <option value="medium">Medium (51-200 employees)</option>
                  <option value="large">Large (201-1000 employees)</option>
                  <option value="enterprise">Enterprise (1000+ employees)</option>
                </select>
              </div>
            </CardContent>
          </Card>

          {/* Organization Settings */}
          <Card>
            <CardHeader>
              <CardTitle>Organization Settings</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <Label htmlFor="allowMemberInvites">Allow Member Invites</Label>
                  <p className="text-sm text-gray-500">Allow members to invite other users to the organization</p>
                </div>
                <input
                  type="checkbox"
                  id="allowMemberInvites"
                  checked={formData.settings.allowMemberInvites}
                  onChange={(e) => handleInputChange('settings.allowMemberInvites', e.target.checked)}
                  className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                />
              </div>
              
              <div className="flex items-center justify-between">
                <div>
                  <Label htmlFor="requireApprovalForInvites">Require Approval for Invites</Label>
                  <p className="text-sm text-gray-500">Require admin approval before new members can join</p>
                </div>
                <input
                  type="checkbox"
                  id="requireApprovalForInvites"
                  checked={formData.settings.requireApprovalForInvites}
                  onChange={(e) => handleInputChange('settings.requireApprovalForInvites', e.target.checked)}
                  className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                />
              </div>
              
              <div className="flex items-center justify-between">
                <div>
                  <Label htmlFor="allowPublicCollections">Allow Public Collections</Label>
                  <p className="text-sm text-gray-500">Allow members to create public collections</p>
                </div>
                <input
                  type="checkbox"
                  id="allowPublicCollections"
                  checked={formData.settings.allowPublicCollections}
                  onChange={(e) => handleInputChange('settings.allowPublicCollections', e.target.checked)}
                  className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                />
              </div>
            </CardContent>
          </Card>

          {/* Submit Button */}
          <div className="flex justify-end">
            <Button
              type="submit"
              disabled={loading}
              className="flex items-center gap-2"
            >
              <Save className="h-4 w-4" />
              {loading ? 'Saving...' : 'Save Settings'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}