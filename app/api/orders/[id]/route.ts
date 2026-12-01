import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import Order from '@/models/Order';
import Product from '@/models/Product';
import ScanLog from '@/models/ScanLog';
import MonthlyPurchase from '@/models/MonthlyPurchase';
import { requireAuth } from '@/lib/auth';

export async function PUT(req: NextRequest, { params }: any) {
  try {
    const auth = await requireAuth(req, ['Admin', 'Operator']);
    if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });

    await dbConnect();
    const { id } = await params;
    const { status, paymentMethod } = await req.json();
    
    const resolvedMethod = paymentMethod === 'UPI' ? 'UPI' : 'Cash';
    const updatePayload: any = status === 'Paid'
      ? { $set: { status: 'Paid', paymentMethod: resolvedMethod, paidAt: new Date() } }
      : { $set: { status: 'Unpaid' }, $unset: { paymentMethod: '', paidAt: '' } };

    let order = await Order.findByIdAndUpdate(id, updatePayload, { new: true });
    if (!order) {
      order = await MonthlyPurchase.findByIdAndUpdate(id, updatePayload, { new: true });
    } else if (order.priceType === 'monthlyBundle') {
      // Sync the status and paymentMethod to all individual monthly purchases that belong to this bill
      await MonthlyPurchase.updateMany(
        { billId: id },
        updatePayload
      );
    }
    
    if (!order) return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    
    return NextResponse.json(order);
  } catch (error) {
    return NextResponse.json({ error: 'Failed to update order' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: any) {
  try {
    const auth = await requireAuth(req, ['Admin']);
    if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });

    await dbConnect();
    const { id } = await params;

    const order = await Order.findById(id);
    if (!order) return NextResponse.json({ error: 'Order not found' }, { status: 404 });

    // Try to find product by productId, fallback to productName
    let product;
    if (order.productId) {
      product = await Product.findById(order.productId);
    } else {
      product = await Product.findOne({ name: order.productName });
    }

    let createdLog = null;
    if (product) {
      // Revert the stock
      product.inscans += order.qty;
      product.outscans -= order.qty;
      product.qty += order.qty;
      await product.save();

      // Log the cancellation/restoration
      createdLog = await ScanLog.create({
        product: product.name,
        type: 'in', // Effectively checking back in
        qty: order.qty,
        customer: `RESTORED: ${order.customerName || '-'}`,
      });
    }

    await Order.findByIdAndDelete(id);

    return NextResponse.json({ 
      success: true, 
      restored: !!product,
      product: product ? { ...product.toObject(), id: product._id.toString() } : null,
      log: createdLog 
    });
  } catch (error) {
    console.error('Delete order error:', error);
    return NextResponse.json({ error: 'Failed to delete order' }, { status: 500 });
  }
}
