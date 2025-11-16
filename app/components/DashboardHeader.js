'use client';

import { useSession, signOut } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { Separator } from './ui/separator';
import { Breadcrumb, BreadcrumbItem, BreadcrumbPage, BreadcrumbList } from './ui/breadcrumb';
import { Button } from './ui/button';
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
  MagnifyingGlassIcon,
  PlusIcon,
  QuestionMarkCircledIcon,
} from '@radix-ui/react-icons';
import NotificationDropdown from './NotificationDropdown';
import CommandPalette from './CommandPalette';
import { SidebarTrigger } from './ui/sidebar';

export default function DashboardHeader() {
  const { data: session } = useSession();
  const router = useRouter();
  const user = session?.user;

  const userInitials = (() => {
    if (!user?.firstName && !user?.lastName) return 'U';
    const first = user.firstName || '';
    const second = user.lastName || '';
    if (second) {
      return `${first.charAt(0)}${second.charAt(0)}`.toUpperCase();
    }
    return first.charAt(0).toUpperCase();
  })();

  const handleLogout = async () => {
    try {
      await signOut({ callbackUrl: '/signin' });
    } catch (error) {
      console.error('Erreur lors de la déconnexion:', error);
    }
  };

  const openCommandPalette = () => {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('open-command-palette'));
    }
  };

  return (
    <>
      <header className="flex h-16 shrink-0 items-center gap-3 border-b border-gray-200 bg-white/80 px-4 backdrop-blur supports-[backdrop-filter]:bg-white/60">
        <div className="flex items-center gap-2">
          <SidebarTrigger className="-ml-1" />
          <Separator orientation="vertical" className="mr-2 data-[orientation=vertical]:h-4" />
          <div className="hidden flex-1 flex-col gap-1 md:flex">
            <Breadcrumb>
              <BreadcrumbList>
                <BreadcrumbItem>
                  <BreadcrumbPage>Executive Dashboard</BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
            <span className="text-xs uppercase tracking-[0.18em] text-muted-foreground">
              Signal • Insight • Action
            </span>
          </div>
        </div>
        <div className="flex flex-1 items-center justify-end gap-3">
          <button
            type="button"
            onClick={openCommandPalette}
            className="hidden w-full max-w-sm items-center gap-3 rounded-lg border border-gray-200 bg-white/60 px-4 py-2 text-left text-sm text-muted-foreground shadow-sm transition hover:border-brand-primary/60 hover:text-foreground md:flex"
          >
            <MagnifyingGlassIcon className="h-4 w-4" />
            <span className="flex-1">Search intelligence.</span>
            <kbd className="rounded-md border border-gray-200 bg-white px-2 py-1 text-[11px] text-muted-foreground">⌘K</kbd>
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
              <button className="flex items-center gap-3 rounded-full border border-gray-200 bg-white/80 px-2 py-1 text-left transition hover:border-brand-primary/60">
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
    </>
  );
}
