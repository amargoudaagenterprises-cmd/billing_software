import { NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import MonthlyCustomer from '@/models/MonthlyCustomer';
import MonthlyPurchase from '@/models/MonthlyPurchase';

export async function GET(req: Request, { params }: any) {
  try {
    await dbConnect();
    const { id } = await params;
    const customer = await MonthlyCustomer.findById(id).lean();
    if (!customer) return NextResponse.json({ error: 'Not found' }, { status: 404 });

    const purchases = await MonthlyPurchase.find({ customerId: id }).sort({ createdAt: -1 }).lean();

    return NextResponse.json({
      customer: { ...customer, id: customer._id.toString() },
      purchases: purchases.map((p: any) => ({ ...p, id: p._id.toString(), customerId: p.customerId.toString(), productId: p.productId.toString() }))
    });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch customer data' }, { status: 500 });
  }
}
