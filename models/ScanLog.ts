import mongoose, { Schema, Document } from 'mongoose';

export interface IScanLog extends Document {
  time: Date;
  product: string;
  size?: string;
  color?: string;
  type: 'in' | 'out';
  qty: number;
  customer: string;
}

const ScanLogSchema: Schema = new Schema({
  time: { type: Date, default: Date.now },
  product: { type: String, required: true },
  size: { type: String, required: false, default: '' },
  color: { type: String, required: false, default: '' },
  type: { type: String, enum: ['in', 'out'], required: true },
  qty: { type: Number, required: true },
  customer: { type: String, required: true },
});

delete mongoose.models.ScanLog;
export default mongoose.model<IScanLog>('ScanLog', ScanLogSchema);
