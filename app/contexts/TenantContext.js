'use client';

import { createContext, useContext, useEffect, useState } from 'react';

const TenantContext = createContext();

export function TenantProvider({ children }) {
  const [tenantInfo, setTenantInfo] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Fetch current user and tenant info
    const fetchTenantInfo = async () => {
      try {
        const response = await fetch('/api/auth/me');
        if (response.ok) {
          const data = await response.json();
          if (data.success && data.user) {
            let organization = null;
            
            // If user has a tenantId, fetch organization data
            if (data.user.tenantId) {
              try {
                const orgResponse = await fetch(`/api/organizations/by-tenant/${data.user.tenantId}`);
                if (orgResponse.ok) {
                  const orgData = await orgResponse.json();
                  if (orgData.success) {
                    organization = orgData.data;
                  }
                }
              } catch (orgError) {
                console.error('Failed to fetch organization:', orgError);
              }
            }
            
            console.log('[TenantContext] Setting tenant info:', {
              tenantId: data.user.tenantId,
              organizationRole: data.user.organizationRole,
              user: data.user,
              organization: organization
            });
            
            setTenantInfo({
              tenantId: data.user.tenantId,
              organizationRole: data.user.organizationRole,
              user: data.user,
              organization: organization
            });
          } else {
            // User not authenticated
            setTenantInfo(null);
          }
        } else {
          // User not authenticated
          setTenantInfo(null);
        }
      } catch (error) {
        console.error('Failed to fetch tenant info:', error);
        // Don't set tenantInfo to null immediately on error - might be a temporary network issue
        // Only set to null if it's a clear authentication error
        if (error.message?.includes('401') || error.message?.includes('Unauthorized')) {
          setTenantInfo(null);
        }
        // For other errors, keep the current tenantInfo if it exists
      } finally {
        setLoading(false);
      }
    };

    fetchTenantInfo();
  }, []);

  return (
    <TenantContext.Provider value={{ tenantInfo, loading, setTenantInfo }}>
      {children}
    </TenantContext.Provider>
  );
}

export function useTenant() {
  const context = useContext(TenantContext);
  if (!context) {
    throw new Error('useTenant must be used within a TenantProvider');
  }
  return context;
}
