"use client";

import { useState, useEffect, useCallback } from "react";

export interface ProductItem {
  id: string;
  name: string;
  sku?: string;
  price: number;
  stock: number;
  categoryId?: string;
}

export function useProducts(search = "") {
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadProducts = useCallback(async () => {
    const query = search.trim()
      ? `?search=${encodeURIComponent(search.trim())}`
      : "";
    const res = await fetch(`/api/products${query}`, { cache: "no-store" });
    if (!res.ok) {
      throw new Error("Failed to load products");
    }
    const data = await res.json();
    return Array.isArray(data) ? data : data.products ?? [];
  }, [search]);

  useEffect(() => {
    let active = true;

    loadProducts()
      .then((items) => {
        if (!active) return;
        setProducts(items);
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Error loading products");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [loadProducts]);

  const refetch = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const items = await loadProducts();
      setProducts(items);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error loading products");
    } finally {
      setLoading(false);
    }
  }, [loadProducts]);

  return {
    products,
    loading,
    error,
    refetch,
  };
}