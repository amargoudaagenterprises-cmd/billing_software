import mongoose from 'mongoose';
import * as dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });

const ProductSchema = new mongoose.Schema({
  name: String,
  landingPrice: Number,
  customerPrice: Number,
  ppPrice: Number,
  qty: Number,
  inscans: Number,
  outscans: Number,
  vendor: String,
  isInscanned: Boolean,
});
const Product = mongoose.models.Product || mongoose.model('Product', ProductSchema);

async function check() {
  await mongoose.connect(process.env.MONGODB_URI as string);
  const products = await Product.find({ name: /egg/i }).lean();
  console.log('Egg products:', JSON.stringify(products, null, 2));
  process.exit(0);
}
check();
