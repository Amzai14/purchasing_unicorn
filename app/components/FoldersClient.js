'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { useSession } from 'next-auth/react';
import { 
  getAllCollections, 
  createCollection, 
  updateCollection, 
  deleteCollection,
  getArticlesInCollection 
} from '../services/collectionService';
import { useNotification, NotificationContainer } from './Notification';
import { Loader2 } from 'lucide-react';

// Import child components (will be created)
import { FoldersSidebar } from './FoldersSidebar';
import WelcomeView from './folders/WelcomeView';
import FolderDetailView from './folders/FolderDetailView';
import SubfolderDetailView from './folders/SubfolderDetailView';
import MultiFolderEmailModal from './folders/MultiFolderEmailModal';
import SingleSubfolderEmailModal from './folders/SingleSubfolderEmailModal';

const LoadingSpinner = () => <Loader2 className="h-5 w-5 animate-spin" />;

export default function FoldersClient({ initialFolders = [] }) {
  const { data: session, status } = useSession();
  const { showError, showSuccess, notifications, removeNotification } = useNotification();

  // State management
  const [folders, setFolders] = useState(initialFolders);
  const [subfolders, setSubfolders] = useState([]);
  const [selectedFolder, setSelectedFolder] = useState(null);
  const [selectedSubfolder, setSelectedSubfolder] = useState(null);
  const [viewMode, setViewMode] = useState('welcome'); // 'welcome' | 'folder' | 'subfolder'
  const [isLoading, setIsLoading] = useState(false);

  // Email modal state
  const [showMultiFolderModal, setShowMultiFolderModal] = useState(false);
  const [showSubfolderModal, setShowSubfolderModal] = useState(false);
  const [emailContext, setEmailContext] = useState(null);

  // Fetch folders on mount and when session changes
  useEffect(() => {
    if (status === 'loading') return;
    fetchFolders();
  }, [status, session?.user?.tenantId]);

  // Listen for collection changes
  useEffect(() => {
    const handleCollectionsChanged = () => {
      fetchFolders();
    };

    if (typeof window !== 'undefined') {
      window.addEventListener('collections-changed', handleCollectionsChanged);
    }

    return () => {
      if (typeof window !== 'undefined') {
        window.removeEventListener('collections-changed', handleCollectionsChanged);
      }
    };
  }, []);

  const fetchFolders = useCallback(async () => {
    try {
      setIsLoading(true);
      const data = await getAllCollections();
      
      // Separate folders (parent collections) and subfolders (child collections)
      const parentFolders = data.filter(item => !item.parentCollection);
      const childSubfolders = data.filter(item => item.parentCollection);
      
      setFolders(parentFolders);
      setSubfolders(childSubfolders);
    } catch (error) {
      console.error('[FoldersClient] Error fetching folders:', error);
      showError('Erreur lors du chargement des dossiers');
    } finally {
      setIsLoading(false);
    }
  }, [showError]);

  // Folder CRUD operations
  const handleCreateFolder = useCallback(async (folderData) => {
    try {
      const newFolder = await createCollection({
        name: folderData.name,
        description: folderData.description || '',
        color: folderData.color || '#3B82F6',
        icon: folderData.icon || '📁',
        isPublic: folderData.isPublic || false
      });
      
      setFolders(prev => [...prev, newFolder]);
      showSuccess('Dossier créé avec succès');
      return newFolder;
    } catch (error) {
      console.error('[FoldersClient] Error creating folder:', error);
      showError('Erreur lors de la création du dossier');
      throw error;
    }
  }, [showSuccess, showError]);

  const handleUpdateFolder = useCallback(async (folderId, updateData) => {
    try {
      const updatedFolder = await updateCollection(folderId, updateData);
      
      setFolders(prev => 
        prev.map(f => (f._id === folderId || f.id === folderId) ? updatedFolder : f)
      );
      
      if (selectedFolder?._id === folderId || selectedFolder?.id === folderId) {
        setSelectedFolder(updatedFolder);
      }
      
      showSuccess('Dossier mis à jour avec succès');
      return updatedFolder;
    } catch (error) {
      console.error('[FoldersClient] Error updating folder:', error);
      showError('Erreur lors de la mise à jour du dossier');
      throw error;
    }
  }, [selectedFolder, showSuccess, showError]);

  const handleDeleteFolder = useCallback(async (folderId) => {
    if (!confirm('Êtes-vous sûr de vouloir supprimer ce dossier ?')) return;

    try {
      await deleteCollection(folderId);
      
      setFolders(prev => prev.filter(f => f._id !== folderId && f.id !== folderId));
      
      if (selectedFolder?._id === folderId || selectedFolder?.id === folderId) {
        setSelectedFolder(null);
        setViewMode('welcome');
      }
      
      showSuccess('Dossier supprimé avec succès');
    } catch (error) {
      console.error('[FoldersClient] Error deleting folder:', error);
      showError('Erreur lors de la suppression du dossier');
      throw error;
    }
  }, [selectedFolder, showSuccess, showError]);

  // Subfolder CRUD operations
  const handleCreateSubfolder = useCallback(async (subfolderData) => {
    try {
      const newSubfolder = await createCollection({
        name: subfolderData.name,
        description: subfolderData.description || '',
        color: subfolderData.color || '#3B82F6',
        icon: subfolderData.icon || '📄',
        parentCollection: subfolderData.parentFolderId,
        isPublic: subfolderData.isPublic || false
      });
      
      setSubfolders(prev => [...prev, newSubfolder]);
      showSuccess('Sous-dossier créé avec succès');
      return newSubfolder;
    } catch (error) {
      console.error('[FoldersClient] Error creating subfolder:', error);
      showError('Erreur lors de la création du sous-dossier');
      throw error;
    }
  }, [showSuccess, showError]);

  const handleUpdateSubfolder = useCallback(async (subfolderId, updateData) => {
    try {
      const updatedSubfolder = await updateCollection(subfolderId, updateData);
      
      setSubfolders(prev => 
        prev.map(sf => (sf._id === subfolderId || sf.id === subfolderId) ? updatedSubfolder : sf)
      );
      
      if (selectedSubfolder?._id === subfolderId || selectedSubfolder?.id === subfolderId) {
        setSelectedSubfolder(updatedSubfolder);
      }
      
      showSuccess('Sous-dossier mis à jour avec succès');
      return updatedSubfolder;
    } catch (error) {
      console.error('[FoldersClient] Error updating subfolder:', error);
      showError('Erreur lors de la mise à jour du sous-dossier');
      throw error;
    }
  }, [selectedSubfolder, showSuccess, showError]);

  const handleDeleteSubfolder = useCallback(async (subfolderId) => {
    if (!confirm('Êtes-vous sûr de vouloir supprimer ce sous-dossier ?')) return;

    try {
      await deleteCollection(subfolderId);
      
      setSubfolders(prev => prev.filter(sf => sf._id !== subfolderId && sf.id !== subfolderId));
      
      if (selectedSubfolder?._id === subfolderId || selectedSubfolder?.id === subfolderId) {
        setSelectedSubfolder(null);
        setViewMode('folder');
      }
      
      showSuccess('Sous-dossier supprimé avec succès');
    } catch (error) {
      console.error('[FoldersClient] Error deleting subfolder:', error);
      showError('Erreur lors de la suppression du sous-dossier');
      throw error;
    }
  }, [selectedSubfolder, showSuccess, showError]);

  // Navigation handlers
  const handleFolderSelect = useCallback((folder) => {
    setSelectedFolder(folder);
    setSelectedSubfolder(null);
    setViewMode('folder');
  }, []);

  const handleSubfolderSelect = useCallback((subfolder) => {
    setSelectedSubfolder(subfolder);
    setViewMode('subfolder');
  }, []);

  const handleBackToWelcome = useCallback(() => {
    setSelectedFolder(null);
    setSelectedSubfolder(null);
    setViewMode('welcome');
  }, []);

  const handleBackToFolder = useCallback(() => {
    setSelectedSubfolder(null);
    setViewMode('folder');
  }, []);

  // Email handlers
  const handleOpenMultiFolderEmail = useCallback((folder) => {
    setEmailContext(folder);
    setShowMultiFolderModal(true);
  }, []);

  const handleOpenSubfolderEmail = useCallback((subfolder) => {
    setEmailContext(subfolder);
    setShowSubfolderModal(true);
  }, []);

  const handleCloseMultiFolderModal = useCallback(() => {
    setShowMultiFolderModal(false);
    setEmailContext(null);
  }, []);

  const handleCloseSubfolderModal = useCallback(() => {
    setShowSubfolderModal(false);
    setEmailContext(null);
  }, []);

  // Get subfolders for a specific folder
  const getSubfoldersForFolder = useCallback((folderId) => {
    return subfolders.filter(sf => 
      sf.parentCollection === folderId || 
      sf.parentCollection?._id === folderId ||
      sf.parentCollection?.id === folderId
    );
  }, [subfolders]);

  // Compute stats
  const stats = useMemo(() => {
    const totalFolders = folders.length;
    const totalSubfolders = subfolders.length;
    const totalArticles = [...folders, ...subfolders].reduce((sum, item) => {
      return sum + (item.articlesCount || item.computedArticlesCount || 0);
    }, 0);

    return {
      totalFolders,
      totalSubfolders,
      totalArticles
    };
  }, [folders, subfolders]);

  // Render main content based on view mode
  const renderMainContent = () => {
    if (isLoading && folders.length === 0) {
      return (
        <div className="flex items-center justify-center h-full">
          <LoadingSpinner />
        </div>
      );
    }

    switch (viewMode) {
      case 'folder':
        return selectedFolder ? (
          <FolderDetailView
            folder={selectedFolder}
            subfolders={getSubfoldersForFolder(selectedFolder._id || selectedFolder.id)}
            onSubfolderSelect={handleSubfolderSelect}
            onCreateSubfolder={handleCreateSubfolder}
            onUpdateFolder={handleUpdateFolder}
            onDeleteFolder={handleDeleteFolder}
            onOpenMultiFolderEmail={handleOpenMultiFolderEmail}
            onBack={handleBackToWelcome}
          />
        ) : null;

      case 'subfolder':
        return selectedSubfolder ? (
          <SubfolderDetailView
            subfolder={selectedSubfolder}
            parentFolder={selectedFolder}
            onUpdateSubfolder={handleUpdateSubfolder}
            onDeleteSubfolder={handleDeleteSubfolder}
            onOpenSubfolderEmail={handleOpenSubfolderEmail}
            onBack={handleBackToFolder}
          />
        ) : null;

      case 'welcome':
      default:
        return (
          <WelcomeView
            stats={stats}
            onCreateFolder={handleCreateFolder}
          />
        );
    }
  };

  if (status === 'loading') {
    return (
      <div className="flex items-center justify-center h-screen">
        <LoadingSpinner />
      </div>
    );
  }

  if (status !== 'authenticated' || !session?.user?.id) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Accès non autorisé</h1>
          <p className="text-gray-600">Vous devez être connecté pour accéder à cette page.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-gray-50">
      {/* Sidebar */}
      <FoldersSidebar
        folders={folders}
        subfolders={subfolders}
        selectedFolder={selectedFolder}
        selectedSubfolder={selectedSubfolder}
        onFolderSelect={handleFolderSelect}
        onSubfolderSelect={handleSubfolderSelect}
        onCreateFolder={handleCreateFolder}
        onOpenMultiFolderEmail={handleOpenMultiFolderEmail}
        getSubfoldersForFolder={getSubfoldersForFolder}
      />

      {/* Main Content */}
      <div className="flex-1 overflow-auto">
        {renderMainContent()}
      </div>

      {/* Multi-Folder Email Modal */}
      {showMultiFolderModal && emailContext && (
        <MultiFolderEmailModal
          isOpen={showMultiFolderModal}
          onClose={handleCloseMultiFolderModal}
          folder={emailContext}
          subfolders={getSubfoldersForFolder(emailContext._id || emailContext.id)}
          onSuccess={() => {
            showSuccess('Email envoyé avec succès');
            handleCloseMultiFolderModal();
          }}
        />
      )}

      {/* Single Subfolder Email Modal */}
      {showSubfolderModal && emailContext && (
        <SingleSubfolderEmailModal
          isOpen={showSubfolderModal}
          onClose={handleCloseSubfolderModal}
          subfolder={emailContext}
          onSuccess={() => {
            showSuccess('Email envoyé avec succès');
            handleCloseSubfolderModal();
          }}
        />
      )}

      {/* Notifications */}
      <NotificationContainer
        notifications={notifications}
        onRemove={removeNotification}
      />
    </div>
  );
}
