import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import Vendor from '@/models/Vendor';
import { requireAuth } from '@/lib/auth';

export async function GET(req: NextRequest) {
  const auth = await requireAuth(req);
  if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });

  await dbConnect();
  try {
    const vendors = await Vendor.find({}).sort({ name: 1 });
    const formatted = vendors.map(v => ({
      id: v._id.toString(),
      name: v.name,
      createdAt: v.createdAt,
      updatedAt: v.updatedAt,
    }));
    return NextResponse.json(formatted);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const auth = await requireAuth(req);
  if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });

  await dbConnect();
  try {
    const { name } = await req.json();
    if (!name || typeof name !== 'string') {
      return NextResponse.json({ error: 'Valid name is required' }, { status: 400 });
    }

    // Check if vendor already exists
    const existing = await Vendor.findOne({ name: { $regex: new RegExp(`^${name}$`, 'i') } });
    if (existing) {
      return NextResponse.json({ error: 'Vendor with this name already exists' }, { status: 400 });
    }

    const vendor = await Vendor.create({ name });
    return NextResponse.json({
      id: vendor._id.toString(),
      name: vendor.name,
      createdAt: vendor.createdAt,
      updatedAt: vendor.updatedAt,
    }, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
