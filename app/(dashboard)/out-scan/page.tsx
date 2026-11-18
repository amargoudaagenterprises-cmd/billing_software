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
import { numberToWords } from '@/lib/numberToWords';
import { FileText, Phone, User, Barcode, PackageSearch, Box, Tag, MapPin, ShoppingCart, AlertTriangle } from 'lucide-react';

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

function OutScanContent() {
  const { products, scanLog, doOutscan, showToast } = useStore();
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
  const [invoiceDate, setInvoiceDate] = useState(new Date().toISOString().split('T')[0]);
  const [billingAddress, setBillingAddress] = useState('');
  const [productSearch, setProductSearch] = useState('');
  const [showProductDropdown, setShowProductDropdown] = useState(false);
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


  const handleOutscan = async (applyGst: boolean) => {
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
      const taxAmount = applyGst ? cartSubtotal * 0.18 : 0;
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
            customerGst: gstNo.trim() || undefined,
            invoiceDate: invoiceDate,
            productName: `Multiple Products (${cart.length} items)`,
            qty: totalQty,
            price: cartSubtotal,
            totalAmount: finalTotal,
            taxAmount,
            priceType: 'multiple',
            status: 'Unpaid',
            isFromQuotation: !!quotationId,
            quotationId: quotationId || undefined,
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
      setProductSearch('');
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
                      minHeight: 44,
                      fontFamily: "'DM Sans', sans-serif",
                      fontSize: 14,
                      resize: 'none',
                      overflow: 'hidden',
                      outline: 'none'
                    }}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <label style={{ fontSize: 12, fontWeight: 700, color: '#1f2937' }}>Invoice Date</label>
                <div style={{ position: 'relative' }}>
                  <Input
                    type="date"
                    value={invoiceDate}
                    onChange={e => setInvoiceDate(e.target.value)}
                    style={{ background: '#fff', border: '1px solid #e5e7eb', width: '100%' }}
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
                  handleOutscan(false);
                }}
                style={{
                  flex: 1, padding: '12px 24px', fontSize: 14, fontWeight: 600, borderRadius: 8,
                  background: 'var(--bg2)', color: 'var(--text)', border: '1px solid var(--border)', cursor: 'pointer',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, whiteSpace: 'nowrap'
                }}
              >
                <FileText size={18} /> Normal Bill
              </button>

              <button
                type="button"
                onClick={() => {
                  if (cart.length === 0) { showToast('Cart is empty', 'error'); return; }
                  handleOutscan(true);
                }}
                style={{
                  flex: 1, padding: '12px 24px', fontSize: 14, fontWeight: 600, borderRadius: 8,
                  background: '#fef2f2', color: '#ef4444', border: '1px solid #fecaca', cursor: 'pointer',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, whiteSpace: 'nowrap'
                }}
              >
                <AlertTriangle size={18} /> GST Bill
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
                <div className="generated-bill-title" style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: 1, color: 'var(--text3)', marginBottom: 8 }}>Generated Bill Preview</div>

                {/* Outer Box */}
                <div className="bill-preview" style={{ border: '2px solid #000', fontFamily: "'Segoe UI', Tahoma, Geneva, Verdana, sans-serif", color: '#000', background: '#fff' }}>

                  {/* Top Header Row */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', borderBottom: '2px solid #000' }}>
                    {/* Left: Company Details */}
                    <div style={{ padding: '16px', borderRight: '2px solid #000' }}>
                      <h1 style={{ margin: '0 0 8px', fontSize: 24, fontWeight: 800 }}>AG Enterprises</h1>
                      <div style={{ fontSize: 13, lineHeight: 1.4 }}>
                        Opp. Government Hospital, Near Union Bank,<br />
                        Saidapur 585221, Karnataka<br />
                        India<br />
                        <strong>Phone:</strong> +91 86604 11135
                      </div>
                    </div>
                    {/* Right: Invoice Type & Details */}
                    <div style={{ padding: '16px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                      <div style={{ textAlign: 'right' }}>
                        <h2 style={{ margin: 0, fontSize: 28, fontWeight: 600, letterSpacing: 1 }}>{bill.taxAmount > 0 ? 'TAX INVOICE' : 'INVOICE'}</h2>
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: '120px 1fr', gap: 8, fontSize: 13, marginTop: 16 }}>
                        <strong>Invoice Date</strong> <span>: {bill.time.toLocaleDateString('en-IN', { month: '2-digit', day: '2-digit', year: 'numeric' })}</span>
                        <strong>Place of Supply</strong> <span>: Karnataka (29)</span>
                      </div>
                    </div>
                  </div>

                  {/* Customer Row */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', borderBottom: '2px solid #000' }}>
                    <div style={{ padding: '16px', borderRight: '2px solid #000' }}>
                      <h3 style={{ margin: '0 0 8px', fontSize: 16, fontWeight: 700 }}>Billed To:</h3>
                      <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 4 }}>{bill.customer || 'Walk-in Customer'}</div>
                      {bill.customerMobile && <div style={{ fontSize: 13, marginBottom: 4 }}><strong>Phone:</strong> +91 {bill.customerMobile}</div>}
                    </div>
                    <div style={{ padding: '16px' }}>
                      {gstNo && (
                        <>
                          <h3 style={{ margin: '0 0 8px', fontSize: 16, fontWeight: 700 }}>GSTIN / Details:</h3>
                          <div style={{ fontSize: 13, whiteSpace: 'pre-wrap' }}>{gstNo}</div>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Table */}
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                    <thead>
                      <tr style={{ borderBottom: '2px solid #000', backgroundColor: '#f9fafb' }}>
                        <th rowSpan={2} style={{ padding: 8, borderRight: '1px solid #000', textAlign: 'center', width: 40, borderBottom: '2px solid #000' }}>#</th>
                        <th rowSpan={2} style={{ padding: 8, borderRight: '1px solid #000', textAlign: 'left', borderBottom: '2px solid #000' }}>Description</th>
                        <th rowSpan={2} style={{ padding: 8, borderRight: '1px solid #000', textAlign: 'center', width: 80, borderBottom: '2px solid #000' }}>HSN/SAC</th>
                        <th rowSpan={2} style={{ padding: 8, borderRight: '1px solid #000', textAlign: 'center', width: 50, borderBottom: '2px solid #000' }}>Qty</th>
                        <th rowSpan={2} style={{ padding: 8, borderRight: '1px solid #000', textAlign: 'right', width: 80, borderBottom: '2px solid #000' }}>Rate</th>
                        <th colSpan={2} style={{ padding: '4px 8px', borderRight: '1px solid #000', textAlign: 'center', borderBottom: '1px solid #000' }}>CGST</th>
                        <th colSpan={2} style={{ padding: '4px 8px', borderRight: '1px solid #000', textAlign: 'center', borderBottom: '1px solid #000' }}>SGST</th>
                        <th rowSpan={2} style={{ padding: 8, textAlign: 'right', width: 100, borderBottom: '2px solid #000' }}>Amount</th>
                      </tr>
                      <tr style={{ borderBottom: '2px solid #000', backgroundColor: '#f9fafb' }}>
                        <th style={{ padding: '4px 8px', borderRight: '1px solid #000', textAlign: 'center', width: 50 }}>%</th>
                        <th style={{ padding: '4px 8px', borderRight: '1px solid #000', textAlign: 'right', width: 70 }}>Amt</th>
                        <th style={{ padding: '4px 8px', borderRight: '1px solid #000', textAlign: 'center', width: 50 }}>%</th>
                        <th style={{ padding: '4px 8px', borderRight: '1px solid #000', textAlign: 'right', width: 70 }}>Amt</th>
                      </tr>
                    </thead>
                    <tbody>
                      {bill.items.map((item, idx) => {
                        const taxRate = bill.taxAmount > 0 ? 9 : 0;
                        const itemSubtotal = item.subtotal;
                        const itemTax = bill.taxAmount > 0 ? itemSubtotal * 0.09 : 0;

                        return (
                          <tr key={idx} style={{ borderBottom: '1px solid #e5e7eb' }}>
                            <td style={{ padding: 8, borderRight: '1px solid #000', textAlign: 'center' }}>{idx + 1}</td>
                            <td style={{ padding: 8, borderRight: '1px solid #000' }}>
                              <div style={{ fontWeight: 500 }}>{item.productName}</div>
                              {item.size && <div style={{ fontSize: 11, color: '#666', marginTop: 2 }}>Size: {item.size}</div>}
                            </td>
                            <td style={{ padding: 8, borderRight: '1px solid #000', textAlign: 'center' }}>{item.hsn || '-'}</td>
                            <td style={{ padding: 8, borderRight: '1px solid #000', textAlign: 'center' }}>{item.qty}</td>
                            <td style={{ padding: 8, borderRight: '1px solid #000', textAlign: 'right' }}>{item.activePrice.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                            <td style={{ padding: 8, borderRight: '1px solid #000', textAlign: 'center' }}>{taxRate}%</td>
                            <td style={{ padding: 8, borderRight: '1px solid #000', textAlign: 'right' }}>{itemTax.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                            <td style={{ padding: 8, borderRight: '1px solid #000', textAlign: 'center' }}>{taxRate}%</td>
                            <td style={{ padding: 8, borderRight: '1px solid #000', textAlign: 'right' }}>{itemTax.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                            <td style={{ padding: 8, textAlign: 'right' }}>{(itemSubtotal + (itemTax * 2)).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                          </tr>
                        );
                      })}

                      {/* Fill empty space if few items */}
                      {bill.items.length < 5 && (
                        <tr>
                          <td style={{ padding: 8, borderRight: '1px solid #000', height: `${(5 - bill.items.length) * 40}px` }}></td>
                          <td style={{ padding: 8, borderRight: '1px solid #000' }}></td>
                          <td style={{ padding: 8, borderRight: '1px solid #000' }}></td>
                          <td style={{ padding: 8, borderRight: '1px solid #000' }}></td>
                          <td style={{ padding: 8, borderRight: '1px solid #000' }}></td>
                          <td style={{ padding: 8, borderRight: '1px solid #000' }}></td>
                          <td style={{ padding: 8, borderRight: '1px solid #000' }}></td>
                          <td style={{ padding: 8, borderRight: '1px solid #000' }}></td>
                          <td style={{ padding: 8, borderRight: '1px solid #000' }}></td>
                          <td style={{ padding: 8 }}></td>
                        </tr>
                      )}
                    </tbody>
                  </table>

                  {/* Footer Totals Row */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 300px', borderTop: '2px solid #000' }}>
                    <div style={{ padding: '16px', borderRight: '2px solid #000', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                      <div>
                        <div style={{ fontSize: 12, color: '#666', marginBottom: 4 }}>Total In Words</div>
                        <div style={{ fontWeight: 700, fontStyle: 'italic' }}>
                          Indian Rupee {numberToWords(Math.round(bill.finalTotal))} Only
                        </div>
                      </div>
                      <div style={{ fontSize: 13, marginTop: 24, color: '#444' }}>Thanks for your business.</div>
                    </div>
                    <div style={{ padding: '12px 16px', fontSize: 13 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                        <span>Sub Total</span>
                        <span>{bill.subtotal.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                        <span>CGST (9%)</span>
                        <span>{(bill.taxAmount / 2).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                        <span>SGST (9%)</span>
                        <span>{(bill.taxAmount / 2).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6, paddingBottom: 6, borderBottom: '1px solid #e5e7eb' }}>
                        <span>Rounding</span>
                        <span>0.00</span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6, fontWeight: 800, fontSize: 15 }}>
                        <span>Total</span>
                        <span>₹{bill.finalTotal.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', color: '#ef4444' }}>
                        <span>Payment Made</span>
                        <span>(-) {bill.finalTotal.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 6, paddingTop: 6, borderTop: '1px solid #e5e7eb', fontWeight: 800 }}>
                        <span>Balance Due</span>
                        <span>₹0.00</span>
                      </div>
                    </div>
                  </div>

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

export default function OutScanPage() {
  return (
    <Suspense fallback={<div style={{ padding: 40, textAlign: 'center', color: 'var(--text3)' }}>Loading out-scan...</div>}>
      <OutScanContent />
    </Suspense>
  );
}
