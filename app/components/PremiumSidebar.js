'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useSession, signOut } from 'next-auth/react';
import { 
  HomeIcon,
  ActivityLogIcon,
  BookmarkIcon,
  ArchiveIcon,
  MagnifyingGlassIcon,
  LightningBoltIcon,
  PersonIcon,
  GearIcon,
  Cross2Icon,
  PlusIcon,
  QuestionMarkIcon,
  BellIcon,
  HamburgerMenuIcon
} from '@radix-ui/react-icons';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { cn } from '../lib/utils';

const navigationItems = [
  {
    id: 'dashboard',
    title: 'Executive Dashboard',
    url: '/dashboard',
    icon: HomeIcon,
    shortcut: '⌘D',
    badge: null
  },
  {
    id: 'feeds',
    title: 'Intelligence Sources',
    url: '/feeds',
    icon: ActivityLogIcon,
    shortcut: '⌘I',
    badge: '24',
    items: [
      {
        title: 'All Sources',
        url: '/feeds',
      },
      {
        title: 'Add Source',
        url: '/feeds/add',
      },

    ]
  },
  {
    id: 'bookmarks',
    title: 'Saved Insights',
    url: '/bookmarks',
    icon: BookmarkIcon,
    shortcut: '⌘B',
    badge: null
  },
  {
    id: 'collections',
    title: 'Collections',
    url: '/collections',
    icon: ArchiveIcon,
    shortcut: '⌘C',
    badge: null,
    items: [
      {
        title: 'All Collections',
        url: '/collections',
      },
      {
        title: 'Shared',
        url: '/collections/shared',
      }
    ]
  },
  {
    id: 'search',
    title: 'Global Search',
    url: '/search',
    icon: MagnifyingGlassIcon,
    shortcut: '⌘F',
    badge: null
  }
];

const quickActions = [
  {
    title: 'Add Intelligence Source',
    url: '/feeds/add',
    icon: PlusIcon,
    shortcut: '⌘N'
  },
  {
    title: 'Create Collection',
    url: '/collections/new',
    icon: HamburgerMenuIcon,
    shortcut: '⌘⇧C'
  },
  {
    title: 'Market Intelligence',
    url: '/intelligence',
    icon: LightningBoltIcon,
    shortcut: '⌘M'
  }
];

export function PremiumSidebar() {
  const pathname = usePathname();
  const { data: session } = useSession();
  const user = session?.user;

  const handleLogout = async () => {
    try {
      await signOut({ callbackUrl: '/signin' });
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  return (
    <div className="flex h-full w-full flex-col bg-white">
      {/* Header */}
      <div className="flex h-16 shrink-0 items-center border-b border-gray-200 bg-gradient-to-r from-blue-50 to-indigo-50 px-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600">
            <LightningBoltIcon className="h-5 w-5 text-white" />
          </div>
          <div className="flex flex-col">
            <span className="font-bold text-gray-900">AchatNews</span>
            <span className="text-xs text-gray-600">Procurement Intelligence</span>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto">
        {/* Navigation */}
        <div className="p-4">
          <div className="mb-4">
            <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
              Navigation
            </h3>
          </div>
          
          <nav className="space-y-1">
            {navigationItems.map((item) => {
              const isActive = pathname === item.url || (item.url !== '/dashboard' && pathname.startsWith(item.url));
              const IconComponent = item.icon;
              
              return (
                <div key={item.id}>
                  <Link
                    href={item.url}
                    className={cn(
                      "group flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-200",
                      isActive
                        ? "bg-blue-50 text-blue-700 border-r-2 border-blue-600"
                        : "text-gray-700 hover:bg-gray-50 hover:text-gray-900"
                    )}
                  >
                    <IconComponent className={cn(
                      "h-4 w-4 transition-colors",
                      isActive ? "text-blue-600" : "text-gray-400 group-hover:text-gray-500"
                    )} />
                    <span className="flex-1">{item.title}</span>
                    {item.badge && (
                      <Badge className="bg-blue-600 text-white text-xs">
                        {item.badge}
                      </Badge>
                    )}
                  </Link>
                  
                  {/* Sub-items */}
                  {item.items && isActive && (
                    <div className="ml-6 mt-1 space-y-1">
                      {item.items.map((subItem) => (
                        <Link
                          key={subItem.title}
                          href={subItem.url}
                          className={cn(
                            "group flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-all duration-200",
                            pathname === subItem.url
                              ? "bg-blue-50 text-blue-700"
                              : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
                          )}
                        >
                          <div className="h-1 w-1 rounded-full bg-gray-400" />
                          <span>{subItem.title}</span>
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </nav>
        </div>

        {/* Separator */}
        <div className="mx-4 h-px bg-gray-200" />

        {/* Quick Actions */}
        <div className="p-4">
          <div className="mb-4">
            <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
              Quick Actions
            </h3>
          </div>
          
          <div className="space-y-1">
            {quickActions.map((action) => {
              const IconComponent = action.icon;
              
              return (
                <Link
                  key={action.title}
                  href={action.url}
                  className="group flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 hover:text-gray-900 transition-all duration-200"
                >
                  <IconComponent className="h-4 w-4 text-gray-400 group-hover:text-gray-500 transition-colors" />
                  <span className="flex-1">{action.title}</span>
                  <span className="text-xs text-gray-400 font-mono">{action.shortcut}</span>
                </Link>
              );
            })}
          </div>
        </div>

        {/* Separator */}
        <div className="mx-4 h-px bg-gray-200" />

        {/* User Section */}
        <div className="p-4">
          <div className="flex items-center gap-3 rounded-lg px-3 py-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gray-100">
              <PersonIcon className="h-4 w-4 text-gray-600" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-gray-900 truncate">
                {user?.email?.split('@')[0] || 'User'}
              </p>
              <p className="text-xs text-gray-500 truncate">
                {user?.email || 'user@example.com'}
              </p>
            </div>
          </div>
          
          <div className="mt-2 space-y-1">
            <Link
              href="/settings"
              className="group flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-gray-700 hover:bg-gray-50 hover:text-gray-900 transition-all duration-200"
            >
              <GearIcon className="h-4 w-4 text-gray-400 group-hover:text-gray-500 transition-colors" />
              <span>Settings</span>
            </Link>
            
            <button
              onClick={handleLogout}
              className="group flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-gray-700 hover:bg-gray-50 hover:text-gray-900 transition-all duration-200"
            >
              <Cross2Icon className="h-4 w-4 text-gray-400 group-hover:text-gray-500 transition-colors" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
} 