'use client';

import { useState, useEffect, Suspense } from 'react';
import { createPortal } from 'react-dom';
import { useSearchParams } from 'next/navigation';
import { useStore } from '@/context/StoreContext';
import { Product } from '@/types';
import {
  PageHeader, Button, Card, CardHead, CardBody,
  Table, Pill, Field, Input, Select, MiniBar,
  EmptyState, tdStyle, tdMonoStyle, Pagination
} from '@/components/ui';
import BarcodeModal from '@/components/BarcodeModal';
import { DateRangeFilter, filterByDateRange } from '@/components/DateRangeFilter';

function ProductsContent() {
  const { products, vendors, addProduct, updateProduct, deleteProduct, showToast } = useStore();
  const searchParams = useSearchParams();

  const [showForm, setShowForm]   = useState(false);
  const [filter, setFilter]       = useState('');
  const [vendorFilter, setVendorFilter] = useState('');
  const [sizeFilter, setSizeFilter] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 30;
  const [barcodeProduct, setBarcodeProduct] = useState<Product | null>(null);
  const [newName, setNewName]     = useState('');
  const [newSize, setNewSize]     = useState('');
  const [newLandingPrice, setNewLandingPrice] = useState('');
  const [newCustomerPrice, setNewCustomerPrice] = useState('');
  const [newPpPrice, setNewPpPrice] = useState('');
  const [newMrpPrice, setNewMrpPrice] = useState('');
  const [newQty, setNewQty]       = useState('');
  const [newVendor, setNewVendor] = useState('');
  const [newHsn, setNewHsn]       = useState('');

  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<Product | null>(null);
  const [editName, setEditName] = useState('');
  const [editSize, setEditSize] = useState('');
  const [editLandingPrice, setEditLandingPrice] = useState('');
  const [editCustomerPrice, setEditCustomerPrice] = useState('');
  const [editPpPrice, setEditPpPrice] = useState('');
  const [editMrpPrice, setEditMrpPrice] = useState('');
  const [editQty, setEditQty] = useState('');
  const [editVendor, setEditVendor] = useState('');
  const [editHsn, setEditHsn] = useState('');

  useEffect(() => {
    const q = searchParams.get('q');
    if (q) setFilter(q);
  }, [searchParams]);

  useEffect(() => {
    setCurrentPage(1);
  }, [filter, vendorFilter, sizeFilter, startDate, endDate]);

  const stockStatus = (p: Product) => {
    if (p.inscans === 0) return <Pill variant="out">Out of stock</Pill>;
    if (p.inscans <= 5)  return <Pill variant="low">Low stock</Pill>;
    return               <Pill variant="ok">In stock</Pill>;
  };

  const handleAdd = async () => {
    if (!newName.trim()) { showToast('Please enter a product name', 'error'); return; }
    const p = await addProduct(
      newName.trim(), 
      parseFloat(newLandingPrice) || 0, 
      parseFloat(newCustomerPrice) || 0, 
      parseFloat(newPpPrice) || 0, 
      parseFloat(newMrpPrice) || 0,
      parseInt(newQty) || 0,
      newVendor.trim(),
      newSize.trim(),
      newHsn.trim()
    );
    setNewName(''); setNewSize(''); setNewLandingPrice(''); setNewCustomerPrice(''); setNewPpPrice(''); setNewMrpPrice(''); setNewQty(''); setNewVendor(''); setNewHsn('');
    setShowForm(false);
    setBarcodeProduct(p);
    showToast('Product added & Barcode generated!', 'success');
  };

  const openEdit = (p: Product) => {
    setEditingProduct(p);
    setEditName(p.name);
    setEditSize(p.size || '');
    setEditLandingPrice(String(p.landingPrice || 0));
    setEditCustomerPrice(String(p.customerPrice || p.price || 0));
    setEditPpPrice(String(p.ppPrice || 0));
    setEditMrpPrice(String(p.mrpPrice || 0));
    setEditQty(String(p.qty));
    setEditVendor(p.vendor || '');
    setEditHsn(p.hsn || '');
  };

  const handleSaveEdit = async () => {
    if (!editingProduct) return;
    if (!editName.trim()) { showToast('Please enter a product name', 'error'); return; }
    await updateProduct(
      editingProduct.id, 
      editName.trim(), 
      parseFloat(editLandingPrice) || 0, 
      parseFloat(editCustomerPrice) || 0, 
      parseFloat(editPpPrice) || 0, 
      parseFloat(editMrpPrice) || 0,
      parseInt(editQty) || 0,
      editVendor.trim(),
      editSize.trim(),
      editHsn.trim()
    );
    setEditingProduct(null);
    showToast('Product updated successfully', 'success');
  };

  const handleDelete = (p: Product) => {
    setDeleteConfirm(p);
  };

  const filtered = products.filter(p => {
    const matchName = p.name.toLowerCase().includes(filter.toLowerCase()) || p.id.includes(filter);
    const matchSize = sizeFilter ? (p.size || '').toLowerCase().includes(sizeFilter.toLowerCase()) : true;
    const matchVendor = vendorFilter ? p.vendor === vendorFilter : true;
    const matchDate = filterByDateRange(p.createdAt, startDate, endDate);
    return matchName && matchSize && matchVendor && matchDate;
  });

  const totalPages = Math.ceil(filtered.length / itemsPerPage);
  const paginatedData = filtered.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  return (
    <div className="animate-fade-up">
      <PageHeader
        title="Products"
        subtitle="Manage your full inventory · Generate & print Barcodes"
        action={
          <div style={{ marginLeft: 'auto' }}>
            <Button variant="gold" onClick={() => setShowForm(v => !v)}>+ Add Product</Button>
          </div>
        }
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
            <Field label="HSN Code (Optional)">
              <Input type="text" value={newHsn} onChange={e => setNewHsn(e.target.value)} placeholder="e.g. 3209" />
            </Field>
            <Field label="Size">
              <Input type="text" value={newSize} onChange={e => setNewSize(e.target.value)} placeholder="e.g. 1L, 500g" />
            </Field>
            <Field label="Landing Price (₹)">
              <Input type="number" value={newLandingPrice} onChange={e => setNewLandingPrice(e.target.value)} placeholder="2000" />
            </Field>
            <Field label="Customer Price (₹)">
              <Input type="number" value={newCustomerPrice} onChange={e => setNewCustomerPrice(e.target.value)} placeholder="2450" />
            </Field>
            <Field label="PP Price (₹)">
              <Input type="number" value={newPpPrice} onChange={e => setNewPpPrice(e.target.value)} placeholder="2200" />
            </Field>
            <Field label="MRP Price (₹)">
              <Input type="number" value={newMrpPrice} onChange={e => setNewMrpPrice(e.target.value)} placeholder="3000" />
            </Field>
            <Field label="Quantity">
              <Input type="number" value={newQty} onChange={e => setNewQty(e.target.value)} placeholder="50" />
            </Field>
            <Field label="Vendor (Optional)">
              <Select value={newVendor} onChange={e => setNewVendor(e.target.value)}>
                <option value="">-- No Vendor --</option>
                {vendors.map(v => (
                  <option key={v.id} value={v.name}>{v.name}</option>
                ))}
              </Select>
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
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', width: '100%', justifyContent: 'flex-end' }}>
              <DateRangeFilter 
                startDate={startDate} endDate={endDate} 
                onStartDateChange={setStartDate} onEndDateChange={setEndDate} 
              />
              {vendors.length > 0 && (
                <div style={{ display: 'flex', alignItems: 'center', background: 'var(--bg3)', border: '1px solid var(--border)', borderRadius: 8, padding: '6px 12px', flex: '1 1 140px' }}>
                  <select
                    value={vendorFilter}
                    onChange={e => setVendorFilter(e.target.value)}
                    style={{ background: 'none', border: 'none', outline: 'none', fontFamily: "'DM Sans', sans-serif", fontSize: 13, color: 'var(--text)', cursor: 'pointer', width: '100%' }}
                  >
                    <option value="">All Vendors</option>
                    {vendors.map(v => <option key={v.id} value={v.name}>{v.name}</option>)}
                  </select>
                </div>
              )}
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: 'var(--bg3)', border: '1px solid var(--border)', borderRadius: 8, padding: '6px 12px', flex: '1 1 120px' }}>
                <span style={{ color: 'var(--text3)' }}>⌕</span>
                <input
                  type="text"
                  placeholder="Filter size…"
                  value={sizeFilter}
                  onChange={e => setSizeFilter(e.target.value)}
                  style={{ background: 'none', border: 'none', outline: 'none', fontFamily: "'DM Sans', sans-serif", fontSize: 13, color: 'var(--text)', width: '100%' }}
                />
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: 'var(--bg3)', border: '1px solid var(--border)', borderRadius: 8, padding: '6px 12px', flex: '1 1 160px' }}>
                <span style={{ color: 'var(--text3)' }}>⌕</span>
                <input
                  type="text"
                  placeholder="Filter products…"
                  value={filter}
                  onChange={e => setFilter(e.target.value)}
                  style={{ background: 'none', border: 'none', outline: 'none', fontFamily: "'DM Sans', sans-serif", fontSize: 13, color: 'var(--text)', width: '100%' }}
                />
              </div>
            </div>
          }
        />
        <CardBody style={{ padding: 0, paddingTop: 8 }}>
          {filtered.length === 0
            ? <EmptyState message="No products found" />
            : (
              <Table headers={['#', 'Added Date', 'Product Name', 'HSN', 'Size', 'Vendor', 'Landing Price', 'Customer Price', 'PP Price', 'MRP Price', 'Quantity', 'In-scan Qty', 'Stock', 'System Status', 'Barcode', 'Actions']}>
                {paginatedData.map(p => (
                  <tr key={p.id}>
                    <td style={tdMonoStyle}>{p.id.slice(-6).toUpperCase()}</td>
                    <td style={tdStyle}>{p.createdAt ? new Date(p.createdAt).toLocaleDateString('en-IN') : '-'}</td>
                    <td style={{ ...tdStyle, fontWeight: 500 }}>{p.name}</td>
                    <td style={tdStyle}>{p.hsn || '-'}</td>
                    <td style={tdStyle}>{p.size || '-'}</td>
                    <td style={tdStyle}>{p.vendor || '-'}</td>
                    <td style={tdMonoStyle}>₹{(p.landingPrice || 0).toLocaleString('en-IN')}</td>
                    <td style={tdMonoStyle}>₹{(p.customerPrice || p.price || 0).toLocaleString('en-IN')}</td>
                    <td style={tdMonoStyle}>₹{(p.ppPrice || 0).toLocaleString('en-IN')}</td>
                    <td style={tdMonoStyle}>₹{(p.mrpPrice || 0).toLocaleString('en-IN')}</td>
                    <td style={tdStyle}>
                      <span style={{ fontWeight: 500 }}>{p.qty}</span>
                      <MiniBar qty={p.qty} />
                    </td>
                    <td style={tdStyle}>
                      <span style={{ fontWeight: 500 }}>{p.inscans}</span>
                      <MiniBar qty={p.inscans} />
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
          {filtered.length > 0 && (
            <Pagination currentPage={currentPage} totalPages={totalPages} onPageChange={setCurrentPage} />
          )}
        </CardBody>
      </Card>

      {barcodeProduct && typeof document !== 'undefined' && createPortal(
        <BarcodeModal
          product={barcodeProduct}
          onClose={() => setBarcodeProduct(null)}
          onPrint={() => showToast('Barcode sent to printer', 'info')}
        />,
        document.body
      )}

      {editingProduct && typeof document !== 'undefined' && createPortal(
        <div
          onClick={e => { if (e.target === e.currentTarget) setEditingProduct(null); }}
          style={{
            position: 'fixed', inset: 0,
            background: 'var(--glass)', backdropFilter: 'blur(6px)',
            zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}
        >
          <div className="animate-fade-up" style={{
            background: 'var(--bg2)', border: '1px solid var(--border2)',
            borderRadius: 20, padding: 32, width: '90%', maxWidth: 700,
            maxHeight: '90vh', overflowY: 'auto',
            boxShadow: '0 24px 64px rgba(0,0,0,0.6)',
          }}>
            <div style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 26, letterSpacing: 1, marginBottom: 20, color: 'var(--gold-light)' }}>
              Edit Product
            </div>
            <div className="product-form-grid">
              <Field label="Product Name">
                <Input value={editName} onChange={e => setEditName(e.target.value)} />
              </Field>
              <Field label="HSN Code (Optional)">
                <Input type="text" value={editHsn} onChange={e => setEditHsn(e.target.value)} />
              </Field>
              <Field label="Size">
                <Input type="text" value={editSize} onChange={e => setEditSize(e.target.value)} />
              </Field>
              <Field label="Landing Price (₹)">
                <Input type="number" value={editLandingPrice} onChange={e => setEditLandingPrice(e.target.value)} />
              </Field>
              <Field label="Customer Price (₹)">
                <Input type="number" value={editCustomerPrice} onChange={e => setEditCustomerPrice(e.target.value)} />
              </Field>
              <Field label="PP Price (₹)">
                <Input type="number" value={editPpPrice} onChange={e => setEditPpPrice(e.target.value)} />
              </Field>
              <Field label="MRP Price (₹)">
                <Input type="number" value={editMrpPrice} onChange={e => setEditMrpPrice(e.target.value)} />
              </Field>
              <Field label="Quantity">
                <Input type="number" value={editQty} onChange={e => setEditQty(e.target.value)} />
              </Field>
              <Field label="Vendor">
                <Select value={editVendor} onChange={e => setEditVendor(e.target.value)}>
                  <option value="">-- No Vendor --</option>
                  {vendors.map(v => (
                    <option key={v.id} value={v.name}>{v.name}</option>
                  ))}
                </Select>
              </Field>
            </div>
            <div style={{ display: 'flex', gap: 10, marginTop: 24, justifyContent: 'flex-end' }}>
              <Button variant="ghost" onClick={() => setEditingProduct(null)}>Cancel</Button>
              <Button variant="gold" onClick={handleSaveEdit}>Save Changes</Button>
            </div>
          </div>
        </div>,
        document.body
      )}
      {deleteConfirm && typeof document !== 'undefined' && createPortal(
        <div style={{ position: 'fixed', inset: 0, background: 'var(--glass)', backdropFilter: 'blur(4px)', zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div className="animate-fade-up" style={{ background: 'var(--bg2)', padding: 32, borderRadius: 'var(--radius-lg)', maxWidth: 400, width: '90%', border: '1px solid var(--border)', boxShadow: '0 12px 40px rgba(0,0,0,0.1)' }}>
            <h3 style={{ fontSize: 20, fontWeight: 600, marginBottom: 12, color: 'var(--red)' }}>Delete Product</h3>
            <p style={{ color: 'var(--text2)', marginBottom: 24, lineHeight: 1.5 }}>
              Are you sure you want to delete <strong>{deleteConfirm.name}</strong>? This action cannot be undone.
            </p>
            <div style={{ display: 'flex', gap: 12 }}>
              <Button 
                variant="red" 
                onClick={async () => {
                  await deleteProduct(deleteConfirm.id);
                  setDeleteConfirm(null);
                  showToast('Product deleted', 'warn');
                }} 
                fullWidth
              >
                Yes, Delete
              </Button>
              <Button 
                variant="ghost" 
                onClick={() => setDeleteConfirm(null)} 
                fullWidth
              >
                Cancel
              </Button>
            </div>
          </div>
        </div>,
        document.body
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
