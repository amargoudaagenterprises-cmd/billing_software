import { NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import Order from '@/models/Order';
import MonthlyPurchase from '@/models/MonthlyPurchase';

export async function GET(req: Request) {
  try {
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
        orderDateFilter.$lte = new Date(endDateStr);
        purchaseDateFilter.$lte = new Date(endDateStr);
      }
      
      orderQuery.time = orderDateFilter;
      purchaseQuery.createdAt = purchaseDateFilter;
    }
    
    const orders = await Order.find(orderQuery).lean();
    
    const totals: Record<string, number> = {
      customerPrice: 0,
      landingPrice: 0,
      ppPrice: 0,
      mrpPrice: 0
    };

    orders.forEach(order => {
      if (order.priceType === 'multiple' && order.items && order.items.length > 0) {
        order.items.forEach(item => {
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

    const purchases = await MonthlyPurchase.find(purchaseQuery).lean();
    purchases.forEach(p => {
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
