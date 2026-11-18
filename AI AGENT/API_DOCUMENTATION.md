# API Documentation

This document outlines the RESTful API endpoints available in the Next.js `app/api/` directory. All endpoints typically return JSON and require `Content-Type: application/json` for requests with a payload. Protected endpoints require a valid JWT `token` cookie.

---

## 1. Products API (`/api/products`)

### `GET /api/products`
Fetches all products in the database.
- **Access**: Operator / Admin
- **Response `200 OK`**: Array of `Product` objects.

### `POST /api/products`
Creates a new product item.
- **Access**: Operator / Admin
- **Request Body**: 
  ```json
  {
    "name": "Apex Ultima White",
    "size": "20L",
    "landingPrice": 3800,
    "customerPrice": 4600,
    "ppPrice": 4200,
    "mrpPrice": 5100,
    "qty": 10,
    "vendor": "Asian Paints",
    "hsn": "3209"
  }
  ```
- **Response `200 OK`**: The created `Product` object.

### `PUT /api/products/[id]`
Updates product details or adjusts quantity.
- **Access**: Operator / Admin
- **Request Body**: Full product object OR `{ "qty": number }`
- **Response `200 OK`**: The updated `Product` object.

### `DELETE /api/products/[id]`
Permanently deletes a product.
- **Access**: Admin only
- **Response `200 OK`**: `{ "message": "Product deleted" }`

---

## 2. Scan API (`/api/scan`)

Handles inventory transactions, modifying product stock and creating audit logs atomically.

### `GET /api/scan`
Fetches chronological scan log entries.
- **Response `200 OK`**: Array of `ScanLog` objects.

### `POST /api/scan`
Executes an In-scan (add stock) or Out-scan (remove stock).
- **Request Body (In-scan)**:
  ```json
  {
    "productId": "64e0...",
    "type": "in",
    "qty": 5
  }
  ```
- **Request Body (Out-scan)**:
  ```json
  {
    "productId": "64e0...",
    "type": "out",
    "qty": 2,
    "customer": "Ramesh Painter"
  }
  ```
- **Response `200 OK`**: 
  ```json
  {
    "product": { ...updatedProductObject },
    "log": { ...newScanLogObject }
  }
  ```
- **Errors**: `400 Bad Request` if insufficient stock during out-scan.

---

## 3. Orders API (`/api/orders`)

Manages finalized sales receipts and consolidated invoices.

### `GET /api/orders`
Fetches past orders.
- **Response `200 OK`**: Array of `Order` objects.

### `POST /api/orders`
Creates a new order/invoice.
- **Request Body**:
  ```json
  {
    "customerName": "Suresh Gowda",
    "customerMobile": "9876543210",
    "customerGst": "29AAAAA0000A1Z5",
    "productName": "Multiple Items (3)",
    "qty": 6,
    "price": 8400,
    "totalAmount": 9912,
    "taxAmount": 1512,
    "priceType": "customerPrice",
    "items": [
      {
        "productId": "64e0...",
        "productName": "Tractor Emulsion White",
        "size": "10L",
        "qty": 2,
        "price": 1800,
        "total": 3600,
        "priceType": "customerPrice"
      }
    ]
  }
  ```
- **Response `200 OK`**: Created `Order` object.

### `GET /api/orders/[id]` / `PUT /api/orders/[id]` / `DELETE /api/orders/[id]`
Standard CRUD operations for a specific order.

---

## 4. Monthly Customers API (`/api/monthly-customers`)

Manages credit customers and ledger tabs.

### `GET /api/monthly-customers`
Fetches all ledger customers.
- **Response `200 OK`**: Array of `MonthlyCustomer` objects.

### `POST /api/monthly-customers`
Registers a new credit customer.
- **Request Body**: `{ "name": "string", "mobile": "string", "address": "string" }`
- **Response `200 OK`**: Created `MonthlyCustomer` object.

### `GET /api/monthly-customers/[id]`
Fetches customer details along with their complete list of `MonthlyPurchase` line items.
- **Response `200 OK`**: `{ "customer": MonthlyCustomer, "purchases": MonthlyPurchase[] }`

