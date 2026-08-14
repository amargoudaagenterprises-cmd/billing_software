import { NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import Product from '@/models/Product';

export async function GET() {
  try {
    await dbConnect();
    const products = await Product.find({}).sort({ createdAt: -1 }).lean();
    const mapped = products.map((p: any) => ({ ...p, id: p._id.toString() }));
    return NextResponse.json(mapped);
  } catch (error) {
    console.error("Products GET Error:", error);
    return NextResponse.json({ error: 'Failed to fetch products' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    await dbConnect();
    const body = await req.json();
    const product = await Product.create({
      name: body.name,
      size: body.size || '',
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
    });
    return NextResponse.json({ ...product.toObject(), id: product._id.toString() });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to create product' }, { status: 500 });
  }
}
