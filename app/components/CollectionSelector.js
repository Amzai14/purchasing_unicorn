'use client';



import { useState, useEffect, useMemo } from 'react';

import { 

  getAllCollections, 

  createCollection, 

  addArticleToCollection, 

  removeArticleFromCollection, 

  getArticlesInCollection,

  isQuotaExceeded,

  clearQuotaFlag 

} from '../services/collectionService';

import { validateArticle, normalizeArticleId } from '../utils/collectionHelpers';

import { useNotification } from './Notification';

import { useSession } from 'next-auth/react';

import { Loader2 } from 'lucide-react'; // Assuming lucide-react for LoadingSpinner



const LoadingSpinner = () => <Loader2 className="h-5 w-5 animate-spin" />;



export default function CollectionSelector({ article, onClose, onAdded }) {
  // Memoize the article object to prevent unnecessary re-renders
  const memoizedArticle = useMemo(() => article, [article?.id, article?.title, article?.link]);

  const [collections, setCollections] = useState([]);

  const [articleCollections, setArticleCollections] = useState([]);

  const [newCollectionName, setNewCollectionName] = useState('');

  const [isCreating, setIsCreating] = useState(false);

  const [error, setError] = useState(null);



  // New state variables

  const [isLoadingCollections, setIsLoadingCollections] = useState(true);
  const [isLoadingInProgress, setIsLoadingInProgress] = useState(false);

  const [isCreatingCollection, setIsCreatingCollection] = useState(false);

  const [isTogglingCollection, setIsTogglingCollection] = useState(null); // stores collection ID

  const [lastFailedOperation, setLastFailedOperation] = useState(null);
  const [hasChanges, setHasChanges] = useState(false);

  const { showSuccess, showError, showWarning } = useNotification();

  const { data: session, status } = useSession();
  const isAuthenticated = !!session?.user;
  const authLoading = status === 'loading';

  

  const getStoredArticleCount = (collection) => {

    if (typeof collection?.computedArticlesCount === 'number') {

      return collection.computedArticlesCount;

    }

    if (typeof collection?.articlesCount === 'number') {

      return collection.articlesCount;

    }

    if (typeof collection?.stats?.totalArticles === 'number') {

      return collection.stats.totalArticles;

    }

    if (Array.isArray(collection?.articles)) {

      return collection.articles.length;

    }

    return 0;

  };



  const resolveArticleCount = (collection) => getStoredArticleCount(collection);



  const badgeStyles = {

    owner: 'bg-gray-100 text-gray-700',

    admin: 'bg-purple-100 text-purple-700',

    edit: 'bg-blue-100 text-blue-700',

    comment: 'bg-amber-100 text-amber-700',

    view: 'bg-slate-100 text-slate-600'

  };



  const getPermissionBadge = (collection) => {

    if (!collection) return null;

    if (collection.isOwner) {

      return { label: 'Vous (proprietaire)', tone: 'owner' };

    }

    const permission = collection.userPermission;

    if (!permission) return null;



    const labels = {

      admin: { label: 'Partagee - Admin', tone: 'admin' },

      edit: { label: 'Partagee - Edition', tone: 'edit' },

      comment: { label: 'Partagee - Commentaire', tone: 'comment' },

      view: { label: 'Partagee - Lecture', tone: 'view' }

    };



    return labels[permission] || { label: `Partagee - ${permission}`, tone: 'view' };

  };



  // If there are no collections after loading, auto-open the create form

  useEffect(() => {

    if (!isLoadingCollections && isAuthenticated && Array.isArray(collections) && collections.length === 0) {

      setIsCreating(true);

    }

  }, [isLoadingCollections, collections, isAuthenticated]);



  // Listen for quota events

  useEffect(() => {

    const handleQuotaExceeded = () => {

      showWarning(

        'Stockage local plein',

        'Les collections sont synchronisees avec le serveur mais le cache local est desactive.'

      );

      clearQuotaFlag();

    };



    window.addEventListener('storage-quota-exceeded', handleQuotaExceeded);

    return () => {

      window.removeEventListener('storage-quota-exceeded', handleQuotaExceeded);

    };

  }, [showWarning]);



  // Charger les collections et verifier celles auxquelles l'article appartient

  useEffect(() => {
    // Only load collections if authentication is not loading
    if (authLoading) {
      return;
    }

    // Prevent multiple simultaneous calls
    if (isLoadingInProgress) {
      console.log('[CollectionSelector] Already loading, skipping useEffect...');
      return;
    }

    const loadCollections = async () => {
      // Prevent multiple simultaneous calls
      if (isLoadingInProgress) {
        console.log('[CollectionSelector] Already loading, skipping...');
        return;
      }

      console.log('[CollectionSelector] Starting loadCollections...');
      setIsLoadingInProgress(true);
      setIsLoadingCollections(true);
      setError(null);

      try {

        console.log('[CollectionSelector] Starting to load collections...');

        

        // Check if user is authenticated

        if (!isAuthenticated) {

          console.log('[CollectionSelector] User not authenticated, showing auth message');

          setError('Vous devez etre connecte pour utiliser les collections. Veuillez vous connecter pour continuer.');

          return;

        }

        

        const validation = validateArticle(article);

        if (!validation.valid) {

          console.error('[CollectionSelector] Article validation failed:', validation.error);

          setError(validation.error);

          return;

        }

        

        console.log('[CollectionSelector] Article is valid, fetching collections...');

        const allCollections = await getAllCollections();

        console.log('[CollectionSelector] Collections loaded:', allCollections);

        const collectionsArray = Array.isArray(allCollections) ? allCollections : [];

        let normalizedArticleId = null;

        try {

          normalizedArticleId = normalizeArticleId(article);

        } catch (idError) {

          console.warn('[CollectionSelector] Unable to normalize article ID:', idError);

        }

        const membershipById = new Map();

        await Promise.all(collectionsArray.map(async (collection) => {

          try {

            const articles = await getArticlesInCollection(collection.id);

            const count = Array.isArray(articles) ? articles.length : 0;

            const contains = normalizedArticleId

              ? articles.some(item => {

                  try {

                    return normalizeArticleId(item) === normalizedArticleId;

                  } catch (normalizationError) {

                    console.warn('[CollectionSelector] Failed to normalize stored article ID:', normalizationError);

                    return false;

                  }

                })

              : false;

            membershipById.set(collection.id, { count, contains });

          } catch (collectionError) {

            console.error('[CollectionSelector] Failed to load articles for collection:', collection.id, collectionError);

            membershipById.set(collection.id, { count: getStoredArticleCount(collection), contains: false });

          }

        }));

        const enrichedCollections = collectionsArray.map(collection => {

          const membership = membershipById.get(collection.id);

          const computedCount = typeof membership?.count === 'number'

            ? membership.count

            : getStoredArticleCount(collection);

          return {

            ...collection,

            computedArticlesCount: computedCount,

            articlesCount: computedCount,

            stats: {

              ...(collection.stats || {}),

              totalArticles: computedCount

            }

          };

        });

        console.log('[CollectionSelector] Collections enriched with counts:', enrichedCollections);

        setCollections(enrichedCollections);

        if (normalizedArticleId) {

          const belongsTo = enrichedCollections.filter(collection => membershipById.get(collection.id)?.contains);

          console.log('[CollectionSelector] Article belongs to collections:', belongsTo);

          setArticleCollections(belongsTo);

        } else {

          setArticleCollections([]);

        }



        if (isQuotaExceeded()) {

          showWarning('Stockage local plein', 'Les collections sont synchronisees avec le serveur mais le cache local est desactive');

        }



      } catch (err) {

        console.error('[CollectionSelector] Erreur lors du chargement des collections:', err);

        showError(err.message, 'Erreur de chargement');

        setError('Impossible de charger les collections.');

      } finally {

        setIsLoadingCollections(false);
        setIsLoadingInProgress(false);

      }

    };



    // Only load collections if authentication is not loading

    if (!authLoading) {

      loadCollections();

    }

  // eslint-disable-next-line react-hooks/exhaustive-deps

  }, []); // Only run once on mount



  // Ajouter ou retirer l'article d'une collection

  const toggleCollection = async (collection) => {

    console.log('[CollectionSelector] toggleCollection called with:', { 
      collectionId: collection.id, 
      collectionName: collection.name,
      article: article 
    });

    const isInCollection = articleCollections.some(c => c.id === collection.id);

    console.log('[CollectionSelector] isInCollection:', isInCollection);

    setIsTogglingCollection(collection.id);

    setError(null);



    try {

      const validation = validateArticle(article);

      console.log('[CollectionSelector] Article validation result:', validation);

      if (!validation.valid || !collection) {

        console.error('[CollectionSelector] Validation failed:', validation.error);

        showError(validation.error || 'Donnees invalides pour l\'operation', 'Erreur de validation');

        return;

      }



      if (isInCollection) {

        const updated = await removeArticleFromCollection(collection.id, article);

        const normalized = updated && typeof updated === 'object'

          ? {

              ...collection,

              ...updated,

              id: updated.id || updated._id || collection.id

            }

          : collection;



        setArticleCollections(prev => prev.filter(c => c.id !== collection.id));

        setCollections(prev => prev.map(c => (c.id === normalized.id ? normalized : c)));
        setHasChanges(true);

        showSuccess('Article retire de la collection', 'Succes');

      } else {

        const updated = await addArticleToCollection(collection.id, article);

        const normalized = updated && typeof updated === 'object'

          ? {

              ...collection,

              ...updated,

              id: updated.id || updated._id || collection.id

            }

          : collection;



        setArticleCollections(prev => [...prev, normalized]);

        setCollections(prev => prev.map(c => (c.id === normalized.id ? normalized : c)));
        setHasChanges(true);

        showSuccess('Article ajoute a la collection', 'Succes');

      }



      window.dispatchEvent(new Event('collections-changed'));

    } catch (err) {

      console.error('Erreur lors de la modification de la collection:', err);

      setLastFailedOperation({ type: 'toggle', payload: { collection } });

      if (err.retryable) {

        showError(err.message, 'Erreur', 'Cliquez sur Reessayer pour tenter a nouveau', handleRetry);

      } else {

        showError(err.message, 'Erreur');

      }

      setError('Une erreur est survenue.'); // Display a generic error in the component

    } finally {

      setIsTogglingCollection(null);

    }

  };



  // Creer une nouvelle collection et y ajouter l'article

  const handleCreateCollection = async (nameOverride) => {

    const trimmedName = nameOverride || newCollectionName.trim();

    

    if (!trimmedName || trimmedName.length < 3 || trimmedName.length > 100) {

      showError('Le nom de la collection doit contenir entre 3 et 100 caracteres.', 'Nom invalide');

      return;

    }

    

    if (collections.some(c => c.name.toLowerCase() === trimmedName.toLowerCase())) {

      showError('Une collection avec ce nom existe deja.', 'Nom duplique');

      return;

    }



    setIsCreatingCollection(true);

    setError(null);



    try {

      const createdCollection = await createCollection({ name: trimmedName });

      const normalizedCollection = {

        ...createdCollection,

        id: createdCollection.id || createdCollection._id,

        userPermission: createdCollection.userPermission || 'owner',

        isOwner: createdCollection.isOwner ?? true,

        canEdit: createdCollection.canEdit ?? true,

        canDelete: createdCollection.canDelete ?? true

      };



      setCollections(prev => [...prev, normalizedCollection]);



      const addResult = await addArticleToCollection(normalizedCollection.id, article);

      const enrichedCollection = addResult && typeof addResult === 'object'

        ? {

            ...normalizedCollection,

            ...addResult,

            id: addResult.id || addResult._id || normalizedCollection.id

          }

        : normalizedCollection;



      setArticleCollections(prev => [...prev, enrichedCollection]);

      setCollections(prev => prev.map(c => (c.id === enrichedCollection.id ? enrichedCollection : c)));
      setHasChanges(true);



      showSuccess('Collection creee avec succes', 'Succes');

      setNewCollectionName('');

      setIsCreating(false);

      

      window.dispatchEvent(new Event('collections-changed'));

    } catch (err) {

      console.error('Erreur lors de la creation de la collection:', err);

      setLastFailedOperation({ type: 'create', payload: { name: trimmedName } });

      if (err.retryable) {

        showError(err.message, 'Erreur de creation', 'Cliquez sur Reessayer', handleRetry);

      } else {

        showError(err.message, 'Erreur de creation');

      }

      setError('La creation a echoue.');

    } finally {

      setIsCreatingCollection(false);

    }

  };



  const handleRetry = async () => {

    if (!lastFailedOperation) return;

    

    const { type, payload } = lastFailedOperation;

    setLastFailedOperation(null); // Clear before retry

    

    if (type === 'create') {

      // Directement passer le nom evite les problemes de state stale

      await handleCreateCollection(payload.name);

    } else if (type === 'toggle') {

      await toggleCollection(payload.collection);

    }

  }



  return (

    <div className="w-full flex flex-col h-full max-h-full">

      <div className="p-4 border-b border-gray-200 dark:border-gray-700 flex-shrink-0">

        <div className="flex justify-between items-center">

          <h3 className="text-lg font-semibold">Ajouter aux dossiers</h3>

          <button 

            onClick={() => onClose(false)}

            className="text-gray-500 hover:text-gray-700"

          >

            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">

              <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />

            </svg>

          </button>

        </div>

      </div>

      

      <div className="flex-1 overflow-y-auto p-4">

        {error && (

        <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg flex items-center justify-between">

          <span className="text-sm">{error}</span>

          <div>

            {!isAuthenticated && error.includes('connecte') && (

              <a 

                href="/signin" 

                className="mr-2 px-3 py-1 text-xs bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors"

              >

                Se connecter

              </a>

            )}

            {lastFailedOperation && (

              <button onClick={handleRetry} className="mr-2 px-2 py-1 text-xs border border-red-300 rounded hover:bg-red-100">

                Reessayer

              </button>

            )}

            <button 

              onClick={() => { setError(null); setLastFailedOperation(null); }}

              className="text-red-500 hover:text-red-700"

            >

              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">

                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />

              </svg>

            </button>

          </div>

        </div>

      )}

      

      {/* Liste des collections existantes */}

      <div className="mb-4 max-h-60 overflow-y-auto">

        {isLoadingCollections ? (

          <div className="flex justify-center py-4"><LoadingSpinner /></div>

        ) : collections.length === 0 ? (

          <div className="text-center py-4">

            <p className="text-gray-500 mb-2">Aucun dossier cree</p>

            <p className="text-sm text-gray-400">Creez votre premier dossier pour organiser vos articles</p>

          </div>

        ) : (

          <ul className="space-y-2">

            {collections.map((collection) => {

              const badge = getPermissionBadge(collection);

              return (

                <li key={collection.id} className="flex items-center">

                  <button

                    onClick={() => toggleCollection(collection)}

                    disabled={isTogglingCollection === collection.id}

                    className={`flex items-center w-full p-3 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors ${isTogglingCollection === collection.id ? 'opacity-50 cursor-wait' : ''}`}

                  >

                    <div className="flex items-center flex-1">

                      <div

                        className="w-3 h-3 rounded-full mr-3" 

                        style={{ backgroundColor: collection.color }}

                      />

                      <div className="flex-1 text-left">

                        <span className="font-medium">{collection.name}</span>

                        <span className="text-sm text-gray-500 ml-2">

                          ({resolveArticleCount(collection)} articles)

                        </span>

                        {badge && (

                          <div className="mt-1">

                            <span className={`inline-flex items-center px-2 py-0.5 text-xs font-medium rounded-full ${badgeStyles[badge.tone] || badgeStyles.view}`}>

                              {badge.label}

                            </span>

                          </div>

                        )}

                      </div>

                    </div>

                    <div className="flex-shrink-0 w-5 h-5 flex items-center justify-center">

                      {isTogglingCollection === collection.id ? (

                        <LoadingSpinner />

                      ) : (

                        <input

                          type="checkbox" 

                          checked={articleCollections.some(c => c.id === collection.id)}

                          readOnly 

                          className="h-4 w-4 text-blue-600 rounded"

                        />

                      )}

                    </div>

                  </button>

                </li>

              );

            })}

          </ul>

        )}

      </div>

      

      {/* Creation d'une nouvelle collection */}

      {isCreating ? (

        <div className="mb-4">

          <div className="flex">

            <input 

              type="text" 

              value={newCollectionName}

              onChange={(e) => setNewCollectionName(e.target.value)}

              placeholder="Nom de la collection (ex: Achats IT)"

              className="flex-1 p-3 border border-gray-300 rounded-l-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"

              autoFocus

              maxLength={100}

            />

            <button 

              onClick={() => handleCreateCollection()}

              disabled={!newCollectionName.trim() || isCreatingCollection}

              className="px-4 py-3 bg-blue-600 text-white rounded-r-lg hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors flex items-center justify-center w-24"

            >

              {isCreatingCollection ? <LoadingSpinner /> : 'Creer'}

            </button>

          </div>

          <p className="text-xs text-gray-500 mt-1">Creez une collection pour organiser vos articles par theme</p>

        </div>

      ) : (

        <button 

          onClick={() => setIsCreating(true)}

          className="w-full p-3 bg-gray-100 dark:bg-gray-700 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors font-medium"

        >

          + Nouvelle collection

        </button>

        )}

      </div>

      

      <div className="p-4 border-t border-gray-200 dark:border-gray-700 flex justify-end space-x-3 flex-shrink-0 bg-gray-50 dark:bg-gray-900">

        <button

          onClick={() => onClose(false)}

          className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"

        >

          Annuler

        </button>

        <button

          onClick={() => {

            if (hasChanges && onAdded) onAdded();

            onClose(hasChanges);

          }}

          disabled={!hasChanges}

          className={`px-4 py-2 text-sm font-medium text-white rounded-lg transition-colors ${

            hasChanges 

              ? 'bg-blue-600 hover:bg-blue-700' 

              : 'bg-gray-400 cursor-not-allowed'

          }`}

        >

          Enregistrer

        </button>

      </div>

    </div>

  );

}

