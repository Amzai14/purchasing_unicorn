'use client';

import { useEffect, useMemo, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import Link from 'next/link';

import {
  HomeIcon,
  ActivityLogIcon,
  BookmarkIcon,
  ArchiveIcon,
  MagnifyingGlassIcon,
  BellIcon,
  QuestionMarkCircledIcon,
  GearIcon,
  PlusIcon,
  LightningBoltIcon,
  PersonIcon,
  HamburgerMenuIcon,
} from '@radix-ui/react-icons';
import { Building2, ShieldCheck, LayoutDashboard, Users2, Settings2, BarChart3 } from 'lucide-react';

import { cn } from '../lib/utils';
import { useSession, signOut } from 'next-auth/react';
import { usePremiumAuth } from './PremiumAuthGuard';
import { InstantLink } from './InstantNavigation';
import CommandPalette from './CommandPalette';
import Drawer from './mobile/Drawer';
import BottomBar from './mobile/BottomBar';
import { Button } from './ui/button';
import NotificationDropdown from './NotificationDropdown';
import { Badge } from './ui/badge';
import { Tooltip, TooltipContent, TooltipTrigger } from './ui/tooltip';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from './ui/dropdown-menu';
import {
  Breadcrumb,
  BreadcrumbList,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from './ui/breadcrumb';
import SidebarSkeleton from './SidebarSkeleton';

const PRIMARY_NAVIGATION = [
  { name: 'Executive Dashboard', href: '/dashboard', icon: HomeIcon },
  { name: 'Intelligence Sources', href: '/feeds', icon: ActivityLogIcon },
  { name: 'Collections', href: '/collections', icon: ArchiveIcon },
  { name: 'Global Search', href: '/search', icon: MagnifyingGlassIcon },
  { name: 'Bookmarks', href: '/bookmarks', icon: BookmarkIcon },
];

const SUPERADMIN_NAVIGATION = [
  { name: 'System Dashboard', href: '/admin/system', icon: LayoutDashboard },
  { name: 'Analytics', href: '/admin/analytics', icon: BarChart3 },
  { name: 'Organizations', href: '/admin/system/organizations', icon: Building2 },
  { name: 'Users', href: '/admin/system/users', icon: Users2 },
  { name: 'Audit Logs', href: '/admin/system/audit-logs', icon: ShieldCheck },
];

const ORG_ADMIN_NAVIGATION = [
  { name: 'Organization', href: '/admin/organization', icon: LayoutDashboard },
  { name: 'Team Members', href: '/organizations/team', icon: Users2 },
  { name: 'Billing', href: '/organizations/billing', icon: Settings2 },
  { name: 'Settings', href: '/admin/organization/settings', icon: Settings2 },
  { name: 'Activity', href: '/admin/organization/activity', icon: ShieldCheck },
];

const LABEL_OVERRIDES = {
  dashboard: 'Executive Dashboard',
  feeds: 'Intelligence Sources',
  add: 'Add',
  collections: 'Collections',
  bookmarks: 'Bookmarks',
  search: 'Global Search',
  admin: 'Admin',
  signin: 'Connexion',
  signup: 'Inscription',
  'familles-achat': 'Categories',
};

const BRAND_TAGLINES = [
  'Procurement intelligence',
  'Signal to insight in seconds',
  'Enterprise-grade AI sourcing',
];

function formatSegment(segment) {
  if (!segment) return '';
  return segment
    .split('-')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

function buildBreadcrumbs(pathname) {
  if (!pathname || pathname === '/') {
    return [];
  }

  const segments = pathname.split('/').filter(Boolean);
  const crumbs = [];
  let href = '';

  segments.forEach((segment, index) => {
    href += `/${segment}`;
    const key = segment.toLowerCase();
    const isLast = index === segments.length - 1;
    const label = LABEL_OVERRIDES[key] || formatSegment(segment);

    crumbs.push({
      label,
      href: isLast ? undefined : href,
    });
  });

  return crumbs;
}

function openCommandPalette() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event('open-command-palette'));
  }
}

