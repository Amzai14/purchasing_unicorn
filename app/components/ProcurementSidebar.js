'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import {
  Home,
  Search,
  Bookmark,
  Archive,
  Plus,
  Settings,
  HelpCircle,
  Bell,
  TrendingUp,
  Users,
  FileText,
  ShoppingCart,
  DollarSign,
  BarChart3,
  Target,
  Shield,
  Zap,
  Globe,
  Building2,
  ChevronDown,
  MoreHorizontal,
  Star,
  StarOff,
  Trash2,
  ExternalLink,
  Copy,
  Download,
  Share2,
  Mail,
  Calendar,
  Filter,
  RefreshCw,
  AlertTriangle,
  CheckCircle,
  Clock,
  Eye,
  EyeOff,
  Lock,
  Unlock,
  User,
  LogOut,
  Menu,
  X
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
  SidebarMenuAction,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarSeparator,
  SidebarTrigger,
  useSidebar,
} from './ui/sidebar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
} from './ui/dropdown-menu';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { cn } from '../lib/utils';

// Procurement-specific navigation data
const procurementData = {
  teams: [
    {
      name: "AchatNews Pro",
      logo: Building2,
      plan: "Enterprise",
      description: "Procurement Intelligence Platform"
    },
    {
      name: "IT Procurement",
      logo: Globe,
      plan: "Professional",
      description: "Technology & Telecom"
    },
    {
      name: "Marketing & Comms",
      logo: Target,
      plan: "Standard",
      description: "Marketing & Communication"
    },
  ],
  navMain: [
    {
      title: "Executive Dashboard",
      url: "/dashboard",
      icon: Home,
      isActive: true,
      description: "Overview & KPIs",
      badge: "Live"
    },
    {
      title: "Market Intelligence",
      url: "/feeds",
      icon: TrendingUp,
      badge: "24",
      description: "News & Market Data",
      items: [
        {
          title: "All Sources",
          url: "/feeds",
          description: "View all intelligence sources"
        },
        {
          title: "Add Source",
          url: "/feeds/add",
          description: "Add new intelligence source"
        },
        {
          title: "Market Analysis",
          url: "/feeds/analysis",
          description: "Advanced market insights"
        }
      ]
    },
    {
      title: "Saved Insights",
      url: "/bookmarks",
      icon: Bookmark,
      description: "Bookmarked articles",
      badge: "12"
    },
    {
      title: "Collections",
      url: "/collections",
      icon: Archive,
      description: "Organized content",
      items: [
        {
          title: "All Collections",
          url: "/collections",
          description: "View all collections"
        },
        {
          title: "Shared",
          url: "/collections/shared",
          description: "Team collections"
        },
        {
          title: "Create New",
          url: "/collections/new",
          description: "Create new collection"
        }
      ]
    },
    {
      title: "Global Search",
      url: "/search",
      icon: Search,
      description: "Search across all content",
      shortcut: "⌘F"
    }
  ],
  navSecondary: [
    {
      title: "Settings",
      url: "/settings",
      icon: Settings,
      description: "Account & preferences"
    },
    {
      title: "Notifications",
      url: "/notifications",
      icon: Bell,
      badge: "3",
      description: "Alerts & updates"
    },
    {
      title: "Help & Support",
      url: "/help",
      icon: HelpCircle,
      description: "Documentation & support"
    }
  ],
  favorites: [
    {
      name: "IT & Telecom Purchases",
      url: "/familles-achat/achats-it-telecoms",
      emoji: "💻",
      category: "Technology",
      lastUpdated: "2 hours ago"
    },
    {
      name: "Marketing & Communication",
      url: "/familles-achat/marketing-communication",
      emoji: "📢",
      category: "Marketing",
      lastUpdated: "1 day ago"
    },
    {
      name: "Logistics & Transport",
      url: "/familles-achat/logistique-transport",
      emoji: "🚚",
      category: "Logistics",
      lastUpdated: "3 days ago"
    },
    {
      name: "HR & Training",
      url: "/familles-achat/ressources-humaines-formation",
      emoji: "👥",
      category: "Human Resources",
      lastUpdated: "1 week ago"
    },
    {
      name: "Sustainability & ESG",
      url: "/familles-achat/sustainability-esg",
      emoji: "🌱",
      category: "Sustainability",
      lastUpdated: "2 days ago"
    },
    {
      name: "Legal & Compliance",
      url: "/familles-achat/legal-compliance",
      emoji: "⚖️",
      category: "Legal",
      lastUpdated: "4 days ago"
    }
  ],
  quickActions: [
    {
      title: "Add Intelligence Source",
      url: "/feeds/add",
      icon: Plus,
      shortcut: "⌘N",
      description: "Add new RSS feed or source"
    },
    {
      title: "Create Collection",
      url: "/collections/new",
      icon: Archive,
      shortcut: "⌘⇧C",
      description: "Organize content into collections"
    },
    {
      title: "Market Analysis",
      url: "/analysis",
      icon: BarChart3,
      shortcut: "⌘M",
      description: "Generate market insights"
    },
    {
      title: "Export Data",
      url: "/export",
      icon: Download,
      shortcut: "⌘E",
      description: "Export reports and data"
    }
  ]
};

