'use client';

import { useState, useEffect, useMemo } from 'react';
import { addFeed } from '../services/feedManagerService';
import { fetchGoogleNewsArticles } from '../services/googleNewsService';
import { formatRelativeTime } from '../services/feedService';
import { buildGoogleQuery } from '../../utils/googleQueryBuilder';
import Modal from './Modal';
import ArticleList from './ArticleList';
import CollapsibleSection from './ui/collapsible-section';
import {
  PlusIcon,
  TrashIcon,
  EyeIcon,
  XMarkIcon,
  RssIcon,
  AdjustmentsHorizontalIcon,
  GlobeAltIcon,
  DocumentTextIcon
} from '@heroicons/react/24/outline';
// import { toast } from 'react-hot-toast'; // react-hot-toast a été désinstallé

// Liste des familles d'achat disponibles
const FAMILLES_ACHAT = [
  { id: 'achats-generaux', label: 'Achats Généraux' },
  { id: 'energie-utilities', label: 'Énergie & Utilities' },
  { id: 'it-telecom', label: 'IT & Télécom' },
  { id: 'logistique-transport', label: 'Logistique & Transport' },
  { id: 'rh-formation', label: 'RH & Formation' },
  { id: 'marketing-communication', label: 'Marketing & Communication' },
  { id: 'finance-assurance', label: 'Finance & Assurance' },
  { id: 'immobilier-facilities', label: 'Immobilier & Facilities' },
  { id: 'production-maintenance', label: 'Production & Maintenance' },
  { id: 'juridique-compliance', label: 'Juridique & Compliance' }
];

