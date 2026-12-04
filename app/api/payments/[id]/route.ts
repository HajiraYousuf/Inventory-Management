
import { NextRequest, NextResponse } from "next/server";
import { ObjectId, type Document } from "mongodb";
import { getDatabase } from "@/lib/mongodb";
import { getAuthUser, requireRole } from "@/lib/auth";
import { notifyAdmins, notifyUser } from "@/lib/notifications";

type Context = {
  params: Promise<{ id: string }>;
};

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

// GET SINGLE PAYMENT
export async function GET(
  _req: NextRequest,
  { params }: Context
) {
  try {
    const auth = await getAuthUser();

    if (!auth) {
      return NextResponse.json(
        { message: "Unauthorized" },
        { status: 401 }
      );
    }

    const { id } = await params;

    if (!ObjectId.isValid(id)) {
      return NextResponse.json(
        { message: "Invalid payment ID" },
        { status: 400 }
      );
    }

    const db = await getDatabase();

    const payment = await db.collection("payments").findOne({
      _id: new ObjectId(id),
    });

    if (!payment) {
      return NextResponse.json(
        { message: "Payment not found" },
        { status: 404 }
      );
    }

    if (
      auth.role !== "ADMIN" &&
      payment.recordedById?.toString() !== auth.userId
    ) {
      return NextResponse.json(
        { message: "Forbidden" },
        { status: 403 }
      );
    }

    return NextResponse.json({
      payment: {
        ...payment,
        id: payment._id.toString(),
        _id: undefined,
        saleId: payment.saleId?.toString() ?? null,
        purchaseId: payment.purchaseId?.toString() ?? null,
        recordedById:
          payment.recordedById?.toString() ?? null,
      },
    });
  } catch (error: unknown) {
    console.error("Payment GET error:", error);

    return NextResponse.json(
      { message: "Failed to get payment" },
      { status: 500 }
    );
  }
}

// UPDATE PAYMENT
export async function PUT(
  req: NextRequest,
  { params }: Context
) {
  try {
    const auth = await requireRole(["ADMIN"]);

    if (!auth) {
      return NextResponse.json(
        { message: "Forbidden" },
        { status: 403 }
      );
    }

    const { id } = await params;

    if (!ObjectId.isValid(id)) {
      return NextResponse.json(
        { message: "Invalid payment ID" },
        { status: 400 }
      );
    }

    const db = await getDatabase();
    const paymentId = new ObjectId(id);

    const existingPayment = await db
      .collection("payments")
      .findOne({ _id: paymentId });

    if (!existingPayment) {
      return NextResponse.json(
        { message: "Payment not found" },
        { status: 404 }
      );
    }

    const body: {
      status?: string;
      reference?: string | null;
      notes?: string | null;
    } = await req.json();

    const update: Record<string, unknown> = {};

    if (body.status !== undefined) {
      const allowed = [
        "PENDING",
        "COMPLETED",
        "FAILED",
        "CANCELLED",
      ];

      if (!allowed.includes(body.status)) {
        return NextResponse.json(
          { message: "Invalid payment status" },
          { status: 400 }
        );
      }

      update.status = body.status;
    }

    if (body.reference !== undefined) {
      update.reference = body.reference?.trim() || null;
    }

    if (body.notes !== undefined) {
      update.notes = body.notes?.trim() || null;
    }

    if (Object.keys(update).length === 0) {
      return NextResponse.json(
        { message: "No fields provided to update" },
        { status: 400 }
      );
    }

    const result = await db.collection("payments").updateOne(
      { _id: paymentId },
      { $set: update }
    );

    if (result.matchedCount === 0) {
      return NextResponse.json(
        { message: "Payment not found" },
        { status: 404 }
      );
    }

    // Send notifications only when the status actually changes.
    if (
      body.status !== undefined &&
      body.status !== existingPayment.status
    ) {
      const paymentNo = String(
        existingPayment.paymentNo ?? id
      );

      const amount = Number(existingPayment.amount ?? 0);

      await notifyAdmins(db, {
        title: "Payment Status Updated",
        message: `Payment ${paymentNo} status changed from ${existingPayment.status} to ${body.status}.`,
        type: "PAYMENT",
      });

      await notifyPaymentRecipient(
        db,
        existingPayment,
        "Payment Status Updated",
        `Your payment ${paymentNo} status has changed from ${existingPayment.status} to ${body.status}. Amount: $${amount.toFixed(2)}.`
      );
    }

    return NextResponse.json({
      message: "Payment updated successfully",
    });
  } catch (error: unknown) {
    console.error("Payment PUT error:", error);

    return NextResponse.json(
      { message: "Failed to update payment" },
      { status: 500 }
    );
  }
}

// PAYMENTS CANNOT BE DELETED
export async function DELETE() {
  return NextResponse.json(
    {
      message:
        "Payments cannot be deleted. Change the payment status instead.",
    },
    { status: 409 }
  );
}
