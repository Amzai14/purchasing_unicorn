"use client";

import { useState, useEffect } from "react";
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

export default function TestFeedPage() {
  const { showSuccess, showError } = useNotification();
  
  // Mock articles data
  const [articles] = useState([
    {
      _id: "article-1",
      title: "Malaise chez Concentrix près de Vitré : les partis de gauche apportent leur soutien aux salariés - Ouest-France",
      description: "Les partis de gauche apportent leur soutien aux salariés de Concentrix près de Vitré.",
      link: "https://www.ouest-france.fr/bretagne/vitre-35500/malaise-chez-concentrix-pres-de-vitre-les-partis-de-gauche-apportent-leur-soutien-aux-salaries-1234567890",
      publishedAt: new Date(),
      source: "Ouest-France",
      feedId: "68fa94d14f37ea80e8e4912f"
    },
    {
      _id: "article-2", 
      title: "AI and automation at scale ? Concentrix et TP déçoivent. Foundever propulse Chris Halbard - en-contact.com",
      description: "Concentrix et Teleperformance déçoivent dans l'automatisation et l'IA.",
      link: "https://en-contact.com/ai-automation-concentrix-teleperformance-1234567890",
      publishedAt: new Date(),
      source: "en-contact.com",
      feedId: "68fa94d14f37ea80e8e4912f"
    },
    {
      _id: "article-3",
      title: "Concentrix massacré à Wall Street - Boursier.com",
      description: "Les actions de Concentrix chutent fortement à Wall Street.",
      link: "https://www.boursier.com/actualites/concentrix-massacre-wall-street-1234567890",
      publishedAt: new Date(),
      source: "Boursier.com",
      feedId: "68fa94d14f37ea80e8e4912f"
    }
  ]);

  const handleAddToCollection = (article) => {
    console.log('[TestFeedPage] Adding to collection:', article);
    showSuccess('Article added to collection successfully!');
  };

  const handleDeleteFromFeed = (article) => {
    console.log('[TestFeedPage] Deleting from feed:', article);
    showSuccess('Article deleted from feed successfully!');
  };

  const handleOpenInNewTab = (article) => {
    console.log('[TestFeedPage] Opening in new tab:', article);
    if (article.link) {
      window.open(article.link, "_blank", "noopener,noreferrer");
    }
  };

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold mb-2">Test Feed Page - Three Dots Menu</h1>
        <p className="text-gray-600">Testing the three dots menu functionality with mock articles</p>
      </div>
      
      <div className="space-y-4">
        {articles.map((article, index) => (
          <Card key={article._id} className="hover:shadow-md transition-shadow">
            <CardContent className="p-4">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                    <span className="text-sm text-gray-500">3w</span>
                    <span className="text-sm text-gray-500">•</span>
                    <span className="text-sm text-gray-500">👁 50</span>
                    <span className="text-sm text-gray-500">•</span>
                    <span className="text-sm bg-gray-100 px-2 py-1 rounded">{article.source}</span>
                  </div>
                  <h3 className="font-semibold text-lg mb-2">{article.title}</h3>
                  <p className="text-gray-600 mb-3">{article.description}</p>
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
                        onSelect={() => handleAddToCollection(article)}
                      >
                        <Plus className="mr-2 h-4 w-4" />
                        Ajouter à une collection
                      </DropdownMenuItem>
                      {article.link && (
                        <DropdownMenuItem
                          onSelect={() => handleOpenInNewTab(article)}
                        >
                          <ExternalLink className="mr-2 h-4 w-4" />
                          Ouvrir dans un nouvel onglet
                        </DropdownMenuItem>
                      )}
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        onSelect={() => handleDeleteFromFeed(article)}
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
          <li>Test "Ouvrir dans un nouvel onglet" - should open the article link</li>
          <li>Test "Supprimer du flux" - should show success message</li>
        </ol>
      </div>
    </div>
  );
}
