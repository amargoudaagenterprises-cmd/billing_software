import mongoose, { Schema, Document } from 'mongoose';

export interface IStoreSettings extends Document {
  key: string;
  companyName: string;
  address: string;
  gstin: string;
  phone: string;
  placeOfSupply: string;
  updatedAt: Date;
}

const StoreSettingsSchema: Schema = new Schema(
  {
    key: { type: String, required: true, unique: true, default: 'default' },
    companyName: { type: String, required: true, default: 'AG Enterprises' },
    address: { type: String, required: true, default: 'Saidapur, Karnataka 585221, India' },
    gstin: { type: String, required: false, default: '29GQFPP3638Q1ZT' },
    phone: { type: String, required: false, default: '+91 86604 11135' },
    placeOfSupply: { type: String, required: false, default: 'Karnataka (29)' },
  },
  { timestamps: true }
);

delete mongoose.models.StoreSettings;
export default mongoose.model<IStoreSettings>('StoreSettings', StoreSettingsSchema);
