'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useTenant } from '@/contexts/TenantContext';

export default function AdminPage() {
  const router = useRouter();
  const { tenantInfo } = useTenant();

  useEffect(() => {
    if (tenantInfo?.user) {
      const { role, tenantId, status, organizationRole } = tenantInfo.user;
      
      // Redirect pending users
      if (!tenantId && status === 'pending') {
        router.push('/pending-approval');
        return;
      }
      
      // Redirect superadmin to system dashboard
      if (role === 'superadmin') {
        router.push('/admin/system');
        return;
      }
      
      // Redirect organization admin/owner to organization dashboard
      if (organizationRole === 'admin' || organizationRole === 'owner') {
        router.push('/admin/organization');
        return;
      }
      
      // Redirect regular users to main dashboard
      router.push('/dashboard');
    }
  }, [tenantInfo, router]);

  // Show loading while redirecting
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      <div className="text-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600 mx-auto mb-4"></div>
        <p className="text-gray-600">Redirecting to appropriate dashboard...</p>
      </div>
    </div>
  );
}
