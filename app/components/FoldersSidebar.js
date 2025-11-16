'use client';

import { useState } from 'react';
import { 
  ChevronRight, 
  File, 
  Folder, 
  Plus, 
  Search as SearchIcon,
  Mail
} from 'lucide-react';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from './ui/collapsible';
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarInput
} from './ui/sidebar';
import { Button } from './ui/button';

export function FoldersSidebar({
  folders = [],
  subfolders = [],
  selectedFolder,
  selectedSubfolder,
  onFolderSelect,
  onSubfolderSelect,
  onCreateFolder,
  onOpenMultiFolderEmail,
  getSubfoldersForFolder
}) {
  const [searchTerm, setSearchTerm] = useState('');
  const [expandedFolders, setExpandedFolders] = useState([]);

  const toggleFolder = (folderId) => {
    setExpandedFolders(prev => 
      prev.includes(folderId) 
        ? prev.filter(id => id !== folderId)
        : [...prev, folderId]
    );
  };

  const filteredFolders = folders.filter(folder =>
    folder.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleFolderClick = (folder) => {
    onFolderSelect?.(folder);
    // Auto-expand when selecting
    const folderId = folder._id || folder.id;
    if (!expandedFolders.includes(folderId)) {
      setExpandedFolders(prev => [...prev, folderId]);
    }
  };

  return (
    <Sidebar 
      collapsible="none" 
      className="hidden flex-1 md:flex border-r bg-white" 
      style={{ width: '320px', minWidth: '320px', maxWidth: '320px' }}
    >
      <SidebarHeader className="gap-3.5 border-b p-4 bg-gray-50">
        <div className="flex w-full items-center justify-between">
          <div className="text-foreground text-lg font-semibold">Dossiers</div>
          <Button 
            variant="ghost" 
            size="sm" 
            className="h-8 w-8 p-0 hover:bg-gray-200"
            onClick={() => onCreateFolder?.({ name: '', description: '', color: '#3B82F6', icon: '📁' })}
          >
              <Plus className="h-4 w-4" />
            </Button>
        </div>
        <div className="relative">
          <SearchIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
        <SidebarInput 
            placeholder="Rechercher..." 
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-9"
        />
        </div>
      </SidebarHeader>
      
      <SidebarContent className="px-2 py-4">
        <SidebarGroup>
          <SidebarGroupLabel className="text-xs font-semibold text-gray-500 uppercase tracking-wider px-2 mb-2">
            Mes Dossiers ({filteredFolders.length})
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {filteredFolders.length === 0 ? (
                <div className="px-4 py-8 text-center">
                  <Folder className="h-12 w-12 text-gray-300 mx-auto mb-3" />
                  <p className="text-sm text-gray-500">Aucun dossier</p>
                  <Button 
                    variant="link" 
                    size="sm"
                    className="mt-2"
                    onClick={() => onCreateFolder?.({ name: '', description: '', color: '#3B82F6', icon: '📁' })}
                  >
                    Créer un dossier
                  </Button>
                    </div>
              ) : (
                filteredFolders.map((folder) => {
                  const folderId = folder._id || folder.id;
                  const folderSubfolders = getSubfoldersForFolder?.(folderId) || [];
                  const isExpanded = expandedFolders.includes(folderId);
                  const isSelected = selectedFolder?._id === folderId || selectedFolder?.id === folderId;
                  
                return (
                  <FolderTree
                      key={folderId}
                      folder={folder}
                      subfolders={folderSubfolders}
                      isExpanded={isExpanded}
                      isSelected={isSelected}
                      selectedSubfolderId={selectedSubfolder?._id || selectedSubfolder?.id}
                      onToggle={() => toggleFolder(folderId)}
                      onFolderClick={handleFolderClick}
                      onSubfolderClick={onSubfolderSelect}
                      onOpenMultiFolderEmail={onOpenMultiFolderEmail}
                    />
                  );
                })
              )}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  );
}

function FolderTree({ 
  folder, 
  subfolders = [], 
  isExpanded, 
  isSelected,
  selectedSubfolderId,
  onToggle, 
  onFolderClick, 
  onSubfolderClick,
  onOpenMultiFolderEmail
}) {
  const totalArticles = subfolders.reduce((sum, sf) => 
    sum + (sf.articlesCount || sf.computedArticlesCount || 0), 0
  );
  
  return (
    <SidebarMenuItem>
      <Collapsible
        open={isExpanded}
        onOpenChange={onToggle}
        className="group/collapsible [&[data-state=open]>button>svg:first-child]:rotate-90"
      >
        <div className="group/folder relative">
        <CollapsibleTrigger asChild>
          <SidebarMenuButton 
              className={`flex items-center justify-between w-full cursor-pointer transition-all hover:bg-gray-100 ${
                isSelected ? 'bg-blue-50 hover:bg-blue-100 border-l-4 border-blue-600' : ''
              }`}
              onClick={(e) => {
                e.stopPropagation();
                onFolderClick?.(folder);
              }}
            >
              <div className="flex items-center gap-2 flex-1 min-w-0">
                <ChevronRight className="h-4 w-4 transition-transform flex-shrink-0" />
                <div 
                  className="w-6 h-6 rounded-md flex items-center justify-center text-sm flex-shrink-0 shadow-sm"
                  style={{ backgroundColor: folder.color || '#3B82F6' }}
                >
                  {folder.icon || '📁'}
                </div>
                <span className="font-medium text-sm truncate">{folder.name}</span>
            </div>
              <span className="text-xs text-gray-500 flex-shrink-0 ml-2">
              {totalArticles}
            </span>
          </SidebarMenuButton>
        </CollapsibleTrigger>
          
          {/* Email icon - appears on hover */}
          <Button
            variant="ghost"
            size="sm"
            className="absolute right-8 top-1/2 -translate-y-1/2 h-7 w-7 p-0 opacity-0 group-hover/folder:opacity-100 transition-opacity hover:bg-blue-100 hover:text-blue-600"
            onClick={(e) => {
              e.stopPropagation();
              onOpenMultiFolderEmail?.(folder);
            }}
            title="Envoyer le dossier par email"
          >
            <Mail className="h-3.5 w-3.5" />
          </Button>
        </div>
        
        <CollapsibleContent>
          <SidebarMenuSub>
            {subfolders.length === 0 ? (
              <div className="ml-8 py-2 px-3 text-xs text-gray-500 italic">
                Aucun sous-dossier
              </div>
            ) : (
              subfolders.map((subfolder) => {
                const subfolderId = subfolder._id || subfolder.id;
                const isSubfolderSelected = selectedSubfolderId === subfolderId;
                const articleCount = subfolder.articlesCount || subfolder.computedArticlesCount || 0;
                
                return (
                  <SidebarMenuItem key={subfolderId}>
                <SidebarMenuButton
                      onClick={() => onSubfolderClick?.(subfolder)}
                      isActive={isSubfolderSelected}
                      className={`flex items-center justify-between w-full cursor-pointer transition-all hover:bg-gray-100 ${
                        isSubfolderSelected ? 'bg-blue-50 hover:bg-blue-100 border-l-4 border-blue-600' : ''
                      }`}
                    >
                      <div className="flex items-center gap-2 flex-1 min-w-0">
                        <div 
                          className="w-5 h-5 rounded flex items-center justify-center text-xs flex-shrink-0"
                          style={{ backgroundColor: subfolder.color || '#3B82F6' }}
                        >
                          {subfolder.icon || '📄'}
                        </div>
                        <span className="text-sm truncate">{subfolder.name}</span>
                  </div>
                      <span className="text-xs text-gray-500 flex-shrink-0 ml-2">
                        {articleCount}
                      </span>
                </SidebarMenuButton>
              </SidebarMenuItem>
                );
              })
            )}
          </SidebarMenuSub>
        </CollapsibleContent>
      </Collapsible>
    </SidebarMenuItem>
  );
}
