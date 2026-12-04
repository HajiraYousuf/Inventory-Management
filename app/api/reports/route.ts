import { NextResponse } from "next/server";
import { getDatabase } from "@/lib/mongodb";
import { getAuthUser } from "@/lib/auth";
import type { Document } from "mongodb";

export async function GET() {
  try {
    const auth = await getAuthUser();

    if (!auth || auth.role !== "ADMIN") {
      return NextResponse.json(
        { message: "Forbidden" },
        { status: 403 }
      );
    }

    const db = await getDatabase();

    const productsCollection = db.collection("products");
    const salesCollection = db.collection("sales");
    const purchasesCollection = db.collection("purchases");
    const paymentsCollection = db.collection("payments");

    const [
      totalProducts,
      totalClients,
      totalSuppliers,
      lowStockProducts,
      salesTotals,
      purchaseTotals,
      paymentTotals,
      recentSales,
      recentPurchases,
    ] = await Promise.all([
      productsCollection.countDocuments({ isActive: true }),

      db.collection("clients").countDocuments(),

      db.collection("suppliers").countDocuments(),

      productsCollection
        .find({
          isActive: true,
          $expr: { $lte: ["$quantity", "$minStock"] },
        })
        .project({
          name: 1,
          sku: 1,
          quantity: 1,
          minStock: 1,
          unit: 1,
        })
        .sort({ quantity: 1 })
        .limit(10)
        .toArray(),

      salesCollection
        .aggregate([
          {
            $match: {
              status: { $ne: "CANCELLED" },
            },
          },
          {
            $group: {
              _id: null,
              totalSales: { $sum: "$totalAmount" },
              salesCount: { $sum: 1 },
            },
          },
        ])
        .toArray(),

      purchasesCollection
        .aggregate([
          {
            $match: {
              status: { $ne: "CANCELLED" },
            },
          },
          {
            $group: {
              _id: null,
              totalPurchases: { $sum: "$totalAmount" },
              purchasesCount: { $sum: 1 },
            },
          },
        ])
        .toArray(),

      paymentsCollection
        .aggregate([
          {
            $match: { status: "COMPLETED" },
          },
          {
            $group: {
              _id: null,
              totalPayments: { $sum: "$amount" },
              paymentsCount: { $sum: 1 },
            },
          },
        ])
        .toArray(),

      salesCollection
        .find()
        .sort({ saleDate: -1, createdAt: -1 })
        .limit(5)
        .toArray(),

      purchasesCollection
        .find()
        .sort({ purchaseDate: -1, createdAt: -1 })
        .limit(5)
        .toArray(),
    ]);

    const salesData = salesTotals[0] ?? {};
    const purchasesData = purchaseTotals[0] ?? {};
    const paymentsData = paymentTotals[0] ?? {};

    const normalizeRecord = (record: Document) => ({
      ...record,
      id: record._id.toString(),
      _id: undefined,
      ...(record.clientId
        ? { clientId: record.clientId.toString() }
        : {}),
      ...(record.supplierId
        ? { supplierId: record.supplierId.toString() }
        : {}),
      ...(record.createdById
        ? { createdById: record.createdById.toString() }
        : {}),
    });

    return NextResponse.json({
      summary: {
        totalProducts,
        totalClients,
        totalSuppliers,
        totalSales: Number(salesData.totalSales ?? 0),
        salesCount: Number(salesData.salesCount ?? 0),
        totalPurchases: Number(purchasesData.totalPurchases ?? 0),
        purchasesCount: Number(purchasesData.purchasesCount ?? 0),
        totalPayments: Number(paymentsData.totalPayments ?? 0),
        paymentsCount: Number(paymentsData.paymentsCount ?? 0),
        lowStockCount: lowStockProducts.length,
      },

      lowStockProducts: lowStockProducts.map((product) => ({
        id: product._id.toString(),
        name: product.name,
        sku: product.sku,
        quantity: product.quantity,
        minStock: product.minStock,
        unit: product.unit,
      })),

      recentSales: recentSales.map(normalizeRecord),

      recentPurchases: recentPurchases.map(normalizeRecord),
    });
  } catch (error) {
    console.error("Reports API error:", error);

    return NextResponse.json(
      { message: "Failed to generate reports" },
      { status: 500 }
    );
  }
}