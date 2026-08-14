# API Documentation

This document outlines the RESTful API endpoints available in the Next.js `app/api/` directory. All endpoints typically return JSON and require `Content-Type: application/json` for requests with a body.

---

## 1. Products API (`/api/products`)

### `GET /api/products`
Fetches all products in the database.
- **Response `200 OK`**: Array of `Product` objects.

### `POST /api/products`
Creates a new product.
- **Request Body**: 
  ```json
  {
    "name": "string",
    "landingPrice": "number",
    "customerPrice": "number",
    "ppPrice": "number",
    "mrpPrice": "number",
    "qty": "number",
    "vendor": "string (optional)"
  }
  ```
- **Response `200 OK`**: The created `Product` object.

### `PUT /api/products/[id]`
Updates an existing product's fields, or just its quantity.
- **Request Body**: (Full product object OR `{ "qty": number }`)
- **Response `200 OK`**: The updated `Product` object.

### `DELETE /api/products/[id]`
Deletes a product permanently.
- **Response `200 OK`**: Success message.

---

## 2. Scan API (`/api/scan`)

Handles inventory transactions, modifying product stock and logging the event simultaneously.

### `GET /api/scan`
Fetches all scan logs (recent activity).
- **Response `200 OK`**: Array of `ScanLog` objects.

### `POST /api/scan`
Executes an In-scan (add stock) or Out-scan (remove stock).
- **Request Body (In-scan)**:
  ```json
  {
    "productId": "string",
    "type": "in",
    "qty": "number"
  }
  ```
- **Request Body (Out-scan)**:
  ```json
  {
    "productId": "string",
    "type": "out",
    "qty": "number",
    "customer": "string"
  }
  ```
- **Response `200 OK`**: 
  ```json
  {
    "product": { ...updatedProductObject },
    "log": { ...newScanLogObject }
  }
  ```
- **Errors**: Returns `400 Bad Request` if insufficient stock during an out-scan.

---

## 3. Orders API (`/api/orders`)

Manages completed sales receipts/invoices.

### `GET /api/orders`
Fetches past orders/invoices.
- **Response `200 OK`**: Array of `Order` objects.

### `POST /api/orders`
Saves a new order/invoice into the system.
- **Request Body**: Follows the `Order` schema (typically includes `items` array, `customerName`, `totalAmount`, etc.).
- **Response `200 OK`**: Created `Order` object.

### `GET /api/orders/[id]` / `PUT /api/orders/[id]` / `DELETE /api/orders/[id]`
Standard CRUD operations for a specific order by ID.

---

## 4. Monthly Customers API (`/api/monthly-customers`)

Manages customers on a ledger or recurring billing cycle.

### `GET /api/monthly-customers`
Fetches all ledger customers.
- **Response `200 OK`**: Array of `MonthlyCustomer` objects.

### `POST /api/monthly-customers`
Adds a new ledger customer.
- **Request Body**: `{ "name": "string", "mobile": "string", "address": "string" }`
- **Response `200 OK`**: Created `MonthlyCustomer` object.

### `PUT /api/monthly-customers/[id]` / `DELETE /api/monthly-customers/[id]`
Standard CRUD for monthly customers.

---

## 5. Audit & Users APIs

### `/api/audit`
- **GET**: Fetch historical audit snapshots.
- **POST**: Triggers a new system audit calculation and saves the snapshot.

### `/api/users`
- **GET / POST / PUT / DELETE**: Manages system users and operators.

### `/api/auth`
- Handles authentication, login verification, and OTP flows. Used primarily in the `(auth)` frontend routes.
