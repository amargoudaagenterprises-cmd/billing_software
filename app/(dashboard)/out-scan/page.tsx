'use client';

import { useState } from 'react';
import { useStore } from '@/context/StoreContext';
import {
  PageHeader, Card, CardHead, CardBody, Button,
  Field, Input, Select, Table, Pill,
  EmptyState, tdStyle, tdMonoStyle, Pagination
} from '@/components/ui';
import { DateRangeFilter, filterByDateRange } from '@/components/DateRangeFilter';

interface CartItem {
  productId: string;
  productName: string;
  size?: string;
  qty: number;
  activePrice: number;
  priceType: 'customerPrice' | 'landingPrice' | 'ppPrice' | 'mrpPrice';
  subtotal: number;
}

interface Bill {
  id?: string;
  customer: string;
  customerMobile: string;
  time: Date;
  items: CartItem[];
  subtotal: number;
  taxAmount: number;
  finalTotal: number;
}

export default function OutScanPage() {
  const { products, scanLog, doOutscan, showToast } = useStore();

  const [scanOutId, setScanOutId] = useState('');
  const [scanOutQty, setScanOutQty] = useState('1');
  const [selectedPriceType, setSelectedPriceType] = useState<'customerPrice' | 'landingPrice' | 'ppPrice' | 'mrpPrice'>('customerPrice');
  const [scanOutBarcode, setScanOutBarcode] = useState('');
  const [applyTax, setApplyTax] = useState(false);
  const [customer, setCustomer] = useState('');
  const [mobile, setMobile] = useState('');

  const [cart, setCart] = useState<CartItem[]>([]);
  const [bill, setBill] = useState<Bill | null>(null);
  const [isPaying, setIsPaying] = useState(false);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [sizeFilter, setSizeFilter] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  const handleBarcodeScan = (type: 'in' | 'out', barcode: string) => {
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

        // Auto-add to cart on scan
        addToCart(String(p.id), 1, selectedPriceType);
        setScanOutBarcode('');
      } else {
        showToast('Product not found for this barcode', 'error');
      }
    } else {
      showToast('Invalid barcode format', 'error');
    }
  };

  const addToCart = (productId: string, qty: number, priceType: typeof selectedPriceType) => {
    const selectedProduct = products.find(p => p.id === productId);
    if (!selectedProduct) return;

    if (!selectedProduct.isInscanned) {
      showToast('This product has not been in-scanned yet.', 'error');
      return;
    }

    const existingItemIndex = cart.findIndex(item => item.productId === productId && item.priceType === priceType);
    const activePrice = selectedProduct[priceType] ?? selectedProduct.price ?? 0;

    let newQty = qty;
    if (existingItemIndex >= 0) {
      newQty = cart[existingItemIndex].qty + qty;
    }

    if (newQty > selectedProduct.inscans) {
      showToast(`Cannot add ${newQty}. Only ${selectedProduct.inscans} left in stock!`, 'error');
      return;
    }

    if (existingItemIndex >= 0) {
      const newCart = [...cart];
      newCart[existingItemIndex] = {
        ...newCart[existingItemIndex],
        qty: newQty,
        subtotal: newQty * activePrice
      };
      setCart(newCart);
      showToast(`Updated quantity of ${selectedProduct.name} in cart`, 'info');
    } else {
      const newCart = [...cart, {
        productId,
        productName: selectedProduct.name,
        size: selectedProduct.size || '',
        qty: newQty,
        activePrice,
        priceType,
        subtotal: newQty * activePrice
      }];
      setCart(newCart);
      showToast(`Added ${selectedProduct.name} to cart`, 'success');
    }
  };

  const removeFromCart = (index: number) => {
    setCart(cart.filter((_, i) => i !== index));
  };

  const updateCartQty = (index: number, delta: number) => {
    const item = cart[index];
    const selectedProduct = products.find(p => p.id === item.productId);
    if (!selectedProduct) return;

    const newQty = item.qty + delta;
    if (newQty <= 0) {
      removeFromCart(index);
      return;
    }

    if (newQty > selectedProduct.inscans) {
      showToast(`Cannot add ${newQty}. Only ${selectedProduct.inscans} left in stock!`, 'error');
      return;
    }

    const newCart = [...cart];
    newCart[index] = {
      ...newCart[index],
      qty: newQty,
      subtotal: newQty * item.activePrice
    };
    setCart(newCart);
  };

  const updateCartPriceType = (index: number, newPriceType: 'customerPrice' | 'landingPrice' | 'ppPrice' | 'mrpPrice') => {
    const item = cart[index];
    const selectedProduct = products.find(p => p.id === item.productId);
    if (!selectedProduct) return;

    const activePrice = selectedProduct[newPriceType] ?? selectedProduct.price ?? 0;

    const newCart = [...cart];
    newCart[index] = {
      ...newCart[index],
      priceType: newPriceType,
      activePrice,
      subtotal: item.qty * activePrice
    };
    setCart(newCart);
  };


  const handleOutscan = async () => {
    if (cart.length === 0) { showToast('Cart is empty', 'error'); return; }

    const custName = customer.trim() || 'Walk-in Customer';
    const custMobile = mobile.trim();
    const custStr = custMobile ? `${custName} (${custMobile})` : custName;
    if (custMobile && custMobile.length !== 10) {
      showToast('Mobile number must be exactly 10 digits', 'error');
      return;
    }

    try {
      // Process outscans sequentially
      for (const item of cart) {
        const result = await doOutscan(item.productId, item.qty, custStr);
        if (!result) {
          showToast(`Not enough stock for ${item.productName}! Stopping checkout.`, 'error');
          return;
        }
      }

      const cartSubtotal = cart.reduce((sum, item) => sum + item.subtotal, 0);
      const taxAmount = applyTax ? cartSubtotal * 0.18 : 0;
      const finalTotal = cartSubtotal + taxAmount;
      const totalQty = cart.reduce((sum, item) => sum + item.qty, 0);

      let orderId = undefined;
      try {
        const res = await fetch('/api/orders', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            customerName: custName,
            customerMobile: custMobile,
            productName: `Multiple Products (${cart.length} items)`,
            qty: totalQty,
            price: cartSubtotal,
            totalAmount: finalTotal,
            taxAmount,
            priceType: 'multiple',
            status: 'Unpaid',
            items: cart.map(item => ({
              productId: item.productId,
              productName: item.productName,
              size: item.size || '',
              qty: item.qty,
              price: item.activePrice,
              total: item.subtotal,
              priceType: item.priceType
            }))
          })
        });
        if (res.ok) {
          const data = await res.json();
          orderId = data._id;
        } else {
          const errData = await res.json();
          console.error('Order creation failed:', errData);
          showToast(errData.error || 'Failed to sync bill with server', 'error');
        }
      } catch (e) {
        console.error('Failed to create unpaid order', e);
        showToast('Failed to sync bill with server', 'error');
      }

      setBill({
        id: orderId,
        customer: custName,
        customerMobile: custMobile,
        time: new Date(),
        items: cart,
        subtotal: cartSubtotal,
        taxAmount,
        finalTotal
      });

      showToast('Out-scanned successfully. Bill generated.', 'success');

      setCart([]);
      setScanOutId('');
      setScanOutQty('1');
      setCustomer('');
      setMobile('');
      setScanOutBarcode('');
      setIsPaying(false);
    } catch (error) {
      showToast('Out-scan failed (insufficient stock or server error)', 'error');
    }
  };

  const handlePayment = async () => {
    if (!bill) return;
    setIsPaying(true);

    try {
      if (bill.id) {
        // Update existing unpaid order to Paid
        const res = await fetch(`/api/orders/${bill.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status: 'Paid' })
        });
        if (!res.ok) throw new Error('Failed to update order status');
      } else {
        // Fallback: create new order if id is missing
        const res = await fetch('/api/orders', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            customerName: bill.customer,
            customerMobile: bill.customerMobile,
            productName: `Order (${bill.items.length} items)`,
            qty: bill.items.reduce((sum, i) => sum + i.qty, 0),
            price: bill.subtotal,
            totalAmount: bill.finalTotal,
            taxAmount: bill.taxAmount || 0,
            priceType: 'multiple',
            status: 'Paid',
            items: bill.items.map(item => ({
              productId: item.productId,
              productName: item.productName,
              size: item.size || '',
              qty: item.qty,
              price: item.activePrice,
              total: item.subtotal,
              priceType: item.priceType
            }))
          })
        });
        if (!res.ok) throw new Error('Failed to save order');
      }

      setTimeout(() => {
        showToast('Payment successful! Order marked as Paid.', 'success');
      }, 800);
    } catch (e) {
      setIsPaying(false);
      showToast('Payment failed to save', 'error');
    }
  };

  const outScans = scanLog.filter(s => {
    if (s.type !== 'out') return false;
    if (!filterByDateRange(s.time, startDate, endDate)) return false;
    if (sizeFilter && s.size) {
      if (!s.size.toLowerCase().includes(sizeFilter.toLowerCase())) return false;
    } else if (sizeFilter && !s.size) {
      return false; // if filtering by size but this log has no size
    }
    return true;
  });
  const totalPages = Math.ceil(outScans.length / itemsPerPage);
  const paginatedScans = outScans.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  return (
    <>
      <style>{`
        @keyframes ripple {
          0% { transform: translate(-50%, -50%) scale(0); opacity: 1; }
          100% { transform: translate(-50%, -50%) scale(4); opacity: 0; }
        }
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
        <PageHeader title="Out-Scan Center" subtitle="Out-scan products and generate bills" />

        <div className="two-col-grid" style={{ marginBottom: 20 }}>
          {/* IN-SCAN */}

          {/* OUT-SCAN */}
          <Card>
            <CardHead title="▲ Out-Scan — Generate Bill" />
            <CardBody>
              <Field label="Mobile Number">
                <Input
                  type="tel"
                  value={mobile}
                  onChange={e => {
                    const val = e.target.value.replace(/\D/g, '');
                    if (val.length <= 10) setMobile(val);
                  }}
                  placeholder="Enter 10-digit mobile"
                />
              </Field>
              <Field label="Customer Name">
                <Input
                  value={customer}
                  onChange={e => {
                    const val = e.target.value.replace(/[^a-zA-Z\s]/g, '');
                    setCustomer(val);
                  }}
                  placeholder="Enter customer name"
                />
              </Field>
              <Field label="Scan Barcode (Focus & Scan)">
                <Input
                  value={scanOutBarcode}
                  onChange={e => {
                    const val = e.target.value;
                    setScanOutBarcode(val);
                    if (val.trim().match(/^AG-[a-zA-Z0-9]{6}$/i)) {
                      handleBarcodeScan('out', val.trim());
                    }
                  }}
                  onKeyDown={e => { if (e.key === 'Enter') handleBarcodeScan('out', scanOutBarcode); }}
                  placeholder="e.g. AG-A1B2C3"
                />
              </Field>
              <Field label="Product (Manual Select)">
                <Select value={scanOutId} onChange={e => setScanOutId(e.target.value)}>
                  <option value="">— select product —</option>
                  {products.map(p => <option key={p.id} value={p.id}>{p.size ? `${p.name} - ${p.size}` : p.name}</option>)}
                </Select>
              </Field>
              <Field label="Quantity">
                <Input
                  type="text"
                  inputMode="numeric"
                  name={`outscan_qty_${Date.now()}`}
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
                  addToCart(scanOutId, parseInt(scanOutQty) || 1, selectedPriceType);
                }}
                style={{ marginBottom: 16 }}
              >
                + Add to Cart
              </Button>

              {cart.length > 0 && (
                <div style={{ marginBottom: 16, padding: '12px', background: 'var(--bg3)', borderRadius: 8, border: '1px solid var(--border)' }}>
                  <div style={{ fontSize: 13, color: 'var(--text3)', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 8 }}>Shopping Cart ({cart.length} items)</div>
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
                        {cart.map((item, idx) => (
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
                                <button onClick={() => updateCartQty(idx, -1)} style={{ background: 'var(--bg2)', border: '1px solid var(--border)', borderRadius: 4, width: 24, height: 24, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text)' }}>-</button>
                                <span style={{ minWidth: 20, textAlign: 'center' }}>{item.qty}</span>
                                <button onClick={() => updateCartQty(idx, 1)} style={{ background: 'var(--bg2)', border: '1px solid var(--border)', borderRadius: 4, width: 24, height: 24, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text)' }}>+</button>
                              </div>
                            </td>
                            <td style={{ padding: '8px 4px' }}>
                              <select
                                value={item.priceType}
                                onChange={e => updateCartPriceType(idx, e.target.value as any)}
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
                              <button onClick={() => removeFromCart(idx)} style={{ color: 'var(--red)', background: 'none', border: 'none', cursor: 'pointer', fontSize: 16 }}>×</button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {(() => {
                    const sub = cart.reduce((sum, item) => sum + item.subtotal, 0);
                    const tax = applyTax ? sub * 0.18 : 0;
                    return (
                      <>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: tax ? 4 : 0 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                            <span style={{ fontSize: 12, color: 'var(--text3)', textTransform: 'uppercase', letterSpacing: 1 }}>Subtotal</span>
                            <select
                              onChange={(e) => {
                                const newPriceType = e.target.value as CartItem['priceType'];
                                if (newPriceType) {
                                  const newCart = cart.map(item => {
                                    const prod = products.find(p => p.id === item.productId);
                                    const activePrice = prod ? (prod[newPriceType] as number ?? prod.price ?? 0) : item.activePrice;
                                    return { ...item, priceType: newPriceType, activePrice, subtotal: item.qty * activePrice };
                                  });
                                  setCart(newCart);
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
                          <span style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 20, color: 'var(--text2)', letterSpacing: 1 }}>₹{sub.toLocaleString('en-IN')}</span>
                        </div>
                        {tax > 0 && (
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                            <span style={{ fontSize: 12, color: 'var(--text3)', textTransform: 'uppercase', letterSpacing: 1 }}>Tax (18%)</span>
                            <span style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 16, color: 'var(--red)', letterSpacing: 1 }}>+₹{tax.toLocaleString('en-IN')}</span>
                          </div>
                        )}
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: tax ? '1px solid var(--border)' : 'none', paddingTop: tax ? 4 : 0 }}>
                          <span style={{ fontSize: 12, color: 'var(--gold)', textTransform: 'uppercase', letterSpacing: 1 }}>Final Total</span>
                          <span style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 24, color: 'var(--gold)', letterSpacing: 1 }}>₹{(sub + tax).toLocaleString('en-IN')}</span>
                        </div>
                      </>
                    );
                  })()}
                </div>
              )}

              <div style={{ marginBottom: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
                <input
                  type="checkbox"
                  id="applyTax"
                  checked={applyTax}
                  onChange={(e) => setApplyTax(e.target.checked)}
                  style={{ width: 16, height: 16, cursor: 'pointer' }}
                />
                <label htmlFor="applyTax" style={{ fontSize: 14, cursor: 'pointer', fontWeight: 500, color: 'var(--text)' }}>
                  Apply 18% GST to Bill
                </label>
              </div>

              <Button variant="red" fullWidth onClick={handleOutscan} style={{ marginBottom: 14 }}>
                ▲ Confirm Out-Scan & Bill
              </Button>

              {/* GENERATED BILL */}
              {bill && (
                <div id="print-bill-area" className="animate-fade-up">
                  <div className="generated-bill-title" style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: 1, color: 'var(--text3)', marginBottom: 8 }}>Generated Bill Preview</div>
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
                        <div><strong>Date:</strong> {bill.time.toLocaleDateString('en-IN', { month: '2-digit', day: '2-digit', year: 'numeric' })}</div>
                        <div><strong>Time:</strong> {bill.time.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}</div>
                        <div style={{ marginTop: 8 }}><strong>Payment:</strong> Cash / UPI</div>
                      </div>
                    </div>

                    {/* Customer Info */}
                    {bill.customer && (
                      <div style={{ marginBottom: 16, fontSize: 15 }}>
                        <strong>Customer Name:</strong> {bill.customer} {bill.customerMobile && `(+91 ${bill.customerMobile})`}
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
                        {bill.items.map((item, idx) => (
                          <tr key={idx} style={{ borderBottom: '1px solid #000' }}>
                            <td style={{ padding: 8, borderRight: '1px solid #000', textAlign: 'center' }}>{idx + 1}</td>
                            <td style={{ padding: 8, borderRight: '1px solid #000' }}>{item.productName}</td>
                            <td style={{ padding: 8, borderRight: '1px solid #000', textAlign: 'center' }}>{item.size || '-'}</td>
                            <td style={{ padding: 8, borderRight: '1px solid #000', textAlign: 'center' }}>{item.qty}</td>
                            <td style={{ padding: 8, borderRight: '1px solid #000', textAlign: 'right' }}>{item.activePrice.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                            <td style={{ padding: 8, textAlign: 'right' }}>{item.subtotal.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                          </tr>
                        ))}
                        {/* Totals */}
                        <tr style={{ borderTop: '2px solid #000' }}>
                          <td colSpan={4} style={{ borderRight: '1px solid #000' }}></td>
                          <td style={{ padding: 8, borderRight: '1px solid #000', fontWeight: 'bold', textAlign: 'right' }}>Subtotal:</td>
                          <td style={{ padding: 8, textAlign: 'right' }}>{bill.subtotal.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                        </tr>
                        <tr>
                          <td colSpan={4} style={{ borderRight: '1px solid #000' }}></td>
                          <td style={{ padding: 8, borderRight: '1px solid #000', fontWeight: 'bold', textAlign: 'right' }}>TAX (18%):</td>
                          <td style={{ padding: 8, textAlign: 'right' }}>{bill.taxAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                        </tr>
                        <tr style={{ borderTop: '2px solid #000' }}>
                          <td colSpan={4} style={{ borderRight: '1px solid #000' }}></td>
                          <td style={{ padding: 8, borderRight: '1px solid #000', fontWeight: 'bold', fontSize: 16, textAlign: 'right' }}>TOTAL AMOUNT:</td>
                          <td style={{ padding: 8, fontWeight: 'bold', fontSize: 16, textAlign: 'right' }}>{bill.finalTotal.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                        </tr>
                      </tbody>
                    </table>

                    {/* Footer Removed */}
                  </div>
                  <div style={{ display: 'flex', gap: 10, marginTop: 10 }} id="print-bill-buttons">
                    <Button variant="ghost" style={{ flex: 1 }} onClick={() => {
                      window.print();
                      showToast('Bill sent to printer', 'info');
                    }}>
                      ⎙ Print
                    </Button>
                    <Button
                      variant="green"
                      style={{
                        flex: 1,
                        position: 'relative',
                        overflow: 'hidden',
                        ...(isPaying ? { background: 'var(--green)', color: '#fff' } : {})
                      }}
                      onClick={handlePayment}
                      disabled={isPaying}
                    >
                      {isPaying && (
                        <span style={{
                          position: 'absolute', top: '50%', left: '50%', width: 100, height: 100,
                          background: 'rgba(255,255,255,0.4)', borderRadius: '50%',
                          transform: 'translate(-50%, -50%) scale(0)',
                          animation: 'ripple 0.8s ease-out forwards'
                        }} />
                      )}
                      <span style={{ position: 'relative', zIndex: 1 }}>{isPaying ? '✔ Payed' : 'Payment'}</span>
                    </Button>
                  </div>
                </div>
              )}
            </CardBody>
          </Card>
        </div>

        {/* Scan log */}
        <Card>
          <CardHead
            title="Scan Activity Log"
            right={
              <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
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
          <CardBody style={{ padding: 0, paddingTop: 4 }}>
            {scanLog.length === 0
              ? <EmptyState message="No scan activity yet" />
              : (
                <Table headers={['Date', 'Time', 'Product', 'Size', 'Vendor', 'Type', 'Qty', 'Customer']}>
                  {paginatedScans.map((s, i) => (
                    <tr key={i}>
                      <td style={tdMonoStyle}>{new Date(s.time).toLocaleDateString('en-IN')}</td>
                      <td style={tdMonoStyle}>{new Date(s.time).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</td>
                      <td style={{ ...tdStyle, fontWeight: 500 }}>{s.product}</td>
                      <td style={tdStyle}>{s.size || '-'}</td>
                      <td style={{ ...tdStyle, color: 'var(--text3)' }}>
                        {products.find(p => p.name === s.product || p.id === s.product)?.vendor || '-'}
                      </td>
                      <td style={tdStyle}><Pill variant={s.type === 'in' ? 'in' : 'outscan'}>{s.type === 'in' ? 'In-scan' : 'Out-scan'}</Pill></td>
                      <td style={tdMonoStyle}>{s.qty}</td>
                      <td style={tdStyle}>{s.customer}</td>
                    </tr>
                  ))}
                </Table>
              )
            }
            {outScans.length > 0 && (
              <Pagination currentPage={currentPage} totalPages={totalPages} onPageChange={setCurrentPage} />
            )}
          </CardBody>
        </Card>
      </div>
    </>
  );
}
