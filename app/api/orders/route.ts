import { NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import Order from '@/models/Order';

export async function GET() {
  try {
    await dbConnect();
    const orders = await Order.find({}).sort({ time: -1 }).limit(100).lean();
    return NextResponse.json(orders);
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch orders' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    await dbConnect();
    const { customerName, customerMobile, productName, qty, price, totalAmount, priceType, status } = await req.json();
    
    const order = await Order.create({
      customerName: customerName || 'Walk-in Customer',
      customerMobile: customerMobile || '',
      productName,
      qty,
      price,
      totalAmount,
      priceType,
      status: status || 'Paid',
    });
    
    return NextResponse.json(order);
  } catch (error) {
    return NextResponse.json({ error: 'Failed to create order' }, { status: 500 });
  }
}
