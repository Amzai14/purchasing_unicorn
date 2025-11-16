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
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Skeleton } from '@/components/ui/skeleton';
import { Separator } from '@/components/ui/separator';
import { Empty } from '@/components/ui/empty';
import { AspectRatio } from '@/components/ui/aspect-ratio';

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
      <div className="flex w-full flex-col gap-10 py-10">
        {/* Header Section */}
        <AspectRatio ratio={21 / 9} className="mb-16 w-full rounded-3xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <Card className="flex h-full w-full flex-col overflow-hidden border-none bg-transparent shadow-none">
            <CardHeader className="flex-none">
              <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex-1">
                  <CardTitle className="text-4xl font-semibold tracking-tight text-slate-900 dark:text-slate-50 sm:text-5xl">
                    Procurement Categories
                  </CardTitle>
                  <p className="mt-4 max-w-3xl text-lg text-slate-600 dark:text-slate-300">
                    Explore procurement categories to access domain-specific intelligence
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <Button
                    onClick={() => router.push('/test-tenant')}
                    variant="outline"
                    className="bg-purple-600 text-white hover:bg-purple-700"
                  >
                    Test Tenant
                  </Button>
                  <Button
                    onClick={() => router.push('/organizations')}
                    variant="outline"
                    className="bg-gray-600 text-white hover:bg-gray-700"
                  >
                    Organizations
                  </Button>
                  {user?.role === 'superadmin' && (
                    <>
                      <Button
                        onClick={() => router.push('/admin/system/organizations')}
                        variant="outline"
                        className="bg-red-600 text-white hover:bg-red-700"
                      >
                        System Admin
                      </Button>
                      <Button
                        onClick={() => router.push('/admin/system/users')}
                        variant="outline"
                        className="bg-orange-600 text-white hover:bg-orange-700"
                      >
                        Manage Users
                      </Button>
                    </>
                  )}
                  <Button
                    onClick={() => router.push('/familles-achat/create')}
                    className="bg-blue-600 text-white hover:bg-blue-700"
                  >
                    <PlusIcon className="mr-2 h-4 w-4" />
                    Add Category
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent className="flex flex-1 flex-col justify-end">
              <Separator className="mt-4" />
            </CardContent>
          </Card>
        </AspectRatio>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          <AspectRatio ratio={16 / 9} className="rounded-3xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="flex h-full w-full flex-col justify-between rounded-3xl p-6">
              <div className="text-sm font-medium text-slate-500 dark:text-slate-300">
                Active Categories
              </div>
              <div className="text-3xl font-semibold text-slate-900 dark:text-slate-50">
                {famillesAchat.length}
              </div>
              <p className="text-xs text-slate-400 dark:text-slate-500">
                Monitored procurement domains across your organization.
              </p>
            </div>
          </AspectRatio>
          <AspectRatio ratio={16 / 9} className="rounded-3xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="flex h-full w-full flex-col justify-between rounded-3xl p-6">
              <div className="text-sm font-medium text-slate-500 dark:text-slate-300">
                Organization Context
              </div>
              <div className="text-3xl font-semibold text-slate-900 dark:text-slate-50">
                {tenantInfo?.tenantId ? tenantInfo.tenantId : 'N/A'}
              </div>
              <p className="text-xs text-slate-400 dark:text-slate-500">
                Tenant identifier currently in scope for analytics.
              </p>
            </div>
          </AspectRatio>
          <AspectRatio ratio={16 / 9} className="rounded-3xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="flex h-full w-full flex-col justify-between rounded-3xl p-6">
              <div className="text-sm font-medium text-slate-500 dark:text-slate-300">
                Executive Actions
              </div>
              <div className="text-3xl font-semibold text-slate-900 dark:text-slate-50">
                {user?.role === 'superadmin' ? 4 : 3}
              </div>
              <p className="text-xs text-slate-400 dark:text-slate-500">
                Quick-start workflows available from the dashboard today.
              </p>
            </div>
          </AspectRatio>
        </div>

        {/* Loading State */}
        {isLoading && (
          <div className="grid w-full grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[...Array(6)].map((_, i) => (
              <Card key={i} className="p-6">
                <CardContent className="p-0">
                  <div className="flex items-center gap-4">
                    <Skeleton className="h-12 w-12 rounded-lg" />
                    <Skeleton className="h-5 w-32" />
                  </div>
                  <div className="mt-4 space-y-2">
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-4 w-3/4" />
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* Error State */}
        {error && (
          <Alert variant="destructive" className="w-full">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {/* Superadmin Message */}
        {!isLoading && !error && user?.role === 'superadmin' && !tenantInfo?.tenantId && famillesAchat.length === 0 && (
          <Card className="w-full py-12 text-center">
            <CardContent>
              <div className="mx-auto max-w-md">
                <Alert>
                  <AlertDescription>
                    <h3 className="text-lg font-medium text-blue-900 mb-2">System Administrator Dashboard</h3>
                    <p className="text-blue-700 mb-4">
                      As a system administrator, you have access to all organizations and users. 
                      Use the buttons above to manage the system.
                    </p>
                    <div className="flex flex-col sm:flex-row gap-3 justify-center">
                      <Button
                        onClick={() => router.push('/admin/system/organizations')}
                        className="bg-blue-600 text-white hover:bg-blue-700"
                      >
                        Manage Organizations
                      </Button>
                      <Button
                        onClick={() => router.push('/admin/system/users')}
                        className="bg-green-600 text-white hover:bg-green-700"
                      >
                        Manage Users
                      </Button>
                    </div>
                  </AlertDescription>
                </Alert>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Category Grid */}
        {!isLoading && !error && famillesAchat.length > 0 && (
          <div className="grid w-full grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {famillesAchat.map((famille) => {
              const IconComponent = iconMap[famille.slug] || Component1Icon;
              return (
                <EnterpriseTile
                  key={famille.slug}
                  icon={<IconComponent className="h-5 w-5 text-slate-500" />}
                  title={famille.title}
                  description={famille.description}
                  hrefText="Explore"
                  onClick={() => handleCardClick(famille.slug)}
                />
              );
            })}
          </div>
        )}

        {/* Empty State */}
        {!isLoading && !error && famillesAchat.length === 0 && user?.role !== 'superadmin' && (
          <Empty
            className="w-full"
            title="No procurement categories found"
            description="Create your first procurement category to get started."
            action={
              <Button onClick={() => router.push('/familles-achat/create')}>
                <PlusIcon className="h-4 w-4 mr-2" />
                Create Category
              </Button>
            }
          />
        )}
      </div>
    </div>
  );
}
