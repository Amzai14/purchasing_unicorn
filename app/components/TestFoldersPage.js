"use client";

import { useState } from "react";
import { 
  ChevronRight, 
  Folder, 
  FolderOpen, 
  FileText, 
  Plus, 
  Search, 
  Settings, 
  MoreVertical,
  Share,
  Download,
  Upload,
  Eye,
  EyeOff,
  Archive,
  Star,
  Tag,
  Users,
  Mail,
  Calendar,
  Clock,
  Hash,
  Info,
  AlertCircle,
  CheckCircle,
  XCircle,
  Play,
  Pause,
  RotateCcw,
  RefreshCw,
  Filter,
  SortAsc,
  SortDesc,
  Grid,
  List,
  Layout,
  PanelLeft,
  PanelRight,
  PanelTop,
  PanelBottom,
  Sidebar,
  SidebarClose,
  SidebarOpen,
  Menu,
  X,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ArrowDown,
  Move,
  Copy,
  Link,
  ExternalLink,
  Bookmark,
  BookmarkCheck,
  Heart,
  MessageSquare,
  Send,
  Bell,
  BellOff,
  Lock,
  Unlock,
  Shield,
  ShieldCheck,
  ShieldAlert,
  User,
  UserPlus,
  UserX,
  UserCheck,
  UserCog,
  UserEdit,
  UserMinus,
  UserSearch,
  UserX2,
  Users2,
  UserCircle,
  UserCircle2,
  UserCircleCheck,
  UserCircleX,
  UserCircleMinus,
  UserCirclePlus,
  UserCircleCog,
  UserCircleEdit,
  UserCircleSearch,
  UserCircleX2,
  UserCircle2Check,
  UserCircle2X,
  UserCircle2Minus,
  UserCircle2Plus,
  UserCircle2Cog,
  UserCircle2Edit,
  UserCircle2Search,
  UserCircle2X2,
  UserCircle3,
  UserCircle3Check,
  UserCircle3X,
  UserCircle3Minus,
  UserCircle3Plus,
  UserCircle3Cog,
  UserCircle3Edit,
  UserCircle3Search,
  UserCircle3X2,
  UserCircle4,
  UserCircle4Check,
  UserCircle4X,
  UserCircle4Minus,
  UserCircle4Plus,
  UserCircle4Cog,
  UserCircle4Edit,
  UserCircle4Search,
  UserCircle4X2,
  UserCircle5,
  UserCircle5Check,
  UserCircle5X,
  UserCircle5Minus,
  UserCircle5Plus,
  UserCircle5Cog,
  UserCircle5Edit,
  UserCircle5Search,
  UserCircle5X2,
  UserCircle6,
  UserCircle6Check,
  UserCircle6X,
  UserCircle6Minus,
  UserCircle6Plus,
  UserCircle6Cog,
  UserCircle6Edit,
  UserCircle6Search,
  UserCircle6X2,
  UserCircle7,
  UserCircle7Check,
  UserCircle7X,
  UserCircle7Minus,
  UserCircle7Plus,
  UserCircle7Cog,
  UserCircle7Edit,
  UserCircle7Search,
  UserCircle7X2,
  UserCircle8,
  UserCircle8Check,
  UserCircle8X,
  UserCircle8Minus,
  UserCircle8Plus,
  UserCircle8Cog,
  UserCircle8Edit,
  UserCircle8Search,
  UserCircle8X2,
  UserCircle9,
  UserCircle9Check,
  UserCircle9X,
  UserCircle9Minus,
  UserCircle9Plus,
  UserCircle9Cog,
  UserCircle9Edit,
  UserCircle9Search,
  UserCircle9X2,
  UserCircle10,
  UserCircle10Check,
  UserCircle10X,
  UserCircle10Minus,
  UserCircle10Plus,
  UserCircle10Cog,
  UserCircle10Edit,
  UserCircle10Search,
  UserCircle10X2
} from "lucide-react";

import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  Sidebar as SidebarComponent,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarRail,
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Checkbox } from "@/components/ui/checkbox";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";