// Team Switcher Component
function TeamSwitcher({ teams }) {
  const [activeTeam, setActiveTeam] = useState(teams[0]);

  if (!activeTeam) {
    return null;
  }

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <SidebarMenuButton className="w-full px-2 py-3">
              <div className="flex aspect-square size-8 items-center justify-center rounded-lg bg-gradient-to-br from-blue-600 to-indigo-600 text-white">
                <activeTeam.logo className="size-4" />
              </div>
              <div className="flex flex-col items-start">
                <span className="truncate font-semibold text-sm">{activeTeam.name}</span>
                <span className="text-xs text-muted-foreground">{activeTeam.description}</span>
              </div>
              <ChevronDown className="ml-auto size-4 opacity-50" />
            </SidebarMenuButton>
          </DropdownMenuTrigger>
          <DropdownMenuContent className="w-72 rounded-lg" align="start" side="bottom" sideOffset={4}>
            <DropdownMenuLabel className="text-xs text-muted-foreground">
              Organizations
            </DropdownMenuLabel>
            {teams.map((team, index) => (
              <DropdownMenuItem 
                key={team.name} 
                onClick={() => setActiveTeam(team)} 
                className="gap-3 p-3"
              >
                <div className="flex size-8 items-center justify-center rounded-lg bg-gradient-to-br from-blue-600 to-indigo-600 text-white">
                  <team.logo className="size-4" />
                </div>
                <div className="flex flex-col">
                  <span className="font-medium">{team.name}</span>
                  <span className="text-xs text-muted-foreground">{team.description}</span>
                </div>
                <DropdownMenuShortcut>⌘{index + 1}</DropdownMenuShortcut>
              </DropdownMenuItem>
            ))}
            <DropdownMenuSeparator />
            <DropdownMenuItem className="gap-3 p-3">
              <div className="flex size-8 items-center justify-center rounded-lg border bg-white">
                <Plus className="size-4" />
              </div>
              <div className="flex flex-col">
                <span className="font-medium text-muted-foreground">Add Organization</span>
                <span className="text-xs text-muted-foreground">Connect new workspace</span>
              </div>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}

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
            <SidebarMenuButton asChild isActive={isActive} tooltip={item.description}>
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
            
            {/* Sub-items */}
            {item.items && isActive && (
              <SidebarMenuSub>
                {item.items.map((subItem) => (
                  <SidebarMenuSubItem key={subItem.title}>
                    <SidebarMenuSubButton asChild isActive={pathname === subItem.url}>
                      <Link href={subItem.url} title={subItem.description}>
                        <span>{subItem.title}</span>
                      </Link>
                    </SidebarMenuSubButton>
                  </SidebarMenuSubItem>
                ))}
              </SidebarMenuSub>
            )}
          </SidebarMenuItem>
        );
      })}
    </SidebarMenu>
  );
}

