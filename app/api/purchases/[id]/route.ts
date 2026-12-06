
import { NextRequest, NextResponse } from "next/server";
import {
  ObjectId,
  type Document,
} from "mongodb";
import { getDatabase } from "@/lib/mongodb";
import { getAuthUser } from "@/lib/auth";

type Context = {
  params: Promise<{ id: string }>;
};

type AuthData = {
  role?: string;
  id?: string;
  _id?: string;
  userId?: string;
  sub?: string;
};

type PurchaseUpdateBody = {
  status?: string;
  notes?: string;
};

type PurchaseItemDocument = Document & {
  _id: ObjectId;
  purchaseId: ObjectId;
  productId: ObjectId;
  quantity: number;
  unitCost: number;
  subtotal: number;
};

type ProductDocument = Document & {
  _id: ObjectId;
  name?: string;
  sku?: string;
};

function getPaymentStatus(
  totalAmount: number,
  paidAmount: number
): "UNPAID" | "PARTIAL" | "PAID" {
  if (paidAmount <= 0) {
    return "UNPAID";
  }

  if (paidAmount >= totalAmount) {
    return "PAID";
  }

  return "PARTIAL";
}

// GET PURCHASE DETAILS
export async function GET(
  _req: NextRequest,
  { params }: Context
) {
  try {
    const auth = (await getAuthUser()) as AuthData | null;

    if (!auth) {
      return NextResponse.json(
        { message: "Unauthorized" },
        { status: 401 }
      );
    }

    const { id } = await params;

    if (!ObjectId.isValid(id)) {
      return NextResponse.json(
        { message: "Invalid purchase ID" },
        { status: 400 }
      );
    }

    const db = await getDatabase();
    const purchaseId = new ObjectId(id);

    const purchase = await db.collection("purchases").findOne({
      _id: purchaseId,
    });

    if (!purchase) {
      return NextResponse.json(
        { message: "Purchase not found" },
        { status: 404 }
      );
    }

    // Supplier can only view their own purchase.
    if (auth.role === "SUPPLIER") {
      const userId = [
        auth.id,
        auth._id,
        auth.userId,
        auth.sub,
      ].find(
        (value) =>
          typeof value === "string" &&
          ObjectId.isValid(value)
      );

      if (!userId) {
        return NextResponse.json(
          { message: "Supplier account ID could not be resolved" },
          { status: 400 }
        );
      }

      const supplier = await db.collection("suppliers").findOne({
        userId: new ObjectId(userId),
      });

      if (
        !supplier ||
        supplier._id.toString() !==
          purchase.supplierId.toString()
      ) {
        return NextResponse.json(
          { message: "Forbidden" },
          { status: 403 }
        );
      }
    } else if (auth.role !== "ADMIN") {
      return NextResponse.json(
        { message: "Forbidden" },
        { status: 403 }
      );
    }

    const [items, payments, supplier] = await Promise.all([
      db
        .collection<PurchaseItemDocument>("purchase_items")
        .find({ purchaseId })
        .toArray(),

      db
        .collection("payments")
        .find({ purchaseId })
        .sort({ paymentDate: -1 })
        .toArray(),

      db.collection("suppliers").findOne({
        _id: purchase.supplierId,
      }),
    ]);

    // Get supplier user information.
    let supplierWithUser: Document | null = supplier;

    if (supplier?.userId) {
      const user = await db.collection("users").findOne(
        { _id: supplier.userId },
        {
          projection: {
            fullName: 1,
            email: 1,
          },
        }
      );

      supplierWithUser = {
        ...supplier,
        id: supplier._id.toString(),
        _id: supplier._id.toString(),
        user: user
          ? {
              fullName: user.fullName,
              email: user.email,
            }
          : null,
      };
    } else if (supplier) {
      supplierWithUser = {
        ...supplier,
        id: supplier._id.toString(),
        _id: supplier._id.toString(),
      };
    }

    // Get product information.
    const productIds = [
      ...new Set(
        items.map((item) => item.productId.toString())
      ),
    ].map((productId) => new ObjectId(productId));

    const products = await db
      .collection<ProductDocument>("products")
      .find({
        _id: { $in: productIds },
      })
      .project({
        name: 1,
        sku: 1,
      })
      .toArray();

    const formattedItems = items.map((item) => {
      const product = products.find(
        (p) =>
          p._id.toString() === item.productId.toString()
      );

      return {
        ...item,
        id: item._id.toString(),
        _id: item._id.toString(),
        purchaseId: item.purchaseId.toString(),
        productId: item.productId.toString(),
        productName: product?.name ?? "Unknown product",
        productSku: product?.sku ?? "",
      };
    });

    // Only completed payments count toward the paid amount.
    const completedPayments = payments.filter(
      (payment) => payment.status === "COMPLETED"
    );

    const totalAmount = Number(purchase.totalAmount ?? 0);

    const paidAmount = Number(
      completedPayments
        .reduce(
          (sum, payment) =>
            sum + Number(payment.amount ?? 0),
          0
        )
        .toFixed(2)
    );

    const remainingAmount = Number(
      Math.max(0, totalAmount - paidAmount).toFixed(2)
    );

    const paymentStatus = getPaymentStatus(
      totalAmount,
      paidAmount
    );

    const formattedPayments = payments.map((payment) => ({
      ...payment,
      id: payment._id.toString(),
      _id: payment._id.toString(),
      purchaseId: payment.purchaseId?.toString() ?? null,
      saleId: payment.saleId?.toString() ?? null,
      recordedById:
        payment.recordedById?.toString() ?? null,
      amount: Number(payment.amount ?? 0),
    }));

    return NextResponse.json({
      purchase: {
        ...purchase,
        id: purchase._id.toString(),
        _id: purchase._id.toString(),
        supplierId: purchase.supplierId.toString(),
        createdById: purchase.createdById.toString(),
        totalAmount,
        paidAmount,
        remainingAmount,
        paymentStatus,
      },
      items: formattedItems,
      payments: formattedPayments,
      supplier: supplierWithUser,
    });
  } catch (error: unknown) {
    console.error("GET PURCHASE DETAILS ERROR:", error);

    return NextResponse.json(
      {
        message: "Failed to get purchase",
        error:
          error instanceof Error
            ? error.message
            : "Unknown error",
      },
      { status: 500 }
    );
  }
}

