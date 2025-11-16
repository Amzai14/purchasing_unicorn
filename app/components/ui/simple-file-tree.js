"use client"

import React, { useState, useCallback } from "react"
import { FileIcon, FolderIcon, FolderOpenIcon, ChevronRight, ChevronDown } from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"

const SimpleFileTree = ({ 
  elements = [], 
  onFolderSelect, 
  selectedFolderId,
  className 
}) => {
  const [expandedItems, setExpandedItems] = useState(new Set())

  const toggleExpanded = useCallback((id) => {
    setExpandedItems(prev => {
      const newSet = new Set(prev)
      if (newSet.has(id)) {
        newSet.delete(id)
      } else {
        newSet.add(id)
      }
      return newSet
    })
  }, [])

  const renderElement = (element, level = 0) => {
    const isExpanded = expandedItems.has(element.id)
    const hasChildren = element.children && element.children.length > 0
    const isSelected = selectedFolderId === element.id

    return (
      <div key={element.id} className="select-none">
        <div
          className={cn(
            "flex items-center gap-2 py-1 px-2 rounded-md cursor-pointer hover:bg-gray-100 transition-colors",
            isSelected && "bg-blue-100 text-blue-700",
            level > 0 && "ml-4"
          )}
          style={{ paddingLeft: `${level * 16 + 8}px` }}
          onClick={() => {
            if (hasChildren) {
              toggleExpanded(element.id)
            }
            onFolderSelect?.(element)
          }}
        >
          {hasChildren ? (
            <button
              className="p-0.5 hover:bg-gray-200 rounded"
              onClick={(e) => {
                e.stopPropagation()
                toggleExpanded(element.id)
              }}
            >
              {isExpanded ? (
                <ChevronDown className="h-4 w-4" />
              ) : (
                <ChevronRight className="h-4 w-4" />
              )}
            </button>
          ) : (
            <div className="w-5" />
          )}
          
          {hasChildren ? (
            isExpanded ? (
              <FolderOpenIcon className="h-4 w-4 text-blue-500" />
            ) : (
              <FolderIcon className="h-4 w-4 text-blue-500" />
            )
          ) : (
            <FileIcon className="h-4 w-4 text-gray-500" />
          )}
          
          <span className="text-sm font-medium truncate">
            {element.name}
          </span>
        </div>
        
        {hasChildren && isExpanded && (
          <div>
            {element.children.map(child => renderElement(child, level + 1))}
          </div>
        )}
      </div>
    )
  }

  return (
    <div className={cn("w-full", className)}>
      {elements.map(element => renderElement(element))}
    </div>
  )
}

export { SimpleFileTree }
