import { useState, useEffect, useCallback } from 'react';

export function useExecutiveKPIs() {
  const [kpis, setKpis] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);

  const fetchKPIs = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      
      const response = await fetch('/api/dashboard/kpis', {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error(`Erreur HTTP: ${response.status}`);
      }

      const data = await response.json();
      
      if (data.success) {
        setKpis(data.data);
        setLastUpdated(new Date());
      } else {
        throw new Error(data.error || 'Erreur lors de la récupération des KPIs');
      }
    } catch (err) {
      console.error('Erreur lors du fetch des KPIs:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  // Auto-refresh toutes les 5 minutes
  useEffect(() => {
    fetchKPIs();

    const interval = setInterval(() => {
      fetchKPIs();
    }, 5 * 60 * 1000); // 5 minutes

    return () => clearInterval(interval);
  }, [fetchKPIs]);

  const refreshKPIs = useCallback(() => {
    fetchKPIs();
  }, [fetchKPIs]);

  return {
    kpis,
    loading,
    error,
    lastUpdated,
    refreshKPIs,
  };
}
