import mongoose, { Schema, Document } from 'mongoose';

export interface IVendor extends Document {
  name: string;
  createdAt: Date;
  updatedAt: Date;
}

const VendorSchema: Schema = new Schema({
  name: { type: String, required: true, unique: true },
}, { timestamps: true });

delete mongoose.models.Vendor;
export default mongoose.model<IVendor>('Vendor', VendorSchema);
