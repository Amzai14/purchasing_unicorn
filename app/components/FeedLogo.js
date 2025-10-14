import React, { useState } from 'react';
import { FileTextIcon, CheckCircledIcon } from '@radix-ui/react-icons';

export function FeedLogo({ feedUrl, sourceType }) {
  const [imageError, setImageError] = useState(false);
  
  // Normaliser le sourceType pour gérer les underscores
  const normalizedSourceType = (sourceType || '').replace(/_/g, '-');

  // Icône RSS par défaut
  const RSSIconDefault = () => (
    <div className="w-5 h-5 mr-2 bg-orange-500 rounded flex items-center justify-center">
      <FileTextIcon className="w-3 h-3 text-white" />
    </div>
  );

  // Icône Google minimaliste
  const GoogleIcon = () => (
    <div className="w-5 h-5 mr-2 flex items-center justify-center">
      <CheckCircledIcon className="w-5 h-5 text-green-500" />
    </div>
  );

  // Icône hybride Google + RSS
  if (normalizedSourceType === 'hybrid') {
    return (
      <div className="flex items-center mr-2 space-x-1">
        <div className="w-5 h-5 bg-orange-500 rounded flex items-center justify-center">
          <FileTextIcon className="w-3 h-3 text-white" />
        </div>
        <CheckCircledIcon className="w-5 h-5 text-green-500" />
      </div>
    );
  }

  // Si c'est Google News, afficher l'icône Google
  if (normalizedSourceType === 'google-news') {
    return <GoogleIcon />;
  }

  // Si pas d'URL ou erreur d'image, afficher l'icône RSS par défaut
  if (!feedUrl || imageError) {
    return <RSSIconDefault />;
  }

  // Sinon, essayer de récupérer le favicon du site
  try {
    const domain = new URL(feedUrl).hostname;
    const faviconUrl = `https://www.google.com/s2/favicons?domain=${domain}&sz=20`;
    
    return (
      <img
        src={faviconUrl}
        alt={`${domain} logo`}
        width={20}
        height={20}
        className="inline-block mr-2 align-middle"
        onError={() => setImageError(true)}
      />
    );
  } catch (error) {
    // Si l'URL est invalide, afficher l'icône RSS par défaut
    return <RSSIconDefault />;
  }
}