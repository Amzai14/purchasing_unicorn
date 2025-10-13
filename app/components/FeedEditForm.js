'use client';

import { useState, useEffect, useMemo } from 'react';
import { updateFeed, deleteFeed } from '../services/feedManagerService';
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
  PencilSquareIcon
} from '@heroicons/react/24/outline';

export default function FeedEditForm({ feed, onClose, onSuccess, onFeedUpdated }) {
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    urls: [''], // Tableau pour stocker plusieurs URLs RSS
    includeKeywords: '',
    excludeKeywords: '',
    keywordOperator: 'OR', // Nouvel opérateur pour les mots-clés
    language: 'fr',
    country: 'FR',
    // Nouveaux champs pour les filtres avancés Google News
    exactPhrase: '',
    allWords: '',
    excludeWords: '',
    website: '',
    dateFilter: '',
    startsWith: '',
    familleAchat: ''
  });
  
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [showPreview, setShowPreview] = useState(false);
  const [previewArticles, setPreviewArticles] = useState([]);
  const [isLoadingPreview, setIsLoadingPreview] = useState(false);
  const [previewError, setPreviewError] = useState('');

  // Generate a stable key for preview articles to keep rendering consistent
  const makeKey = (article, index) => {
    const baseKey = article.guid || article.id || article.link || article.title || 'untitled';
    return `${baseKey}-${index}`;
  };

  const previewDeduped = useMemo(() => {
    if (!previewArticles || previewArticles.length === 0) return [];
    const seen = new Set();
    return previewArticles.filter((article, index) => {
      const key = makeKey(article, index);
      if (!key) return false;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, [previewArticles]);
  
  // Initialiser le formulaire avec les données du feed existant
  useEffect(() => {
    if (feed) {
      setFormData({
        title: feed.title || '',
        description: feed.description || '',
        urls: feed.url ? [feed.url] : [''],
        includeKeywords: (feed.includeKeywords || []).join(', '),
        excludeKeywords: (feed.excludeKeywords || []).join(', '),
        keywordOperator: feed.keywordOperator || 'OR',
        language: feed.language || 'fr',
        country: feed.country || 'FR',
        // Nouveaux champs pour les filtres avancés Google News
        exactPhrase: feed.exactPhrase || '',
        allWords: feed.allWords || '',
        excludeWords: feed.excludeWords || '',
        website: feed.website || '',
        dateFilter: feed.dateFilter || '',
        startsWith: feed.startsWith || '',
        familleAchat: feed.familleAchat || ''
      });
    }
  }, [feed]);
  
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
      setPreviewError('Veuillez saisir au moins une URL RSS ou un mot-clé de base pour prévisualiser les résultats.');
      setIsLoadingPreview(false);
      return;
    }
    
    try {
      let articles = [];
      
      if (isRssFeed) {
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
        
        const response = await fetch(`/api/simple-news?${params.toString()}`);
        if (response.ok) {
          const data = await response.json();
          articles = data.articles || data || [];
        } else {
          throw new Error(`Erreur ${response.status}: ${response.statusText}`);
        }
      } else {
        // Prévisualisation pour Google News avec filtres avancés
        const params = new URLSearchParams();
        
        // Construire la requête Google News comme dans l'interface Google News
        // 1. Mot-clé de base (obligatoire)
        let baseKeyword = '';
        if (formData.includeKeywords?.trim()) {
          baseKeyword = formData.includeKeywords.trim();
        } else if (formData.allWords?.trim()) {
          baseKeyword = formData.allWords.trim();
        } else if (formData.exactPhrase?.trim()) {
          baseKeyword = formData.exactPhrase.trim();
        } else if (formData.website?.trim()) {
          baseKeyword = `site:${formData.website.trim()}`;
        } else {
          baseKeyword = 'achat'; // Mot-clé par défaut
        }
        
        // 2. Construire la requête complète avec les filtres avancés
        let fullQuery = baseKeyword;
        
        // Ajouter l'expression exacte si fournie
        if (formData.exactPhrase?.trim() && !baseKeyword.includes('"')) {
          fullQuery = `"${formData.exactPhrase.trim()}"`;
        }
        
        // Ajouter les mots-clés supplémentaires
        if (formData.allWords?.trim() && !baseKeyword.includes(formData.allWords.trim())) {
          fullQuery += ` ${formData.allWords.trim()}`;
        }
        
        // Ajouter le site web si spécifié
        if (formData.website?.trim() && !baseKeyword.includes('site:')) {
          fullQuery += ` site:${formData.website.trim()}`;
        }
        
        // Ajouter les mots à exclure
        if (formData.excludeWords?.trim()) {
          const excludeWords = formData.excludeWords.trim().split(' ').map(word => `-${word}`).join(' ');
          fullQuery += ` ${excludeWords}`;
        }
        
        // Ajouter les mots-clés d'exclusion
        if (formData.excludeKeywords?.trim()) {
          const excludeKeywords = formData.excludeKeywords.trim().split(' ').map(word => `-${word}`).join(' ');
          fullQuery += ` ${excludeKeywords}`;
        }
        
        // Ajouter le filtre "commence par" si spécifié
        if (formData.startsWith?.trim()) {
          fullQuery += ` "${formData.startsWith.trim()}*"`;
        }
        
        // Passer la requête construite à l'API
        params.append('query', fullQuery);
        
        // Paramètres de langue et pays
        params.append('language', formData.language);
        params.append('country', formData.country);
        params.append('operator', formData.keywordOperator);
        params.append('preview', 'true');
        
        // Ajouter les filtres supplémentaires pour le traitement côté serveur
        if (formData.dateFilter) {
          params.append('dateFilter', formData.dateFilter);
        }
        if (formData.familleAchat) {
          params.append('familleAchat', formData.familleAchat);
        }
        
        const response = await fetch(`/api/simple-news?${params.toString()}`);
        if (response.ok) {
          const data = await response.json();
          articles = data.articles || data || [];
        } else {
          const errorText = await response.text();
          console.error('Erreur API simple-news:', response.status, errorText);
          throw new Error(`Erreur ${response.status}: ${response.statusText}`);
        }
      }
      
      // Les articles sont maintenant filtrés par `safePreviewArticles` via `useMemo`
      setPreviewArticles(articles);
      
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
    setError('');
    
    // Validation du titre (toujours requis)
    if (!formData.title.trim()) {
      setError('Le titre est requis');
      return;
    }
    
    // Filtrer les URLs non vides
    const validUrls = formData.urls.filter(url => url.trim() !== '');
    
    // Convertir les chaînes de mots-clés en tableaux
    const includeKeywords = formData.includeKeywords
      .split(',')
      .map(k => k.trim())
      .filter(k => k);
    
    const excludeKeywords = formData.excludeKeywords
      .split(',')
      .map(k => k.trim())
      .filter(k => k);
    
    // Déterminer le type de feed en fonction des URLs
    const isRssFeed = validUrls.length > 0;
    const sourceType = isRssFeed ? 'rss' : 'google-news';
    
    // Validation spécifique au type de feed
    if (!isRssFeed && includeKeywords.length === 0 && !formData.exactPhrase.trim() && !formData.allWords.trim()) {
      setError('Au moins un mot-clé à inclure ou un filtre avancé est requis pour les feeds Google News');
      return;
    }
    
    try {
      setIsSubmitting(true);
      
      // Préparer les données mises à jour
      const updatedData = {
        title: formData.title,
        description: formData.description,
        url: isRssFeed ? validUrls[0] : '',
        sourceType: sourceType,
        includeKeywords,
        excludeKeywords,
        keywordOperator: formData.keywordOperator,
        language: formData.language,
        country: formData.country,
        // Nouveaux filtres avancés
        exactPhrase: formData.exactPhrase,
        allWords: formData.allWords,
        excludeWords: formData.excludeWords,
        website: formData.website,
        dateFilter: formData.dateFilter,
        startsWith: formData.startsWith,
        familleAchat: formData.familleAchat
      };
      
      // Pour les feeds Google News, ajouter la propriété query
      // C'est important car googleNewsService.js vérifie d'abord feed.query.include
      if (!isRssFeed) {
        updatedData.query = {
          include: includeKeywords,
          exclude: excludeKeywords
        };
      }
      
      // Mettre à jour le feed
      const updatedFeed = await updateFeed(feed.id, updatedData);
      
      if (onSuccess) onSuccess(updatedFeed);
      if (onFeedUpdated) onFeedUpdated(updatedFeed);
      
      if (onClose) onClose();
    } catch (err) {
      setError(err.message || 'Erreur lors de la mise à jour du feed');
    } finally {
      setIsSubmitting(false);
    }
  };
  
  return (
    <div className="w-full max-w-2xl max-h-[85vh] flex flex-col p-4 md:p-6">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center">
          <PencilSquareIcon className="w-5 h-5 inline-block mr-2 text-blue-600" />
          <h2 className="text-xl font-semibold text-gray-800 dark:text-gray-200">Modifier le feed</h2>
        </div>
        <button 
          onClick={onClose}
          className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
        >
          <XMarkIcon className="w-6 h-6" />
        </button>
      </div>
      
      {error && (
        <div className="mb-4 p-3 bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-200 rounded-md">
          {error}
        </div>
      )}
      
      <div className="flex-1 overflow-y-auto space-y-4 pr-2">
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Section Informations de base */}
          <CollapsibleSection
            title="Informations de base"
            icon={PencilSquareIcon}
            defaultExpanded={true}
          >
            <div className="grid grid-cols-1 gap-4">
              <div>
                <label htmlFor="title" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Titre du feed *
                </label>
                <input
                  type="text"
                  id="title"
                  name="title"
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
                Si aucune URL n'est fournie, le feed sera de type Google News et utilisera les mots-clés pour rechercher des articles.
              </p>
              
              {formData.urls.map((url, index) => (
                <div key={index} className="flex gap-2 items-start">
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
                    className="p-2 text-red-500 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300"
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
          
          {/* Section Mots-clés */}
          <CollapsibleSection
            title="Mots-clés"
            icon={AdjustmentsHorizontalIcon}
            defaultExpanded={false}
          >
            <div className="grid grid-cols-1 gap-4">
              <div>
                <label htmlFor="includeKeywords" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Mots-clés à inclure (séparés par des virgules) *
                </label>
                <input
                  type="text"
                  id="includeKeywords"
                  name="includeKeywords"
                  value={formData.includeKeywords}
                  onChange={handleChange}
                  placeholder="achat, logistique, supply chain"
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-gray-200"
                />
                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  Requis si aucune URL RSS n'est fournie.
                </p>
              </div>
              
              <div>
                <label htmlFor="keywordOperator" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Opérateur pour les mots-clés
                </label>
                <select
                  id="keywordOperator"
                  name="keywordOperator"
                  value={formData.keywordOperator}
                  onChange={handleChange}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-gray-200"
                >
                  <option value="OR">OU (OR) - Au moins un mot-clé doit être présent</option>
                  <option value="AND">ET (AND) - Tous les mots-clés doivent être présents</option>
                </select>
                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  Détermine comment les mots-clés sont combinés dans la recherche.
                </p>
              </div>
              
              <div>
                <label htmlFor="excludeKeywords" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Mots-clés à exclure (séparés par des virgules)
                </label>
                <input
                  type="text"
                  id="excludeKeywords"
                  name="excludeKeywords"
                  value={formData.excludeKeywords}
                  onChange={handleChange}
                  placeholder="politique, sport"
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-gray-200"
                />
              </div>
            </div>
          </CollapsibleSection>

          
          {/* Section Filtres avancés Google News */}
          <CollapsibleSection
            title="Filtres avancés Google News"
            icon={AdjustmentsHorizontalIcon}
            defaultExpanded={false}
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 md:gap-4">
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
                  placeholder='"phrase exacte"'
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-gray-200"
                />
              </div>
              
              <div>
                <label htmlFor="allWords" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Contient tous ces mots
                </label>
                <input
                  type="text"
                  id="allWords"
                  name="allWords"
                  value={formData.allWords}
                  onChange={handleChange}
                  placeholder="mot1 mot2 mot3"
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
                  placeholder="mot1 mot2"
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
                  placeholder="example.com"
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
              
              <div>
                <label htmlFor="startsWith" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Commence par
                </label>
                <input
                  type="text"
                  id="startsWith"
                  name="startsWith"
                  value={formData.startsWith}
                  onChange={handleChange}
                  placeholder="Début du titre"
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-gray-200"
                />
              </div>
              
              <div className="md:col-span-2">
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
                  <option value="Achats généraux">Achats généraux</option>
                  <option value="Achats IT & Télécoms">Achats IT & Télécoms</option>
                  <option value="Logistique & Transport">Logistique & Transport</option>
                  <option value="Marketing & Communication">Marketing & Communication</option>
                  <option value="Prestations intellectuelles & Experts">Prestations intellectuelles & Experts</option>
                  <option value="Ressources humaines & Formation">Ressources humaines & Formation</option>
                </select>
              </div>
            </div>
          </CollapsibleSection>
          
          {/* Section Options de recherche */}
          <CollapsibleSection
            title="Options de recherche"
            icon={GlobeAltIcon}
            defaultExpanded={false}
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 md:gap-4">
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
            <div className="flex flex-col sm:flex-row gap-2 sm:gap-0 justify-between">
              <button
                type="button"
                onClick={handlePreview}
                className="w-full sm:w-auto px-4 py-2 text-sm font-medium text-white bg-green-600 hover:bg-green-700 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500 flex items-center justify-center"
                disabled={isSubmitting}
              >
                <EyeIcon className="w-4 h-4 mr-2" />
                Prévisualiser
              </button>
              
              <div className="flex flex-col sm:flex-row gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="w-full sm:w-auto px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:text-gray-300 dark:hover:bg-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-gray-500 flex items-center justify-center"
                >
                  <XMarkIcon className="w-4 h-4 mr-2" />
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className={`w-full sm:w-auto px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 flex items-center justify-center ${isSubmitting ? 'opacity-70 cursor-not-allowed' : ''}`}
                >
                  {isSubmitting ? (
                    <>
                      <div className="animate-spin -ml-1 mr-2 h-4 w-4 text-white inline-block border-2 border-white border-t-transparent rounded-full"></div>
                      Mise à jour...
                    </>
                  ) : 'Mettre à jour'}
                </button>
              </div>
            </div>
          </div>
        </form>
      </div>
      
      {/* Modal de prévisualisation */}
      {showPreview && (
        <Modal 
          isOpen={showPreview} 
          onClose={() => setShowPreview(false)}
          title="Prévisualisation des articles"
        >
          {isLoadingPreview && <p className="text-center text-gray-600 dark:text-gray-400 p-4">Chargement de la prévisualisation...</p>}
          {previewError && !isLoadingPreview && <p className="text-center text-red-500 dark:text-red-400 p-4">{previewError}</p>}
          
          {!isLoadingPreview && !previewError && (
            previewArticles.length === 0 ? (
              <p className="text-center text-gray-600 dark:text-gray-400 p-4">Aucun article trouvé pour cette prévisualisation.</p>
            ) : (
              <ArticleList articles={previewArticles} isPreview={true} />
            )
          )}
        </Modal>
      )}
    </div>
  );
}







