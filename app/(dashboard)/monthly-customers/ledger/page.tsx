'use client';

import { Suspense, useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { MonthlyCustomer, MonthlyPurchase, Product } from '@/types';
import { PageHeader, Card, CardHead, CardBody, Button, Table, Field, Input, Select, EmptyState, Pill, tdStyle, tdMonoStyle, Pagination } from '@/components/ui';
import { useStore } from '@/context/StoreContext';
import { DateRangeFilter, filterByDateRange } from '@/components/DateRangeFilter';

interface PendingItem {
  productId: string;
  productName: string;
  size?: string;
  qty: number;
  activePrice: number;
  priceType: 'customerPrice' | 'landingPrice' | 'ppPrice' | 'mrpPrice';
  subtotal: number;
}

function CustomerLedgerContent() {
  const searchParams = useSearchParams();
  const id = searchParams.get('id');
  const router = useRouter();
  const { products, vendors, showToast, setProductLocally, addScanLogLocally } = useStore();
  
  const [billConfirmDialog, setBillConfirmDialog] = useState(false);
  const [customer, setCustomer] = useState<MonthlyCustomer | null>(null);
  const [purchases, setPurchases] = useState<MonthlyPurchase[]>([]);
  const [loading, setLoading] = useState(true);

  const [scanOutVendor, setScanOutVendor] = useState('');
  const [scanOutId, setScanOutId] = useState('');
  const [scanOutQty, setScanOutQty] = useState('1');
  const [selectedPriceType, setSelectedPriceType] = useState<'customerPrice' | 'landingPrice' | 'ppPrice' | 'mrpPrice'>('customerPrice');
  const [scanOutBarcode, setScanOutBarcode] = useState('');
  const [adding, setAdding] = useState(false);
  const [billing, setBilling] = useState(false);
  const [applyTax, setApplyTax] = useState(false);
  const [generatedBill, setGeneratedBill] = useState<{ order: any, purchases: any[] } | null>(null);

  const [pendingList, setPendingList] = useState<PendingItem[]>([]);

  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [sizeFilter, setSizeFilter] = useState('');

  const [currentPage, setCurrentPage] = useState(1);
  const [selectedHistoricalBill, setSelectedHistoricalBill] = useState<MonthlyPurchase[] | null>(null);
  const itemsPerPage = 30;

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
        size: selectedProduct.size || '',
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
    setBillConfirmDialog(false);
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

  const filteredPurchases = purchases.filter(p => {
    if (!filterByDateRange(p.createdAt, startDate, endDate)) return false;
    if (sizeFilter && p.size) {
      if (!p.size.toLowerCase().includes(sizeFilter.toLowerCase())) return false;
    } else if (sizeFilter && !p.size) {
      return false;
    }
    return true;
  });

  const totalPages = Math.ceil(filteredPurchases.length / itemsPerPage);
  const paginatedPurchases = filteredPurchases.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  return (
    <>
      <style>{`
        @media print {
          @page { margin: 0; }
          html, body, div, section, main, article, table, tbody, tr, td, th {
            position: static !important;
            overflow: visible !important;
            height: auto !important;
            max-height: none !important;
            background: transparent !important;
          }
          body, html { background: #fff !important; }
          body * { visibility: hidden !important; }
          #print-bill-area, #print-bill-area * { 
            visibility: visible !important; 
          }
          #print-bill-area {
            position: absolute !important; 
            left: 0 !important; 
            top: 0 !important;
            width: 100% !important; 
            margin: 0 !important; 
            padding: 10mm !important;
            background: #fff !important;
          }
          #print-bill-buttons, .generated-bill-title, .toast-container { 
            display: none !important; 
          }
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
              <Field label="Filter By Vendor (Optional)">
                <Select value={scanOutVendor} onChange={e => {
                  setScanOutVendor(e.target.value);
                  setScanOutId('');
                }}>
                  <option value="">— All Vendors —</option>
                  {vendors.map(v => <option key={v.id} value={v.name}>{v.name}</option>)}
                </Select>
              </Field>
              <Field label="Product (Manual Select)">
                <Select value={scanOutId} onChange={e => setScanOutId(e.target.value)}>
                  <option value="">— select product —</option>
                  {products
                    .filter(p => scanOutVendor ? p.vendor === scanOutVendor : true)
                    .map(p => <option key={p.id} value={p.id}>{p.size ? `${p.name} - ${p.size}` : p.name}</option>)}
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
                variant="gold" 
                onClick={() => {
                  if (!scanOutId) {
                    showToast('Please select a product first', 'error');
                    return;
                  }
                  addToPendingList(scanOutId, parseInt(scanOutQty) || 1, selectedPriceType);
                }}
                style={{ marginBottom: 16 }}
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
                          <th style={{ padding: '6px 4px' }}>Size</th>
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
                            <td style={{ padding: '8px 4px', color: 'var(--text)' }}>
                              <div style={{ fontWeight: 500 }}>{item.size || '-'}</div>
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
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                      <span style={{ fontSize: 12, color: 'var(--text3)', textTransform: 'uppercase', letterSpacing: 1 }}>Total Pending Amount</span>
                      <select 
                        onChange={(e) => {
                          const newPriceType = e.target.value as PendingItem['priceType'];
                          if (newPriceType) {
                            const newList = pendingList.map(item => {
                              const prod = products.find(p => p.id === item.productId);
                              const activePrice = prod ? (prod[newPriceType] as number ?? prod.price ?? 0) : item.activePrice;
                              return { ...item, priceType: newPriceType, activePrice, subtotal: item.qty * activePrice };
                            });
                            setPendingList(newList);
                          }
                        }}
                        style={{ padding: '4px 8px', borderRadius: 4, border: '1px solid var(--border)', background: 'var(--bg2)', color: 'var(--text)', fontSize: 12, cursor: 'pointer' }}
                      >
                        <option value="">-- Apply to all --</option>
                        <option value="customerPrice">Customer Price</option>
                        <option value="landingPrice">Landing Price</option>
                        <option value="ppPrice">PP Price</option>
                        <option value="mrpPrice">MRP Price</option>
                      </select>
                    </div>
                    <span style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 24, color: 'var(--gold)', letterSpacing: 1 }}>
                      ₹{pendingList.reduce((sum, item) => sum + item.subtotal, 0).toLocaleString('en-IN')}
                    </span>
                  </div>
                </div>
              )}

              <Button variant="gold" fullWidth onClick={handleConfirmTabAdd} disabled={adding}>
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
                  <Button variant="red" disabled={unpaidPurchases.length === 0 || billing} onClick={() => setBillConfirmDialog(true)}>
                    {billing ? 'Generating...' : 'Generate Final Bill'}
                  </Button>
                </div>
              </div>

              {generatedBill && (
                <div id="print-bill-area" className="animate-fade-up" style={{ marginTop: 24 }}>
                  <div className="generated-bill-title" style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: 1, color: 'var(--text3)', marginBottom: 8 }}>Generated Consolidated Bill</div>
                  <div className="bill-preview" style={{ padding: 16, border: '2px solid #000', borderRadius: 8, fontFamily: "'Times New Roman', serif", color: '#000', background: '#fff' }}>
                    
                    {/* Header */}
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '2px solid #000', paddingBottom: 12, marginBottom: 16 }}>
                      <div>
                        <div style={{ fontWeight: 700, fontSize: 14, textTransform: 'uppercase', letterSpacing: 1 }}>BILL / CASH MEMO</div>
                        <h1 style={{ margin: '4px 0', fontSize: 32, fontWeight: 800, letterSpacing: 1 }}>AG ENTERPRISES</h1>
                        <div style={{ fontSize: 14, fontWeight: 600 }}>Paints & Painting Services</div>
                        <div style={{ fontSize: 13, marginTop: 4 }}>Opp. Government Hospital, Near Union Bank, Saidapur 585221</div>
                        <div style={{ fontSize: 13 }}>Phone: +91 86604 11135</div>
                      </div>
                      <div style={{ textAlign: 'right', fontSize: 14, lineHeight: 1.6 }}>
                        <div><strong>Date:</strong> {new Date(generatedBill.order.time).toLocaleDateString('en-IN', { month: '2-digit', day: '2-digit', year: 'numeric' })}</div>
                        <div><strong>Time:</strong> {new Date(generatedBill.order.time).toLocaleTimeString('en-US', { hour: '2-digit', minute:'2-digit' })}</div>
                        <div style={{ marginTop: 8 }}><strong>Payment:</strong> Cash / UPI</div>
                      </div>
                    </div>

                    {/* Customer Info */}
                    {generatedBill.order.customerName && (
                      <div style={{ marginBottom: 16, fontSize: 15 }}>
                        <strong>Customer Name:</strong> {generatedBill.order.customerName} {generatedBill.order.customerMobile && `(+91 ${generatedBill.order.customerMobile})`}
                      </div>
                    )}

                    {/* Table */}
                    <table style={{ width: '100%', borderCollapse: 'collapse', border: '2px solid #000', fontSize: 14, marginBottom: 0 }}>
                      <thead>
                        <tr style={{ borderBottom: '2px solid #000' }}>
                          <th style={{ padding: 8, borderRight: '1px solid #000', textAlign: 'center', width: 60 }}>SL.No</th>
                          <th style={{ padding: 8, borderRight: '1px solid #000', textAlign: 'left' }}>PARTICULARS</th>
                          <th style={{ padding: 8, borderRight: '1px solid #000', textAlign: 'center', width: 80 }}>SIZE</th>
                          <th style={{ padding: 8, borderRight: '1px solid #000', textAlign: 'center', width: 60 }}>QTY</th>
                          <th style={{ padding: 8, borderRight: '1px solid #000', textAlign: 'right', width: 100 }}>RATE</th>
                          <th style={{ padding: 8, textAlign: 'right', width: 120 }}>AMOUNT (₹)</th>
                        </tr>
                      </thead>
                      <tbody>
                        {generatedBill.purchases.map((purchase: any, idx: number) => (
                          <tr key={idx} style={{ borderBottom: '1px solid #000' }}>
                            <td style={{ padding: 8, borderRight: '1px solid #000', textAlign: 'center' }}>{idx + 1}</td>
                            <td style={{ padding: 8, borderRight: '1px solid #000' }}>{purchase.productName}</td>
                            <td style={{ padding: 8, borderRight: '1px solid #000', textAlign: 'center' }}>{purchase.size || '-'}</td>
                            <td style={{ padding: 8, borderRight: '1px solid #000', textAlign: 'center' }}>{purchase.qty}</td>
                            <td style={{ padding: 8, borderRight: '1px solid #000', textAlign: 'right' }}>{purchase.price.toLocaleString('en-IN', {minimumFractionDigits: 2})}</td>
                            <td style={{ padding: 8, textAlign: 'right' }}>{purchase.total.toLocaleString('en-IN', {minimumFractionDigits: 2})}</td>
                          </tr>
                        ))}
                        {/* Totals */}
                        <tr style={{ borderTop: '2px solid #000' }}>
                          <td colSpan={4} style={{ borderRight: '1px solid #000' }}></td>
                          <td style={{ padding: 8, borderRight: '1px solid #000', fontWeight: 'bold', textAlign: 'right' }}>Subtotal:</td>
                          <td style={{ padding: 8, textAlign: 'right' }}>{(generatedBill.order.totalAmount - (generatedBill.order.taxAmount || 0)).toLocaleString('en-IN', {minimumFractionDigits: 2})}</td>
                        </tr>
                        {generatedBill.order.taxAmount > 0 && (
                          <tr>
                            <td colSpan={4} style={{ borderRight: '1px solid #000' }}></td>
                            <td style={{ padding: 8, borderRight: '1px solid #000', fontWeight: 'bold', textAlign: 'right' }}>TAX (18%):</td>
                            <td style={{ padding: 8, textAlign: 'right' }}>{generatedBill.order.taxAmount.toLocaleString('en-IN', {minimumFractionDigits: 2})}</td>
                          </tr>
                        )}
                        <tr style={{ borderTop: '2px solid #000' }}>
                          <td colSpan={4} style={{ borderRight: '1px solid #000' }}></td>
                          <td style={{ padding: 8, borderRight: '1px solid #000', fontWeight: 'bold', fontSize: 16, textAlign: 'right' }}>TOTAL AMOUNT:</td>
                          <td style={{ padding: 8, fontWeight: 'bold', fontSize: 16, textAlign: 'right' }}>{generatedBill.order.totalAmount.toLocaleString('en-IN', {minimumFractionDigits: 2})}</td>
                        </tr>
                      </tbody>
                    </table>

                    {/* Footer Removed */}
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
          <CardHead 
            title="Purchase History" 
            right={
              <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                {(startDate || endDate) && filteredPurchases.length > 0 && (
                  <Button variant="ghost" size="sm" onClick={() => setSelectedHistoricalBill(filteredPurchases)}>
                    ⎙ Print All Items
                  </Button>
                )}
                <DateRangeFilter 
                  startDate={startDate} endDate={endDate} 
                  onStartDateChange={setStartDate} onEndDateChange={setEndDate} 
                />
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
              </div>
            }
          />
          <CardBody style={{ padding: 0 }}>
            {purchases.length === 0 ? (
              <EmptyState message="No purchases found for this customer." icon="🛍️" />
            ) : (
              <>
                <Table headers={['Date', 'Product', 'Size', 'Vendor', 'Qty', 'Unit Price', 'Total', 'Status', 'Action']}>
                  {paginatedPurchases.map(p => (
                    <tr key={p.id}>
                      <td style={tdMonoStyle}>{new Date(p.createdAt).toLocaleString('en-IN', { dateStyle: 'short', timeStyle: 'short' })}</td>
                      <td style={tdStyle}>
                        <div style={{ fontWeight: 500 }}>{p.productName}</div>
                        <div style={{ fontSize: 11, color: 'var(--text3)', textTransform: 'capitalize' }}>{p.priceType.replace(/([A-Z])/g, ' $1').trim()}</div>
                      </td>
                      <td style={tdStyle}>{p.size || '-'}</td>
                      <td style={{ ...tdStyle, color: 'var(--text3)' }}>
                        {products.find(prod => prod.id === p.productId)?.vendor || '-'}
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
                      <td style={tdStyle}>
                        <Button variant="ghost" size="sm" onClick={() => setSelectedHistoricalBill([p])}>
                          ⎙ Print
                        </Button>
                      </td>
                    </tr>
                  ))}
                </Table>
                {filteredPurchases.length > 0 && (
                  <Pagination currentPage={currentPage} totalPages={totalPages} onPageChange={setCurrentPage} />
                )}
              </>
            )}
          </CardBody>
        </Card>
      </div>

      {selectedHistoricalBill && (
        <div className="modal-backdrop" style={{ position: 'fixed', inset: 0, background: '#f8fafc', zIndex: 1000, display: 'flex', alignItems: 'flex-start', justifyContent: 'center', padding: '40px 20px', overflowY: 'auto' }}>
          <div id="print-bill-area" style={{ background: '#fff', padding: 40, borderRadius: 12, width: '100%', maxWidth: 800, margin: 'auto', boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
              <div style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: 1, color: 'var(--text3)' }}>Historical Bill Preview</div>
              <button onClick={() => setSelectedHistoricalBill(null)} id="print-bill-buttons" style={{ background: 'none', border: 'none', fontSize: 24, cursor: 'pointer', color: '#666' }}>×</button>
            </div>
            
            <div className="bill-preview" style={{ padding: 16, border: '2px solid #000', borderRadius: 8, fontFamily: "'Times New Roman', serif", color: '#000', background: '#fff' }}>
              
              {/* Header */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '2px solid #000', paddingBottom: 12, marginBottom: 16 }}>
                <div>
                  <div style={{ fontWeight: 700, fontSize: 14, textTransform: 'uppercase', letterSpacing: 1 }}>BILL / CASH MEMO</div>
                  <h1 style={{ margin: '4px 0', fontSize: 32, fontWeight: 800, letterSpacing: 1 }}>AG ENTERPRISES</h1>
                  <div style={{ fontSize: 14, fontWeight: 600 }}>Paints & Painting Services</div>
                  <div style={{ fontSize: 13, marginTop: 4 }}>Opp. Government Hospital, Near Union Bank, Saidapur 585221</div>
                  <div style={{ fontSize: 13 }}>Phone: +91 86604 11135</div>
                </div>
                <div style={{ textAlign: 'right', fontSize: 14, lineHeight: 1.6 }}>
                  <div><strong>Date:</strong> {new Date().toLocaleDateString('en-IN', { month: '2-digit', day: '2-digit', year: 'numeric' })}</div>
                  <div><strong>Time:</strong> {new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute:'2-digit' })}</div>
                  <div style={{ marginTop: 8 }}><strong>Payment:</strong> Cash / UPI</div>
                </div>
              </div>

              {/* Customer Info */}
              {customer.name && (
                <div style={{ marginBottom: 16, fontSize: 15 }}>
                  <strong>Customer Name:</strong> {customer.name} {customer.mobile && `(+91 ${customer.mobile})`}
                </div>
              )}

              {/* Table */}
              <table style={{ width: '100%', borderCollapse: 'collapse', border: '2px solid #000', fontSize: 14, marginBottom: 0 }}>
                <thead>
                  <tr style={{ borderBottom: '2px solid #000' }}>
                    <th style={{ padding: 8, borderRight: '1px solid #000', textAlign: 'center', width: 60 }}>SL.No</th>
                    <th style={{ padding: 8, borderRight: '1px solid #000', textAlign: 'left' }}>PARTICULARS</th>
                    <th style={{ padding: 8, borderRight: '1px solid #000', textAlign: 'center', width: 80 }}>SIZE</th>
                    <th style={{ padding: 8, borderRight: '1px solid #000', textAlign: 'center', width: 60 }}>QTY</th>
                    <th style={{ padding: 8, borderRight: '1px solid #000', textAlign: 'right', width: 100 }}>RATE</th>
                    <th style={{ padding: 8, textAlign: 'right', width: 120 }}>AMOUNT (₹)</th>
                  </tr>
                </thead>
                <tbody>
                  {selectedHistoricalBill.map((item, idx) => (
                    <tr key={idx} style={{ borderBottom: '1px solid #000' }}>
                      <td style={{ padding: 8, borderRight: '1px solid #000', textAlign: 'center' }}>{idx + 1}</td>
                      <td style={{ padding: 8, borderRight: '1px solid #000' }}>
                        <div>{item.productName}</div>
                        <div style={{ fontSize: 11, color: '#666' }}>{new Date(item.createdAt).toLocaleString('en-IN', { dateStyle: 'short', timeStyle: 'short' })}</div>
                      </td>
                      <td style={{ padding: 8, borderRight: '1px solid #000', textAlign: 'center' }}>{item.size || '-'}</td>
                      <td style={{ padding: 8, borderRight: '1px solid #000', textAlign: 'center' }}>{item.qty}</td>
                      <td style={{ padding: 8, borderRight: '1px solid #000', textAlign: 'right' }}>{item.price.toLocaleString('en-IN', {minimumFractionDigits: 2})}</td>
                      <td style={{ padding: 8, textAlign: 'right' }}>{item.total.toLocaleString('en-IN', {minimumFractionDigits: 2})}</td>
                    </tr>
                  ))}
                  {/* Totals */}
                  <tr style={{ borderTop: '2px solid #000' }}>
                    <td colSpan={4} style={{ borderRight: '1px solid #000' }}></td>
                    <td style={{ padding: 8, borderRight: '1px solid #000', fontWeight: 'bold', textAlign: 'right' }}>Subtotal:</td>
                    <td style={{ padding: 8, textAlign: 'right' }}>{selectedHistoricalBill.reduce((sum, p) => sum + p.total - (p.taxAmount || 0), 0).toLocaleString('en-IN', {minimumFractionDigits: 2})}</td>
                  </tr>
                  {selectedHistoricalBill.reduce((sum, p) => sum + (p.taxAmount || 0), 0) > 0 && (
                    <tr>
                      <td colSpan={4} style={{ borderRight: '1px solid #000' }}></td>
                      <td style={{ padding: 8, borderRight: '1px solid #000', fontWeight: 'bold', textAlign: 'right' }}>TAX (18%):</td>
                      <td style={{ padding: 8, textAlign: 'right' }}>{selectedHistoricalBill.reduce((sum, p) => sum + (p.taxAmount || 0), 0).toLocaleString('en-IN', {minimumFractionDigits: 2})}</td>
                    </tr>
                  )}
                  <tr style={{ borderTop: '2px solid #000' }}>
                    <td colSpan={4} style={{ borderRight: '1px solid #000' }}></td>
                    <td style={{ padding: 8, borderRight: '1px solid #000', fontWeight: 'bold', fontSize: 16, textAlign: 'right' }}>TOTAL AMOUNT:</td>
                    <td style={{ padding: 8, fontWeight: 'bold', fontSize: 16, textAlign: 'right' }}>{selectedHistoricalBill.reduce((sum, p) => sum + p.total, 0).toLocaleString('en-IN', {minimumFractionDigits: 2})}</td>
                  </tr>
                </tbody>
              </table>

              {/* Footer Removed */}
            </div>
            <div id="print-bill-buttons" style={{ display: 'flex', gap: 12, marginTop: 30 }}>
              <Button variant="ghost" fullWidth onClick={() => setSelectedHistoricalBill(null)}>Cancel</Button>
              <Button variant="gold" fullWidth onClick={() => {
                window.print();
                showToast('Bill sent to printer', 'info');
              }}>
                ⎙ Print Bill
              </Button>
            </div>
          </div>
        </div>
      )}
      {billConfirmDialog && (
        <div style={{ position: 'fixed', inset: 0, background: 'var(--glass)', backdropFilter: 'blur(4px)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div className="animate-fade-up" style={{ background: 'var(--bg2)', padding: 32, borderRadius: 'var(--radius-lg)', maxWidth: 400, width: '90%', border: '1px solid var(--border)', boxShadow: '0 12px 40px rgba(0,0,0,0.1)' }}>
            <h3 style={{ fontSize: 20, fontWeight: 600, marginBottom: 12, color: 'var(--text)' }}>Generate Final Bill</h3>
            <p style={{ color: 'var(--text2)', marginBottom: 24, lineHeight: 1.5 }}>
              Are you sure you want to generate the final bill for all unpaid items? This will permanently mark them as <strong>Paid</strong>.
            </p>
            <div style={{ display: 'flex', gap: 12 }}>
              <Button 
                variant="gold" 
                onClick={handleGenerateBill} 
                fullWidth
              >
                Yes, Generate Bill
              </Button>
              <Button 
                variant="ghost" 
                onClick={() => setBillConfirmDialog(false)} 
                fullWidth
              >
                Cancel
              </Button>
            </div>
          </div>
        </div>
      )}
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
