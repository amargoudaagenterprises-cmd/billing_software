import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import Quotation from '@/models/Quotation';
import { requireAuth } from '@/lib/auth';

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const auth = await requireAuth(req);
    if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });

    await dbConnect();
    const body = await req.json();
    const { id } = await params;
    
    const updateData: any = {};
    if (body.customerName !== undefined) updateData.customerName = body.customerName;
    if (body.customerMobile !== undefined) updateData.customerMobile = body.customerMobile;
    if (body.totalAmount !== undefined) updateData.totalAmount = body.totalAmount;
    if (body.taxAmount !== undefined) updateData.taxAmount = body.taxAmount;
    if (body.items !== undefined) updateData.items = body.items;
    if (body.isConverted !== undefined) updateData.isConverted = body.isConverted;

    const updated = await Quotation.findByIdAndUpdate(id, updateData, { new: true }).lean();
    if (!updated) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    return NextResponse.json({ ...updated, id: updated._id.toString() });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to update quotation' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const auth = await requireAuth(req, ['Admin']);
    if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });

    await dbConnect();
    const { id } = await params;
    await Quotation.findByIdAndDelete(id);
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to delete quotation' }, { status: 500 });
  }
}