export default function PremiumShell({ children }) {
  const pathname = usePathname();
  const router = useRouter();
  const { data: session } = useSession();
  const user = session?.user;
  const { shouldShowContent } = usePremiumAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  const breadcrumbs = useMemo(() => buildBreadcrumbs(pathname), [pathname]);
  const workspaceName = user?.enterprise || 'Global Procurement';
  const userInitials = useMemo(() => {
    if (!user?.firstName && !user?.lastName) return 'U';
    const first = user.firstName || '';
    const second = user.lastName || '';
    if (second) {
      return `${first.charAt(0)}${second.charAt(0)}`.toUpperCase();
    }
    return first.charAt(0).toUpperCase();
  }, [user?.firstName, user?.lastName]);

  const taglineIndex = useMemo(() => {
    if (!user?.firstName) return 0;
    return user.firstName.length % BRAND_TAGLINES.length;
  }, [user?.firstName]);

  const isAuthPage = pathname === '/signin' || pathname === '/signup';
  const isHomePage = pathname === '/';
  const displayChrome = shouldShowContent && !isAuthPage && !(isHomePage && !shouldShowContent);

  // For landing page when logged out, show clean layout without sidebar structure
  if (isHomePage && !shouldShowContent) {
    return (
      <div className="min-h-screen bg-background text-foreground">
        <main className="flex-1">{children}</main>
      </div>
    );
  }

  // For auth pages, show minimal layout
  if (isAuthPage) {
    return (
      <div className="min-h-screen bg-background text-foreground">
        <main className="flex-1">{children}</main>
      </div>
    );
  }

  // For other pages when not authenticated, show skeleton layout
  if (!displayChrome) {
    return (
      <div className="min-h-screen grid bg-brand-background text-foreground lg:grid-cols-[280px_minmax(0,1fr)]">
        <SidebarSkeleton />
        <div className="flex min-h-screen flex-col">
          <header className="h-16 border-b border-border bg-white/80" />
          <main className="flex-1 bg-background/50">{children}</main>
        </div>
      </div>
    );
  }

  const renderNavItem = (item) => {
    const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`);
    const Icon = item.icon;
    return (
      <InstantLink
        key={item.href}
        href={item.href}
        className={cn(
          'group flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-all duration-200',
          isActive ? 'bg-white/10 text-white shadow-sm' : 'text-slate-300 hover:bg-white/5 hover:text-white'
        )}
      >
        <span
          className={cn(
            'flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-white/10 transition',
            isActive ? 'bg-white text-slate-900' : 'bg-white/5'
          )}
        >
          <Icon className={cn('h-4 w-4', isActive ? 'text-slate-900' : 'text-slate-200')} />
        </span>
        <span className="font-medium tracking-tight">{item.name}</span>
        {item.badge && (
          <Badge className="ml-auto bg-white/15 text-white">{item.badge}</Badge>
        )}
      </InstantLink>
    );
  };

  const handleLogout = async () => {
    try {
      await signOut({ callbackUrl: '/signin' });
    } catch (error) {
      console.error('Erreur lors de la déconnexion:', error);
    }
  };

  const sidebarContent = (
    <div className="flex h-full flex-col bg-gradient-to-b from-slate-950 to-slate-900 text-slate-100">
      <div className="flex h-16 items-center border-b border-white/10 px-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-indigo-500">
            <LightningBoltIcon className="h-5 w-5 text-white" />
          </div>
          <div className="flex flex-col">
            <span className="font-display text-lg font-semibold leading-tight">AchatNews</span>
            <span className="text-xs uppercase tracking-[0.3em] text-white/60">Executive</span>
          </div>
        </div>
      </div>
      <div className="flex-1 overflow-y-auto px-4 py-6 space-y-8">
        <div>
          <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-white/50">Navigation</p>
          <nav className="space-y-1">
            {PRIMARY_NAVIGATION.map(renderNavItem)}
          </nav>
        </div>
        <div>
          <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-white/50">Admin</p>
          <nav className="space-y-1">
            {(() => {
              // Show admin navigation based on user role
              if (user?.role === 'superadmin') {
                return SUPERADMIN_NAVIGATION.map(renderNavItem);
              } else if (user?.organizationRole === 'admin' || user?.organizationRole === 'owner') {
                return ORG_ADMIN_NAVIGATION.map(renderNavItem);
              }
              return null; // No admin navigation for regular users
            })()}
          </nav>
        </div>
      </div>
      <div className="border-t border-white/10 p-4 space-y-3">
        <div>
          <p className="text-xs uppercase tracking-[0.3em] text-white/60">Workspace</p>
          <p className="text-sm font-medium text-white">{workspaceName}</p>
        </div>
        <p className="text-xs text-white/60">{BRAND_TAGLINES[taglineIndex]}</p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen grid bg-brand-background text-foreground lg:grid-cols-[280px_minmax(0,1fr)]">
      <aside className="hidden lg:block border-r border-border/60">
        {sidebarContent}
      </aside>
      <div className="flex min-h-screen flex-col">
        <Drawer open={mobileMenuOpen} onClose={() => setMobileMenuOpen(false)} />
        <header className="flex h-16 shrink-0 items-center gap-3 border-b border-border bg-white/80 px-4 backdrop-blur supports-[backdrop-filter]:bg-white/60">
          <div className="flex items-center gap-2">
            <button
              type="button"
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-border/60 text-muted-foreground transition hover:text-foreground lg:hidden"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open menu"
            >
              <HamburgerMenuIcon className="h-5 w-5" />
            </button>
            <div className="hidden flex-1 flex-col gap-1 md:flex">
              {breadcrumbs.length > 0 ? (
                <Breadcrumb>
                  <BreadcrumbList>
                    <BreadcrumbItem>
                      <BreadcrumbLink href="/dashboard">Overview</BreadcrumbLink>
                    </BreadcrumbItem>
                    {breadcrumbs.map((crumb, index) => (
                      <BreadcrumbItem key={`${crumb.label}-${index}`}>
                        <BreadcrumbSeparator />
                        {crumb.href ? (
                          <BreadcrumbLink href={crumb.href}>{crumb.label}</BreadcrumbLink>
                        ) : (
                          <BreadcrumbPage>{crumb.label}</BreadcrumbPage>
                        )}
                      </BreadcrumbItem>
                    ))}
                  </BreadcrumbList>
                </Breadcrumb>
              ) : (
                <span className="text-sm text-muted-foreground">Executive control tower</span>
              )}
              <span className="text-xs uppercase tracking-[0.18em] text-muted-foreground">
                Signal • Insight • Action
              </span>
            </div>
          </div>
          <div className="flex flex-1 items-center justify-end gap-3">
            <button
              type="button"
              onClick={openCommandPalette}
              className="hidden w-full max-w-sm items-center gap-3 rounded-lg border border-border/60 bg-background/60 px-4 py-2 text-left text-sm text-muted-foreground shadow-sm transition hover:border-brand-primary/60 hover:text-foreground md:flex"
            >
              <MagnifyingGlassIcon className="h-4 w-4" />
              <span className="flex-1">Search intelligence.</span>
              <kbd className="rounded-md border border-border/60 bg-background px-2 py-1 text-[11px] text-muted-foreground">⌘K</kbd>
            </button>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button type="button" variant="subtle" size="icon" className="hidden md:inline-flex" onClick={() => router.push('/feeds/add')}>
                  <PlusIcon className="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Add new intelligence source</TooltipContent>
            </Tooltip>
            <NotificationDropdown />
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="icon" className="hidden md:inline-flex">
                  <QuestionMarkCircledIcon className="h-5 w-5" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Help center</TooltipContent>
            </Tooltip>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="flex items-center gap-3 rounded-full border border-border/60 bg-background/80 px-2 py-1 text-left transition hover:border-brand-primary/60">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-primary text-sm font-semibold text-brand-primary-foreground">
                    {userInitials}
                  </span>
                  <span className="hidden text-sm leading-tight md:flex md:flex-col">
                    <span className="font-medium text-foreground">{user?.firstName ? `${user.firstName} ${user.lastName || ''}`.trim() : 'Utilisateur'}</span>
                    <span className="text-xs text-muted-foreground">{user?.role || 'Executive'}</span>
                  </span>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="w-60" align="end" forceMount>
                <DropdownMenuLabel>
                  <div className="flex flex-col">
                    <span className="text-sm font-medium">{user?.firstName ? `${user.firstName} ${user.lastName || ''}`.trim() : 'Utilisateur'}</span>
                    <span className="text-xs text-muted-foreground">{user?.email}</span>
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => router.push('/profile')}>Profil</DropdownMenuItem>
                <DropdownMenuItem onClick={() => router.push('/settings')}>Paramètres</DropdownMenuItem>
                <DropdownMenuItem onClick={() => router.push('/admin')}>Admin center</DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleLogout} className="text-destructive">
                  Se déconnecter
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>
        <CommandPalette />
        <main className="flex-1 bg-background/50">{children}</main>
        <div className="lg:hidden">
          <BottomBar onMenu={() => setMobileMenuOpen(true)} />
        </div>
      </div>
    </div>
  );
}
