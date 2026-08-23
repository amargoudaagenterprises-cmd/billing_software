import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import Product from '@/models/Product';
import ScanLog from '@/models/ScanLog';
import MonthlyPurchase from '@/models/MonthlyPurchase';
import MonthlyCustomer from '@/models/MonthlyCustomer';
import { requireAuth } from '@/lib/auth';

export async function POST(req: NextRequest, { params }: any) {
  try {
    const auth = await requireAuth(req, ['Admin', 'Operator']);
    if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });

    await dbConnect();
    const { id } = await params;
    const { productId, qty, priceType, price } = await req.json();

    const customer = await MonthlyCustomer.findByIdAndUpdate(id, { $inc: { totalPurchasedQty: qty } }, { new: true });
    if (!customer) return NextResponse.json({ error: 'Customer not found' }, { status: 404 });

    const product = await Product.findOneAndUpdate(
      { _id: productId, inscans: { $gte: qty } },
      { $inc: { inscans: -qty, outscans: qty, qty: -qty } },
      { new: true }
    );

    if (!product) {
      await MonthlyCustomer.findByIdAndUpdate(id, { $inc: { totalPurchasedQty: -qty } });
      return NextResponse.json({ error: 'Insufficient stock or product not found' }, { status: 400 });
    }

    const log = await ScanLog.create({
      product: product.name,
      size: product.size || '',
      type: 'out',
      qty,
      customer: `Monthly Tab: ${customer.name}`,
    });

    let activePrice = product.price || 0;
    if (priceType === 'customerPrice') activePrice = product.customerPrice ?? product.price ?? 0;
    if (priceType === 'landingPrice') activePrice = product.landingPrice;
    if (priceType === 'ppPrice') activePrice = product.ppPrice;
    if (priceType === 'mrpPrice') activePrice = product.mrpPrice;

    const purchase = await MonthlyPurchase.create({
      customerId: id,
      productId,
      productName: product.name,
      size: product.size || '',
      qty,
      priceType,
      price: activePrice,
      total: activePrice * qty,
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
