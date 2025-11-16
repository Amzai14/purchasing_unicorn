"use client";

import { usePathname } from "next/navigation";
import { Search, Filter, RefreshCw, List, MoreVertical, Star, Mail, Folder } from "lucide-react";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "./ui/breadcrumb";
import { Separator } from "./ui/separator";
import { SidebarTrigger } from "./ui/sidebar";

export function AppHeader() {
  const pathname = usePathname();

  const getBreadcrumbItems = () => {
    const segments = pathname.split("/").filter(Boolean);
    const items = [];
    
    if (segments.length === 0) {
      return [{ label: "Dashboard", href: "/dashboard" }];
    }

    // Add Dashboard as first item
    items.push({ label: "Dashboard", href: "/dashboard" });

    // Add other segments
    segments.forEach((segment, index) => {
      const href = "/" + segments.slice(0, index + 1).join("/");
      const label = segment.charAt(0).toUpperCase() + segment.slice(1);
      items.push({ label, href });
    });

    return items;
  };

  const breadcrumbItems = getBreadcrumbItems();

  return (
    <header className="bg-white sticky top-0 flex shrink-0 items-center gap-2 border-b p-4 z-10">
      <SidebarTrigger className="-ml-1" />
      <Separator
        orientation="vertical"
        className="mr-2 data-[orientation=vertical]:h-4"
      />
      <Breadcrumb>
        <BreadcrumbList>
          {breadcrumbItems.map((item, index) => (
            <div key={index} className="flex items-center">
              {index > 0 && <BreadcrumbSeparator className="mx-2" />}
              {index === breadcrumbItems.length - 1 ? (
                <BreadcrumbItem>
                  <BreadcrumbPage>{item.label}</BreadcrumbPage>
                </BreadcrumbItem>
              ) : (
                <BreadcrumbItem>
                  <BreadcrumbLink href={item.href}>{item.label}</BreadcrumbLink>
                </BreadcrumbItem>
              )}
            </div>
          ))}
        </BreadcrumbList>
      </Breadcrumb>
      
      {/* Search and Actions */}
      <div className="ml-auto flex items-center gap-2">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search in articles..."
            className="pl-9 w-64"
          />
        </div>
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
            <Filter className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
            <RefreshCw className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
            <List className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
            <Star className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
            <Mail className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
            <Folder className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
            <MoreVertical className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </header>
  );
}

export default AppHeader;
