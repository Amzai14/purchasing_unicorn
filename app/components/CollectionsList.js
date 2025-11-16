'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { getAllCollections } from '../services/collectionService';

/**
 * Composant pour afficher la liste des collections dans la barre latérale
 */
export default function CollectionsList({ onSelectCollection }) {
  const [collections, setCollections] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  
  useEffect(() => {
    // Charger les collections au montage du composant
    const loadCollections = async () => {
      try {
        const allCollections = await getAllCollections();
        setCollections(allCollections);
      } catch (error) {
        console.error('Erreur lors du chargement des collections:', error);
        setCollections([]); // Set empty array on error
      } finally {
        setIsLoading(false);
      }
    };
    
    loadCollections();
    
    // Écouter les changements dans le localStorage pour les collections
    const handleCollectionsChange = () => {
      loadCollections();
    };
    
    window.addEventListener('collections-changed', handleCollectionsChange);
    return () => window.removeEventListener('collections-changed', handleCollectionsChange);
  }, []);
  
  if (isLoading) {
    return (
      <div className="p-4">
        <div className="h-6 bg-gray-200 rounded animate-pulse mb-2"></div>
        <div className="h-6 bg-gray-200 rounded animate-pulse mb-2"></div>
        <div className="h-6 bg-gray-200 rounded animate-pulse"></div>
      </div>
    );
  }
  
  if (collections.length === 0) {
    return (
      <div className="p-4 text-gray-500 text-sm">
        <p>Aucune collection créée</p>
        <p className="mt-2">
          <Link href="/collections" className="text-blue-500 hover:underline">
            Créer une collection
          </Link>
        </p>
      </div>
    );
  }
  
  return (
    <div className="py-2">
      <ul>
        {collections.map(collection => (
          <li key={collection.id}>
            <button
              onClick={() => onSelectCollection && onSelectCollection(collection)}
              className="flex items-center w-full px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 focus:outline-none"
            >
              <div 
                className="w-3 h-3 rounded-full mr-3" 
                style={{ backgroundColor: collection.color }}
              />
              <span className="truncate">
                {collection.name}
                {collection.isOwner === false && (
                  <span className="ml-2 text-xs text-gray-500">(Partagé)</span>
                )}
              </span>
            </button>
          </li>
        ))}
      </ul>
      <div className="mt-2 px-4">
        <Link 
          href="/collections"
          className="text-xs text-blue-500 hover:underline"
        >
          Gérer les collections
        </Link>
      </div>
    </div>
  );
}