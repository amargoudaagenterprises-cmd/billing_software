import { NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import AuditLog from '@/models/AuditLog';
import Product from '@/models/Product';

export async function GET() {
  try {
    await dbConnect();
    // Return all audit logs, newest first
    const audits = await AuditLog.find().sort({ date: -1 });
    return NextResponse.json(audits);
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch audit log' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    await dbConnect();
    const body = await req.json();
    const { totalSKUs, totalRemaining, totalSold, lowStockCount, discrepancies, date } = body;

    const newAudit = await AuditLog.create({
      date: date ? new Date(date) : new Date(),
      totalSKUs,
      totalRemaining,
      totalSold,
      lowStockCount,
      discrepancies
    });

    // Update the actual product quantities in the database
    if (discrepancies && discrepancies.length > 0) {
      for (const item of discrepancies) {
        // Here, 'remaining' represents the physical count entered by the admin
        await Product.findByIdAndUpdate(item.productId, {
          inscans: item.remaining,
          qty: item.remaining
        });
      }
    }

    return NextResponse.json(newAudit, { status: 201 });
  } catch (error) {
    console.error('Audit Error:', error);
    return NextResponse.json({ error: 'Failed to create audit log' }, { status: 500 });
  }
}
