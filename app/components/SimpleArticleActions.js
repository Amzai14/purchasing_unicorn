"use client";

import { useState } from "react";
import { MoreVertical, Plus, ExternalLink, Trash2, Bookmark } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useNotification } from "./Notification";

export default function SimpleArticleActions() {
  const { showSuccess, showError } = useNotification();
  const [showAddToCollection, setShowAddToCollection] = useState(false);

  // Mock article data
  const mockArticle = {
    _id: "test-article-1",
    title: "Test Article Title",
    description: "This is a test article for testing the actions dropdown",
    link: "https://example.com",
    publishedAt: new Date(),
    source: "Test Source"
  };

  const handleAddToCollection = (article) => {
    console.log('[SimpleArticleActions] Adding to collection:', article);
    setShowAddToCollection(true);
    showSuccess('Article added to collection successfully!');
  };

  const handleDeleteFromFeed = (article) => {
    console.log('[SimpleArticleActions] Deleting from feed:', article);
    showSuccess('Article deleted from feed successfully!');
  };

  const handleOpenInNewTab = (article) => {
    console.log('[SimpleArticleActions] Opening in new tab:', article);
    if (article.link) {
      window.open(article.link, "_blank", "noopener,noreferrer");
    }
  };

  return (
    <div className="p-6 max-w-2xl mx-auto">
      <h1 className="text-2xl font-bold mb-4">Simple Article Actions Test</h1>
      
      <div className="bg-white border rounded-lg p-4 shadow-sm">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <h3 className="font-semibold text-lg mb-2">{mockArticle.title}</h3>
            <p className="text-gray-600 mb-3">{mockArticle.description}</p>
            <div className="flex items-center gap-2 text-sm text-gray-500">
              <span>{mockArticle.source}</span>
              <span>•</span>
              <span>{mockArticle.publishedAt.toLocaleDateString()}</span>
            </div>
          </div>
          
          <div className="flex items-center gap-2 ml-4">
            {/* Bookmark button */}
            <Button
              variant="ghost"
              size="sm"
              className="h-8 w-8 p-0"
              onClick={() => {
                console.log('Bookmark clicked');
                showSuccess('Article bookmarked!');
              }}
              title="Bookmark article"
            >
              <Bookmark className="h-4 w-4" />
            </Button>

            {/* Add to Collection button */}
            <Button
              variant="ghost"
              size="sm"
              className="h-8 w-8 p-0"
              onClick={() => {
                console.log('Add to collection clicked');
                handleAddToCollection(mockArticle);
              }}
              title="Add to collection"
            >
              <Plus className="h-4 w-4" />
            </Button>

            {/* Open in new tab button */}
            <Button
              variant="ghost"
              size="sm"
              className="h-8 w-8 p-0"
              onClick={() => {
                console.log('Open in new tab clicked');
                handleOpenInNewTab(mockArticle);
              }}
              title="Open in new tab"
            >
              <ExternalLink className="h-4 w-4" />
            </Button>

            {/* Delete button */}
            <Button
              variant="ghost"
              size="sm"
              className="h-8 w-8 p-0 text-red-600 hover:text-red-700"
              onClick={() => {
                console.log('Delete clicked');
                handleDeleteFromFeed(mockArticle);
              }}
              title="Delete from feed"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>

      {showAddToCollection && (
        <div className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
          <h4 className="font-semibold text-blue-900 mb-2">Add to Collection Modal</h4>
          <p className="text-blue-700">This would show the collection selector modal with the new folder/subfolder system.</p>
          <Button 
            onClick={() => setShowAddToCollection(false)}
            className="mt-2"
            size="sm"
          >
            Close
          </Button>
        </div>
      )}

      <div className="mt-6 p-4 bg-gray-50 rounded-lg">
        <h4 className="font-semibold mb-2">Test Instructions:</h4>
        <ol className="list-decimal list-inside space-y-1 text-sm">
          <li>Click the bookmark icon (first icon) to test bookmarking</li>
          <li>Click the plus icon (second icon) to test "Add to collection"</li>
          <li>Click the external link icon (third icon) to test "Open in new tab"</li>
          <li>Click the trash icon (fourth icon) to test "Delete from feed"</li>
        </ol>
      </div>
    </div>
  );
}

