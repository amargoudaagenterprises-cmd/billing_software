import mongoose, { Schema, Document } from 'mongoose';

export interface IOrder extends Document {
  productId?: mongoose.Types.ObjectId;
  customerName: string;
  customerMobile: string;
  customerGst?: string;
  productName: string;
  size?: string;
  color?: string;
  qty: number;
  price: number;
  totalAmount: number;
  taxAmount?: number;
  priceType?: string;
  status: string;
  paymentMethod?: 'Cash' | 'UPI';
  paidAt?: Date;
  isFromQuotation?: boolean;
  quotationId?: mongoose.Types.ObjectId;
  time: Date;
  items?: Array<{
    productId?: string | mongoose.Types.ObjectId;
    productName: string;
    size?: string;
    color?: string;
    qty: number;
    price: number;
    total: number;
    priceType?: string;
  }>;
}

const OrderSchema: Schema = new Schema({
  productId: { type: Schema.Types.ObjectId, ref: 'Product', required: false },
  customerName: { type: String, required: true },
  customerMobile: { type: String, required: false },
  customerGst: { type: String, required: false },
  productName: { type: String, required: true },
  size: { type: String, required: false, default: '' },
  color: { type: String, required: false, default: '' },
  qty: { type: Number, required: true },
  price: { type: Number, required: true },
  totalAmount: { type: Number, required: true },
  taxAmount: { type: Number, required: false, default: 0 },
  priceType: { type: String, required: false },
  status: { type: String, required: true, default: 'Paid' },
  paymentMethod: { type: String, enum: ['Cash', 'UPI'], required: false },
  paidAt: { type: Date, required: false },
  isFromQuotation: { type: Boolean, required: false, default: false },
  quotationId: { type: Schema.Types.ObjectId, ref: 'Quotation', required: false },
  time: { type: Date, default: Date.now },
  items: [{
    productId: { type: Schema.Types.ObjectId, ref: 'Product', required: false },
    productName: { type: String, required: true },
    size: { type: String, required: false, default: '' },
    color: { type: String, required: false, default: '' },
    qty: { type: Number, required: true },
    price: { type: Number, required: true },
    total: { type: Number, required: true },
    priceType: { type: String, required: false }
  }]
}, { timestamps: true });

delete mongoose.models.Order;
export default mongoose.model<IOrder>('Order', OrderSchema);
