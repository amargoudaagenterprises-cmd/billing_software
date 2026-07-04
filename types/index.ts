export interface Product {
  id: string;
  name: string;
  price: number;
  qty: number;
  inscans: number;
  outscans: number;
  isInscanned: boolean;
}

export interface ScanLogEntry {
  time: Date;
  product: string;
  type: 'in' | 'out';
  qty: number;
  customer: string;
}

export type ToastType = 'success' | 'error' | 'warn' | 'info';

export interface ToastState {
  message: string;
  type: ToastType;
  visible: boolean;
}
