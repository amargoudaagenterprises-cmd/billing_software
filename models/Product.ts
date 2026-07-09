import mongoose, { Schema, Document } from 'mongoose';

export interface IProduct extends Document {
  name: string;
  price: number;
  landingPrice: number;
  customerPrice: number;
  pcPrice: number;
  qty: number;
  inscans: number;
  outscans: number;
  isInscanned: boolean;
  vendor?: string;
}

const ProductSchema: Schema = new Schema({
  name: { type: String, required: true },
  price: { type: Number, required: true },
  landingPrice: { type: Number, required: true, default: 0 },
  customerPrice: { type: Number, required: true, default: 0 },
  pcPrice: { type: Number, required: true, default: 0 },
  qty: { type: Number, required: true, default: 0 },
  inscans: { type: Number, required: true, default: 0 },
  outscans: { type: Number, required: true, default: 0 },
  isInscanned: { type: Boolean, required: true, default: false },
  vendor: { type: String, required: false, default: '' },
}, { timestamps: true });

// Optimize for Next.js hot reload where models might be re-registered
delete mongoose.models.Product;
export default mongoose.model<IProduct>('Product', ProductSchema);
