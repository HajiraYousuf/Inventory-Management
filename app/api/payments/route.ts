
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

      const sales = await db.collection("sales")
        .find({ clientId: client._id })
        .project({ _id: 1 })
        .toArray();

      filter = { saleId: { $in: sales.map((sale) => sale._id) } };
    } else if (auth.role === "SUPPLIER") {
      const supplier = await db.collection("suppliers").findOne({
        userId: new ObjectId(auth.userId),
      });
      if (!supplier) return NextResponse.json([]);

      const purchases = await db.collection("purchases")
        .find({ supplierId: supplier._id })
        .project({ _id: 1 })
        .toArray();

      filter = { purchaseId: { $in: purchases.map((purchase) => purchase._id) } };
    } else if (auth.role !== "ADMIN") {
      return NextResponse.json({ message: "Forbidden" }, { status: 403 });
    }

    const payments = await db.collection("payments")
      .find(filter)
      .sort({ paymentDate: -1 })
      .toArray();

    return NextResponse.json(payments.map((payment) => ({
      ...payment,
      id: payment._id.toString(),
      _id: undefined,
    })));
  } catch (error) {
    console.error(error);
    return NextResponse.json({ message: "Failed to fetch payments" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await getAuthUser();
    if (!auth || auth.role !== "ADMIN") {
      return NextResponse.json({ message: "Forbidden" }, { status: 403 });
    }

    const body = await req.json();
    const amount = Number(body.amount);
    const method = String(body.method || "").trim();
    const saleId = body.saleId ? String(body.saleId) : null;
    const purchaseId = body.purchaseId ? String(body.purchaseId) : null;

    if (
      !Number.isFinite(amount) || amount <= 0 || !method ||
      Boolean(saleId) === Boolean(purchaseId)
    ) {
      return NextResponse.json(
        { message: "Provide a valid amount, method, and exactly one saleId or purchaseId" },
        { status: 400 }
      );
    }

    if (
      (saleId && !ObjectId.isValid(saleId)) ||
      (purchaseId && !ObjectId.isValid(purchaseId))
    ) {
      return NextResponse.json({ message: "Invalid transaction ID" }, { status: 400 });
    }

    const db = await getDatabase();

    if (saleId) {
      const sale = await db.collection("sales").findOne({ _id: new ObjectId(saleId) });
      if (!sale) return NextResponse.json({ message: "Sale not found" }, { status: 404 });
    }

    if (purchaseId) {
      const purchase = await db.collection("purchases").findOne({ _id: new ObjectId(purchaseId) });
      if (!purchase) return NextResponse.json({ message: "Purchase not found" }, { status: 404 });
    }

    const now = new Date();
    const paymentNo = `PAY-${Date.now()}`;

    const result = await db.collection("payments").insertOne({
      paymentNo,
      saleId: saleId ? new ObjectId(saleId) : null,
      purchaseId: purchaseId ? new ObjectId(purchaseId) : null,
      recordedById: new ObjectId(auth.userId),
      amount,
      method,
      status: "COMPLETED",
      reference: body.reference ? String(body.reference) : null,
      notes: body.notes ? String(body.notes) : null,
      paymentDate: body.paymentDate ? new Date(body.paymentDate) : now,
      createdAt: now,
    });

    return NextResponse.json({
      message: "Payment recorded successfully",
      id: result.insertedId.toString(),
      paymentNo,
    }, { status: 201 });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ message: "Failed to record payment" }, { status: 500 });
  }
}
