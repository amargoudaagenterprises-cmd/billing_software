export interface Product {
  id: string;
  name: string;
  size?: string;
  price: number;
  landingPrice: number;
  customerPrice: number;
  ppPrice: number;
  mrpPrice: number;
  qty: number;
  inscans: number;
  outscans: number;
  isInscanned: boolean;
  vendor?: string;
  createdAt?: string | Date;
}

export interface ScanLogEntry {
  _id: string;
  time: string | Date;
  product: string;
  size?: string;
  type: 'in' | 'out';
  qty: number;
  customer: string;
}

export type ToastType = 'success' | 'error' | 'warn' | 'info';

export interface ToastState {
  message: string;
  type: ToastType;
  visible: boolean;
  id?: number;
}

export interface MonthlyCustomer {
  id: string;
  name: string;
  mobile: string;
  address?: string;
  totalPurchasedQty?: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface MonthlyPurchase {
  id: string;
  customerId: string;
  productId: string;
  productName: string;
  size?: string;
  qty: number;
  priceType: string;
  price: number;
  total: number;
  taxAmount?: number;
  status: 'Unpaid' | 'Paid';
  billId?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface Vendor {
  id: string;
  name: string;
  createdAt: Date;
  updatedAt: Date;
}
