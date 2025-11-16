'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useSession, signOut } from 'next-auth/react';
import { sendDigestEmail } from '../services/sharingService';
import FeedForm from './FeedForm';
import FeedEditForm from './FeedEditForm';
import Modal from './Modal';
import { getAllFeeds, deleteFeed, addFeed } from '../services/feedManagerService';
import { getAllArticles, getArticlesByFeed, getArticlesForFeed } from '../services/feedService';
import CollectionsList from './CollectionsList';
import { FeedLogo } from './FeedLogo';
import { 
  Home,
  Search,
  Bookmark,
  Archive,
  Zap,
  User,
  Settings,
  X,
  Plus,
  HelpCircle,
  Bell,
  Menu,
  FileText,
  Edit,
  Mail,
  Share,
  Download,
  Trash2,
  Activity,
  Building2,
  ShieldCheck,
  LayoutDashboard,
  Users2,
  BarChart3
} from 'lucide-react';

import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  SidebarInput,
} from './ui/sidebar';

const PRIMARY_NAVIGATION = [
  { name: 'Executive Dashboard', href: '/dashboard', icon: Home },
  { name: 'Intelligence Sources', href: '/feeds', icon: Activity },
  { name: 'Dossiers', href: '/folders', icon: Archive },
  { name: 'Global Search', href: '/search', icon: Search },
  { name: 'Bookmarks', href: '/bookmarks', icon: Bookmark },
];

const SUPERADMIN_NAVIGATION = [
  { name: 'System Dashboard', href: '/admin/system', icon: LayoutDashboard },
  { name: 'User Management', href: '/admin/users', icon: Users2 },
  { name: 'System Settings', href: '/admin/settings', icon: Settings2 },
];

const ORG_ADMIN_NAVIGATION = [
  { name: 'Organization', href: '/admin/organization', icon: Building2 },
  { name: 'Team Management', href: '/admin/users', icon: Users2 },
  { name: 'Security', href: '/admin/security', icon: ShieldCheck },
];

