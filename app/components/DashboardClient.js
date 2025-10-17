'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { 
  HomeIcon,
  DesktopIcon,
  PersonIcon,
  LightningBoltIcon,
  ArchiveIcon,
  FileTextIcon,
  PlusIcon,
  Component1Icon
} from '@radix-ui/react-icons';
import EnterpriseTile from './EnterpriseTile';

const iconMap = {
  'achats-generaux': HomeIcon,
  'achats-it-telecoms': DesktopIcon,
  'ressources-humaines-formation': PersonIcon,
  'marketing-communication': LightningBoltIcon,
  'logistique-transport': ArchiveIcon,
  'prestations-intellectuelles-experts': FileTextIcon,
};

export default function DashboardClient({ user, tenantInfo, initialFamilles = [] }) {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [famillesAchat, setFamillesAchat] = useState(initialFamilles);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (status !== "authenticated") return;
    if (!session?.user?.tenantId && user?.role !== 'superadmin') return;
    
    const fetchFamilles = async () => {
      try {
        setIsLoading(true);
        const response = await fetch('/api/familles-achat');
        if (!response.ok) {
          throw new Error('Network response was not ok');
        }
        const familles = await response.json();
        setFamillesAchat(familles);
      } catch (err) {
        setError('Failed to load procurement categories.');
        console.error(err);
      } finally {
        setIsLoading(false);
      }
    };
    
    // Only fetch familles if user is not superadmin or has a tenantId
    if (user?.role !== 'superadmin' || tenantInfo?.tenantId) {
      if (initialFamilles.length === 0) {
        fetchFamilles();
      }
    }
  }, [status, session?.user?.tenantId, user, tenantInfo, initialFamilles]);

  const handleCardClick = (familleSlug) => {
    router.push(`/familles-achat/${familleSlug}`);
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white">
      <div className="mx-auto max-w-7xl px-6 py-12 lg:px-8 lg:py-16">
        {/* Header Section */}
        <div className="mb-16">
          <div className="flex items-center justify-between">
            <div className="flex-1">
              <h1 className="text-4xl font-semibold tracking-tight text-slate-900 sm:text-5xl">
                Procurement Categories
              </h1>
              <p className="mt-4 text-lg text-slate-600 max-w-3xl">
                Explore procurement categories to access domain-specific intelligence
              </p>
            </div>
            <div className="flex items-center space-x-4">
              <button
                onClick={() => router.push('/test-tenant')}
                className="inline-flex items-center gap-2 rounded-md bg-purple-600 px-4 py-2.5 text-sm font-medium text-white shadow-sm transition-all hover:bg-purple-700 hover:shadow-md focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-offset-2"
              >
                Test Tenant
              </button>
              <button
                onClick={() => router.push('/organizations')}
                className="inline-flex items-center gap-2 rounded-md bg-gray-600 px-4 py-2.5 text-sm font-medium text-white shadow-sm transition-all hover:bg-gray-700 hover:shadow-md focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-offset-2"
              >
                Organizations
              </button>
              {user?.role === 'superadmin' && (
                <>
                  <button
                    onClick={() => router.push('/admin/system/organizations')}
                    className="inline-flex items-center gap-2 rounded-md bg-red-600 px-4 py-2.5 text-sm font-medium text-white shadow-sm transition-all hover:bg-red-700 hover:shadow-md focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2"
                  >
                    System Admin
                  </button>
                  <button
                    onClick={() => router.push('/admin/system/users')}
                    className="inline-flex items-center gap-2 rounded-md bg-orange-600 px-4 py-2.5 text-sm font-medium text-white shadow-sm transition-all hover:bg-orange-700 hover:shadow-md focus:outline-none focus:ring-2 focus:ring-orange-500 focus:ring-offset-2"
                  >
                    Manage Users
                  </button>
                </>
              )}
              <button
                onClick={() => router.push('/familles-achat/create')}
                className="inline-flex items-center gap-2 rounded-md bg-blue-600 px-4 py-2.5 text-sm font-medium text-white shadow-sm transition-all hover:bg-blue-700 hover:shadow-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
              >
                <PlusIcon className="h-4 w-4" />
                Add Category
              </button>
            </div>
          </div>
          
          <div className="mt-8 h-px bg-gradient-to-r from-slate-200 via-slate-300 to-slate-200" />
        </div>

        {/* Loading State */}
        {isLoading && (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[...Array(6)].map((_, i) => (
              <div
                key={i}
                className="animate-pulse rounded-lg border border-slate-200 bg-white p-6 shadow-sm"
              >
                <div className="flex items-center gap-4">
                  <div className="h-12 w-12 rounded-lg bg-slate-200" />
                  <div className="h-5 w-32 rounded bg-slate-200" />
                </div>
                <div className="mt-4 space-y-2">
                  <div className="h-4 w-full rounded bg-slate-200" />
                  <div className="h-4 w-3/4 rounded bg-slate-200" />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Error State */}
        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 p-4">
            <p className="text-sm text-red-800">{error}</p>
          </div>
        )}

        {/* Superadmin Message */}
        {!isLoading && !error && user?.role === 'superadmin' && !tenantInfo?.tenantId && famillesAchat.length === 0 && (
          <div className="text-center py-12">
            <div className="mx-auto max-w-md">
              <div className="rounded-lg border border-blue-200 bg-blue-50 p-6">
                <h3 className="text-lg font-medium text-blue-900 mb-2">System Administrator Dashboard</h3>
                <p className="text-blue-700 mb-4">
                  As a system administrator, you have access to all organizations and users. 
                  Use the buttons above to manage the system.
                </p>
                <div className="flex flex-col sm:flex-row gap-3 justify-center">
                  <button
                    onClick={() => router.push('/admin/system/organizations')}
                    className="inline-flex items-center gap-2 rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
                  >
                    Manage Organizations
                  </button>
                  <button
                    onClick={() => router.push('/admin/system/users')}
                    className="inline-flex items-center gap-2 rounded-md bg-green-600 px-4 py-2 text-sm font-medium text-white hover:bg-green-700"
                  >
                    Manage Users
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Category Grid */}
        {!isLoading && !error && famillesAchat.length > 0 && (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {famillesAchat.map((famille) => {
              const IconComponent = iconMap[famille.slug] || Component1Icon;
              return (
                <EnterpriseTile
                  key={famille.slug}
                  icon={<IconComponent className="h-5 w-5 text-[--color-muted]" />}
                  title={famille.title}
                  description={famille.description}
                  hrefText="Explore"
                  onClick={() => handleCardClick(famille.slug)}
                />
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
