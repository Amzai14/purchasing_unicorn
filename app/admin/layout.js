'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { 
  Building2, 
  Users, 
  Shield, 
  Activity,
  Settings,
  LogOut,
  Home,
  ChevronDown,
  UserCheck,
  FileText
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/Card';
import { useTenant } from '@/contexts/TenantContext';

export default function AdminLayout({ children }) {
  const pathname = usePathname();
  const router = useRouter();
  const { tenantInfo, loading } = useTenant();

  useEffect(() => {
    console.log('[AdminLayout] tenantInfo:', tenantInfo);
    console.log('[AdminLayout] loading state:', loading);
    
    // If still loading, don't do anything yet
    if (loading) {
      console.log('[AdminLayout] Still loading, waiting...');
      return;
    }
    
    // If tenantInfo is null (user not authenticated), redirect to signin
    // But only if we're not already on the signin page to avoid redirect loops
    if (tenantInfo === null && pathname !== '/signin') {
      console.log('[AdminLayout] tenantInfo is null, redirecting to signin');
      router.push('/signin');
      return;
    }
    
    // Check user role and redirect accordingly
    if (tenantInfo?.user) {
      const { role, tenantId, status } = tenantInfo.user;
      console.log('[AdminLayout] User role:', role, 'tenantId:', tenantId, 'status:', status);
      
      // Redirect pending users (but not superadmin users)
      if (!tenantId && status === 'pending' && role !== 'superadmin' && pathname !== '/pending-approval') {
        console.log('[AdminLayout] Redirecting pending user to approval page');
        router.push('/pending-approval');
        return;
      }
      
      // Redirect regular users
      if (role === 'user' && tenantInfo.user.organizationRole !== 'admin' && tenantInfo.user.organizationRole !== 'owner' && pathname !== '/dashboard') {
        console.log('[AdminLayout] Redirecting regular user to dashboard');
        router.push('/dashboard');
        return;
      }
    }
  }, [tenantInfo, router, loading, pathname]);

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
      router.push('/signin');
    } catch (error) {
      console.error('Logout failed:', error);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  // If no user is authenticated, redirect to signin
  if (!tenantInfo?.user) {
    router.push('/signin');
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-600">Redirecting to sign in...</p>
        </div>
      </div>
    );
  }

  const isSuperAdmin = tenantInfo?.user?.role === 'superadmin';
  const isOrgAdmin = tenantInfo?.user?.organizationRole === 'admin' || tenantInfo?.user?.organizationRole === 'owner';

  // Superadmin navigation
  const superAdminNav = [
    {
      name: 'System Dashboard',
      href: '/admin/system',
      icon: Home,
      current: pathname === '/admin/system'
    },
    {
      name: 'Organizations',
      href: '/admin/system/organizations',
      icon: Building2,
      current: pathname.startsWith('/admin/system/organizations')
    },
    {
      name: 'Users',
      href: '/admin/system/users',
      icon: Users,
      current: pathname.startsWith('/admin/system/users')
    },
    {
      name: 'Audit Logs',
      href: '/admin/system/audit-logs',
      icon: FileText,
      current: pathname.startsWith('/admin/system/audit-logs')
    }
  ];

  // Organization admin navigation
  const orgAdminNav = [
    {
      name: 'Organization Dashboard',
      href: '/admin/organization',
      icon: Home,
      current: pathname === '/admin/organization'
    },
    {
      name: 'Users',
      href: '/admin/organization/users',
      icon: Users,
      current: pathname.startsWith('/admin/organization/users')
    },
    {
      name: 'Settings',
      href: '/admin/organization/settings',
      icon: Settings,
      current: pathname.startsWith('/admin/organization/settings')
    },
    {
      name: 'Activity',
      href: '/admin/organization/activity',
      icon: Activity,
      current: pathname.startsWith('/admin/organization/activity')
    }
  ];

  const navigation = isSuperAdmin ? superAdminNav : orgAdminNav;

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <Link href="/dashboard" className="flex items-center">
                <Building2 className="h-8 w-8 text-blue-600" />
                <span className="ml-2 text-xl font-bold text-gray-900">
                  {isSuperAdmin ? 'System Admin' : 'Organization Admin'}
                </span>
                  </Link>
          </div>
            
            <div className="flex items-center space-x-4">
              {tenantInfo?.organization && (
                <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
                  {tenantInfo.organization.name}
                </Badge>
              )}
              
              <div className="flex items-center space-x-2">
                <UserCheck className="h-4 w-4 text-gray-400" />
                <span className="text-sm text-gray-700">
                  {tenantInfo?.user?.firstName} {tenantInfo?.user?.lastName}
                </span>
          </div>

              <Button variant="outline" size="sm" onClick={handleLogout}>
                <LogOut className="h-4 w-4 mr-2" />
                Logout
              </Button>
              </div>
            </div>
          </div>
        </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="flex">
          {/* Sidebar */}
          <div className="w-64 flex-shrink-0">
            <nav className="space-y-1">
                  {navigation.map((item) => {
                const Icon = item.icon;
                    return (
                      <Link
                        key={item.name}
                        href={item.href}
                    className={`${
                      item.current
                        ? 'bg-blue-50 border-blue-500 text-blue-700'
                        : 'border-transparent text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                    } group flex items-center px-3 py-2 text-sm font-medium border-l-4 transition-colors`}
                  >
                    <Icon
                      className={`${
                        item.current ? 'text-blue-500' : 'text-gray-400 group-hover:text-gray-500'
                      } mr-3 h-5 w-5`}
                    />
                        {item.name}
                      </Link>
                    );
                  })}
                </nav>
            </div>

      {/* Main content */}
          <div className="flex-1 ml-8">
            {children}
                </div>
              </div>
      </div>
    </div>
  );
} 
