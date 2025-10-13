import { loadCurationIds, saveCurationIds, addCurationId, removeCurationId } from '../../app/services/curationService';

// Mock localStorage
const localStorageMock = (() => {
  let store = {};
  return {
    getItem: (key) => store[key] || null,
    setItem: (key, value) => {
      store[key] = value.toString();
    },
    removeItem: (key) => {
      delete store[key];
    },
    clear: () => {
      store = {};
    }
  };
})();

Object.defineProperty(window, 'localStorage', {
  value: localStorageMock
});

describe('curationService', () => {
  beforeEach(() => {
    // Clear localStorage before each test
    localStorage.clear();
  });

  test('loadCurationIds should return an empty Set if no IDs are stored', () => {
    const ids = loadCurationIds();
    expect(ids).toBeInstanceOf(Set);
    expect(ids.size).toBe(0);
  });

  test('saveCurationIds should store IDs in localStorage', () => {
    const idsToSave = new Set(['id1', 'id2']);
    saveCurationIds(idsToSave);
    const storedIds = JSON.parse(localStorage.getItem('hiddenArticleIds'));
    expect(storedIds).toEqual(['id1', 'id2']);
  });

  test('loadCurationIds should load IDs from localStorage', () => {
    const idsToStore = ['id1', 'id2', 'id3'];
    localStorage.setItem('hiddenArticleIds', JSON.stringify(idsToStore));
    const loadedIds = loadCurationIds();
    expect(loadedIds).toEqual(new Set(idsToStore));
  });

  test('addCurationId should add a single ID to localStorage', () => {
    addCurationId('newId1');
    let ids = loadCurationIds();
    expect(ids.has('newId1')).toBe(true);
    expect(ids.size).toBe(1);

    // Add another ID
    addCurationId('newId2');
    ids = loadCurationIds();
    expect(ids.has('newId2')).toBe(true);
    expect(ids.size).toBe(2);

    // Adding an existing ID should not change the set
    addCurationId('newId1');
    ids = loadCurationIds();
    expect(ids.size).toBe(2);
  });

  test('addCurationId should add multiple IDs to localStorage', () => {
    addCurationId(['multiId1', 'multiId2']);
    const ids = loadCurationIds();
    expect(ids.has('multiId1')).toBe(true);
    expect(ids.has('multiId2')).toBe(true);
    expect(ids.size).toBe(2);

    // Add more, including duplicates and existing
    addCurationId(['multiId2', 'multiId3', 'multiId4']);
    const updatedIds = loadCurationIds();
    expect(updatedIds.has('multiId1')).toBe(true);
    expect(updatedIds.has('multiId2')).toBe(true);
    expect(updatedIds.has('multiId3')).toBe(true);
    expect(updatedIds.has('multiId4')).toBe(true);
    expect(updatedIds.size).toBe(4);
  });

  test('removeCurationId should remove an ID from localStorage', () => {
    const initialIds = new Set(['idToRemove', 'idToKeep']);
    saveCurationIds(initialIds);

    removeCurationId('idToRemove');
    const ids = loadCurationIds();
    expect(ids.has('idToRemove')).toBe(false);
    expect(ids.has('idToKeep')).toBe(true);
    expect(ids.size).toBe(1);

    // Removing a non-existent ID should not change the set or throw error
    removeCurationId('nonExistentId');
    const finalIds = loadCurationIds();
    expect(finalIds.size).toBe(1);
  });

  test('removeCurationId should handle removing from an empty set', () => {
    removeCurationId('anyId');
    const ids = loadCurationIds();
    expect(ids.size).toBe(0);
  });
});