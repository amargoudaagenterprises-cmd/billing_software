import mongoose, { Schema, Document } from 'mongoose';

export interface IMonthlyPurchase extends Document {
  customerId: mongoose.Types.ObjectId;
  productId: mongoose.Types.ObjectId;
  productName: string;
  size?: string;
  color?: string;
  qty: number;
  priceType: string;
  price: number;
  total: number;
  taxAmount?: number;
  status: 'Unpaid' | 'Paid';
  paymentMethod?: 'Cash' | 'UPI';
  paidAt?: Date;
  billId?: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const MonthlyPurchaseSchema: Schema = new Schema({
  customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'MonthlyCustomer', required: true },
  productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  productName: { type: String, required: true },
  size: { type: String, required: false, default: '' },
  color: { type: String, required: false, default: '' },
  qty: { type: Number, required: true },
  priceType: { type: String, required: true },
  price: { type: Number, required: true },
  total: { type: Number, required: true },
  taxAmount: { type: Number, required: false, default: 0 },
  status: { type: String, enum: ['Unpaid', 'Paid'], default: 'Unpaid', required: true },
  paymentMethod: { type: String, enum: ['Cash', 'UPI'], required: false },
  paidAt: { type: Date, required: false },
  billId: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', required: false },
}, { timestamps: true });

delete mongoose.models.MonthlyPurchase;
export default mongoose.model<IMonthlyPurchase>('MonthlyPurchase', MonthlyPurchaseSchema);
