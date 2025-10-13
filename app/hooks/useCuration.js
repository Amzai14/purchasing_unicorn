// app/hooks/useCuration.js
'use client';

import { useState, useEffect, useCallback } from 'react';
import { loadCurationIds, addHiddenIds } from '../services/curationService';

/**
 * Hook pour gérer la curation des articles (masquage).
 * Fournit un ensemble d'IDs d'articles masqués et une fonction pour masquer des articles.
 * Les IDs masqués sont persistés dans localStorage.
 * @returns {{hiddenIds: Set<string>, hide: (ids: string|string[]) => void}}
 */
export const useCuration = () => {
  const [hiddenIds, setHiddenIds] = useState(new Set());

  useEffect(() => {
    // Charger les IDs masqués au montage du composant (côté client uniquement)
    if (typeof window !== 'undefined') {
      setHiddenIds(loadCurationIds());
    }
  }, []);

  const hide = useCallback((idsToHide) => {
    if (typeof window === 'undefined') return;
    
    const newHiddenIds = addHiddenIds(idsToHide);
    setHiddenIds(new Set(newHiddenIds)); // Assurer une nouvelle instance pour déclencher le re-render
  }, []);

  return { hiddenIds, hide };
};