export default function AppSidebar({ variant = 'sidebar', onFeedSelect, selectedFeedId, onCollectionSelect }) {
  const [feeds, setFeeds] = useState([]);
  const [articles, setArticles] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showFeedForm, setShowFeedForm] = useState(false);
  const [editingFeed, setEditingFeed] = useState(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [feedToDelete, setFeedToDelete] = useState(null);
  
  const pathname = usePathname();
  const router = useRouter();
  const { data: session } = useSession();
  const user = session?.user;

  useEffect(() => {
    loadFeeds();
    loadArticles();
  }, []);

  const loadFeeds = async () => {
    try {
      const allFeeds = await getAllFeeds();
      setFeeds(allFeeds);
    } catch (error) {
      console.error('Erreur lors du chargement des feeds:', error);
    }
  };

  const loadArticles = async () => {
    try {
      const allArticles = await getAllArticles();
      setArticles(allArticles);
    } catch (error) {
      console.error('Erreur lors du chargement des articles:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleFeedSelect = (feedId, actualFeedId) => {
    // Add throttling to prevent rapid navigation
    setTimeout(() => {
      if (pathname !== '/dashboard') {
        router.push('/dashboard');
        setTimeout(() => {
          if (onFeedSelect) onFeedSelect(feedId, actualFeedId);
        }, 100);
      } else {
        if (onFeedSelect) onFeedSelect(feedId, actualFeedId);
      }
    }, 50);
  };

  const handleCollectionSelect = (collection) => {
    // Add throttling to prevent rapid navigation
    setTimeout(() => {
      if (pathname !== '/dashboard') {
        router.push('/dashboard');
        setTimeout(() => {
          if (onCollectionSelect) onCollectionSelect(collection);
        }, 100);
      } else {
        if (onCollectionSelect) onCollectionSelect(collection);
      }
    }, 50);
  };

  const handleEditFeed = (feed) => {
    setEditingFeed(feed);
    setShowEditModal(true);
  };

  const handleDeleteFeed = (feed) => {
    setFeedToDelete(feed);
    setShowDeleteModal(true);
  };

  const confirmDeleteFeed = async () => {
    if (feedToDelete) {
      try {
        await deleteFeed(feedToDelete.id);
        await loadFeeds();
        setShowDeleteModal(false);
        setFeedToDelete(null);
      } catch (error) {
        console.error('Erreur lors de la suppression du feed:', error);
      }
    }
  };

  const handleSendEmail = async () => {
    try {
      const result = await sendDigestEmail();
      if (result.success) {
        console.log('Email envoyé avec succès');
      } else {
        console.error('Erreur lors de l\'envoi de l\'email:', result.error);
      }
    } catch (error) {
      console.error('Erreur lors de l\'envoi de l\'email:', error);
    }
  };

  const renderNavItem = (item) => {
    const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`);
    const Icon = item.icon;
    return (
      <SidebarMenuItem key={item.href}>
        <SidebarMenuButton asChild isActive={isActive}>
          <Link href={item.href}>
            <Icon className="mr-3 h-5 w-5" />
            {item.name}
          </Link>
        </SidebarMenuButton>
      </SidebarMenuItem>
    );
  };

  return (
    <>
      <Sidebar variant={variant} className="flex-shrink-0">
        <SidebarHeader>
          <div className="flex items-center space-x-2 mb-2">
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
              <FileTextIcon className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white">AchatNews</h2>
              <p className="text-xs text-gray-500 dark:text-gray-400">Intelligence Executive</p>
            </div>
          </div>
        </SidebarHeader>
        
        <SidebarContent>
          {/* Navigation principale */}
          <SidebarGroup>
            <SidebarGroupLabel>Navigation</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {PRIMARY_NAVIGATION.map(renderNavItem)}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>

          {/* Navigation admin basée sur le rôle */}
          {(() => {
            // Show admin navigation based on user role
            if (user?.role === 'superadmin') {
              return (
                <SidebarGroup>
                  <SidebarGroupLabel>System Admin</SidebarGroupLabel>
                  <SidebarGroupContent>
                    <SidebarMenu>
                      {SUPERADMIN_NAVIGATION.map(renderNavItem)}
                    </SidebarMenu>
                  </SidebarGroupContent>
                </SidebarGroup>
              );
            } else if (user?.organizationRole === 'admin' || user?.organizationRole === 'owner') {
              return (
                <SidebarGroup>
                  <SidebarGroupLabel>Organization Admin</SidebarGroupLabel>
                  <SidebarGroupContent>
                    <SidebarMenu>
                      {ORG_ADMIN_NAVIGATION.map(renderNavItem)}
                    </SidebarMenu>
                  </SidebarGroupContent>
                </SidebarGroup>
              );
            }
            return null;
          })()}

          {/* Feeds List */}
          <SidebarGroup>
            <div className="flex items-center justify-between mb-3">
              <SidebarGroupLabel>Sources RSS</SidebarGroupLabel>
              <span className="text-xs text-gray-400 bg-gray-100 dark:bg-gray-800 px-2 py-1 rounded-full">
                {feeds.length > 0 ? feeds.length - 1 : 0}
              </span>
            </div>
            <SidebarGroupContent>
              <button 
                onClick={()=>setShowFeedForm(true)} 
                className="w-full py-2.5 px-3 bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 text-white rounded-lg text-sm font-medium transition-all duration-200 flex items-center justify-center space-x-2 shadow-sm hover:shadow-md mb-3"
              >
                <PlusIcon className="w-4 h-4" />
                <span>Nouveau feed</span>
              </button>
              
              <SidebarMenu>
                {feeds.map(feed => (
                  <SidebarMenuItem key={feed.id}>
                    <SidebarMenuButton 
                      asChild
                      isActive={selectedFeedId === feed.id}
                      onClick={()=>handleFeedSelect(feed.id, feed.isPseudo ? null : feed.id)}
                      className="w-full justify-start p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors"
                    >
                      <div className="flex items-center space-x-3 w-full">
                        <FeedLogo feed={feed} className="w-5 h-5 flex-shrink-0" />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                            {feed.name}
                          </p>
                          <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                            {feed.url}
                          </p>
                        </div>
                        <div className="flex items-center space-x-1">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleEditFeed(feed);
                            }}
                            className="p-1 hover:bg-gray-200 dark:hover:bg-gray-700 rounded transition-colors"
                            title="Modifier"
                          >
                            <Pencil2Icon className="w-3 h-3 text-gray-500" />
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteFeed(feed);
                            }}
                            className="p-1 hover:bg-red-100 dark:hover:bg-red-900 rounded transition-colors"
                            title="Supprimer"
                          >
                            <TrashIcon className="w-3 h-3 text-red-500" />
                          </button>
                        </div>
                      </div>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
          
          {/* Collections */}
          <SidebarGroup>
            <SidebarGroupLabel>Dossiers</SidebarGroupLabel>
            <SidebarGroupContent>
              <CollectionsList onSelectCollection={handleCollectionSelect} />
            </SidebarGroupContent>
          </SidebarGroup>
          
          {/* Share Section */}
          <SidebarGroup>
            <SidebarGroupLabel>Partage & Export</SidebarGroupLabel>
            <SidebarGroupContent>
              <div className="space-y-3">
                <button 
                  onClick={handleSendEmail} 
                  className="w-full py-2.5 px-3 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white rounded-lg text-sm font-medium transition-all duration-200 flex items-center justify-center space-x-2 shadow-sm hover:shadow-md"
                >
                  <EnvelopeClosedIcon className="w-4 h-4" />
                  <span>Email Digest</span>
                </button>
                
                <button 
                  onClick={() => {
                    // Export functionality
                    console.log('Export PDF');
                  }} 
                  className="w-full py-2.5 px-3 bg-gradient-to-r from-purple-600 to-purple-700 hover:from-purple-700 hover:to-purple-800 text-white rounded-lg text-sm font-medium transition-all duration-200 flex items-center justify-center space-x-2 shadow-sm hover:shadow-md"
                >
                  <DownloadIcon className="w-4 h-4" />
                  <span>Export PDF</span>
                </button>
              </div>
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarContent>
        <SidebarRail />
      </Sidebar>
      
      {/* Modals */}
      {showFeedForm && (
        <Modal isOpen={showFeedForm} onClose={() => setShowFeedForm(false)}>
          <FeedForm 
            onSuccess={() => {
              setShowFeedForm(false);
              loadFeeds();
            }}
            onCancel={() => setShowFeedForm(false)}
          />
        </Modal>
      )}

      {showEditModal && editingFeed && (
        <Modal isOpen={showEditModal} onClose={() => setShowEditModal(false)}>
          <FeedEditForm 
            feed={editingFeed}
            onSuccess={() => {
              setShowEditModal(false);
              setEditingFeed(null);
              loadFeeds();
            }}
            onCancel={() => {
              setShowEditModal(false);
              setEditingFeed(null);
            }}
          />
        </Modal>
      )}

      {showDeleteModal && feedToDelete && (
        <Modal isOpen={showDeleteModal} onClose={() => setShowDeleteModal(false)}>
          <div className="p-6">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              Confirmer la suppression
            </h3>
            <p className="text-gray-600 dark:text-gray-400 mb-6">
              Êtes-vous sûr de vouloir supprimer le feed "{feedToDelete.name}" ? Cette action est irréversible.
            </p>
            <div className="flex justify-end space-x-3">
              <button
                onClick={() => setShowDeleteModal(false)}
                className="px-4 py-2 text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200 transition-colors"
              >
                Annuler
              </button>
              <button
                onClick={confirmDeleteFeed}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors"
              >
                Supprimer
              </button>
            </div>
          </div>
        </Modal>
      )}
    </>
  );
}
