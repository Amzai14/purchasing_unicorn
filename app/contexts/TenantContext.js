'use client';

import { createContext, useContext, useEffect, useState } from 'react';
import { useSession } from 'next-auth/react';

const TenantContext = createContext();

export function TenantProvider({ children }) {
  const { data: session, status } = useSession();
  const [tenantInfo, setTenantInfo] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Wait for session resolution before attempting tenant lookup
    if (status === 'loading') {
      return;
    }

    const user = session?.user;

    if (!user) {
      setTenantInfo(null);
      setLoading(false);
      return;
    }

    let isCurrent = true;

    async function resolveTenantContext() {
      setLoading(true);
      let organization = null;
      let organizationError = null;

      if (user.tenantId) {
        try {
          const orgResponse = await fetch(`/api/organizations/by-tenant/${user.tenantId}?allowMissing=1`);

          if (orgResponse.ok) {
            const orgData = await orgResponse.json();
            if (orgData.success) {
              organization = orgData.data;
            } else if (orgData.error === 'Organization not found') {
              organizationError = 'not_found';
            } else if (orgData.error) {
              organizationError = 'unknown_error';
              console.error('Failed to fetch organization:', orgData.error);
            }
          } else {
            organizationError = 'unknown_error';
            console.error('Failed to fetch organization:', await orgResponse.text());
          }
        } catch (orgError) {
          organizationError = 'network_error';
          console.error('Failed to fetch organization:', orgError);
        }
      }

      if (!isCurrent) {
        return;
      }

      const nextTenantInfo = {
        tenantId: user.tenantId,
        organizationRole: user.organizationRole,
        user,
        organization,
        organizationError,
      };

      console.log('[TenantContext] Setting tenant info:', nextTenantInfo);
      setTenantInfo(nextTenantInfo);
      setLoading(false);
    }

    resolveTenantContext();

    return () => {
      isCurrent = false;
    };
  }, [
    status,
    session?.user?.tenantId,
    session?.user?.organizationRole,
    session?.user?.id,
    session?.user?._id,
  ]);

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
