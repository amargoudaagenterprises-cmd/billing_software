import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import Product from '@/models/Product';
import { requireAuth } from '@/lib/auth';

interface VariantInput {
  size?: string;
  color?: string;
  hsn?: string;
  landingPrice: number;
  customerPrice: number;
  ppPrice: number;
  mrpPrice: number;
  qty: number;
}

export async function POST(req: NextRequest) {
  try {
    const auth = await requireAuth(req);
    if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });

    await dbConnect();
    const { name, vendor, variants } = await req.json();

    if (!name || typeof name !== 'string' || !name.trim()) {
      return NextResponse.json({ error: 'Product name is required' }, { status: 400 });
    }
    if (!Array.isArray(variants) || variants.length === 0) {
      return NextResponse.json({ error: 'At least one size variant is required' }, { status: 400 });
    }

    const docsToInsert = variants.map((v: VariantInput) => {
      const lp = Number(v.landingPrice) || 0;
      const cp = Number(v.customerPrice) || 0;
      const pp = Number(v.ppPrice) || 0;
      const mrp = Number(v.mrpPrice) || 0;
      const qty = Math.max(0, parseInt(String(v.qty), 10) || 0);

      return {
        name: name.trim(),
        size: (v.size || '').trim(),
        color: (v.color || '').trim(),
        hsn: (v.hsn || '').trim(),
        price: cp || lp || 0,
        landingPrice: lp,
        customerPrice: cp,
        ppPrice: pp,
        mrpPrice: mrp,
        qty,
        inscans: 0,
        outscans: 0,
        isInscanned: false,
        vendor: (vendor || '').trim(),
      };
    });

    const created = await Product.insertMany(docsToInsert);
    const mapped = created.map((p: any) => ({ ...p.toObject(), id: p._id.toString() }));

    return NextResponse.json(mapped, { status: 201 });
  } catch (error) {
    console.error('Bulk Products POST Error:', error);
    return NextResponse.json({ error: 'Failed to create products' }, { status: 500 });
  }
}
