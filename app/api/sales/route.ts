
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

    if (auth.role === "CLIENT") {
      const client = await db.collection("clients").findOne({
        userId: new ObjectId(auth.userId),
      });

      if (!client) return NextResponse.json([]);
      filter = { clientId: client._id };
    } else if (auth.role !== "ADMIN") {
      return NextResponse.json({ message: "Forbidden" }, { status: 403 });
    }

    const sales = await db.collection("sales")
      .find(filter)
      .sort({ saleDate: -1 })
      .toArray();

    return NextResponse.json(sales.map((item) => ({
      ...item,
      id: item._id.toString(),
      _id: undefined,
    })));
  } catch (error) {
    console.error(error);
    return NextResponse.json({ message: "Failed to fetch sales" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await getAuthUser();

    if (!auth || !["ADMIN", "CLIENT"].includes(auth.role)) {
      return NextResponse.json({ message: "Forbidden" }, { status: 403 });
    }

    const body = await req.json();
    const items = body.items;

    if (!Array.isArray(items) || items.length === 0) {
      return NextResponse.json({ message: "Sale items are required" }, { status: 400 });
    }

    const db = await getDatabase();
    let clientId: ObjectId | null = null;

    if (auth.role === "CLIENT") {
      const client = await db.collection("clients").findOne({
        userId: new ObjectId(auth.userId),
      });

      if (!client) {
        return NextResponse.json({ message: "Client profile not found" }, { status: 404 });
      }

      clientId = client._id;
    } else if (body.clientId) {
      if (!ObjectId.isValid(String(body.clientId))) {
        return NextResponse.json({ message: "Invalid client ID" }, { status: 400 });
      }

      clientId = new ObjectId(String(body.clientId));

      const client = await db.collection("clients").findOne({ _id: clientId });
      if (!client) return NextResponse.json({ message: "Client not found" }, { status: 404 });
    }

    const preparedItems: {
      productId: ObjectId;
      quantity: number;
      unitPrice: number;
      subtotal: number;
      previousQty: number;
    }[] = [];

    for (const item of items) {
      const productId = String(item.productId || "");
      const quantity = Number(item.quantity);

      if (!ObjectId.isValid(productId) || !Number.isInteger(quantity) || quantity <= 0) {
        return NextResponse.json({ message: "Invalid sale item" }, { status: 400 });
      }

      const product = await db.collection("products").findOne({
        _id: new ObjectId(productId),
        isActive: true,
      });

      if (!product) {
        return NextResponse.json({ message: "Product not found or inactive" }, { status: 404 });
      }

      if (product.quantity < quantity) {
        return NextResponse.json({
          message: `Insufficient stock for ${product.name}. Available: ${product.quantity}`,
        }, { status: 409 });
      }

      preparedItems.push({
        productId: product._id,
        quantity,
        unitPrice: product.sellingPrice,
        subtotal: product.sellingPrice * quantity,
        previousQty: product.quantity,
      });
    }

    const totalAmount = preparedItems.reduce((sum, item) => sum + item.subtotal, 0);
    const now = new Date();
    const saleId = new ObjectId();
    const saleNo = `SAL-${Date.now()}`;

    await db.collection("sales").insertOne({
      _id: saleId,
      saleNo,
      clientId,
      createdById: new ObjectId(auth.userId),
      saleType: auth.role === "CLIENT" ? "ONLINE" : "MANUAL",
      totalAmount,
      status: auth.role === "CLIENT" ? "PENDING" : "COMPLETED",
      paymentStatus: "UNPAID",
      notes: body.notes ? String(body.notes) : null,
      saleDate: now,
      createdAt: now,
      updatedAt: now,
    });

    for (const item of preparedItems) {
      const newQty = item.previousQty - item.quantity;

      const updateResult = await db.collection("products").updateOne(
        {
          _id: item.productId,
          quantity: { $gte: item.quantity },
        },
        { $set: { quantity: newQty, updatedAt: now } }
      );

      if (!updateResult.modifiedCount) {
        return NextResponse.json({
          message: "Stock changed while processing the sale. Please try again.",
        }, { status: 409 });
      }

      await db.collection("sale_items").insertOne({
        saleId,
        productId: item.productId,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        subtotal: item.subtotal,
      });

      await db.collection("stock_movements").insertOne({
        productId: item.productId,
        userId: new ObjectId(auth.userId),
        type: "OUT",
        quantity: item.quantity,
        previousQty: item.previousQty,
        newQty,
        reference: saleNo,
        notes: "Stock deducted from sale",
        createdAt: now,
      });
    }

    return NextResponse.json({
      message: "Sale created successfully",
      id: saleId.toString(),
      saleNo,
      totalAmount,
    }, { status: 201 });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ message: "Failed to create sale" }, { status: 500 });
  }
}
