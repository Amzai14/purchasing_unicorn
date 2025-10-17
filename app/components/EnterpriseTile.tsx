"use client";
import { motion } from "framer-motion";
import { Card } from "./ui/Card";

export default function EnterpriseTile({
  icon,
  title,
  description,
  hrefText = "Explore",
  onClick
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  hrefText?: string;
  onClick?: () => void;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
    >
      <Card className="p-6 hover:shadow-lg transition-shadow">
        <div className="flex items-start gap-4">
          <div className="h-10 w-10 shrink-0 rounded-full border border-[--color-border] grid place-items-center">
            {icon}
          </div>
          <div className="space-y-1">
            <div className="text-[--color-ink] font-medium">{title}</div>
            <p className="text-[--color-muted] text-sm leading-6">{description}</p>
            <button
              className="mt-3 text-sm text-[--color-brand-600] hover:underline"
              onClick={onClick}
            >
              {hrefText} →
            </button>
          </div>
        </div>
      </Card>
    </motion.div>
  );
}