export default function FeedForm({ onClose, onSuccess, onFeedAdded }) {
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    urls: [''], // Tableau pour stocker plusieurs URLs RSS
    
    // Filtres avancés Google News
    exactPhrase: '',
    allWords: '',
    includeKeywords: '', // Maintenu pour compatibilité
    excludeWords: '',
    excludeKeywords: '', // Maintenu pour compatibilité
    website: '',
    dateFilter: '',
    startsWith: '',
    
    // Famille d'achat
    familleAchat: '',
    
    // Options existantes
    keywordOperator: 'OR',
    language: 'fr',
    country: 'FR'
  });
  
  const [isSubmitting, setIsSubmitting] = useState(false); // Garder isSubmitting pour la logique existante si besoin
  const [isSaving, setIsSaving] = useState(false); // Nouvel état pour la garde de double soumission
  const [error, setError] = useState('');
  const [showPreview, setShowPreview] = useState(false);
  const [previewArticles, setPreviewArticles] = useState([]);
  const [isLoadingPreview, setIsLoadingPreview] = useState(false);
  const [previewError, setPreviewError] = useState('');

    // Clé unique pour chaque article de la prévisualisation
    // Assure l'unicité même si les meta-données sont identiques en ajoutant l'index
    const makeKey = (article, index) => {
      const baseKey = article.guid || article.id || article.link || article.title || 'untitled';
      return `${baseKey}-${index}`;
    };

  const previewDeduped = useMemo(() => {
    if (!previewArticles || previewArticles.length === 0) return [];
    const seen = new Set();
    return previewArticles.filter(a => {
      const key = makeKey(a, previewArticles.indexOf(a)); // Utiliser l'index réel pour plus de robustesse
      if (!key) return false; // Si makeKey retourne undefined ou null, filtrer
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, [previewArticles]);

  // Utiliser previewDeduped dans le map pour l'affichage
  // Exemple: {previewDeduped.map((article, idx) => (<div key={makeKey(article, idx)}>...</div>))}
  
  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    
    // Pour les cases à cocher, utiliser la valeur checked
    const newValue = type === 'checkbox' ? checked : value;
    
    setFormData(prev => ({
      ...prev,
      [name]: newValue
    }));
  };

  // Gestion des URLs RSS multiples
  const handleUrlChange = (index, value) => {
    const newUrls = [...formData.urls];
    newUrls[index] = value;
    setFormData(prev => ({
      ...prev,
      urls: newUrls
    }));
  };

  const addUrlField = () => {
    setFormData(prev => ({
      ...prev,
      urls: [...prev.urls, '']
    }));
  };

  const removeUrlField = (index) => {
    if (formData.urls.length > 1) {
      const newUrls = [...formData.urls];
      newUrls.splice(index, 1);
      setFormData(prev => ({
        ...prev,
        urls: newUrls
      }));
    }
  };
  
  const handlePreview = async () => {
    console.log('[FeedForm] Début de la prévisualisation...');
    // Réinitialiser les états
    setPreviewError('');
    setPreviewArticles([]);
    setIsLoadingPreview(true);
    setShowPreview(true);
    
    // Vérifier si nous avons des URLs RSS ou des critères de recherche
    const validUrls = formData.urls.filter(url => url.trim() !== '');
    const isRssFeed = validUrls.length > 0;
    
    // Construire les critères de recherche pour Google News
    const hasSearchCriteria = formData.includeKeywords?.trim() || 
                             formData.exactPhrase?.trim() || 
                             formData.allWords?.trim() || 
                             formData.website?.trim() || 
                             formData.startsWith?.trim();
    
    if (!isRssFeed && !hasSearchCriteria) {
      console.log('[FeedForm] Aucun critère de recherche fourni');
      setPreviewError('Veuillez saisir au moins une URL RSS ou un mot-clé de base pour prévisualiser les résultats.');
      setIsLoadingPreview(false);
      return;
    }
    
    console.log('[FeedForm] Critères de recherche:', {
      isRssFeed,
      hasSearchCriteria,
      validUrls: validUrls.length,
      includeKeywords: formData.includeKeywords
    });
    
    try {
      let articles = [];
      
      if (isRssFeed) {
        console.log('[FeedForm] Mode RSS - URL:', validUrls[0]);
        // Prévisualisation pour flux RSS - utiliser l'API simple-news
        const firstUrl = validUrls[0];
        const params = new URLSearchParams({
          rssUrl: firstUrl
        });
        
        // Ajouter les mots-clés d'exclusion pour le filtrage
        const excludeKeywords = (formData.excludeWords || formData.excludeKeywords)
          .split(',')
          .map(k => k.trim())
          .filter(k => k);
          
        if (excludeKeywords.length > 0) {
          params.append('exclude', excludeKeywords.join(','));
        }
        
        console.log('[FeedForm] Appel API simple-news:', `/api/simple-news?${params.toString()}`);
        const response = await fetch(`/api/simple-news?${params.toString()}`);
        console.log('[FeedForm] Réponse API:', response.status, response.ok);
        
        if (response.ok) {
          const data = await response.json();
          console.log('[FeedForm] Données reçues:', data);
          articles = data.articles || data || [];
          console.log('[FeedForm] Articles extraits:', articles.length);
        } else {
          const errorText = await response.text();
          console.error('[FeedForm] Erreur API:', response.status, errorText);
          throw new Error(`Erreur ${response.status}: ${response.statusText}`);
        }
      } else {
        const params = new URLSearchParams();
        const query = buildGoogleQuery({
          keywords: formData.includeKeywords,
          exactPhrase: formData.exactPhrase,
          excludeWords: formData.excludeWords,
          website: formData.website,
          startsWith: formData.startsWith,
        });

        params.append('query', query);
        
        // Paramètres de langue et pays
        params.append('language', formData.language);
        params.append('country', formData.country);
        
        // Ajouter les filtres supplémentaires pour le traitement côté serveur
        if (formData.dateFilter) {
          params.append('dateFilter', formData.dateFilter);
        }
        if (formData.familleAchat) {
          params.append('familleAchat', formData.familleAchat);
        }
        
        console.log('[FeedForm] Appel API simple-news Google News:', `/api/simple-news?${params.toString()}`);
        const response = await fetch(`/api/simple-news?${params.toString()}`);
        console.log('[FeedForm] Réponse API Google News:', response.status, response.ok);
        
        if (response.ok) {
          const data = await response.json();
          console.log('[FeedForm] Données Google News reçues:', data);
          articles = data.articles || data || [];
          console.log('[FeedForm] Articles Google News extraits:', articles.length);
        } else {
          const errorText = await response.text();
          console.error('[FeedForm] Erreur API Google News:', response.status, errorText);
          throw new Error(`Erreur ${response.status}: ${response.statusText}`);
        }
      }
      
      // Normaliser les dates pour éviter les erreurs React
      const normalizedArticles = articles.map(article => ({
        ...article,
        pubDate: article.pubDate ? new Date(article.pubDate).toISOString() : new Date().toISOString(),
        publishedDate: article.publishedDate ? new Date(article.publishedDate).toISOString() : new Date().toISOString(),
        date: article.date ? new Date(article.date).toISOString() : new Date().toISOString()
      }));
      
      // Les articles sont maintenant filtrés par `safePreviewArticles` via `useMemo`
      setPreviewArticles(normalizedArticles);
      
      // La vérification de la longueur se fera sur `safePreviewArticles` dans le JSX
      if (articles.length === 0) { // Vérifier sur les articles bruts avant déduplication pour le message d'erreur initial
        setPreviewError('Aucun résultat trouvé pour ces paramètres. Essayez de modifier votre recherche.');
      }
    } catch (err) {
      console.error('Erreur lors de la prévisualisation:', err);
      
      // Améliorer le message d'erreur en fonction du type d'erreur
      let errorMessage = 'Erreur lors de la prévisualisation';
      
      if (err.message?.includes('400')) {
        errorMessage = 'Paramètres de recherche insuffisants. Veuillez saisir au moins un critère de recherche (mots-clés, site web, etc.) ou une URL RSS valide.';
      } else if (err.message?.includes('404')) {
        errorMessage = 'Service de prévisualisation non trouvé. Veuillez réessayer.';
      } else if (err.message?.includes('500')) {
        errorMessage = 'Erreur serveur lors de la récupération des actualités. Veuillez réessayer.';
      } else if (err.message?.includes('fetch')) {
        errorMessage = 'Erreur de connexion. Vérifiez votre connexion internet et réessayez.';
      } else {
        errorMessage = `Erreur lors de la prévisualisation: ${err.message || 'Une erreur est survenue'}`;
      }
      
      setPreviewError(errorMessage);
    } finally {
      setIsLoadingPreview(false);
    }
  };
  
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSaving) {
      console.log('Double soumission bloquée');
      return; 
    }
    setIsSaving(true);
    setIsSubmitting(true); // Maintenir la logique de isSubmitting si elle est utilisée ailleurs pour l'UI
    setError('');

    // Validation du titre
    if (!formData.title?.trim()) {
      console.error('Le titre du flux est obligatoire.');
      setIsSubmitting(false);
      return;
    }

    // Validation pour Google News: au moins un critère de recherche doit être présent
    // si aucune URL RSS n'est fournie.
    let isRssFeed = formData.urls.some(url => url.trim() !== '');

    // Validation du titre (toujours requis)
    if (!formData.title?.trim()) {
      setError('Le titre est requis.');
      setIsSubmitting(false);
      setIsSaving(false);
      return;
    }

    // Filtrer les URLs non vides
    const validUrls = formData.urls.filter(url => url?.trim() !== '');
    
    // Déterminer le sourceType et valider les champs requis
    let sourceType = 'google-news'; // Par défaut
    let hasRequiredSourceInfo = false;

    // Vérifier les critères Google News
    const hasGoogleNewsCriteria = formData.includeKeywords?.trim() || 
                                 formData.exactPhrase?.trim() || 
                                 formData.allWords?.trim() || 
                                 formData.website?.trim() || 
                                 formData.startsWith?.trim();

    if (validUrls.length > 0 && hasGoogleNewsCriteria) {
      sourceType = 'hybrid'; // RSS + Google News
      hasRequiredSourceInfo = true;
    } else if (validUrls.length > 0) {
      const firstUrl = validUrls[0];
      if (firstUrl.includes('/api/simple-news')) {
        sourceType = 'simple-news';
      } else {
        sourceType = 'rss';
      }
      hasRequiredSourceInfo = true; // Pour RSS ou simple-news, l'URL est suffisante
    } else if (formData.website && formData.website.trim()) {
      sourceType = 'website';
      hasRequiredSourceInfo = true;
    } else if (hasGoogleNewsCriteria) {
      sourceType = 'google-news';
      hasRequiredSourceInfo = true;
    }

    console.log('[FeedForm] Type de source déterminé:', sourceType, {
      hasUrls: validUrls.length > 0,
      hasWebsite: !!(formData.website && formData.website.trim()),
      hasKeywords: hasGoogleNewsCriteria
    });

    if (!hasRequiredSourceInfo) {
      setError('Informations insuffisantes pour créer le flux. Pour un flux RSS, veuillez fournir une URL. Pour Google News, veuillez fournir au moins un mot-clé de base.');
      setIsSubmitting(false);
      setIsSaving(false);
      return;
    }
    
    // Si vous vouliez renseigner le domaine du site (cas “feed.website”)
    const siteDomain = formData.website?.trim().replace(/^https?:\/\//, '');

    try {
      const query = buildGoogleQuery({
        keywords: formData.includeKeywords,
        exactPhrase: formData.exactPhrase,
        excludeWords: formData.excludeWords,
        website: formData.website,
        startsWith: formData.startsWith,
      });

      // Normaliser les mots-clés en tableaux
      const includeKeywordsArray = formData.includeKeywords.trim() 
        ? formData.includeKeywords.trim().split(',').map(k => k.trim()).filter(Boolean)
        : [];
      const excludeKeywordsArray = formData.excludeWords.trim() 
        ? formData.excludeWords.trim().split(',').map(k => k.trim()).filter(Boolean)
        : [];

      console.log('[FeedForm] Données du feed avant création:', {
        title: formData.title.trim(),
        sourceType,
        includeKeywords: includeKeywordsArray,
        excludeKeywords: excludeKeywordsArray,
        urls: validUrls,
        domain: siteDomain
      });

      const feedData = {
        title: formData.title.trim(),
        description: formData.description.trim(),
        urls: validUrls, 
        sourceMode: sourceType,
        domain: siteDomain || '', 
        includeKeywords: includeKeywordsArray, // Array au lieu de string
        excludeKeywords: excludeKeywordsArray, // Array au lieu de string
        query: query,
        language: formData.language,
        country: formData.country,
        familleAchat: formData.familleAchat,
        exactPhrase: formData.exactPhrase?.trim() || '',
        excludeWords: formData.excludeWords?.trim() || '',
        website: formData.website?.trim() || '',
        dateFilter: formData.dateFilter,
        startsWith: formData.startsWith?.trim() || '',
        lastFetched: null,
        status: 'active',
        fetchFrequency: 3, 
        lastError: null,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      
      console.log('Feed data to be added:', feedData); // Log pour débogage

      const feed = new Feed(feedData);
      await addFeed(feed);
      
      if (onFeedAdded) {
        onFeedAdded(feed);
      }
      if (onSuccess) {
        onSuccess('Feed créé avec succès!');
      }
      
      if (typeof onClose === 'function') {
        onClose();
      }
    } catch (err) {
      console.error('Error in handleSubmit:', err); // Log d'erreur plus détaillé
      setError(`Erreur lors de la création du feed: ${err.message || 'Une erreur est survenue'}`);
    } finally {
      setIsSubmitting(false);
      setIsSaving(false);
    }
  };
  
  return (
    <div className="w-full max-h-[95vh] sm:max-h-[85vh] flex flex-col p-3 sm:p-4 md:p-6">
      <div className="flex items-center mb-4">
        <RssIcon className="w-5 h-5 sm:w-6 sm:h-6 inline-block mr-2 text-blue-600" />
        <h2 className="text-xl sm:text-2xl font-bold text-gray-800 dark:text-gray-200">Créer un nouveau feed</h2>
      </div>
      
      {error && (
        <div className="mb-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded">
          {error}
        </div>
      )}
      
      <div className="flex-1 overflow-y-auto space-y-4 pr-2">
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Section Informations de base */}
          <CollapsibleSection
            title="Informations essentielles"
            icon={DocumentTextIcon}
            defaultExpanded={true}
          >
            <div className="grid grid-cols-1 gap-4">
              <div>
                <label htmlFor="title" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Titre *
                </label>
                <input
                  type="text"
                  id="title"
                  name="title"
                  required
                  value={formData.title}
                  onChange={handleChange}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-gray-200"
                />
              </div>
              
              <div>
                <label htmlFor="description" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Description
                </label>
                <textarea
                  id="description"
                  name="description"
                  value={formData.description}
                  onChange={handleChange}
                  rows="2"
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-gray-200"
                />
              </div>
              
              <div>
                <label htmlFor="familleAchat" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Famille d'achat
                </label>
                <select
                  id="familleAchat"
                  name="familleAchat"
                  value={formData.familleAchat}
                  onChange={handleChange}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-gray-200"
                >
                  <option value="">Sélectionner une famille d'achat</option>
                  {FAMILLES_ACHAT.map(famille => (
                    <option key={famille.id} value={famille.id}>
                      {famille.label}
                    </option>
                  ))}
                </select>
                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  Cette famille servira de tag pour organiser vos feeds.
                </p>
              </div>
            </div>
          </CollapsibleSection>
          
          {/* Section URLs RSS */}
          <CollapsibleSection
            title="URLs RSS (optionnel)"
            icon={RssIcon}
            defaultExpanded={true}
          >
            <div className="space-y-3">
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Si aucune URL n'est fournie, le feed utilisera Google News avec les filtres avancés ci-dessous.
              </p>
              
              {formData.urls.map((url, index) => (
                <div key={index} className="flex flex-col sm:flex-row gap-2 items-start">
                  <input
                    type="url"
                    value={url}
                    onChange={(e) => handleUrlChange(index, e.target.value)}
                    placeholder="https://example.com/feed.xml"
                    className="flex-grow px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-gray-200"
                  />
                  <button
                    type="button"
                    onClick={() => removeUrlField(index)}
                    className="w-full sm:w-auto mt-2 sm:mt-0 py-2 px-4 sm:p-2 text-red-500 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300 flex items-center justify-center sm:justify-start"
                    disabled={formData.urls.length === 1}
                  >
                    <TrashIcon className="w-5 h-5" />
                  </button>
                </div>
              ))}
              
              <button
                type="button"
                onClick={addUrlField}
                className="text-sm text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300 flex items-center"
              >
                <PlusIcon className="w-4 h-4 mr-1" />
                Ajouter une URL RSS
              </button>
            </div>
          </CollapsibleSection>
          
          {/* Section Filtres avancés Google News */}
          <CollapsibleSection
            title="Filtres avancés Google News"
            icon={AdjustmentsHorizontalIcon}
            defaultExpanded={false}
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
              <div className="md:col-span-2">
                <label htmlFor="includeKeywords" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Mots-clés avec opérateurs AND/OR
                </label>
                <input
                  type="text"
                  id="includeKeywords"
                  name="includeKeywords"
                  value={formData.includeKeywords}
                  onChange={handleChange}
                  placeholder='"Nikola Tesla" AND experiment'
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-gray-200"
                />
                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  Utilisez les opérateurs AND/OR pour combiner les mots-clés.
                </p>
              </div>
              
              <div>
                <label htmlFor="exactPhrase" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Expression exacte
                </label>
                <input
                  type="text"
                  id="exactPhrase"
                  name="exactPhrase"
                  value={formData.exactPhrase}
                  onChange={handleChange}
                  placeholder='"supply chain management"'
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-gray-200"
                />
              </div>
              
              <div>
                <label htmlFor="excludeWords" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Exclure ces mots
                </label>
                <input
                  type="text"
                  id="excludeWords"
                  name="excludeWords"
                  value={formData.excludeWords}
                  onChange={handleChange}
                  placeholder="politique, sport"
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-gray-200"
                />
              </div>
              
              <div>
                <label htmlFor="website" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Site Web
                </label>
                <input
                  type="text"
                  id="website"
                  name="website"
                  value={formData.website}
                  onChange={handleChange}
                  placeholder="lesechos.fr"
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-gray-200"
                />
              </div>
              
              <div>
                <label htmlFor="dateFilter" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Date
                </label>
                <select
                  id="dateFilter"
                  name="dateFilter"
                  value={formData.dateFilter}
                  onChange={handleChange}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-gray-200"
                >
                  <option value="">Date indifférente</option>
                  <option value="1d">Dernières 24 heures</option>
                  <option value="7d">Dernière semaine</option>
                  <option value="1m">Dernier mois</option>
                  <option value="1y">Dernière année</option>
                </select>
              </div>
              
              <div className="md:col-span-2">
                <label htmlFor="startsWith" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Commence par (filtrer les titres)
                </label>
                <input
                  type="text"
                  id="startsWith"
                  name="startsWith"
                  value={formData.startsWith}
                  onChange={handleChange}
                  placeholder="Achat:"
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-gray-200"
                />
              </div>
            </div>
          </CollapsibleSection>
          
          {/* Section Options de recherche */}
          <CollapsibleSection
            title="Options de recherche"
            icon={GlobeAltIcon}
            defaultExpanded={false}
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
              <div>
                <label htmlFor="language" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Langue
                </label>
                <select
                  id="language"
                  name="language"
                  value={formData.language}
                  onChange={handleChange}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-gray-200"
                >
                  <option value="fr">Français</option>
                  <option value="en">Anglais</option>
                  <option value="es">Espagnol</option>
                  <option value="de">Allemand</option>
                  <option value="it">Italien</option>
                </select>
              </div>
              
              <div>
                <label htmlFor="country" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Pays
                </label>
                <select
                  id="country"
                  name="country"
                  value={formData.country}
                  onChange={handleChange}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-gray-200"
                >
                  <option value="FR">France</option>
                  <option value="US">États-Unis</option>
                  <option value="GB">Royaume-Uni</option>
                  <option value="DE">Allemagne</option>
                  <option value="ES">Espagne</option>
                  <option value="IT">Italie</option>
                </select>
              </div>
            </div>
          </CollapsibleSection>
          
          {/* Footer avec boutons sticky */}
          <div className="flex-shrink-0 border-t border-gray-200 dark:border-gray-700 pt-4 mt-4 bg-white dark:bg-gray-800 sticky bottom-0">
            <div className="flex flex-col sm:flex-row gap-2 sm:gap-0 justify-between px-4 sm:px-0">
              <button
                type="button"
                onClick={handlePreview}
                className="w-full sm:w-auto px-4 py-2.5 text-sm font-medium text-white bg-green-600 hover:bg-green-700 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500 flex items-center justify-center"
                disabled={isSubmitting}
              >
                <EyeIcon className="w-4 h-4 mr-2" />
                Prévisualiser
              </button>
              
              <div className="flex flex-col sm:flex-row gap-2">
                <button
                  type="button"
                  onClick={() => typeof onClose === 'function' && onClose()}
                  className="w-full sm:w-auto px-4 py-2.5 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:text-gray-300 dark:hover:bg-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-gray-500 flex items-center justify-center"
                >
                  <XMarkIcon className="w-4 h-4 mr-2" />
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className={`w-full sm:w-auto px-4 py-2.5 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 flex items-center justify-center ${isSubmitting ? 'opacity-70 cursor-not-allowed' : ''}`}
                >
                  {isSubmitting ? (
                    <>
                      <div className="animate-spin -ml-1 mr-2 h-4 w-4 text-white inline-block border-2 border-white border-t-transparent rounded-full"></div>
                      Création...
                    </>
                  ) : 'Créer le feed'}
                </button>
              </div>
            </div>
          </div>
        </form>
      </div>
      
      {/* Modal de prévisualisation */}
      {showPreview && (
        <Modal isOpen={showPreview} onClose={() => setShowPreview(false)} title="Prévisualisation des articles">
          {isLoadingPreview && <p className="text-center text-gray-600 dark:text-gray-400">Chargement de la prévisualisation...</p>}
          {previewError && !isLoadingPreview && <p className="text-center text-red-500 dark:text-red-400">{previewError}</p>}
          
          {!isLoadingPreview && !previewError && (
            previewDeduped.length === 0 ? (
              <p className="text-center text-gray-600 dark:text-gray-400">Aucun article trouvé pour cette prévisualisation ou après déduplication.</p>
            ) : (
              <ArticleList articles={previewDeduped} isPreview={true} />
            )
          )}
        </Modal>
      )}
    </div>
  );
}



