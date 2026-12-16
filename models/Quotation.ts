import mongoose, { Schema, Document } from 'mongoose';

export interface IQuotation extends Document {
  customerName: string;
  customerMobile: string;
  totalAmount: number;
  taxAmount?: number;
  time: Date;
  isConverted: boolean;
  items: Array<{
    productId?: string | mongoose.Types.ObjectId;
    productName: string;
    size?: string;
    color?: string;
    qty: number;
    price: number;
    total: number;
    priceType?: string;
    hsn?: string;
  }>;
}

const QuotationSchema: Schema = new Schema({
  customerName: { type: String, required: true },
  customerMobile: { type: String, required: false },
  totalAmount: { type: Number, required: true },
  taxAmount: { type: Number, required: false, default: 0 },
  time: { type: Date, default: Date.now },
  isConverted: { type: Boolean, required: true, default: false },
  items: [{
    productId: { type: Schema.Types.ObjectId, ref: 'Product', required: false },
    productName: { type: String, required: true },
    size: { type: String, required: false, default: '' },
    color: { type: String, required: false, default: '' },
    qty: { type: Number, required: true },
    price: { type: Number, required: true },
    total: { type: Number, required: true },
    priceType: { type: String, required: false },
    hsn: { type: String, required: false }
  }]
}, { timestamps: true });

delete mongoose.models.Quotation;
export default mongoose.model<IQuotation>('Quotation', QuotationSchema);
