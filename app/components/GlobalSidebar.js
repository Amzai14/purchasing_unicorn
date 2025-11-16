"use client";

import { useMemo, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useSession, signOut } from "next-auth/react";
import {
  Archive,
  Bookmark,
  Building2,
  Search,
  TrendingUp,
  Plus,
  Bell,
  Settings,
  Command,
  Rss,
  FolderOpen,
  User,
  LogOut,
  Shield,
  Users,
  Clock,
} from "lucide-react";

import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarFooter,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  SidebarMenuBadge,
} from "./ui/sidebar";
import { Button } from "./ui/button";
import { Badge } from "./ui/badge";
import FeedsSidebar from "./sidebars/FeedsSidebar";
import { FoldersSidebar } from "./FoldersSidebar";

const NAV_ITEMS = [
  { title: "Dashboard", icon: Building2, url: "/dashboard", badge: null },
  { title: "Feeds", icon: Rss, url: "/feeds", badge: null },
  { title: "Saved", icon: Bookmark, url: "/bookmarks", badge: null },
  { title: "Dossiers", icon: FolderOpen, url: "/folders", badge: null },
  { title: "Teams", icon: Archive, url: "/teams", badge: null },
  { title: "Automate", icon: Settings, url: "/automate", badge: null },
  { title: "Search", icon: Search, url: "/search", badge: null },
];

