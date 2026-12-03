
import { NextRequest, NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getDatabase } from "@/lib/mongodb";
import { getAuthUser } from "@/lib/auth";

export async function GET() {
  try {
    const auth = await getAuthUser();
    if (!auth) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

    const db = await getDatabase();
    let filter = {};

    if (auth.role === "SUPPLIER") {
      const supplier = await db.collection("suppliers").findOne({
        userId: new ObjectId(auth.userId),
      });

      if (!supplier) return NextResponse.json([]);
      filter = { supplierId: supplier._id };
    } else if (auth.role !== "ADMIN") {
      return NextResponse.json({ message: "Forbidden" }, { status: 403 });
    }

    const purchases = await db.collection("purchases")
      .find(filter)
      .sort({ purchaseDate: -1 })
      .toArray();

    return NextResponse.json(purchases.map((item) => ({
      ...item,
      id: item._id.toString(),
      _id: undefined,
    })));
  } catch (error) {
    console.error(error);
    return NextResponse.json({ message: "Failed to fetch purchases" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await getAuthUser();
    if (!auth || auth.role !== "ADMIN") {
      return NextResponse.json({ message: "Forbidden" }, { status: 403 });
    }

    const body = await req.json();
    const supplierId = String(body.supplierId || "");
    const items = body.items;

    if (!ObjectId.isValid(supplierId) || !Array.isArray(items) || items.length === 0) {
      return NextResponse.json({ message: "Supplier and purchase items are required" }, { status: 400 });
    }

    const db = await getDatabase();

    const supplier = await db.collection("suppliers").findOne({
      _id: new ObjectId(supplierId),
    });

    if (!supplier) {
      return NextResponse.json({ message: "Supplier not found" }, { status: 404 });
    }

    const preparedItems: {
      productId: ObjectId;
      quantity: number;
      unitCost: number;
      subtotal: number;
      previousQty: number;
    }[] = [];

    for (const item of items) {
      const productId = String(item.productId || "");
      const quantity = Number(item.quantity);
      const unitCost = Number(item.unitCost);

      if (
        !ObjectId.isValid(productId) ||
        !Number.isInteger(quantity) || quantity <= 0 ||
        !Number.isFinite(unitCost) || unitCost < 0
      ) {
        return NextResponse.json({ message: "Invalid purchase item" }, { status: 400 });
      }

      const product = await db.collection("products").findOne({
        _id: new ObjectId(productId),
        isActive: true,
      });

      if (!product) {
        return NextResponse.json({ message: "Product not found or inactive" }, { status: 404 });
      }

      preparedItems.push({
        productId: product._id,
        quantity,
        unitCost,
        subtotal: quantity * unitCost,
        previousQty: product.quantity,
      });
    }

    const totalAmount = preparedItems.reduce((sum, item) => sum + item.subtotal, 0);
    const now = new Date();
    const purchaseId = new ObjectId();
    const purchaseNo = `PUR-${Date.now()}`;

    await db.collection("purchases").insertOne({
      _id: purchaseId,
      purchaseNo,
      supplierId: supplier._id,
      createdById: new ObjectId(auth.userId),
      totalAmount,
      status: "RECEIVED",
      paymentStatus: "UNPAID",
      notes: body.notes ? String(body.notes) : null,
      purchaseDate: body.purchaseDate ? new Date(body.purchaseDate) : now,
      createdAt: now,
      updatedAt: now,
    });

    for (const item of preparedItems) {
      const newQty = item.previousQty + item.quantity;

      await db.collection("purchase_items").insertOne({
        purchaseId,
        productId: item.productId,
        quantity: item.quantity,
        unitCost: item.unitCost,
        subtotal: item.subtotal,
      });

      await db.collection("products").updateOne(
        { _id: item.productId },
        { $set: { quantity: newQty, updatedAt: now, purchasePrice: item.unitCost } }
      );

      await db.collection("stock_movements").insertOne({
        productId: item.productId,
        userId: new ObjectId(auth.userId),
        type: "IN",
        quantity: item.quantity,
        previousQty: item.previousQty,
        newQty,
        reference: purchaseNo,
        notes: "Stock received from purchase",
        createdAt: now,
      });
    }

    return NextResponse.json({
      message: "Purchase created successfully",
      id: purchaseId.toString(),
      purchaseNo,
      totalAmount,
    }, { status: 201 });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ message: "Failed to create purchase" }, { status: 500 });
  }
}
