import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import Quotation from '@/models/Quotation';
import { requireAuth } from '@/lib/auth';

export async function GET(req: NextRequest) {
  try {
    const auth = await requireAuth(req);
    if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });

    await dbConnect();
    const quotations = await Quotation.find({}).sort({ time: -1 }).lean();
    const mapped = quotations.map((q: any) => ({ ...q, id: q._id.toString() }));
    return NextResponse.json(mapped);
  } catch (error) {
    console.error("Quotations GET Error:", error);
    return NextResponse.json({ error: 'Failed to fetch quotations' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await requireAuth(req);
    if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });

    await dbConnect();
    const body = await req.json();
    
    if (!body.customerName) {
        return NextResponse.json({ error: 'Customer name is required' }, { status: 400 });
    }
    
    const quotation = await Quotation.create({
      customerName: body.customerName,
      customerMobile: body.customerMobile || '',
      totalAmount: body.totalAmount,
      taxAmount: body.taxAmount || 0,
      isConverted: false,
      items: body.items || [],
    });
    
    return NextResponse.json({ ...quotation.toObject(), id: quotation._id.toString() });
  } catch (error) {
    console.error("Quotations POST Error:", error);
    return NextResponse.json({ error: 'Failed to create quotation' }, { status: 500 });
  }
}
