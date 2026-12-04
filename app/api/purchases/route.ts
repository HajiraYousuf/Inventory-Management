
import { NextRequest, NextResponse } from "next/server";
import {
  Double,
  ObjectId,
  type Db,
  type Document,
} from "mongodb";
import { getAuthUser } from "@/lib/auth";
import { getDatabase } from "@/lib/mongodb";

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
};

type PreparedItem = {
  productId: ObjectId;
  quantity: number;
  unitCost: number;
  subtotal: number;
};

// Get user ID from authentication data.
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
      (value) => typeof value === "string" && ObjectId.isValid(value)
    ) ?? null
  );
}

// Resolve user ID using ID or email.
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

    if (user) {
      return user._id as ObjectId;
    }
  }

  return null;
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

    const purchaseIds = purchases.map((purchase) => purchase._id);

    const supplierIds = [
      ...new Set(
        purchases.map((purchase) =>
          purchase.supplierId.toString()
        )
      ),
    ].map((id) => new ObjectId(id));

    const [suppliers, purchaseItems] = await Promise.all([
      db.collection("suppliers")
        .find({ _id: { $in: supplierIds } })
        .toArray(),

      db.collection("purchase_items")
        .find({ purchaseId: { $in: purchaseIds } })
        .toArray(),
    ]);

    const supplierUserIds = suppliers.map(
      (supplier) => supplier.userId
    );

    const users = await db.collection("users")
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

    const products = await db.collection("products")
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
            item.purchaseId.toString() === purchase._id.toString()
        )
        .map((item) => {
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

    const db = await getDatabase();

    const adminObjectId = await resolveUserId(auth, db);

    if (!adminObjectId) {
      console.error("Could not resolve admin ID from auth:", auth);

      return NextResponse.json(
        {
          message:
            "Admin account ID could not be resolved. Check the user ID returned by getAuthUser().",
        },
        { status: 400 }
      );
    }

    const body = (await req.json()) as PurchaseRequestBody;

    const { supplierId, purchaseDate, notes, items } = body;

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
      if (!item.productId || !ObjectId.isValid(item.productId)) {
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
        subtotal: Number((quantity * unitCost).toFixed(2)),
      });
    }

    const totalAmount = Number(
      preparedItems
        .reduce((sum, item) => sum + item.subtotal, 0)
        .toFixed(2)
    );

    const now = new Date();
    const purchaseId = new ObjectId();
    const purchaseNo = `PUR-${Date.now()}`;

    // 1. Create purchase record.
    await db.collection("purchases").insertOne({
      _id: purchaseId,
      purchaseNo,
      supplierId: supplierObjectId,
      createdById: adminObjectId,
      totalAmount: new Double(totalAmount),
      status: "RECEIVED",
      paymentStatus: "UNPAID",
      ...(notes?.trim() ? { notes: notes.trim() } : {}),
      purchaseDate: parsedDate,
      createdAt: now,
      updatedAt: now,
    });

    // 2. Create purchase items.
    await db.collection("purchase_items").insertMany(
      preparedItems.map((item) => ({
        _id: new ObjectId(),
        purchaseId,
        productId: item.productId,
        quantity: item.quantity,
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
        !Number.isSafeInteger(newQty)
      ) {
        throw new Error("Product stock quantity is invalid");
      }

      await db.collection("products").updateOne(
        { _id: item.productId },
        {
          $set: {
            quantity: newQty,
            purchasePrice: new Double(item.unitCost),
            updatedAt: now,
          },
        }
      );

      movements.push({
        _id: new ObjectId(),
        productId: item.productId,
        userId: adminObjectId,
        type: "PURCHASE",
        quantity: item.quantity,
        previousQty,
        newQty,
        reference: purchaseNo,
        notes: `Stock added from purchase ${purchaseNo}`,
        createdAt: now,
      });
    }

    // 4. Save stock movements.
    if (movements.length > 0) {
      await db.collection("stock_movements").insertMany(movements);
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
          status: "RECEIVED",
          paymentStatus: "UNPAID",
        },
      },
      { status: 201 }
    );
  } catch (error: unknown) {
    console.error("CREATE PURCHASE ERROR:", error);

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
