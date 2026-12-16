import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import MonthlyCustomer from '@/models/MonthlyCustomer';
import MonthlyPurchase from '@/models/MonthlyPurchase';
import Order from '@/models/Order';
import { requireAuth } from '@/lib/auth';

export async function POST(req: NextRequest, { params }: any) {
  try {
    const auth = await requireAuth(req, ['Admin', 'Operator']);
    if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });

    await dbConnect();
    let applyTax = false;
    let invoiceDate: string | undefined;
    let customerGst: string | undefined;
    let paymentMethod: 'Cash' | 'UPI' = 'Cash';
    try {
      const body = await req.json();
      applyTax = body.applyTax || false;
      invoiceDate = body.invoiceDate;
      customerGst = body.customerGst;
      if (body.paymentMethod === 'UPI') paymentMethod = 'UPI';
    } catch(e) {}

    const { id } = await params;
    const customer = await MonthlyCustomer.findById(id);
    if (!customer) return NextResponse.json({ error: 'Customer not found' }, { status: 404 });

    const unpaidPurchases = await MonthlyPurchase.find({ customerId: id, status: 'Unpaid' });
    if (unpaidPurchases.length === 0) {
      return NextResponse.json({ error: 'No unpaid purchases to bill' }, { status: 400 });
    }

    const subtotal = unpaidPurchases.reduce((sum, p) => sum + p.total, 0);
    const taxAmount = applyTax ? subtotal * 0.18 : 0;
    const finalTotal = subtotal + taxAmount;

    let orderTime = new Date();
    if (invoiceDate) {
      if (typeof invoiceDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(invoiceDate)) {
        const [year, month, day] = invoiceDate.split('-').map(Number);
        orderTime.setFullYear(year, month - 1, day);
      } else {
        const parsed = new Date(invoiceDate);
        if (!isNaN(parsed.getTime())) {
          orderTime = parsed;
        }
      }
    }

    const order = await Order.create({
      customerName: customer.name,
      customerMobile: customer.mobile,
      customerGst: customerGst || undefined,
      productName: `Monthly Consolidation (${unpaidPurchases.length} items)`,
      qty: unpaidPurchases.reduce((sum, p) => sum + p.qty, 0),
      price: subtotal,
      totalAmount: finalTotal,
      taxAmount: taxAmount,
      priceType: 'monthlyBundle',
      status: 'Paid',
      paymentMethod,
      paidAt: orderTime,
      time: orderTime,
      items: unpaidPurchases.map(p => ({
        productId: p.productId,
        productName: p.productName,
        size: p.size || '',
        color: p.color || '',
        qty: p.qty,
        price: p.price,
        total: p.total,
        priceType: p.priceType
      }))
    });

    if (applyTax) {
      await Promise.all(unpaidPurchases.map(p => {
        p.taxAmount = p.total * 0.18;
        p.status = 'Paid';
        p.paymentMethod = paymentMethod;
        p.paidAt = orderTime;
        p.billId = order._id as any;
        return p.save();
      }));
    } else {
      await MonthlyPurchase.updateMany(
        { customerId: id, status: 'Unpaid' },
        { $set: { status: 'Paid', paymentMethod, paidAt: orderTime, billId: order._id } }
      );
    }

    await MonthlyCustomer.findByIdAndUpdate(id, { $set: { totalPurchasedQty: 0 } });

    return NextResponse.json({
      order: { ...order.toObject(), _id: order._id.toString() },
      purchases: unpaidPurchases.map(p => ({ ...p.toObject(), id: p._id.toString() }))
    });
  } catch (error: any) {
    console.error('Failed to generate bill:', error);
    return NextResponse.json({ error: 'Failed to generate bill: ' + error.message }, { status: 500 });
  }
}
