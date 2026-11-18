# Database Schema Documentation

This document outlines the Mongoose models and their corresponding MongoDB schemas used in the AGN Portal application.

---

## 1. Product (`models/Product.ts`)
Stores the main inventory items, pricing tiers, paint packaging size, HSN classification, and scan statistics.

| Field | Type | Required | Default | Description |
|---|---|---|---|---|
| `name` | String | Yes | - | Name of the product / paint item. |
| `size` | String | No | `''` | Packaging or unit volume (e.g., '1L', '4L', '10L', '20L', '500ml'). |
| `price` | Number | Yes | - | Fallback / active base price. |
| `landingPrice` | Number | Yes | `0` | Cost of the product to the store from supplier. |
| `customerPrice` | Number | Yes | `0` | Standard retail selling price. |
| `ppPrice` | Number | Yes | `0` | Painter Partner / contractor discounted price. |
| `mrpPrice` | Number | Yes | `0` | Maximum Retail Price printed on packaging. |
| `qty` | Number | Yes | `0` | Current physical stock count. |
| `inscans` | Number | Yes | `0` | Total units scanned in (available stock balance). |
| `outscans` | Number | Yes | `0` | Total units scanned out / sold. |
| `isInscanned` | Boolean | Yes | `false` | Indicates whether the product has been processed through inbound scanning. |
| `vendor` | String | No | `''` | Name of the supplier / vendor. |
| `hsn` | String | No | `''` | Harmonized System of Nomenclature (HSN) code for GST tax filing. |
| `timestamps` | - | - | Auto | Automatically tracks `createdAt` and `updatedAt`. |

---

## 2. ScanLog (`models/ScanLog.ts`)
Records every individual scan transaction (inbound or outbound) for complete inventory audit trails.

| Field | Type | Required | Default | Description |
|---|---|---|---|---|
| `time` | Date | No | `Date.now` | Timestamp of the scan event. |
| `product` | String | Yes | - | Name of the product scanned. |
| `size` | String | No | `''` | Packaging size of the item. |
| `type` | String | Yes | - | Enum: `'in'` or `'out'`. Determines stock addition or subtraction. |
| `qty` | Number | Yes | - | Quantity scanned during this event. |
| `customer` | String | Yes | - | Associated customer name or monthly tab identifier. |

---

## 3. Order (`models/Order.ts`)
Aggregates sales transactions, functioning as the persistent invoice / bill.

| Field | Type | Required | Default | Description |
|---|---|---|---|---|
| `productId` | ObjectId | No | - | Reference to `Product` (for single-item legacy orders). |
| `customerName` | String | Yes | - | Name of the purchasing customer. |
| `customerMobile` | String | No | - | Contact number of the customer. |
| `customerGst` | String | No | - | Customer's GSTIN / business registration number. |
| `productName` | String | Yes | - | Description / item name (or summary for consolidated orders). |
| `size` | String | No | `''` | Item size. |
| `qty` | Number | Yes | - | Aggregate or single item quantity. |
| `price` | Number | Yes | - | Subtotal or unit price. |
| `totalAmount` | Number | Yes | - | Final total payable (including applicable tax). |
| `taxAmount` | Number | No | `0` | Applied GST tax amount (typically 18%: 9% CGST + 9% SGST). |
| `priceType` | String | No | - | Price tier used (`customerPrice`, `landingPrice`, `ppPrice`, `mrpPrice`, `multiple`, `monthlyBundle`). |
| `status` | String | Yes | `'Paid'` | Status of the order. |
| `isFromQuotation` | Boolean | No | `false` | Whether this invoice was generated from a converted quotation. |
| `quotationId` | ObjectId | No | - | Reference to originating `Quotation` if converted. |
| `time` | Date | No | `Date.now` | Order / invoice timestamp. |
| `items` | Array | No | `[]` | Array of line-item objects: `{ productId, productName, size, qty, price, total, priceType }`. |
| `timestamps` | - | - | Auto | Automatically tracks `createdAt` and `updatedAt`. |

---

## 4. MonthlyCustomer (`models/MonthlyCustomer.ts`)
Tracks customers and painting contractors who purchase on a monthly credit tab / ledger basis.

| Field | Type | Required | Default | Description |
|---|---|---|---|---|
| `name` | String | Yes | - | Customer's full name. |
| `mobile` | String | Yes | - | Contact phone number. |
| `address` | String | No | - | Physical address or workshop location. |
| `totalPurchasedQty` | Number | Yes | `0` | Aggregate quantity of unpaid purchases currently on their tab. |
| `timestamps` | - | - | Auto | Automatically tracks `createdAt` and `updatedAt`. |

