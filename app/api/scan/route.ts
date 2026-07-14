import { NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import Product from '@/models/Product';
import ScanLog from '@/models/ScanLog';

export async function GET() {
  try {
    await dbConnect();
    const logs = await ScanLog.find({}).sort({ time: -1 }).limit(100).lean();
    return NextResponse.json(logs);
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch scan logs' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    await dbConnect();
    const { productId, type, qty, customer } = await req.json();
    
    if (!qty || qty <= 0) {
      return NextResponse.json({ error: 'Quantity must be greater than 0' }, { status: 400 });
    }

    const product = await Product.findById(productId);
    if (!product) return NextResponse.json({ error: 'Product not found' }, { status: 404 });
    
    if (type === 'out' && product.inscans < qty) {
      return NextResponse.json({ error: 'Insufficient stock in In-scan Qty' }, { status: 400 });
    }
    
    if (type === 'in') {
      if (product.inscans + qty > product.qty) {
        return NextResponse.json({ error: `Cannot in-scan. Max capacity is ${product.qty} (Currently ${product.inscans} in stock)` }, { status: 400 });
      }
      product.inscans += qty;
      product.isInscanned = true;
    } else {
      product.inscans -= qty;
      product.outscans += qty;
      product.qty -= qty; // Deduct from total stock
    }
    await product.save();
    
    const log = await ScanLog.create({
      product: product.name,
      type,
      qty,
      customer: customer || '-',
    });
    
    return NextResponse.json({ product: { ...product.toObject(), id: product._id.toString() }, log });
  } catch (error) {
    return NextResponse.json({ error: 'Scan operation failed' }, { status: 500 });
  }
}