### `POST /api/monthly-customers/[id]/bulk-purchases`
Atomically charges a staged list of items to the customer's tab. Decrements product stock, logs outbound scans, and creates `MonthlyPurchase` records with `status: 'Unpaid'`.
- **Request Body**:
  ```json
  {
    "items": [
      {
        "productId": "64e0...",
        "productName": "Apex Weatherproof",
        "size": "20L",
        "qty": 2,
        "priceType": "ppPrice",
        "price": 4200
      }
    ]
  }
  ```
- **Response `200 OK`**: `{ "processedPurchases": [{ purchase, product }] }`

### `POST /api/monthly-customers/[id]/generate-bill`
Consolidates all unpaid tab purchases into a finalized `Order`. Marks purchases as `Paid` linked to `billId`, calculates optional 18% GST, and resets customer's active quantity.
- **Request Body**:
  ```json
  {
    "applyTax": true,
    "invoiceDate": "2026-11-18",
    "customerGst": "29AAAAA0000A1Z5"
  }
  ```
- **Response `200 OK`**: `{ "order": Order, "purchases": MonthlyPurchase[] }`

### `DELETE /api/monthly-customers/[id]/purchases/[purchaseId]`
Removes an unpaid ledger line item and returns items back to stock.

---

## 5. Quotations API (`/api/quotations`)

Manages price estimates and quotations.

### `GET /api/quotations`
Fetches all saved quotations sorted by newest first.
- **Response `200 OK`**: Array of `Quotation` objects.

### `POST /api/quotations`
Creates a new quotation draft.
- **Request Body**:
  ```json
  {
    "customerName": "Anand Constructions",
    "customerMobile": "9880011223",
    "totalAmount": 28400,
    "taxAmount": 5112,
    "items": [
      {
        "productId": "64e0...",
        "productName": "Royale Luxury Emulsion",
        "size": "20L",
        "qty": 3,
        "price": 7500,
        "total": 22500,
        "priceType": "customerPrice",
        "hsn": "3209"
      }
    ]
  }
  ```
- **Response `200 OK`**: Created `Quotation` object.

### `PUT /api/quotations/[id]`
Updates quotation fields or sets `isConverted: true` upon billing.

### `DELETE /api/quotations/[id]`
Deletes a quotation (Admin only).

---

## 6. Vendors API (`/api/vendors`)

### `GET /api/vendors`
Fetches all registered suppliers in alphabetical order.

### `POST /api/vendors`
Registers a unique vendor name.
- **Request Body**: `{ "name": "Asian Paints Distributor" }`

### `DELETE /api/vendors/[id]`
Deletes a vendor from the directory.

---

## 7. Analytics & Revenue Stats API (`/api/stats`)

### `GET /api/stats`
Aggregates sales revenue partitioned across the four pricing tiers (`customerPrice`, `landingPrice`, `ppPrice`, `mrpPrice`).
- **Query Parameters**:
  - `startDate` (optional ISO date string)
  - `endDate` (optional ISO date string)
- **Response `200 OK`**:
  ```json
  {
    "customerPrice": 124500,
    "landingPrice": 45000,
    "ppPrice": 210000,
    "mrpPrice": 12000
  }
  ```

---

## 8. Authentication APIs (`/api/auth`)

- `POST /api/auth/login`: Validates credentials, sets 7-day HTTP-only JWT `token` cookie, returns `{ success: true, token, user }`.
- `GET /api/auth/me`: Reads active session from cookie and returns `{ name, email, role }`.
- `POST /api/auth/forgot-password`: Generates a 6-digit OTP stored on the user document with a 15-minute expiry.
- `POST /api/auth/verify-otp`: Validates OTP and issues a temporary password reset token.
- `POST /api/auth/reset-password`: Sets a newly bcrypt-hashed password using the reset token.

---

## 9. Audit & Users APIs

- `GET /api/audit`: Returns historical stock reconciliation logs.
- `POST /api/audit`: Takes an automated snapshot of inventory discrepancies.
- `GET /api/users`, `POST /api/users`, `PUT /api/users/[id]`, `DELETE /api/users/[id]`: Operator and Administrator account administration.
