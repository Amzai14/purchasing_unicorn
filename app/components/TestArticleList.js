"use client";

import { useState } from "react";
import { MoreVertical, Plus, ExternalLink, Trash2, Bookmark } from "lucide-react";
import { Card, CardContent } from "./ui/card";
import { Button } from "./ui/button";
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuSeparator, 
  DropdownMenuTrigger 
} from "./ui/dropdown-menu";
import { useNotification } from "./Notification";

export default function TestArticleList() {
  const { showSuccess, showError } = useNotification();
  
  // Mock articles data
  const [articles] = useState([
    {
      _id: "article-1",
      title: "Test Article 1",
      description: "This is a test article for testing the three dots menu",
      link: "https://example.com/article1",
      publishedAt: new Date(),
      source: "Test Source 1"
    },
    {
      _id: "article-2", 
      title: "Test Article 2",
      description: "Another test article for testing the dropdown menu",
      link: "https://example.com/article2",
      publishedAt: new Date(),
      source: "Test Source 2"
    }
  ]);

  const handleAddToCollection = (article) => {
    console.log('[TestArticleList] Adding to collection:', article);
    showSuccess('Article added to collection successfully!');
  };

  const handleDeleteFromFeed = (article) => {
    console.log('[TestArticleList] Deleting from feed:', article);
    showSuccess('Article deleted from feed successfully!');
  };

  const handleOpenInNewTab = (article) => {
    console.log('[TestArticleList] Opening in new tab:', article);
    if (article.link) {
      window.open(article.link, "_blank", "noopener,noreferrer");
    }
  };

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <h1 className="text-2xl font-bold mb-4">Test Article List with Three Dots Menu</h1>
      
      <div className="space-y-4">
        {articles.map((article, index) => (
          <Card key={article._id} className="hover:shadow-md transition-shadow">
            <CardContent className="p-4">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <h3 className="font-semibold text-lg mb-2">{article.title}</h3>
                  <p className="text-gray-600 mb-3">{article.description}</p>
                  <div className="flex items-center gap-2 text-sm text-gray-500">
                    <span>{article.source}</span>
                    <span>•</span>
                    <span>{article.publishedAt.toLocaleDateString()}</span>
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

                  {/* Share button */}
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-6 w-6 p-0"
                    onClick={() => showSuccess('Article shared!')}
                    title="Share article"
                  >
                    <Plus className="h-3 w-3" />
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
                          handleAddToCollection(article);
                        }}
                      >
                        <Plus className="mr-2 h-4 w-4" />
                        Ajouter à une collection
                      </DropdownMenuItem>
                      {article.link && (
                        <DropdownMenuItem
                          onClick={(e) => {
                            e.stopPropagation();
                            handleOpenInNewTab(article);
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
                          handleDeleteFromFeed(article);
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
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="mt-6 p-4 bg-blue-50 rounded-lg">
        <h4 className="font-semibold text-blue-900 mb-2">Test Instructions:</h4>
        <ol className="list-decimal list-inside space-y-1 text-sm text-blue-700">
          <li>Click the bookmark icon (first icon) to test bookmarking</li>
          <li>Click the share icon (second icon) to test sharing</li>
          <li>Click the three dots (⋮) to open the dropdown menu</li>
          <li>Test "Ajouter à une collection" - should show success message</li>
          <li>Test "Ouvrir dans un nouvel onglet" - should open example.com</li>
          <li>Test "Supprimer du flux" - should show success message</li>
        </ol>
      </div>
    </div>
  );
}
