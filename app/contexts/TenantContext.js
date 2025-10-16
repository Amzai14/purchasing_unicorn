'use client';

import { createContext, useContext, useEffect, useState } from 'react';
import { useSession } from 'next-auth/react';

const TenantContext = createContext();

export function TenantProvider({ children }) {
  const { data: session, status } = useSession();
  const [tenantInfo, setTenantInfo] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Fetch organization data when session changes
    const fetchTenantInfo = async () => {
      if (status === 'loading') {
        return; // Still loading session
      }

      if (!session?.user) {
        setTenantInfo(null);
        setLoading(false);
        return;
      }

      try {
        let organization = null;
        
        // If user has a tenantId, fetch organization data
        if (session.user.tenantId) {
          try {
            const orgResponse = await fetch(`/api/organizations/by-tenant/${session.user.tenantId}`);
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
          tenantId: session.user.tenantId,
          organizationRole: session.user.organizationRole,
          user: session.user,
          organization: organization
        });
        
        setTenantInfo({
          tenantId: session.user.tenantId,
          organizationRole: session.user.organizationRole,
          user: session.user,
          organization: organization
        });
      } catch (error) {
        console.error('Failed to fetch tenant info:', error);
        setTenantInfo(null);
      } finally {
        setLoading(false);
      }
    };

    fetchTenantInfo();
  }, [session, status]);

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
