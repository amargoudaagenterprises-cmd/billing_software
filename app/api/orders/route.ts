import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import Order from '@/models/Order';
import Product from '@/models/Product';
import { requireAuth } from '@/lib/auth';

import MonthlyPurchase from '@/models/MonthlyPurchase';
import MonthlyCustomer from '@/models/MonthlyCustomer';

export async function GET(req: NextRequest) {
  try {
    const auth = await requireAuth(req, ['Admin', 'Operator']);
    if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });

    await dbConnect();
    
    // Ensure MonthlyCustomer is registered so populate works
    require('@/models/MonthlyCustomer');

    // Fetch regular orders and monthly purchases concurrently
    const [rawOrders, rawPurchases] = await Promise.all([
      Order.find({ priceType: { $ne: 'monthlyBundle' } })
        .sort({ time: -1, createdAt: -1 })
        .limit(100)
        .lean(),
      MonthlyPurchase.find({ status: 'Paid' })
        .populate('customerId', 'name mobile')
        .sort({ createdAt: -1 })
        .limit(100)
        .lean()
    ]);

    // Map regular orders and recover actual time from createdAt if time was stored at UTC midnight
    const mappedOrders = rawOrders.map((o: any) => {
      let t = o.time ? new Date(o.time) : (o.createdAt ? new Date(o.createdAt) : new Date());
      if (o.time && o.createdAt) {
        const timeDate = new Date(o.time);
        if (timeDate.getUTCHours() === 0 && timeDate.getUTCMinutes() === 0 && timeDate.getUTCSeconds() === 0) {
          const c = new Date(o.createdAt);
          timeDate.setHours(c.getHours(), c.getMinutes(), c.getSeconds(), c.getMilliseconds());
          t = timeDate;
        }
      }
      return {
        ...o,
        time: t
      };
    });

    // Map monthly purchases to look like orders for the frontend
    const mappedPurchases = rawPurchases.map((p: any) => ({
      _id: p._id.toString(),
      productId: p.productId?.toString(),
      customerName: p.customerId ? p.customerId.name : 'Unknown',
      customerMobile: p.customerId ? p.customerId.mobile : '',
      customerGst: p.customerId ? p.customerId.gstin : '',
      productName: p.productName,
      size: p.size || '',
      color: p.color || '',
      qty: p.qty,
      price: p.price,
      totalAmount: p.total + (p.taxAmount || 0),
      taxAmount: p.taxAmount || 0,
      priceType: p.priceType,
      status: p.status,
      paymentMethod: p.paymentMethod,
      paidAt: p.paidAt,
      time: p.createdAt,
      isMonthlyPurchase: true,
      items: []
    }));

    // Combine, sort by time descending, and limit to 100
    const combined = [...mappedOrders, ...mappedPurchases]
      .sort((a, b) => new Date(b.time).getTime() - new Date(a.time).getTime())
      .slice(0, 100);

    return NextResponse.json(combined);
  } catch (error) {
    console.error('Fetch orders error:', error);
    return NextResponse.json({ error: 'Failed to fetch orders' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await requireAuth(req, ['Admin', 'Operator']);
    if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });

    await dbConnect();
    const { productId, customerName, customerMobile, customerGst, invoiceDate, productName, size, color, qty, price, totalAmount, taxAmount, priceType, status, paymentMethod, items, isFromQuotation, quotationId } = await req.json();
    
    if (!qty || qty <= 0) {
      return NextResponse.json({ error: 'Invalid quantity' }, { status: 400 });
    }

    if (items && items.length > 0) {
      // For multi-item carts, 'price' holds the subtotal of all items.
      if (totalAmount !== price + (taxAmount || 0)) {
        return NextResponse.json({ error: 'Invalid total amount for multi-item order' }, { status: 400 });
      }
    } else {
      // For single items, 'price' is the unit price.
      if (totalAmount !== price * qty + (taxAmount || 0)) {
        return NextResponse.json({ error: 'Invalid total amount' }, { status: 400 });
      }
    }

    // Verify product exists and optionally calculate expected total
    let expectedTotalAmount = totalAmount;
    if (productId) {
      const product = await Product.findById(productId);
      if (!product) {
        return NextResponse.json({ error: 'Product not found' }, { status: 404 });
      }
      
      // Calculate active price based on priceType to verify totalAmount
      let activePrice = product.price || 0;
      if (priceType === 'customerPrice') activePrice = product.customerPrice ?? product.price ?? 0;
      if (priceType === 'landingPrice') activePrice = product.landingPrice;
      if (priceType === 'ppPrice') activePrice = product.ppPrice;
      if (priceType === 'mrpPrice') activePrice = product.mrpPrice;

      // Verify the provided price matches our records (optional, but good for data integrity)
      expectedTotalAmount = activePrice * qty + (taxAmount || 0);
    }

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
      productId: productId || undefined,
      customerName,
      customerMobile,
      customerGst,
      productName,
      size,
      color: color || '',
      qty,
      price,
      totalAmount: expectedTotalAmount,
      taxAmount: taxAmount || 0,
      priceType,
      status: status || 'Paid',
      ...( (status || 'Paid') === 'Paid' ? { paymentMethod: paymentMethod === 'UPI' ? 'UPI' : 'Cash', paidAt: orderTime } : {} ),
      isFromQuotation: isFromQuotation || false,
      quotationId: quotationId || undefined,
      items: items || [],
      time: orderTime
    });
    
    if (quotationId) {
      const Quotation = (await import('@/models/Quotation')).default;
      await Quotation.findByIdAndUpdate(quotationId, { isConverted: true });
    }
    
    return NextResponse.json(order);
  } catch (error) {
    console.error('Create order error:', error);
    return NextResponse.json({ error: 'Failed to create order' }, { status: 500 });
  }
}
