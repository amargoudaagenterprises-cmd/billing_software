'use client';

import { Suspense, useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { MonthlyCustomer, MonthlyPurchase } from '@/types';
import { PageHeader, Card, CardHead, CardBody, Button, Table, Field, Input, Select, EmptyState, Pill, tdStyle, tdMonoStyle, Pagination } from '@/components/ui';
import { useStore } from '@/context/StoreContext';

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
  const [selectedPriceType, setSelectedPriceType] = useState<'customerPrice' | 'landingPrice' | 'pcPrice'>('customerPrice');
  const [scanOutBarcode, setScanOutBarcode] = useState('');
  const [adding, setAdding] = useState(false);
  const [billing, setBilling] = useState(false);
  const [applyTax, setApplyTax] = useState(false);
  const [generatedBill, setGeneratedBill] = useState<{ order: any, purchases: any[] } | null>(null);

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
        setScanOutId(p.id);
        showToast('Barcode recognized! Adjust quantity and add.', 'info');
      } else {
        showToast('Product not found for this barcode', 'error');
      }
    } else {
      showToast('Invalid barcode format', 'error');
    }
  };

  const handleAddPurchase = async () => {
    if (!scanOutId) { showToast('Select a product', 'error'); return; }
    const qty = parseInt(scanOutQty) || 1;
    if (qty <= 0) { showToast('Quantity must be at least 1', 'error'); return; }

    const selectedProduct = products.find(p => p.id === scanOutId);
    if (!selectedProduct) return;
    if (qty > selectedProduct.inscans) {
      showToast(`Cannot add ${qty}. Only ${selectedProduct.inscans} left in In-scan Qty!`, 'error');
      return;
    }

    const activePrice = selectedProduct[selectedPriceType] || selectedProduct.price || 0;

    setAdding(true);
    try {
      const res = await fetch(`/api/monthly-customers/${id}/purchases`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId: scanOutId, qty, priceType: selectedPriceType, price: activePrice }),
      });
      if (res.ok) {
        const data = await res.json();
        setPurchases(prev => [data.purchase, ...prev]);
        if (data.product) {
          setProductLocally(data.product);
        }
        showToast('Purchase added to tab!', 'success');
        setScanOutId(''); setScanOutQty('1'); setScanOutBarcode('');
      } else {
        const err = await res.json();
        showToast(err.error || 'Failed to add purchase', 'error');
      }
    } catch (e) {
      showToast('Failed to add purchase', 'error');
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

  const handleDeletePurchase = async (purchaseId: string) => {
    if (!confirm('Are you sure you want to delete this purchase? This will restore the stock for this product.')) return;
    
    try {
      const res = await fetch(`/api/monthly-customers/${id}/purchases/${purchaseId}`, {
        method: 'DELETE'
      });
      if (res.ok) {
        const data = await res.json();
        setPurchases(prev => prev.filter(p => p.id !== purchaseId));
        if (data.product) setProductLocally(data.product);
        if (data.log) addScanLogLocally(data.log);
        
        // Also update local customer totalPurchasedQty if needed (though it's just visually used in header, a full refetch is safer if we want strict accuracy, but local update is faster)
        if (customer) {
          setCustomer({ ...customer, totalPurchasedQty: Math.max(0, (customer.totalPurchasedQty || 0) - (purchases.find(p => p.id === purchaseId)?.qty || 0)) });
        }
        
        showToast('Purchase deleted and stock restored!', 'success');
      } else {
        const err = await res.json();
        showToast(err.error || 'Failed to delete purchase', 'error');
      }
    } catch (e) {
      showToast('An error occurred', 'error');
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
                  <option value="pcPrice">PC Price</option>
                </Select>
              </Field>

              {(() => {
                const selectedProd = products.find(p => String(p.id) === scanOutId);
                if (selectedProd) {
                  const q = parseInt(scanOutQty) || 1;
                  const activePrice = selectedProd[selectedPriceType] || selectedProd.price || 0;
                  return (
                    <div style={{ marginBottom: 16, padding: '12px 16px', background: 'var(--bg3)', borderRadius: 8, display: 'flex', justifyContent: 'space-between', alignItems: 'center', border: '1px solid var(--border)' }}>
                      <span style={{ fontSize: 12, color: 'var(--text3)', textTransform: 'uppercase', letterSpacing: 1 }}>Purchase Total</span>
                      <span style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 24, color: 'var(--gold)', letterSpacing: 1 }}>₹{(activePrice * q).toLocaleString('en-IN')}</span>
                    </div>
                  );
                }
                return null;
              })()}

              <Button variant="gold" fullWidth onClick={handleAddPurchase} disabled={adding}>
                {adding ? 'Adding...' : '▼ Add to Tab'}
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
                  <div style={{ background: '#fff', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '40px', color: '#000', boxShadow: '0 8px 30px rgba(0,0,0,0.04)', fontFamily: "'DM Sans', sans-serif", overflowX: 'auto' }}>
                    <div style={{ display: 'flex', alignItems: 'center', marginBottom: 20 }}>
                      <div style={{ background: '#84cc16', color: '#fff', padding: '6px 10px', borderRadius: 4, fontWeight: 800, fontSize: 18, marginRight: 8, fontStyle: 'italic' }}>AG</div>
                      <div style={{ fontSize: 24, fontWeight: 800, color: '#3b82f6', letterSpacing: 1 }}>ENTERPRISES</div>
                    </div>
                    
                    <div style={{ borderBottom: '1px solid #eee', marginBottom: 20 }}></div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 40 }}>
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
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: '#333', lineHeight: '1.5' }}>
                      <div style={{ fontWeight: 700, color: '#000' }}>AG Enterprises</div>
                      <div style={{ textAlign: 'right' }}>Payment: Cash / UPI</div>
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
                          {p.status === 'Unpaid' && (
                            <div title="Delete Purchase" style={{ marginLeft: 'auto' }}>
                              <Button variant="red" size="sm" onClick={() => handleDeletePurchase(p.id)} style={{ padding: '0 8px', minWidth: 'auto' }}>
                                🗑
                              </Button>
                            </div>
                          )}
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
