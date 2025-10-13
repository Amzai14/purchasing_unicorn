import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva } from "class-variance-authority";

import { cn } from "../../lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-medium tracking-tight transition-transform duration-200 ease-in-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-60 [&_svg]:pointer-events-none [&_svg]:h-4 [&_svg]:w-4",
  {
    variants: {
      variant: {
        default:
          "bg-brand-primary text-brand-primary-foreground shadow-premium hover:bg-brand-primary/90 hover:shadow-premium-lg",
        primary:
          "bg-gradient-to-r from-brand-primary to-brand-blue text-white shadow-premium hover:shadow-premium-lg",
        accent:
          "bg-brand-accent text-brand-accent-foreground shadow-sm hover:bg-brand-accent/90",
        outline:
          "border border-border bg-background text-foreground hover:bg-brand-surface/80",
        secondary:
          "bg-secondary text-secondary-foreground hover:bg-secondary/80",
        subtle:
          "bg-brand-surface text-brand-primary hover:bg-brand-surface/80",
        ghost: "text-foreground hover:bg-brand-surface/60",
        link: "text-brand-primary underline-offset-4 hover:underline",
        destructive: "bg-destructive text-destructive-foreground hover:bg-destructive/90",
      },
      size: {
        xs: "h-8 px-3 text-xs",
        sm: "h-9 px-3",
        default: "h-10 px-4",
        lg: "h-11 px-5 text-base",
        xl: "h-12 px-6 text-base",
        icon: "h-10 w-10",
      },
      weight: {
        regular: "font-medium",
        bold: "font-semibold",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
      weight: "regular",
    },
  }
);

const Button = React.forwardRef(({ className, variant, size, weight, asChild = false, ...props }, ref) => {
  const Comp = asChild ? Slot : "button";

  return (
    <Comp
      className={cn(buttonVariants({ variant, size, weight }), className)}
      ref={ref}
      {...props}
    />
  );
});

Button.displayName = "Button";

export { Button, buttonVariants };
