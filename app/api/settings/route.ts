import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import StoreSettings from '@/models/StoreSettings';
import { requireAuth } from '@/lib/auth';

const DEFAULT_SETTINGS = {
  companyName: 'AG Enterprises',
  address: 'Saidapur, Karnataka 585221, India',
  gstin: '29GQFPP3638Q1ZT',
  phone: '+91 86604 11135',
  placeOfSupply: 'Karnataka (29)',
};

export async function GET(req: NextRequest) {
  try {
    const auth = await requireAuth(req);
    if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });

    await dbConnect();
    const doc = await StoreSettings.findOne({ key: 'default' }).lean();
    if (!doc) {
      return NextResponse.json(DEFAULT_SETTINGS);
    }
    return NextResponse.json({
      companyName: doc.companyName || DEFAULT_SETTINGS.companyName,
      address: doc.address || DEFAULT_SETTINGS.address,
      gstin: doc.gstin ?? DEFAULT_SETTINGS.gstin,
      phone: doc.phone ?? DEFAULT_SETTINGS.phone,
      placeOfSupply: doc.placeOfSupply ?? DEFAULT_SETTINGS.placeOfSupply,
    });
  } catch (error) {
    console.error('Settings GET error:', error);
    return NextResponse.json({ error: 'Failed to fetch settings' }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  try {
    const auth = await requireAuth(req, ['Admin', 'Operator']);
    if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });

    await dbConnect();
    const body = await req.json();

    const companyName = typeof body.companyName === 'string' && body.companyName.trim()
      ? body.companyName.trim()
      : DEFAULT_SETTINGS.companyName;
    const address = typeof body.address === 'string' ? body.address.trim() : '';
    const gstin = typeof body.gstin === 'string' ? body.gstin.trim().toUpperCase() : '';
    const phone = typeof body.phone === 'string' ? body.phone.trim() : '';
    const placeOfSupply = typeof body.placeOfSupply === 'string' ? body.placeOfSupply.trim() : '';

    const updated = await StoreSettings.findOneAndUpdate(
      { key: 'default' },
      {
        $set: {
          key: 'default',
          companyName,
          address,
          gstin,
          phone,
          placeOfSupply,
        },
      },
      { upsert: true, new: true }
    ).lean();

    return NextResponse.json({
      companyName: updated.companyName,
      address: updated.address,
      gstin: updated.gstin,
      phone: updated.phone,
      placeOfSupply: updated.placeOfSupply,
    });
  } catch (error) {
    console.error('Settings PUT error:', error);
    return NextResponse.json({ error: 'Failed to save settings' }, { status: 500 });
  }
}
