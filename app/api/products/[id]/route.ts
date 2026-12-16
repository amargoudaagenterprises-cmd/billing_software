import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import Product from '@/models/Product';
import { requireAuth } from '@/lib/auth';

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const auth = await requireAuth(req);
    if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });

    await dbConnect();
    const body = await req.json();
    const { id } = await params;
    const updateData: any = {};
    if (body.name !== undefined) updateData.name = body.name;
    if (body.size !== undefined) updateData.size = body.size;
    if (body.color !== undefined) updateData.color = body.color;
    if (body.landingPrice !== undefined) updateData.landingPrice = body.landingPrice;
    if (body.customerPrice !== undefined) {
      updateData.customerPrice = body.customerPrice;
      updateData.price = body.customerPrice;
    }
    if (body.ppPrice !== undefined) updateData.ppPrice = body.ppPrice;
    if (body.mrpPrice !== undefined) updateData.mrpPrice = body.mrpPrice;
    if (body.qty !== undefined) updateData.qty = body.qty;
    if (body.vendor !== undefined) updateData.vendor = body.vendor;
    if (body.hsn !== undefined) updateData.hsn = body.hsn;

    const updated = await Product.findByIdAndUpdate(id, updateData, { new: true }).lean();
    if (!updated) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    return NextResponse.json({ ...updated, id: updated._id.toString() });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to update product' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const auth = await requireAuth(req, ['Admin']);
    if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });

    await dbConnect();
    const { id } = await params;
    await Product.findByIdAndDelete(id);
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to delete product' }, { status: 500 });
  }
}
