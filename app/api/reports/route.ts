
import { NextResponse } from "next/server";
import { getDatabase } from "@/lib/mongodb";
import { getAuthUser } from "@/lib/auth";

export async function GET() {
  try {
    const auth = await getAuthUser();

    if (!auth || auth.role !== "ADMIN") {
      return NextResponse.json({ message: "Forbidden" }, { status: 403 });
    }

    const db = await getDatabase();

    const [
      products,
      sales,
      purchases,
      payments,
      clientsCount,
      suppliersCount,
    ] = await Promise.all([
      db.collection("products").find({ isActive: true }).toArray(),
      db.collection("sales").find().toArray(),
      db.collection("purchases").find().toArray(),
      db.collection("payments").find({ status: "COMPLETED" }).toArray(),
      db.collection("clients").countDocuments(),
      db.collection("suppliers").countDocuments(),
    ]);

    const lowStockProducts = products.filter(
      (product) => product.quantity <= product.minStock
    );

    const totalSales = sales.reduce(
      (sum, sale) => sum + Number(sale.totalAmount || 0), 0
    );

    const totalPurchases = purchases.reduce(
      (sum, purchase) => sum + Number(purchase.totalAmount || 0), 0
    );

    const totalPayments = payments.reduce(
      (sum, payment) => sum + Number(payment.amount || 0), 0
    );

    return NextResponse.json({
      summary: {
        totalProducts: products.length,
        totalClients: clientsCount,
        totalSuppliers: suppliersCount,
        totalSales,
        totalPurchases,
        totalPayments,
        lowStockCount: lowStockProducts.length,
      },
      lowStockProducts: lowStockProducts.map((product) => ({
        id: product._id.toString(),
        name: product.name,
        sku: product.sku,
        quantity: product.quantity,
        minStock: product.minStock,
      })),
      recentSales: sales
        .sort((a, b) => new Date(b.saleDate).getTime() - new Date(a.saleDate).getTime())
        .slice(0, 5)
        .map((sale) => ({ ...sale, id: sale._id.toString(), _id: undefined })),
      recentPurchases: purchases
        .sort((a, b) => new Date(b.purchaseDate).getTime() - new Date(a.purchaseDate).getTime())
        .slice(0, 5)
        .map((purchase) => ({ ...purchase, id: purchase._id.toString(), _id: undefined })),
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ message: "Failed to generate reports" }, { status: 500 });
  }
}
