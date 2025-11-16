'use client';

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';

import FolderTreeModal from './FolderTreeModal';
import { validateArticle } from '../utils/collectionHelpers';
import {
  getAllCollections,
  isArticleInCollection,
  isQuotaExceeded,
} from '../services/collectionService';
import { useNotification } from './Notification';

/**
 * Button used to add an article to a collection
 * Opens the folder tree modal inside a portal anchored to document.body
 */
export default function AddToCollectionButton({ article }) {
  const [showSelector, setShowSelector] = useState(false);
  const [added, setAdded] = useState(false);
  const [portalTarget, setPortalTarget] = useState(null);

  const { showWarning } = useNotification();

  const handleOutsideClick = () => {
    setShowSelector(false);
  };

  useEffect(() => {
    if (typeof document === 'undefined') {
      return;
    }
    setPortalTarget(document.body);
  }, []);

  useEffect(() => {
    if (!portalTarget || !showSelector) {
      return;
    }

    const previousOverflow = portalTarget.style.overflow;
    portalTarget.style.overflow = 'hidden';

    return () => {
      portalTarget.style.overflow = previousOverflow;
    };
  }, [portalTarget, showSelector]);

  const handleClick = (event) => {
    if (event) {
      event.preventDefault();
      event.stopPropagation();
    }

    console.log('[AddToCollectionButton] Article reçu:', article);

    const validation = validateArticle(article);
    if (!validation.valid) {
      console.error('[AddToCollectionButton] Invalid article:', validation.error);
      showWarning("Impossible d'ajouter cet article", validation.error);
      return;
    }

    if (isQuotaExceeded()) {
      showWarning(
        'Votre stockage local est plein.',
        'Les collections sont synchronisées avec le serveur mais le cache local est désactivé.'
      );
    }

    setShowSelector(true);
  };

  useEffect(() => {
    if (added) {
      const timer = setTimeout(() => setAdded(false), 2000);
      return () => clearTimeout(timer);
    }
  }, [added]);

  const isArticleValid = article && validateArticle(article).valid;

  const buttonClass = () => {
    if (!isArticleValid) return 'text-red-400 cursor-not-allowed';
    if (added) return 'text-green-500';
    return 'text-gray-500 hover:text-gray-700';
  };

  return (
    <>
      <button
        onClick={handleClick}
        onMouseDown={(event) => {
          event.preventDefault();
          event.stopPropagation();
        }}
        disabled={!isArticleValid}
        className={`focus:outline-none transition-colors ${buttonClass()}`}
        title={
          !isArticleValid
            ? `Impossible d'ajouter: ${validateArticle(article)?.error || 'Article invalide'}`
            : 'Ajouter à un dossier'
        }
        aria-label="Ajouter à un dossier"
      >
        {added ? (
          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
            <path
              fillRule="evenodd"
              d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
              clipRule="evenodd"
            />
          </svg>
        ) : (
          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
            <path d="M7 3a1 1 0 000 2h6a1 1 0 100-2H7zM4 7a1 1 0 011-1h10a1 1 0 110 2H5a1 1 0 01-1-1zM2 11a2 2 0 012-2h12a2 2 0 012 2v4a2 2 0 01-2 2H4a2 2 0 01-2-2v-4z" />
          </svg>
        )}
      </button>

      {showSelector && portalTarget
        ? createPortal(
            <div
              className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-900/30 backdrop-blur-sm p-4"
              onClick={handleOutsideClick}
              role="dialog"
              aria-modal="true"
            >
              <div
                className="relative w-full max-w-md max-h-[calc(100vh-2rem)] bg-white dark:bg-gray-800 rounded-lg shadow-lg"
                onClick={(event) => event.stopPropagation()}
                style={{ maxHeight: '90vh', overflow: 'auto' }}
              >
                <FolderTreeModal
                  article={article}
                  onClose={async (hasChanges) => {
                    setShowSelector(false);
                    if (hasChanges !== true) return;
                    try {
                      const collections = await getAllCollections();
                      const found = collections.some((collection) =>
                        isArticleInCollection(collection.id, article)
                      );
                      if (found) {
                        setAdded(true);
                      }
                    } catch {
                      // ignore errors while refreshing collections
                    }
                  }}
                  onAdded={() => {
                    setAdded(true);
                    setShowSelector(false);
                  }}
                />
              </div>
            </div>,
            portalTarget
          )
        : null}
    </>
  );
}
