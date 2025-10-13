'use client';

import { useEffect, useState } from 'react';

/**
 * Composant d'optimisation du layout
 * 
 * Garantit la stabilité du layout dès le premier render :
 * - Prévention des layout shifts
 * - Optimisation GPU
 * - Chargement fluide
 * - Rendu premium
 */
export default function LayoutOptimizer({ children }) {
  const [isLayoutReady, setIsLayoutReady] = useState(false);

  useEffect(() => {
    // Marquer le layout comme prêt après le premier render
    const timer = setTimeout(() => {
      setIsLayoutReady(true);
    }, 0);

    return () => clearTimeout(timer);
  }, []);

  return (
    <div className={`layout-stable ${isLayoutReady ? 'loaded' : 'no-fouc'}`}>
      {children}
    </div>
  );
}

/**
 * Hook pour optimiser les performances du layout
 */
export function useLayoutOptimization() {
  const [isOptimized, setIsOptimized] = useState(false);

  useEffect(() => {
    // Optimisations après le montage
    const optimizeLayout = () => {
      // Forcer la composition GPU
      document.body.style.transform = 'translateZ(0)';
      
      // Optimiser les reflows
      const elements = document.querySelectorAll('.layout-stable');
      elements.forEach(el => {
        el.style.contain = 'layout style paint';
        el.style.willChange = 'transform';
      });

      setIsOptimized(true);
    };

    // Attendre que le DOM soit prêt
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', optimizeLayout);
    } else {
      optimizeLayout();
    }

    return () => {
      document.removeEventListener('DOMContentLoaded', optimizeLayout);
    };
  }, []);

  return { isOptimized };
}

/**
 * Composant pour réserver l'espace de la sidebar
 */
export function SidebarSpaceReserver({ children }) {
  return (
    <div className="sidebar-reserved">
      {children}
    </div>
  );
}

/**
 * Composant pour optimiser les transitions
 */
export function SmoothTransition({ children, className = '' }) {
  return (
    <div className={`sidebar-transition gpu-accelerated ${className}`}>
      {children}
    </div>
  );
} 