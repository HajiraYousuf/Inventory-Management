"use client";

import { useState, useEffect, useCallback } from "react";

export interface CategoryItem {
  id: string;
  name: string;
  description?: string;
}

export function useCategories() {
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadCategories = useCallback(async () => {
    const res = await fetch("/api/categories", { cache: "no-store" });
    if (!res.ok) {
      throw new Error("Failed to load categories");
    }
    const data = await res.json();
    return Array.isArray(data) ? data : data.categories ?? [];
  }, []);

  useEffect(() => {
    let active = true;

    loadCategories()
      .then((items) => {
        if (!active) return;
        setCategories(items);
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Error loading categories");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [loadCategories]);

  const refetch = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const items = await loadCategories();
      setCategories(items);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error loading categories");
    } finally {
      setLoading(false);
    }
  }, [loadCategories]);

  return {
    categories,
    loading,
    error,
    refetch,
  };
}