import { NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import Product from '@/models/Product';
import ScanLog from '@/models/ScanLog';
import MonthlyPurchase from '@/models/MonthlyPurchase';
import MonthlyCustomer from '@/models/MonthlyCustomer';

export async function POST(req: Request, { params }: any) {
  try {
    await dbConnect();
    const { id } = await params;
    const { productId, qty, priceType, price } = await req.json();

    const customer = await MonthlyCustomer.findById(id);
    if (!customer) return NextResponse.json({ error: 'Customer not found' }, { status: 404 });

    const product = await Product.findOneAndUpdate(
      { _id: productId, inscans: { $gte: qty } },
      { $inc: { inscans: -qty, outscans: qty } },
      { new: true }
    );

    if (!product) {
      return NextResponse.json({ error: 'Insufficient stock or product not found' }, { status: 400 });
    }

    const log = await ScanLog.create({
      product: product.name,
      type: 'out',
      qty,
      customer: `Monthly Tab: ${customer.name}`,
    });

    const purchase = await MonthlyPurchase.create({
      customerId: id,
      productId,
      productName: product.name,
      qty,
      priceType,
      price,
      total: price * qty,
      status: 'Unpaid',
    });

    return NextResponse.json({ 
      purchase: { ...purchase.toObject(), id: purchase._id.toString() }, 
      product: { ...product.toObject(), id: product._id.toString() } 
    });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to add purchase' }, { status: 500 });
  }
}
