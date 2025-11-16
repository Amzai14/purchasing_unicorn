import { Rss, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export default function FeedsPage() {
  return (
    <div className="flex-1 space-y-6 p-6">
      <div className="text-center">
        <div className="mx-auto w-24 h-24 bg-blue-100 rounded-full flex items-center justify-center mb-6">
          <Rss className="h-12 w-12 text-blue-600" />
        </div>
        <h1 className="text-3xl font-semibold mb-4">Market Intelligence</h1>
        <p className="text-muted-foreground text-lg mb-8 max-w-md mx-auto">
          Select a feed from the list to view articles, or add a new feed to get started.
        </p>
        <Button size="lg" className="gap-2">
          <Plus className="h-5 w-5" />
          Add New Feed
        </Button>
      </div>
    </div>
  );
}
