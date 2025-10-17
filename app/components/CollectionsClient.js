"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { 
  getAllCollections, 
  createCollection, 
  updateCollection, 
  deleteCollection, 
  getArticlesInCollection 
} from "../services/collectionService";
import EmailShareModal from "./EmailShareModal";
import EmailHistory from "./EmailHistory";
import emailService from "../services/emailService";
import { useNotification, NotificationContainer } from "./Notification";
import { Loader2 } from "lucide-react";
import { Button } from "./ui/button";

const LoadingSpinner = () => <Loader2 className="h-5 w-5 animate-spin" />;

export default function CollectionsClient({ initialCollections = [] }) {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [collections, setCollections] = useState(initialCollections);
  const [newCollectionName, setNewCollectionName] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const { showError, showSuccess, notifications, removeNotification } = useNotification();

  // Edit/Delete state
  const [editingCollection, setEditingCollection] = useState(null);
  const [editingName, setEditingName] = useState("");
  const [isUpdatingCollection, setIsUpdatingCollection] = useState(null); // id
  const [isDeletingCollection, setIsDeletingCollection] = useState(null); // id

  // Email modals state
  const [showEmailModal, setShowEmailModal] = useState(false);
  const [showEmailHistory, setShowEmailHistory] = useState(false);
  const [selectedCollection, setSelectedCollection] = useState(null);
  const [collectionArticles, setCollectionArticles] = useState([]);
  const [isSending, setIsSending] = useState(false);
  const [sendStatus, setSendStatus] = useState(null);

  useEffect(() => {
    if (status !== "authenticated") return;
    if (!session?.user?.tenantId) return;
    
    if (initialCollections.length === 0) {
      fetchCollections();
    }
  }, [status, session?.user?.tenantId, initialCollections]);

  const fetchCollections = async () => {
    try {
      console.log('[CollectionsPage] Fetching collections...');
      const data = await getAllCollections();
      console.log('[CollectionsPage] Collections fetched:', data);
      setCollections(data);
    } catch (e) {
      console.error('[CollectionsPage] Error fetching collections:', e);
      showError('Erreur lors du chargement des collections');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreateCollection = async (e) => {
    e.preventDefault();
    if (!newCollectionName.trim()) return;

    setIsCreating(true);
    try {
      const newCollection = await createCollection({
        name: newCollectionName.trim(),
        description: ''
      });
      setCollections(prev => [...prev, newCollection]);
      setNewCollectionName("");
      showSuccess('Collection créée avec succès');
    } catch (e) {
      console.error('[CollectionsPage] Error creating collection:', e);
      showError('Erreur lors de la création de la collection');
    } finally {
      setIsCreating(false);
    }
  };

  const handleUpdateCollection = async (collectionId) => {
    if (!editingName.trim()) return;

    setIsUpdatingCollection(collectionId);
    try {
      const updatedCollection = await updateCollection(collectionId, {
        name: editingName.trim()
      });
      setCollections(prev => 
        prev.map(c => c._id === collectionId ? updatedCollection : c)
      );
      setEditingCollection(null);
      setEditingName("");
      showSuccess('Collection mise à jour avec succès');
    } catch (e) {
      console.error('[CollectionsPage] Error updating collection:', e);
      showError('Erreur lors de la mise à jour de la collection');
    } finally {
      setIsUpdatingCollection(null);
    }
  };

  const handleDeleteCollection = async (collectionId) => {
    if (!confirm('Êtes-vous sûr de vouloir supprimer cette collection ?')) return;

    setIsDeletingCollection(collectionId);
    try {
      await deleteCollection(collectionId);
      setCollections(prev => prev.filter(c => c._id !== collectionId));
      showSuccess('Collection supprimée avec succès');
    } catch (e) {
      console.error('[CollectionsPage] Error deleting collection:', e);
      showError('Erreur lors de la suppression de la collection');
    } finally {
      setIsDeletingCollection(null);
    }
  };

  const handleEmailShare = async (collection) => {
    try {
      setSelectedCollection(collection);
      const articles = await getArticlesInCollection(collection._id);
      setCollectionArticles(articles);
      setShowEmailModal(true);
    } catch (e) {
      console.error('[CollectionsPage] Error fetching articles:', e);
      showError('Erreur lors du chargement des articles');
    }
  };

  const handleSendEmail = async (emailData) => {
    setIsSending(true);
    setSendStatus(null);
    
    try {
      const result = await emailService.sendCollectionEmail({
        ...emailData,
        collectionId: selectedCollection._id,
        articles: collectionArticles
      });
      
      setSendStatus(result);
      showSuccess('Email envoyé avec succès');
      setShowEmailModal(false);
    } catch (e) {
      console.error('[CollectionsPage] Error sending email:', e);
      showError('Erreur lors de l\'envoi de l\'email');
    } finally {
      setIsSending(false);
    }
  };

  if (status === "loading") return null;
  if (status !== "authenticated" || !session?.user?.tenantId) {
    return <div className="text-gray-500 text-sm p-4">Sign in to view collections.</div>;
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Mes Collections</h1>
        <p className="text-gray-600">Organisez et partagez vos articles favoris</p>
      </div>

      {/* Create Collection Form */}
      <div className="bg-white rounded-lg shadow-sm border p-6 mb-8">
        <h2 className="text-lg font-semibold mb-4">Créer une nouvelle collection</h2>
        <form onSubmit={handleCreateCollection} className="flex gap-4">
          <input
            type="text"
            value={newCollectionName}
            onChange={(e) => setNewCollectionName(e.target.value)}
            placeholder="Nom de la collection"
            className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            disabled={isCreating}
          />
          <Button
            type="submit"
            variant="primary"
            disabled={isCreating || !newCollectionName.trim()}
          >
            {isCreating ? <LoadingSpinner /> : null}
            {isCreating ? 'Création...' : 'Créer'}
          </Button>
        </form>
      </div>

      {/* Collections Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="bg-white rounded-lg shadow-sm border p-6 animate-pulse">
              <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
              <div className="h-3 bg-gray-200 rounded w-1/2 mb-4"></div>
              <div className="h-8 bg-gray-200 rounded"></div>
            </div>
          ))}
        </div>
      ) : collections.length === 0 ? (
        <div className="text-center py-12">
          <div className="text-gray-400 mb-4">
            <svg className="mx-auto h-12 w-12" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
            </svg>
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">Aucune collection</h3>
          <p className="text-gray-500 mb-6">Créez votre première collection pour organiser vos articles</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {collections.map((collection) => (
            <div key={collection._id} className="bg-white rounded-lg shadow-sm border p-6 hover:shadow-lg transition-shadow">
              {editingCollection === collection._id ? (
                <div className="space-y-4">
                  <input
                    type="text"
                    value={editingName}
                    onChange={(e) => setEditingName(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    autoFocus
                  />
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleUpdateCollection(collection._id)}
                      disabled={isUpdatingCollection === collection._id}
                      className="px-3 py-1 bg-green-600 text-white text-sm rounded hover:bg-green-700 disabled:opacity-50 flex items-center gap-1"
                    >
                      {isUpdatingCollection === collection._id ? <LoadingSpinner /> : null}
                      Sauvegarder
                    </button>
                    <button
                      onClick={() => {
                        setEditingCollection(null);
                        setEditingName("");
                      }}
                      className="px-3 py-1 bg-gray-500 text-white text-sm rounded hover:bg-gray-600"
                    >
                      Annuler
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="mb-4">
                    <h3 className="text-lg font-semibold text-gray-900 mb-1">{collection.name}</h3>
                    <p className="text-sm text-gray-500">
                      {collection.articleCount || 0} article{(collection.articleCount || 0) > 1 ? 's' : ''}
                    </p>
                  </div>
                  
                  <div className="space-y-2">
                    <button
                      onClick={() => router.push(`/collections/${collection._id}`)}
                      className="w-full px-3 py-2 bg-blue-600 text-white text-sm rounded hover:bg-blue-700 transition-colors"
                    >
                      Voir les articles
                    </button>
                    
                    <div className="flex gap-2">
                      <button
                        onClick={() => {
                          setEditingCollection(collection._id);
                          setEditingName(collection.name);
                        }}
                        className="px-3 py-2 bg-gray-600 text-white text-sm rounded hover:bg-gray-700 transition-colors"
                      >
                        ✏️
                      </button>
                      <button
                        onClick={() => handleDeleteCollection(collection._id)}
                        disabled={isDeletingCollection === collection._id}
                        className="px-3 py-2 bg-red-600 text-white text-sm rounded hover:bg-red-700 transition-colors disabled:opacity-50"
                      >
                        {isDeletingCollection === collection._id ? <LoadingSpinner /> : '🗑️'}
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Email Share Modal */}
      {showEmailModal && selectedCollection && (
        <EmailShareModal
          collection={selectedCollection}
          articles={collectionArticles}
          onSend={handleSendEmail}
          onClose={() => {
            setShowEmailModal(false);
            setSelectedCollection(null);
            setCollectionArticles([]);
          }}
          isSending={isSending}
          sendStatus={sendStatus}
        />
      )}

      {/* Email History Modal */}
      {showEmailHistory && (
        <EmailHistory
          onClose={() => setShowEmailHistory(false)}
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