export default function TestFoldersPage() {
  // Mock data for testing
  const mockCategories = [
    {
      _id: "1",
      name: "Achats IT",
      description: "Dossier pour les achats informatiques",
      color: "#3b82f6",
      icon: "folder",
      collections: []
    },
    {
      _id: "2", 
      name: "Achats Marketing",
      description: "Dossier pour les achats marketing",
      color: "#ef4444",
      icon: "folder",
      collections: []
    },
    {
      _id: "3",
      name: "Achats RH",
      description: "Dossier pour les achats ressources humaines", 
      color: "#10b981",
      icon: "folder",
      collections: []
    }
  ];

  const mockCollections = [
    {
      _id: "c1",
      name: "Ordinateurs portables",
      description: "Collection d'articles sur les ordinateurs portables",
      category: { _id: "1", name: "Achats IT", color: "#3b82f6" },
      articles: [
        { _id: "a1", title: "Guide d'achat ordinateurs portables 2024", description: "Comparatif des meilleurs ordinateurs portables", publishedAt: new Date(), source: "TechCrunch" },
        { _id: "a2", title: "Tendances prix ordinateurs portables", description: "Évolution des prix sur le marché", publishedAt: new Date(), source: "ZDNet" }
      ]
    },
    {
      _id: "c2",
      name: "Logiciels SaaS",
      description: "Collection d'articles sur les logiciels SaaS",
      category: { _id: "1", name: "Achats IT", color: "#3b82f6" },
      articles: [
        { _id: "a3", title: "Comparatif solutions CRM", description: "Guide des meilleures solutions CRM", publishedAt: new Date(), source: "G2" }
      ]
    },
    {
      _id: "c3",
      name: "Outils marketing",
      description: "Collection d'articles sur les outils marketing",
      category: { _id: "2", name: "Achats Marketing", color: "#ef4444" },
      articles: [
        { _id: "a4", title: "Plateformes email marketing", description: "Comparatif des solutions email marketing", publishedAt: new Date(), source: "Marketing Land" }
      ]
    }
  ];

  const [categories] = useState(mockCategories);
  const [collections] = useState(mockCollections);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedItems, setSelectedItems] = useState([]);
  const [expandedFolders, setExpandedFolders] = useState(new Set(["1"])); // Expand first folder by default
  const [showCreateFolder, setShowCreateFolder] = useState(false);
  const [newFolderName, setNewFolderName] = useState("");

  // Handle folder toggle
  const toggleFolder = (folderId) => {
    setExpandedFolders(prev => {
      const newSet = new Set(prev);
      if (newSet.has(folderId)) {
        newSet.delete(folderId);
      } else {
        newSet.add(folderId);
      }
      return newSet;
    });
  };

  // Handle item selection
  const toggleItemSelection = (itemId, itemType) => {
    setSelectedItems(prev => {
      const itemKey = `${itemType}-${itemId}`;
      if (prev.includes(itemKey)) {
        return prev.filter(id => id !== itemKey);
      } else {
        return [...prev, itemKey];
      }
    });
  };

  // Get collections for a category
  const getCollectionsForCategory = (categoryId) => {
    return collections.filter(collection => collection.category?._id === categoryId);
  };

  // Get articles for a collection
  const getArticlesForCollection = (collectionId) => {
    const collection = collections.find(c => c._id === collectionId);
    return collection?.articles || [];
  };

  // Tree component for folders
  const FolderTree = ({ category }) => {
    const categoryCollections = getCollectionsForCategory(category._id);
    const isExpanded = expandedFolders.has(category._id);
    const isSelected = selectedItems.includes(`category-${category._id}`);

    return (
      <SidebarMenuItem>
        <Collapsible
          className="group/collapsible [&[data-state=open]>button>svg:first-child]:rotate-90"
          open={isExpanded}
          onOpenChange={() => toggleFolder(category._id)}
        >
          <CollapsibleTrigger asChild>
            <SidebarMenuButton
              onClick={() => toggleItemSelection(category._id, 'category')}
              className={isSelected ? 'bg-accent' : ''}
            >
              <ChevronRight className="transition-transform" />
              <Folder className="h-4 w-4" style={{ color: category.color }} />
              {category.name}
              <Badge variant="secondary" className="ml-auto">
                {categoryCollections.length}
              </Badge>
            </SidebarMenuButton>
          </CollapsibleTrigger>
          <CollapsibleContent>
            <SidebarMenuSub>
              {categoryCollections.map((collection) => (
                <SubfolderTree key={collection._id} collection={collection} />
              ))}
            </SidebarMenuSub>
          </CollapsibleContent>
        </Collapsible>
      </SidebarMenuItem>
    );
  };

  // Tree component for subfolders (collections)
  const SubfolderTree = ({ collection }) => {
    const articles = getArticlesForCollection(collection._id);
    const isSelected = selectedItems.includes(`collection-${collection._id}`);

    return (
      <SidebarMenuItem>
        <SidebarMenuButton
          onClick={() => toggleItemSelection(collection._id, 'collection')}
          className={isSelected ? 'bg-accent' : ''}
        >
          <FileText className="h-4 w-4" />
          {collection.name}
          <Badge variant="outline" className="ml-auto">
            {articles.length}
          </Badge>
        </SidebarMenuButton>
      </SidebarMenuItem>
    );
  };

  // Main content area
  const MainContent = () => {
    const selectedCategory = selectedItems.find(item => item.startsWith('category-'));
    const selectedCollection = selectedItems.find(item => item.startsWith('collection-'));

    if (selectedCategory) {
      const categoryId = selectedCategory.replace('category-', '');
      const category = categories.find(c => c._id === categoryId);
      const categoryCollections = getCollectionsForCategory(categoryId);

      return (
        <div className="flex flex-1 flex-col gap-4 p-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold">{category?.name}</h1>
              <p className="text-muted-foreground">{category?.description}</p>
            </div>
            <div className="flex items-center gap-2">
              <Button onClick={() => setShowCreateFolder(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Nouveau sous-dossier
              </Button>
              <Button variant="outline">
                <Settings className="h-4 w-4 mr-2" />
                Paramètres
              </Button>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {categoryCollections.map((collection) => (
              <Card key={collection._id} className="hover:shadow-md transition-shadow">
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-lg">{collection.name}</CardTitle>
                    <Button variant="ghost" size="sm">
                      <MoreVertical className="h-4 w-4" />
                    </Button>
                  </div>
                  <CardDescription>{collection.description}</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center justify-between text-sm text-muted-foreground">
                    <span>{collection.articles?.length || 0} articles</span>
                    <Badge variant="secondary">
                      {new Date(collection.updatedAt || Date.now()).toLocaleDateString()}
                    </Badge>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      );
    }

    if (selectedCollection) {
      const collectionId = selectedCollection.replace('collection-', '');
      const collection = collections.find(c => c._id === collectionId);
      const articles = getArticlesForCollection(collectionId);

      return (
        <div className="flex flex-1 flex-col gap-4 p-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold">{collection?.name}</h1>
              <p className="text-muted-foreground">{collection?.description}</p>
            </div>
            <div className="flex items-center gap-2">
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                Ajouter des articles
              </Button>
              <Button variant="outline">
                <Share className="h-4 w-4 mr-2" />
                Partager
              </Button>
            </div>
          </div>

          <div className="grid gap-4">
            {articles.map((article) => (
              <Card key={article._id} className="hover:shadow-md transition-shadow">
                <CardContent className="p-4">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <h3 className="font-semibold mb-2">{article.title}</h3>
                      <p className="text-sm text-muted-foreground mb-3">{article.description}</p>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <span>{new Date(article.publishedAt).toLocaleDateString()}</span>
                        <span>•</span>
                        <span>{article.source}</span>
                      </div>
                    </div>
                    <Button variant="ghost" size="sm">
                      <MoreVertical className="h-4 w-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      );
    }

    return (
      <div className="flex flex-1 flex-col gap-4 p-4">
        <div className="text-center py-12">
          <Folder className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
          <h2 className="text-xl font-semibold mb-2">Sélectionnez un dossier</h2>
          <p className="text-muted-foreground">
            Choisissez un dossier ou un sous-dossier dans la barre latérale pour commencer.
          </p>
        </div>
      </div>
    );
  };

  return (
    <SidebarProvider>
      <div className="flex h-screen">
        {/* Secondary Sidebar */}
        <SidebarComponent className="w-64">
          <SidebarContent>
            <SidebarGroup>
              <SidebarGroupLabel>Dossiers</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {categories.map((category) => (
                    <FolderTree key={category._id} category={category} />
                  ))}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          </SidebarContent>
          <SidebarRail />
        </SidebarComponent>

        {/* Main Content */}
        <SidebarInset className="flex-1">
          <header className="flex h-16 shrink-0 items-center gap-2 border-b px-4">
            <SidebarTrigger className="-ml-1" />
            <Separator orientation="vertical" className="mr-2 data-[orientation=vertical]:h-4" />
            <Breadcrumb>
              <BreadcrumbList>
                <BreadcrumbItem>
                  <BreadcrumbLink href="/dashboard">Dashboard</BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator />
                <BreadcrumbItem>
                  <BreadcrumbPage>Dossiers</BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
            
            <div className="flex-1 flex items-center justify-end gap-2">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Rechercher..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10 w-64"
                />
              </div>
              <Button onClick={() => setShowCreateFolder(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Nouveau dossier
              </Button>
            </div>
          </header>

          <MainContent />
        </SidebarInset>
      </div>

      {/* Create Folder Dialog */}
      <Dialog open={showCreateFolder} onOpenChange={setShowCreateFolder}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Créer un nouveau dossier</DialogTitle>
            <DialogDescription>
              Créez un nouveau dossier pour organiser vos collections.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium">Nom du dossier</label>
              <Input
                value={newFolderName}
                onChange={(e) => setNewFolderName(e.target.value)}
                placeholder="Nom du dossier"
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setShowCreateFolder(false)}>
                Annuler
              </Button>
              <Button onClick={() => {
                console.log('Creating folder:', newFolderName);
                setShowCreateFolder(false);
                setNewFolderName("");
              }}>
                Créer le dossier
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </SidebarProvider>
  );
}

