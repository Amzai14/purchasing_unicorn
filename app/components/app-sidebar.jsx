import * as React from "react"
import {
  AudioWaveform,
  Blocks,
  Calendar,
  Command,
  Home,
  Inbox,
  MessageCircleQuestion,
  Plus,
  Search,
  Settings2,
  Sparkles,
  Trash2,
} from "lucide-react"

import { NavFavorites } from "app/components/nav-favorites"
import { NavMain } from "app/components/nav-main"
import { NavSecondary } from "app/components/nav-secondary"
import { TeamSwitcher } from "app/components/team-switcher"
import {
  Sidebar,
  SidebarContent,
  SidebarHeader,
  SidebarRail,
} from "./ui/sidebar"

// This is sample data for the procurement platform.
const data = {
  teams: [
    {
      name: "Unicorn Achat",
      logo: Command,
      plan: "Enterprise",
    },
    {
      name: "Procurement Team",
      logo: AudioWaveform,
      plan: "Professional",
    },
    {
      name: "IT & Telecom",
      logo: Blocks,
      plan: "Standard",
    },
  ],
  navMain: [
    {
      title: "Dashboard",
      url: "/dashboard",
      icon: Home,
      isActive: true,
    },
    {
      title: "Feeds",
      url: "/feeds",
      icon: Inbox,
      badge: "24",
    },
    {
      title: "Créer un feed",
      url: "/feeds/create",
      icon: Plus,
    },
    {
      title: "Collections",
      url: "/collections",
      icon: Blocks,
    },

    {
      title: "Bookmarks",
      url: "/bookmarks",
      icon: Sparkles,
    },
  ],
  navSecondary: [
    {
      title: "Settings",
      url: "/signin",
      icon: Settings2,
    },
    {
      title: "Subscribe",
      url: "/subscribe",
      icon: Calendar,
    },
    {
      title: "Help",
      url: "#",
      icon: MessageCircleQuestion,
    },
  ],
  favorites: [
    {
      name: "IT & Telecom Purchases",
      url: "/familles-achat/achats-it-telecoms",
      emoji: "💻",
    },
    {
      name: "Marketing & Communication",
      url: "/familles-achat/marketing-communication",
      emoji: "📢",
    },
    {
      name: "Logistics & Transport",
      url: "/familles-achat/logistique-transport",
      emoji: "🚚",
    },
    {
      name: "HR & Training",
      url: "/familles-achat/ressources-humaines-formation",
      emoji: "👥",
    },
    {
      name: "Book Notes & Reading List",
      url: "#",
      emoji: "📚",
    },
    {
      name: "Sustainable Gardening Tips & Plant Care",
      url: "#",
      emoji: "🌱",
    },
    {
      name: "Language Learning Progress & Resources",
      url: "#",
      emoji: "🗣️",
    },
    {
      name: "Home Renovation Ideas & Budget Tracker",
      url: "#",
      emoji: "🏠",
    },
    {
      name: "Personal Finance & Investment Portfolio",
      url: "#",
      emoji: "💰",
    },
    {
      name: "Movie & TV Show Watchlist with Reviews",
      url: "#",
      emoji: "🎬",
    },
    {
      name: "Daily Habit Tracker & Goal Setting",
      url: "#",
      emoji: "✅",
    },
  ],
}

export function AppSidebar({
  ...props
}) {
  return (
    <Sidebar className="border-r-0" {...props}>
      <SidebarHeader>
        <TeamSwitcher teams={data.teams} />
        <NavMain items={data.navMain} />
      </SidebarHeader>
      <SidebarContent>
        <NavFavorites favorites={data.favorites} />
        <NavSecondary items={data.navSecondary} className="mt-auto" />
      </SidebarContent>
      <SidebarRail />
    </Sidebar>
  );
}
