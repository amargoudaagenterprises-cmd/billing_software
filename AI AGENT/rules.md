# Project Rules & Mathematical Strictness

Since this is a **Billing Software**, absolute precision and zero-failure tolerance are required for all numerical calculations and data processing.

## 1. Absolute Precision in Calculations
- **Never rely on client-side approximations** for final billing. The backend API is the absolute source of truth for pricing, totals, and tax calculations.
- **Floating-Point Precision:** JavaScript has known issues with floating-point math (e.g., `0.1 + 0.2 = 0.30000000000000004`). All monetary calculations must use safe handling (e.g., rounding to 2 decimal places using `Number(value.toFixed(2))` or converting amounts to integers like cents/paise before math).
- **Validation:** Always validate `qty`, `price`, `total`, and `taxAmount` before saving to the database.

## 2. Stateless Reliability
- **No Cookie Reliance for Critical Data:** Never use cookies or local storage to store price or final calculation logic. These can be manipulated or cleared.
- **Atomic Operations:** When updating stock (in-scan or out-scan), use database-level atomic operations (like MongoDB's `$inc` where possible) instead of fetching a value and writing it back, to avoid race conditions.

## 3. Data Integrity & Validation
- Ensure all models strictly enforce data types (e.g., `totalAmount: { type: Number, required: true }`).
- Never allow a stock quantity (`qty`) to drop below 0 unless explicitly configured as a feature (like backorders).
- Always ensure `total = (price * qty) + taxAmount`.

## 4. Development Protocol
- Before modifying any endpoint related to `/api/orders`, `/api/scan`, or `/api/products` (pricing), explicitly test the calculation logic.
- Do not make assumptions about data inputs; assume inputs can be malformed and strictly validate them on the server side.
