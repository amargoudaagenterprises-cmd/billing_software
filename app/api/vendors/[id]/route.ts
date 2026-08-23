import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import Vendor from '@/models/Vendor';
import { requireAuth } from '@/lib/auth';

export async function DELETE(req: NextRequest, { params }: any) {
  try {
    const auth = await requireAuth(req, ['Admin']);
    if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });

    await dbConnect();
    const { id } = await params;
    
    const deletedVendor = await Vendor.findByIdAndDelete(id);
    if (!deletedVendor) {
      return NextResponse.json({ error: 'Vendor not found' }, { status: 404 });
    }
    
    return NextResponse.json({ success: true, message: 'Vendor deleted successfully' });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
