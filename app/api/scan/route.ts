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
    
    const product = await Product.findById(productId);
    if (!product) return NextResponse.json({ error: 'Product not found' }, { status: 404 });
    
    if (type === 'out' && product.qty < qty) {
      return NextResponse.json({ error: 'Insufficient stock' }, { status: 400 });
    }
    
    if (type === 'in') {
      product.qty += qty;
      product.inscans += qty;
      product.isInscanned = true;
    } else {
      product.qty -= qty;
      product.outscans += qty;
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
