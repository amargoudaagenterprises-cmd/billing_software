# Database Schema Documentation

This document outlines the Mongoose models and their corresponding MongoDB schemas used in the AGN Portal application.

---

## 1. Product (`models/Product.ts`)
Stores the main inventory items, pricing details, and scan statistics.

| Field | Type | Required | Default | Description |
|---|---|---|---|---|
| `name` | String | Yes | - | Name of the product/SKU. |
| `price` | Number | Yes | - | Current active price. |
| `landingPrice` | Number | Yes | `0` | Cost of the product to the store. |
| `customerPrice` | Number | Yes | `0` | Standard selling price for customers. |
| `ppPrice` | Number | Yes | `0` | Promotional or partner price. |
| `mrpPrice` | Number | Yes | `0` | Maximum retail price printed. |
| `qty` | Number | Yes | `0` | Current stock quantity available. |
| `inscans` | Number | Yes | `0` | Total number of times this product was scanned in. |
| `outscans` | Number | Yes | `0` | Total number of times this product was scanned out. |
| `isInscanned` | Boolean | Yes | `false` | Whether it has been initially scanned into the system. |
| `vendor` | String | No | `''` | Name of the supplier/vendor. |
| `timestamps` | - | - | Auto | Automatically tracks `createdAt` and `updatedAt`. |

---

## 2. ScanLog (`models/ScanLog.ts`)
Records every individual scan event (inbound or outbound) for inventory tracking.

| Field | Type | Required | Default | Description |
|---|---|---|---|---|
| `time` | Date | No | `Date.now` | Timestamp of the scan event. |
| `product` | String | Yes | - | The ID or Name of the product scanned. |
| `type` | String | Yes | - | Enum: `'in'` or `'out'`. Determines stock addition or subtraction. |
| `qty` | Number | Yes | - | Quantity scanned during this event. |
| `customer` | String | Yes | - | Associated customer name (used mainly for out-scans). |

---

## 3. Order (`models/Order.ts`)
Aggregates sales transactions, functioning as an invoice or bill.

| Field | Type | Required | Default | Description |
|---|---|---|---|---|
| `productId` | ObjectId | No | - | Reference to `Product` (used for single-item legacy orders). |
| `customerName` | String | Yes | - | Name of the purchasing customer. |
| `customerMobile` | String | No | - | Contact number of the customer. |
| `productName` | String | Yes | - | Name of the product (for single-item orders). |
| `qty` | Number | Yes | - | Quantity (for single-item orders). |
| `price` | Number | Yes | - | Price per unit. |
| `totalAmount` | Number | Yes | - | Final total cost of the order. |
| `taxAmount` | Number | No | `0` | Applied tax to the order. |
| `priceType` | String | No | - | Identifier for which price was used (e.g., customer, pp, mrp). |
| `status` | String | Yes | `'Paid'` | Status of the order. |
| `time` | Date | No | `Date.now` | Order timestamp. |
| `items` | Array | No | `[]` | Used for multi-item carts. Array of objects containing: `productId`, `productName`, `qty`, `price`, `total`, `priceType`. |
| `timestamps` | - | - | Auto | Tracks `createdAt` and `updatedAt`. |

---

## 4. MonthlyCustomer (`models/MonthlyCustomer.ts`)
Tracks customers who purchase on a recurring, monthly, or ledger basis.

| Field | Type | Required | Default | Description |
|---|---|---|---|---|
| `name` | String | Yes | - | Customer's full name. |
| `mobile` | String | Yes | - | Contact number. |
| `address` | String | No | - | Physical address or delivery location. |
| `totalPurchasedQty` | Number | Yes | `0` | Aggregate sum of all items bought over time. |
| `timestamps` | - | - | Auto | Tracks `createdAt` and `updatedAt`. |

---

## 5. MonthlyPurchase (`models/MonthlyPurchase.ts`)
Tracks individual ledger entries or line-item purchases made by a `MonthlyCustomer`.

| Field | Type | Required | Default | Description |
|---|---|---|---|---|
| `customerId` | ObjectId | Yes | - | Reference to `MonthlyCustomer`. |
| `productId` | ObjectId | Yes | - | Reference to `Product`. |
| `productName` | String | Yes | - | Name of the product purchased. |
| `qty` | Number | Yes | - | Quantity bought. |
| `priceType` | String | Yes | - | Type of price applied. |
| `price` | Number | Yes | - | Per-unit price applied. |
| `total` | Number | Yes | - | Total cost for this line item. |
| `taxAmount` | Number | No | `0` | Applied tax. |
| `status` | String | Yes | `'Unpaid'` | Enum: `'Unpaid'` or `'Paid'`. Indicates if the ledger entry is settled. |
| `billId` | ObjectId | No | - | Reference to an `Order` document if converted to a formal bill. |
| `timestamps` | - | - | Auto | Tracks `createdAt` and `updatedAt`. |

---

## 6. AuditLog (`models/AuditLog.ts`)
Snapshots of inventory for auditing purposes to track missing or discrepant stock.

| Field | Type | Required | Default | Description |
|---|---|---|---|---|
| `date` | Date | Yes | `Date.now` | Time the audit was run. |
| `totalSKUs` | Number | Yes | - | Total unique products counted. |
| `totalRemaining` | Number | Yes | - | Total stock physically remaining. |
| `totalSold` | Number | Yes | - | Total stock sold over the period. |
| `lowStockCount` | Number | Yes | - | Number of items that hit the low stock threshold. |
| `discrepancies` | Array | Yes | `[]` | Array of mismatched items containing: `productId`, `productName`, `inScans`, `outScans`, `remaining`, `missing`. |

---

## 7. User (`models/User.ts`)
System operators and administrators for authentication.

| Field | Type | Required | Default | Description |
|---|---|---|---|---|
| `name` | String | Yes | `'Admin'` | Display name of the user. |
| `role` | String | Yes | `'Operator'`| Role for permissions (e.g., Admin, Operator). |
| `email` | String | Yes | - | Unique login email address. |
| `passwordHash` | String | Yes | - | Bcrypt hashed password. |
| `timestamps` | - | - | Auto | Tracks `createdAt` and `updatedAt`. |