// Favorites Component
function NavFavorites({ favorites }) {
  const { isMobile } = useSidebar();

  return (
    <SidebarGroup className="group-data-[collapsible=icon]:hidden">
      <SidebarGroupLabel>Quick Access</SidebarGroupLabel>
      <SidebarMenu>
        {favorites.map((item) => (
          <SidebarMenuItem key={item.name}>
            <SidebarMenuButton asChild>
              <Link href={item.url} title={item.name}>
                <span className="text-lg">{item.emoji}</span>
                <div className="flex flex-col items-start min-w-0">
                  <span className="truncate font-medium">{item.name}</span>
                  <span className="text-xs text-muted-foreground">{item.category}</span>
                </div>
              </Link>
            </SidebarMenuButton>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <SidebarMenuAction showOnHover>
                  <MoreHorizontal className="size-4" />
                  <span className="sr-only">More</span>
                </SidebarMenuAction>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                className="w-64 rounded-lg"
                side={isMobile ? "bottom" : "right"}
                align={isMobile ? "end" : "start"}
              >
                <DropdownMenuItem>
                  <StarOff className="size-4 text-muted-foreground" />
                  <span>Remove from Favorites</span>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem>
                  <Copy className="size-4 text-muted-foreground" />
                  <span>Copy Link</span>
                </DropdownMenuItem>
                <DropdownMenuItem>
                  <ExternalLink className="size-4 text-muted-foreground" />
                  <span>Open in New Tab</span>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem>
                  <Trash2 className="size-4 text-muted-foreground" />
                  <span>Delete</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </SidebarMenuItem>
        ))}
        <SidebarMenuItem>
          <SidebarMenuButton className="text-sidebar-foreground/70">
            <MoreHorizontal className="size-4" />
            <span>More</span>
          </SidebarMenuButton>
        </SidebarMenuItem>
      </SidebarMenu>
    </SidebarGroup>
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
                <SidebarMenuButton asChild isActive={isActive} tooltip={item.description}>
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

// Quick Actions Component
function QuickActions({ actions }) {
  return (
    <SidebarGroup className="group-data-[collapsible=icon]:hidden">
      <SidebarGroupLabel>Quick Actions</SidebarGroupLabel>
      <SidebarMenu>
        {actions.map((action) => {
          const IconComponent = action.icon;
          
          return (
            <SidebarMenuItem key={action.title}>
              <SidebarMenuButton asChild tooltip={action.description}>
                <Link href={action.url}>
                  <IconComponent className="size-4" />
                  <span>{action.title}</span>
                  {action.shortcut && (
                    <span className="ml-auto text-xs text-muted-foreground font-mono">
                      {action.shortcut}
                    </span>
                  )}
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          );
        })}
      </SidebarMenu>
    </SidebarGroup>
  );
}

// User Profile Component
function UserProfile() {
  const { data: session } = useSession();
  const user = session?.user;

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
                <span className="truncate font-medium text-sm">
                  {user?.email?.split('@')[0] || 'User'}
                </span>
                <span className="text-xs text-muted-foreground truncate">
                  {user?.email || 'user@example.com'}
                </span>
              </div>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  );
}

// Main Procurement Sidebar Component
export function ProcurementSidebar({ ...props }) {
  return (
    <Sidebar className="border-r-0" {...props}>
      <SidebarHeader>
        <TeamSwitcher teams={procurementData.teams} />
        <NavMain items={procurementData.navMain} />
      </SidebarHeader>
      
      <SidebarContent>
        <NavFavorites favorites={procurementData.favorites} />
        <SidebarSeparator />
        <QuickActions actions={procurementData.quickActions} />
        <SidebarSeparator />
        <NavSecondary items={procurementData.navSecondary} />
      </SidebarContent>
      
      <SidebarFooter>
        <UserProfile />
      </SidebarFooter>
    </Sidebar>
  );
}

export default ProcurementSidebar;
