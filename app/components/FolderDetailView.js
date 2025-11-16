"use client";

import { useState, useEffect } from "react";
import { 
  Folder, 
  FolderOpen, 
  FileText, 
  Mail, 
  Send, 
  Download, 
  Share2, 
  MoreVertical,
  ChevronDown,
  ChevronRight,
  Users,
  Calendar,
  Tag,
  Eye,
  EyeOff,
  Plus,
  Edit,
  Trash2,
  Archive
} from "lucide-react";
import { Button } from "./ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Badge } from "./ui/badge";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Textarea } from "./ui/textarea";
import { Checkbox } from "./ui/checkbox";
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuTrigger,
  DropdownMenuSeparator 
} from "./ui/dropdown-menu";
import { 
  Collapsible, 
  CollapsibleContent, 
  CollapsibleTrigger 
} from "./ui/collapsible";
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogTrigger 
} from "./ui/dialog";
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from "./ui/select";
import { Separator } from "./ui/separator";
import { Progress } from "./ui/progress";
import { Avatar, AvatarFallback, AvatarImage } from "./ui/avatar";
import { ScrollArea } from "./ui/scroll-area";

export default function FolderDetailView({ 
  folder, 
  subfolders = [], 
  articles = [], 
  onSendEmail,
  onAddSubfolder,
  onEditFolder,
  onDeleteFolder 
}) {
  const [expandedSubfolders, setExpandedSubfolders] = useState(new Set());
  const [selectedArticles, setSelectedArticles] = useState([]);
  const [showEmailDialog, setShowEmailDialog] = useState(false);
  const [emailRecipients, setEmailRecipients] = useState("");
  const [emailSubject, setEmailSubject] = useState("");
  const [emailMessage, setEmailMessage] = useState("");
  const [emailType, setEmailType] = useState("multi-folder"); // "multi-folder" or "single-folder"
  const [searchQuery, setSearchQuery] = useState("");
  const [filterBy, setFilterBy] = useState("all"); // "all", "assigned", "unassigned"
  const [sortBy, setSortBy] = useState("date"); // "date", "title", "author"

  // Toggle subfolder expansion
  const toggleSubfolder = (subfolderId) => {
    const newExpanded = new Set(expandedSubfolders);
    if (newExpanded.has(subfolderId)) {
      newExpanded.delete(subfolderId);
    } else {
      newExpanded.add(subfolderId);
    }
    setExpandedSubfolders(newExpanded);
  };

  // Handle article selection
  const toggleArticleSelection = (articleId) => {
    setSelectedArticles(prev => {
      if (prev.includes(articleId)) {
        return prev.filter(id => id !== articleId);
      } else {
        return [...prev, articleId];
      }
    });
  };

  const selectAllArticles = () => {
    setSelectedArticles(filteredArticles.map(article => article._id));
  };

  const clearSelection = () => {
    setSelectedArticles([]);
  };

  // Filter and sort articles
  const filteredArticles = articles.filter(article => {
    const matchesSearch = article.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         article.description?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         article.author?.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesFilter = filterBy === 'all' || 
                         (filterBy === 'assigned' && article.collection) ||
                         (filterBy === 'unassigned' && !article.collection);
    
    return matchesSearch && matchesFilter;
  }).sort((a, b) => {
    switch (sortBy) {
      case 'title':
        return a.title?.localeCompare(b.title || '');
      case 'author':
        return a.author?.localeCompare(b.author || '');
      case 'date':
      default:
        return new Date(b.publishedAt || b.createdAt || 0) - new Date(a.publishedAt || a.createdAt || 0);
    }
  });

  // Handle email sending
  const handleSendEmail = async () => {
    if (!emailRecipients.trim() || !emailSubject.trim()) return;

    const emailData = {
      type: emailType,
      recipients: emailRecipients.split(',').map(email => email.trim()),
      subject: emailSubject,
      message: emailMessage,
      folderId: folder._id,
      subfolderIds: emailType === 'multi-folder' ? subfolders.map(sf => sf._id) : [],
      articleIds: selectedArticles.length > 0 ? selectedArticles : filteredArticles.map(a => a._id)
    };

    try {
      await onSendEmail(emailData);
      setShowEmailDialog(false);
      setEmailRecipients("");
      setEmailSubject("");
      setEmailMessage("");
      setSelectedArticles([]);
    } catch (error) {
      console.error('Error sending email:', error);
    }
  };

  // Get articles for a specific subfolder
  const getArticlesForSubfolder = (subfolderId) => {
    return articles.filter(article => article.collection === subfolderId);
  };

  // Calculate folder statistics
  const totalArticles = articles.length;
  const assignedArticles = articles.filter(a => a.collection).length;
  const unassignedArticles = totalArticles - assignedArticles;

  return (
    <div className="space-y-6">
      {/* Folder Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <div
            className="w-12 h-12 rounded-lg flex items-center justify-center text-white text-xl"
            style={{ backgroundColor: folder.color || '#3b82f6' }}
          >
            {folder.icon || '📁'}
          </div>
          <div>
            <h1 className="text-3xl font-bold text-gray-900">{folder.name}</h1>
            <p className="text-gray-600">{folder.description || 'No description'}</p>
            <div className="flex items-center space-x-4 mt-2 text-sm text-gray-500">
              <span className="flex items-center">
                <FileText className="w-4 h-4 mr-1" />
                {totalArticles} articles
              </span>
              <span className="flex items-center">
                <Folder className="w-4 h-4 mr-1" />
                {subfolders.length} subfolders
              </span>
              <span className="flex items-center">
                <Users className="w-4 h-4 mr-1" />
                {folder.owner?.name || 'Unknown'}
              </span>
            </div>
          </div>
        </div>
        
        <div className="flex items-center space-x-2">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm">
                <MoreVertical className="w-4 h-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuItem onClick={() => onEditFolder?.(folder)}>
                <Edit className="w-4 h-4 mr-2" />
                Edit Folder
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => onAddSubfolder?.(folder)}>
                <Plus className="w-4 h-4 mr-2" />
                Add Subfolder
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem className="text-red-600">
                <Trash2 className="w-4 h-4 mr-2" />
                Delete Folder
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Articles</CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalArticles}</div>
            <p className="text-xs text-muted-foreground">
              All articles in folder
            </p>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Assigned</CardTitle>
            <Checkbox className="h-4 w-4" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{assignedArticles}</div>
            <p className="text-xs text-muted-foreground">
              In subfolders
            </p>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Unassigned</CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{unassignedArticles}</div>
            <p className="text-xs text-muted-foreground">
              Not in subfolders
            </p>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Organization</CardTitle>
            <Progress value={(assignedArticles / totalArticles) * 100} className="h-2" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {totalArticles > 0 ? Math.round((assignedArticles / totalArticles) * 100) : 0}%
            </div>
            <p className="text-xs text-muted-foreground">
              Articles organized
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Action Buttons */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <Dialog open={showEmailDialog} onOpenChange={setShowEmailDialog}>
            <DialogTrigger asChild>
              <Button className="bg-blue-600 hover:bg-blue-700">
                <Mail className="w-4 h-4 mr-2" />
                Send Multi-Folder Email
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>Send Email</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="emailType">Email Type</Label>
                  <Select value={emailType} onValueChange={setEmailType}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="multi-folder">Multi-Folder Email (All Subfolders)</SelectItem>
                      <SelectItem value="single-folder">Single Folder Email</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                <div>
                  <Label htmlFor="recipients">Recipients (comma-separated)</Label>
                  <Input
                    id="recipients"
                    value={emailRecipients}
                    onChange={(e) => setEmailRecipients(e.target.value)}
                    placeholder="email1@example.com, email2@example.com"
                  />
                </div>
                
                <div>
                  <Label htmlFor="subject">Subject</Label>
                  <Input
                    id="subject"
                    value={emailSubject}
                    onChange={(e) => setEmailSubject(e.target.value)}
                    placeholder="Email subject"
                  />
                </div>
                
                <div>
                  <Label htmlFor="message">Message</Label>
                  <Textarea
                    id="message"
                    value={emailMessage}
                    onChange={(e) => setEmailMessage(e.target.value)}
                    placeholder="Email message"
                    rows={4}
                  />
                </div>
                
                <div className="flex justify-end space-x-2">
                  <Button variant="outline" onClick={() => setShowEmailDialog(false)}>
                    Cancel
                  </Button>
                  <Button onClick={handleSendEmail} disabled={!emailRecipients.trim() || !emailSubject.trim()}>
                    <Send className="w-4 h-4 mr-2" />
                    Send Email
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
          
          <Button variant="outline">
            <Download className="w-4 h-4 mr-2" />
            Export
          </Button>
          
          <Button variant="outline">
            <Share2 className="w-4 h-4 mr-2" />
            Share
          </Button>
        </div>
        
        <div className="flex items-center space-x-2">
          {selectedArticles.length > 0 && (
            <Badge variant="secondary">
              {selectedArticles.length} selected
            </Badge>
          )}
          <Button variant="outline" size="sm" onClick={selectAllArticles}>
            Select All
          </Button>
          <Button variant="outline" size="sm" onClick={clearSelection}>
            Clear
          </Button>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="flex items-center space-x-4">
        <div className="flex-1">
          <Input
            placeholder="Search articles..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
        <Select value={filterBy} onValueChange={setFilterBy}>
          <SelectTrigger className="w-48">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Articles</SelectItem>
            <SelectItem value="assigned">Assigned</SelectItem>
            <SelectItem value="unassigned">Unassigned</SelectItem>
          </SelectContent>
        </Select>
        <Select value={sortBy} onValueChange={setSortBy}>
          <SelectTrigger className="w-48">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="date">Sort by Date</SelectItem>
            <SelectItem value="title">Sort by Title</SelectItem>
            <SelectItem value="author">Sort by Author</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Subfolders Section */}
      {subfolders.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <FolderOpen className="w-5 h-5 mr-2" />
              Subfolders ({subfolders.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {subfolders.map((subfolder) => {
                const subfolderArticles = getArticlesForSubfolder(subfolder._id);
                const isExpanded = expandedSubfolders.has(subfolder._id);
                
                return (
                  <Collapsible key={subfolder._id} open={isExpanded} onOpenChange={() => toggleSubfolder(subfolder._id)}>
                    <div className="flex items-center justify-between p-3 border rounded-lg hover:bg-gray-50">
                      <div className="flex items-center space-x-3">
                        <CollapsibleTrigger asChild>
                          <Button variant="ghost" size="sm">
                            {isExpanded ? (
                              <ChevronDown className="w-4 h-4" />
                            ) : (
                              <ChevronRight className="w-4 h-4" />
                            )}
                          </Button>
                        </CollapsibleTrigger>
                        
                        <div
                          className="w-8 h-8 rounded flex items-center justify-center text-white text-sm"
                          style={{ backgroundColor: subfolder.color || '#6b7280' }}
                        >
                          {subfolder.icon || '📄'}
                        </div>
                        
                        <div>
                          <h3 className="font-medium">{subfolder.name}</h3>
                          <p className="text-sm text-gray-500">{subfolder.description || 'No description'}</p>
                        </div>
                      </div>
                      
                      <div className="flex items-center space-x-2">
                        <Badge variant="outline">
                          {subfolderArticles.length} articles
                        </Badge>
                        <Button
                          size="sm"
                          onClick={() => {
                            setEmailType('single-folder');
                            setEmailSubject(`Articles from ${subfolder.name}`);
                            setShowEmailDialog(true);
                          }}
                        >
                          <Mail className="w-4 h-4 mr-1" />
                          Send Email
                        </Button>
                      </div>
                    </div>
                    
                    <CollapsibleContent>
                      <div className="ml-12 mt-2 space-y-2">
                        {subfolderArticles.map((article) => (
                          <div
                            key={article._id}
                            className="flex items-center space-x-3 p-2 border rounded hover:bg-gray-50"
                          >
                            <Checkbox
                              checked={selectedArticles.includes(article._id)}
                              onCheckedChange={() => toggleArticleSelection(article._id)}
                            />
                            <div className="flex-1 min-w-0">
                              <h4 className="font-medium text-sm truncate">{article.title}</h4>
                              <p className="text-xs text-gray-500">
                                {article.author} • {new Date(article.publishedAt || article.createdAt).toLocaleDateString()}
                              </p>
                            </div>
                            <Badge variant="secondary" className="text-xs">
                              Assigned
                            </Badge>
                          </div>
                        ))}
                      </div>
                    </CollapsibleContent>
                  </Collapsible>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Articles Section */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <FileText className="w-5 h-5 mr-2" />
            Articles ({filteredArticles.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ScrollArea className="h-96">
            <div className="space-y-2">
              {filteredArticles.map((article) => (
                <div
                  key={article._id}
                  className="flex items-center space-x-3 p-3 border rounded-lg hover:bg-gray-50"
                >
                  <Checkbox
                    checked={selectedArticles.includes(article._id)}
                    onCheckedChange={() => toggleArticleSelection(article._id)}
                  />
                  <div className="flex-1 min-w-0">
                    <h4 className="font-medium text-sm">{article.title}</h4>
                    <p className="text-xs text-gray-500">
                      {article.author} • {new Date(article.publishedAt || article.createdAt).toLocaleDateString()}
                    </p>
                    {article.description && (
                      <p className="text-xs text-gray-600 mt-1 line-clamp-2">
                        {article.description}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center space-x-2">
                    {article.collection ? (
                      <Badge variant="secondary" className="text-xs">
                        Assigned
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="text-xs">
                        Unassigned
                      </Badge>
                    )}
                    <Button variant="ghost" size="sm">
                      <Eye className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </ScrollArea>
        </CardContent>
      </Card>
    </div>
  );
}
