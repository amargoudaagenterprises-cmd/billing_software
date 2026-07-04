import { NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import AuditLog from '@/models/AuditLog';

export async function GET() {
  try {
    await dbConnect();
    // Return the most recent audit log
    const latestAudit = await AuditLog.findOne().sort({ date: -1 });
    return NextResponse.json(latestAudit || { date: null });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch audit log' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    await dbConnect();
    const body = await req.json();
    const { totalSKUs, totalRemaining, totalSold, lowStockCount, discrepancies } = body;

    const newAudit = await AuditLog.create({
      totalSKUs,
      totalRemaining,
      totalSold,
      lowStockCount,
      discrepancies
    });

    return NextResponse.json(newAudit, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to create audit log' }, { status: 500 });
  }
}
