"use client";

import { Loader2, AlertCircle, FileX, RefreshCw } from "lucide-react";
import { Button } from "./button";
import { Card, CardContent } from "./card";
import { Alert, AlertDescription } from "./alert";

// Standardized Loading State Component
export function LoadingState({ 
  message = "Chargement...", 
  size = "default",
  className = "" 
}) {
  const sizeClasses = {
    sm: "h-4 w-4",
    default: "h-6 w-6", 
    lg: "h-8 w-8"
  };

  return (
    <div className={`flex items-center justify-center h-32 ${className}`}>
      <div className="text-center">
        <Loader2 className={`${sizeClasses[size]} animate-spin mx-auto mb-2 text-muted-foreground`} />
        <p className="text-sm text-muted-foreground">{message}</p>
      </div>
    </div>
  );
}

// Standardized Error State Component
export function ErrorState({ 
  title = "Une erreur s'est produite",
  message, 
  onRetry,
  className = ""
}) {
  return (
    <div className={`flex items-center justify-center h-32 ${className}`}>
      <Card className="w-full max-w-md">
        <CardContent className="p-6">
          <div className="text-center">
            <AlertCircle className="h-8 w-8 text-destructive mx-auto mb-3" />
            <h3 className="text-lg font-semibold text-foreground mb-2">{title}</h3>
            {message && (
              <p className="text-sm text-muted-foreground mb-4">{message}</p>
            )}
            {onRetry && (
              <Button onClick={onRetry} variant="outline" size="sm">
                <RefreshCw className="h-4 w-4 mr-2" />
                Réessayer
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// Standardized Empty State Component
export function EmptyState({ 
  title = "Aucun élément trouvé",
  description,
  action,
  icon: Icon = FileX,
  className = ""
}) {
  return (
    <div className={`flex items-center justify-center h-32 ${className}`}>
      <Card className="w-full max-w-md">
        <CardContent className="p-6">
          <div className="text-center">
            <Icon className="h-8 w-8 text-muted-foreground mx-auto mb-3" />
            <h3 className="text-lg font-semibold text-foreground mb-2">{title}</h3>
            {description && (
              <p className="text-sm text-muted-foreground mb-4">{description}</p>
            )}
            {action && action}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// Skeleton Loading Component for Lists
export function SkeletonList({ count = 3, className = "" }) {
  return (
    <div className={`space-y-4 ${className}`}>
      {Array.from({ length: count }).map((_, index) => (
        <Card key={index}>
          <CardContent className="p-4">
            <div className="space-y-3">
              <div className="h-4 bg-muted rounded animate-pulse" />
              <div className="h-3 bg-muted rounded animate-pulse w-3/4" />
              <div className="h-3 bg-muted rounded animate-pulse w-1/2" />
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

// Skeleton Loading Component for Cards Grid
export function SkeletonGrid({ count = 6, className = "" }) {
  return (
    <div className={`grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 ${className}`}>
      {Array.from({ length: count }).map((_, index) => (
        <Card key={index}>
          <CardContent className="p-4">
            <div className="space-y-3">
              <div className="h-6 bg-muted rounded animate-pulse" />
              <div className="h-4 bg-muted rounded animate-pulse w-3/4" />
              <div className="h-3 bg-muted rounded animate-pulse w-1/2" />
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

// Alert Component for Inline Errors
export function ErrorAlert({ 
  title = "Erreur",
  message,
  className = ""
}) {
  return (
    <Alert variant="destructive" className={className}>
      <AlertCircle className="h-4 w-4" />
      <AlertDescription>
        <strong>{title}</strong>
        {message && <span className="block mt-1">{message}</span>}
      </AlertDescription>
    </Alert>
  );
}

// Success Alert Component
export function SuccessAlert({ 
  title = "Succès",
  message,
  className = ""
}) {
  return (
    <Alert className={className}>
      <AlertCircle className="h-4 w-4" />
      <AlertDescription>
        <strong>{title}</strong>
        {message && <span className="block mt-1">{message}</span>}
      </AlertDescription>
    </Alert>
  );
}
