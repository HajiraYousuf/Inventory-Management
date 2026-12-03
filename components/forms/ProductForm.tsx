
"use client";

import React, { useState } from "react";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Button } from "@/components/ui/Button";
import { useCategories } from "@/hooks/useCategories";

export interface ProductFormValues {
  id?: string;
  name: string;
  sku?: string;
  price: number;
  stock: number;
  categoryId?: string;
  purchasePrice?: number;
  minStock?: number;
  unit?: string;
}

interface ProductFormProps {
  initialData?: ProductFormValues;
  onSuccess?: () => void;
}

export function ProductForm({
  initialData,
  onSuccess,
}: ProductFormProps) {
  const { categories } = useCategories();

  const [name, setName] = useState(initialData?.name ?? "");
  const [sku, setSku] = useState(initialData?.sku ?? "");
  const [price, setPrice] = useState(
    String(initialData?.price ?? "")
  );
  const [purchasePrice, setPurchasePrice] = useState(
    String(initialData?.purchasePrice ?? 0)
  );
  const [stock, setStock] = useState(
    String(initialData?.stock ?? 0)
  );
  const [minStock, setMinStock] = useState(
    String(initialData?.minStock ?? 5)
  );
  const [unit, setUnit] = useState(
    initialData?.unit ?? "piece"
  );
  const [categoryId, setCategoryId] = useState(
    initialData?.categoryId ?? ""
  );

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const endpoint = initialData?.id
        ? `/api/products/${initialData.id}`
        : "/api/products";

      const method = initialData?.id ? "PUT" : "POST";

      const res = await fetch(endpoint, {
        method,
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: name.trim(),
          sku: sku.trim(),
          purchasePrice: Number(purchasePrice),
          sellingPrice: Number(price),
          quantity: Number(stock),
          minStock: Number(minStock),
          unit: unit.trim(),
          categoryId,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(
          data.message || data.error || "Failed to save product"
        );
      }

      onSuccess?.();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Error saving product"
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <Input
        label="Product Name"
        name="name"
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="e.g. Wireless Mouse"
        required
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Input
          label="SKU"
          name="sku"
          value={sku}
          onChange={(e) => setSku(e.target.value)}
          placeholder="e.g. PRD-001"
          required
        />

        <Select
          label="Category"
          name="categoryId"
          value={categoryId}
          onChange={(e) => setCategoryId(e.target.value)}
          placeholder="Select category"
          options={categories.map((c) => ({
            value: c.id,
            label: c.name,
          }))}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Input
          label="Purchase Price"
          name="purchasePrice"
          type="number"
          step="0.01"
          min="0"
          value={purchasePrice}
          onChange={(e) => setPurchasePrice(e.target.value)}
          required
        />

        <Input
          label="Selling Price"
          name="price"
          type="number"
          step="0.01"
          min="0"
          value={price}
          onChange={(e) => setPrice(e.target.value)}
          required
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Input
          label="Stock Quantity"
          name="stock"
          type="number"
          min="0"
          value={stock}
          onChange={(e) => setStock(e.target.value)}
          required
        />

        <Input
          label="Minimum Stock"
          name="minStock"
          type="number"
          min="0"
          value={minStock}
          onChange={(e) => setMinStock(e.target.value)}
          required
        />
      </div>

      <Input
        label="Unit"
        name="unit"
        value={unit}
        onChange={(e) => setUnit(e.target.value)}
        placeholder="e.g. piece, box, kg"
        required
      />

      {error && (
        <p className="text-xs text-red-600">{error}</p>
      )}

      <div className="flex justify-end">
        <Button type="submit" loading={loading}>
          {initialData?.id ? "Update Product" : "Create Product"}
        </Button>
      </div>
    </form>
  );
}
