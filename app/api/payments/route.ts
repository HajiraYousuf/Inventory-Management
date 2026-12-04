
import { NextRequest, NextResponse } from "next/server";
import {
  ObjectId,
  Double,
  type Document,
} from "mongodb";
import { getDatabase } from "@/lib/mongodb";
import { getAuthUser } from "@/lib/auth";
import { notifyAdmins, notifyUser } from "@/lib/notifications";

function toObjectId(value: unknown): ObjectId | null {
  if (value instanceof ObjectId) return value;

  if (
    typeof value === "string" &&
    ObjectId.isValid(value)
  ) {
    return new ObjectId(value);
  }

  return null;
}

// Notify the client or supplier connected to a payment.
async function notifyPaymentRecipient(
  db: Awaited<ReturnType<typeof getDatabase>>,
  payment: Document,
  title: string,
  message: string
) {
  let relatedUserId: ObjectId | null = null;

  if (payment.saleId) {
    const sale = await db.collection("sales").findOne({
      _id: payment.saleId,
    });

    if (sale?.clientId) {
      const client = await db.collection("clients").findOne({
        _id: sale.clientId,
      });

      relatedUserId = toObjectId(client?.userId);
    }
  }

  if (payment.purchaseId) {
    const purchase = await db.collection("purchases").findOne({
      _id: payment.purchaseId,
    });

    if (purchase?.supplierId) {
      const supplier = await db.collection("suppliers").findOne({
        _id: purchase.supplierId,
      });

      relatedUserId = toObjectId(supplier?.userId);
    }
  }

  if (relatedUserId) {
    await notifyUser(db, relatedUserId, {
      title,
      message,
      type: "PAYMENT",
    });
  }
}

// GET PAYMENTS
export async function GET() {
  try {
    const auth = await getAuthUser();

    if (!auth) {
      return NextResponse.json(
        { message: "Unauthorized" },
        { status: 401 }
      );
    }

    const db = await getDatabase();
    const filter: Document = {};

    if (auth.role === "CLIENT") {
      const userId = toObjectId(auth.userId);

      if (!userId) {
        return NextResponse.json(
          { message: "Invalid user ID" },
          { status: 400 }
        );
      }

      const client = await db.collection("clients").findOne({
        userId,
      });

      if (!client) {
        return NextResponse.json([]);
      }

      const sales = await db
        .collection("sales")
        .find({ clientId: client._id })
        .project({ _id: 1 })
        .toArray();

      filter.saleId = {
        $in: sales.map((sale) => sale._id),
      };
    } else if (auth.role === "SUPPLIER") {
      const userId = toObjectId(auth.userId);

      if (!userId) {
        return NextResponse.json(
          { message: "Invalid user ID" },
          { status: 400 }
        );
      }

      const supplier = await db.collection("suppliers").findOne({
        userId,
      });

      if (!supplier) {
        return NextResponse.json([]);
      }

      const purchases = await db
        .collection("purchases")
        .find({ supplierId: supplier._id })
        .project({ _id: 1 })
        .toArray();

      filter.purchaseId = {
        $in: purchases.map((purchase) => purchase._id),
      };
    } else if (auth.role !== "ADMIN") {
      return NextResponse.json(
        { message: "Forbidden" },
        { status: 403 }
      );
    }

    const payments = await db
      .collection("payments")
      .find(filter)
      .sort({ paymentDate: -1 })
      .toArray();

    return NextResponse.json(
      payments.map((payment) => ({
        id: payment._id.toString(),
        paymentNo: payment.paymentNo,
        saleId: payment.saleId?.toString() ?? null,
        purchaseId: payment.purchaseId?.toString() ?? null,
        recordedById: payment.recordedById?.toString() ?? null,
        amount: Number(payment.amount),
        method: payment.method,
        status: payment.status,
        reference: payment.reference ?? null,
        notes: payment.notes ?? null,
        paymentDate: payment.paymentDate,
        createdAt: payment.createdAt,
      }))
    );
  } catch (error: unknown) {
    console.error("Payments GET error:", error);

    return NextResponse.json(
      { message: "Failed to fetch payments" },
      { status: 500 }
    );
  }
}

