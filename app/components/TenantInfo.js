'use client';

import { useTenant } from '@/contexts/TenantContext';
import { Building2, User, Shield } from 'lucide-react';

export default function TenantInfo() {
  const { tenantInfo, loading } = useTenant();

  if (loading) {
    return (
      <div className="bg-white rounded-lg border border-gray-200 p-4 shadow-sm">
        <div className="animate-pulse">
          <div className="h-4 bg-gray-200 rounded w-1/4 mb-2"></div>
          <div className="h-3 bg-gray-200 rounded w-1/2"></div>
        </div>
      </div>
    );
  }

  if (!tenantInfo) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-4">
        <div className="flex items-center">
          <Shield className="h-5 w-5 text-red-500 mr-2" />
          <div>
            <h3 className="text-sm font-medium text-red-800">No Tenant Context</h3>
            <p className="text-sm text-red-600">Please log in to view tenant information</p>
          </div>
        </div>
      </div>
    );
  }

  // Check if user has no organization assigned
  if (!tenantInfo.tenantId) {
    // Show different UI for superadmin users
    if (tenantInfo.user?.role === 'superadmin') {
      return (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <div className="flex items-center">
            <Shield className="h-5 w-5 text-blue-500 mr-2" />
            <div>
              <h3 className="text-sm font-medium text-blue-800">System Administrator</h3>
              <p className="text-sm text-blue-600">
                You have system-wide access to all organizations and users.
              </p>
            </div>
          </div>
        </div>
      );
    }
    
    return (
      <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
        <div className="flex items-center">
          <Shield className="h-5 w-5 text-yellow-500 mr-2" />
          <div>
            <h3 className="text-sm font-medium text-yellow-800">Pending Organization Assignment</h3>
            <p className="text-sm text-yellow-600">
              You are not assigned to any organization yet. Please contact your administrator.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg border border-gray-200 p-4 shadow-sm">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className="flex-shrink-0">
            <Building2 className="h-6 w-6 text-blue-600" />
          </div>
          <div>
            <h3 className="text-sm font-medium text-gray-900">Current Organization</h3>
            <p className="text-sm text-gray-500">Tenant ID: {tenantInfo.tenantId}</p>
          </div>
        </div>
        <div className="flex items-center space-x-2">
          <User className="h-4 w-4 text-gray-400" />
          <span className="text-xs text-gray-500 capitalize">
            {tenantInfo.organizationRole}
          </span>
        </div>
      </div>
      
      {tenantInfo.user && (
        <div className="mt-3 pt-3 border-t border-gray-100">
          <div className="flex items-center justify-between text-xs text-gray-500">
            <span>User: {tenantInfo.user.firstName} {tenantInfo.user.lastName}</span>
            <span>Role: {tenantInfo.user.role}</span>
          </div>
        </div>
      )}
    </div>
  );
}
