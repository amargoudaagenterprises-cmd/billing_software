import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import MonthlyPurchase from '@/models/MonthlyPurchase';
import MonthlyCustomer from '@/models/MonthlyCustomer';
import Product from '@/models/Product';
import ScanLog from '@/models/ScanLog';
import { requireAuth } from '@/lib/auth';

export async function DELETE(req: NextRequest, { params }: any) {
  try {
    const auth = await requireAuth(req, ['Admin']);
    if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });

    await dbConnect();
    const { id, purchaseId } = await params;

    const purchase = await MonthlyPurchase.findById(purchaseId);
    if (!purchase) return NextResponse.json({ error: 'Purchase not found' }, { status: 404 });

    if (purchase.status === 'Paid') {
      return NextResponse.json({ error: 'Cannot delete a paid purchase. It is already billed.' }, { status: 400 });
    }

    // Try to find product by productId
    let product = await Product.findById(purchase.productId);

    let createdLog = null;
    if (product) {
      // Revert the stock
      product.inscans += purchase.qty;
      product.outscans -= purchase.qty;
      product.qty += purchase.qty;
      await product.save();

      // Log the restoration
      createdLog = await ScanLog.create({
        product: product.name,
        type: 'in',
        qty: purchase.qty,
        customer: `RESTORED: Monthly Tab Item`,
      });
    }

    // Decrement customer's purchased qty
    await MonthlyCustomer.findByIdAndUpdate(id, { $inc: { totalPurchasedQty: -purchase.qty } });

    // Delete the purchase
    await MonthlyPurchase.findByIdAndDelete(purchaseId);

    return NextResponse.json({ 
      success: true, 
      product: product ? { ...product.toObject(), id: product._id.toString() } : null,
      log: createdLog 
    });
  } catch (error) {
    console.error('Delete monthly purchase error:', error);
    return NextResponse.json({ error: 'Failed to delete purchase' }, { status: 500 });
  }
}
