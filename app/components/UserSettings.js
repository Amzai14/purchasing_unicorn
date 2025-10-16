'use client';

/**
 * Composant de gestion des paramètres utilisateur
 * 
 * Permet de configurer :
 * - Préférences de notification
 * - Paramètres d'affichage
 * - Gestion du compte
 * - Préférences de résumé IA
 */

import { useState, useEffect } from 'react';
import { useSession, signOut } from 'next-auth/react';
import { getUserSettings, saveUserSettings } from '../services/userService';
import { 
  BellIcon, 
  EyeOpenIcon, 
  GearIcon, 
  PersonIcon, 
  UploadIcon, 
  Cross2Icon 
} from '@radix-ui/react-icons';
import DataExportImport from './DataExportImport';

export default function UserSettings({ isOpen, onClose }) {
  const { data: session } = useSession();
  const [settings, setSettings] = useState({
    // Notifications
    notifications: {
      autoHide: true,
      hideDelay: 5000
    },
    // Affichage
    display: {
      theme: 'auto', // 'light', 'dark', 'auto'
      articlesPerPage: 20,
      showQuotaInHeader: true,
      compactMode: false,
      showImages: true,
      showSummaryButton: true
    },
    // Résumé IA
    aiSummary: {
      autoExpand: false,
      preferredLength: 'medium', // 'short', 'medium', 'long'
      includeKeyPoints: true,
      language: 'fr',
      apiKey: '' // Clé API Hugging Face
    },
    // Compte
    account: {
      email: '',
      name: '',
      timezone: 'Europe/Paris'
    },
    data: {
      autoBackup: true,
      backupFrequency: 'weekly',
      exportFormat: 'json'
    }
  });
  
  const [loading, setLoading] = useState(false);
  const [saved, setSaved] = useState(false);
  const [activeTab, setActiveTab] = useState('notifications');
  const [showDataExport, setShowDataExport] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  useEffect(() => {
    if (isOpen) {
      loadSettings();
    }
  }, [isOpen]);

  const loadSettings = async () => {
    try {
      const userSettings = await getUserSettings();
      if (userSettings) {
        setSettings(prev => ({ ...prev, ...userSettings }));
      }
    } catch (error) {
      console.error('Erreur lors du chargement des paramètres:', error);
    }
  };

  const handleSave = async () => {
    setLoading(true);
    try {
      await saveUserSettings(settings);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch (error) {
      console.error('Erreur lors de la sauvegarde:', error);
    } finally {
      setLoading(false);
    }
  };

  const updateSetting = (category, key, value) => {
    setSettings(prev => ({
      ...prev,
      [category]: {
        ...prev[category],
        [key]: value
      }
    }));
  };

  const handleLogout = async () => {
    try {
      await signOut({ callbackUrl: '/signin' });
      onClose();
    } catch (error) {
      console.error('Erreur lors de la déconnexion:', error);
    }
  };

  const confirmLogout = () => {
    setShowLogoutConfirm(true);
  };

  const cancelLogout = () => {
    setShowLogoutConfirm(false);
  };

  const tabs = [
    { id: 'notifications', label: 'Notifications', icon: <BellIcon className="w-5 h-5" /> },
    { id: 'display', label: 'Affichage', icon: <EyeOpenIcon className="w-5 h-5" /> },
    { id: 'aiSummary', label: 'Résumé IA', icon: <GearIcon className="w-5 h-5" /> },
    { id: 'account', label: 'Compte', icon: <PersonIcon className="w-5 h-5" /> },
    { id: 'data', label: 'Données', icon: <UploadIcon className="w-5 h-5" /> }
  ];

  const getTabIcon = (iconElement) => {
    // The icon is now directly the Radix icon component
    return iconElement;
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
            Paramètres utilisateur
          </h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
          >
            <Cross2Icon className="w-6 h-6" />
          </button>
        </div>

        <div className="flex h-[calc(90vh-8rem)]">
          {/* Sidebar */}
          <div className="w-64 bg-gray-50 dark:bg-gray-900 border-r border-gray-200 dark:border-gray-700">
            <nav className="p-4 space-y-2">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`w-full flex items-center px-3 py-2 text-sm font-medium rounded-md transition-colors ${
                    activeTab === tab.id
                      ? 'bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-200'
                      : 'text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800'
                  }`}
                >
                  {getTabIcon(tab.icon)}
                  <span className="ml-3">{tab.label}</span>
                </button>
              ))}
            </nav>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto">
            <div className="p-6">
              {/* Notifications Tab */}
              {activeTab === 'notifications' && (
                <div className="space-y-6">
                  <h3 className="text-lg font-medium text-gray-900 dark:text-white">
                    Préférences de notification
                  </h3>
                  
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                          Masquage automatique
                        </label>
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                          Les notifications se ferment automatiquement
                        </p>
                      </div>
                      <input
                        type="checkbox"
                        checked={settings.notifications.autoHide}
                        onChange={(e) => updateSetting('notifications', 'autoHide', e.target.checked)}
                        className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                      />
                    </div>

                    {settings.notifications.autoHide && (
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                          Délai de masquage (secondes)
                        </label>
                        <input
                          type="range"
                          min="2"
                          max="10"
                          step="1"
                          value={settings.notifications.hideDelay / 1000}
                          onChange={(e) => updateSetting('notifications', 'hideDelay', parseInt(e.target.value) * 1000)}
                          className="w-full"
                        />
                        <div className="flex justify-between text-xs text-gray-500 dark:text-gray-400 mt-1">
                          <span>2s</span>
                          <span>{settings.notifications.hideDelay / 1000}s</span>
                          <span>10s</span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Display Tab */}
              {activeTab === 'display' && (
                <div className="space-y-6">
                  <h3 className="text-lg font-medium text-gray-900 dark:text-white">
                    Préférences d'affichage
                  </h3>
                  
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        Thème
                      </label>
                      <select
                        value={settings.display.theme}
                        onChange={(e) => updateSetting('display', 'theme', e.target.value)}
                        className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                      >
                        <option value="auto">Automatique</option>
                        <option value="light">Clair</option>
                        <option value="dark">Sombre</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        Articles par page
                      </label>
                      <select
                        value={settings.display.articlesPerPage}
                        onChange={(e) => updateSetting('display', 'articlesPerPage', parseInt(e.target.value))}
                        className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                      >
                        <option value={10}>10</option>
                        <option value={20}>20</option>
                        <option value={50}>50</option>
                        <option value={100}>100</option>
                      </select>
                    </div>

                    <div className="flex items-center justify-between">
                      <div>
                        <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                          Afficher les quotas dans l'en-tête
                        </label>
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                          Affichage permanent des informations de quota
                        </p>
                      </div>
                      <input
                        type="checkbox"
                        checked={settings.display.showQuotaInHeader}
                        onChange={(e) => updateSetting('display', 'showQuotaInHeader', e.target.checked)}
                        className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                      />
                    </div>

                    <div className="flex items-center justify-between">
                      <div>
                        <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                          Mode compact
                        </label>
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                          Affichage plus dense des articles
                        </p>
                      </div>
                      <input
                        type="checkbox"
                        checked={settings.display.compactMode}
                        onChange={(e) => updateSetting('display', 'compactMode', e.target.checked)}
                        className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                      />
                    </div>

                    <div className="flex items-center justify-between">
                      <div>
                        <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                          Afficher les images
                        </label>
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                          Images des articles dans la liste
                        </p>
                      </div>
                      <input
                        type="checkbox"
                        checked={settings.display.showImages}
                        onChange={(e) => updateSetting('display', 'showImages', e.target.checked)}
                        className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* AI Summary Tab */}
              {activeTab === 'aiSummary' && (
                <div className="space-y-6">
                  <h3 className="text-lg font-medium text-gray-900 dark:text-white">
                    Préférences de résumé IA
                  </h3>
                  
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        Longueur préférée
                      </label>
                      <select
                        value={settings.aiSummary.preferredLength}
                        onChange={(e) => updateSetting('aiSummary', 'preferredLength', e.target.value)}
                        className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                      >
                        <option value="short">Court (2-3 phrases)</option>
                        <option value="medium">Moyen (1 paragraphe)</option>
                        <option value="long">Long (2-3 paragraphes)</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        Langue
                      </label>
                      <select
                        value={settings.aiSummary.language}
                        onChange={(e) => updateSetting('aiSummary', 'language', e.target.value)}
                        className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                      >
                        <option value="fr">Français</option>
                        <option value="en">English</option>
                        <option value="es">Español</option>
                        <option value="de">Deutsch</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        Clé API Hugging Face
                      </label>
                      <input
                        type="password"
                        value={settings.aiSummary.apiKey}
                        onChange={(e) => updateSetting('aiSummary', 'apiKey', e.target.value)}
                        className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                        placeholder="hf_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
                      />
                      <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                        Optionnelle. Obtenez votre clé sur{' '}
                        <a 
                          href="https://huggingface.co/settings/tokens" 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300"
                        >
                          huggingface.co/settings/tokens
                        </a>
                      </p>
                    </div>

                    <div className="flex items-center justify-between">
                      <div>
                        <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                          Expansion automatique
                        </label>
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                          Afficher automatiquement le résumé dans la modale
                        </p>
                      </div>
                      <input
                        type="checkbox"
                        checked={settings.aiSummary.autoExpand}
                        onChange={(e) => updateSetting('aiSummary', 'autoExpand', e.target.checked)}
                        className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                      />
                    </div>

                    <div className="flex items-center justify-between">
                      <div>
                        <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                          Inclure les points clés
                        </label>
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                          Ajouter une liste de points importants
                        </p>
                      </div>
                      <input
                        type="checkbox"
                        checked={settings.aiSummary.includeKeyPoints}
                        onChange={(e) => updateSetting('aiSummary', 'includeKeyPoints', e.target.checked)}
                        className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Account Tab */}
              {activeTab === 'account' && (
                <div className="space-y-6">
                  <h3 className="text-lg font-medium text-gray-900 dark:text-white">
                    Informations du compte
                  </h3>
                  
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        Email
                      </label>
                      <input
                        type="email"
                        value={settings.account.email}
                        onChange={(e) => updateSetting('account', 'email', e.target.value)}
                        className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                        placeholder="votre@email.com"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        Nom
                      </label>
                      <input
                        type="text"
                        value={settings.account.name}
                        onChange={(e) => updateSetting('account', 'name', e.target.value)}
                        className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                        placeholder="Votre nom"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        Fuseau horaire
                      </label>
                      <select
                        value={settings.account.timezone}
                        onChange={(e) => updateSetting('account', 'timezone', e.target.value)}
                        className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                      >
                        <option value="Europe/Paris">Europe/Paris (CET)</option>
                        <option value="Europe/London">Europe/London (GMT)</option>
                        <option value="America/New_York">America/New_York (EST)</option>
                        <option value="America/Los_Angeles">America/Los_Angeles (PST)</option>
                        <option value="Asia/Tokyo">Asia/Tokyo (JST)</option>
                      </select>
                    </div>

                    {/* Section Déconnexion */}
                    <div className="border-t border-gray-200 dark:border-gray-700 pt-6 mt-6">
                      <h4 className="text-md font-medium text-gray-900 dark:text-white mb-4">
                        Sécurité du compte
                      </h4>
                      
                      <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4">
                        <div className="flex items-start">
                          <div className="flex-shrink-0">
                            <svg className="h-5 w-5 text-red-400" fill="currentColor" viewBox="0 0 20 20">
                              <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                            </svg>
                          </div>
                          <div className="ml-3 flex-1">
                            <h5 className="text-sm font-medium text-red-800 dark:text-red-200">
                              Déconnexion du compte
                            </h5>
                            <p className="text-sm text-red-700 dark:text-red-300 mt-1">
                              Vous serez redirigé vers la page de connexion. Vos paramètres seront sauvegardés.
                            </p>
                            <div className="mt-3">
                              <button
                                onClick={confirmLogout}
                                className="inline-flex items-center px-3 py-2 border border-transparent text-sm leading-4 font-medium rounded-md text-white bg-red-600 hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 transition-colors duration-200"
                              >
                                <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                                </svg>
                                Se déconnecter
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Data Tab */}
              {activeTab === 'data' && (
                <div className="space-y-6">
                  <h3 className="text-lg font-medium text-gray-900 dark:text-white">
                    Gestion des données
                  </h3>
                  
                  <DataExportImport />
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between p-6 border-t border-gray-200 dark:border-gray-700">
          <div className="flex items-center space-x-2">
            {saved && (
              <div className="flex items-center text-green-600 dark:text-green-400">
                <svg className="w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                </svg>
                <span className="text-sm">Paramètres sauvegardés</span>
              </div>
            )}
          </div>
          
          <div className="flex space-x-3">
            <button
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-gray-300 dark:border-gray-600 dark:hover:bg-gray-600"
            >
              Annuler
            </button>
            <button
              onClick={handleSave}
              disabled={loading}
              className="px-4 py-2 text-sm font-medium text-white bg-blue-600 border border-transparent rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Sauvegarde...' : 'Sauvegarder'}
            </button>
          </div>
        </div>
      </div>

      {/* Modal de confirmation de déconnexion */}
      {showLogoutConfirm && (
        <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-60">
          <div className="bg-white dark:bg-gray-800 rounded-lg p-6 max-w-md w-full mx-4">
            <div className="flex items-center mb-4">
              <div className="flex-shrink-0">
                <svg className="h-6 w-6 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
                </svg>
              </div>
              <div className="ml-3">
                <h3 className="text-lg font-medium text-gray-900 dark:text-white">
                  Confirmer la déconnexion
                </h3>
              </div>
            </div>
            
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">
              Êtes-vous sûr de vouloir vous déconnecter ? Vous devrez vous reconnecter pour accéder à votre tableau de bord.
            </p>
            
            <div className="flex justify-end space-x-3">
              <button
                onClick={cancelLogout}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-gray-300 dark:border-gray-600 dark:hover:bg-gray-600"
              >
                Annuler
              </button>
              <button
                onClick={handleLogout}
                className="px-4 py-2 text-sm font-medium text-white bg-red-600 border border-transparent rounded-md hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
              >
                Se déconnecter
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}