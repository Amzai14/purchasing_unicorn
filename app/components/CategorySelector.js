'use client';

import { useState, useEffect } from 'react';
import { ChevronDown, Folder } from 'lucide-react';
import { Button } from './ui/button';

export default function CategorySelector({ 
  categories = [], 
  selectedCategoryId = null, 
  onCategoryChange,
  placeholder = "Sélectionner une catégorie"
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState(null);

  // Find selected category
  useEffect(() => {
    if (selectedCategoryId && categories.length > 0) {
      const category = categories.find(cat => cat._id === selectedCategoryId);
      setSelectedCategory(category || null);
    } else {
      setSelectedCategory(null);
    }
  }, [selectedCategoryId, categories]);

  const handleCategorySelect = (category) => {
    setSelectedCategory(category);
    onCategoryChange(category ? category._id : null);
    setIsOpen(false);
  };

  const handleRemoveCategory = () => {
    setSelectedCategory(null);
    onCategoryChange(null);
    setIsOpen(false);
  };

  return (
    <div className="relative">
      <Button
        type="button"
        variant="outline"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full justify-between"
      >
        <div className="flex items-center gap-2">
          {selectedCategory ? (
            <>
              <span className="text-lg">{selectedCategory.icon}</span>
              <span>{selectedCategory.name}</span>
            </>
          ) : (
            <>
              <Folder className="h-4 w-4" />
              <span className="text-gray-500">{placeholder}</span>
            </>
          )}
        </div>
        <ChevronDown className="h-4 w-4" />
      </Button>

      {isOpen && (
        <div className="absolute z-10 w-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg">
          <div className="p-2">
            {/* Uncategorized option */}
            <button
              type="button"
              onClick={() => handleCategorySelect(null)}
              className={`w-full text-left px-3 py-2 rounded-md flex items-center gap-2 hover:bg-gray-100 ${
                !selectedCategory ? 'bg-blue-50 text-blue-700' : ''
              }`}
            >
              <Folder className="h-4 w-4" />
              <span>Non catégorisé</span>
            </button>

            {/* Categories */}
            {categories.map((category) => (
              <button
                key={category._id}
                type="button"
                onClick={() => handleCategorySelect(category)}
                className={`w-full text-left px-3 py-2 rounded-md flex items-center gap-2 hover:bg-gray-100 ${
                  selectedCategory?._id === category._id ? 'bg-blue-50 text-blue-700' : ''
                }`}
              >
                <span className="text-lg">{category.icon}</span>
                <div className="flex-1">
                  <div className="font-medium">{category.name}</div>
                  {category.description && (
                    <div className="text-xs text-gray-500">{category.description}</div>
                  )}
                </div>
                <div 
                  className="w-3 h-3 rounded-full border"
                  style={{ backgroundColor: category.color }}
                />
              </button>
            ))}

            {/* Remove selection if category is selected */}
            {selectedCategory && (
              <button
                type="button"
                onClick={handleRemoveCategory}
                className="w-full text-left px-3 py-2 rounded-md text-red-600 hover:bg-red-50 flex items-center gap-2"
              >
                <span>Retirer la catégorie</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Overlay to close dropdown */}
      {isOpen && (
        <div 
          className="fixed inset-0 z-0" 
          onClick={() => setIsOpen(false)}
        />
      )}
    </div>
  );
}