// CREATE PAYMENT
export async function POST(req: NextRequest) {
  try {
    const auth = await getAuthUser();

    if (!auth || auth.role !== "ADMIN") {
      return NextResponse.json(
        { message: "Forbidden" },
        { status: 403 }
      );
    }

    const adminId = toObjectId(auth.userId);

    if (!adminId) {
      return NextResponse.json(
        { message: "Invalid user ID" },
        { status: 400 }
      );
    }

    const body: {
      amount?: number | string;
      method?: string;
      saleId?: string;
      purchaseId?: string;
      reference?: string;
      notes?: string;
      paymentDate?: string;
    } = await req.json();

    const amount = Number(body.amount);
    const method = body.method?.trim() ?? "";
    const saleId = body.saleId?.trim() || null;
    const purchaseId = body.purchaseId?.trim() || null;

    if (
      !Number.isFinite(amount) ||
      amount <= 0 ||
      !method ||
      Boolean(saleId) === Boolean(purchaseId)
    ) {
      return NextResponse.json(
        {
          message:
            "Provide a valid amount, method, and exactly one saleId or purchaseId",
        },
        { status: 400 }
      );
    }

    if (
      (saleId && !ObjectId.isValid(saleId)) ||
      (purchaseId && !ObjectId.isValid(purchaseId))
    ) {
      return NextResponse.json(
        { message: "Invalid transaction ID" },
        { status: 400 }
      );
    }

    const db = await getDatabase();

    let relatedTransaction: Document | null = null;

    if (saleId) {
      relatedTransaction = await db.collection("sales").findOne({
        _id: new ObjectId(saleId),
      });

      if (!relatedTransaction) {
        return NextResponse.json(
          { message: "Sale not found" },
          { status: 404 }
        );
      }
    }

    if (purchaseId) {
      relatedTransaction = await db.collection("purchases").findOne({
        _id: new ObjectId(purchaseId),
      });

      if (!relatedTransaction) {
        return NextResponse.json(
          { message: "Purchase not found" },
          { status: 404 }
        );
      }
    }

    const now = new Date();
    const paymentNo = `PAY-${Date.now()}`;

    const paymentDate = body.paymentDate
      ? new Date(body.paymentDate)
      : now;

    if (Number.isNaN(paymentDate.getTime())) {
      return NextResponse.json(
        { message: "Invalid payment date" },
        { status: 400 }
      );
    }

    const paymentDocument = {
      paymentNo,
      saleId: saleId ? new ObjectId(saleId) : null,
      purchaseId: purchaseId ? new ObjectId(purchaseId) : null,
      recordedById: adminId,
      amount: new Double(amount),
      method,
      status: "COMPLETED",
      reference: body.reference?.trim() || null,
      notes: body.notes?.trim() || null,
      paymentDate,
      createdAt: now,
    };

    const result = await db
      .collection("payments")
      .insertOne(paymentDocument);

    // Notify admins after payment has been saved.
    await notifyAdmins(db, {
      title: "New Payment Recorded",
      message: `Payment ${paymentNo} has been recorded. Amount: $${amount.toFixed(2)}.`,
      type: "PAYMENT",
    });

    // Notify the related client or supplier.
    await notifyPaymentRecipient(
      db,
      paymentDocument,
      "Payment Received",
      `A payment of $${amount.toFixed(2)} has been recorded for your transaction. Payment number: ${paymentNo}.`
    );

    return NextResponse.json(
      {
        message: "Payment recorded successfully",
        id: result.insertedId.toString(),
        paymentNo,
      },
      { status: 201 }
    );
  } catch (error: unknown) {
    console.error("Payment POST error:", error);

    return NextResponse.json(
      { message: "Failed to record payment" },
      { status: 500 }
    );
  }
}
