import mongoose from 'mongoose';
import * as dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });

const ProductSchema = new mongoose.Schema({
  name: String,
  landingPrice: Number,
  customerPrice: Number,
  pcPrice: Number,
  qty: Number,
  inscans: Number,
  outscans: Number,
  vendor: String,
  isInscanned: Boolean,
});
const Product = mongoose.models.Product || mongoose.model('Product', ProductSchema);

const ScanLogSchema = new mongoose.Schema({
  product: String,
  type: String,
  qty: Number,
  customer: String,
  time: { type: Date, default: Date.now },
});
const ScanLog = mongoose.models.ScanLog || mongoose.model('ScanLog', ScanLogSchema);

async function check() {
  await mongoose.connect(process.env.MONGODB_URI as string);
  const products = await Product.find({ name: /maggi/i }).lean();
  console.log('Maggi products:', JSON.stringify(products, null, 2));
  const logs = await ScanLog.find({ product: /maggi/i }).lean();
  console.log('Maggi logs:', JSON.stringify(logs, null, 2));
  process.exit(0);
}
check();
