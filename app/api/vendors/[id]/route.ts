import { NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import Vendor from '@/models/Vendor';

export async function DELETE(req: Request, { params }: any) {
  try {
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
