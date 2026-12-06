import { NextRequest, NextResponse } from "next/server";
import { Double, Int32, ObjectId, type Document } from "mongodb";
import { getDatabase } from "@/lib/mongodb";
import { getAuthUser } from "@/lib/auth";
import { notifyAdmins, notifyUser } from "@/lib/notifications";

type AuthData = {
  id?: string;
  _id?: string;
  userId?: string;
  sub?: string;
  email?: string;
  role?: string;
  user?: { id?: string; _id?: string; userId?: string; email?: string };
};

type PaymentMethod = "CASH" | "BANK_TRANSFER" | "MOBILE_MONEY" | "CARD";

type SaleItemInput = { productId: string; quantity: number };
type SaleBody = {
  clientId?: string;
  notes?: string;
  paidAmount?: number;
  paymentMethod?: PaymentMethod;
  items: SaleItemInput[];
};
type PreparedItem = {
  productId: ObjectId;
  productName: string;
  quantity: number;
  unitPrice: number;
  subtotal: number;
  minStock: number;
};
type StockChange = { productId: ObjectId; quantity: number };
type StockResult = {
  productId: ObjectId;
  productName: string;
  quantity: number;
  previousQty: number;
  newQty: number;
  minStock: number;
};
type Database = Awaited<ReturnType<typeof getDatabase>>;

const PAYMENT_METHODS: PaymentMethod[] = [
  "CASH",
  "BANK_TRANSFER",
  "MOBILE_MONEY",
  "CARD",
];

function getAuthId(auth: AuthData): string | null {
  const candidates = [
    auth.id,
    auth._id,
    auth.userId,
    auth.sub,
    auth.user?.id,
    auth.user?._id,
    auth.user?.userId,
  ];

  return candidates.find(
    (value) => typeof value === "string" && ObjectId.isValid(value)
  ) ?? null;
}

async function resolveUserId(
  auth: AuthData,
  db: Database
): Promise<ObjectId | null> {
  const id = getAuthId(auth);

  if (id) return new ObjectId(id);

  const email = auth.email || auth.user?.email;

  if (email) {
    const user = await db.collection("users").findOne({
      email: email.toLowerCase(),
    });

    if (user?._id instanceof ObjectId) return user._id;
  }

  return null;
}

function getPaymentStatus(
  paid: number,
  total: number
): "UNPAID" | "PARTIAL" | "PAID" {
  if (total > 0 && paid >= total) return "PAID";
  if (paid > 0) return "PARTIAL";
  return "UNPAID";
}

function formatSale(sale: Document, paidAmount: number) {
  const totalAmount = Number(sale.totalAmount ?? 0);
  const safePaid = Number(paidAmount.toFixed(2));

  return {
    ...sale,
    id: sale._id.toString(),
    _id: sale._id.toString(),
    clientId: sale.clientId?.toString() ?? null,
    createdById: sale.createdById?.toString() ?? null,
    totalAmount,
    paidAmount: safePaid,
    remainingBalance: Number(
      Math.max(0, totalAmount - safePaid).toFixed(2)
    ),
    paymentStatus: getPaymentStatus(safePaid, totalAmount),
  };
}

