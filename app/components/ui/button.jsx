"use client";
import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cn } from "../../lib/utils";

export const buttonVariants = {
  primary:
    "bg-[--color-brand-600] text-white hover:bg-[--color-brand-700] focus:outline-none focus:ring-2 focus:ring-[--ring] focus:ring-offset-2 focus:ring-offset-[--ring-offset]",
  secondary:
    "bg-[--color-subtle] text-[--color-ink] border border-[--color-border] hover:bg-white focus:outline-none focus:ring-2 focus:ring-[--ring] focus:ring-offset-2 focus:ring-offset-[--ring-offset]",
  outline:
    "border border-[--color-border] text-[--color-ink] hover:border-[--color-ink] focus:outline-none focus:ring-2 focus:ring-[--ring] focus:ring-offset-2 focus:ring-offset-[--ring-offset]",
  ghost:
    "text-[--color-ink] hover:bg-[--color-subtle] focus:outline-none focus:ring-2 focus:ring-[--ring] focus:ring-offset-2 focus:ring-offset-[--ring-offset]",
};

export function Button({ 
  variant = "primary", 
  asChild = false, 
  className = "", 
  ...props 
}) {
  const Comp = asChild ? Slot : "button";
  const base =
    "inline-flex items-center justify-center rounded-[--radius] px-4 py-2 text-sm font-medium transition";
  
  return (
    <Comp
      className={cn(base, buttonVariants[variant], className)}
      {...props}
    />
  );
}

export default Button;