---

## 5. MonthlyPurchase (`models/MonthlyPurchase.ts`)
Tracks individual ledger line items charged to a `MonthlyCustomer` account.

| Field | Type | Required | Default | Description |
|---|---|---|---|---|
| `customerId` | ObjectId | Yes | - | Reference to `MonthlyCustomer`. |
| `productId` | ObjectId | Yes | - | Reference to `Product`. |
| `productName` | String | Yes | - | Name of the purchased product. |
| `size` | String | No | `''` | Packaging size. |
| `qty` | Number | Yes | - | Quantity bought. |
| `priceType` | String | Yes | - | Pricing tier applied (`customerPrice`, `landingPrice`, `ppPrice`, `mrpPrice`). |
| `price` | Number | Yes | - | Per-unit price applied at the time of purchase. |
| `total` | Number | Yes | - | Total cost for this line item (`price * qty`). |
| `taxAmount` | Number | No | `0` | Applied tax (populated upon bill consolidation). |
| `status` | String | Yes | `'Unpaid'` | Enum: `'Unpaid'` or `'Paid'`. Indicates whether the tab entry has been settled into an official bill. |
| `billId` | ObjectId | No | - | Reference to the consolidated `Order` document when billed. |
| `timestamps` | - | - | Auto | Automatically tracks `createdAt` and `updatedAt`. |

---

## 6. Quotation (`models/Quotation.ts`)
Stores estimated price quotes prepared for customers and contract projects.

| Field | Type | Required | Default | Description |
|---|---|---|---|---|
| `customerName` | String | Yes | - | Prospective customer's name. |
| `customerMobile` | String | No | `''` | Contact phone number. |
| `totalAmount` | Number | Yes | - | Estimated grand total amount. |
| `taxAmount` | Number | No | `0` | Estimated 18% GST tax amount. |
| `time` | Date | No | `Date.now` | Creation timestamp. |
| `isConverted` | Boolean | Yes | `false` | True when quotation is converted into a confirmed `Order`. |
| `items` | Array | Yes | `[]` | Array of objects: `{ productId, productName, size, qty, price, total, priceType, hsn }`. |
| `timestamps` | - | - | Auto | Automatically tracks `createdAt` and `updatedAt`. |

---

## 7. Vendor (`models/Vendor.ts`)
Maintains the directory of authorized suppliers and paint manufacturers.

| Field | Type | Required | Default | Description |
|---|---|---|---|---|
| `name` | String | Yes | - | Unique vendor / supplier business name. |
| `timestamps` | - | - | Auto | Automatically tracks `createdAt` and `updatedAt`. |

---

## 8. AuditLog (`models/AuditLog.ts`)
Snapshots of physical inventory reconciliations to detect stock shrinkage or mismatches.

| Field | Type | Required | Default | Description |
|---|---|---|---|---|
| `date` | Date | Yes | `Date.now` | Timestamp when the audit was performed. |
| `totalSKUs` | Number | Yes | - | Count of unique product SKUs inspected. |
| `totalRemaining` | Number | Yes | - | Total stock physically remaining. |
| `totalSold` | Number | Yes | - | Cumulative units sold. |
| `lowStockCount` | Number | Yes | - | Number of products at or below the low stock threshold. |
| `discrepancies` | Array | Yes | `[]` | Array of mismatch details: `{ productId, productName, inScans, outScans, remaining, missing }`. |

---

## 9. User (`models/User.ts`)
System operators and administrators with role-based access and password reset handling.

| Field | Type | Required | Default | Description |
|---|---|---|---|---|
| `name` | String | Yes | `'Admin'` | Display name of the operator. |
| `role` | String | Yes | `'Operator'` | Permission level (e.g., `'Admin'`, `'Operator'`). |
| `email` | String | Yes | - | Unique, lowercase login email. |
| `passwordHash` | String | Yes | - | Bcrypt hashed password. |
| `resetOtp` | String | No | - | 6-digit one-time password for account recovery. |
| `resetOtpExpiry` | Date | No | - | Expiration timestamp for reset OTP. |
| `resetToken` | String | No | - | Verified cryptographic token allowing password change. |
| `resetTokenExpiry` | Date | No | - | Expiration timestamp for password reset token. |
| `timestamps` | - | - | Auto | Automatically tracks `createdAt` and `updatedAt`. |