// GET SALES
export async function GET() {
  try {
    const auth = (await getAuthUser()) as AuthData | null;

    if (!auth) {
      return NextResponse.json(
        { message: "Unauthorized" },
        { status: 401 }
      );
    }

    const db = await getDatabase();
    let filter: Document = {};

    if (auth.role === "CLIENT") {
      const userId = await resolveUserId(auth, db);

      if (!userId) {
        return NextResponse.json(
          { message: "Client account ID could not be resolved" },
          { status: 400 }
        );
      }

      const client = await db.collection("clients").findOne({ userId });

      if (!client) {
        return NextResponse.json(
          { message: "Client profile not found" },
          { status: 404 }
        );
      }

      filter = { clientId: client._id };
    } else if (auth.role !== "ADMIN") {
      return NextResponse.json(
        { message: "Forbidden" },
        { status: 403 }
      );
    }

    const sales = await db.collection("sales")
      .find(filter)
      .sort({ saleDate: -1 })
      .toArray();

    if (sales.length === 0) {
      return NextResponse.json({ sales: [] });
    }

    const saleIds = sales.map((sale) => sale._id);
    const clientIds = sales
      .filter((sale) => sale.clientId)
      .map((sale) => sale.clientId);

    const [saleItems, clients, paymentTotals] = await Promise.all([
      db.collection("sale_items")
        .find({ saleId: { $in: saleIds } })
        .toArray(),

      db.collection("clients")
        .find({ _id: { $in: clientIds } })
        .toArray(),

      db.collection("payments").aggregate([
        {
          $match: {
            saleId: { $in: saleIds },
            status: "COMPLETED",
          },
        },
        {
          $group: {
            _id: "$saleId",
            totalPaid: { $sum: "$amount" },
          },
        },
      ]).toArray(),
    ]);

    const clientUserIds = clients
      .map((client) => client.userId)
      .filter((id): id is ObjectId => id instanceof ObjectId);

    const users = await db.collection("users")
      .find({ _id: { $in: clientUserIds } })
      .project({ fullName: 1, email: 1 })
      .toArray();

    const result = sales.map((sale) => {
      const client = clients.find(
        (item) => item._id.toString() === sale.clientId?.toString()
      );

      const clientUser = users.find(
        (user) => user._id.toString() === client?.userId?.toString()
      );

      const items = saleItems
        .filter(
          (item) => item.saleId.toString() === sale._id.toString()
        )
        .map((item) => ({
          ...item,
          id: item._id.toString(),
          _id: item._id.toString(),
          saleId: item.saleId.toString(),
          productId: item.productId.toString(),
        }));

      const paymentTotal = paymentTotals.find(
        (payment) => payment._id.toString() === sale._id.toString()
      );

      const paidAmount = Number(paymentTotal?.totalPaid ?? 0);

      return {
        ...formatSale(sale, paidAmount),
        clientName:
          client?.companyName ||
          clientUser?.fullName ||
          "Walk-in customer",
        items,
        itemCount: items.length,
      };
    });

    return NextResponse.json({ sales: result });
  } catch (error: unknown) {
    console.error("GET SALES ERROR:", error);

    return NextResponse.json(
      {
        message: "Failed to fetch sales",
        error: error instanceof Error
          ? error.message
          : "Unknown error",
      },
      { status: 500 }
    );
  }
}

