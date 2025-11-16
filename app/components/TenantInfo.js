'use client';

import { useTenant } from '@/contexts/TenantContext';
import { Building2, User, Shield } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

export default function TenantInfo({ className = '' }) {
  const { tenantInfo, loading } = useTenant();

  if (loading) {
    return (
      <Card className={cn('flex h-full w-full flex-col p-4', className)}>
        <CardContent className="flex flex-1 flex-col justify-center gap-2 p-0">
          <div className="space-y-2">
            <Skeleton className="h-4 w-1/4" />
            <Skeleton className="h-3 w-1/2" />
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!tenantInfo) {
    return (
      <div className={cn('flex h-full w-full items-center justify-center', className)}>
        <Alert variant="destructive" className="w-full">
          <Shield className="h-4 w-4" />
          <AlertDescription>
            <div>
              <h3 className="text-sm font-medium">No Tenant Context</h3>
              <p className="text-sm">Please log in to view tenant information</p>
            </div>
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  // Check if user has no organization assigned
  if (!tenantInfo.tenantId) {
    // Show different UI for superadmin users
    if (tenantInfo.user?.role === 'superadmin') {
      return (
        <div className={cn('flex h-full w-full items-center justify-center', className)}>
          <Alert className="w-full">
            <Shield className="h-4 w-4" />
            <AlertDescription>
              <div>
                <h3 className="text-sm font-medium">System Administrator</h3>
                <p className="text-sm">
                  You have system-wide access to all organizations and users.
                </p>
              </div>
            </AlertDescription>
          </Alert>
        </div>
      );
    }
    
    return (
      <div className={cn('flex h-full w-full items-center justify-center', className)}>
        <Alert variant="default" className="w-full">
          <Shield className="h-4 w-4" />
          <AlertDescription>
            <div>
              <h3 className="text-sm font-medium">Pending Organization Assignment</h3>
              <p className="text-sm">
                You are not assigned to any organization yet. Please contact your administrator.
              </p>
            </div>
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  if (tenantInfo.organizationError === 'not_found') {
    return (
      <div className={cn('flex h-full w-full items-center justify-center', className)}>
        <Alert variant="default" className="w-full">
          <Shield className="h-4 w-4" />
          <AlertDescription>
            <div>
              <h3 className="text-sm font-medium">Organization Missing</h3>
              <p className="text-sm">
                We could not find the organization linked to your account
                ({tenantInfo.tenantId}). Please contact an administrator to get it restored.
              </p>
            </div>
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <Card className={cn('flex h-full w-full flex-col p-4', className)}>
      <CardContent className="flex flex-1 flex-col justify-between p-0">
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
            <Badge variant="secondary" className="text-xs capitalize">
              {tenantInfo.organizationRole}
            </Badge>
          </div>
        </div>
        
        {tenantInfo.user && (
          <div className="mt-3 pt-3 border-t border-gray-100">
            <div className="flex items-center justify-between text-xs text-gray-500">
              <div className="flex items-center space-x-2">
                <Avatar className="h-6 w-6">
                  <AvatarFallback className="text-xs">
                    {tenantInfo.user.firstName?.[0]}{tenantInfo.user.lastName?.[0]}
                  </AvatarFallback>
                </Avatar>
                <span>User: {tenantInfo.user.firstName} {tenantInfo.user.lastName}</span>
              </div>
              <Badge variant="outline" className="text-xs">
                {tenantInfo.user.role}
              </Badge>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
