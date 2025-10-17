import * as React from "react";
import { cva } from "class-variance-authority";

import { cn } from "../../lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-full border border-transparent px-3 py-1 text-xs font-medium uppercase tracking-wide transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-brand-primary focus-visible:ring-offset-2",
  {
    variants: {
      variant: {
        default: "bg-brand-primary/15 text-brand-primary",
        primary: "bg-brand-primary text-brand-primary-foreground shadow-xs",
        accent: "bg-brand-accent text-brand-accent-foreground",
        neutral: "bg-secondary text-secondary-foreground border-secondary/60",
        outline: "border-border bg-background text-foreground",
        success: "border-success/30 bg-success/15 text-success",
        warning: "border-warning/30 bg-warning/15 text-warning",
        destructive: "border-destructive/30 bg-destructive/10 text-destructive",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

function Badge({ className, variant, ...props }) {
  return (
    <span className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}

export { Badge, badgeVariants };
