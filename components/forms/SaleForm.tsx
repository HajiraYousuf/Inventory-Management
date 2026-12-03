"use client";

import React, { useState, useEffect } from "react";
import { Select, type SelectOption } from "@/components/ui/Select";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { useProducts } from "@/hooks/useProducts";

interface SaleFormProps {
  onSuccess?: () => void;
}

export function SaleForm({ onSuccess }: SaleFormProps) {
  const { products } = useProducts();
  const [clients, setClients] = useState<SelectOption[]>([]);
  const [clientId, setClientId] = useState("");
  const [productId, setProductId] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [unitPrice, setUnitPrice] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/clients", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : []))
      .then((data) => {
        if (!active) return;
        const list = Array.isArray(data) ? data : data.clients ?? [];
        setClients(
          list.map((c: { id: string; name: string }) => ({
            value: c.id,
            label: c.name,
          }))
        );
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const handleProductChange = (id: string) => {
    setProductId(id);
    const found = products.find((p) => p.id === id);
    if (found && !unitPrice) {
      setUnitPrice(String(found.price));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/sales", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clientId: clientId || undefined,
          productId,
          quantity: Number(quantity),
          unitPrice: Number(unitPrice),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to record sale");
      setQuantity("1");
      setUnitPrice("");
      onSuccess?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error recording sale");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <Select
        label="Client"
        name="clientId"
        value={clientId}
        onChange={(e) => setClientId(e.target.value)}
        placeholder="Walk-in / Select client"
        options={clients}
      />
      <Select
        label="Product"
        name="productId"
        value={productId}
        onChange={(e) => handleProductChange(e.target.value)}
        placeholder="Select product"
        options={products.map((p) => ({
          value: p.id,
          label: `${p.name} (${p.stock} in stock)`,
        }))}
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
          label="Unit Price"
          name="unitPrice"
          type="number"
          step="0.01"
          min="0"
          value={unitPrice}
          onChange={(e) => setUnitPrice(e.target.value)}
          required
        />
      </div>
      {error && <p className="text-xs text-red-600">{error}</p>}
      <div className="flex justify-end">
        <Button type="submit" loading={loading}>
          Create Sale
        </Button>
      </div>
    </form>
  );
}