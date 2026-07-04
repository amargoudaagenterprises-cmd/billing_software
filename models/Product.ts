import mongoose, { Schema, Document } from 'mongoose';

export interface IProduct extends Document {
  name: string;
  price: number;
  qty: number;
  inscans: number;
  outscans: number;
  isInscanned: boolean;
}

const ProductSchema: Schema = new Schema({
  name: { type: String, required: true },
  price: { type: Number, required: true },
  qty: { type: Number, required: true, default: 0 },
  inscans: { type: Number, required: true, default: 0 },
  outscans: { type: Number, required: true, default: 0 },
  isInscanned: { type: Boolean, required: true, default: false },
}, { timestamps: true });

// Optimize for Next.js hot reload where models might be re-registered
export default mongoose.models.Product || mongoose.model<IProduct>('Product', ProductSchema);
