
import { NextRequest, NextResponse } from "next/server";
import { ObjectId, type Document } from "mongodb";
import { getDatabase } from "@/lib/mongodb";
import { getAuthUser } from "@/lib/auth";

type Context = {
  params: Promise<{ id: string }>;
};

type AuthData = {
  id?: string;
  _id?: string;
  userId?: string;
  sub?: string;
  email?: string;
  role?: string;
};

type SaleUpdateBody = {
  status?: string;
  notes?: string;
};

function getAuthId(auth: AuthData): string | null {
  return [
    auth.id,
    auth._id,
    auth.userId,
    auth.sub,
  ].find(
    (value) =>
      typeof value === "string" && ObjectId.isValid(value)
  ) ?? null;
}

function getPaymentStatus(paid: number, total: number) {
  if (total > 0 && paid >= total) return "PAID";
  if (paid > 0) return "PARTIAL";
  return "UNPAID";
}

// GET SALE DETAILS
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
        { message: "Invalid sale ID" },
        { status: 400 }
      );
    }

    const db = await getDatabase();
    const saleId = new ObjectId(id);

    const sale = await db.collection("sales").findOne({
      _id: saleId,
    });

    if (!sale) {
      return NextResponse.json(
        { message: "Sale not found" },
        { status: 404 }
      );
    }

    if (auth.role === "CLIENT") {
      const userId = getAuthId(auth);

      if (!userId) {
        return NextResponse.json(
          { message: "Client account ID could not be resolved" },
          { status: 400 }
        );
      }

      const client = await db.collection("clients").findOne({
        userId: new ObjectId(userId),
      });

      if (
        !client ||
        !sale.clientId ||
        sale.clientId.toString() !== client._id.toString()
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

    const [items, payments, client, paymentTotals] =
      await Promise.all([
        db.collection("sale_items")
          .find({ saleId })
          .toArray(),

        db.collection("payments")
          .find({ saleId })
          .sort({ paymentDate: -1 })
          .toArray(),

        sale.clientId
          ? db.collection("clients").findOne({
              _id: sale.clientId,
            })
          : Promise.resolve(null),

        db.collection("payments")
          .aggregate([
            {
              $match: {
                saleId,
                status: "COMPLETED",
              },
            },
            {
              $group: {
                _id: null,
                totalPaid: { $sum: "$amount" },
              },
            },
          ])
          .toArray(),
      ]);

    let clientWithUser: Document | null = client;

    if (client?.userId) {
      const user = await db.collection("users").findOne(
        { _id: client.userId },
        {
          projection: {
            fullName: 1,
            email: 1,
          },
        }
      );

      clientWithUser = {
        ...client,
        id: client._id.toString(),
        _id: client._id.toString(),
        user: user
          ? {
              fullName: user.fullName,
              email: user.email,
            }
          : null,
      };
    }

    const productIds = [
      ...new Set(
        items.map((item) => item.productId.toString())
      ),
    ].map((productId) => new ObjectId(productId));

    const products = await db.collection("products")
      .find({ _id: { $in: productIds } })
      .project({ name: 1, sku: 1 })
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
        saleId: item.saleId.toString(),
        productId: item.productId.toString(),
        productName: product?.name ?? "Unknown product",
        productSku: product?.sku ?? "",
      };
    });

    const formattedPayments = payments.map((payment) => ({
      ...payment,
      id: payment._id.toString(),
      _id: payment._id.toString(),
      saleId: payment.saleId?.toString() ?? null,
      purchaseId: payment.purchaseId?.toString() ?? null,
      recordedById: payment.recordedById?.toString() ?? null,
      amount: Number(payment.amount ?? 0),
    }));

    const totalAmount = Number(sale.totalAmount ?? 0);
    const paidAmount = Number(
      paymentTotals[0]?.totalPaid ?? 0
    );
    const remainingBalance = Number(
      Math.max(0, totalAmount - paidAmount).toFixed(2)
    );

    return NextResponse.json({
      sale: {
        ...sale,
        id: sale._id.toString(),
        _id: sale._id.toString(),
        clientId: sale.clientId?.toString() ?? null,
        createdById: sale.createdById?.toString() ?? null,
        totalAmount,
        paidAmount,
        remainingBalance,
        paymentStatus: getPaymentStatus(
          paidAmount,
          totalAmount
        ),
      },
      items: formattedItems,
      payments: formattedPayments,
      client: clientWithUser,
    });
  } catch (error: unknown) {
    console.error("GET SALE DETAILS ERROR:", error);

    return NextResponse.json(
      {
        message: "Failed to get sale",
        error:
          error instanceof Error
            ? error.message
            : "Unknown error",
      },
      { status: 500 }
    );
  }
}

// UPDATE SALE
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
        { message: "Invalid sale ID" },
        { status: 400 }
      );
    }

    const body = (await req.json()) as SaleUpdateBody;
    const db = await getDatabase();
    const saleId = new ObjectId(id);

    const existing = await db.collection("sales").findOne({
      _id: saleId,
    });

    if (!existing) {
      return NextResponse.json(
        { message: "Sale not found" },
        { status: 404 }
      );
    }

    const update: Document = {
      updatedAt: new Date(),
    };

    if (body.status !== undefined) {
      const status = body.status.toUpperCase();
      const allowed = [
        "PENDING",
        "COMPLETED",
        "CANCELLED",
      ];

      if (!allowed.includes(status)) {
        return NextResponse.json(
          { message: "Invalid sale status" },
          { status: 400 }
        );
      }

      update.status = status;
    }

    if (body.notes !== undefined) {
      update.notes = body.notes.trim() || null;
    }

    await db.collection("sales").updateOne(
      { _id: saleId },
      { $set: update }
    );

    const updatedSale = await db.collection("sales").findOne({
      _id: saleId,
    });

    if (!updatedSale) {
      return NextResponse.json(
        { message: "Updated sale not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      message: "Sale updated successfully",
      sale: {
        ...updatedSale,
        id: updatedSale._id.toString(),
        _id: updatedSale._id.toString(),
        clientId: updatedSale.clientId?.toString() ?? null,
        createdById: updatedSale.createdById?.toString() ?? null,
      },
    });
  } catch (error: unknown) {
    console.error("UPDATE SALE ERROR:", error);

    return NextResponse.json(
      {
        message: "Failed to update sale",
        error:
          error instanceof Error
            ? error.message
            : "Unknown error",
      },
      { status: 500 }
    );
  }
}

// DELETE SALE
export async function DELETE() {
  return NextResponse.json(
    {
      message:
        "Sales cannot be deleted because they affect stock and financial history.",
    },
    { status: 409 }
  );
}
