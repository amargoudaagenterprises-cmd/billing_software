'use client';

import { Suspense, useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { MonthlyCustomer, MonthlyPurchase } from '@/types';
import { PageHeader, Card, CardHead, CardBody, Button, Table, Field, Input, Select, EmptyState, Pill, tdStyle, tdMonoStyle, Pagination } from '@/components/ui';
import { useStore } from '@/context/StoreContext';

interface PendingItem {
  productId: string;
  productName: string;
  qty: number;
  activePrice: number;
  priceType: 'customerPrice' | 'landingPrice' | 'ppPrice' | 'mrpPrice';
  subtotal: number;
}

function CustomerLedgerContent() {
  const searchParams = useSearchParams();
  const id = searchParams.get('id');
  const router = useRouter();
  const { products, showToast, setProductLocally, addScanLogLocally } = useStore();
  
  const [customer, setCustomer] = useState<MonthlyCustomer | null>(null);
  const [purchases, setPurchases] = useState<MonthlyPurchase[]>([]);
  const [loading, setLoading] = useState(true);

  const [scanOutId, setScanOutId] = useState('');
  const [scanOutQty, setScanOutQty] = useState('1');
  const [selectedPriceType, setSelectedPriceType] = useState<'customerPrice' | 'landingPrice' | 'ppPrice' | 'mrpPrice'>('customerPrice');
  const [scanOutBarcode, setScanOutBarcode] = useState('');
  const [adding, setAdding] = useState(false);
  const [billing, setBilling] = useState(false);
  const [applyTax, setApplyTax] = useState(false);
  const [generatedBill, setGeneratedBill] = useState<{ order: any, purchases: any[] } | null>(null);

  const [pendingList, setPendingList] = useState<PendingItem[]>([]);

  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  useEffect(() => {
    if (id) fetchLedger();
  }, [id]);

  const fetchLedger = async () => {
    try {
      const res = await fetch(`/api/monthly-customers/${id}`);
      if (res.ok) {
        const data = await res.json();
        setCustomer(data.customer);
        setPurchases(data.purchases);
      } else {
        showToast('Customer not found', 'error');
        router.push('/monthly-customers');
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleBarcodeScan = (barcode: string) => {
    const match = barcode.match(/AG-([a-zA-Z0-9]+)/i);
    if (match) {
      const barcodeIdEnd = match[1].toLowerCase();
      const p = products.find(prod => String(prod.id).toLowerCase().endsWith(barcodeIdEnd));
      if (p) {
        if (!p.isInscanned) {
          showToast('This product has not been in-scanned yet.', 'error');
          setScanOutBarcode('');
          return;
        }
        addToPendingList(String(p.id), 1, selectedPriceType);
        setScanOutBarcode('');
      } else {
        showToast('Product not found for this barcode', 'error');
      }
    } else {
      showToast('Invalid barcode format', 'error');
    }
  };

  const addToPendingList = (productId: string, qty: number, priceType: typeof selectedPriceType) => {
    const selectedProduct = products.find(p => p.id === productId);
    if (!selectedProduct) return;

    if (!selectedProduct.isInscanned) {
      showToast('This product has not been in-scanned yet.', 'error');
      return;
    }

    const existingItemIndex = pendingList.findIndex(item => item.productId === productId && item.priceType === priceType);
    const activePrice = selectedProduct[priceType] ?? selectedProduct.price ?? 0;
    
    let newQty = qty;
    if (existingItemIndex >= 0) {
      newQty = pendingList[existingItemIndex].qty + qty;
    }
    
    if (newQty > selectedProduct.inscans) {
      showToast(`Cannot add ${newQty}. Only ${selectedProduct.inscans} left in stock!`, 'error');
      return;
    }

    if (existingItemIndex >= 0) {
      const newList = [...pendingList];
      newList[existingItemIndex] = {
        ...newList[existingItemIndex],
        qty: newQty,
        subtotal: newQty * activePrice
      };
      setPendingList(newList);
      showToast(`Updated quantity of ${selectedProduct.name} in pending list`, 'info');
    } else {
      setPendingList([...pendingList, {
        productId,
        productName: selectedProduct.name,
        qty: newQty,
        activePrice,
        priceType,
        subtotal: newQty * activePrice
      }]);
      showToast(`Added ${selectedProduct.name} to pending list`, 'success');
    }
  };

  const removeFromPendingList = (index: number) => {
    setPendingList(pendingList.filter((_, i) => i !== index));
  };

  const updatePendingListQty = (index: number, delta: number) => {
    const item = pendingList[index];
    const selectedProduct = products.find(p => p.id === item.productId);
    if (!selectedProduct) return;

    const newQty = item.qty + delta;
    if (newQty <= 0) {
      removeFromPendingList(index);
      return;
    }

    if (newQty > selectedProduct.inscans) {
      showToast(`Cannot add ${newQty}. Only ${selectedProduct.inscans} left in stock!`, 'error');
      return;
    }

    const newList = [...pendingList];
    newList[index] = {
      ...newList[index],
      qty: newQty,
      subtotal: newQty * item.activePrice
    };
    setPendingList(newList);
  };

  const updatePendingListPriceType = (index: number, newPriceType: 'customerPrice' | 'landingPrice' | 'ppPrice' | 'mrpPrice') => {
    const item = pendingList[index];
    const selectedProduct = products.find(p => p.id === item.productId);
    if (!selectedProduct) return;

    const activePrice = selectedProduct[newPriceType] ?? selectedProduct.price ?? 0;
    
    const newList = [...pendingList];
    newList[index] = {
      ...newList[index],
      priceType: newPriceType,
      activePrice,
      subtotal: item.qty * activePrice
    };
    setPendingList(newList);
  };

  const handleConfirmTabAdd = async () => {
    if (pendingList.length === 0) { showToast('No items to add', 'error'); return; }
    
    setAdding(true);
    try {
      const res = await fetch(`/api/monthly-customers/${id}/bulk-purchases`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items: pendingList }),
      });
      if (res.ok) {
        const data = await res.json();
        
        // Add new purchases to the top of the purchases list
        if (data.processedPurchases) {
          const newPurchases = data.processedPurchases.map((p: any) => p.purchase);
          setPurchases(prev => [...newPurchases, ...prev].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()));
          
          // Update product quantities locally
          data.processedPurchases.forEach((p: any) => {
            if (p.product) setProductLocally(p.product);
          });
        }
        
        showToast(`Added ${pendingList.length} items to tab!`, 'success');
        setPendingList([]);
        setScanOutId(''); setScanOutQty('1'); setScanOutBarcode('');
      } else {
        const err = await res.json();
        showToast(err.error || 'Failed to add purchases', 'error');
      }
    } catch (e) {
      showToast('Failed to add purchases', 'error');
    } finally {
      setAdding(false);
    }
  };

  const handleGenerateBill = async () => {
    if (!confirm('Are you sure you want to generate the final bill for all unpaid items? This will mark them as Paid.')) return;
    setBilling(true);
    try {
      const res = await fetch(`/api/monthly-customers/${id}/generate-bill`, { 
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ applyTax })
      });
      if (res.ok) {
        const data = await res.json();
        setGeneratedBill({ order: data.order, purchases: data.purchases });
        // Refresh purchases to show them as paid
        fetchLedger();
        showToast('Bill generated successfully!', 'success');
      } else {
        const err = await res.json();
        showToast(err.error || 'Failed to generate bill', 'error');
      }
    } catch (e) {
      showToast('Failed to generate bill', 'error');
    } finally {
      setBilling(false);
    }
  };


  if (loading || !customer) {
    return <div style={{ padding: 40, textAlign: 'center', color: 'var(--text3)' }}>Loading ledger...</div>;
  }

  const unpaidPurchases = purchases.filter(p => p.status === 'Unpaid');
  const paidPurchases = purchases.filter(p => p.status === 'Paid');
  const unpaidTotal = unpaidPurchases.reduce((sum, p) => sum + p.total, 0);

  const totalPages = Math.ceil(purchases.length / itemsPerPage);
  const paginatedPurchases = purchases.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  return (
    <>
      <style>{`
        @media print {
          @page { margin: 0; }
          body, html { height: 100vh !important; overflow: hidden !important; background: #fff !important; }
          header, nav, aside, .sidebar, .topbar, .page-header { display: none !important; }
          .main-content, .content-area { padding: 0 !important; margin: 0 !important; }
          #print-bill-area {
            position: fixed; left: 0; top: 0; width: 100vw; height: 100vh;
            background: #fff !important; z-index: 9999999;
            margin: 0; padding: 40px !important; box-sizing: border-box; color: #000 !important;
          }
          #print-bill-buttons, .generated-bill-title, .toast-container { display: none !important; }
        }
      `}</style>
      
      <div className="animate-fade-up">
        <PageHeader 
          title={`Ledger: ${customer.name}`} 
          subtitle={`${customer.mobile ? `+91 ${customer.mobile}` : 'Monthly Customer Tab'} • Total Purchased Items: ${customer.totalPurchasedQty || 0}`}
          action={
            <Button variant="ghost" onClick={() => router.push('/monthly-customers')}>← Back to Directory</Button>
          }
        />

        <div className="two-col-grid" style={{ marginBottom: 20 }}>
          {/* ADD PURCHASE FORM */}
          <Card>
            <CardHead title="▼ Add Purchase to Tab" />
            <CardBody>
              <Field label="Scan Barcode (Focus & Scan)">
                <Input
                  value={scanOutBarcode}
                  onChange={e => {
                    const val = e.target.value;
                    setScanOutBarcode(val);
                    if (val.trim().match(/^AG-[a-zA-Z0-9]{6}$/i)) {
                      handleBarcodeScan(val.trim());
                    }
                  }}
                  onKeyDown={e => { if (e.key === 'Enter') handleBarcodeScan(scanOutBarcode); }}
                  placeholder="e.g. AG-A1B2C3"
                />
              </Field>
              <Field label="Product (Manual Select)">
                <Select value={scanOutId} onChange={e => setScanOutId(e.target.value)}>
                  <option value="">— select product —</option>
                  {products.filter(p => p.isInscanned).map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                </Select>
              </Field>
              <Field label="Quantity">
                <Input 
                  type="text" 
                  inputMode="numeric"
                  name={`ledger_qty_${Date.now()}`} 
                  autoComplete="new-password" 
                  value={scanOutQty} 
                  onChange={e => setScanOutQty(e.target.value.replace(/\D/g, ''))} 
                />
              </Field>
              <Field label="Pricing Option">
                <Select value={selectedPriceType} onChange={e => setSelectedPriceType(e.target.value as any)}>
                  <option value="customerPrice">Customer Price</option>
                  <option value="landingPrice">Landing Price</option>
                  <option value="ppPrice">PP Price</option>
                  <option value="mrpPrice">MRP Price</option>
                </Select>
              </Field>

              <Button 
                variant="ghost" 
                onClick={() => {
                  if (!scanOutId) {
                    showToast('Please select a product first', 'error');
                    return;
                  }
                  addToPendingList(scanOutId, parseInt(scanOutQty) || 1, selectedPriceType);
                }}
                style={{ marginBottom: 16, border: '1px solid var(--border)', background: 'var(--bg2)' }}
              >
                + Add to List
              </Button>

              {pendingList.length > 0 && (
                <div style={{ marginBottom: 16, padding: '12px', background: 'var(--bg3)', borderRadius: 8, border: '1px solid var(--border)' }}>
                  <div style={{ fontSize: 13, color: 'var(--text3)', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 8 }}>Pending List ({pendingList.length} items)</div>
                  <div className="table-responsive-wrapper" style={{ marginBottom: 12 }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                      <thead>
                        <tr style={{ borderBottom: '1px solid var(--border)', textAlign: 'left', color: 'var(--text3)' }}>
                          <th style={{ padding: '6px 4px' }}>Item</th>
                          <th style={{ padding: '6px 4px' }}>Qty</th>
                          <th style={{ padding: '6px 4px' }}>Pricing</th>
                          <th style={{ padding: '6px 4px', textAlign: 'right' }}>Subtotal</th>
                          <th style={{ padding: '6px 4px' }}></th>
                        </tr>
                      </thead>
                      <tbody>
                        {pendingList.map((item, idx) => (
                          <tr key={idx} style={{ borderBottom: '1px solid var(--border2)' }}>
                            <td style={{ padding: '8px 4px', color: 'var(--text)' }}>
                              <div style={{ fontWeight: 500 }}>{item.productName}</div>
                              <div style={{ fontSize: 11, color: 'var(--text3)' }}>
                                @ ₹{item.activePrice.toLocaleString('en-IN')}
                                {(() => {
                                  const prod = products.find(p => p.id === item.productId);
                                  const stock = prod ? prod.inscans : 0;
                                  const isLow = stock <= 10;
                                  return <span style={{ marginLeft: 6, color: isLow ? 'var(--red)' : 'var(--text3)', fontWeight: isLow ? 600 : 400 }}>({stock} left in stock)</span>;
                                })()}
                              </div>
                            </td>
                            <td style={{ padding: '8px 4px', color: 'var(--text2)' }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                <button onClick={() => updatePendingListQty(idx, -1)} style={{ background: 'var(--bg2)', border: '1px solid var(--border)', borderRadius: 4, width: 24, height: 24, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text)' }}>-</button>
                                <span style={{ minWidth: 20, textAlign: 'center' }}>{item.qty}</span>
                                <button onClick={() => updatePendingListQty(idx, 1)} style={{ background: 'var(--bg2)', border: '1px solid var(--border)', borderRadius: 4, width: 24, height: 24, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text)' }}>+</button>
                              </div>
                            </td>
                            <td style={{ padding: '8px 4px' }}>
                              <select 
                                value={item.priceType} 
                                onChange={e => updatePendingListPriceType(idx, e.target.value as any)}
                                style={{ padding: '4px 8px', borderRadius: 4, border: '1px solid var(--border)', background: 'var(--bg2)', color: 'var(--text)', fontSize: 12, cursor: 'pointer' }}
                              >
                                <option value="customerPrice">Customer</option>
                                <option value="landingPrice">Landing</option>
                                <option value="ppPrice">PP</option>
                                <option value="mrpPrice">MRP</option>
                              </select>
                            </td>
                            <td style={{ padding: '8px 4px', textAlign: 'right', fontWeight: 600, color: 'var(--text)' }}>₹{item.subtotal.toLocaleString('en-IN')}</td>
                            <td style={{ padding: '8px 4px', textAlign: 'right' }}>
                              <button onClick={() => removeFromPendingList(idx)} style={{ color: 'var(--red)', background: 'none', border: 'none', cursor: 'pointer', fontSize: 16 }}>×</button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: 8, borderTop: '1px solid var(--border)' }}>
                    <span style={{ fontSize: 12, color: 'var(--text3)', textTransform: 'uppercase', letterSpacing: 1 }}>Total Pending Amount</span>
                    <span style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 24, color: 'var(--gold)', letterSpacing: 1 }}>
                      ₹{pendingList.reduce((sum, item) => sum + item.subtotal, 0).toLocaleString('en-IN')}
                    </span>
                  </div>
                </div>
              )}

              <Button variant="gold" fullWidth onClick={handleConfirmTabAdd} disabled={adding || pendingList.length === 0}>
                {adding ? 'Adding...' : '▼ Confirm & Add All to Tab'}
              </Button>
            </CardBody>
          </Card>

          {/* UNPAID ITEMS SUMMARY */}
          <Card>
            <CardHead title="Unpaid Tab Summary" />
            <CardBody>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                <div>
                  <div style={{ fontSize: 13, color: 'var(--text3)', textTransform: 'uppercase', letterSpacing: 1 }}>Total Outstanding</div>
                  <div style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 42, color: 'var(--red)', letterSpacing: 1 }}>₹{unpaidTotal.toLocaleString('en-IN')}</div>
                  <div style={{ fontSize: 12, color: 'var(--text2)' }}>{unpaidPurchases.length} items on tab</div>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 12 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <input 
                      type="checkbox" 
                      id="applyTaxMonthly" 
                      checked={applyTax} 
                      onChange={(e) => setApplyTax(e.target.checked)} 
                      style={{ width: 16, height: 16, cursor: 'pointer' }}
                    />
                    <label htmlFor="applyTaxMonthly" style={{ fontSize: 14, cursor: 'pointer', fontWeight: 500, color: 'var(--text)' }}>
                      Apply 18% GST
                    </label>
                  </div>
                  <Button variant="red" disabled={unpaidPurchases.length === 0 || billing} onClick={handleGenerateBill}>
                    {billing ? 'Generating...' : 'Generate Final Bill'}
                  </Button>
                </div>
              </div>

              {generatedBill && (
                <div id="print-bill-area" className="animate-fade-up" style={{ marginTop: 24 }}>
                  <div className="generated-bill-title" style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: 1, color: 'var(--text3)', marginBottom: 8 }}>Generated Consolidated Bill</div>
                  <div className="bill-preview">
                    <div style={{ marginBottom: 20 }}>
                      <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
                        <div style={{ fontSize: 32, fontWeight: 400, color: '#2563eb', letterSpacing: -0.5 }}>AG</div>
                        <div style={{ fontSize: 28, fontWeight: 800, color: '#0f172a', letterSpacing: 1 }}>ENTERPRISES</div>
                      </div>
                      <div style={{ fontSize: 11, letterSpacing: 1.5, color: '#64748b', textTransform: 'uppercase', fontWeight: 600, marginTop: 4 }}>Paints and Painting Services</div>
                    </div>
                    
                    <div style={{ borderBottom: '1px solid #eee', marginBottom: 20 }}></div>

                    <div className="bill-flex-row" style={{ marginBottom: 40 }}>
                      <div>
                        <p style={{ margin: '0 0 4px', color: '#333', fontSize: 13 }}>Bill To (Monthly Tab):</p>
                        <p style={{ margin: 0, fontWeight: 700, fontSize: 14, color: '#000' }}>{generatedBill.order.customerName}</p>
                        {generatedBill.order.customerMobile && <p style={{ margin: '2px 0 0', color: '#333', fontSize: 13 }}>+91 {generatedBill.order.customerMobile}</p>}
                      </div>
                      <div style={{ textAlign: 'right', color: '#333', fontSize: 13, lineHeight: '1.6' }}>
                        <div>Invoice Date: {new Date(generatedBill.order.time).toLocaleDateString('en-US', { month: '2-digit', day: '2-digit', year: 'numeric' })}</div>
                        <div>Time: {new Date(generatedBill.order.time).toLocaleTimeString('en-US', { hour: '2-digit', minute:'2-digit' })}</div>
                      </div>
                    </div>

                    <div style={{ borderTop: '2px solid #eee', borderBottom: '2px solid #eee', marginBottom: 20 }}>
                  <div className="table-responsive-wrapper">
                    <table style={{ width: '100%', borderCollapse: 'collapse', whiteSpace: 'nowrap' }}>
                      <thead>
                        <tr>
                          <th style={{ padding: '12px 0', textAlign: 'left', fontSize: 13, fontWeight: 700, color: '#000' }}>Description</th>
                          <th style={{ padding: '12px 0', textAlign: 'center', fontSize: 13, fontWeight: 700, color: '#000' }}>Unit Price</th>
                          <th style={{ padding: '12px 0', textAlign: 'center', fontSize: 13, fontWeight: 700, color: '#000' }}>Qty</th>
                          <th style={{ padding: '12px 0', textAlign: 'right', fontSize: 13, fontWeight: 700, color: '#000' }}>Subtotal</th>
                        </tr>
                      </thead>
                      <tbody>
                        {generatedBill.purchases.map((purchase: any, i: number) => (
                          <tr key={i} style={{ borderBottom: i !== generatedBill.purchases.length - 1 ? '1px solid #f5f5f5' : 'none' }}>
                            <td style={{ padding: '12px 0', fontSize: 13, color: '#333' }}>{purchase.productName}</td>
                            <td style={{ padding: '12px 0', textAlign: 'center', fontSize: 13, color: '#333' }}>{purchase.price.toLocaleString('en-IN', {minimumFractionDigits: 2})}</td>
                            <td style={{ padding: '12px 0', textAlign: 'center', fontSize: 13, color: '#333' }}>{purchase.qty}</td>
                            <td style={{ padding: '12px 0', textAlign: 'right', fontSize: 13, color: '#333' }}>{purchase.total.toLocaleString('en-IN', {minimumFractionDigits: 2})}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 60 }}>
                      <div style={{ width: '220px', textAlign: 'right', fontSize: 13, color: '#333', lineHeight: '1.8' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                          <span>Subtotal:</span>
                          <span>₹{(generatedBill.order.totalAmount - (generatedBill.order.taxAmount || 0)).toLocaleString('en-IN', {minimumFractionDigits: 2})}</span>
                        </div>
                        {generatedBill.order.taxAmount > 0 && (
                          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                            <span>TAX (18%):</span>
                            <span>₹{generatedBill.order.taxAmount.toLocaleString('en-IN', {minimumFractionDigits: 2})}</span>
                          </div>
                        )}
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, fontSize: 15, color: '#000', marginTop: 4 }}>
                          <span>Grand Total:</span>
                          <span>₹{generatedBill.order.totalAmount.toLocaleString('en-IN', {minimumFractionDigits: 2})}</span>
                        </div>
                      </div>
                    </div>
                    <div style={{ borderBottom: '1px solid #eee', marginBottom: 20 }}></div>
                    <div className="bill-flex-row" style={{ alignItems: 'flex-end', fontSize: 11, color: '#555', lineHeight: '1.6' }}>
                      <div>
                        <div style={{ fontWeight: 800, color: '#000', fontSize: 13, marginBottom: 4 }}>AG Enterprises</div>
                        <div>Opp. Government Hospital, Near Union Bank,</div>
                        <div>Saidapur, Karnataka 585221</div>
                        <div style={{ marginTop: 4, color: '#333' }}><strong>Phone:</strong> +91 86604 11135</div>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <div style={{ fontWeight: 600, color: '#333', marginBottom: 2 }}>Payment details:</div>
                        <div>Cash / UPI</div>
                      </div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 10, marginTop: 10 }} id="print-bill-buttons">
                    <Button variant="ghost" style={{ flex: 1 }} onClick={() => {
                      window.print();
                      showToast('Bill sent to printer', 'info');
                    }}>⎙ Print</Button>
                    <Button variant="ghost" style={{ flex: 1 }} onClick={() => setGeneratedBill(null)}>Close</Button>
                  </div>
                </div>
              )}
            </CardBody>
          </Card>
        </div>

        {/* PURCHASES LIST */}
        <Card>
          <CardHead title="Purchase History" />
          <CardBody style={{ padding: 0 }}>
            {purchases.length === 0 ? (
              <EmptyState message="No purchases found for this customer." icon="🛍️" />
            ) : (
              <>
                <Table headers={['Date', 'Product', 'Qty', 'Unit Price', 'Total', 'Status']}>
                  {paginatedPurchases.map(p => (
                    <tr key={p.id}>
                      <td style={tdMonoStyle}>{new Date(p.createdAt).toLocaleString('en-IN', { dateStyle: 'short', timeStyle: 'short' })}</td>
                      <td style={tdStyle}>
                        <div style={{ fontWeight: 500 }}>{p.productName}</div>
                        <div style={{ fontSize: 11, color: 'var(--text3)', textTransform: 'capitalize' }}>{p.priceType.replace(/([A-Z])/g, ' $1').trim()}</div>
                      </td>
                      <td style={tdMonoStyle}>{p.qty}</td>
                      <td style={tdMonoStyle}>₹{p.price.toLocaleString('en-IN')}</td>
                      <td style={tdMonoStyle}>
                        <div style={{ color: p.status === 'Unpaid' ? 'var(--red)' : 'var(--text)' }}>
                          ₹{p.total.toLocaleString('en-IN')}
                        </div>
                        {(p.taxAmount || 0) > 0 && (
                          <div style={{ fontSize: 11, color: 'var(--red)' }}>
                            +₹{p.taxAmount!.toLocaleString('en-IN')} Tax
                          </div>
                        )}
                      </td>
                      <td style={tdStyle}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <Pill variant={p.status === 'Paid' ? 'ok' : 'out'}>{p.status}</Pill>

                        </div>
                      </td>
                    </tr>
                  ))}
                </Table>
                {purchases.length > 0 && (
                  <Pagination currentPage={currentPage} totalPages={totalPages} onPageChange={setCurrentPage} />
                )}
              </>
            )}
          </CardBody>
        </Card>
      </div>
    </>
  );
}

export default function CustomerLedgerPage() {
  return (
    <Suspense fallback={<div style={{ padding: 40, textAlign: 'center', color: 'var(--text3)' }}>Loading ledger...</div>}>
      <CustomerLedgerContent />
    </Suspense>
  );
}
