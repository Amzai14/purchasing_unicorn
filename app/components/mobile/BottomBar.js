"use client";

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  HomeIcon,
  MagnifyingGlassIcon,
  BookmarkIcon,
  ArchiveIcon,
  HamburgerMenuIcon,
} from '@radix-ui/react-icons';

const ITEMS = [
  { href: '/dashboard', icon: HomeIcon, label: 'Dashboard' },
  { href: '/search', icon: MagnifyingGlassIcon, label: 'Search' },
  { href: '/bookmarks', icon: BookmarkIcon, label: 'Saved' },
  { href: '/collections', icon: ArchiveIcon, label: 'Collections' },
];

function isActive(pathname, href) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export default function BottomBar({ onMenu }) {
  const pathname = usePathname();

  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 flex h-16 items-center justify-around gap-2 border-t border-border/60 bg-background/95 backdrop-blur-xl shadow-[-10px_-12px_30px_-20px_rgba(15,23,42,0.35)] lg:hidden">
      <button
        onClick={onMenu}
        aria-label="Ouvrir la navigation"
        className="flex flex-col items-center gap-1 text-[11px] text-muted-foreground"
        type="button"
      >
        <span className="flex h-9 w-9 items-center justify-center rounded-full border border-border/60 bg-background/80">
          <HamburgerMenuIcon className="h-4 w-4" />
        </span>
        <span>Menu</span>
      </button>

      {ITEMS.map((item) => {
        const Icon = item.icon;
        const active = isActive(pathname, item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            className="flex flex-col items-center gap-1 text-[11px]"
          >
            <span
              className={`flex h-9 w-9 items-center justify-center rounded-full border transition ${
                active
                  ? 'border-primary bg-primary/10 text-primary'
                  : 'border-border/60 bg-background/80 text-muted-foreground'
              }`}
            >
              <Icon className="h-4 w-4" />
            </span>
            <span className={active ? 'text-[11px] font-medium text-foreground' : 'text-[11px] text-muted-foreground'}>
              {item.label}
            </span>
          </Link>
        );
      })}
    </nav>
  );
}
