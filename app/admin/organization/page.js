'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useTenant } from '@/contexts/TenantContext';
import { useAuth } from '@/hooks/useAuth';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  Building2, 
  Users, 
  Settings, 
  CreditCard, 
  Activity,
  ArrowRight,
  Crown,
  Shield
} from 'lucide-react';
import toast from 'react-hot-toast';

export default function OrganizationDashboard() {
  const router = useRouter();
  const { tenantInfo, isLoading: isTenantLoading } = useTenant();
  const { user, isAuthenticated, isLoading: isAuthLoading } = useAuth();
  const [organization, setOrganization] = useState(null);
  const [loading, setLoading] = useState(true);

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
      setOrganization(tenantInfo.organization);
      setLoading(false);
    }
  }, [isAuthenticated, isAuthLoading, isTenantLoading, tenantInfo, isAdmin, router]);

  if (isAuthLoading || isTenantLoading || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100 dark:bg-gray-900">
        <p className="text-gray-700 dark:text-gray-300">Loading organization dashboard...</p>
      </div>
    );
  }

  if (!organization) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100 dark:bg-gray-900">
        <p className="text-gray-700 dark:text-gray-300">Organization not found.</p>
      </div>
    );
  }

  const adminCards = [
    {
      title: 'Team Members',
      description: 'Manage your team members and invite new users',
      icon: Users,
      href: '/organizations/team',
      color: 'bg-blue-500',
      stats: organization.membersCount || 0
    },
    {
      title: 'Billing & Subscription',
      description: 'Manage your subscription and billing information',
      icon: CreditCard,
      href: '/organizations/billing',
      color: 'bg-green-500',
      stats: organization.subscriptionPlan || 'Free'
    },
    {
      title: 'Organization Settings',
      description: 'Configure organization preferences and settings',
      icon: Settings,
      href: '/admin/organization/settings',
      color: 'bg-purple-500',
      stats: 'Configure'
    },
    {
      title: 'Activity Logs',
      description: 'View organization activity and audit logs',
      icon: Activity,
      href: '/admin/organization/activity',
      color: 'bg-orange-500',
      stats: 'View'
    }
  ];

  return (
    <div className="min-h-screen bg-gray-100 dark:bg-gray-900 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-4">
            <Building2 className="h-8 w-8 text-blue-600" />
            <div>
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
                {organization.name}
              </h1>
              <p className="text-gray-600 dark:text-gray-400">
                Organization Dashboard
              </p>
            </div>
          </div>
          
          <div className="flex items-center gap-4">
            <Badge variant="outline" className="flex items-center gap-1">
              {isOwner ? <Crown className="h-3 w-3" /> : <Shield className="h-3 w-3" />}
              {isOwner ? 'Owner' : 'Admin'}
            </Badge>
            <Badge variant="secondary">
              {organization.subscriptionPlan || 'Free'} Plan
            </Badge>
            <Badge variant={organization.status === 'active' ? 'default' : 'destructive'}>
              {organization.status}
            </Badge>
          </div>
        </div>

        {/* Organization Info */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-600 dark:text-gray-400">
                Organization ID
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">
                {organization.tenantId}
              </p>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-600 dark:text-gray-400">
                Created
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">
                {new Date(organization.createdAt).toLocaleDateString()}
              </p>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-600 dark:text-gray-400">
                Last Activity
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">
                {organization.lastActivity ? 
                  new Date(organization.lastActivity).toLocaleDateString() : 
                  'Never'
                }
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Admin Actions */}
        <div className="mb-8">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
            Organization Management
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {adminCards.map((card) => {
              const Icon = card.icon;
              return (
                <Card key={card.title} className="hover:shadow-lg transition-shadow cursor-pointer">
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                      <div className={`p-2 rounded-lg ${card.color} text-white`}>
                        <Icon className="h-5 w-5" />
                      </div>
                      <ArrowRight className="h-4 w-4 text-gray-400" />
                    </div>
                    <CardTitle className="text-lg">{card.title}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">
                      {card.description}
                    </p>
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-gray-900 dark:text-white">
                        {card.stats}
                      </span>
                      <Button 
                        size="sm" 
                        variant="outline"
                        onClick={() => router.push(card.href)}
                      >
                        Manage
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-600 dark:text-gray-400">
                Team Members
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">
                {organization.usage?.usersCount || 0}
              </p>
              <p className="text-xs text-gray-500">
                of {organization.quotas?.maxUsers === -1 ? '∞' : organization.quotas?.maxUsers || 0}
              </p>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-600 dark:text-gray-400">
                Collections
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">
                {organization.usage?.collectionsCount || 0}
              </p>
              <p className="text-xs text-gray-500">
                of {organization.quotas?.maxCollections === -1 ? '∞' : organization.quotas?.maxCollections || 0}
              </p>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-600 dark:text-gray-400">
                Feeds
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">
                {organization.usage?.feedsCount || 0}
              </p>
              <p className="text-xs text-gray-500">
                of {organization.quotas?.maxFeeds === -1 ? '∞' : organization.quotas?.maxFeeds || 0}
              </p>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-600 dark:text-gray-400">
                Storage Used
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">
                {organization.usage?.storageUsedMB || 0} MB
              </p>
              <p className="text-xs text-gray-500">
                of {organization.quotas?.storageGB === -1 ? '∞' : (organization.quotas?.storageGB || 0) * 1024} MB
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}