"use client";

import { useState } from "react";
import { MoreVertical, Plus, ExternalLink, Trash2, Bookmark } from "lucide-react";
import { Button } from "@/components/ui/button";
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuSeparator, 
  DropdownMenuTrigger 
} from "@/components/ui/dropdown-menu";
import { useNotification } from "./Notification";

export default function TestArticleActions() {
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
    console.log('[TestArticleActions] Adding to collection:', article);
    setShowAddToCollection(true);
    showSuccess('Article added to collection successfully!');
  };

  const handleDeleteFromFeed = (article) => {
    console.log('[TestArticleActions] Deleting from feed:', article);
    showSuccess('Article deleted from feed successfully!');
  };

  const handleOpenInNewTab = (article) => {
    console.log('[TestArticleActions] Opening in new tab:', article);
    if (article.link) {
      window.open(article.link, "_blank", "noopener,noreferrer");
    }
  };

  return (
    <div className="p-6 max-w-2xl mx-auto">
      <h1 className="text-2xl font-bold mb-4">Test Article Actions</h1>
      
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
          
          <div className="flex items-center gap-1 ml-4">
            {/* Bookmark button */}
            <Button
              variant="ghost"
              size="sm"
              className="h-6 w-6 p-0"
              onClick={() => showSuccess('Article bookmarked!')}
              title="Bookmark article"
            >
              <Bookmark className="h-3 w-3" />
            </Button>

            {/* Three dots dropdown menu */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-6 w-6 p-0"
                  onClick={(e) => e.stopPropagation()}
                >
                  <MoreVertical className="h-3 w-3" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem
                  onClick={(e) => {
                    e.stopPropagation();
                    handleAddToCollection(mockArticle);
                  }}
                >
                  <Plus className="mr-2 h-4 w-4" />
                  Ajouter à une collection
                </DropdownMenuItem>
                {mockArticle.link && (
                  <DropdownMenuItem
                    onClick={(e) => {
                      e.stopPropagation();
                      handleOpenInNewTab(mockArticle);
                    }}
                  >
                    <ExternalLink className="mr-2 h-4 w-4" />
                    Ouvrir dans un nouvel onglet
                  </DropdownMenuItem>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDeleteFromFeed(mockArticle);
                  }}
                  className="text-red-600"
                >
                  <Trash2 className="mr-2 h-4 w-4" />
                  Supprimer du flux
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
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
          <li>Click the bookmark icon to test bookmarking</li>
          <li>Click the three dots (⋮) to open the dropdown menu</li>
          <li>Test "Ajouter à une collection" - should show success message</li>
          <li>Test "Ouvrir dans un nouvel onglet" - should open example.com</li>
          <li>Test "Supprimer du flux" - should show success message</li>
        </ol>
      </div>
    </div>
  );
}

