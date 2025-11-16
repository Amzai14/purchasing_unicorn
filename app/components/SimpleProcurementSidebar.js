'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Home,
  TrendingUp,
  Bookmark,
  Archive,
  Search,
  Settings,
  Bell,
  HelpCircle,
  Building2,
  Plus,
  User
} from 'lucide-react';

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuBadge,
  SidebarSeparator,
} from './ui/sidebar';

// Simplified navigation data
const navItems = [
  {
    title: "Executive Dashboard",
    url: "/dashboard",
    icon: Home,
    isActive: true,
    badge: "Live"
  },
  {
    title: "Market Intelligence",
    url: "/feeds",
    icon: TrendingUp,
    badge: "24"
  },
  {
    title: "Saved Insights",
    url: "/bookmarks",
    icon: Bookmark,
    badge: "12"
  },
  {
    title: "Collections",
    url: "/collections",
    icon: Archive
  },
  {
    title: "Global Search",
    url: "/search",
    icon: Search
  }
];

const secondaryItems = [
  {
    title: "Settings",
    url: "/settings",
    icon: Settings
  },
  {
    title: "Notifications",
    url: "/notifications",
    icon: Bell,
    badge: "3"
  },
  {
    title: "Help & Support",
    url: "/help",
    icon: HelpCircle
  }
];

// Main Navigation Component
function NavMain({ items }) {
  const pathname = usePathname();

  return (
    <SidebarMenu>
      {items.map((item) => {
        const isActive = pathname === item.url || (item.url !== '/dashboard' && pathname.startsWith(item.url));
        const IconComponent = item.icon;
        
        return (
          <SidebarMenuItem key={item.title}>
            <SidebarMenuButton asChild isActive={isActive}>
              <Link href={item.url}>
                <IconComponent className="size-4" />
                <span>{item.title}</span>
                {item.badge && (
                  <SidebarMenuBadge className="ml-auto">
                    {item.badge}
                  </SidebarMenuBadge>
                )}
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        );
      })}
    </SidebarMenu>
  );
}

// Secondary Navigation Component
function NavSecondary({ items }) {
  const pathname = usePathname();

  return (
    <SidebarGroup>
      <SidebarGroupContent>
        <SidebarMenu>
          {items.map((item) => {
            const isActive = pathname === item.url;
            const IconComponent = item.icon;
            
            return (
              <SidebarMenuItem key={item.title}>
                <SidebarMenuButton asChild isActive={isActive}>
                  <Link href={item.url}>
                    <IconComponent className="size-4" />
                    <span>{item.title}</span>
                    {item.badge && (
                      <SidebarMenuBadge className="ml-auto">
                        {item.badge}
                      </SidebarMenuBadge>
                    )}
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            );
          })}
        </SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  );
}

// Team Switcher Component
function TeamSwitcher() {
  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <SidebarMenuButton className="w-full px-2 py-3">
          <div className="flex aspect-square size-8 items-center justify-center rounded-lg bg-gradient-to-br from-blue-600 to-indigo-600 text-white">
            <Building2 className="size-4" />
          </div>
          <div className="flex flex-col items-start">
            <span className="truncate font-semibold text-sm">AchatNews Pro</span>
            <span className="text-xs text-muted-foreground">Procurement Intelligence</span>
          </div>
        </SidebarMenuButton>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}

// User Profile Component
function UserProfile() {
  return (
    <SidebarGroup>
      <SidebarGroupContent>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton className="w-full">
              <div className="flex size-8 items-center justify-center rounded-full bg-gradient-to-br from-blue-500 to-indigo-500 text-white">
                <User className="size-4" />
              </div>
              <div className="flex flex-col items-start min-w-0">
                <span className="truncate font-medium text-sm">User</span>
                <span className="text-xs text-muted-foreground truncate">user@example.com</span>
              </div>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  );
}

// Main Simple Procurement Sidebar Component
export function SimpleProcurementSidebar({ ...props }) {
  return (
    <Sidebar className="border-r-0" {...props}>
      <SidebarHeader>
        <TeamSwitcher />
        <NavMain items={navItems} />
      </SidebarHeader>
      
      <SidebarContent>
        <SidebarSeparator />
        <NavSecondary items={secondaryItems} />
      </SidebarContent>
      
      <SidebarFooter>
        <UserProfile />
      </SidebarFooter>
    </Sidebar>
  );
}

export default SimpleProcurementSidebar;
