'use client';

import { useState } from 'react';

export default function CommentDisplay({ comment }) {
  const [showFullMessage, setShowFullMessage] = useState(false);
  
  // Render message with highlighted mentions
  const renderMessageWithMentions = (message, mentions) => {
    if (!mentions || mentions.length === 0) {
      return <span>{message}</span>;
    }

    // Sort mentions by position (descending) to avoid position shifts when replacing
    const sortedMentions = [...mentions].sort((a, b) => b.position - a.position);
    
    let result = message;
    
    sortedMentions.forEach(mention => {
      const before = result.substring(0, mention.position);
      const after = result.substring(mention.position + mention.length);
      const mentionText = result.substring(mention.position, mention.position + mention.length);
      
      result = before + 
        `<span class="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800 hover:bg-blue-200 transition-colors">
          ${mentionText}
        </span>` + 
        after;
    });
    
    return <span dangerouslySetInnerHTML={{ __html: result }} />;
  };

  const formatDate = (date) => {
    if (!date) return '';
    return new Date(date).toLocaleString('fr-FR', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getInitials = (firstName, lastName) => {
    const first = firstName?.charAt(0)?.toUpperCase() || '';
    const last = lastName?.charAt(0)?.toUpperCase() || '';
    return first + last;
  };

  return (
    <div className="bg-white border border-gray-200 rounded-lg p-4 space-y-3">
      {/* Comment header */}
      <div className="flex items-start space-x-3">
        <div className="flex-shrink-0">
          {comment.author?.avatar ? (
            <img
              src={comment.author.avatar}
              alt={comment.author.fullName}
              className="w-10 h-10 rounded-full"
            />
          ) : (
            <div className="w-10 h-10 bg-gray-300 rounded-full flex items-center justify-center">
              <span className="text-sm font-medium text-gray-600">
                {getInitials(comment.author?.firstName, comment.author?.lastName)}
              </span>
            </div>
          )}
        </div>
        
        <div className="flex-1 min-w-0">
          <div className="flex items-center space-x-2">
            <p className="text-sm font-medium text-gray-900">
              {comment.author?.fullName || 'Utilisateur inconnu'}
            </p>
            <span className="text-xs text-gray-500">
              {formatDate(comment.createdAt)}
            </span>
            {comment.updatedAt && comment.updatedAt !== comment.createdAt && (
              <span className="text-xs text-gray-400">
                (modifié)
              </span>
            )}
          </div>
          
          {/* Comment content */}
          <div className="mt-2">
            <div className="text-sm text-gray-700">
              {renderMessageWithMentions(comment.message, comment.mentions)}
            </div>
            
            {/* Show mentions info */}
            {comment.mentions && comment.mentions.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1">
                {comment.mentions.map((mention, index) => (
                  <span
                    key={index}
                    className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-50 text-blue-700 border border-blue-200"
                  >
                    @{mention.user?.fullName || mention.user?.email || 'Utilisateur inconnu'}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
      
      {/* Comment metadata */}
      {comment.metadata && Object.keys(comment.metadata).length > 0 && (
        <div className="text-xs text-gray-500 border-t pt-2">
          <details>
            <summary className="cursor-pointer hover:text-gray-700">
              Métadonnées
            </summary>
            <pre className="mt-1 text-xs bg-gray-50 p-2 rounded overflow-x-auto">
              {JSON.stringify(comment.metadata, null, 2)}
            </pre>
          </details>
        </div>
      )}
      
      {/* Comment actions */}
      <div className="flex items-center space-x-4 text-xs text-gray-500 border-t pt-2">
        <button className="hover:text-gray-700 transition-colors">
          Répondre
        </button>
        {comment.resolvedAt && (
          <span className="text-green-600">
            ✓ Résolu
          </span>
        )}
      </div>
    </div>
  );
}