// UPDATE PURCHASE
export async function PUT(
  req: NextRequest,
  { params }: Context
) {
  try {
    const auth = (await getAuthUser()) as AuthData | null;

    if (!auth) {
      return NextResponse.json(
        { message: "Unauthorized" },
        { status: 401 }
      );
    }

    if (auth.role !== "ADMIN") {
      return NextResponse.json(
        { message: "Forbidden" },
        { status: 403 }
      );
    }

    const { id } = await params;

    if (!ObjectId.isValid(id)) {
      return NextResponse.json(
        { message: "Invalid purchase ID" },
        { status: 400 }
      );
    }

    const body = (await req.json()) as PurchaseUpdateBody;

    const db = await getDatabase();
    const purchaseId = new ObjectId(id);

    const existing = await db.collection("purchases").findOne({
      _id: purchaseId,
    });

    if (!existing) {
      return NextResponse.json(
        { message: "Purchase not found" },
        { status: 404 }
      );
    }

    const update: Document = {
      updatedAt: new Date(),
    };

    // Update purchase status.
    if (body.status !== undefined) {
      const status = body.status.toUpperCase();

      const allowedStatuses = [
        "PENDING",
        "RECEIVED",
        "CANCELLED",
      ];

      if (!allowedStatuses.includes(status)) {
        return NextResponse.json(
          { message: "Invalid purchase status" },
          { status: 400 }
        );
      }

      update.status = status;
    }

    // Update notes.
    if (body.notes !== undefined) {
      const cleanNotes = body.notes.trim();
      update.notes = cleanNotes || null;
    }

    await db.collection("purchases").updateOne(
      { _id: purchaseId },
      { $set: update }
    );

    const updatedPurchase = await db
      .collection("purchases")
      .findOne({ _id: purchaseId });

    if (!updatedPurchase) {
      return NextResponse.json(
        { message: "Updated purchase could not be found" },
        { status: 404 }
      );
    }

    // Calculate payment information from actual payment records.
    const completedPayments = await db
      .collection("payments")
      .find({
        purchaseId,
        status: "COMPLETED",
      })
      .toArray();

    const totalAmount = Number(
      updatedPurchase.totalAmount ?? 0
    );

    const paidAmount = Number(
      completedPayments
        .reduce(
          (sum, payment) =>
            sum + Number(payment.amount ?? 0),
          0
        )
        .toFixed(2)
    );

    const remainingAmount = Number(
      Math.max(0, totalAmount - paidAmount).toFixed(2)
    );

    const paymentStatus = getPaymentStatus(
      totalAmount,
      paidAmount
    );

    return NextResponse.json({
      message: "Purchase updated successfully",
      purchase: {
        ...updatedPurchase,
        id: updatedPurchase._id.toString(),
        _id: updatedPurchase._id.toString(),
        supplierId: updatedPurchase.supplierId.toString(),
        createdById: updatedPurchase.createdById.toString(),
        totalAmount,
        paidAmount,
        remainingAmount,
        paymentStatus,
      },
    });
  } catch (error: unknown) {
    console.error("UPDATE PURCHASE ERROR:", error);

    return NextResponse.json(
      {
        message: "Failed to update purchase",
        error:
          error instanceof Error
            ? error.message
            : "Unknown error",
      },
      { status: 500 }
    );
  }
}

// DELETE PURCHASE
export async function DELETE() {
  return NextResponse.json(
    {
      message:
        "Purchases cannot be deleted because they affect stock and financial history.",
    },
    { status: 409 }
  );
}
