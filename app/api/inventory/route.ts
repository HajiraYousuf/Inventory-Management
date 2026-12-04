
import { NextRequest, NextResponse } from "next/server";
import { ObjectId, type Document } from "mongodb";
import { getDatabase } from "@/lib/mongodb";
import { getAuthUser } from "@/lib/auth";

export async function GET(req: NextRequest) {
  try {
    const auth = await getAuthUser();

    if (!auth) {
      return NextResponse.json(
        { message: "Unauthorized" },
        { status: 401 }
      );
    }

    const db = await getDatabase();
    const productId = req.nextUrl.searchParams.get("productId");

    // Validate product ID
    if (productId && !ObjectId.isValid(productId)) {
      return NextResponse.json(
        { message: "Invalid product ID" },
        { status: 400 }
      );
    }

    // Build movement filter
    const filter: Document = {};

    if (productId) {
      filter.productId = new ObjectId(productId);
    }

    // Get products
    const products = await db
      .collection("products")
      .find({})
      .sort({ name: 1 })
      .toArray();

    // Get stock movements with product and user information
    const movements = await db
      .collection("stock_movements")
      .aggregate([
        {
          $match: filter,
        },
        {
          $lookup: {
            from: "products",
            localField: "productId",
            foreignField: "_id",
            as: "product",
          },
        },
        {
          $unwind: {
            path: "$product",
            preserveNullAndEmptyArrays: true,
          },
        },
        {
          $lookup: {
            from: "users",
            localField: "userId",
            foreignField: "_id",
            as: "user",
          },
        },
        {
          $unwind: {
            path: "$user",
            preserveNullAndEmptyArrays: true,
          },
        },
        {
          $sort: {
            createdAt: -1,
          },
        },
        {
          $limit: 200,
        },
        {
          $project: {
            _id: 1,
            productId: 1,
            userId: 1,
            type: 1,
            quantity: 1,
            previousQty: 1,
            newQty: 1,
            reference: 1,
            notes: 1,
            createdAt: 1,
            productName: "$product.name",
            productSku: "$product.sku",
            userName: "$user.fullName",
            userEmail: "$user.email",
          },
        },
      ])
      .toArray();

    return NextResponse.json({
      products: products.map((product) => ({
        id: product._id.toString(),
        name: product.name,
        sku: product.sku,
        quantity: product.quantity,
        minStock: product.minStock,
        unit: product.unit,
        isActive: product.isActive,
        lowStock: product.quantity <= product.minStock,
      })),

      movements: movements.map((movement) => ({
        id: movement._id.toString(),
        productId: movement.productId?.toString() ?? "",
        userId: movement.userId?.toString() ?? "",
        type: movement.type,
        quantity: movement.quantity,
        previousQty: movement.previousQty,
        newQty: movement.newQty,
        reference: movement.reference ?? null,
        notes: movement.notes ?? null,
        createdAt: movement.createdAt,
        productName: movement.productName ?? "Unknown Product",
        productSku: movement.productSku ?? "",
        userName: movement.userName ?? "Unknown User",
        userEmail: movement.userEmail ?? "",
      })),
    });
  } catch (error) {
    console.error("Inventory GET error:", error);

    return NextResponse.json(
      { message: "Failed to fetch inventory" },
      { status: 500 }
    );
  }
}
