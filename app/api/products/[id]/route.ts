
import { NextRequest, NextResponse } from "next/server";
import { ObjectId, Double, Int32 } from "mongodb";
import { getDatabase } from "@/lib/mongodb";
import { requireRole } from "@/lib/auth";
import { notifyAdmins } from "@/lib/notifications";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function PUT(
  req: NextRequest,
  context: RouteContext
) {
  try {
    const user = await requireRole(["ADMIN"]);

    if (!user) {
      return NextResponse.json(
        { message: "Unauthorized" },
        { status: 401 }
      );
    }

    const { id } = await context.params;

    if (!ObjectId.isValid(id)) {
      return NextResponse.json(
        { message: "Invalid product ID" },
        { status: 400 }
      );
    }

    const body = await req.json();

    const {
      name,
      sku,
      description,
      image,
      purchasePrice,
      sellingPrice,
      minStock,
      quantity,
      unit,
      categoryId,
      supplierId,
    } = body;

    if (
      typeof name !== "string" ||
      !name.trim() ||
      typeof sku !== "string" ||
      !sku.trim() ||
      typeof unit !== "string" ||
      !unit.trim() ||
      !categoryId ||
      !ObjectId.isValid(categoryId)
    ) {
      return NextResponse.json(
        { message: "Please fill in all required fields" },
        { status: 400 }
      );
    }

    const purchase = Number(purchasePrice);
    const selling = Number(sellingPrice);
    const minimum = Number(minStock);

    if (
      !Number.isFinite(purchase) ||
      !Number.isFinite(selling) ||
      !Number.isInteger(minimum) ||
      purchase < 0 ||
      selling < 0 ||
      minimum < 0
    ) {
      return NextResponse.json(
        { message: "Invalid price or minimum stock value" },
        { status: 400 }
      );
    }

    const db = await getDatabase();

    const products = db.collection("products");
    const stockMovements = db.collection("stock_movements");

    const productId = new ObjectId(id);

    const existing = await products.findOne({
      _id: productId,
    });

    if (!existing) {
      return NextResponse.json(
        { message: "Product not found" },
        { status: 404 }
      );
    }

    const duplicate = await products.findOne({
      _id: { $ne: productId },
      sku: sku.trim(),
    });

    if (duplicate) {
      return NextResponse.json(
        { message: "SKU already exists" },
        { status: 409 }
      );
    }

    const category = await db.collection("categories").findOne({
      _id: new ObjectId(categoryId),
    });

    if (!category) {
      return NextResponse.json(
        { message: "Category not found" },
        { status: 404 }
      );
    }

    if (
      supplierId &&
      !ObjectId.isValid(supplierId)
    ) {
      return NextResponse.json(
        { message: "Invalid supplier ID" },
        { status: 400 }
      );
    }

    const previousQty = Number(existing.quantity);
    let newQty = previousQty;
    let stockChanged = false;

    if (
      quantity !== undefined &&
      quantity !== null &&
      quantity !== ""
    ) {
      newQty = Number(quantity);

      if (!Number.isInteger(newQty) || newQty < 0) {
        return NextResponse.json(
          {
            message:
              "Quantity must be a valid non-negative integer",
          },
          { status: 400 }
        );
      }

      stockChanged = newQty !== previousQty;
    }

    const updateData: Record<string, unknown> = {
      name: name.trim(),
      sku: sku.trim(),
      description:
        typeof description === "string"
          ? description.trim() || null
          : existing.description ?? null,
      image:
        typeof image === "string"
          ? image.trim() || null
          : existing.image ?? null,
      purchasePrice: new Double(purchase),
      sellingPrice: new Double(selling),
      minStock: new Int32(minimum),
      unit: unit.trim(),
      categoryId: new ObjectId(categoryId),
      supplierId: supplierId
        ? new ObjectId(supplierId)
        : null,
      isActive: existing.isActive === true,
      updatedAt: new Date(),
    };

    if (quantity !== undefined && quantity !== null && quantity !== "") {
      updateData.quantity = new Int32(newQty);
    }

    const result = await products.updateOne(
      { _id: productId },
      { $set: updateData }
    );

    if (result.matchedCount === 0) {
      return NextResponse.json(
        { message: "Product not found" },
        { status: 404 }
      );
    }

    if (stockChanged) {
      await stockMovements.insertOne({
        _id: new ObjectId(),
        productId,
        userId: new ObjectId(user.userId),
        type: "ADJUSTMENT",
        quantity: new Int32(Math.abs(newQty - previousQty)),
        previousQty: new Int32(previousQty),
        newQty: new Int32(newQty),
        reference: "PRODUCT_UPDATE",
        notes: "Stock quantity updated from product edit",
        createdAt: new Date(),
      });
    }


    if (stockChanged) {
      await notifyAdmins(db, {
        title: "Inventory Adjusted",
        message: `${name.trim()} stock was changed from ${previousQty} to ${newQty}.`,
        type: "INVENTORY",
      });
    }

    const previousMinStock = Number(existing.minStock ?? 0);

    // Alert only when stock crosses from above minimum to minimum or below.
    if (
      previousQty > previousMinStock &&
      newQty <= minimum
    ) {
      await notifyAdmins(db, {
        title: "Low Stock Alert",
        message: `${name.trim()} is low on stock. Current quantity: ${newQty}, minimum stock: ${minimum}.`,
        type: "LOW_STOCK",
      });
    }

    return NextResponse.json({
      success: true,
      message: "Product updated successfully",
    });
  } catch (error) {
    console.error("UPDATE PRODUCT ERROR:");
    console.dir(error, { depth: null });

    return NextResponse.json(
      { message: "Failed to update product" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  req: NextRequest,
  context: RouteContext
) {
  try {
    const user = await requireRole(["ADMIN"]);

    if (!user) {
      return NextResponse.json(
        { message: "Unauthorized" },
        { status: 401 }
      );
    }

    const { id } = await context.params;

    if (!ObjectId.isValid(id)) {
      return NextResponse.json(
        { message: "Invalid product ID" },
        { status: 400 }
      );
    }

    const db = await getDatabase();

    const result = await db.collection("products").deleteOne({
      _id: new ObjectId(id),
    });

    if (result.deletedCount === 0) {
      return NextResponse.json(
        { message: "Product not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Product deleted successfully",
    });
  } catch (error) {
    console.error("DELETE PRODUCT ERROR:", error);

    return NextResponse.json(
      { message: "Failed to delete product" },
      { status: 500 }
    );
  }
}


export async function PATCH(
  req: NextRequest,
  context: RouteContext
) {
  try {
    const user = await requireRole(["ADMIN"]);

    if (!user) {
      return NextResponse.json(
        { message: "Unauthorized" },
        { status: 401 }
      );
    }

    const { id } = await context.params;

    if (!ObjectId.isValid(id)) {
      return NextResponse.json(
        { message: "Invalid product ID" },
        { status: 400 }
      );
    }

    const body = await req.json();

    if (typeof body.isActive !== "boolean") {
      return NextResponse.json(
        { message: "Invalid product status" },
        { status: 400 }
      );
    }

    const db = await getDatabase();

    const result = await db.collection("products").updateOne(
      { _id: new ObjectId(id) },
      {
        $set: {
          isActive: body.isActive,
          updatedAt: new Date(),
        },
      }
    );

    if (result.matchedCount === 0) {
      return NextResponse.json(
        { message: "Product not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: body.isActive
        ? "Product activated successfully"
        : "Product deactivated successfully",
    });
  } catch (error) {
    console.error("UPDATE PRODUCT STATUS ERROR:", error);

    return NextResponse.json(
      { message: "Failed to update product status" },
      { status: 500 }
    );
  }
}

// // PATCH PRODUCT
// export async function PATCH(req: NextRequest) {
//   try {
//     const user = await getAuthUser();

//     if (!user || user.role !== "ADMIN") {
//       return NextResponse.json(
//         { message: "Forbidden" },
//         { status: 403 }
//       );
//     }

//     const id = req.nextUrl.searchParams.get("id");

//     if (!id || !ObjectId.isValid(id)) {
//       return NextResponse.json(
//         { message: "Valid product ID is required" },
//         { status: 400 }
//       );
//     }

//     const body = await req.json();

//     const db = await getDatabase();
//     const products = db.collection("products");

//     const productId = new ObjectId(id);

//     const existing = await products.findOne({
//       _id: productId,
//     });

//     if (!existing) {
//       return NextResponse.json(
//         { message: "Product not found" },
//         { status: 404 }
//       );
//     }

//     const update: Record<string, unknown> = {
//       updatedAt: new Date(),
//     };

//     // Text fields
//     if (body.name !== undefined) {
//       if (typeof body.name !== "string" || !body.name.trim()) {
//         return NextResponse.json(
//           { message: "Invalid product name" },
//           { status: 400 }
//         );
//       }

//       update.name = body.name.trim();
//     }

//     if (body.sku !== undefined) {
//       if (typeof body.sku !== "string" || !body.sku.trim()) {
//         return NextResponse.json(
//           { message: "Invalid SKU" },
//           { status: 400 }
//         );
//       }

//       const duplicate = await products.findOne({
//         _id: { $ne: productId },
//         sku: body.sku.trim(),
//       });

//       if (duplicate) {
//         return NextResponse.json(
//           { message: "SKU already exists" },
//           { status: 409 }
//         );
//       }

//       update.sku = body.sku.trim();
//     }

//     if (body.unit !== undefined) {
//       if (typeof body.unit !== "string" || !body.unit.trim()) {
//         return NextResponse.json(
//           { message: "Invalid unit" },
//           { status: 400 }
//         );
//       }

//       update.unit = body.unit.trim();
//     }

//     if (body.description !== undefined) {
//       update.description =
//         typeof body.description === "string"
//           ? body.description.trim() || null
//           : null;
//     }

//     if (body.image !== undefined) {
//       update.image =
//         typeof body.image === "string"
//           ? body.image.trim() || null
//           : null;
//     }

//     // Numeric fields
//     for (const field of ["purchasePrice", "sellingPrice"] as const) {
//       if (body[field] !== undefined) {
//         const value = Number(body[field]);

//         if (!Number.isFinite(value) || value < 0) {
//           return NextResponse.json(
//             { message: `Invalid ${field}` },
//             { status: 400 }
//           );
//         }

//         update[field] = new Double(value);
//       }
//     }

//     for (const field of ["quantity", "minStock"] as const) {
//       if (body[field] !== undefined) {
//         const value = Number(body[field]);

//         if (!Number.isInteger(value) || value < 0) {
//           return NextResponse.json(
//             { message: `Invalid ${field}` },
//             { status: 400 }
//           );
//         }

//         update[field] = new Int32(value);
//       }
//     }

//     // Active status
//     if (body.isActive !== undefined) {
//       if (typeof body.isActive !== "boolean") {
//         return NextResponse.json(
//           { message: "Invalid product status" },
//           { status: 400 }
//         );
//       }

//       update.isActive = body.isActive;
//     }

//     // Category
//     if (body.categoryId !== undefined) {
//       if (!ObjectId.isValid(String(body.categoryId))) {
//         return NextResponse.json(
//           { message: "Invalid category ID" },
//           { status: 400 }
//         );
//       }

//       const categoryId = new ObjectId(String(body.categoryId));

//       const category = await db.collection("categories").findOne({
//         _id: categoryId,
//         isActive: true,
//       });

//       if (!category) {
//         return NextResponse.json(
//           { message: "Active category not found" },
//           { status: 404 }
//         );
//       }

//       update.categoryId = categoryId;
//     }

//     // Supplier
//     if (body.supplierId !== undefined) {
//       if (!body.supplierId) {
//         update.supplierId = null;
//       } else {
//         if (!ObjectId.isValid(String(body.supplierId))) {
//           return NextResponse.json(
//             { message: "Invalid supplier ID" },
//             { status: 400 }
//           );
//         }

//         const supplierId = new ObjectId(String(body.supplierId));

//         const supplier = await db.collection("suppliers").findOne({
//           _id: supplierId,
//         });

//         if (!supplier) {
//           return NextResponse.json(
//             { message: "Supplier not found" },
//             { status: 404 }
//           );
//         }

//         update.supplierId = supplierId;
//       }
//     }

//     await products.updateOne(
//       { _id: productId },
//       { $set: update }
//     );

//     return NextResponse.json({
//       success: true,
//       message: "Product updated successfully",
//     });
//   } catch (error) {
//     console.error("PATCH PRODUCT ERROR:");
//     console.dir(error, { depth: null });

//     return NextResponse.json(
//       { message: "Failed to update product" },
//       { status: 500 }
//     );
//   }
// }

// // DELETE PRODUCT
// export async function DELETE(req: NextRequest) {
//   try {
//     const user = await getAuthUser();

//     if (!user || user.role !== "ADMIN") {
//       return NextResponse.json(
//         { message: "Forbidden" },
//         { status: 403 }
//       );
//     }

//     const id = req.nextUrl.searchParams.get("id");

//     if (!id || !ObjectId.isValid(id)) {
//       return NextResponse.json(
//         { message: "Valid product ID is required" },
//         { status: 400 }
//       );
//     }

//     const db = await getDatabase();
//     const productId = new ObjectId(id);

//     // Check transaction history
//     const used = await Promise.all([
//       db.collection("purchase_items").findOne({ productId }),
//       db.collection("sale_items").findOne({ productId }),
//     ]);

//     if (used.some(Boolean)) {
//       return NextResponse.json(
//         {
//           message:
//             "Product has transaction history. Deactivate it instead.",
//         },
//         { status: 409 }
//       );
//     }

//     const result = await db.collection("products").deleteOne({
//       _id: productId,
//     });

//     if (result.deletedCount === 0) {
//       return NextResponse.json(
//         { message: "Product not found" },
//         { status: 404 }
//       );
//     }

//     return NextResponse.json({
//       success: true,
//       message: "Product deleted successfully",
//     });
//   } catch (error) {
//     console.error("DELETE PRODUCT ERROR:", error);

//     return NextResponse.json(
//       { message: "Failed to delete product" },
//       { status: 500 }
//     );
//   }
// }
