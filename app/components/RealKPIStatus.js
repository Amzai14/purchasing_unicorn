'use client';

import { useState, useEffect } from 'react';
import RealKPIService from '@/services/realKPIService';

export default function RealKPIStatus() {
  const [kpis, setKpis] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const calculateKPIs = () => {
      try {
        setLoading(true);
        setError(null);
        
        const realKPIs = RealKPIService.calculateAllKPIs();
        setKpis(realKPIs);
      } catch (err) {
        console.error('Error calculating real KPIs:', err);
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    calculateKPIs();
    
    // Refresh every 30 seconds
    const interval = setInterval(calculateKPIs, 30000);
    return () => clearInterval(interval);
  }, []);

  if (loading) {
    return (
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <div className="flex items-center">
          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600 mr-2"></div>
          <span className="text-blue-800 text-sm">Calcul des KPIs réels en cours...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-4">
        <div className="flex items-center">
          <span className="text-red-800 text-sm">Erreur: {error}</span>
        </div>
      </div>
    );
  }

  if (!kpis) {
    return (
      <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
        <span className="text-gray-600 text-sm">Aucune donnée KPI disponible</span>
      </div>
    );
  }

  return (
    <div className="bg-green-50 border border-green-200 rounded-lg p-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center">
          <div className="w-2 h-2 bg-green-500 rounded-full mr-2"></div>
          <span className="text-green-800 text-sm font-medium">
            KPIs Réels Actifs
          </span>
        </div>
        <div className="text-xs text-green-600">
          {(() => {
            try {
              return new Date(kpis.calculatedAt).toLocaleTimeString('fr-FR');
            } catch (error) {
              return 'Heure inconnue';
            }
          })()}
        </div>
      </div>
      
      <div className="mt-2 grid grid-cols-2 md:grid-cols-4 gap-2 text-xs">
        <div className="text-green-700">
          <span className="font-medium">{kpis.feedHealth?.score || 0}%</span> Santé Feeds
        </div>
        <div className="text-green-700">
          <span className="font-medium">{kpis.articleFreshness?.rate || 0}%</span> Fraîcheur
        </div>
        <div className="text-green-700">
          <span className="font-medium">{kpis.sourceDiversity?.uniqueSources || 0}</span> Sources
        </div>
        <div className="text-green-700">
          <span className="font-medium">{kpis.localStorageUtilization?.usedMB || 0}MB</span> Stockage
        </div>
      </div>
    </div>
  );
}
