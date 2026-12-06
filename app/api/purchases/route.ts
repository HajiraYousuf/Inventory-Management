
import { NextRequest, NextResponse } from "next/server";
import {
  Double,
  Int32,
  ObjectId,
  type Db,
  type Document,
} from "mongodb";
import { getAuthUser } from "@/lib/auth";
import { getDatabase } from "@/lib/mongodb";
import { notifyAdmins, notifyUser } from "@/lib/notifications";

type AuthData = {
  id?: string;
  _id?: string;
  userId?: string;
  sub?: string;
  email?: string;
  role?: string;
  user?: {
    id?: string;
    _id?: string;
    userId?: string;
    email?: string;
  };
};

type PaymentMethod =
  | "CASH"
  | "BANK_TRANSFER"
  | "MOBILE_MONEY"
  | "CARD";

type PurchaseItemInput = {
  productId: string;
  quantity: number;
  unitCost: number;
};

type PurchaseRequestBody = {
  supplierId: string;
  purchaseDate?: string;
  notes?: string;
  items: PurchaseItemInput[];
  paidAmount?: number;
  paymentMethod?: PaymentMethod;
};

type PreparedItem = {
  productId: ObjectId;
  quantity: number;
  unitCost: number;
  subtotal: number;
};

type StockChange = {
  productId: ObjectId;
  previousQty: number;
  previousPurchasePrice: unknown;
  hadPurchasePrice: boolean;
};

const PAYMENT_METHODS: PaymentMethod[] = [
  "CASH",
  "BANK_TRANSFER",
  "MOBILE_MONEY",
  "CARD",
];

function getUserId(auth: AuthData): string | null {
  const candidates = [
    auth.id,
    auth._id,
    auth.userId,
    auth.sub,
    auth.user?.id,
    auth.user?._id,
    auth.user?.userId,
  ];

  return (
    candidates.find(
      (value) =>
        typeof value === "string" && ObjectId.isValid(value)
    ) ?? null
  );
}

async function resolveUserId(
  auth: AuthData,
  db: Db
): Promise<ObjectId | null> {
  const id = getUserId(auth);

  if (id) {
    return new ObjectId(id);
  }

  const email = auth.email || auth.user?.email;

  if (email) {
    const user = await db.collection("users").findOne({
      email: email.toLowerCase(),
    });

    if (user?._id instanceof ObjectId) {
      return user._id;
    }
  }

  return null;
}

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

