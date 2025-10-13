// app/services/curationService.js

const CURATION_STORAGE_KEY = 'achatnews_curation_hidden_ids';

/**
 * Charge les IDs des articles masqués depuis localStorage.
 * @returns {Set<string>} Un ensemble d'IDs d'articles masqués.
 */
export const loadCurationIds = () => {
  if (typeof window === 'undefined') {
    return new Set();
  }
  try {
    const storedIds = localStorage.getItem(CURATION_STORAGE_KEY);
    return storedIds ? new Set(JSON.parse(storedIds)) : new Set();
  } catch (error) {
    console.error('Erreur lors du chargement des IDs de curation depuis localStorage:', error);
    return new Set();
  }
};

/**
 * Sauvegarde les IDs des articles masqués dans localStorage.
 * @param {Set<string>} hiddenIds Un ensemble d'IDs d'articles à sauvegarder.
 */
export const saveCurationIds = (hiddenIds) => {
  if (typeof window === 'undefined') {
    return;
  }
  try {
    localStorage.setItem(CURATION_STORAGE_KEY, JSON.stringify(Array.from(hiddenIds)));
  } catch (error) {
    console.error('Erreur lors de la sauvegarde des IDs de curation dans localStorage:', error);
  }
};

/**
 * Ajoute un ou plusieurs IDs à la liste des articles masqués.
 * @param {string|string[]} ids - Un ID unique ou un tableau d'IDs à masquer.
 * @returns {Set<string>} Le nouvel ensemble d'IDs masqués.
 */
export const addHiddenIds = (ids) => {
  const currentHiddenIds = loadCurationIds();
  const idsToAdd = Array.isArray(ids) ? ids : [ids];
  idsToAdd.forEach(id => currentHiddenIds.add(id.toString()));
  saveCurationIds(currentHiddenIds);
  return currentHiddenIds;
};

/**
 * (Optionnel) Retire un ou plusieurs IDs de la liste des articles masqués.
 * Bien que non explicitement demandé pour l'ajout, cela pourrait être utile.
 * @param {string|string[]} ids - Un ID unique ou un tableau d'IDs à ne plus masquer.
 * @returns {Set<string>} Le nouvel ensemble d'IDs masqués.
 */
export const removeHiddenIds = (ids) => {
  const currentHiddenIds = loadCurationIds();
  const idsToRemove = Array.isArray(ids) ? ids : [ids];
  idsToRemove.forEach(id => currentHiddenIds.delete(id.toString()));
  saveCurationIds(currentHiddenIds);
  return currentHiddenIds;
};