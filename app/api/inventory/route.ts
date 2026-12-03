
import { NextRequest, NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getDatabase } from "@/lib/mongodb";
import { getAuthUser } from "@/lib/auth";

export async function GET(req: NextRequest) {
  try {
    const auth = await getAuthUser();
    if (!auth) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

    const db = await getDatabase();
    const productId = req.nextUrl.searchParams.get("productId");

    if (productId && !ObjectId.isValid(productId)) {
      return NextResponse.json({ message: "Invalid product ID" }, { status: 400 });
    }

    const filter = productId
      ? { productId: new ObjectId(productId) }
      : {};

    const movements = await db.collection("stock_movements")
      .find(filter)
      .sort({ createdAt: -1 })
      .limit(200)
      .toArray();

    const products = await db.collection("products")
      .find()
      .sort({ name: 1 })
      .toArray();

    return NextResponse.json({
      products: products.map((product) => ({
        id: product._id.toString(),
        name: product.name,
        sku: product.sku,
        quantity: product.quantity,
        minStock: product.minStock,
        unit: product.unit,
        lowStock: product.quantity <= product.minStock,
      })),
      movements: movements.map((movement) => ({
        ...movement,
        id: movement._id.toString(),
        _id: undefined,
      })),
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ message: "Failed to fetch inventory" }, { status: 500 });
  }
}