export function GlobalSidebar({ categories = [], collections = [], ...props }) {
  const router = useRouter();
  const pathname = usePathname();
  const { data: session } = useSession();
  const [showUserMenu, setShowUserMenu] = useState(false);

  const showFeedsSidebar = useMemo(() => {
    if (!pathname) return false;
    return pathname === "/feeds" || pathname.startsWith("/feeds/");
  }, [pathname]);

  const showFoldersSidebar = useMemo(() => {
    if (!pathname) return false;
    return pathname === "/folders" || pathname.startsWith("/folders/");
  }, [pathname]);

  const handleLogout = async () => {
    await signOut({ callbackUrl: '/signin' });
  };

  const handleAccountClick = () => {
    router.push('/account');
    setShowUserMenu(false);
  };

  const handlePlansClick = () => {
    router.push('/pricing');
    setShowUserMenu(false);
  };

  return (
    <Sidebar
      collapsible="icon"
      className="overflow-hidden *:data-[sidebar=sidebar]:flex-row"
      {...props}
    >
      {/* First sidebar - Blue icon sidebar */}
      <Sidebar
        collapsible="none"
        className="w-[calc(var(--sidebar-width-icon)+1px)]! border-r"
        style={{ backgroundColor: '#03045e' }}
      >
        <SidebarHeader className="p-2">
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton size="lg" asChild className="md:h-8 md:p-0">
                <button onClick={() => router.push("/dashboard")}>
                  <div className="bg-blue-500 text-white flex aspect-square size-8 items-center justify-center rounded-lg">
                    <Command className="size-4" style={{ color: '#caf0f8' }} />
                  </div>
                  <div className="grid flex-1 text-left text-sm leading-tight">
                    <span className="truncate font-medium text-white">AchatNews</span>
                    <span className="truncate text-xs text-blue-200">Enterprise</span>
                  </div>
                </button>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarHeader>
        <SidebarContent>
          <SidebarGroup>
            <SidebarGroupContent className="px-1.5 md:px-0">
              <SidebarMenu>
                {NAV_ITEMS.map((item) => {
                  const isActive =
                    pathname === item.url ||
                    pathname.startsWith(`${item.url}/`);

                  return (
                    <SidebarMenuItem key={item.url}>
                      <SidebarMenuButton
                        type="button"
                        tooltip={{ children: item.title, hidden: false }}
                        onClick={() => router.push(item.url)}
                        isActive={isActive}
                        className={`px-2.5 md:px-2 text-white hover:text-white ${
                          isActive ? "text-white" : ""
                        }`}
                        style={{
                          backgroundColor: isActive ? '#0096c7' : 'transparent',
                        }}
                        onMouseEnter={(e) => {
                          if (!isActive) {
                            e.target.style.backgroundColor = '#0096c7';
                          }
                        }}
                        onMouseLeave={(e) => {
                          if (!isActive) {
                            e.target.style.backgroundColor = 'transparent';
                          }
                        }}
                      >
                        <item.icon className="h-4 w-4" style={{ color: '#caf0f8' }} />
                        <span>{item.title}</span>
                        {item.badge && (
                          <SidebarMenuBadge className="bg-blue-500 text-white">
                            {item.badge}
                          </SidebarMenuBadge>
                        )}
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarContent>
        <SidebarFooter className="p-2">
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton
                type="button"
                tooltip={{ children: "Add feed", hidden: false }}
                className="px-2.5 md:px-2 text-white hover:text-white"
                style={{ backgroundColor: 'transparent' }}
                onMouseEnter={(e) => {
                  e.target.style.backgroundColor = '#0096c7';
                }}
                onMouseLeave={(e) => {
                  e.target.style.backgroundColor = 'transparent';
                }}
              >
                <Plus className="h-4 w-4" style={{ color: '#caf0f8' }} />
                <span>Add feed</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
            <SidebarMenuItem>
              <SidebarMenuButton
                type="button"
                tooltip={{ children: "Notifications", hidden: false }}
                className="px-2.5 md:px-2 text-white hover:text-white"
                style={{ backgroundColor: 'transparent' }}
                onMouseEnter={(e) => {
                  e.target.style.backgroundColor = '#0096c7';
                }}
                onMouseLeave={(e) => {
                  e.target.style.backgroundColor = 'transparent';
                }}
              >
                <Bell className="h-4 w-4" style={{ color: '#caf0f8' }} />
                <span>Notifications</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
            {/* User Avatar */}
            <SidebarMenuItem>
              <SidebarMenuButton
                type="button"
                tooltip={{ children: "Account", hidden: false }}
                onClick={() => setShowUserMenu(!showUserMenu)}
                className="px-2.5 md:px-2 text-white hover:text-white"
                style={{ backgroundColor: 'transparent' }}
                onMouseEnter={(e) => {
                  e.target.style.backgroundColor = '#0096c7';
                }}
                onMouseLeave={(e) => {
                  e.target.style.backgroundColor = 'transparent';
                }}
              >
                {session?.user?.image ? (
                  <img 
                    src={session.user.image} 
                    alt="User Avatar" 
                    className="h-4 w-4 rounded-full"
                  />
                ) : (
                  <User className="h-4 w-4" style={{ color: '#caf0f8' }} />
                )}
                <span>Account</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarFooter>
        <SidebarRail />
      </Sidebar>

      {/* Second sidebar - Content area - Only show when Feeds is selected */}
      {showFeedsSidebar ? <FeedsSidebar /> : null}

      {/* Folders sidebar - Only show when Folders is selected */}
      {showFoldersSidebar ? <FoldersSidebar categories={categories} collections={collections} /> : null}

      {/* User Account Sidebar */}
      {showUserMenu && (
        <Sidebar
          collapsible="none"
          className="w-80 border-l bg-white shadow-lg"
        >
          <SidebarHeader className="p-4 border-b">
            <div className="flex items-center space-x-3">
              {session?.user?.image ? (
                <img 
                  src={session.user.image} 
                  alt="User Avatar" 
                  className="h-12 w-12 rounded-full"
                />
              ) : (
                <div className="h-12 w-12 rounded-full bg-gray-300 flex items-center justify-center">
                  <User className="h-6 w-6 text-gray-600" />
                </div>
              )}
              <div>
                <h3 className="font-semibold text-gray-900">
                  {session?.user?.name || 'User'}
                </h3>
                <p className="text-sm text-gray-500">
                  {session?.user?.email}
                </p>
                <span className="inline-block px-2 py-1 text-xs bg-blue-100 text-blue-800 rounded-full mt-1">
                  {session?.user?.organizationRole || 'Free'}
                </span>
              </div>
            </div>
          </SidebarHeader>
          
          <SidebarContent className="p-4">
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton
                  onClick={handleAccountClick}
                  className="w-full justify-start p-3 hover:bg-gray-50"
                >
                  <Settings className="h-4 w-4 mr-3" />
                  <span>Manage account</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
              
              <SidebarMenuItem>
                <SidebarMenuButton
                  onClick={() => router.push('/recently-read')}
                  className="w-full justify-start p-3 hover:bg-gray-50"
                >
                  <Clock className="h-4 w-4 mr-3" />
                  <span>Recently read</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
              
              <SidebarMenuItem>
                <SidebarMenuButton
                  onClick={handlePlansClick}
                  className="w-full justify-start p-3 hover:bg-gray-50"
                >
                  <Shield className="h-4 w-4 mr-3" />
                  <span>Plans</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
              
              <SidebarMenuItem>
                <SidebarMenuButton
                  onClick={() => router.push('/invite')}
                  className="w-full justify-start p-3 hover:bg-gray-50"
                >
                  <Users className="h-4 w-4 mr-3" />
                  <span>Invite friends</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
              
              <SidebarMenuItem>
                <SidebarMenuButton
                  onClick={handleLogout}
                  className="w-full justify-start p-3 hover:bg-gray-50 text-red-600"
                >
                  <LogOut className="h-4 w-4 mr-3" />
                  <span>Logout</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarContent>
        </Sidebar>
      )}
    </Sidebar>
  );
}

export default GlobalSidebar;
