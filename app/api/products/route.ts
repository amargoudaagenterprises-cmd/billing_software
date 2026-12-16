import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import Product from '@/models/Product';
import { requireAuth } from '@/lib/auth';

export async function GET(req: NextRequest) {
  try {
    const auth = await requireAuth(req);
    if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });

    await dbConnect();
    const products = await Product.find({}).sort({ createdAt: -1 }).lean();
    const mapped = products.map((p: any) => ({ ...p, id: p._id.toString() }));
    return NextResponse.json(mapped);
  } catch (error) {
    console.error("Products GET Error:", error);
    return NextResponse.json({ error: 'Failed to fetch products' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await requireAuth(req);
    if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });

    await dbConnect();
    const body = await req.json();
    const product = await Product.create({
      name: body.name,
      size: body.size || '',
      color: body.color || '',
      price: body.customerPrice || body.price || 0,
      landingPrice: body.landingPrice || 0,
      customerPrice: body.customerPrice || 0,
      ppPrice: body.ppPrice || 0,
      mrpPrice: body.mrpPrice || 0,
      qty: body.qty,
      inscans: 0,
      outscans: 0,
      isInscanned: false,
      vendor: body.vendor || '',
      hsn: body.hsn || '',
    });
    return NextResponse.json({ ...product.toObject(), id: product._id.toString() });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to create product' }, { status: 500 });
  }
}