// GET PURCHASES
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

    if (auth.role === "SUPPLIER") {
      const userId = await resolveUserId(auth, db);

      if (!userId) {
        return NextResponse.json(
          { message: "Supplier account ID could not be resolved" },
          { status: 400 }
        );
      }

      const supplier = await db.collection("suppliers").findOne({
        userId,
      });

      if (!supplier) {
        return NextResponse.json(
          { message: "Supplier profile not found" },
          { status: 404 }
        );
      }

      filter = { supplierId: supplier._id };
    } else if (auth.role !== "ADMIN") {
      return NextResponse.json(
        { message: "Forbidden" },
        { status: 403 }
      );
    }

    const purchases = await db
      .collection("purchases")
      .find(filter)
      .sort({ purchaseDate: -1 })
      .toArray();

    if (purchases.length === 0) {
      return NextResponse.json({ purchases: [] });
    }

    const purchaseIds = purchases.map(
      (purchase) => purchase._id
    );

    const supplierIds = [
      ...new Set(
        purchases.map((purchase) =>
          purchase.supplierId.toString()
        )
      ),
    ].map((id) => new ObjectId(id));

    const [
      suppliers,
      purchaseItems,
      paymentRecords,
    ] = await Promise.all([
      db
        .collection("suppliers")
        .find({ _id: { $in: supplierIds } })
        .toArray(),

      db
        .collection("purchase_items")
        .find({ purchaseId: { $in: purchaseIds } })
        .toArray(),

      db
        .collection("payments")
        .find({
          purchaseId: { $in: purchaseIds },
          status: "COMPLETED",
        })
        .toArray(),
    ]);

    const supplierUserIds = suppliers
      .map((supplier) => supplier.userId)
      .filter((id) => id instanceof ObjectId);

    const users = await db
      .collection("users")
      .find({ _id: { $in: supplierUserIds } })
      .project({ fullName: 1, email: 1 })
      .toArray();

    const productIds = [
      ...new Set(
        purchaseItems.map((item) =>
          item.productId.toString()
        )
      ),
    ].map((id) => new ObjectId(id));

    const products = await db
      .collection("products")
      .find({ _id: { $in: productIds } })
      .project({ name: 1, sku: 1 })
      .toArray();

    const result = purchases.map((purchase) => {
      const supplier = suppliers.find(
        (item) =>
          item._id.toString() === purchase.supplierId.toString()
      );

      const supplierUser = users.find(
        (user) =>
          user._id.toString() === supplier?.userId?.toString()
      );

      const items = purchaseItems
        .filter(
          (item) =>
            item.purchaseId.toString() ===
            purchase._id.toString()
        )
        .map((item) => {
          const product = products.find(
            (productItem) =>
              productItem._id.toString() ===
              item.productId.toString()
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

      const totalAmount = Number(purchase.totalAmount ?? 0);

      const paidAmount = Number(
        paymentRecords
          .filter(
            (payment) =>
              payment.purchaseId?.toString() ===
              purchase._id.toString()
          )
          .reduce(
            (sum, payment) => sum + Number(payment.amount ?? 0),
            0
          )
          .toFixed(2)
      );

      const paymentStatus = getPaymentStatus(
        totalAmount,
        paidAmount
      );

      return {
        ...purchase,
        id: purchase._id.toString(),
        _id: purchase._id.toString(),
        supplierId: purchase.supplierId.toString(),
        createdById: purchase.createdById.toString(),
        supplierName:
          supplier?.companyName ||
          supplierUser?.fullName ||
          "Unknown supplier",
        totalAmount,
        paidAmount,
        remainingAmount: Number(
          Math.max(0, totalAmount - paidAmount).toFixed(2)
        ),
        paymentStatus,
        items,
      };
    });

    return NextResponse.json({ purchases: result });
  } catch (error: unknown) {
    console.error("GET PURCHASES ERROR:", error);

    return NextResponse.json(
      { message: "Failed to fetch purchases" },
      { status: 500 }
    );
  }
}

// CREATE PURCHASE
export async function POST(req: NextRequest) {
  let db: Db | null = null;
  let purchaseId: ObjectId | null = null;
  let purchaseNo: string | null = null;
  let totalAmount = 0;

  const stockChanges: StockChange[] = [];

  let purchaseRecordCreated = false;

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
        { message: "Only admins can create purchases" },
        { status: 403 }
      );
    }

    db = await getDatabase();

    const adminObjectId = await resolveUserId(auth, db);

    if (!adminObjectId) {
      return NextResponse.json(
        {
          message:
            "Admin account ID could not be resolved. Check the user ID returned by getAuthUser().",
        },
        { status: 400 }
      );
    }

    const body = (await req.json()) as PurchaseRequestBody;

    const {
      supplierId,
      purchaseDate,
      notes,
      items,
      paidAmount: requestedPaidAmount,
      paymentMethod,
    } = body;

    if (!supplierId || !ObjectId.isValid(supplierId)) {
      return NextResponse.json(
        { message: "Please select a valid supplier" },
        { status: 400 }
      );
    }

    if (!Array.isArray(items) || items.length === 0) {
      return NextResponse.json(
        { message: "At least one purchase item is required" },
        { status: 400 }
      );
    }

    const parsedDate = purchaseDate
      ? new Date(purchaseDate)
      : new Date();

    if (Number.isNaN(parsedDate.getTime())) {
      return NextResponse.json(
        { message: "Invalid purchase date" },
        { status: 400 }
      );
    }

    const supplierObjectId = new ObjectId(supplierId);

    const supplier = await db.collection("suppliers").findOne({
      _id: supplierObjectId,
    });

    if (!supplier) {
      return NextResponse.json(
        { message: "Supplier not found" },
        { status: 404 }
      );
    }

    const preparedItems: PreparedItem[] = [];

    for (const item of items) {
      if (
        !item.productId ||
        !ObjectId.isValid(item.productId)
      ) {
        return NextResponse.json(
          { message: "Invalid product ID" },
          { status: 400 }
        );
      }

      const quantity = Number(item.quantity);
      const unitCost = Number(item.unitCost);

      if (
        !Number.isSafeInteger(quantity) ||
        quantity <= 0 ||
        !Number.isFinite(unitCost) ||
        unitCost < 0
      ) {
        return NextResponse.json(
          { message: "Enter a valid quantity and unit cost" },
          { status: 400 }
        );
      }

      const productId = new ObjectId(item.productId);

      const product = await db.collection("products").findOne({
        _id: productId,
      });

      if (!product) {
        return NextResponse.json(
          { message: "A selected product was not found" },
          { status: 404 }
        );
      }

      if (product.isActive !== true) {
        return NextResponse.json(
          { message: `${product.name} is inactive` },
          { status: 400 }
        );
      }

      preparedItems.push({
        productId,
        quantity,
        unitCost,
        subtotal: Number(
          (quantity * unitCost).toFixed(2)
        ),
      });
    }

    totalAmount = Number(
      preparedItems
        .reduce((sum, item) => sum + item.subtotal, 0)
        .toFixed(2)
    );

    // Validate amount paid.
    const paidAmount = Number(requestedPaidAmount ?? 0);

    if (
      !Number.isFinite(paidAmount) ||
      paidAmount < 0 ||
      paidAmount > totalAmount
    ) {
      return NextResponse.json(
        {
          message:
            "Amount paid must be between 0 and the purchase total.",
        },
        { status: 400 }
      );
    }

    const roundedPaidAmount = Number(paidAmount.toFixed(2));

    if (
      roundedPaidAmount > 0 &&
      !PAYMENT_METHODS.includes(paymentMethod as PaymentMethod)
    ) {
      return NextResponse.json(
        { message: "Please select a valid payment method" },
        { status: 400 }
      );
    }

    const finalPaymentStatus = getPaymentStatus(
      totalAmount,
      roundedPaidAmount
    );

    const now = new Date();

    purchaseId = new ObjectId();
    purchaseNo = `PUR-${Date.now()}`;


    // 1. Create purchase record.
    await db.collection("purchases").insertOne({
      _id: purchaseId,
      purchaseNo,
      supplierId: supplierObjectId,
      createdById: adminObjectId,
      totalAmount: new Double(totalAmount),
      status: "RECEIVED",
      paymentStatus: finalPaymentStatus,
      notes: notes?.trim() ? notes.trim() : null,
      purchaseDate: parsedDate,
      createdAt: now,
      updatedAt: now,
    });

    purchaseRecordCreated = true;


    // 2. Create purchase items.
    await db.collection("purchase_items").insertMany(
      preparedItems.map((item) => ({
        _id: new ObjectId(),
        purchaseId,
        productId: item.productId,
        quantity: new Int32(item.quantity),
        unitCost: new Double(item.unitCost),
        subtotal: new Double(item.subtotal),
      }))
    );

    // 3. Update product stock and prepare stock movements.
    const movements: Document[] = [];

    for (const item of preparedItems) {
      const product = await db.collection("products").findOne({
        _id: item.productId,
      });

      if (!product) {
        throw new Error(
          "Product disappeared during purchase processing"
        );
      }

      const previousQty = Number(product.quantity);
      const newQty = previousQty + item.quantity;

      if (
        !Number.isSafeInteger(previousQty) ||
        previousQty < 0 ||
        !Number.isSafeInteger(newQty)
      ) {
        throw new Error("Product stock quantity is invalid");
      }

      const updateResult = await db
        .collection("products")
        .updateOne(
          { _id: item.productId },
          {
            $set: {
              quantity: new Int32(newQty),
              purchasePrice: new Double(item.unitCost),
              updatedAt: now,
            },
          }
        );

      if (updateResult.matchedCount !== 1) {
        throw new Error(
          `Could not update stock for product ${item.productId.toString()}`
        );
      }

      stockChanges.push({
        productId: item.productId,
        previousQty,
        previousPurchasePrice: product.purchasePrice,
        hadPurchasePrice:
          Object.prototype.hasOwnProperty.call(
            product,
            "purchasePrice"
          ),
      });

      movements.push({
        _id: new ObjectId(),
        productId: item.productId,
        userId: adminObjectId,
        type: "PURCHASE",
        quantity: new Int32(item.quantity),
        previousQty: new Int32(previousQty),
        newQty: new Int32(newQty),
        reference: purchaseNo,
        notes: `Stock added from purchase ${purchaseNo}`,
        createdAt: now,
      });
    }

    // 4. Save stock movements.
    if (movements.length > 0) {
      await db
        .collection("stock_movements")
        .insertMany(movements);
    }

    // 5. Create payment record when an amount is paid.
    if (roundedPaidAmount > 0) {
      const paymentNo = `PAY-${Date.now()}-${purchaseId
        .toString()
        .slice(-6)}`;

      await db.collection("payments").insertOne({
        _id: new ObjectId(),
        paymentNo,
        saleId: null,
        purchaseId,
        recordedById: adminObjectId,
        amount: new Double(roundedPaidAmount),
        method: paymentMethod,
        status: "COMPLETED",
        reference: purchaseNo,
        notes: `Payment for purchase ${purchaseNo}`,
        paymentDate: now,
        createdAt: now,
      });
    }

    // 6. Notify admins.
    await notifyAdmins(db, {
      title: "New Purchase Created",
      message: `Purchase ${purchaseNo} has been created. Total: $${totalAmount.toFixed(
        2
      )}. Paid: $${roundedPaidAmount.toFixed(
        2
      )}. Remaining: $${Math.max(
        0,
        totalAmount - roundedPaidAmount
      ).toFixed(2)}.`,
      type: "PURCHASE",
    });

    // 7. Notify supplier.
    const supplierUserId =
      supplier.userId instanceof ObjectId
        ? supplier.userId
        : ObjectId.isValid(String(supplier.userId))
          ? new ObjectId(String(supplier.userId))
          : null;

    if (supplierUserId) {
      await notifyUser(db, supplierUserId, {
        title: "New Purchase Received",
        message: `A new purchase ${purchaseNo} has been recorded for your supplier account. Total: $${totalAmount.toFixed(
          2
        )}.`,
        type: "PURCHASE",
      });
    }

    return NextResponse.json(
      {
        message: "Purchase created successfully",
        purchaseNo,
        purchase: {
          id: purchaseId.toString(),
          _id: purchaseId.toString(),
          purchaseNo,
          supplierId: supplierObjectId.toString(),
          totalAmount,
          paidAmount: roundedPaidAmount,
          remainingAmount: Number(
            Math.max(
              0,
              totalAmount - roundedPaidAmount
            ).toFixed(2)
          ),
          status: "RECEIVED",
          paymentStatus: finalPaymentStatus,
          paymentMethod:
            roundedPaidAmount > 0 ? paymentMethod : null,
        },
      },
      { status: 201 }
    );
  } catch (error: unknown) {
    console.error("CREATE PURCHASE ERROR:", error);

    if (db) {
      // 1. Restore stock updates in reverse order.
      for (const change of [...stockChanges].reverse()) {
        try {
          const setFields: Document = {
            quantity: new Int32(change.previousQty),
            updatedAt: new Date(),
          };

          const updateOperation: Document = {
            $set: setFields,
          };

          if (change.hadPurchasePrice) {
            setFields.purchasePrice =
              change.previousPurchasePrice;
          } else {
            updateOperation.$unset = {
              purchasePrice: "",
            };
          }

          await db.collection("products").updateOne(
            { _id: change.productId },
            updateOperation
          );
        } catch (rollbackError: unknown) {
          console.error(
            "PURCHASE STOCK ROLLBACK ERROR:",
            rollbackError
          );
        }
      }

      // 2. Remove records belonging to this failed purchase.
      if (purchaseId) {
        try {
          await db.collection("payments").deleteMany({
            purchaseId,
          });
        } catch (rollbackError: unknown) {
          console.error(
            "PURCHASE PAYMENTS ROLLBACK ERROR:",
            rollbackError
          );
        }

        try {
          await db.collection("purchase_items").deleteMany({
            purchaseId,
          });
        } catch (rollbackError: unknown) {
          console.error(
            "PURCHASE ITEMS ROLLBACK ERROR:",
            rollbackError
          );
        }

        if (purchaseRecordCreated) {
          try {
            await db.collection("purchases").deleteOne({
              _id: purchaseId,
            });
          } catch (rollbackError: unknown) {
            console.error(
              "PURCHASE RECORD ROLLBACK ERROR:",
              rollbackError
            );
          }
        }
      }

      // 3. Remove stock movements.
      if (purchaseNo) {
        try {
          await db.collection("stock_movements").deleteMany({
            reference: purchaseNo,
          });
        } catch (rollbackError: unknown) {
          console.error(
            "PURCHASE MOVEMENTS ROLLBACK ERROR:",
            rollbackError
          );
        }
      }
    }

    return NextResponse.json(
      {
        message: "Failed to create purchase",
        error:
          error instanceof Error
            ? error.message
            : "Unknown error",
      },
      { status: 500 }
    );
  }
}
