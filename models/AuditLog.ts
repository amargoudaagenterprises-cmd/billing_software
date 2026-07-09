import mongoose, { Schema, Document } from 'mongoose';

export interface IAuditLog extends Document {
  date: Date;
  totalSKUs: number;
  totalRemaining: number;
  totalSold: number;
  lowStockCount: number;
  discrepancies: Array<{
    productId: string;
    productName: string;
    inScans: number;
    outScans: number;
    remaining: number;
    missing: number;
  }>;
}

const AuditLogSchema: Schema = new Schema({
  date: { type: Date, required: true, default: Date.now },
  totalSKUs: { type: Number, required: true },
  totalRemaining: { type: Number, required: true },
  totalSold: { type: Number, required: true },
  lowStockCount: { type: Number, required: true },
  discrepancies: [{
    productId: { type: String, required: true },
    productName: { type: String, required: true },
    inScans: { type: Number, required: true },
    outScans: { type: Number, required: true },
    remaining: { type: Number, required: true },
    missing: { type: Number, required: true }
  }]
}, { timestamps: true });

if (mongoose.models.AuditLog) {
  delete mongoose.models.AuditLog;
}
export default mongoose.model<IAuditLog>('AuditLog', AuditLogSchema);
