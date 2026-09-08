'use client';

import { useState, useRef, useEffect } from 'react';
import { useStore } from '@/context/StoreContext';
import {
  PageHeader, Card, CardHead, CardBody, Button,
  Field, Input, Select, Table, Pill,
  EmptyState, tdStyle, tdMonoStyle, Pagination
} from '@/components/ui';
import { DateRangeFilter, filterByDateRange } from '@/components/DateRangeFilter';

interface Bill {
  productName: string;
  qty: number;
  price: number;
  customer: string;
  customerMobile: string;
  time: Date;
}

export default function InScanPage() {
  const { products, scanLog, doInscan, showToast } = useStore();

  const [scanInId, setScanInId] = useState('');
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

  const [scanInQty, setScanInQty] = useState('1');
  const [scanInBarcode, setScanInBarcode] = useState('');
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
        if (type === 'in') {
          setScanInId(p.id);
          setProductSearch(p.size ? `${p.name} - ${p.size}` : p.name);
        }
        showToast('Barcode recognized! You can now adjust quantity and confirm.', 'info');
      } else {
        showToast('Product not found for this barcode', 'error');
      }
    } else {
      showToast('Invalid barcode format', 'error');
    }
  };

  const handleInscan = async () => {
    const id = scanInId;
    const qty = parseInt(scanInQty) || 1;
    if (!id) { showToast('Select a product', 'error'); return; }

    const selectedProduct = products.find(p => p.id === id);
    if (selectedProduct && selectedProduct.inscans + qty > selectedProduct.qty) {
      showToast(`Cannot in-scan ${qty}. Max allowed is ${selectedProduct.qty} (Currently ${selectedProduct.inscans} in-scanned)`, 'error');
      return;
    }

    try {
      await doInscan(id, qty);
      showToast(`In-scanned ${qty}× ${products.find(p => p.id === id)?.name.split(' ').slice(0, 3).join(' ')}…`, 'success');

      setScanInId('');
      setProductSearch('');
      setScanInQty('1');
      setScanInBarcode('');
    } catch (error: any) {
      showToast(error.message || 'In-scan failed', 'error');
    }
  };

  const inScans = scanLog.filter(s => {
    if (s.type !== 'in') return false;
    if (!filterByDateRange(s.time, startDate, endDate)) return false;
    if (sizeFilter && s.size) {
      if (!s.size.toLowerCase().includes(sizeFilter.toLowerCase())) return false;
    } else if (sizeFilter && !s.size) {
      return false; // if filtering by size but this log has no size
    }
    return true;
  });
  const totalPages = Math.ceil(inScans.length / itemsPerPage);
  const paginatedScans = inScans.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  return (
    <>
      <style>{`
        @keyframes ripple {
          0% { transform: translate(-50%, -50%) scale(0); opacity: 1; }
          100% { transform: translate(-50%, -50%) scale(4); opacity: 0; }
        }
        @media print {
          @page { margin: 0; }
          body, html {
            height: 100vh !important;
            overflow: hidden !important;
            background: #fff !important;
          }
          /* Hide all app layout wrappers and headers */
          header, nav, aside, .sidebar, .topbar, .page-header {
            display: none !important;
          }
          .main-content, .content-area {
            padding: 0 !important; margin: 0 !important;
          }
          #print-bill-area {
            position: fixed; left: 0; top: 0; width: 100vw; height: 100vh;
            background: #fff !important; z-index: 9999999;
            margin: 0; padding: 40px !important; box-sizing: border-box;
            color: #000 !important;
          }
          #print-bill-buttons, .generated-bill-title, .toast-container { display: none !important; }
        }
      `}</style>
      <div className="animate-fade-up">
        <PageHeader title="In-Scan Center" subtitle="Stock-in products into the inventory" />

        <div className="two-col-grid" style={{ marginBottom: 20 }}>
          {/* IN-SCAN */}
          <Card style={{ overflow: 'visible' }}>
            <CardHead title="▼ In-Scan — Stock In" />
            <CardBody>
              <Field label="Scan Barcode (Focus & Scan)">
                <Input
                  value={scanInBarcode}
                  onChange={e => {
                    const val = e.target.value;
                    setScanInBarcode(val);
                    if (val.trim().match(/^AG-[a-zA-Z0-9]{6}$/i)) {
                      handleBarcodeScan('in', val.trim());
                    }
                  }}
                  onKeyDown={e => { if (e.key === 'Enter') handleBarcodeScan('in', scanInBarcode); }}
                  placeholder="e.g. AG-A1B2C3"
                />
              </Field>
              <Field label="Product (Manual Select)">
                <div style={{ position: 'relative' }} ref={dropdownRef}>
                  <Input
                    value={productSearch}
                    onChange={e => {
                      setProductSearch(e.target.value);
                      setShowProductDropdown(true);
                      if (!e.target.value) setScanInId('');
                    }}
                    onFocus={() => setShowProductDropdown(true)}
                    placeholder="Search product..."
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
                              setScanInId(p.id);
                              setProductSearch(p.size ? `${p.name} - ${p.size}` : p.name);
                              setShowProductDropdown(false);
                            }}
                            style={{ padding: '10px 14px', fontSize: 14, cursor: 'pointer', borderBottom: '1px solid #f3f4f6', background: scanInId === p.id ? '#eff6ff' : 'transparent' }}
                            onMouseEnter={e => e.currentTarget.style.background = '#f9fafb'}
                            onMouseLeave={e => e.currentTarget.style.background = scanInId === p.id ? '#eff6ff' : 'transparent'}
                          >
                            {p.size ? `${p.name} - ${p.size}` : p.name}
                          </div>
                        ))
                      )}
                    </div>
                  )}
                </div>
              </Field>
              <Field label="Quantity to stock in">
                <Input type="number" value={scanInQty} onChange={e => setScanInQty(e.target.value)} min={1} />
              </Field>
              <Button variant="green" fullWidth onClick={handleInscan}>▼ Confirm In-Scan</Button>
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
                    // dummy line 
                  ))}
                </Table>
              )
            }
            {inScans.length > 0 && (
              <Pagination currentPage={currentPage} totalPages={totalPages} onPageChange={setCurrentPage} />
            )}
          </CardBody>
        </Card>
      </div>
    </>
  );
}
