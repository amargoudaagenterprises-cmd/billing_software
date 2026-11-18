'use client';

import { useState, useEffect, useRef, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { useStore } from '@/context/StoreContext';
import {
  PageHeader, Card, CardHead, CardBody, Button,
  Field, Input, Select, Table, Pill,
  EmptyState, tdStyle, tdMonoStyle, Pagination
} from '@/components/ui';
import { DateRangeFilter, filterByDateRange } from '@/components/DateRangeFilter';
import { FileText, Phone, User, Barcode, PackageSearch, Box, Tag, MapPin, ShoppingCart, AlertTriangle, X, Save } from 'lucide-react';

interface CartItem {
  productId: string;
  productName: string;
  size?: string;
  qty: number;
  activePrice: number;
  priceType: 'customerPrice' | 'landingPrice' | 'ppPrice' | 'mrpPrice';
  subtotal: number;
  hsn?: string;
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

function QuotationsContent() {
  const { products, quotations, addQuotation, showToast } = useStore();
  const searchParams = useSearchParams();
  const quotationId = searchParams.get('quotationId');

  const [scanOutId, setScanOutId] = useState('');
  const [scanOutQty, setScanOutQty] = useState('1');
  const [selectedPriceType, setSelectedPriceType] = useState<'customerPrice' | 'landingPrice' | 'ppPrice' | 'mrpPrice'>('customerPrice');
  const [scanOutBarcode, setScanOutBarcode] = useState('');
  const [applyTax, setApplyTax] = useState(false);
  const [customer, setCustomer] = useState('');
  const [mobile, setMobile] = useState('');
  const [gstNo, setGstNo] = useState('');
  const [billingAddress, setBillingAddress] = useState('');
  const [productSearch, setProductSearch] = useState('');
  const [showProductDropdown, setShowProductDropdown] = useState(false);
  const [viewQuotation, setViewQuotation] = useState<any>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowProductDropdown(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    if (quotationId) {
      fetch('/api/quotations')
        .then(res => res.json())
        .then(data => {
          const q = data.find((x: any) => x.id === quotationId);
          if (q) {
            setCustomer(q.customerName);
            setMobile(q.customerMobile || '');
            const newCart = q.items.map((item: any) => ({
                productId: item.productId,
                productName: item.productName,
                size: item.size,
                qty: item.qty,
                activePrice: item.price,
                priceType: item.priceType || 'customerPrice',
                subtotal: item.total,
                hsn: item.hsn
            }));
            setCart(newCart);
            showToast('Quotation loaded into cart', 'info');
          }
        });
    }
  }, [quotationId, showToast]);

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
        subtotal: newQty * activePrice,
        hsn: selectedProduct.hsn || ''
      }];
      setCart(newCart);
      showToast(`Added ${selectedProduct.name} to cart`, 'success');
    }

    // Reset product selection inputs to a fresh, blank state
    setProductSearch('');
    setScanOutId('');
    setScanOutQty('1');
    setScanOutBarcode('');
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


  
  const handleSaveQuotation = async () => {
    if (cart.length === 0) {
      showToast('Cart is empty', 'error');
      return;
    }
    if (!customer.trim()) {
      showToast('Customer name is required', 'error');
      return;
    }

    setIsPaying(true);
    try {
      let sub = 0;
      cart.forEach(c => { sub += c.subtotal; });
      const tax = applyTax ? sub * 0.18 : 0;
      const fin = sub + tax;

      const quotation = await addQuotation({
        customerName: customer,
        customerMobile: mobile,
        totalAmount: fin,
        taxAmount: tax,
        items: cart.map(c => ({
          productId: c.productId,
          productName: c.productName,
          size: c.size,
          qty: c.qty,
          price: c.activePrice,
          total: c.subtotal,
          priceType: c.priceType,
          hsn: c.hsn
        }))
      });

      if (quotation) {
        setBill({
          id: quotation.id,
          customer,
          customerMobile: mobile,
          time: new Date(),
          items: cart,
          subtotal: sub,
          taxAmount: tax,
          finalTotal: fin
        });
        setCart([]);
        setCustomer('');
        setMobile('');
        setGstNo('');
        setBillingAddress('');
        showToast('Quotation saved successfully!', 'success');
      }
    } catch (e) {
      showToast('Failed to save quotation', 'error');
    } finally {
      setIsPaying(false);
    }
  };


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
          <Card style={{ padding: 24, overflow: 'visible' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 16, borderBottom: '1px solid var(--border)', paddingBottom: 20, marginBottom: 24 }}>
              <div style={{ width: 44, height: 44, borderRadius: 8, background: 'rgba(59, 130, 246, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#2563eb' }}>
                <FileText size={22} strokeWidth={1.5} />
              </div>
              <div>
                <h2 style={{ margin: 0, fontSize: 13, fontWeight: 700, letterSpacing: 1.2, textTransform: 'uppercase', color: '#1e3a8a' }}>
                  OUT-SCAN — GENERATE BILL
                </h2>
                <p style={{ margin: '4px 0 0', fontSize: 13, color: 'var(--text3)' }}>
                  Enter the product and customer details to generate an out-scan bill.
                </p>
              </div>
            </div>

            {/* CUSTOMER DETAILS SECTION */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginBottom: 28 }}>
              
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <label style={{ fontSize: 12, fontWeight: 700, color: '#1f2937' }}>Mobile Number <span style={{ color: '#ef4444' }}>*</span></label>
                <div style={{ position: 'relative' }}>
                  <div style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: '#60a5fa' }}>
                    <Phone size={18} strokeWidth={1.5} />
                  </div>
                  <Input
                    type="tel"
                    value={mobile}
                    onChange={e => {
                      const val = e.target.value.replace(/\D/g, '');
                      if (val.length <= 10) setMobile(val);
                    }}
                    placeholder="Enter 10-digit mobile number"
                    style={{ paddingLeft: 42, background: '#fff', border: '1px solid #e5e7eb' }}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <label style={{ fontSize: 12, fontWeight: 700, color: '#1f2937' }}>Customer Name <span style={{ color: '#ef4444' }}>*</span></label>
                <div style={{ position: 'relative' }}>
                  <div style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: '#60a5fa' }}>
                    <User size={18} strokeWidth={1.5} />
                  </div>
                  <Input
                    value={customer}
                    onChange={e => {
                      const val = e.target.value.replace(/[^a-zA-Z\s]/g, '');
                      setCustomer(val);
                    }}
                    placeholder="Enter customer name"
                    style={{ paddingLeft: 42, background: '#fff', border: '1px solid #e5e7eb' }}
                  />
                </div>
              </div>

              <div style={{ gridColumn: '1 / -1', display: 'flex', flexDirection: 'column', gap: 8 }}>
                <label style={{ fontSize: 12, fontWeight: 700, color: '#1f2937' }}>GST Details</label>
                <div style={{ position: 'relative', height: '100%' }}>
                  <textarea
                    value={gstNo}
                    onChange={e => {
                      setGstNo(e.target.value);
                      e.target.style.height = 'auto';
                      e.target.style.height = `${e.target.scrollHeight}px`;
                    }}
                    placeholder="Enter GST details (Optional)"
                    style={{
                      padding: '10px 14px',
                      background: '#fff',
                      border: '1px solid #e5e7eb',
                      borderRadius: 8,
                      width: '100%',
                      minHeight: 60,
                      fontFamily: "'DM Sans', sans-serif",
                      fontSize: 14,
                      resize: 'none',
                      overflow: 'hidden',
                      outline: 'none'
                    }}
                  />
                </div>
              </div>
            </div>

            <div style={{ fontSize: 11, fontWeight: 700, color: '#9ca3af', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 16 }}>Product Entry</div>

            {/* PRODUCT DETAILS SECTION */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>

              <div style={{ gridColumn: '1 / -1', display: 'flex', flexDirection: 'column', gap: 8 }}>
                <label style={{ fontSize: 12, fontWeight: 700, color: '#1f2937' }}>Scan Barcode (Focus & Scan) <span style={{ color: '#ef4444' }}>*</span></label>
                <div style={{ position: 'relative' }}>
                  <div style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: '#60a5fa' }}>
                    <Barcode size={18} strokeWidth={1.5} />
                  </div>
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
                    style={{ paddingLeft: 42, background: '#fff', border: '1px solid #e5e7eb' }}
                  />
                </div>
                <div style={{ fontSize: 11, color: '#9ca3af' }}>Scan or enter the barcode of the product</div>
              </div>

              <div style={{ gridColumn: '1 / -1', display: 'flex', flexDirection: 'column', gap: 8 }}>
                <label style={{ fontSize: 12, fontWeight: 700, color: '#1f2937' }}>Product (Manual Select) <span style={{ color: '#ef4444' }}>*</span></label>
                <div style={{ position: 'relative' }} ref={dropdownRef}>
                  <div style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: '#60a5fa' }}>
                    <PackageSearch size={18} strokeWidth={1.5} />
                  </div>
                  <Input
                    value={productSearch}
                    onChange={e => {
                      setProductSearch(e.target.value);
                      setShowProductDropdown(true);
                      if (!e.target.value) setScanOutId('');
                    }}
                    onFocus={() => setShowProductDropdown(true)}
                    placeholder="Search product..."
                    style={{ paddingLeft: 42, background: '#fff', border: '1px solid #e5e7eb' }}
                  />
                  {showProductDropdown && (
                    <div style={{
                      position: 'absolute', top: '100%', left: 0, right: 0,
                      background: '#fff', border: '1px solid #e5e7eb', borderRadius: 8,
                      marginTop: 4, maxHeight: 200, overflowY: 'auto', zIndex: 10,
                      boxShadow: '0 4px 12px rgba(0,0,0,0.1)'
                    }}>
                      {products.filter(p => (p.size ? `${p.name} - ${p.size}` : p.name).toLowerCase().includes(productSearch.toLowerCase())).length === 0 ? (
                        <div style={{ padding: '10px 14px', fontSize: 13, color: '#9ca3af' }}>No products found</div>
                      ) : (
                        products.filter(p => (p.size ? `${p.name} - ${p.size}` : p.name).toLowerCase().includes(productSearch.toLowerCase())).map(p => (
                          <div
                            key={p.id}
                            onClick={() => {
                              setScanOutId(p.id);
                              setProductSearch(p.size ? `${p.name} - ${p.size}` : p.name);
                              setShowProductDropdown(false);
                            }}
                            style={{ padding: '10px 14px', fontSize: 14, cursor: 'pointer', borderBottom: '1px solid #f3f4f6', background: scanOutId === p.id ? '#eff6ff' : 'transparent' }}
                            onMouseEnter={e => e.currentTarget.style.background = '#f9fafb'}
                            onMouseLeave={e => e.currentTarget.style.background = scanOutId === p.id ? '#eff6ff' : 'transparent'}
                          >
                            {p.size ? `${p.name} - ${p.size}` : p.name}
                          </div>
                        ))
                      )}
                    </div>
                  )}
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <label style={{ fontSize: 12, fontWeight: 700, color: '#1f2937' }}>Quantity <span style={{ color: '#ef4444' }}>*</span></label>
                <div style={{ position: 'relative' }}>
                  <div style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: '#60a5fa' }}>
                    <Box size={18} strokeWidth={1.5} />
                  </div>
                  <Input
                    type="text"
                    inputMode="numeric"
                    name={`outscan_qty_${Date.now()}`}
                    autoComplete="new-password"
                    value={scanOutQty}
                    onChange={e => setScanOutQty(e.target.value.replace(/\D/g, ''))}
                    style={{ paddingLeft: 42, background: '#fff', border: '1px solid #e5e7eb' }}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <label style={{ fontSize: 12, fontWeight: 700, color: '#1f2937' }}>Pricing Option <span style={{ color: '#ef4444' }}>*</span></label>
                <div style={{ position: 'relative' }}>
                  <div style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: '#60a5fa' }}>
                    <Tag size={18} strokeWidth={1.5} />
                  </div>
                  <Select
                    value={selectedPriceType}
                    onChange={e => setSelectedPriceType(e.target.value as any)}
                    style={{ paddingLeft: 42, background: '#fff', border: '1px solid #e5e7eb' }}
                  >
                    <option value="customerPrice">Customer Price</option>
                    <option value="landingPrice">Landing Price</option>
                    <option value="ppPrice">PP Price</option>
                    <option value="mrpPrice">MRP Price</option>
                  </Select>
                </div>
              </div>

            </div>

            <div style={{ margin: '24px 0', borderTop: '1px dashed #e5e7eb' }}></div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 24 }}>
              <input
                type="checkbox"
                id="applyTax"
                checked={applyTax}
                onChange={e => setApplyTax(e.target.checked)}
                style={{ width: 18, height: 18, cursor: 'pointer', accentColor: '#2563eb' }}
              />
              <label htmlFor="applyTax" style={{ fontSize: 14, fontWeight: 500, color: '#4b5563', cursor: 'pointer' }}>Apply 18% GST to Bill</label>
            </div>

            <div style={{ display: 'flex', gap: 16, marginBottom: 24 }}>
              <button
                type="button"
                onClick={() => {
                  if (!scanOutId) {
                    showToast('Please select a product first', 'error');
                    return;
                  }
                  addToCart(scanOutId, parseInt(scanOutQty) || 1, selectedPriceType);
                }}
                style={{
                  flex: '0 0 auto', padding: '12px 24px', fontSize: 14, fontWeight: 600, borderRadius: 8,
                  background: '#2563eb', color: '#fff', border: 'none', cursor: 'pointer',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                  boxShadow: '0 4px 12px rgba(37, 99, 235, 0.2)'
                }}
              >
                <ShoppingCart size={18} /> Add to Cart
              </button>

              <button
                type="button"
                onClick={() => {
                  if (cart.length === 0) { showToast('Cart is empty', 'error'); return; }
                  handleSaveQuotation();
                }}
                style={{
                  flex: 1, padding: '12px 24px', fontSize: 14, fontWeight: 600, borderRadius: 8,
                  background: '#ef4444', color: '#fff', border: 'none', cursor: 'pointer',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8
                }}
              >
                {isPaying ? 'Saving...' : <><Save size={18} /> Save & Preview Quotation</>}
              </button>
            </div>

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


            {/* GENERATED BILL */}
            {bill && (
              <div id="print-bill-area" className="animate-fade-up">
                <div className="generated-bill-title" style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: 1, color: 'var(--text3)', marginBottom: 8 }}>Quotation Preview</div>
                <div className="bill-preview" style={{ padding: 16, border: '2px solid #000', borderRadius: 8, fontFamily: "'Times New Roman', serif", color: '#000', background: '#fff' }}>

                  {/* Header */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '2px solid #000', paddingBottom: 12, marginBottom: 16 }}>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 14, textTransform: 'uppercase', letterSpacing: 1 }}>QUOTATION / ESTIMATE</div>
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
                        <th style={{ padding: 8, borderRight: '1px solid #000', textAlign: 'center', width: 80 }}>HSN</th>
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
                          <td style={{ padding: 8, borderRight: '1px solid #000', textAlign: 'center' }}>{item.hsn || '-'}</td>
                          <td style={{ padding: 8, borderRight: '1px solid #000', textAlign: 'center' }}>{item.size || '-'}</td>
                          <td style={{ padding: 8, borderRight: '1px solid #000', textAlign: 'center' }}>{item.qty}</td>
                          <td style={{ padding: 8, borderRight: '1px solid #000', textAlign: 'right' }}>{item.activePrice.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                          <td style={{ padding: 8, textAlign: 'right' }}>{item.subtotal.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                        </tr>
                      ))}
                      {/* Totals */}
                      <tr style={{ borderTop: '2px solid #000' }}>
                        <td colSpan={5} style={{ borderRight: '1px solid #000' }}></td>
                        <td style={{ padding: 8, borderRight: '1px solid #000', fontWeight: 'bold', textAlign: 'right' }}>Subtotal:</td>
                        <td style={{ padding: 8, textAlign: 'right' }}>{bill.subtotal.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                      </tr>
                      <tr>
                        <td colSpan={5} style={{ borderRight: '1px solid #000' }}></td>
                        <td style={{ padding: 8, borderRight: '1px solid #000', fontWeight: 'bold', textAlign: 'right' }}>TAX (18%):</td>
                        <td style={{ padding: 8, textAlign: 'right' }}>{bill.taxAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                      </tr>
                      <tr style={{ borderTop: '2px solid #000' }}>
                        <td colSpan={5} style={{ borderRight: '1px solid #000' }}></td>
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
                  
                </div>
              </div>
            )}
          </Card>
        </div>

        {/* Quotations List */}
        <Card>
          <CardHead
            title="Saved Quotations"
            right={
              <DateRangeFilter
                startDate={startDate}
                endDate={endDate}
                onStartDateChange={setStartDate}
                onEndDateChange={setEndDate}
              />
            }
          />
          <CardBody>
            {quotations.length === 0 ? (
              <EmptyState message="No quotations found" icon={<FileText size={48} />} />
            ) : (
              <Table headers={['Date', 'Time', 'Customer', 'Total', 'Status', 'Action']}>
                {quotations.filter(q => filterByDateRange(q.time, startDate, endDate))
                  .slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage)
                  .map((q, idx) => (
                  <tr key={idx}>
                    <td style={tdStyle}>{new Date(q.time).toLocaleDateString('en-IN')}</td>
                    <td style={tdStyle}>{new Date(q.time).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}</td>
                    <td style={tdStyle}>{q.customerName}</td>
                    <td style={tdMonoStyle}>₹{q.totalAmount.toLocaleString('en-IN')}</td>
                    <td style={tdStyle}>
                      {q.isConverted ? <Pill variant="in">Converted</Pill> : <Pill variant="out">Pending</Pill>}
                    </td>
                    <td style={tdStyle}>
                      <Button variant="ghost" size="sm" onClick={() => {
                          setViewQuotation(q);
                      }}>View</Button>
                    </td>
                  </tr>
                ))}
              </Table>
            )}
            {quotations.filter(q => filterByDateRange(q.time, startDate, endDate)).length > 0 && (
              <Pagination
                currentPage={currentPage}
                totalPages={Math.ceil(quotations.filter(q => filterByDateRange(q.time, startDate, endDate)).length / itemsPerPage)}
                onPageChange={setCurrentPage}
              />
            )}
          </CardBody>
        </Card>
      </div>
    
      {viewQuotation && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.5)', zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
          <div style={{ background: '#fff', borderRadius: 12, width: '100%', maxWidth: 800, maxHeight: '90vh', display: 'flex', flexDirection: 'column', overflow: 'hidden', boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)' }}>
            <div style={{ padding: '16px 24px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--bg2)' }}>
              <div style={{ fontWeight: 600, fontSize: 16 }}>Quotation Details</div>
              <button onClick={() => setViewQuotation(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text3)' }}><X size={20} /></button>
            </div>
            
            <div style={{ padding: 24, overflowY: 'auto', flex: 1 }} id="print-bill-area" className="modal-print-area">
              <div className="bill-preview" style={{ padding: 16, border: '2px solid #000', borderRadius: 8, fontFamily: "'Times New Roman', serif", color: '#000', background: '#fff' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '2px solid #000', paddingBottom: 12, marginBottom: 16 }}>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 14, textTransform: 'uppercase', letterSpacing: 1 }}>QUOTATION / ESTIMATE</div>
                    <h1 style={{ margin: '4px 0', fontSize: 32, fontWeight: 800, letterSpacing: 1 }}>AG ENTERPRISES</h1>
                    <div style={{ fontSize: 14, fontWeight: 600 }}>Paints & Painting Services</div>
                    <div style={{ fontSize: 13, marginTop: 4 }}>Opp. Government Hospital, Near Union Bank, Saidapur 585221</div>
                    <div style={{ fontSize: 13 }}>Phone: +91 86604 11135</div>
                  </div>
                  <div style={{ textAlign: 'right', fontSize: 14, lineHeight: 1.6 }}>
                    <div><strong>Date:</strong> {new Date(viewQuotation.time).toLocaleDateString('en-IN', { month: '2-digit', day: '2-digit', year: 'numeric' })}</div>
                    <div><strong>Time:</strong> {new Date(viewQuotation.time).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}</div>
                  </div>
                </div>

                {viewQuotation.customerName && (
                  <div style={{ marginBottom: 16, fontSize: 15 }}>
                    <strong>Customer Name:</strong> {viewQuotation.customerName} {viewQuotation.customerMobile && `(+91 ${viewQuotation.customerMobile})`}
                  </div>
                )}

                <table style={{ width: '100%', borderCollapse: 'collapse', border: '2px solid #000', fontSize: 14, marginBottom: 0 }}>
                  <thead>
                    <tr style={{ borderBottom: '2px solid #000' }}>
                      <th style={{ padding: 8, borderRight: '1px solid #000', textAlign: 'center', width: 60 }}>SL.No</th>
                      <th style={{ padding: 8, borderRight: '1px solid #000', textAlign: 'left' }}>PARTICULARS</th>
                      <th style={{ padding: 8, borderRight: '1px solid #000', textAlign: 'center', width: 80 }}>HSN</th>
                      <th style={{ padding: 8, borderRight: '1px solid #000', textAlign: 'center', width: 80 }}>SIZE</th>
                      <th style={{ padding: 8, borderRight: '1px solid #000', textAlign: 'center', width: 60 }}>QTY</th>
                      <th style={{ padding: 8, borderRight: '1px solid #000', textAlign: 'right', width: 100 }}>RATE</th>
                      <th style={{ padding: 8, textAlign: 'right', width: 120 }}>AMOUNT (₹)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {viewQuotation.items.map((item: any, idx: number) => (
                      <tr key={idx} style={{ borderBottom: '1px solid #000' }}>
                        <td style={{ padding: 8, borderRight: '1px solid #000', textAlign: 'center' }}>{idx + 1}</td>
                        <td style={{ padding: 8, borderRight: '1px solid #000' }}>{item.productName}</td>
                        <td style={{ padding: 8, borderRight: '1px solid #000', textAlign: 'center' }}>{item.hsn || '-'}</td>
                        <td style={{ padding: 8, borderRight: '1px solid #000', textAlign: 'center' }}>{item.size || '-'}</td>
                        <td style={{ padding: 8, borderRight: '1px solid #000', textAlign: 'center' }}>{item.qty}</td>
                        <td style={{ padding: 8, borderRight: '1px solid #000', textAlign: 'right' }}>{item.price.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                        <td style={{ padding: 8, textAlign: 'right' }}>{item.total.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                      </tr>
                    ))}
                    <tr style={{ borderTop: '2px solid #000' }}>
                      <td colSpan={5} style={{ borderRight: '1px solid #000' }}></td>
                      <td style={{ padding: 8, borderRight: '1px solid #000', fontWeight: 'bold', textAlign: 'right' }}>Subtotal:</td>
                      <td style={{ padding: 8, textAlign: 'right' }}>{(viewQuotation.totalAmount - (viewQuotation.taxAmount || 0)).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                    </tr>
                    <tr>
                      <td colSpan={5} style={{ borderRight: '1px solid #000' }}></td>
                      <td style={{ padding: 8, borderRight: '1px solid #000', fontWeight: 'bold', textAlign: 'right' }}>TAX (18%):</td>
                      <td style={{ padding: 8, textAlign: 'right' }}>{(viewQuotation.taxAmount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                    </tr>
                    <tr style={{ borderTop: '2px solid #000' }}>
                      <td colSpan={5} style={{ borderRight: '1px solid #000' }}></td>
                      <td style={{ padding: 8, borderRight: '1px solid #000', fontWeight: 'bold', fontSize: 16, textAlign: 'right' }}>TOTAL AMOUNT:</td>
                      <td style={{ padding: 8, fontWeight: 'bold', fontSize: 16, textAlign: 'right' }}>{viewQuotation.totalAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            <div style={{ padding: '16px 24px', borderTop: '1px solid var(--border)', display: 'flex', gap: 12, background: 'var(--bg2)' }} id="print-bill-buttons">
              <Button variant="ghost" style={{ flex: 1 }} onClick={() => {
                window.print();
                showToast('Quotation sent to printer', 'info');
              }}>
                ⎙ Print
              </Button>
              {!viewQuotation.isConverted && (
                <Button variant="green" style={{ flex: 1 }} onClick={() => {
                  window.location.href = `/out-scan?quotationId=${viewQuotation.id}`;
                }}>
                  🛒 Convert to Order
                </Button>
              )}
            </div>
          </div>
        </div>
      )}

    </>
  );
}

export default function QuotationsPage() {
  return (
    <Suspense fallback={<div style={{ padding: 40, textAlign: 'center', color: 'var(--text3)' }}>Loading quotations...</div>}>
      <QuotationsContent />
    </Suspense>
  );
}