// CREATE SALE
export async function POST(req: NextRequest) {
  let db: Database | null = null;
  let createdSaleId: ObjectId | null = null;
  let createdSaleNo: string | null = null;

  const stockChanges: StockChange[] = [];
  const stockResults: StockResult[] = [];

  try {
    const auth = (await getAuthUser()) as AuthData | null;

    if (!auth) {
      return NextResponse.json(
        { message: "Unauthorized" },
        { status: 401 }
      );
    }

    if (!["ADMIN", "CLIENT"].includes(auth.role ?? "")) {
      return NextResponse.json(
        { message: "Forbidden" },
        { status: 403 }
      );
    }

    db = await getDatabase();

    const userId = await resolveUserId(auth, db);

    if (!userId) {
      return NextResponse.json(
        { message: "User account ID could not be resolved" },
        { status: 400 }
      );
    }

    const body = (await req.json()) as SaleBody;

    if (!Array.isArray(body.items) || body.items.length === 0) {
      return NextResponse.json(
        { message: "At least one sale item is required" },
        { status: 400 }
      );
    }

    let clientId: ObjectId | null = null;

    if (auth.role === "CLIENT") {
      const client = await db.collection("clients").findOne({ userId });

      if (!client) {
        return NextResponse.json(
          { message: "Client profile not found" },
          { status: 404 }
        );
      }

      clientId = client._id as ObjectId;
    } else if (body.clientId) {
      if (!ObjectId.isValid(body.clientId)) {
        return NextResponse.json(
          { message: "Invalid client ID" },
          { status: 400 }
        );
      }

      clientId = new ObjectId(body.clientId);

      const client = await db.collection("clients").findOne({
        _id: clientId,
      });

      if (!client) {
        return NextResponse.json(
          { message: "Client not found" },
          { status: 404 }
        );
      }
    }

    const preparedItems: PreparedItem[] = [];
    const seenProducts = new Set<string>();

    for (const item of body.items) {
      const productIdString = String(item.productId ?? "");
      const quantity = Number(item.quantity);

      if (
        !ObjectId.isValid(productIdString) ||
        !Number.isSafeInteger(quantity) ||
        quantity <= 0
      ) {
        return NextResponse.json(
          { message: "Invalid sale item or quantity" },
          { status: 400 }
        );
      }

      const normalizedId = productIdString.toLowerCase();

      if (seenProducts.has(normalizedId)) {
        return NextResponse.json(
          {
            message:
              "A product can only appear once. Combine its quantities.",
          },
          { status: 400 }
        );
      }

      seenProducts.add(normalizedId);

      const productId = new ObjectId(productIdString);

      const product = await db.collection("products").findOne({
        _id: productId,
        isActive: true,
      });

      if (!product) {
        return NextResponse.json(
          { message: "Product not found or inactive" },
          { status: 404 }
        );
      }

      const availableQty = Number(product.quantity);
      const unitPrice = Number(product.sellingPrice);
      const minStock = Number(product.minStock ?? 0);

      if (
        !Number.isSafeInteger(availableQty) ||
        availableQty < quantity
      ) {
        return NextResponse.json(
          {
            message: `Insufficient stock for ${product.name}. Available: ${availableQty}`,
          },
          { status: 409 }
        );
      }

      if (
        !Number.isFinite(unitPrice) ||
        unitPrice < 0 ||
        !Number.isSafeInteger(minStock) ||
        minStock < 0
      ) {
        return NextResponse.json(
          { message: `Invalid product data for ${product.name}` },
          { status: 400 }
        );
      }

      preparedItems.push({
        productId,
        productName: String(product.name),
        quantity,
        unitPrice,
        subtotal: Number((unitPrice * quantity).toFixed(2)),
        minStock,
      });
    }

    const totalAmount = Number(
      preparedItems
        .reduce((sum, item) => sum + item.subtotal, 0)
        .toFixed(2)
    );

    // Only admin-created manual sales may contain an initial payment.
    // Online client orders always start unpaid.
    const paidAmount =
      auth.role === "ADMIN"
        ? Number(body.paidAmount ?? 0)
        : 0;

    const paymentMethod = body.paymentMethod ?? "CASH";

    if (
      !Number.isFinite(paidAmount) ||
      paidAmount < 0 ||
      paidAmount > totalAmount
    ) {
      return NextResponse.json(
        {
          message:
            "Paid amount must be between 0 and the sale total.",
        },
        { status: 400 }
      );
    }

    if (
      paidAmount > 0 &&
      !PAYMENT_METHODS.includes(paymentMethod)
    ) {
      return NextResponse.json(
        { message: "Invalid payment method." },
        { status: 400 }
      );
    }

    const normalizedPaidAmount = Number(paidAmount.toFixed(2));

    const remainingBalance = Number(
      Math.max(0, totalAmount - normalizedPaidAmount).toFixed(2)
    );

    const paymentStatus = getPaymentStatus(
      normalizedPaidAmount,
      totalAmount
    );

    const now = new Date();
    const saleId = new ObjectId();
    const saleNo = `SAL-${Date.now()}`;

    createdSaleId = saleId;
    createdSaleNo = saleNo;

    const saleType =
      auth.role === "CLIENT" ? "ONLINE" : "MANUAL";

    const saleStatus =
      auth.role === "CLIENT" ? "PENDING" : "COMPLETED";

    // Deduct stock and record each successful change for rollback.
    for (const item of preparedItems) {
      const result = await db.collection("products").updateOne(
        {
          _id: item.productId,
          quantity: { $gte: new Int32(item.quantity) },
          isActive: true,
        },
        {
          $inc: { quantity: new Int32(-item.quantity) },
          $set: { updatedAt: now },
        }
      );

      if (result.modifiedCount !== 1) {
        throw new Error(
          `Stock changed for ${item.productName}. Please try again.`
        );
      }

      stockChanges.push({
        productId: item.productId,
        quantity: item.quantity,
      });

      const updatedProduct = await db.collection("products")
        .findOne({ _id: item.productId });

      if (!updatedProduct) {
        throw new Error(
          `Could not verify stock for ${item.productName}.`
        );
      }

      const newQty = Number(updatedProduct.quantity);

      stockResults.push({
        productId: item.productId,
        productName: item.productName,
        quantity: item.quantity,
        previousQty: newQty + item.quantity,
        newQty,
        minStock: item.minStock,
      });
    }

    await db.collection("sales").insertOne({
      _id: saleId,
      saleNo,
      clientId,
      createdById: userId,
      saleType,
      totalAmount: new Double(totalAmount),
      paidAmount: new Double(normalizedPaidAmount),
      status: saleStatus,
      paymentStatus,
      notes:
        typeof body.notes === "string"
          ? body.notes.trim() || null
          : null,
      saleDate: now,
      createdAt: now,
      updatedAt: now,
    });

    // Create a payment record if an initial payment was received.
    let createdPaymentNo: string | null = null;

    if (normalizedPaidAmount > 0) {
      createdPaymentNo = `PAY-${Date.now()}`;

      await db.collection("payments").insertOne({
        _id: new ObjectId(),
        paymentNo: createdPaymentNo,
        saleId,
        purchaseId: null,
        recordedById: userId,
        amount: new Double(normalizedPaidAmount),
        method: paymentMethod,
        status: "COMPLETED",
        reference: saleNo,
        notes: `Initial payment for sale ${saleNo}`,
        paymentDate: now,
        createdAt: now,
      });
    }

    await db.collection("sale_items").insertMany(
      preparedItems.map((item) => ({
        _id: new ObjectId(),
        saleId,
        productId: item.productId,
        quantity: new Int32(item.quantity),
        unitPrice: new Double(item.unitPrice),
        subtotal: new Double(item.subtotal),
      }))
    );

    if (stockResults.length > 0) {
      await db.collection("stock_movements").insertMany(
        stockResults.map((item) => ({
          _id: new ObjectId(),
          productId: item.productId,
          userId,
          type: "SALE",
          quantity: new Int32(item.quantity),
          previousQty: new Int32(item.previousQty),
          newQty: new Int32(item.newQty),
          reference: saleNo,
          notes: `Stock deducted from sale ${saleNo}`,
          createdAt: now,
        }))
      );
    }

    await notifyAdmins(db, {
      title:
        saleType === "ONLINE"
          ? "New Online Order"
          : "New Sale Recorded",
      message:
        saleType === "ONLINE"
          ? `A new online order ${saleNo} has been received. Total: $${totalAmount.toFixed(2)}.`
          : `A new sale ${saleNo} has been recorded. Total: $${totalAmount.toFixed(2)}.`,
      type: saleType === "ONLINE" ? "ORDER" : "SALE",
    });

    if (clientId) {
      const client = await db.collection("clients").findOne({
        _id: clientId,
      });

      const rawClientUserId = client?.userId;

      const clientUserId =
        rawClientUserId instanceof ObjectId
          ? rawClientUserId
          : rawClientUserId &&
              ObjectId.isValid(String(rawClientUserId))
            ? new ObjectId(String(rawClientUserId))
            : null;

      if (clientUserId) {
        await notifyUser(db, clientUserId, {
          title: "Order Created",
          message: `Your order ${saleNo} has been created successfully. Total: $${totalAmount.toFixed(2)}.`,
          type: "ORDER",
        });
      }
    }

    for (const item of stockResults) {
      if (
        item.previousQty > item.minStock &&
        item.newQty <= item.minStock
      ) {
        await notifyAdmins(db, {
          title: "Low Stock Alert",
          message: `${item.productName} is now low on stock. Current quantity: ${item.newQty}, minimum stock: ${item.minStock}.`,
          type: "LOW_STOCK",
        });
      }
    }

    return NextResponse.json(
      {
        message: "Sale created successfully",
        id: saleId.toString(),
        saleNo,
        totalAmount,
        paidAmount: normalizedPaidAmount,
        remainingBalance,
        status: saleStatus,
        paymentStatus,
        paymentNo: createdPaymentNo,
      },
      { status: 201 }
    );
  } catch (error: unknown) {
    console.error("CREATE SALE ERROR:", error);

    if (db) {
      for (const change of [...stockChanges].reverse()) {
        try {
          await db.collection("products").updateOne(
            { _id: change.productId },
            {
              $inc: {
                quantity: new Int32(change.quantity),
              },
              $set: { updatedAt: new Date() },
            }
          );
        } catch (rollbackError: unknown) {
          console.error(
            "SALE STOCK ROLLBACK ERROR:",
            rollbackError
          );
        }
      }

      if (createdSaleId) {
        try {
          await db.collection("payments").deleteMany({
            saleId: createdSaleId,
          });

          await db.collection("sale_items").deleteMany({
            saleId: createdSaleId,
          });

          await db.collection("sales").deleteOne({
            _id: createdSaleId,
          });
        } catch (rollbackError: unknown) {
          console.error(
            "SALE RECORD ROLLBACK ERROR:",
            rollbackError
          );
        }
      }

      if (createdSaleNo) {
        try {
          await db.collection("stock_movements").deleteMany({
            reference: createdSaleNo,
          });
        } catch (rollbackError: unknown) {
          console.error(
            "SALE MOVEMENTS ROLLBACK ERROR:",
            rollbackError
          );
        }
      }
    }

    return NextResponse.json(
      {
        message: "Failed to create sale",
        error:
          error instanceof Error
            ? error.message
            : "Unknown error",
      },
      { status: 500 }
    );
  }
}