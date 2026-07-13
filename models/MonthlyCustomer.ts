import mongoose, { Schema, Document } from 'mongoose';

export interface IMonthlyCustomer extends Document {
  name: string;
  mobile: string;
  address?: string;
  totalPurchasedQty: number;
  createdAt: Date;
  updatedAt: Date;
}

const MonthlyCustomerSchema: Schema = new Schema({
  name: { type: String, required: true },
  mobile: { type: String, required: true },
  address: { type: String, required: false },
  totalPurchasedQty: { type: Number, required: true, default: 0 },
}, { timestamps: true });

delete mongoose.models.MonthlyCustomer;
export default mongoose.model<IMonthlyCustomer>('MonthlyCustomer', MonthlyCustomerSchema);
