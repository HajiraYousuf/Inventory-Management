
import { NextRequest, NextResponse } from "next/server";
import { ObjectId, Double, Int32 } from "mongodb";
import { getDatabase } from "@/lib/mongodb";
import { getAuthUser } from "@/lib/auth";
import { notifyAdmins, notifyUser } from "@/lib/notifications";

// GET ALL PRODUCTS
export async function GET(req: NextRequest) {
  try {
    const user = await getAuthUser();

    if (!user) {
      return NextResponse.json(
        { message: "Unauthorized" },
        { status: 401 }
      );
    }

    const search = req.nextUrl.searchParams.get("search")?.trim();

    const db = await getDatabase();

    const filter = search
      ? {
          $or: [
            { name: { $regex: search, $options: "i" } },
            { sku: { $regex: search, $options: "i" } },
          ],
        }
      : {};

    const products = await db
      .collection("products")
      .find(filter)
      .sort({ createdAt: -1 })
      .toArray();

    const formattedProducts = products.map((item) => {
      const { _id, ...rest } = item;

      return {
        ...rest,
        id: _id.toString(),
      };
    });

    return NextResponse.json(formattedProducts);
  } catch (error) {
    console.error("GET PRODUCTS ERROR:", error);

    return NextResponse.json(
      { message: "Failed to fetch products" },
      { status: 500 }
    );
  }
}

// CREATE PRODUCT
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

    // Validate required fields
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

    // Validate prices and stock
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

    // Check category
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

    // Check duplicate SKU
    const duplicate = await products.findOne({ sku });

    if (duplicate) {
      return NextResponse.json(
        { message: "SKU already exists" },
        { status: 409 }
      );
    }

    // Check supplier
    let supplierObjectId: ObjectId | null = null;

    if (body.supplierId) {
      const supplierId = String(body.supplierId);

      if (!ObjectId.isValid(supplierId)) {
        return NextResponse.json(
          { message: "Invalid supplier ID" },
          { status: 400 }
        );
      }

      supplierObjectId = new ObjectId(supplierId);

      const supplier = await db.collection("suppliers").findOne({
        _id: supplierObjectId,
      });

      if (!supplier) {
        return NextResponse.json(
          { message: "Supplier not found" },
          { status: 404 }
        );
      }
    }

    const now = new Date();
    const productId = new ObjectId();

    // Insert product using correct BSON types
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
      supplierId: supplierObjectId,

      createdAt: now,
      updatedAt: now,
    });

    // Notify admins
    await notifyAdmins(db, {
      title: "New Product Added",
      message: `A new product "${name}" (SKU: ${sku}) has been added.`,
      type: "PRODUCT",
    });

    // Notify assigned supplier
    if (supplierObjectId) {
      const supplier = await db.collection("suppliers").findOne({
        _id: supplierObjectId,
      });

      if (supplier?.userId instanceof ObjectId) {
        await notifyUser(db, supplier.userId, {
          title: "New Product Assigned",
          message: `The product "${name}" has been assigned to you as a supplier.`,
          type: "PRODUCT",
        });
      }
    }

    // Low stock notification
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
