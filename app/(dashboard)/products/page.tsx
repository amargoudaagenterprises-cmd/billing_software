'use client';

import { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { useStore } from '@/context/StoreContext';
import { Product } from '@/types';
import {
  PageHeader, Button, Card, CardHead, CardBody,
  Table, Pill, Field, Input, MiniBar,
  EmptyState, tdStyle, tdMonoStyle,
} from '@/components/ui';
import BarcodeModal from '@/components/BarcodeModal';

function ProductsContent() {
  const { products, addProduct, updateProduct, deleteProduct, showToast } = useStore();
  const searchParams = useSearchParams();

  const [showForm, setShowForm]   = useState(false);
  const [filter, setFilter]       = useState('');
  const [barcodeProduct, setBarcodeProduct] = useState<Product | null>(null);
  const [newName, setNewName]     = useState('');
  const [newPrice, setNewPrice]   = useState('');
  const [newQty, setNewQty]       = useState('');

  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [editName, setEditName] = useState('');
  const [editPrice, setEditPrice] = useState('');
  const [editQty, setEditQty] = useState('');

  useEffect(() => {
    const q = searchParams.get('q');
    if (q) setFilter(q);
  }, [searchParams]);

  const stockStatus = (p: Product) => {
    if (p.qty === 0) return <Pill variant="out">Out of stock</Pill>;
    if (p.qty <= 5)  return <Pill variant="low">Low stock</Pill>;
    return               <Pill variant="ok">In stock</Pill>;
  };

  const handleAdd = async () => {
    if (!newName.trim()) { showToast('Please enter a product name', 'error'); return; }
    const p = await addProduct(newName.trim(), parseFloat(newPrice) || 0, parseInt(newQty) || 0);
    setNewName(''); setNewPrice(''); setNewQty('');
    setShowForm(false);
    setBarcodeProduct(p);
    showToast('Product added & Barcode generated!', 'success');
  };

  const openEdit = (p: Product) => {
    setEditingProduct(p);
    setEditName(p.name);
    setEditPrice(String(p.price));
    setEditQty(String(p.qty));
  };

  const handleSaveEdit = async () => {
    if (!editingProduct) return;
    if (!editName.trim()) { showToast('Please enter a product name', 'error'); return; }
    await updateProduct(editingProduct.id, editName.trim(), parseFloat(editPrice) || 0, parseInt(editQty) || 0);
    setEditingProduct(null);
    showToast('Product updated successfully', 'success');
  };

  const handleDelete = async (p: Product) => {
    if (!confirm(`Delete "${p.name}"?`)) return;
    await deleteProduct(p.id);
    showToast('Product deleted', 'warn');
  };

  const filtered = filter
    ? products.filter(p => p.name.toLowerCase().includes(filter.toLowerCase()))
    : products;

  return (
    <div className="animate-fade-up">
      <PageHeader
        title="Products"
        subtitle="Manage your full inventory · Generate & print Barcodes"
        action={<Button variant="gold" onClick={() => setShowForm(v => !v)}>+ Add Product</Button>}
      />

      {showForm && (
        <div className="animate-fade-up" style={{
          background: 'var(--bg2)', border: '1px solid var(--gold-dim)',
          borderRadius: 'var(--radius-lg)', padding: 24, marginBottom: 20,
        }}>
          <div style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 20, letterSpacing: 1, color: 'var(--gold-light)', marginBottom: 18 }}>
            New Product Entry
          </div>
          <div className="product-form-grid">
            <Field label="Product Name">
              <Input value={newName} onChange={e => setNewName(e.target.value)} placeholder="e.g. Asian Paints Apex Emulsion 20L" />
            </Field>
            <Field label="Price (₹)">
              <Input type="number" value={newPrice} onChange={e => setNewPrice(e.target.value)} placeholder="2450" />
            </Field>
            <Field label="Quantity">
              <Input type="number" value={newQty} onChange={e => setNewQty(e.target.value)} placeholder="50" />
            </Field>
          </div>
          <div style={{ display: 'flex', gap: 10, marginTop: 14 }}>
            <Button variant="gold" onClick={handleAdd}>Add & Generate Barcode</Button>
            <Button variant="ghost" onClick={() => setShowForm(false)}>Cancel</Button>
          </div>
        </div>
      )}

      <Card>
        <CardHead
          title="All Products"
          right={
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: 'var(--bg3)', border: '1px solid var(--border)', borderRadius: 8, padding: '6px 12px' }}>
              <span style={{ color: 'var(--text3)' }}>⌕</span>
              <input
                type="text"
                placeholder="Filter products…"
                value={filter}
                onChange={e => setFilter(e.target.value)}
                style={{ background: 'none', border: 'none', outline: 'none', fontFamily: "'DM Sans', sans-serif", fontSize: 13, color: 'var(--text)', width: 160 }}
              />
            </div>
          }
        />
        <CardBody style={{ padding: 0, paddingTop: 8 }}>
          {filtered.length === 0
            ? <EmptyState message="No products found" />
            : (
              <Table headers={['#', 'Product Name', 'Price', 'Quantity', 'Stock', 'System Status', 'Barcode', 'Actions']}>
                {filtered.map(p => (
                  <tr key={p.id}>
                    <td style={tdMonoStyle}>{p.id.slice(-6).toUpperCase()}</td>
                    <td style={{ ...tdStyle, fontWeight: 500 }}>{p.name}</td>
                    <td style={tdMonoStyle}>₹{p.price.toLocaleString('en-IN')}</td>
                    <td style={tdStyle}>
                      <span style={{ fontWeight: 500 }}>{p.qty}</span>
                      <MiniBar qty={p.qty} />
                    </td>
                    <td style={tdStyle}>{stockStatus(p)}</td>
                    <td style={tdStyle}>
                      {p.isInscanned 
                        ? <Pill variant="in">Active</Pill> 
                        : <Pill variant="out">Not In-Scanned</Pill>}
                    </td>
                    <td style={tdStyle}>
                      <Button variant="ghost" size="sm" onClick={() => setBarcodeProduct(p)}>⊞ Barcode</Button>
                    </td>
                    <td style={tdStyle}>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <Button variant="ghost" size="sm" onClick={() => openEdit(p)}>✎</Button>
                        <Button variant="red" size="sm" onClick={() => handleDelete(p)}>✕</Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </Table>
            )
          }
        </CardBody>
      </Card>

      {barcodeProduct && (
        <BarcodeModal
          product={barcodeProduct}
          onClose={() => setBarcodeProduct(null)}
          onPrint={() => showToast('Barcode sent to printer', 'info')}
        />
      )}

      {editingProduct && (
        <div
          onClick={e => { if (e.target === e.currentTarget) setEditingProduct(null); }}
          style={{
            position: 'fixed', inset: 0,
            background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(6px)',
            zIndex: 999, display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}
        >
          <div className="animate-fade-up" style={{
            background: 'var(--bg2)', border: '1px solid var(--border2)',
            borderRadius: 20, padding: 32, width: '90%', maxWidth: 400,
            boxShadow: '0 24px 64px rgba(0,0,0,0.6)',
          }}>
            <div style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 26, letterSpacing: 1, marginBottom: 20, color: 'var(--gold-light)' }}>
              Edit Product
            </div>
            <Field label="Product Name">
              <Input value={editName} onChange={e => setEditName(e.target.value)} />
            </Field>
            <Field label="Price (₹)">
              <Input type="number" value={editPrice} onChange={e => setEditPrice(e.target.value)} />
            </Field>
            <Field label="Quantity">
              <Input type="number" value={editQty} onChange={e => setEditQty(e.target.value)} />
            </Field>
            <div style={{ display: 'flex', gap: 10, marginTop: 24 }}>
              <Button variant="gold" fullWidth onClick={handleSaveEdit}>Save Changes</Button>
              <Button variant="ghost" fullWidth onClick={() => setEditingProduct(null)}>Cancel</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function ProductsPage() {
  return (
    <Suspense fallback={<div style={{ padding: 32, color: 'var(--text3)' }}>Loading products…</div>}>
      <ProductsContent />
    </Suspense>
  );
}
