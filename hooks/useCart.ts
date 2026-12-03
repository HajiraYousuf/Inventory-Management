"use client";

import { useMemo } from "react";
import { useLocalStorage } from "./useLocalStorage";

export interface CartItem {
  id: string;
  name: string;
  price: number;
  quantity: number;
  image?: string;
  maxStock?: number;
}

export function useCart(storageKey = "inventory_cart") {
  const [items, setItems, clearCart] = useLocalStorage<CartItem[]>(storageKey, []);

  const addItem = (item: Omit<CartItem, "quantity">, qty = 1) => {
    setItems((prev) => {
      const existing = prev.find((i) => i.id === item.id);
      if (existing) {
        const nextQty = item.maxStock
          ? Math.min(existing.quantity + qty, item.maxStock)
          : existing.quantity + qty;
        return prev.map((i) =>
          i.id === item.id ? { ...i, quantity: nextQty } : i
        );
      }
      const initialQty = item.maxStock ? Math.min(qty, item.maxStock) : qty;
      return [...prev, { ...item, quantity: Math.max(1, initialQty) }];
    });
  };

  const updateQuantity = (id: string, quantity: number) => {
    if (quantity <= 0) {
      removeItem(id);
      return;
    }
    setItems((prev) =>
      prev.map((i) => {
        if (i.id !== id) return i;
        const safeQty = i.maxStock ? Math.min(quantity, i.maxStock) : quantity;
        return { ...i, quantity: safeQty };
      })
    );
  };

  const removeItem = (id: string) => {
    setItems((prev) => prev.filter((i) => i.id !== id));
  };

  const totalItems = useMemo(
    () => items.reduce((sum, i) => sum + i.quantity, 0),
    [items]
  );

  const subtotal = useMemo(
    () => items.reduce((sum, i) => sum + i.price * i.quantity, 0),
    [items]
  );

  return {
    items,
    totalItems,
    subtotal,
    addItem,
    updateQuantity,
    removeItem,
    clearCart,
  };
}