
import "dotenv/config";
import { db } from "../prisma/db";
import { hashPassword } from "../lib/password";

const orm = db.orm;
const now = new Date();

/**
 * Generic helper.
 * Collection kasta wuxuu leeyahay create() type u gaar ah.
 * Sidaas darteed waxaan isticmaalay callbacks halkii aan ka isticmaali lahaa any.
 */
async function ensure<T>(
  label: string,
  findExisting: () => Promise<T | null | undefined>,
  create: () => Promise<T>
): Promise<T> {
  const existing = await findExisting();

  if (existing) {
    console.log(`${label}: already exists`);
    return existing;
  }

  const created = await create();

  console.log(`${label}: created`);
  return created;
}

async function main() {
  // 1. USERS

  const adminPassword = await hashPassword("Admin@12345");
  const supplierPassword = await hashPassword("Supplier@12345");
  const clientPassword = await hashPassword("Client@12345");

  const admin = await ensure(
    "Admin",
    () => orm.users.where({ email: "admin@inventory.local" }).first(),
    () =>
      orm.users.create({
        fullName: "System Administrator",
        email: "admin@inventory.local",
        password: adminPassword,
        phone: "0610000001",
        role: "ADMIN",
        isActive: true,
        createdAt: now,
        updatedAt: now,
      })
  );

  const supplierUser = await ensure(
    "Supplier User",
    () => orm.users.where({ email: "supplier@inventory.local" }).first(),
    () =>
      orm.users.create({
        fullName: "Ahmed Supplier",
        email: "supplier@inventory.local",
        password: supplierPassword,
        phone: "0610000002",
        role: "SUPPLIER",
        isActive: true,
        createdAt: now,
        updatedAt: now,
      })
  );

  const clientUser = await ensure(
    "Client User",
    () => orm.users.where({ email: "client@inventory.local" }).first(),
    () =>
      orm.users.create({
        fullName: "Mohamed Client",
        email: "client@inventory.local",
        password: clientPassword,
        phone: "0610000003",
        role: "CLIENT",
        isActive: true,
        createdAt: now,
        updatedAt: now,
      })
  );

  // 2. SUPPLIER

  const supplier = await ensure(
    "Supplier",
    () => orm.suppliers.where({ userId: supplierUser.id }).first(),
    () =>
      orm.suppliers.create({
        userId: supplierUser.id,
        companyName: "Hargeisa General Trading",
        address: "Hargeisa, Somaliland",
        createdAt: now,
        updatedAt: now,
      })
  );

  // 3. CLIENT

  const client = await ensure(
    "Client",
    () => orm.clients.where({ userId: clientUser.id }).first(),
    () =>
      orm.clients.create({
        userId: clientUser.id,
        address: "Hargeisa, Somaliland",
        createdAt: now,
        updatedAt: now,
      })
  );

  // 4. CATEGORIES

  const electronics = await ensure(
    "Electronics Category",
    () => orm.categories.where({ name: "Electronics" }).first(),
    () =>
      orm.categories.create({
        name: "Electronics",
        description: "Electronic devices and accessories",
        isActive: true,
        createdAt: now,
        updatedAt: now,
      })
  );

  const furniture = await ensure(
    "Furniture Category",
    () => orm.categories.where({ name: "Furniture" }).first(),
    () =>
      orm.categories.create({
        name: "Furniture",
        description: "Office and home furniture",
        isActive: true,
        createdAt: now,
        updatedAt: now,
      })
  );

  const groceries = await ensure(
    "Groceries Category",
    () => orm.categories.where({ name: "Groceries" }).first(),
    () =>
      orm.categories.create({
        name: "Groceries",
        description: "Food and daily-use products",
        isActive: true,
        createdAt: now,
        updatedAt: now,
      })
  );

  // 5. PRODUCTS

  const laptop = await ensure(
    "HP Laptop",
    () => orm.products.where({ sku: "ELEC-001" }).first(),
    () =>
      orm.products.create({
        name: "HP Laptop",
        sku: "ELEC-001",
        description: "HP business laptop",
        purchasePrice: 400,
        sellingPrice: 500,
        quantity: 48,
        minStock: 5,
        unit: "piece",
        isActive: true,
        categoryId: electronics.id,
        supplierId: supplier.id,
        createdAt: now,
        updatedAt: now,
      })
  );

  const chair = await ensure(
    "Office Chair",
    () => orm.products.where({ sku: "FURN-001" }).first(),
    () =>
      orm.products.create({
        name: "Office Chair",
        sku: "FURN-001",
        description: "Comfortable office chair",
        purchasePrice: 50,
        sellingPrice: 75,
        quantity: 20,
        minStock: 5,
        unit: "piece",
        isActive: true,
        categoryId: furniture.id,
        supplierId: supplier.id,
        createdAt: now,
        updatedAt: now,
      })
  );

  const rice = await ensure(
    "Rice 25kg",
    () => orm.products.where({ sku: "GROC-001" }).first(),
    () =>
      orm.products.create({
        name: "Rice 25kg",
        sku: "GROC-001",
        description: "Rice bag 25 kilograms",
        purchasePrice: 20,
        sellingPrice: 28,
        quantity: 100,
        minStock: 10,
        unit: "bag",
        isActive: true,
        categoryId: groceries.id,
        supplierId: supplier.id,
        createdAt: now,
        updatedAt: now,
      })
  );

  // 6. PURCHASE

  const purchase = await ensure(
    "Purchase",
    () => orm.purchases.where({ purchaseNo: "PUR-0001" }).first(),
    () =>
      orm.purchases.create({
        purchaseNo: "PUR-0001",
        supplierId: supplier.id,
        createdById: admin.id,
        totalAmount: 20000,
        status: "RECEIVED",
        paymentStatus: "PAID",
        notes: "Initial sample purchase",
        purchaseDate: now,
        createdAt: now,
        updatedAt: now,
      })
  );

  await ensure(
    "Purchase Item",
    () =>
      orm.purchase_items
        .where({
          purchaseId: purchase.id,
          productId: laptop.id,
        })
        .first(),
    () =>
      orm.purchase_items.create({
        purchaseId: purchase.id,
        productId: laptop.id,
        quantity: 50,
        unitCost: 400,
        subtotal: 20000,
      })
  );

  // 7. SALE

  const sale = await ensure(
    "Sale",
    () => orm.sales.where({ saleNo: "SALE-0001" }).first(),
    () =>
      orm.sales.create({
        saleNo: "SALE-0001",
        clientId: client.id,
        createdById: admin.id,
        saleType: "ONLINE",
        totalAmount: 1000,
        status: "COMPLETED",
        paymentStatus: "PAID",
        notes: "Initial sample sale",
        saleDate: now,
        createdAt: now,
        updatedAt: now,
      })
  );

  await ensure(
    "Sale Item",
    () =>
      orm.sale_items
        .where({
          saleId: sale.id,
          productId: laptop.id,
        })
        .first(),
    () =>
      orm.sale_items.create({
        saleId: sale.id,
        productId: laptop.id,
        quantity: 2,
        unitPrice: 500,
        subtotal: 1000,
      })
  );

  // 8. STOCK MOVEMENTS

  await ensure(
    "Purchase Stock Movement",
    () =>
      orm.stock_movements
        .where({
          reference: "PUR-0001",
          productId: laptop.id,
        })
        .first(),
    () =>
      orm.stock_movements.create({
        productId: laptop.id,
        userId: admin.id,
        type: "IN",
        quantity: 50,
        previousQty: 0,
        newQty: 50,
        reference: "PUR-0001",
        notes: "Initial stock purchase",
        createdAt: now,
      })
  );

  await ensure(
    "Sale Stock Movement",
    () =>
      orm.stock_movements
        .where({
          reference: "SALE-0001",
          productId: laptop.id,
        })
        .first(),
    () =>
      orm.stock_movements.create({
        productId: laptop.id,
        userId: admin.id,
        type: "OUT",
        quantity: 2,
        previousQty: 50,
        newQty: 48,
        reference: "SALE-0001",
        notes: "Initial sample sale",
        createdAt: now,
      })
  );

  // 9. PAYMENTS

  await ensure(
    "Sale Payment",
    () => orm.payments.where({ paymentNo: "PAY-0001" }).first(),
    () =>
      orm.payments.create({
        paymentNo: "PAY-0001",
        saleId: sale.id,
        purchaseId: null,
        recordedById: admin.id,
        amount: 1000,
        method: "CASH",
        status: "COMPLETED",
        reference: "SALE-0001",
        notes: "Payment received for sample sale",
        paymentDate: now,
        createdAt: now,
      })
  );

  await ensure(
    "Purchase Payment",
    () => orm.payments.where({ paymentNo: "PAY-0002" }).first(),
    () =>
      orm.payments.create({
        paymentNo: "PAY-0002",
        saleId: null,
        purchaseId: purchase.id,
        recordedById: admin.id,
        amount: 20000,
        method: "CASH",
        status: "COMPLETED",
        reference: "PUR-0001",
        notes: "Payment for sample purchase",
        paymentDate: now,
        createdAt: now,
      })
  );

  // 10. NOTIFICATIONS

  await ensure(
    "Admin Notification",
    () =>
      orm.notifications
        .where({
          userId: admin.id,
          title: "Welcome to Inventory Management",
        })
        .first(),
    () =>
      orm.notifications.create({
        userId: admin.id,
        title: "Welcome to Inventory Management",
        message: "Your administrator account is ready.",
        type: "SYSTEM",
        isRead: false,
        createdAt: now,
      })
  );

  console.log("\nSeed completed successfully!");
  console.log("--------------------------------");
  console.log("Admin: admin@inventory.local");
  console.log("Password: Admin@12345");
  console.log("--------------------------------");
  console.log("Supplier: supplier@inventory.local");
  console.log("Password: Supplier@12345");
  console.log("--------------------------------");
  console.log("Client: client@inventory.local");
  console.log("Password: Client@12345");
}

main().catch((error) => {
  console.error("Seed failed:", error);
  process.exitCode = 1;
});
