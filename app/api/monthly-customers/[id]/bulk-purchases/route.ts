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
    const { items } = await req.json();

    if (!items || items.length === 0) {
      return NextResponse.json({ error: 'No items provided' }, { status: 400 });
    }

    const customer = await MonthlyCustomer.findById(id);
    if (!customer) return NextResponse.json({ error: 'Customer not found' }, { status: 404 });

    const processedPurchases = [];
    let totalQtyAdded = 0;

    // Process sequentially to ensure stock consistency
    for (const item of items) {
      const { productId, qty, priceType, price } = item;

      const product = await Product.findOneAndUpdate(
        { _id: productId, inscans: { $gte: qty } },
        { $inc: { inscans: -qty, outscans: qty, qty: -qty } },
        { new: true }
      );

      if (!product) {
        // If one fails, we don't rollback the others already processed in this simple version,
        // but we throw an error to stop further processing.
        return NextResponse.json({ error: `Insufficient stock for ${item.productName}` }, { status: 400 });
      }

      await ScanLog.create({
        product: product.name,
        size: product.size || '',
        color: product.color || '',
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
        color: product.color || '',
        qty,
        priceType,
        price: activePrice,
        total: activePrice * qty,
        status: 'Unpaid',
      });

      processedPurchases.push({
        purchase: { ...purchase.toObject(), id: purchase._id.toString() },
        product: { ...product.toObject(), id: product._id.toString() }
      });
      totalQtyAdded += qty;
    }

    await MonthlyCustomer.findByIdAndUpdate(id, { $inc: { totalPurchasedQty: totalQtyAdded } });

    return NextResponse.json({ processedPurchases });
  } catch (error) {
    console.error('Bulk purchase error:', error);
    return NextResponse.json({ error: 'Failed to process bulk purchases' }, { status: 500 });
  }
}
