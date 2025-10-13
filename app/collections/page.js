"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { withAuth } from "../hooks/useAuth";
import { 
  getAllCollections, 
  createCollection, 
  updateCollection, 
  deleteCollection, 
  getArticlesInCollection 
} from "../services/collectionService";
import EmailShareModal from "../components/EmailShareModal";
import EmailHistory from "../components/EmailHistory";
import emailService from "../services/emailService";
import { useNotification, NotificationContainer } from "../components/Notification";
import { Loader2 } from "lucide-react";

const LoadingSpinner = () => <Loader2 className="h-5 w-5 animate-spin" />;

function CollectionsPage() {
  const router = useRouter();
  const [collections, setCollections] = useState([]);
  const [newCollectionName, setNewCollectionName] = useState("");
  const [isLoading, setIsLoading] = useState(true);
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
    const fetchCollections = async () => {
      try {
        console.log('[CollectionsPage] Fetching collections...');
        const data = await getAllCollections();
        console.log('[CollectionsPage] Collections fetched:', data);
        setCollections(data);
      } catch (e) {
        console.error("Error fetching collections:", e);
        console.error("Error details:", {
          message: e.message,
          stack: e.stack,
          name: e.name
        });
        showError(`Erreur lors du chargement des collections: ${e.message || 'Erreur inconnue'}`);
      } finally {
        setIsLoading(false);
      }
    };
    fetchCollections();
    const onCollectionsChanged = () => {
      fetchCollections();
    };
    window.addEventListener("collections-changed", onCollectionsChanged);
    return () => window.removeEventListener("collections-changed", onCollectionsChanged);
  }, []);

  const handleCreate = async () => {
    const name = newCollectionName.trim();
    if (name.length < 3 || name.length > 100) {
      showError("Le nom de la collection doit contenir entre 3 et 100 caractères");
      return;
    }
    if (collections.some((c) => c.name.toLowerCase() === name.toLowerCase())) {
      showError("Une collection avec ce nom existe déjà");
      return;
    }
    setIsCreating(true);
    try {
      console.log('[CollectionsPage] Creating collection with name:', name);
      const created = await createCollection({ name });
      console.log('[CollectionsPage] Collection created:', created);
      const normalized = { ...created, id: created.id || created._id };
      console.log('[CollectionsPage] Normalized collection:', normalized);
      setCollections((prev) => {
        const newCollections = [...prev, normalized];
        console.log('[CollectionsPage] Updated collections list:', newCollections);
        return newCollections;
      });
      setNewCollectionName("");
      showSuccess("Collection créée avec succès");
      // Navigate to the new collection detail page for clear URL history
      if (normalized.id) router.push(`/collections/${normalized.id}`);
    } catch (e) {
      console.error("Create collection error:", e);
      showError(e.message || "Erreur lors de la création de la collection");
    } finally {
      setIsCreating(false);
    }
  };

  const handleUpdate = async (id, name) => {
    const trimmed = (name || "").trim();
    if (!trimmed || trimmed.length < 3 || trimmed.length > 100) {
      showError("Le nom de la collection doit contenir entre 3 et 100 caractères");
      return;
    }
    if (collections.some((c) => (c.id || c._id) !== id && c.name.toLowerCase() === trimmed.toLowerCase())) {
      showError("Une collection avec ce nom existe déjà");
      return;
    }
    setIsUpdatingCollection(id);
    try {
      const updated = await updateCollection(id, { name: trimmed });
      const uid = updated.id || updated._id;
      setCollections((prev) => prev.map((c) => ((c.id || c._id) === uid ? { ...c, ...updated, id: uid } : c)));
      setEditingCollection(null);
      setEditingName("");
      showSuccess("Collection mise à jour");
    } catch (e) {
      console.error("Update collection error:", e);
      showError(e.message || "Erreur lors de la mise à jour");
    } finally {
      setIsUpdatingCollection(null);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm("Êtes-vous sûr de vouloir supprimer cette collection ?")) return;
    setIsDeletingCollection(id);
    const before = collections;
    setCollections((prev) => prev.filter((c) => (c.id || c._id) !== id));
    try {
      await deleteCollection(id);
      showSuccess("Collection supprimée");
    } catch (e) {
      console.error("Delete collection error:", e);
      setCollections(before);
      showError(e.message || "Erreur lors de la suppression");
    } finally {
      setIsDeletingCollection(null);
    }
  };

  const openEmailModal = async (collection) => {
    const cid = collection.id || collection._id;
    try {
      setSelectedCollection(collection);
      setShowEmailModal(true);
      // Load articles for the modal
      const articles = await getArticlesInCollection(cid);
      setCollectionArticles(articles);
      setSendStatus(null);
    } catch (e) {
      console.error("Error loading collection articles for email:", e);
      showError("Erreur lors du chargement des articles de la collection");
      setShowEmailModal(false);
    }
  };

  const openEmailHistory = (collection) => {
    setSelectedCollection(collection);
    setShowEmailHistory(true);
  };

  const handleSendTest = async (data) => {
    try {
      setIsSending(true);
      setSendStatus(null);
      const testRecipients = [data.recipients[0]];
      await emailService.sendTestEmail({
        ...data,
        recipients: testRecipients,
        collectionId: selectedCollection?.id || selectedCollection?._id
      });
      setSendStatus({ type: "success", message: "Email de test envoyé" });
    } catch (error) {
      console.error("Error sending test email:", error);
      setSendStatus({ type: "error", message: "Erreur lors de l'envoi du test: " + error.message });
      throw error;
    } finally {
      setIsSending(false);
    }
  };

  const handleSendNewsletter = async (data) => {
    try {
      setIsSending(true);
      setSendStatus(null);
      await emailService.sendNewsletter({
        ...data,
        collectionId: selectedCollection?.id || selectedCollection?._id
      });
      setSendStatus({ type: "success", message: "Newsletter envoyée avec succès" });
      setTimeout(() => {
        setShowEmailModal(false);
        setSendStatus(null);
      }, 3000);
    } catch (error) {
      console.error("Error sending newsletter:", error);
      setSendStatus({ type: "error", message: "Erreur lors de l'envoi de la newsletter: " + error.message });
      throw error;
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="h-full bg-white">
      <div className="p-8">
        <h1 className="text-3xl font-light text-gray-900 tracking-tight mb-8">Collections</h1>

        <div className="mb-8 p-6 bg-white border border-gray-200 rounded-lg">
          <h2 className="text-lg font-light text-gray-900 mb-4">Create New Collection</h2>
          <div className="flex">
            <input
              type="text"
              value={newCollectionName}
              onChange={(e) => setNewCollectionName(e.target.value)}
              placeholder="Collection name"
              className="flex-1 p-3 border border-gray-200 rounded-l-lg focus:ring-1 focus:ring-gray-900 focus:border-gray-900 font-light"
              maxLength={100}
            />
            <button
              onClick={handleCreate}
              disabled={!newCollectionName.trim() || isCreating}
              className="w-32 px-6 py-3 bg-gray-900 text-white rounded-r-lg hover:bg-gray-800 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors font-light flex items-center justify-center"
            >
              {isCreating ? <LoadingSpinner /> : "Create"}
            </button>
          </div>
        </div>

        {isLoading ? (
          <div className="p-8 bg-white border border-gray-200 rounded-lg text-center">
            <div className="flex items-center justify-center"><LoadingSpinner /></div>
          </div>
        ) : collections.length === 0 ? (
          <div className="p-8 bg-white border border-gray-200 rounded-lg text-center">
            <p className="text-gray-500 font-light">No collections created</p>
            <p className="mt-2 text-sm text-gray-400 font-light">Create your first collection to organize your articles</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {collections.map((collection) => (
              <div
                key={collection.id || collection._id}
                className={`p-6 bg-white border border-gray-200 rounded-lg hover:border-gray-300 transition-all ${
                  isDeletingCollection === (collection.id || collection._id) ? 'opacity-50 pointer-events-none' : ''
                }`}
              >
                {editingCollection && (editingCollection.id === (collection.id || collection._id)) ? (
                  <div className="flex mb-4">
                    <input
                      type="text"
                      value={editingName}
                      onChange={(e) => setEditingName(e.target.value)}
                      className="flex-1 p-3 border border-gray-200 rounded-l-lg focus:ring-1 focus:ring-gray-900 focus:border-gray-900 font-light"
                    />
                    <button
                      onClick={() => handleUpdate(collection.id || collection._id, editingName)}
                      disabled={isUpdatingCollection === (collection.id || collection._id)}
                      className="w-24 px-4 py-3 bg-gray-900 text-white rounded-r-lg hover:bg-gray-800 transition-colors font-light flex items-center justify-center"
                    >
                      {isUpdatingCollection === (collection.id || collection._id) ? <LoadingSpinner /> : 'Save'}
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-light text-gray-900">
                      <a href={`/collections/${collection.id || collection._id}`} className="hover:underline">
                        <span
                          className="inline-block w-3 h-3 rounded-full mr-3"
                          style={{ backgroundColor: collection.color }}
                        ></span>
                        {collection.name}
                        {collection.isOwner === false && (
                          <span className="text-xs text-gray-500 ml-2">(Partagé)</span>
                        )}
                      </a>
                    </h3>
                    <div className="flex space-x-2">
                      {collection.canEdit !== false && (
                        <button
                          onClick={() => { setEditingCollection({ id: collection.id || collection._id }); setEditingName(collection.name); }}
                          disabled={isUpdatingCollection || isDeletingCollection}
                          className="p-2 text-gray-500 hover:text-gray-700 transition-colors disabled:opacity-50"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                          </svg>
                        </button>
                      )}
                      {collection.canDelete !== false && (
                        <button
                          onClick={() => handleDelete(collection.id || collection._id)}
                          disabled={isUpdatingCollection || isDeletingCollection}
                          className="p-2 text-gray-500 hover:text-red-600 transition-colors disabled:opacity-50"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                          </svg>
                        </button>
                      )}
                    </div>
                  </div>
                )}
                <a
                  href={`/collections/${collection.id || collection._id}`}
                  className="block w-full p-3 text-center text-gray-600 hover:text-gray-900 transition-colors font-light"
                >
                  View Articles
                </a>
                <div className="mt-3 flex items-center justify-between">
                  <button
                    onClick={() => openEmailModal(collection)}
                    className="px-3 py-2 text-sm bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors"
                  >
                    Partager par email
                  </button>
                  <button
                    onClick={() => openEmailHistory(collection)}
                    className="px-3 py-2 text-sm text-gray-600 hover:text-gray-900"
                  >
                    Historique
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      {/* Email share modal */}
      <EmailShareModal
        isOpen={showEmailModal}
        onClose={() => { setShowEmailModal(false); setSendStatus(null); }}
        collection={selectedCollection}
        articles={collectionArticles}
        onSendTest={handleSendTest}
        onSendNewsletter={handleSendNewsletter}
        isSending={isSending}
        sendStatus={sendStatus}
      />

      {/* Email history modal */}
      {showEmailHistory && (
        <div 
          className="fixed inset-0 bg-black/50 flex items-center justify-center z-50"
          onClick={() => setShowEmailHistory(false)}
        >
          <div 
            className="bg-white rounded-xl shadow-2xl max-w-4xl max-h-[90vh] overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <EmailHistory
              collectionId={selectedCollection?.id || selectedCollection?._id}
              onClose={() => setShowEmailHistory(false)}
            />
          </div>
        </div>
      )}

      <NotificationContainer notifications={notifications} onRemove={removeNotification} />
    </div>
  );
}

export default withAuth(CollectionsPage);
