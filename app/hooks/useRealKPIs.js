import { useState, useEffect, useCallback } from 'react';
import RealKPIService from '@/services/realKPIService';

export function useRealKPIs() {
  const [kpis, setKpis] = useState(null);
  const [basicStats, setBasicStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);

  const fetchKPIs = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      
      // Try to fetch from API first
      try {
        const response = await fetch('/api/dashboard/real-kpis', {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
          },
        });

        if (response.ok) {
          const data = await response.json();
          
          if (data.success) {
            setKpis(data.data);
            setBasicStats(data.data.basicStats);
            setLastUpdated(new Date());
            return;
          }
        }
      } catch (apiError) {
        console.warn('API fetch failed, falling back to client-side calculation:', apiError);
      }

      // Fallback to client-side calculation
      const realKPIs = RealKPIService.calculateAllKPIs();
      const basicStats = RealKPIService.getBasicStats();
      
      setKpis(realKPIs);
      setBasicStats(basicStats);
      setLastUpdated(new Date());
      
    } catch (err) {
      console.error('Erreur lors du calcul des KPIs réels:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  // Auto-refresh every 2 minutes for real-time data
  useEffect(() => {
    fetchKPIs();

    const interval = setInterval(() => {
      fetchKPIs();
    }, 2 * 60 * 1000); // 2 minutes

    return () => clearInterval(interval);
  }, [fetchKPIs]);

  const refreshKPIs = useCallback(() => {
    fetchKPIs();
  }, [fetchKPIs]);

  return {
    kpis,
    basicStats,
    loading,
    error,
    lastUpdated,
    refreshKPIs,
  };
}
