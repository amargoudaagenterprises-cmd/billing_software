import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import Order from '@/models/Order';
import ScanLog from '@/models/ScanLog';
import { requireAuth } from '@/lib/auth';

export async function GET(req: NextRequest) {
  try {
    const auth = await requireAuth(req, ['Admin', 'Operator']);
    if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });

    await dbConnect();

    // Calculate exact IST day boundaries (UTC+5:30)
    const now = new Date();
    const istOffsetMs = 5.5 * 60 * 60 * 1000;
    const istNow = new Date(now.getTime() + istOffsetMs);
    const y = istNow.getUTCFullYear();
    const m = istNow.getUTCMonth();
    const d = istNow.getUTCDate();

    const startOfTodayUtc = new Date(Date.UTC(y, m, d, 0, 0, 0, 0) - istOffsetMs);
    const endOfTodayUtc = new Date(Date.UTC(y, m, d, 23, 59, 59, 999) - istOffsetMs);
    const dateLabel = `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;

    const [todayOrders, paidOrdersToday, todayScans] = await Promise.all([
      Order.find({
        time: { $gte: startOfTodayUtc, $lte: endOfTodayUtc },
      }).lean(),
      Order.find({
        status: 'Paid',
        $or: [
          { paidAt: { $gte: startOfTodayUtc, $lte: endOfTodayUtc } },
          { paidAt: { $exists: false }, time: { $gte: startOfTodayUtc, $lte: endOfTodayUtc } },
        ],
      }).lean(),
      ScanLog.find({
        time: { $gte: startOfTodayUtc, $lte: endOfTodayUtc },
      }).lean(),
    ]);

    let salesTotal = 0;
    for (const o of todayOrders) {
      salesTotal += Number(o.totalAmount || 0);
    }

    let cashTotal = 0;
    let upiTotal = 0;
    let otherPaidTotal = 0;
    for (const o of paidOrdersToday) {
      const amt = Number(o.totalAmount || 0);
      if (o.paymentMethod === 'UPI') {
        upiTotal += amt;
      } else if (o.paymentMethod === 'Cash') {
        cashTotal += amt;
      } else {
        otherPaidTotal += amt;
      }
    }

    let inscanUnits = 0;
    let inscanCount = 0;
    let outscanUnits = 0;
    let outscanCount = 0;

    for (const s of todayScans) {
      const qty = Number(s.qty || 0);
      if (s.type === 'in') {
        inscanUnits += qty;
        inscanCount += 1;
      } else if (s.type === 'out') {
        outscanUnits += qty;
        outscanCount += 1;
      }
    }

    return NextResponse.json({
      date: dateLabel,
      sales: {
        totalAmount: Number(salesTotal.toFixed(2)),
        orderCount: todayOrders.length,
      },
      payments: {
        totalPaid: Number((cashTotal + upiTotal + otherPaidTotal).toFixed(2)),
        cash: Number(cashTotal.toFixed(2)),
        upi: Number(upiTotal.toFixed(2)),
        other: Number(otherPaidTotal.toFixed(2)),
        paidCount: paidOrdersToday.length,
      },
      inscan: {
        totalUnits: inscanUnits,
        scanCount: inscanCount,
      },
      outscan: {
        totalUnits: outscanUnits,
        scanCount: outscanCount,
      },
    });
  } catch (e) {
    console.error('Today stats error:', e);
    return NextResponse.json({ error: 'Failed to fetch daily activity stats' }, { status: 500 });
  }
}
