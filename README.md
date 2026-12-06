# 📦 Inventory Management System

<div align="center">

### Smart Inventory. Better Business Management.

A modern full-stack inventory management platform built to simplify products, stock, purchases, sales, orders, and payments.

<br/>

![Next.js](https://img.shields.io/badge/Next.js-16-black?style=for-the-badge&logo=next.js)
![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react)
![TypeScript](https://img.shields.io/badge/TypeScript-Ready-3178C6?style=for-the-badge&logo=typescript)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=for-the-badge&logo=tailwindcss)
![MongoDB](https://img.shields.io/badge/MongoDB-Database-47A248?style=for-the-badge&logo=mongodb)

</div>

---

## ✨ About the Project

The **Inventory Management System** is a modern web-based platform designed to help businesses manage their inventory and daily operations efficiently.

It provides a centralized environment where administrators, suppliers, and clients can access dedicated dashboards and perform their respective activities.

From product management and stock monitoring to purchases, sales, orders, and payments, the system brings essential business operations together in one organized platform.

## 🖥️ Application Preview

Explore the application's interface and dashboards.

### 👨‍💼 Admin Dashboard

The administrative workspace provides centralized control over products, purchases, sales, inventory, users, and payments.

<table>
<tr>
<td width="50%">
<h4 align="center">Dashboard Overview</h4>
<img src="public/screenshots/admin-dashboard.png" width="100%" alt="Admin Dashboard"/>
</td>
<td width="50%">
<h4 align="center">Product Management</h4>
<img src="public/screenshots/admin-products.png" width="100%" alt="Admin Products"/>
</td>
</tr>
<tr>
<td width="50%">
<h4 align="center">Purchase Management</h4>
<img src="public/screenshots/admin-purchases.png" width="100%" alt="Admin Purchases"/>
</td>
<td width="50%">
<h4 align="center">Payment Management</h4>
<img src="public/screenshots/admin-payments.png" width="100%" alt="Admin Payments"/>
</td>
</tr>
</table>

### 🏭 Supplier Dashboard

A dedicated supplier workspace for accessing supplier activities and order information.

<table>
<tr>
<td width="50%">
<h4 align="center">Supplier Overview</h4>
<img src="public/screenshots/supplier-dashboard.png" width="100%" alt="Supplier Dashboard"/>
</td>
<td width="50%">
<h4 align="center">Supplier Orders</h4>
<img src="public/screenshots/supplier-orders.png" width="100%" alt="Supplier Orders"/>
</td>
</tr>
</table>

### 🛒 Client Dashboard

A customer-facing experience for exploring products and reviewing payment information.

<table>
<tr>
<td width="50%">
<h4 align="center">Client Home</h4>
<img src="public/screenshots/client-home.png" width="100%" alt="Client Home"/>
</td>
<td width="50%">
<h4 align="center">Client Payments</h4>
<img src="public/screenshots/client-payments.png" width="100%" alt="Client Payments"/>
</td>
</tr>
</table>

---

## 🚀 Features

### 📊 Dashboard & Overview
- Dedicated dashboards for Admin, Supplier, and Client.
- Organized business information.
- Quick navigation to important features.
- Role-specific application interfaces.

### 📦 Product Management
- Create, update, and manage products.
- Assign product categories.
- Manage product SKUs and descriptions.
- Set purchase and selling prices.
- Track product quantities.
- Add product image URLs.
- Activate and deactivate products.

### 🏷️ Inventory Management
- Monitor available stock.
- Track stock movements.
- Identify low-stock products.
- Update inventory through purchase and sales operations.

### 🛍️ Purchase Management
- Record supplier purchases.
- Manage purchase items and quantities.
- Track purchase payment information.
- Increase inventory when purchases are recorded.

### 💰 Sales & Orders
- Record customer sales.
- Support online client orders.
- Allow administrators to record manual sales.
- Track sold products and quantities.
- Update stock after successful sales.

### 💳 Payment Management
- Record purchase and sales payments.
- Track payment amounts and statuses.
- Maintain transaction records.
- View payment information according to user roles.

### 👥 User Management
- Manage system users.
- Support Admin, Supplier, and Client roles.
- Manage supplier and client accounts.
- Control account activation status.

### 🔐 Authentication & Security
- User login and registration.
- Role-based authorization.
- Protected pages and API routes.
- Password hashing.
- Secure session cookies.

---

## 👤 User Roles

| Role | Access & Responsibilities |
|---|---|
| **Admin** | Manages products, categories, suppliers, clients, purchases, sales, inventory, payments, users, and reports. |
| **Supplier** | Accesses a dedicated dashboard and views supplier-related orders and activities. |
| **Client** | Explores products, places orders, and reviews order and payment information. |

---

## 🛠️ Technology Stack

| Technology | Usage |
|---|---|
| Next.js 16 | Full-stack web application |
| React 19 | User interface |
| TypeScript | Type-safe development |
| Tailwind CSS 4 | Styling and responsive design |
| MongoDB | Database |
| MongoDB Node.js Driver | Database operations |
| Prisma ORM | Database tooling and schema workflow |
| JWT | Authentication |
| bcryptjs | Password hashing |
| Zod | Data validation |
| Lucide React | Icons |

---

## 🏗️ Project Structure

```text
inventory-management/
│
├── app/
│   ├── admin/
│   ├── supplier/
│   ├── client/
│   ├── api/
│   └── login/
│
├── components/
│   ├── admin/
│   ├── supplier/
│   ├── client/
│   └── ui/
│
├── hooks/
├── lib/
├── prisma/
├── public/
│   └── screenshots/
│       ├── admin-dashboard.png
│       ├── admin-products.png
│       ├── admin-purchases.png
│       ├── admin-payments.png
│       ├── supplier-dashboard.png
│       ├── supplier-orders.png
│       ├── client-payments.png
│       └── client-home.png
│
├── scripts/
├── package.json
└── README.md
```

---

## ⚙️ Installation & Setup

### Prerequisites

Before running the application, install:

- [Node.js](https://nodejs.org/)
- [MongoDB Community Server](https://www.mongodb.com/try/download/community)
- [Git](https://git-scm.com/)
- [Visual Studio Code](https://code.visualstudio.com/)

### 1. Clone the Repository

```bash
git clone https://github.com/HajiraYousuf/inventory-management.git
```

### 2. Open the Project

```bash
cd inventory-management
```

### 3. Install Dependencies

```bash
npm install
```

### 4. Configure Environment Variables

Create a `.env` file in the root directory.

```env
DATABASE_URL="mongodb://localhost:27017/inventory_db?directConnection=true"

JWT_SECRET="your_secure_secret_key"
```

Use your own secure JWT secret. Never upload your actual `.env` file or private credentials to GitHub.

### 5. Start MongoDB

Make sure your MongoDB service is running.

### 6. Start the Development Server

```bash
npm run dev
```

### 7. Open in Browser

Visit:

```text
http://localhost:3000
```

---

## 🗄️ Database Collections

MongoDB stores the application's main operational data.

| Collection | Description |
|---|---|
| `users` | User accounts and roles |
| `categories` | Product categories |
| `products` | Products and stock information |
| `suppliers` | Supplier records |
| `clients` | Client records |
| `purchases` | Purchase transactions |
| `purchase_items` | Purchased product details |
| `sales` | Sales transactions |
| `sale_items` | Sold product details |
| `stock_movements` | Inventory movement history |
| `payments` | Payment transactions |
| `notifications` | System notifications |

---

## 🔄 Business Workflow

The system connects inventory operations through an organized workflow:

1. **Product Setup** — Admin creates products and categories.
2. **Purchasing** — Admin records purchases from suppliers.
3. **Inventory Updates** — Purchase transactions increase stock.
4. **Customer Orders** — Clients can place orders through the application.
5. **Sales Processing** — Admin can record manual customer sales.
6. **Payment Tracking** — Transaction payments are recorded and monitored.
7. **Stock Monitoring** — Inventory quantities and stock movements are tracked.

---

## 🎯 Project Objectives

- Simplify inventory management.
- Improve stock accuracy and visibility.
- Organize supplier and customer operations.
- Centralize purchase and sales records.
- Improve payment tracking.
- Provide dedicated experiences for different user roles.

---

## 🔮 Future Enhancements

- Advanced business analytics.
- PDF and Excel report exports.
- Enhanced dashboard charts.
- Expanded notification features.
- More detailed inventory reports.

---

## 👩‍💻 About the Developer

<div align="center">

### Hajira Yousuf Ali

**Software Engineering Student | Full-Stack Web Developer**

Building modern web applications and practical digital solutions.

<br/>

[![Portfolio](https://img.shields.io/badge/Portfolio-Visit-741F35?style=for-the-badge)](https://hajira-yousuf.vercel.app)
[![GitHub](https://img.shields.io/badge/GitHub-Follow-181717?style=for-the-badge&logo=github)](https://github.com/HajiraYousuf)
[![LinkedIn](https://img.shields.io/badge/LinkedIn-Connect-0A66C2?style=for-the-badge&logo=linkedin)](https://www.linkedin.com/in/hajira-yousuf/)

</div>

---

<div align="center">

**Built with passion, creativity, and modern technology.**

⭐ If you find this project useful or interesting, consider giving it a star!

</div>
