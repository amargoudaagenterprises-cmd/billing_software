import mongoose from 'mongoose';
import * as dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });

const MonthlyCustomerSchema = new mongoose.Schema({
  name: String,
  mobile: String,
  address: String,
  totalPurchasedQty: { type: Number, default: 0 },
}, { timestamps: true });
const MonthlyCustomer = mongoose.models.MonthlyCustomer || mongoose.model('MonthlyCustomer', MonthlyCustomerSchema);

const MonthlyPurchaseSchema = new mongoose.Schema({
  customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'MonthlyCustomer' },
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

async function repair() {
  await mongoose.connect(process.env.MONGODB_URI as string);
  
  const customers = await MonthlyCustomer.find({});
  console.log(`Checking ${customers.length} customers...`);
  
  for (const c of customers) {
    const unpaid = await MonthlyPurchase.find({ customerId: c._id, status: 'Unpaid' });
    const correctQty = unpaid.reduce((sum, p) => sum + (p.qty || 0), 0);
    
    if (c.totalPurchasedQty !== correctQty) {
      console.log(`Fixing customer ${c.name}: ${c.totalPurchasedQty} -> ${correctQty}`);
      c.totalPurchasedQty = correctQty;
      await c.save();
    }
  }
  
  console.log('Done!');
  process.exit(0);
}

repair();
