# Project Architecture and Data Flow

This document provides an overview of the folder structure and the data flow of the AGN Portal billing software project. It outlines how the frontend communicates with the backend, state management, and database models.

## 1. Folder Structure

The project follows the standard **Next.js (App Router)** directory structure with some custom folders to separate concerns cleanly:

```text
c:\Users\yerim\Desktop\billing-software\agnportal\
├── .env.local            # Environment variables (e.g., MongoDB URI, secrets)
├── app/                  # Next.js App Router pages and API routes
│   ├── (auth)/           # Authentication pages (login, reset-password, verify-otp)
│   ├── (dashboard)/      # Main application pages
│   │   ├── admin/        # Admin panel
│   │   ├── audit/        # Audit logs view
│   │   ├── in-scan/      # Inbound scanning of products
│   │   ├── monthly-customers/ # Management of monthly customers
│   │   ├── orders/       # Order management and viewing
│   │   ├── out-scan/     # Outbound scanning (sales)
│   │   └── products/     # Products management
│   └── api/              # Backend API routes connecting to MongoDB
│       ├── audit/
│       ├── auth/
│       ├── monthly-customers/
│       ├── orders/
│       ├── products/
│       ├── scan/
│       └── users/
├── components/           # Reusable React UI Components
│   ├── BarcodeModal.tsx
│   ├── DateRangeFilter.tsx # Reusable start/end date filter for tables
│   ├── Sidebar.tsx
│   ├── Toast.tsx
│   ├── Topbar.tsx
│   └── ui.tsx            # Base UI elements (buttons, inputs, etc.)
├── context/              # React Context for global state management
│   └── StoreContext.tsx  # Centralized store (products, scan logs, scanning logic)
├── lib/                  # Utility libraries and core configurations
│   └── mongodb.ts        # Database connection utility (Mongoose/MongoDB)
├── models/               # Mongoose database schemas
│   ├── AuditLog.ts
│   ├── MonthlyCustomer.ts
│   ├── MonthlyPurchase.ts
│   ├── Order.ts
│   ├── Product.ts
│   ├── ScanLog.ts
│   └── User.ts
└── types/                # TypeScript interface and type definitions
    └── index.ts
```

---

## 2. Data Flow and Connections

The application uses a **Client-Server Architecture** primarily operating within the Next.js framework (combining React frontend and Node.js serverless backend).

### A. High-Level Flow

1. **Client (React/Next.js)**: Users interact with the UI (e.g., Scanning a product on the Out-Scan page).
2. **Global State (`StoreContext.tsx`)**: The UI triggers a function in the context. The context sends an HTTP request (`fetch`) to the Next.js API Routes.
3. **API Routes (`app/api/`)**: The server receives the request, connects to the database via `lib/mongodb.ts`, and uses the appropriate Mongoose model to read/write data.
4. **Database (MongoDB Atlas)**: Data is persistently stored.
5. **Response**: The API returns JSON data back to `StoreContext.tsx`, which updates the local React state, automatically reflecting changes on the UI.

### B. Detailed Component Connections

#### State Management (`StoreContext.tsx`)
- On initial load, it fetches all products (`/api/products`) and scan logs (`/api/scan`).
- It holds the state for: `products`, `scanLog`, `toast` notifications, and sidebar visibility.
- Exposes critical functions to the application:
  - `doInscan(productId, qty)`
  - `doOutscan(productId, qty, customer)`
  - `addProduct(...)`, `updateProduct(...)`, `deleteProduct(...)`

#### Database Models (`models/`)
The database collections enforce strict schemas using Mongoose:
- **Product**: Core inventory entity. Tracks `qty` (quantity), pricing, and vendor details.
- **ScanLog**: Tracks every transaction (In-scan or Out-scan). Linked to `Product`.
- **Order**: Aggregates outbound transactions into invoices/orders.
- **MonthlyCustomer / MonthlyPurchase**: Tracks recurring customers and their ledger.
- **AuditLog / User**: Handles user tracking and permissions.

#### Scanning Data Flow Example (Out-Scan)
1. User enters a barcode/productId and quantity on the `app/(dashboard)/out-scan/page.tsx` page.
2. The page calls `doOutscan` from `StoreContext`.
3. `StoreContext` makes a `POST /api/scan` request with `{ productId, type: 'out', qty, customer }`.
4. `app/api/scan/route.ts` runs on the server:
   - Validates the request.
   - Decrements the `Product` quantity in the database.
   - Creates a new `ScanLog` entry of type 'out'.
   - Returns the updated Product and new ScanLog back to the client.
5. `StoreContext` receives the updated data, modifies its local arrays, and triggers a re-render. The UI instantly shows the newly reduced stock.

### C. Printing and Bill Generation Module

The application uses specialized print-only CSS (`@media print`) combined with React components to generate traditional Indian "CASH MEMO" style bills. 

1. **Isolation Strategy**: When a user clicks "Print", the application hides all standard UI elements (Sidebar, Topbar, filters, buttons) by setting them to `display: none !important`.
2. **Bill Layout**: A hidden or modal `div` with the ID `#print-bill-area` becomes absolutely positioned and visible. This div is styled exactly like a physical cash memo, including:
   - **Header**: AG ENTERPRISES branding, shop address, and contact info.
   - **Customer Details**: Dynamic injection of customer name and mobile.
   - **Tabular Data**: Precise grid lines for SL.No, PARTICULARS, QTY, RATE, and AMOUNT.
   - **Calculations**: Auto-calculated Subtotal, optional 18% GST Tax, and Final Grand Total.
   - **Footer**: Static "Terms and Conditions" and "Authorized Signatory" fields.
3. **Locations**: This traditional bill preview is integrated across multiple modules:
   - `out-scan`: Triggered instantly after a successful outbound transaction.
   - `orders`: Triggered when reviewing historical completed invoices.
   - `monthly-customers/ledger`: Can print consolidated monthly bills, or historical line-item bills filtered by date using the `DateRangeFilter` component.
