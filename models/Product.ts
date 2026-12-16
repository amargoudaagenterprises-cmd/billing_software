import mongoose, { Schema, Document } from 'mongoose';

export interface IProduct extends Document {
  name: string;
  size?: string;
  color?: string;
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
  hsn?: string;
}

const ProductSchema: Schema = new Schema({
  name: { type: String, required: true },
  size: { type: String, required: false, default: '' },
  color: { type: String, required: false, default: '' },
  price: { type: Number, required: true },
  landingPrice: { type: Number, required: true, default: 0 },
  customerPrice: { type: Number, required: true, default: 0 },
  ppPrice: { type: Number, required: true, default: 0 },
  mrpPrice: { type: Number, required: true, default: 0 },
  qty: { type: Number, required: true, default: 0 },
  inscans: { type: Number, required: true, default: 0 },
  outscans: { type: Number, required: true, default: 0 },
  isInscanned: { type: Boolean, required: true, default: false },
  vendor: { type: String, required: false, default: '' },
  hsn: { type: String, required: false, default: '' },
}, { timestamps: true });

// Optimize for Next.js hot reload where models might be re-registered
delete mongoose.models.Product;
export default mongoose.model<IProduct>('Product', ProductSchema);
