
import { NextRequest, NextResponse } from "next/server";
import { ObjectId, Double, type Document } from "mongodb";
import { getDatabase } from "@/lib/mongodb";
import { getAuthUser } from "@/lib/auth";
import { notifyAdmins, notifyUser } from "@/lib/notifications";

function toObjectId(value: unknown): ObjectId | null {
  if (value instanceof ObjectId) return value;

  if (typeof value === "string" && ObjectId.isValid(value)) {
    return new ObjectId(value);
  }

  return null;
}

function getPaymentStatus(paid: number, total: number) {
  if (total > 0 && paid >= total) return "PAID";
  if (paid > 0) return "PARTIAL";
  return "UNPAID";
}

async function getCompletedPaymentsTotal(
  db: Awaited<ReturnType<typeof getDatabase>>,
  field: "saleId" | "purchaseId",
  id: ObjectId
): Promise<number> {
  const result = await db.collection("payments").aggregate([
    {
      $match: {
        [field]: id,
        status: "COMPLETED",
      },
    },
    {
      $group: {
        _id: null,
        totalPaid: { $sum: "$amount" },
      },
    },
  ]).toArray();

  return Number(result[0]?.totalPaid ?? 0);
}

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

      const client = await db.collection("clients").findOne({ userId });

      if (!client) return NextResponse.json([]);

      const sales = await db.collection("sales")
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

      const supplier = await db.collection("suppliers").findOne({ userId });

      if (!supplier) return NextResponse.json([]);

      const purchases = await db.collection("purchases")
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

    const payments = await db.collection("payments")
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
        amount: Number(payment.amount ?? 0),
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
  let db: Awaited<ReturnType<typeof getDatabase>> | null = null;

  let updatedSaleId: ObjectId | null = null;
  let updatedPurchaseId: ObjectId | null = null;

  let amountToRollback = 0;
  let oldPaidAmount = 0;
  let totalAmount = 0;

  let transactionType: "SALE" | "PURCHASE" | null = null;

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
    const amountInCents = Math.round(amount * 100);
    const normalizedAmount = amountInCents / 100;

    const method = body.method?.trim() ?? "";
    const saleIdString = body.saleId?.trim() || null;
    const purchaseIdString = body.purchaseId?.trim() || null;

    const allowedMethods = [
      "CASH",
      "BANK_TRANSFER",
      "MOBILE_MONEY",
      "CARD",
    ];

    if (
      !Number.isFinite(amount) ||
      amountInCents <= 0 ||
      !method ||
      !allowedMethods.includes(method) ||
      Boolean(saleIdString) === Boolean(purchaseIdString)
    ) {
      return NextResponse.json(
        {
          message:
            "Provide a valid amount, payment method, and exactly one saleId or purchaseId.",
        },
        { status: 400 }
      );
    }

    if (
      (saleIdString && !ObjectId.isValid(saleIdString)) ||
      (purchaseIdString && !ObjectId.isValid(purchaseIdString))
    ) {
      return NextResponse.json(
        { message: "Invalid transaction ID" },
        { status: 400 }
      );
    }

    db = await getDatabase();

    const now = new Date();
    const paymentDate = body.paymentDate
      ? new Date(body.paymentDate)
      : now;

    if (Number.isNaN(paymentDate.getTime())) {
      return NextResponse.json(
        { message: "Invalid payment date" },
        { status: 400 }
      );
    }

    const paymentNo = `PAY-${Date.now()}`;

    let saleId: ObjectId | null = null;
    let purchaseId: ObjectId | null = null;

    let updatedTransaction: Document | null = null;

    // SALE PAYMENT
    if (saleIdString) {
      transactionType = "SALE";
      saleId = new ObjectId(saleIdString);

      const sale = await db.collection("sales").findOne({
        _id: saleId,
      });

      if (!sale) {
        return NextResponse.json(
          { message: "Sale not found" },
          { status: 404 }
        );
      }

      if (sale.status === "CANCELLED") {
        return NextResponse.json(
          { message: "Cannot record payment for a cancelled sale" },
          { status: 409 }
        );
      }

      totalAmount = Number(sale.totalAmount ?? 0);

      if (!Number.isFinite(totalAmount) || totalAmount <= 0) {
        return NextResponse.json(
          { message: "Sale has an invalid total amount" },
          { status: 400 }
        );
      }

      oldPaidAmount = await getCompletedPaymentsTotal(
        db,
        "saleId",
        saleId
      );

      const remaining = Number(
        Math.max(0, totalAmount - oldPaidAmount).toFixed(2)
      );

      if (remaining <= 0) {
        return NextResponse.json(
          { message: "This sale is already fully paid" },
          { status: 409 }
        );
      }

      if (normalizedAmount > remaining) {
        return NextResponse.json(
          {
            message: `Payment exceeds remaining balance. Remaining balance: $${remaining.toFixed(2)}`,
            remainingBalance: remaining,
          },
          { status: 400 }
        );
      }

      await db.collection("sales").updateOne(
        {
          _id: saleId,
          paidAmount: { $exists: false },
        },
        {
          $set: {
            paidAmount: new Double(oldPaidAmount),
            updatedAt: now,
          },
        }
      );

      const currentSale = await db.collection("sales").findOne({
        _id: saleId,
      });

      if (!currentSale) {
        return NextResponse.json(
          { message: "Sale not found" },
          { status: 404 }
        );
      }

      const currentPaid = Number(
        currentSale.paidAmount ?? oldPaidAmount
      );

      if (Math.abs(currentPaid - oldPaidAmount) > 0.001) {
        await db.collection("sales").updateOne(
          {
            _id: saleId,
            paidAmount: currentSale.paidAmount,
          },
          {
            $set: {
              paidAmount: new Double(oldPaidAmount),
              updatedAt: now,
            },
          }
        );
      }

      const newPaidAmount = Number(
        (oldPaidAmount + normalizedAmount).toFixed(2)
      );

      const updateResult = await db.collection("sales").updateOne(
        {
          _id: saleId,
          status: { $ne: "CANCELLED" },
          $expr: {
            $lte: [
              {
                $add: [
                  { $ifNull: ["$paidAmount", 0] },
                  normalizedAmount,
                ],
              },
              "$totalAmount",
            ],
          },
        },
        {
          $inc: {
            paidAmount: new Double(normalizedAmount),
          },
          $set: {
            paymentStatus: getPaymentStatus(
              newPaidAmount,
              totalAmount
            ),
            updatedAt: now,
          },
        }
      );

      if (updateResult.modifiedCount !== 1) {
        return NextResponse.json(
          {
            message:
              "Payment could not be recorded because the remaining balance changed. Refresh and try again.",
          },
          { status: 409 }
        );
      }

      updatedSaleId = saleId;
      amountToRollback = normalizedAmount;
    }

    // PURCHASE PAYMENT
    if (purchaseIdString) {
      transactionType = "PURCHASE";
      purchaseId = new ObjectId(purchaseIdString);

      const purchase = await db.collection("purchases").findOne({
        _id: purchaseId,
      });

      if (!purchase) {
        return NextResponse.json(
          { message: "Purchase not found" },
          { status: 404 }
        );
      }

      if (purchase.status === "CANCELLED") {
        return NextResponse.json(
          { message: "Cannot record payment for a cancelled purchase" },
          { status: 409 }
        );
      }

      totalAmount = Number(purchase.totalAmount ?? 0);

      if (!Number.isFinite(totalAmount) || totalAmount <= 0) {
        return NextResponse.json(
          { message: "Purchase has an invalid total amount" },
          { status: 400 }
        );
      }

      // Calculate the real amount paid from completed payment records.
      oldPaidAmount = await getCompletedPaymentsTotal(
        db,
        "purchaseId",
        purchaseId
      );

      const remaining = Number(
        Math.max(0, totalAmount - oldPaidAmount).toFixed(2)
      );

      if (remaining <= 0) {
        return NextResponse.json(
          { message: "This purchase is already fully paid" },
          { status: 409 }
        );
      }

      if (normalizedAmount > remaining) {
        return NextResponse.json(
          {
            message: `Payment exceeds remaining balance. Remaining balance: $${remaining.toFixed(2)}`,
            remainingBalance: remaining,
          },
          { status: 400 }
        );
      }

      // Initialize older purchase documents.
      await db.collection("purchases").updateOne(
        {
          _id: purchaseId,
          paidAmount: { $exists: false },
        },
        {
          $set: {
            paidAmount: new Double(oldPaidAmount),
            updatedAt: now,
          },
        }
      );

      const currentPurchase = await db.collection("purchases").findOne({
        _id: purchaseId,
      });

      if (!currentPurchase) {
        return NextResponse.json(
          { message: "Purchase not found" },
          { status: 404 }
        );
      }

      const currentPaid = Number(
        currentPurchase.paidAmount ?? oldPaidAmount
      );

      if (Math.abs(currentPaid - oldPaidAmount) > 0.001) {
        await db.collection("purchases").updateOne(
          {
            _id: purchaseId,
            paidAmount: currentPurchase.paidAmount,
          },
          {
            $set: {
              paidAmount: new Double(oldPaidAmount),
              updatedAt: now,
            },
          }
        );
      }

      const newPaidAmount = Number(
        (oldPaidAmount + normalizedAmount).toFixed(2)
      );

      // Update Purchase balance and payment status.
      const updateResult = await db.collection("purchases").updateOne(
        {
          _id: purchaseId,
          status: { $ne: "CANCELLED" },
          $expr: {
            $lte: [
              {
                $add: [
                  { $ifNull: ["$paidAmount", 0] },
                  normalizedAmount,
                ],
              },
              "$totalAmount",
            ],
          },
        },
        {
          $inc: {
            paidAmount: new Double(normalizedAmount),
          },
          $set: {
            paymentStatus: getPaymentStatus(
              newPaidAmount,
              totalAmount
            ),
            updatedAt: now,
          },
        }
      );

      if (updateResult.modifiedCount !== 1) {
        return NextResponse.json(
          {
            message:
              "Payment could not be recorded because the remaining balance changed. Refresh and try again.",
          },
          { status: 409 }
        );
      }

      updatedPurchaseId = purchaseId;
      amountToRollback = normalizedAmount;
    }

    const paymentDocument = {
      _id: new ObjectId(),
      paymentNo,
      saleId,
      purchaseId,
      recordedById: adminId,
      amount: new Double(normalizedAmount),
      method,
      status: "COMPLETED",
      reference: body.reference?.trim() || null,
      notes: body.notes?.trim() || null,
      paymentDate,
      createdAt: now,
    };

    let insertedPaymentId: ObjectId;

    try {
      const result = await db.collection("payments").insertOne(
        paymentDocument
      );

      insertedPaymentId = result.insertedId;
    } catch (insertError: unknown) {
      // Restore transaction balance if payment record fails to save.
      if (updatedSaleId && transactionType === "SALE") {
        await db.collection("sales").updateOne(
          { _id: updatedSaleId },
          {
            $inc: {
              paidAmount: new Double(-amountToRollback),
            },
            $set: {
              paymentStatus: getPaymentStatus(
                oldPaidAmount,
                totalAmount
              ),
              updatedAt: new Date(),
            },
          }
        );
      }

      if (updatedPurchaseId && transactionType === "PURCHASE") {
        await db.collection("purchases").updateOne(
          { _id: updatedPurchaseId },
          {
            $inc: {
              paidAmount: new Double(-amountToRollback),
            },
            $set: {
              paymentStatus: getPaymentStatus(
                oldPaidAmount,
                totalAmount
              ),
              updatedAt: new Date(),
            },
          }
        );
      }

      throw insertError;
    }

    // Notifications must not invalidate a saved payment.
    try {
      await notifyAdmins(db, {
        title: "New Payment Recorded",
        message: `Payment ${paymentNo} has been recorded. Amount: $${normalizedAmount.toFixed(2)}.`,
        type: "PAYMENT",
      });

      await notifyPaymentRecipient(
        db,
        paymentDocument,
        "Payment Received",
        `A payment of $${normalizedAmount.toFixed(2)} has been recorded for your transaction. Payment number: ${paymentNo}.`
      );
    } catch (notificationError: unknown) {
      console.error(
        "PAYMENT NOTIFICATION ERROR:",
        notificationError
      );
    }

    if (saleId) {
      updatedTransaction = await db.collection("sales").findOne({
        _id: saleId,
      });
    }

    if (purchaseId) {
      updatedTransaction = await db.collection("purchases").findOne({
        _id: purchaseId,
      });
    }

    const paidAmount = Number(
      updatedTransaction?.paidAmount ?? 0
    );

    const remainingBalance = Number(
      Math.max(
        0,
        totalAmount - paidAmount
      ).toFixed(2)
    );

    return NextResponse.json(
      {
        message: "Payment recorded successfully",
        id: insertedPaymentId.toString(),
        paymentNo,
        amount: normalizedAmount,
        saleId: saleId?.toString() ?? null,
        purchaseId: purchaseId?.toString() ?? null,
        paidAmount,
        remainingBalance,
        paymentStatus: updatedTransaction?.paymentStatus ?? null,
      },
      { status: 201 }
    );
  } catch (error: unknown) {
    console.error("Payment POST error:", error);

    return NextResponse.json(
      {
        message:
          error instanceof Error
            ? error.message
            : "Failed to record payment",
      },
      { status: 500 }
    );
  }
}
