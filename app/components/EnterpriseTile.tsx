"use client";
import { motion } from "framer-motion";
import { Card, CardContent } from "./ui/card";
import { Button } from "./ui/button";
import { Badge } from "./ui/badge";
import { ArrowRightIcon } from "@heroicons/react/24/outline";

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
      className="h-full"
    >
      <div className="flex h-full w-full cursor-pointer border-2 p-6 transition-all duration-200 hover:border-blue-200 hover:shadow-lg group rounded-lg border bg-card text-card-foreground shadow-sm">
        <div className="flex h-full flex-col justify-between gap-4 p-0">
          <div className="flex items-start gap-4">
            <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl border border-blue-100 bg-blue-50 transition-colors duration-200 group-hover:bg-blue-100">
              <div className="text-blue-600">{icon}</div>
            </div>
            <div className="flex-1 space-y-3">
              <div className="flex items-center justify-between">
                <div className="text-lg font-semibold leading-tight text-gray-900">{title}</div>
                <Badge variant="outline" className="text-xs">
                  Category
                </Badge>
              </div>
              <p className="text-sm leading-relaxed text-gray-600">{description}</p>
            </div>
          </div>
          <div className="flex justify-end">
            <button
              onClick={onClick}
              className="inline-flex items-center px-3 py-1.5 text-sm font-medium text-blue-600 hover:text-blue-700 hover:bg-blue-50 rounded-md transition-colors"
            >
              {hrefText}
              <ArrowRightIcon className="ml-1 h-4 w-4 transition-transform group-hover:translate-x-1" />
            </button>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
