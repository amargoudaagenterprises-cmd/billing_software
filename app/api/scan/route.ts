import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import Product from '@/models/Product';
import ScanLog from '@/models/ScanLog';
import { requireAuth } from '@/lib/auth';

export async function GET(req: NextRequest) {
  try {
    const auth = await requireAuth(req);
    if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });

    await dbConnect();
    const logs = await ScanLog.find({}).sort({ time: -1 }).limit(100).lean();
    return NextResponse.json(logs);
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch scan logs' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await requireAuth(req);
    if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });

    await dbConnect();
    const { productId, type, qty, customer } = await req.json();
    
    if (!qty || qty <= 0) {
      return NextResponse.json({ error: 'Quantity must be greater than 0' }, { status: 400 });
    }

    let product: any;

    if (type === 'out') {
      product = await Product.findOneAndUpdate(
        { _id: productId, inscans: { $gte: qty } },
        { $inc: { inscans: -qty, outscans: qty, qty: -qty } },
        { new: true }
      );
      if (!product) {
        return NextResponse.json({ error: 'Insufficient stock in In-scan Qty or Product not found' }, { status: 400 });
      }
    } else if (type === 'in') {
      product = await Product.findOneAndUpdate(
        { 
          _id: productId, 
          $expr: { $lte: [ { $add: ["$inscans", qty] }, "$qty" ] }
        },
        { $inc: { inscans: qty }, $set: { isInscanned: true } },
        { new: true }
      );

      if (!product) {
        // Either product doesn't exist, or capacity exceeded
        const p = await Product.findById(productId);
        if (!p) return NextResponse.json({ error: 'Product not found' }, { status: 404 });
        return NextResponse.json({ error: `Cannot in-scan. Max capacity is ${p.qty} (Currently ${p.inscans} in stock)` }, { status: 400 });
      }
    }
    
    const log = await ScanLog.create({
      product: product.name,
      size: product.size || '',
      color: product.color || '',
      type,
      qty,
      customer: customer || '-',
    });
    
    return NextResponse.json({ product: { ...product.toObject(), id: product._id.toString() }, log });
  } catch (error) {
    return NextResponse.json({ error: 'Scan operation failed' }, { status: 500 });
  }
}
