# 📦 Inventory Management System

\<p align="center">
&#x20; \<strong>A Modern, Role-Based Inventory Management Platform\</strong>
&#x20; \<br />
&#x20; Manage products, monitor stock, process purchases and sales, and track payments — all in one place.
\</p>

\<p align="center">
&#x20; \<img src="[https://img.shields.io/badge/Next.js-16-black?style=for-the-badge&logo=next.js](https://img.shields.io/badge/Next.js-16-black?style=for-the-badge\&logo=next.js)" alt="Next.js" />
&#x20; \<img src="[https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge\&logo=react)" alt="React" />
&#x20; \<img src="[https://img.shields.io/badge/TypeScript-Ready-3178C6?style=for-the-badge&logo=typescript](https://img.shields.io/badge/TypeScript-Ready-3178C6?style=for-the-badge\&logo=typescript)" alt="TypeScript" />
&#x20; \<img src="[https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=for-the-badge&logo=tailwindcss](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=for-the-badge\&logo=tailwindcss)" alt="Tailwind CSS" />
&#x20; \<img src="[https://img.shields.io/badge/MongoDB-Database-47A248?style=for-the-badge&logo=mongodb](https://img.shields.io/badge/MongoDB-Database-47A248?style=for-the-badge\&logo=mongodb)" alt="MongoDB" />
\</p>

---

## ✨ Overview

The **Inventory Management System** is a modern web application designed to simplify inventory operations and improve the way businesses manage their products, suppliers, customers, purchases, sales, and payments.

The platform provides separate dashboards and dedicated functionality for three user roles: **Admin, Supplier, and Client**.

With a clean interface, organized workflows, and centralized data management, the system helps businesses maintain accurate stock records, manage transactions, and monitor their operations efficiently.

## 🖥️ Application Screenshots

Explore the different sections of the application.

### 👨‍💼 Admin Dashboard

The central management area for monitoring business activities and managing the system.

|  Dashboard Overview |    Product Management   |
| :-----------------: | :---------------------: |
|                     |                         |
| **Admin Dashboard** | **Products Management** |

| Purchase Management | Payment Management |
| :-----------------: | :----------------: |
|                     |                    |
|    **Purchases**    |    **Payments**    |

### 🏭 Supplier Dashboard

A dedicated workspace for suppliers to view their activities and manage orders.

|   Supplier Dashboard  |   Supplier Orders   |
| :-------------------: | :-----------------: |
|                       |                     |
| **Supplier Overview** | **Supplier Orders** |

### 🛒 Client Dashboard

A customer-facing interface for exploring available products and reviewing payment information.

|   Client Home   |   Client Payments   |
| :-------------: | :-----------------: |
|                 |                     |
| **Client Home** | **Client Payments** |

---

## 🚀 Key Features

### 📊 Dashboard & Analytics

- Dedicated dashboards for different user roles.
- Overview of important business activities.
- Quick access to frequently used sections.
- Organized presentation of operational information.

### 📦 Product Management

- Add, edit, and manage products.
- Assign unique product SKUs.
- Manage product categories.
- Set purchase and selling prices.
- Track product quantities.
- Manage product images.
- Activate or deactivate products.
- Monitor stock availability.

### 🏷️ Inventory Management

- Monitor available stock quantities.
- Track stock movements.
- Identify low-stock products.
- Keep inventory records updated through transactions.

### 🛍️ Purchase Management

- Record purchases from suppliers.
- Manage purchase items and quantities.
- Track purchase payment information.
- Update inventory when purchases are recorded.

### 💰 Sales Management

- Record customer sales.
- Support online customer orders and admin-managed sales.
- Track sold products and quantities.
- Update stock after successful sales.

### 💳 Payment Management

- Record payment transactions.
- Track payment amounts and statuses.
- Connect payments with relevant purchases and sales.
- Maintain transaction records.

### 👥 User Management

- Manage system users.
- Support role-based access.
- Manage supplier and client accounts.
- Control user account status.

### 🔐 Authentication & Authorization

- Secure login and registration workflows.
- Role-based access control.
- Protected application pages and API routes.
- Session-based authentication using secure cookies.

---

## 👤 User Roles

The system is organized around three main roles.

| Role         | Responsibilities                                                                                             |
| :----------- | :----------------------------------------------------------------------------------------------------------- |
| **Admin**    | Manages products, categories, users, suppliers, clients, purchases, sales, inventory, payments, and reports. |
| **Supplier** | Accesses a dedicated dashboard and views relevant supplier orders and activities.                            |
| **Client**   | Explores available products, places orders, and reviews order and payment information.                       |

### Admin

The administrator has access to the main management features and oversees the overall business operations.

### Supplier

Suppliers have their own accounts and a dedicated workspace for accessing supplier-related information.

### Client

Clients can access the customer-facing area, explore products, place orders, and review their payment information.

---

## 🛠️ Technology Stack

The project is built using modern web development technologies.

