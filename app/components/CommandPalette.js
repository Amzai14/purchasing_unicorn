'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useSession, signOut } from 'next-auth/react';
import {
  CommandDialog,
  CommandInput,
  CommandList,
  CommandEmpty,
  CommandGroup,
  CommandItem,
  CommandShortcut,
} from './ui/command';
import {
  MagnifyingGlassIcon,
  HomeIcon,
  ActivityLogIcon,
  BookmarkIcon,
  ArchiveIcon,
  PlusIcon,
  GearIcon,
  PersonIcon,
  LightningBoltIcon,
  QuestionMarkIcon,
  BellIcon,
} from '@radix-ui/react-icons';

export default function CommandPalette({ displayHint = false }) {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const { data: session } = useSession();

  useEffect(() => {
    const down = (e) => {
      if (e.key === 'k' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((current) => !current);
      }
    };

    const handleOpen = () => setOpen(true);

    document.addEventListener('keydown', down);
    window.addEventListener('open-command-palette', handleOpen);

    return () => {
      document.removeEventListener('keydown', down);
      window.removeEventListener('open-command-palette', handleOpen);
    };
  }, []);

  const runCommand = (command) => {
    setOpen(false);
    if (command.startsWith('/')) {
      router.push(command);
    } else if (command === 'logout') {
      signOut({ callbackUrl: '/signin' }).catch((error) => {
        console.error('Erreur lors de la déconnexion:', error);
      });
    } else {
      console.log('Executing command:', command);
    }
  };

  const navigationCommands = [
    {
      icon: HomeIcon,
      label: 'Executive Dashboard',
      value: '/dashboard',
      shortcut: '?D',
    },
    {
      icon: ActivityLogIcon,
      label: 'Intelligence Sources',
      value: '/feeds',
      shortcut: '?I',
    },
    {
      icon: BookmarkIcon,
      label: 'Saved Insights',
      value: '/bookmarks',
      shortcut: '?B',
    },
    {
      icon: ArchiveIcon,
      label: 'Collections',
      value: '/collections',
      shortcut: '?C',
    },
    {
      icon: MagnifyingGlassIcon,
      label: 'Global Search',
      value: '/search',
      shortcut: '?F',
    },
  ];

  const actionCommands = [
    {
      icon: PlusIcon,
      label: 'Add Intelligence Source',
      value: '/feeds/add',
      shortcut: '?N',
    },
    {
      icon: PersonIcon,
      label: 'User Profile',
      value: '/profile',
      shortcut: '?U',
    },
    {
      icon: LightningBoltIcon,
      label: 'Quick Actions',
      value: 'quick-actions',
      shortcut: '??A',
    },
  ];

  const settingsCommands = [
    {
      icon: GearIcon,
      label: 'Preferences',
      value: '/settings',
      shortcut: '?,',
    },
    {
      icon: BellIcon,
      label: 'Notifications',
      value: '/notifications',
      shortcut: '??N',
    },
    {
      icon: QuestionMarkIcon,
      label: 'Help Center',
      value: '/help',
      shortcut: '??',
    },
    {
      icon: LightningBoltIcon,
      label: 'Restart tour',
      value: 'restart-tour',
      shortcut: '??T',
    },
    {
      icon: PlusIcon,
      label: 'Sign Out',
      value: 'logout',
      shortcut: '??Q',
    },
  ];

  return (
    <>
      {displayHint && (
        <div className="hidden lg:flex items-center space-x-2 text-xs text-muted-foreground bg-secondary/60 px-3 py-1.5 rounded-lg">
          <span>Press</span>
          <kbd className="bg-background border border-border rounded px-2 py-0.5 font-mono text-[11px]">?K</kbd>
          <span>for quick actions</span>
        </div>
      )}

      <CommandDialog open={open} onOpenChange={setOpen}>
        <CommandInput placeholder="Search everything…" />
        <CommandList>
          <CommandEmpty>No results found.</CommandEmpty>

          <CommandGroup heading="Navigation">
            {navigationCommands.map((command) => {
              const IconComponent = command.icon;
              return (
                <CommandItem
                  key={command.value}
                  value={command.value}
                  onSelect={() => runCommand(command.value)}
                  className="gap-3"
                >
                  <IconComponent className="h-4 w-4" />
                  <span>{command.label}</span>
                  <CommandShortcut>{command.shortcut}</CommandShortcut>
                </CommandItem>
              );
            })}
          </CommandGroup>

          <CommandGroup heading="Actions">
            {actionCommands.map((command) => {
              const IconComponent = command.icon;
              return (
                <CommandItem
                  key={command.value}
                  value={command.value}
                  onSelect={() => runCommand(command.value)}
                  className="gap-3"
                >
                  <IconComponent className="h-4 w-4" />
                  <span>{command.label}</span>
                  <CommandShortcut>{command.shortcut}</CommandShortcut>
                </CommandItem>
              );
            })}
          </CommandGroup>

          <CommandGroup heading="Settings">
            {settingsCommands.map((command) => {
              const IconComponent = command.icon;
              return (
                <CommandItem
                  key={command.value}
                  value={command.value}
                  onSelect={() => runCommand(command.value)}
                  className="gap-3"
                >
                  <IconComponent className="h-4 w-4" />
                  <span>{command.label}</span>
                  <CommandShortcut>{command.shortcut}</CommandShortcut>
                </CommandItem>
              );
            })}
          </CommandGroup>
        </CommandList>
      </CommandDialog>
    </>
  );
}
