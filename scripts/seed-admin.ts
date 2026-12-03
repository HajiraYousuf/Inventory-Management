
import "dotenv/config";
import bcrypt from "bcryptjs";
import { db } from "../prisma/db";

async function seedAdmin() {
  try {
    const adminEmail = (
      process.env.ADMIN_EMAIL || "admin@inventory.local"
    ).trim().toLowerCase();

    const adminPassword =
      process.env.ADMIN_PASSWORD || "Admin@12345";

    const adminName =
      process.env.ADMIN_NAME || "System Admin";

    // Check if admin already exists
    const existingAdmin = await db.orm.users
      .where({ email: adminEmail })
      .first();

    if (existingAdmin) {
      console.log("Admin already exists:", existingAdmin.email);
      return;
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(adminPassword, 12);

    // Create admin
    const createdAdmin = await db.orm.users.create({
      fullName: adminName,
      email: adminEmail,
      password: hashedPassword,
      role: "ADMIN",
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    console.log(
      "Admin created successfully:",
      createdAdmin.email
    );
  } catch (error) {
    console.error("Failed to seed admin:", error);
    process.exitCode = 1;
  }
}

seedAdmin();
