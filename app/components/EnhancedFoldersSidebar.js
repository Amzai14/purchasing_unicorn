"use client";
import * as React from "react";
import { useRouter } from 'next/navigation';
import { Plus, Settings, Search } from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInput
} from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { SimpleFileTree } from "@/components/ui/simple-file-tree";

export function EnhancedFoldersSidebar({ 
  selectedFolderId, 
  onFolderSelect, 
  categories = [], 
  collections = [], 
  ...props 
}) {
  const [searchTerm, setSearchTerm] = React.useState("");
  const router = useRouter();

  // Transform data for file tree structure
  const treeElements = React.useMemo(() => {
    const elements = categories.map(category => ({
      id: category._id,
      name: category.name,
      isSelectable: true,
      children: collections
        .filter(collection => collection.category?._id === category._id)
        .map(collection => ({
          id: collection._id,
          name: collection.name,
          isSelectable: true,
          children: []
        }))
    }));

    return elements;
  }, [categories, collections]);

  const handleCategoryClick = (category) => {
    router.push(`/folders?category=${category._id}`);
    onFolderSelect?.(category._id);
  };

  const handleCollectionClick = (collection) => {
    router.push(`/folders/${collection._id}`);
    onFolderSelect?.(collection._id);
  };

  const filteredCategories = categories.filter(category =>
    category.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    collections.filter(c => c.category?._id === category._id).some(collection => 
      collection.name.toLowerCase().includes(searchTerm.toLowerCase())
    )
  );


  return (
    <Sidebar collapsible="none" className="hidden flex-1 md:flex border-l" {...props}>
      <SidebarHeader className="gap-3.5 border-b p-4">
        <div className="flex w-full items-center justify-between">
          <div className="text-foreground text-base font-medium">Dossiers</div>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" className="p-1 h-8 w-8">
              <Plus className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="sm" className="p-1 h-8 w-8">
              <Settings className="h-4 w-4" />
            </Button>
          </div>
        </div>
        <SidebarInput 
          placeholder="Rechercher des dossiers..." 
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </SidebarHeader>
      
      <SidebarContent>
        {/* Recent Folders */}
        <SidebarGroup>
          <SidebarGroupLabel>Structure des dossiers</SidebarGroupLabel>
          <SidebarGroupContent>
            <div className="h-96 overflow-auto">
              <SimpleFileTree
                elements={treeElements}
                onFolderSelect={(folder) => {
                  if (folder.children && folder.children.length > 0) {
                    handleCategoryClick(folder);
                  } else {
                    handleCollectionClick(folder);
                  }
                }}
                selectedFolderId={selectedFolderId}
                className="h-full"
              />
            </div>
          </SidebarGroupContent>
        </SidebarGroup>

        {/* Quick Actions */}
        <SidebarGroup>
          <SidebarGroupLabel>Actions rapides</SidebarGroupLabel>
          <SidebarGroupContent>
            <div className="space-y-2">
              <Button variant="outline" size="sm" className="w-full justify-start">
                <Plus className="h-4 w-4 mr-2" />
                Nouveau dossier
              </Button>
              <Button variant="outline" size="sm" className="w-full justify-start">
                <Plus className="h-4 w-4 mr-2" />
                Nouvelle catégorie
              </Button>
            </div>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  );
}
