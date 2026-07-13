import mongoose from 'mongoose';
import * as dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });

const MonthlyPurchaseSchema = new mongoose.Schema({
  customerId: String,
  productId: String,
  productName: String,
  qty: Number,
  priceType: String,
  price: Number,
  total: Number,
  status: { type: String, enum: ['Unpaid', 'Paid'], default: 'Unpaid' },
  billId: String,
}, { timestamps: true });
const MonthlyPurchase = mongoose.models.MonthlyPurchase || mongoose.model('MonthlyPurchase', MonthlyPurchaseSchema);

async function check() {
  await mongoose.connect(process.env.MONGODB_URI as string);
  const purchases = await MonthlyPurchase.find().sort({ createdAt: -1 }).limit(10);
  console.log("Recent Monthly Purchases:");
  purchases.forEach(p => console.log(`- Qty: ${p.qty}, Name: ${p.productName}, Status: ${p.status}, Total: ${p.total}`));
  process.exit(0);
}
check();
