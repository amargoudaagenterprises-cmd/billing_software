import mongoose from 'mongoose';
import * as dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });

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
  const logs = await ScanLog.find({}).sort({ time: -1 }).limit(10).lean();
  console.log('Recent logs:', JSON.stringify(logs, null, 2));
  process.exit(0);
}
check();
