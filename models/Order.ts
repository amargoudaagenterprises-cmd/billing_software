import mongoose, { Schema, Document } from 'mongoose';

export interface IOrder extends Document {
  customerName: string;
  customerMobile: string;
  productName: string;
  qty: number;
  price: number;
  totalAmount: number;
  priceType?: string;
  status: string;
  time: Date;
}

const OrderSchema: Schema = new Schema({
  customerName: { type: String, required: true },
  customerMobile: { type: String, required: false },
  productName: { type: String, required: true },
  qty: { type: Number, required: true },
  price: { type: Number, required: true },
  totalAmount: { type: Number, required: true },
  priceType: { type: String, required: false },
  status: { type: String, required: true, default: 'Paid' },
  time: { type: Date, default: Date.now },
}, { timestamps: true });

delete mongoose.models.Order;
export default mongoose.model<IOrder>('Order', OrderSchema);
