'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { sendDigestEmail } from '../services/sharingService';
// Removed useReadArticles import as we want to show total article count, not unread count
import FeedForm from './FeedForm';
import FeedEditForm from './FeedEditForm';
import Modal from './Modal';
import { getAllFeeds, deleteFeed, addFeed } from '../services/feedManagerService';
import { getAllArticles, getArticlesByFeed, getArticlesForFeed } from '../services/feedService';
import CollectionsList from './CollectionsList';
import { FeedLogo } from './FeedLogo';
import { 
  HomeIcon,
  MagnifyingGlassIcon,
  BookmarkIcon,
  ArchiveIcon,
  LightningBoltIcon,
  PersonIcon,
  GearIcon,
  Cross2Icon,
  PlusIcon,
  QuestionMarkIcon,
  BellIcon,
  HamburgerMenuIcon,
  FileTextIcon,
  Pencil2Icon,
  EnvelopeClosedIcon,
  Share1Icon,
  DownloadIcon
} from '@radix-ui/react-icons';

export default function Sidebar({ onFeedSelect, selectedFeedId, onCollectionSelect }) {
  const pathname = usePathname();
  const router = useRouter();
  const [searchTerm, setSearchTerm] = useState('');
  const [feeds, setFeeds] = useState([]);
  const [showFeedForm, setShowFeedForm] = useState(false);
  const [showEditForm, setShowEditForm] = useState(false);
  const [feedToEdit, setFeedToEdit] = useState(null);
  const [emailRecipient, setEmailRecipient] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [sendSuccess, setSendSuccess] = useState(false);
  const [sendError, setSendError] = useState(false);
  // Removed isArticleRead hook as we want to show total article count, not unread count

  // Fetch feeds, articles
  const fetchSidebarData = async () => {
    try {
      const feedsList = await getAllFeeds();
      const allArticles = await getAllArticles();

      // Build enriched feeds avec comptage correct du nombre total d'articles par feed
       const enrichedFeeds = await Promise.all(
         feedsList.map(async (feed) => {
           try {
             let totalCount = 0;
             // Pour tous les feeds, utiliser getArticlesForFeed pour obtenir le bon comptage avec filtrage
             const feedArticles = await getArticlesForFeed(feed);
             totalCount = feedArticles.length;
             return { ...feed, count: totalCount };
          } catch (error) {
            console.error(`Erreur lors du comptage des articles pour le feed ${feed.title}:`, error);
            return { ...feed, count: 0 };
          }
        })
      );
      
      const totalCount = allArticles.length;
       const newsfeed = { id: 'newsfeed', title: 'Tous les articles', count: totalCount, isPseudo: true };
      setFeeds([newsfeed, ...enrichedFeeds]);
    } catch (err) {
      console.error('Erreur fetchSidebarData:', err);
      setFeeds([]);
    }
  };

  useEffect(() => {
    fetchSidebarData();
    // Note: Real-time updates would need to be implemented with WebSocket or polling
    // For now, we'll refresh data periodically
    const interval = setInterval(fetchSidebarData, 30000); // Refresh every 30 seconds
    return () => {
      clearInterval(interval);
    };
  }, []);

  const handleDelete = async id => {
    if (id === 'newsfeed') return;
    await deleteFeed(id);
    setFeeds(fs => fs.filter(f => f.id !== id));
  };

  const handleFeedAdded = async data => {
    setShowFeedForm(false);
    await fetchSidebarData();
  };
  
  const handleFeedUpdated = async data => {
    setShowEditForm(false);
    setFeedToEdit(null);
    await fetchSidebarData();
  };
  
  const handleEdit = (feed, e) => {
    e.stopPropagation();
    setFeedToEdit(feed);
    setShowEditForm(true);
  };

  const handleSendEmail = async () => {
    if (!emailRecipient) return;
    setIsSending(true);
    try {
      const ok = await sendDigestEmail(emailRecipient, selectedFeedId); // Assuming selectedFeedId can be used as a context for the email
      setSendSuccess(ok);
      setSendError(!ok);
    } catch {
      setSendError(true);
    } finally {
      setIsSending(false);
      setTimeout(() => { setSendSuccess(false); setSendError(false); }, 3000);
    }
  };
  
  // Gérer la navigation entre les pages avec throttling
  const handleFeedSelect = (feedId, actualFeedId) => {
    // Prevent rapid navigation calls
    if (feedId && feedId !== 'newsfeed') {
      // Add small delay to prevent throttling
      setTimeout(() => {
        router.push(`/feeds/${feedId}`);
      }, 50);
    } else {
      // Pour le newsfeed ou autres cas spéciaux, aller au dashboard
      if (pathname !== '/dashboard') {
        setTimeout(() => {
          router.push('/dashboard');
          setTimeout(() => {
            if (onFeedSelect) onFeedSelect(feedId, actualFeedId);
          }, 100);
        }, 50);
      } else {
        if (onFeedSelect) onFeedSelect(feedId, actualFeedId);
      }
    }
  };
  
  // Gérer la sélection d'une collection
  const handleCollectionSelect = (collection) => {
    if (pathname !== '/dashboard') {
      router.push('/dashboard');
      // Utiliser setTimeout pour s'assurer que la navigation est terminée avant de sélectionner la collection
      setTimeout(() => {
        if (onCollectionSelect) onCollectionSelect(collection);
      }, 100);
    } else {
      if (onCollectionSelect) onCollectionSelect(collection);
    }
  };

  return (
    <div className="w-64 h-screen p-4 bg-white dark:bg-gray-900 border-r dark:border-gray-800 flex flex-col">
      {/* Header */}
      <div className="mb-6 pb-4 border-b border-gray-200 dark:border-gray-700">
        <div className="flex items-center space-x-2 mb-2">
          <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
            <FileTextIcon className="w-5 h-5 text-white" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-gray-900 dark:text-white">AchatNews</h2>
            <p className="text-xs text-gray-500 dark:text-gray-400">Veille achats intelligente</p>
          </div>
        </div>
      </div>
      
      {/* Navigation principale */}
      <nav className="mb-6 space-y-1">
        <div className="mb-3">
          <h3 className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2">Navigation</h3>
        </div>
        
        <Link href="/dashboard" className={`group flex items-center px-3 py-2.5 text-sm font-medium rounded-lg transition-all duration-200 ${
          pathname === '/dashboard' 
            ? 'bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300 border-r-2 border-blue-600' 
            : 'text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 hover:text-gray-900 dark:hover:text-white'
        }`}>
          <HomeIcon className={`mr-3 h-5 w-5 transition-colors ${
            pathname === '/dashboard' ? 'text-blue-600 dark:text-blue-400' : 'text-gray-400 group-hover:text-gray-500'
          }`} />
          Dashboard
          {pathname === '/dashboard' && (
            <div className="ml-auto w-2 h-2 bg-blue-600 rounded-full"></div>
          )}
        </Link>
        
        <Link href="/bookmarks" className={`group flex items-center px-3 py-2.5 text-sm font-medium rounded-lg transition-all duration-200 ${
          pathname === '/bookmarks' 
            ? 'bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300 border-r-2 border-blue-600' 
            : 'text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 hover:text-gray-900 dark:hover:text-white'
        }`}>
          <BookmarkIcon className={`mr-3 h-5 w-5 transition-colors ${
            pathname === '/bookmarks' ? 'text-blue-600 dark:text-blue-400' : 'text-gray-400 group-hover:text-gray-500'
          }`} />
          Favoris
          {pathname === '/bookmarks' && (
            <div className="ml-auto w-2 h-2 bg-blue-600 rounded-full"></div>
          )}
        </Link>
        
        <Link href="/folders" className={`group flex items-center px-3 py-2.5 text-sm font-medium rounded-lg transition-all duration-200 ${
          pathname === '/folders' 
            ? 'bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300 border-r-2 border-blue-600' 
            : 'text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 hover:text-gray-900 dark:hover:text-white'
        }`}>
          <ArchiveIcon className={`mr-3 h-5 w-5 transition-colors ${
            pathname === '/folders' ? 'text-blue-600 dark:text-blue-400' : 'text-gray-400 group-hover:text-gray-500'
          }`} />
          Dossiers
          {pathname === '/folders' && (
            <div className="ml-auto w-2 h-2 bg-blue-600 rounded-full"></div>
          )}
        </Link>
        

      </nav>
      {/* Feeds List */}
      <div className="mb-4">
        <div className="flex items-center justify-between mb-3">
          <h4 className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Sources RSS</h4>
          <span className="text-xs text-gray-400 bg-gray-100 dark:bg-gray-800 px-2 py-1 rounded-full">
            {feeds.length > 0 ? feeds.length - 1 : 0}
          </span>
        </div>
        <button 
          onClick={()=>setShowFeedForm(true)} 
          className="w-full py-2.5 px-3 bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 text-white rounded-lg text-sm font-medium transition-all duration-200 flex items-center justify-center space-x-2 shadow-sm hover:shadow-md"
        >
          <PlusIcon className="w-4 h-4" />
          <span>Nouveau feed</span>
        </button>
        <Modal 
          isOpen={showFeedForm} 
          onClose={()=>setShowFeedForm(false)}
          size="xl"
          variant="form"
        >
          <FeedForm onClose={()=>setShowFeedForm(false)} onFeedAdded={handleFeedAdded} />
        </Modal>
        
        <Modal 
          isOpen={showEditForm} 
          onClose={()=>setShowEditForm(false)}
          size="xl"
          variant="form"
        >
          <FeedEditForm 
            feed={feedToEdit} 
            onClose={()=>setShowEditForm(false)} 
            onSuccess={handleFeedUpdated}
            onFeedUpdated={handleFeedUpdated} 
          />
        </Modal>
        <ul className="mt-3 space-y-1">
          {feeds.map(feed=> (
            <li key={feed.id} className={`group relative rounded-lg transition-all duration-200 ${
              selectedFeedId === feed.id 
                ? 'bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800' 
                : 'hover:bg-gray-50 dark:hover:bg-gray-800 border border-transparent'
            }`}>
              <div 
                onClick={()=>handleFeedSelect(feed.id, feed.isPseudo ? null : feed.id)} 
                className="flex items-center p-3 cursor-pointer"
              >
                <div className="flex items-center flex-1 min-w-0">
                  <div className="flex-shrink-0 mr-3">
                    {feed.isPseudo ? (
                      <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg flex items-center justify-center">
                        <FileTextIcon className="w-4 h-4 text-white" />
                      </div>
                    ) : (
                      <FeedLogo feedUrl={feed.url} sourceType={feed.sourceType} />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className={`text-sm font-medium truncate ${
                      selectedFeedId === feed.id 
                        ? 'text-blue-700 dark:text-blue-300' 
                        : 'text-gray-900 dark:text-white'
                    }`}>
                      {feed.title}
                    </p>
                    {!feed.isPseudo && (
                      <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                        {feed.url ? new URL(feed.url).hostname : 'Source personnalisée'}
                      </p>
                    )}
                  </div>
                </div>
                
                <div className="flex items-center space-x-2">
                  <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                    feed.count > 0 
                      ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-300' 
                      : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400'
                  }`}>
                    {feed.count}
                  </span>
                  
                  {!feed.isPseudo && (
                    <div className="flex items-center space-x-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button onClick={(e) => handleEdit(feed, e)} className="text-gray-400 hover:text-blue-500 dark:hover:text-blue-400 p-1 rounded-md transition-colors">
                          <Pencil2Icon className="w-4 h-4" />
                        </button>
                        <button onClick={() => handleDelete(feed.id)} className="text-gray-400 hover:text-red-500 dark:hover:text-red-400 p-1 rounded-md transition-colors">
                          <TrashIcon className="w-4 h-4" />
                        </button>
                    </div>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ul>
      </div>
      
      {/* Collections */}
      <div className="mb-4">
        <div className="flex items-center justify-between mb-3">
          <h4 className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Dossiers</h4>
        </div>
        <CollectionsList onSelectCollection={handleCollectionSelect} />
      </div>
      
      {/* Share Section */}
      <div className="mt-6 pt-6 border-t border-gray-200 dark:border-gray-700">
        <div className="flex items-center justify-between mb-4">
          <h4 className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Partage & Export</h4>
        </div>
        
        <div className="space-y-3">
          <button 
            onClick={handleSendEmail} 
            disabled={isSending}
            className="w-full bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white px-4 py-3 rounded-lg text-sm font-medium transition-all duration-200 flex items-center justify-center space-x-2 shadow-sm hover:shadow-md disabled:opacity-50"
          >
            <EnvelopeClosedIcon className="w-4 h-4" />
            <span>{isSending ? 'Envoi...' : 'Envoyer digest par email'}</span>
          </button>
          
          {selectedFeedId && (
            <input 
              type="email" 
              value={emailRecipient} 
              onChange={e=>setEmailRecipient(e.target.value)} 
              placeholder="Email destinataire" 
              className="w-full p-3 border border-gray-300 dark:border-gray-600 rounded-lg text-sm bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200" 
            />
          )}
          
          {sendSuccess && <p className="text-green-600 dark:text-green-400 text-sm flex items-center space-x-1"><span>✓</span><span>Envoyé avec succès</span></p>}
          {sendError && <p className="text-red-600 dark:text-red-400 text-sm flex items-center space-x-1"><span>✗</span><span>Erreur lors de l'envoi</span></p>}
          
          <button className="w-full bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 px-4 py-3 rounded-lg text-sm font-medium transition-all duration-200 flex items-center justify-center space-x-2">
            <Share1Icon className="w-4 h-4" />
            <span>Partager la sélection</span>
          </button>
          
          <button className="w-full bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 px-4 py-3 rounded-lg text-sm font-medium transition-all duration-200 flex items-center justify-center space-x-2">
            <DownloadIcon className="w-4 h-4" />
            <span>Exporter en PDF</span>
          </button>
        </div>
      </div>
    </div>
  );
}
