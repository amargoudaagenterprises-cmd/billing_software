import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import MonthlyCustomer from '@/models/MonthlyCustomer';
import { requireAuth } from '@/lib/auth';

export async function GET(req: NextRequest) {
  try {
    const auth = await requireAuth(req, ['Admin', 'Operator']);
    if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });

    await dbConnect();
    const customers = await MonthlyCustomer.find({}).sort({ createdAt: -1 }).lean();
    const mapped = customers.map((c: any) => ({ ...c, id: c._id.toString() }));
    return NextResponse.json(mapped);
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch monthly customers' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await requireAuth(req, ['Admin', 'Operator']);
    if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });

    await dbConnect();
    const { name, mobile, address } = await req.json();
    const customer = await MonthlyCustomer.create({
      name,
      mobile,
      address: address || '',
    });
    return NextResponse.json({ ...customer.toObject(), id: customer._id.toString() });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to create customer' }, { status: 500 });
  }
}
