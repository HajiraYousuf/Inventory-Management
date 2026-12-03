"use client";

import React, { useState, useEffect } from "react";
import { Select, type SelectOption } from "@/components/ui/Select";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { useProducts } from "@/hooks/useProducts";

interface PurchaseFormProps {
  onSuccess?: () => void;
}

export function PurchaseForm({ onSuccess }: PurchaseFormProps) {
  const { products } = useProducts();
  const [suppliers, setSuppliers] = useState<SelectOption[]>([]);
  const [supplierId, setSupplierId] = useState("");
  const [productId, setProductId] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [unitCost, setUnitCost] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/suppliers", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : []))
      .then((data) => {
        if (!active) return;
        const list = Array.isArray(data) ? data : data.suppliers ?? [];
        setSuppliers(
          list.map((s: { id: string; name: string }) => ({
            value: s.id,
            label: s.name,
          }))
        );
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/purchases", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          supplierId,
          productId,
          quantity: Number(quantity),
          unitCost: Number(unitCost),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to record purchase");
      setQuantity("1");
      setUnitCost("");
      onSuccess?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error recording purchase");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <Select
        label="Supplier"
        name="supplierId"
        value={supplierId}
        onChange={(e) => setSupplierId(e.target.value)}
        placeholder="Select supplier"
        options={suppliers}
        required
      />
      <Select
        label="Product"
        name="productId"
        value={productId}
        onChange={(e) => setProductId(e.target.value)}
        placeholder="Select product"
        options={products.map((p) => ({ value: p.id, label: p.name }))}
        required
      />
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Input
          label="Quantity"
          name="quantity"
          type="number"
          min="1"
          value={quantity}
          onChange={(e) => setQuantity(e.target.value)}
          required
        />
        <Input
          label="Unit Cost"
          name="unitCost"
          type="number"
          step="0.01"
          min="0"
          value={unitCost}
          onChange={(e) => setUnitCost(e.target.value)}
          required
        />
      </div>
      {error && <p className="text-xs text-red-600">{error}</p>}
      <div className="flex justify-end">
        <Button type="submit" loading={loading}>
          Record Purchase
        </Button>
      </div>
    </form>
  );
}