
import { NextRequest, NextResponse } from "next/server";
import {
  ObjectId,
  Double,
  Int32,
  type Document,
} from "mongodb";
import { getDatabase } from "@/lib/mongodb";
import { getAuthUser } from "@/lib/auth";
import { notifyAdmins } from "@/lib/notifications";

// GET PRODUCTS
// Guests and Clients can see active products.
// Admin can see all products, including inactive ones.
export async function GET(req: NextRequest) {
  try {
    const user = await getAuthUser();

    const search = req.nextUrl.searchParams.get("search")?.trim();
    const db = await getDatabase();

    const conditions: Document[] = [];

    // Only Admin can view inactive products.
    if (user?.role !== "ADMIN") {
      conditions.push({ isActive: true });
    }

    if (search) {
      conditions.push({
        $or: [
          { name: { $regex: search, $options: "i" } },
          { sku: { $regex: search, $options: "i" } },
        ],
      });
    }

    const filter: Document =
      conditions.length > 0 ? { $and: conditions } : {};

    const products = await db
      .collection("products")
      .aggregate([
        { $match: filter },
        {
          $lookup: {
            from: "categories",
            localField: "categoryId",
            foreignField: "_id",
            as: "category",
          },
        },
        {
          $unwind: {
            path: "$category",
            preserveNullAndEmptyArrays: true,
          },
        },
        { $sort: { createdAt: -1 } },
        {
          $project: {
            _id: 1,
            name: 1,
            sku: 1,
            description: 1,
            image: 1,
            purchasePrice: 1,
            sellingPrice: 1,
            quantity: 1,
            minStock: 1,
            unit: 1,
            isActive: 1,
            categoryId: 1,
            supplierId: 1,
            createdAt: 1,
            updatedAt: 1,
            categoryName: "$category.name",
            category: {
              _id: "$category._id",
              name: "$category.name",
            },
          },
        },
      ])
      .toArray();

    const formattedProducts = products.map((item) => ({
      ...item,
      id: item._id.toString(),
      categoryId: item.categoryId?.toString() ?? null,
      supplierId: item.supplierId?.toString() ?? null,
      category: item.category?._id
        ? {
            id: item.category._id.toString(),
            name: item.category.name,
          }
        : null,
    }));

    return NextResponse.json(formattedProducts);
  } catch (error) {
    console.error("GET PRODUCTS ERROR:", error);

    return NextResponse.json(
      { message: "Failed to fetch products" },
      { status: 500 }
    );
  }
}

// CREATE PRODUCT - ADMIN ONLY
export async function POST(req: NextRequest) {
  try {
    const user = await getAuthUser();

    if (!user || user.role !== "ADMIN") {
      return NextResponse.json(
        { message: "Forbidden" },
        { status: 403 }
      );
    }

    const body = await req.json();

    const name = String(body.name ?? "").trim();
    const sku = String(body.sku ?? "").trim();
    const categoryId = String(body.categoryId ?? "");
    const unit = String(body.unit || "pcs").trim();

    const purchasePrice = Number(body.purchasePrice);
    const sellingPrice = Number(body.sellingPrice);
    const quantity = Number(body.quantity);
    const minStock = Number(body.minStock ?? 5);

    if (
      !name ||
      !sku ||
      !unit ||
      !ObjectId.isValid(categoryId)
    ) {
      return NextResponse.json(
        { message: "Please fill in all required fields" },
        { status: 400 }
      );
    }

    if (
      !Number.isFinite(purchasePrice) ||
      !Number.isFinite(sellingPrice) ||
      purchasePrice < 0 ||
      sellingPrice < 0 ||
      !Number.isInteger(quantity) ||
      quantity < 0 ||
      !Number.isInteger(minStock) ||
      minStock < 0
    ) {
      return NextResponse.json(
        { message: "Please provide valid prices and stock values" },
        { status: 400 }
      );
    }

    const db = await getDatabase();
    const products = db.collection("products");

    const category = await db.collection("categories").findOne({
      _id: new ObjectId(categoryId),
      isActive: true,
    });

    if (!category) {
      return NextResponse.json(
        { message: "Active category not found" },
        { status: 404 }
      );
    }

    const duplicate = await products.findOne({ sku });

    if (duplicate) {
      return NextResponse.json(
        { message: "SKU already exists" },
        { status: 409 }
      );
    }

    const now = new Date();
    const productId = new ObjectId();

    await products.insertOne({
      _id: productId,
      name,
      sku,
      description:
        typeof body.description === "string"
          ? body.description.trim() || null
          : null,
      image:
        typeof body.image === "string"
          ? body.image.trim() || null
          : null,
      purchasePrice: new Double(purchasePrice),
      sellingPrice: new Double(sellingPrice),
      quantity: new Int32(quantity),
      minStock: new Int32(minStock),
      unit,
      isActive: true,
      categoryId: new ObjectId(categoryId),
      createdAt: now,
      updatedAt: now,
    });

    await notifyAdmins(db, {
      title: "New Product Added",
      message: `A new product "${name}" (SKU: ${sku}) has been added.`,
      type: "PRODUCT",
    });

    if (quantity <= minStock) {
      await notifyAdmins(db, {
        title: "Low Stock Alert",
        message: `${name} has low stock. Current quantity: ${quantity}, minimum stock: ${minStock}.`,
        type: "LOW_STOCK",
      });
    }

    return NextResponse.json(
      {
        success: true,
        message: "Product created successfully",
        id: productId.toString(),
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("CREATE PRODUCT ERROR:");
    console.dir(error, { depth: null });

    return NextResponse.json(
      { message: "Failed to create product" },
      { status: 500 }
    );
  }
}
