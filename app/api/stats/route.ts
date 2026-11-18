import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import Order from '@/models/Order';
import MonthlyPurchase from '@/models/MonthlyPurchase';
import { requireAuth } from '@/lib/auth';

export async function GET(req: NextRequest) {
  try {
    const auth = await requireAuth(req, ['Admin', 'Operator']);
    if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });

    await dbConnect();

    const { searchParams } = new URL(req.url);
    const startDateStr = searchParams.get('startDate');
    const endDateStr = searchParams.get('endDate');

    const orderQuery: any = { status: 'Paid' };
    const purchaseQuery: any = { status: 'Paid' };

    if (startDateStr || endDateStr) {
      const orderDateFilter: any = {};
      const purchaseDateFilter: any = {};
      
      if (startDateStr) {
        orderDateFilter.$gte = new Date(startDateStr);
        purchaseDateFilter.$gte = new Date(startDateStr);
      }
      if (endDateStr) {
        const eDate = new Date(endDateStr);
        if (/^\d{4}-\d{2}-\d{2}$/.test(endDateStr)) {
          eDate.setHours(23, 59, 59, 999);
        }
        orderDateFilter.$lte = eDate;
        purchaseDateFilter.$lte = eDate;
      }
      
      orderQuery.time = orderDateFilter;
      purchaseQuery.createdAt = purchaseDateFilter;
    }
    
    const [orders, purchases] = await Promise.all([
      Order.find(orderQuery).lean(),
      MonthlyPurchase.find(purchaseQuery).lean()
    ]);
    
    const totals: Record<string, number> = {
      customerPrice: 0,
      landingPrice: 0,
      ppPrice: 0,
      mrpPrice: 0
    };

    orders.forEach((order: any) => {
      if (order.priceType === 'multiple' && order.items && order.items.length > 0) {
        order.items.forEach((item: any) => {
          if (item.priceType && totals[item.priceType] !== undefined) {
            // Distribute order tax proportionally based on item's share of the subtotal
            const itemShareRatio = (order.price && order.price > 0) ? (item.total / order.price) : 0;
            const itemTax = itemShareRatio * (order.taxAmount || 0);
            totals[item.priceType] += (item.total + itemTax);
          }
        });
      } else if (order.priceType && totals[order.priceType] !== undefined) {
        totals[order.priceType] += order.totalAmount;
      }
    });

    purchases.forEach((p: any) => {
      if (p.priceType && totals[p.priceType] !== undefined) {
        totals[p.priceType] += p.total + (p.taxAmount || 0);
      }
    });

    return NextResponse.json(totals);
  } catch (e) {
    console.error('Stats error:', e);
    return NextResponse.json({ error: 'Failed to fetch stats' }, { status: 500 });
  }
}
