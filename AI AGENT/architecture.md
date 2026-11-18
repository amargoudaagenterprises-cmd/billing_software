# Project Architecture and Data Flow

This document provides a comprehensive technical overview of the architecture, folder structure, database models, security, and data flow for the **AGN Portal** — the real-world inventory management, POS billing, quotation, and ledger software for **AG Enterprises** (Asian Paints authorized dealer in Saidapur 585221, Karnataka, India).

> [!IMPORTANT]
> **Production Data Safety Notice**: This system operates on real-world production inventory, sales invoices, customer ledgers, and financial balances. All code modifications must strictly avoid destructive operations, unvalidated schema changes, or accidental batch overwrites. Numerical calculations and stock adjustments must be atomic and mathematically exact (see [rules.md](file:///c:/Users/yerim/Desktop/billing-software/agnportal/AI AGENT/rules.md)).

---

## 1. Folder Structure

The project is built on **Next.js (App Router)** with TypeScript, Tailwind CSS, and Mongoose/MongoDB:

```text
c:\Users\yerim\Desktop\billing-software\agnportal\
├── .agents/                      # Agent workflow tooling & plugins
│   └── plugins/
│       └── ponytail/             # Ponytail agent framework (lazy senior dev mode, skills, hooks)
├── AI AGENT/                     # Core documentation & guidelines for AI agents
│   ├── API_DOCUMENTATION.md      # REST API endpoints reference
│   ├── architecture.md           # System architecture & data flow (this document)
│   ├── DATABASE_SCHEMA.md        # Complete Mongoose database schemas
│   └── rules.md                  # Precision, validation, and zero-loss rules
├── app/                          # Next.js App Router
│   ├── (auth)/                   # Authentication pages
│   │   ├── forgot-password/      # Request password reset OTP
│   │   ├── login/                # Operator & Admin login
│   │   ├── reset-password/       # Password reset submission
│   │   └── verify-otp/           # 6-digit OTP verification
│   ├── (dashboard)/              # Protected application views
│   │   ├── admin/                # User management & operator roles
│   │   ├── audit/                # Inventory audit & discrepancy tracking
│   │   ├── in-scan/              # Inbound stock scanning (adds inventory)
│   │   ├── monthly-customers/    # Customer list & accounts receivable
│   │   │   └── ledger/           # Detailed customer ledger, bulk out-scan, bill generation
│   │   ├── orders/               # Sales order history & invoice reprints
│   │   ├── out-scan/             # Point of Sale (POS) multi-item cart & instant bill
│   │   ├── products/             # Inventory catalog, multi-tier pricing, barcodes
│   │   ├── quotations/           # Quotation generation, GST breakdown, order conversion
│   │   ├── vendors/              # Supplier & vendor directory
│   │   ├── layout.tsx            # Authenticated layout with Sidebar & Topbar
│   │   └── page.tsx              # Analytics dashboard & revenue breakdown
│   ├── api/                      # Backend REST API routes
│   │   ├── audit/                # Inventory snapshots & audit logs
│   │   ├── auth/                 # Login, session verification (/me), OTP recovery
│   │   ├── monthly-customers/    # Customer profiles & nested ledger operations
│   │   │   └── [id]/
│   │   │       ├── bulk-purchases/ # Atomic batch addition of credit purchases
│   │   │       ├── generate-bill/  # Consolidate unpaid purchases into Order
│   │   │       └── purchases/      # Line-item ledger management
│   │   ├── orders/               # Completed sales invoices & CRUD
│   │   ├── products/             # Inventory items CRUD & stock adjustments
│   │   ├── quotations/           # Quotation draft CRUD & conversion tracking
│   │   ├── scan/                 # Inventory scan logging & stock mutation
│   │   ├── stats/                # Revenue aggregation by pricing tier & date
│   │   ├── users/                # User management CRUD
│   │   └── vendors/              # Vendor directory CRUD
│   ├── globals.css               # Global styling, themes, and CSS variables
│   └── layout.tsx                # Root layout with StoreProvider & Toast
├── components/                   # Reusable UI components
│   ├── BarcodeModal.tsx          # Barcode label display & print modal
│   ├── DateRangeFilter.tsx       # Date range filtering with preset shortcuts
│   ├── Sidebar.tsx               # Navigation menu with low-stock badge
│   ├── Toast.tsx                 # Reactive notification alerts
│   ├── Topbar.tsx                # Header bar, user status, logout triggers
│   └── ui.tsx                    # Shared component library (Cards, Tables, Buttons, etc.)
├── context/                      # React Context for global state
│   └── StoreContext.tsx          # Centralized store (products, scan logs, vendors, quotations, auth)
├── lib/                          # Server utilities & shared helpers
│   ├── auth.ts                   # JWT cookie verification & role authorization (`requireAuth`)
│   ├── mongodb.ts                # Singleton MongoDB/Mongoose connection manager
│   └── numberToWords.ts          # Indian numbering format converter (Lakhs, Crores) for invoices
├── models/                       # Mongoose database models
│   ├── AuditLog.ts               # Stocktaking audit snapshots & discrepancies
│   ├── MonthlyCustomer.ts        # Credit customers & aggregate volume
│   ├── MonthlyPurchase.ts        # Unpaid/Paid line items on customer tabs
│   ├── Order.ts                  # Completed sales orders & consolidated invoices
│   ├── Product.ts                # Products, stock (`inscans`, `outscans`, `qty`), price tiers, HSN
│   ├── Quotation.ts              # Price estimates, item breakdown, conversion status
│   ├── ScanLog.ts                # In/Out transaction audit trail
│   ├── User.ts                   # Operators/Admins, hashed passwords, reset tokens
│   └── Vendor.ts                 # Supplier directory
├── public/                       # Static public assets
├── scripts/                      # DB utilities (seeds, checks, quantity fixers)
├── types/                        # TypeScript definitions
│   └── index.ts                  # Shared interfaces (Product, Order, Quotation, etc.)
├── middleware.ts                 # Edge route protection & token authentication redirect
└── next.config.ts                # Next.js framework configuration
```

---

## 2. High-Level System Architecture

The application adopts a hybrid client-server model built on Next.js App Router:

```mermaid
flowchart TD
    subgraph ClientBrowser ["Client Browser (React 19)"]
        UI["UI Pages / Components"]
        SC["StoreContext (Global State & Cache)"]
        PrintEngine["Print Engine (#print-bill-area)"]
    end

    subgraph EdgeMiddleware ["Next.js Middleware"]
        MW["middleware.ts (Route Guard)"]
    end

    subgraph ServerlessAPI ["Next.js API Routes (Node.js)"]
        AuthLayer["lib/auth.ts (requireAuth)"]
        Routes["API Handlers (/api/*)"]
        DBConn["lib/mongodb.ts (Connection Pool)"]
    end

    subgraph DatabaseLayer ["MongoDB Atlas (Cloud)"]
        MModels["Mongoose Models"]
        Collections[("Collections: Products, Orders, Ledger, etc.")]
    end

    UI -->|"User Actions"| SC
    UI -->|"Print Invoice"| PrintEngine
    SC -->|"HTTP fetch (REST)"| MW
    MW -->|"Authorized Requests"| Routes
    Routes -->|"Verify Token & Role"| AuthLayer
    Routes -->|"Query / Mutate"| DBConn
    DBConn --> MModels
    MModels --> Collections
    Collections -->|"Updated Docs"| Routes
    Routes -->|"JSON Response"| SC
    SC -->|"Rerender State"| UI
```

---

## 3. Data Flow & Core Mechanisms

### A. Authentication & Session Flow
1. **Login**: User submits credentials to `POST /api/auth/login`. The endpoint validates against `models/User.ts` using `bcryptjs` and signs a JWT cookie (`token`) valid for 7 days.
2. **Edge Route Protection (`middleware.ts`)**: Every request to dashboard pages is intercepted. Requests lacking the `token` cookie are redirected to `/login`. Logged-in users attempting to access auth pages are redirected to dashboard root `/`.
3. **API Authorization (`lib/auth.ts`)**: Protected API endpoints execute `requireAuth(req, ['Admin', 'Operator'])`. This validates the JWT signature, loads the user from MongoDB, and enforces role-based access control (RBAC).
4. **Client Auth State (`StoreContext.tsx`)**: Validates session on mount via `/api/auth/me` with local storage fallback (`user_cache`) to prevent SSR hydration flicker.

### B. Inventory & Barcode Scanning Lifecycle
Every product has a unique MongoDB ID. The system generates barcodes formatted as `AG-<productIdEnd>`.
- **In-Scan (`/in-scan`, `POST /api/scan`)**:
  - Increments `product.qty` and `product.inscans`.
  - Sets `product.isInscanned = true`.
  - Appends an audit entry to `ScanLog` with `type: 'in'`.
- **Out-Scan / POS (`/out-scan`, `POST /api/scan`)**:
  - Validates available stock (`inscans >= requestedQty`).
  - Atomically decrements `product.qty` and `product.inscans`, and increments `product.outscans`.
  - Records an outbound `ScanLog` entry with `customer` name.
  - Automatically clears from stock and produces an immediate printable bill.

### C. Multi-Tier Pricing Architecture
Products carry four distinct price points to accommodate Indian retail and wholesale trade dynamics:
1. **Landing Price (`landingPrice`)**: Internal procurement cost from manufacturers/distributors.
2. **Customer Price (`customerPrice`)**: Standard retail shelf selling price.
3. **Partner / Painter Price (`ppPrice`)**: Discounted trade price for contractors and painters.
4. **MRP (`mrpPrice`)**: Maximum Retail Price printed on manufacturer packaging.

Revenue metrics aggregated on the Dashboard (`/api/stats`) categorize sales across these four tiers.

---

## 4. Key Specialized Modules

### A. Monthly Customers & Ledger Module (`/monthly-customers/ledger`)
This module services regular contractors and repeat business accounts purchasing on credit:
1. **Staged Cart (Pending List)**: Operators scan or search items, choose the applicable pricing tier (`customerPrice`, `ppPrice`, etc.), and stage them in a client-side pending list. Real-time validation checks stock against `product.inscans`.
2. **Bulk Tab Addition (`POST /api/monthly-customers/[id]/bulk-purchases`)**:
   - Executes an atomic MongoDB update loop: decrements product stock, logs outbound scan logs (`ScanLog`), and creates individual `MonthlyPurchase` line items with `status: 'Unpaid'`.
   - Increments `MonthlyCustomer.totalPurchasedQty`.
3. **Consolidated Billing (`POST /api/monthly-customers/[id]/generate-bill`)**:
   - Aggregates all `Unpaid` purchases for the customer.
   - Calculates subtotal and optional 18% GST (CGST 9% + SGST 9%).
   - Creates a persistent `Order` record with items breakdown.
   - Atomically updates all associated `MonthlyPurchase` records to `status: 'Paid'` and links them to the new `billId`.
   - Resets `MonthlyCustomer.totalPurchasedQty` to `0`.
4. **Historical Bill Inspection**: Clicking past bills in the ledger loads line items directly from the database and renders the official printable tax invoice.

### B. Quotations Engine (`/quotations`)
Provides structured estimates for prospective painting jobs and large contract orders:
- Supports multi-product drafting with custom quantity, price tier, and HSN codes.
- Computes real-time GST (18%) and subtotal previews.
- Generates customer quotation memos with terms and conditions.
- **Quotation-to-Order Conversion**: Converts approved quotations directly into finalized sales orders without re-entering items.

### C. Indian GST Invoice & Print Engine
Standardized print layout styled for Indian GST compliance and physical cash memo vouchers:
- **Print Isolation**: `@media print` rules hide navigational headers, sidebars, and buttons, isolating `#print-bill-area`.
- **Statutory Details**:
  - Company branding: AG Enterprises, Saidapur 585221, Karnataka.
  - State code: Karnataka (`29`).
  - Dual tax split: CGST (`9%`) and SGST (`9%`).
  - HSN/SAC codes displayed per line item.
  - Buyer GSTIN tracking (`customerGst`).
- **Currency in Words**: Employs `lib/numberToWords.ts` using the Indian numbering system (Lakhs, Crores) to output legally required formatted text (e.g., *"Five Thousand Four Hundred Only"*).

---

## 5. Database Schema Summary

The database consists of 9 core Mongoose collections:

| Collection | Schema File | Primary Purpose |
|---|---|---|
| **Product** | `models/Product.ts` | SKUs, inventory counts (`qty`, `inscans`, `outscans`), 4 price tiers, `size`, `hsn`, `vendor`. |
| **ScanLog** | `models/ScanLog.ts` | Complete chronological audit log of every barcode scan event (`in` or `out`). |
| **Order** | `models/Order.ts` | Finalized sales transactions, customer details, GST amounts, line-item snapshot array. |
| **MonthlyCustomer** | `models/MonthlyCustomer.ts` | Ledger customer profiles, phone numbers, total accumulated volume. |
| **MonthlyPurchase** | `models/MonthlyPurchase.ts` | Line-item purchases on customer credit tabs (`Unpaid` / `Paid`), linked to `billId`. |
| **Quotation** | `models/Quotation.ts` | Estimates and price quotes, conversion flag (`isConverted`), item details with HSN. |
| **Vendor** | `models/Vendor.ts` | Verified supplier registry. |
| **AuditLog** | `models/AuditLog.ts` | Snapshot records of stock counts, total sold, and inventory discrepancies. |
| **User** | `models/User.ts` | System accounts (`Admin`, `Operator`), hashed passwords, password reset tokens & OTPs. |

For detailed field specifications, see [DATABASE_SCHEMA.md](file:///c:/Users/yerim/Desktop/billing-software/agnportal/AI%20AGENT/DATABASE_SCHEMA.md).

---

## 6. Agent Architecture & Development Guidelines

The repository includes specialized directories to guide AI agents and automated development:

### `.agents/` (Ponytail Framework)
Located at `.agents/plugins/ponytail/`, this houses the **Ponytail** agent plugin. It enforces high-discipline engineering patterns:
- **Understand Before Editing**: Trace the complete data flow from UI through context to API and database before proposing diffs.
- **Minimal Diffs**: Prefer smallest surgical changes over sprawling refactors.
- **Root-Cause Resolution**: Fix the core shared functions rather than applying superficial patches across callers.
- **Preserve Real-World Data**: Zero tolerance for destructive migrations, dropped collections, or unverified arithmetic changes.

### `AI AGENT/` (Documentation Suite)
A dedicated knowledge base for AI coding agents:
- `architecture.md`: System layout, operational principles, and end-to-end flows (this file).
- `DATABASE_SCHEMA.md`: Canonical database model specifications.
- `API_DOCUMENTATION.md`: REST API endpoint contracts and payloads.
- `rules.md`: Mathematical precision, floating-point rounding safeguards, and stateless reliability rules.
