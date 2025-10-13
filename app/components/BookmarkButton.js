'use client';

import { useState } from 'react';
import { StarIcon } from '@radix-ui/react-icons';

export default function BookmarkButton({ article, size = "h-4 w-4" }) {
  const [isBookmarked, setIsBookmarked] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const handleToggleBookmark = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    
    if (isLoading) return;
    
    setIsLoading(true);
    
    try {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 500));
      
      setIsBookmarked(!isBookmarked);
      
      // Here you would typically call your bookmark service
      // if (isBookmarked) {
      //   await removeBookmark(article.id);
      // } else {
      //   await addBookmark(article);
      // }
      
    } catch (error) {
      console.error('Error toggling bookmark:', error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <button
      onClick={handleToggleBookmark}
      disabled={isLoading}
      className={`text-gray-400 hover:text-yellow-500 transition-colors ${
        isBookmarked ? 'text-yellow-500' : ''
      } ${isLoading ? 'opacity-50 cursor-not-allowed' : ''}`}
      title={isBookmarked ? 'Retirer des favoris' : 'Ajouter aux favoris'}
    >
      <StarIcon className={size} />
    </button>
  );
}