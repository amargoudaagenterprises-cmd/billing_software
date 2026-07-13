import { NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import MonthlyCustomer from '@/models/MonthlyCustomer';
import MonthlyPurchase from '@/models/MonthlyPurchase';
import Order from '@/models/Order';

export async function POST(req: Request, { params }: any) {
  try {
    await dbConnect();
    const { id } = await params;
    const customer = await MonthlyCustomer.findById(id);
    if (!customer) return NextResponse.json({ error: 'Customer not found' }, { status: 404 });

    const unpaidPurchases = await MonthlyPurchase.find({ customerId: id, status: 'Unpaid' });
    if (unpaidPurchases.length === 0) {
      return NextResponse.json({ error: 'No unpaid purchases to bill' }, { status: 400 });
    }

    const totalAmount = unpaidPurchases.reduce((sum, p) => sum + p.total, 0);

    const order = await Order.create({
      customerName: customer.name,
      customerMobile: customer.mobile,
      productName: `Monthly Consolidation (${unpaidPurchases.length} items)`,
      qty: unpaidPurchases.reduce((sum, p) => sum + p.qty, 0),
      price: totalAmount,
      totalAmount,
      priceType: 'monthlyBundle',
      status: 'Paid',
    });

    await MonthlyPurchase.updateMany(
      { customerId: id, status: 'Unpaid' },
      { $set: { status: 'Paid', billId: order._id } }
    );

    await MonthlyCustomer.findByIdAndUpdate(id, { $set: { totalPurchasedQty: 0 } });

    return NextResponse.json({
      order: { ...order.toObject(), _id: order._id.toString() },
      purchases: unpaidPurchases.map(p => ({ ...p.toObject(), id: p._id.toString() }))
    });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to generate bill' }, { status: 500 });
  }
}