| Technology                 | Purpose                              |
| :------------------------- | :----------------------------------- |
| **Next.js 16**             | Full-stack React framework           |
| **React 19**               | User interface development           |
| **TypeScript**             | Type-safe application development    |
| **Tailwind CSS 4**         | Responsive UI styling                |
| **MongoDB**                | NoSQL database                       |
| **MongoDB Node.js Driver** | Database operations                  |
| **Prisma ORM**             | Database tooling and schema workflow |
| **JWT**                    | Authentication tokens                |
| **bcryptjs**               | Password hashing                     |
| **Zod**                    | Data validation                      |
| **Lucide React**           | Interface icons                      |

---

## 🏗️ Project Architecture

The application follows a structured Next.js App Router architecture.

```text
inventory-management/
│
├── app/
│   ├── admin/
│   │   ├── dashboard/
│   │   ├── products/
│   │   ├── categories/
│   │   ├── clients/
│   │   ├── suppliers/
│   │   ├── purchases/
│   │   ├── sales/
│   │   ├── inventory/
│   │   ├── payments/
│   │   ├── reports/
│   │   ├── settings/
│   │   └── users/
│   │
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
│
├── scripts/
├── .env
├── package.json
└── README.md
```

*Note: This is a high-level overview of the project structure.*

---

## ⚙️ Getting Started

Follow these steps to run the project locally.

### 1. Prerequisites

Make sure you have installed:

- [Node.js](https://nodejs.org/)
- [MongoDB Community Server](https://www.mongodb.com/try/download/community)
- [Git](https://git-scm.com/)
- A code editor such as [Visual Studio Code](https://code.visualstudio.com/)

### 2. Clone the Repository

```bash
git clone https://github.com/HajiraYousuf/inventory-management.git
```

### 3. Navigate to the Project

```bash
cd inventory-management
```

### 4. Install Dependencies

```bash
npm install
```

### 5. Configure Environment Variables

Create a `.env` file in the project root.

```env
DATABASE_URL="mongodb://localhost:27017/inventory_db?directConnection=true"

JWT_SECRET="your_secure_secret_key"
```

Replace the example secret with a strong private value. Use the exact environment variable names expected by your application.

### 6. Start MongoDB

Make sure your local MongoDB service is running before starting the application.

### 7. Run the Development Server

```bash
npm run dev
```

### 8. Open the Application

Visit:

```text
http://localhost:3000
```

---

## 🗄️ Database

The application uses **MongoDB** to store and manage its operational data.

Main database collections include:

| Collection        | Description                   |
| :---------------- | :---------------------------- |
| `users`           | User accounts and roles       |
| `categories`      | Product categories            |
| `products`        | Product information and stock |
| `suppliers`       | Supplier records              |
| `clients`         | Client records                |
| `purchases`       | Purchase transactions         |
| `purchase_items`  | Individual purchased products |
| `sales`           | Sales transactions            |
| `sale_items`      | Individual sold products      |
| `stock_movements` | Inventory movement history    |
| `payments`        | Payment transactions          |
| `notifications`   | System notifications          |

---

## 🔄 Core Business Workflow

The application connects the main inventory operations into one workflow.

1. **Product Setup** — Admin creates products and assigns categories.
2. **Purchasing** — Admin records purchases from suppliers.
3. **Stock Updates** — Recorded purchases increase available inventory.
4. **Customer Orders** — Clients can place orders through the application.
5. **Sales Processing** — Admin can also record sales manually.
6. **Payment Tracking** — Payments are recorded and associated with transactions.
7. **Inventory Monitoring** — Stock quantities and movements can be monitored.

---

## 🎯 Project Goals

- Simplify inventory and stock management.
- Improve purchase and sales record keeping.
- Make supplier and customer interactions more organized.
- Provide clear access based on user roles.
- Reduce manual inventory tracking.
- Create a centralized platform for business operations.

---

## 🔮 Future Improvements

Potential areas for future development include:

- Advanced sales and inventory analytics.
- Exportable PDF and Excel reports.
- More detailed notification workflows.
- Enhanced dashboard visualizations.
- Improved transaction reporting.
- Additional business performance insights.

---

## 👩‍💻 Author

**Hajira Yousuf Ali**

Software Engineering Student | Full-Stack Web Developer

\<p>
&#x20; \<a href="[https://hajira-yousuf.vercel.app](https://hajira-yousuf.vercel.app)">Portfolio\</a> ·
&#x20; \<a href="[https://github.com/HajiraYousuf](https://github.com/HajiraYousuf)">GitHub\</a> ·
&#x20; \<a href="[https://www.linkedin.com/in/hajira-yousuf/](https://www.linkedin.com/in/hajira-yousuf/)">LinkedIn\</a>
\</p>

---

\<p align="center">   \<strong>Built with passion for better business management.\</strong>   \<br />   ⭐ If you find this project interesting, consider giving it a star! \</p>
