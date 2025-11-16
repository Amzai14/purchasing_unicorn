"use client";
import { useState, useEffect } from 'react';
import GlobalSidebar from './GlobalSidebar';

export default function GlobalSidebarWrapper() {
  const [categories, setCategories] = useState([]);
  const [collections, setCollections] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [categoriesRes, collectionsRes] = await Promise.all([
          fetch('/api/categories'),
          fetch('/api/collections')
        ]);

        if (categoriesRes.ok) {
          const categoriesData = await categoriesRes.json();
          setCategories(categoriesData.data || []);
        }

        if (collectionsRes.ok) {
          const collectionsData = await collectionsRes.json();
          setCollections(collectionsData.data || []);
        }
      } catch (error) {
        console.error('Error fetching sidebar data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  return <GlobalSidebar categories={categories} collections={collections} />;
}

