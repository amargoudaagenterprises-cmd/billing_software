'use client';

import { useState } from 'react';
import { useStore } from '@/context/StoreContext';
import {
  PageHeader, Card, CardHead, CardBody, Button,
  Field, Input, Select, Table, Pill,
  EmptyState, tdStyle, tdMonoStyle,
} from '@/components/ui';

interface Bill {
  productName: string;
  qty: number;
  price: number;
  customer: string;
  customerMobile: string;
  time: Date;
}

export default function ScanPage() {
  const { products, scanLog, doInscan, doOutscan, showToast } = useStore();

  const [scanInId, setScanInId] = useState('');
  const [scanInQty, setScanInQty] = useState('1');
  const [scanInBarcode, setScanInBarcode] = useState('');

  const [scanOutId, setScanOutId] = useState('');
  const [scanOutQty, setScanOutQty] = useState('1');
  const [scanOutBarcode, setScanOutBarcode] = useState('');
  const [customer, setCustomer] = useState('');
  const [mobile, setMobile] = useState('');
  const [bill, setBill] = useState<Bill | null>(null);
  const [isPaying, setIsPaying] = useState(false);

  const handleBarcodeScan = (type: 'in' | 'out', barcode: string) => {
    const match = barcode.match(/AG-([a-zA-Z0-9]+)/i);
    if (match) {
      const barcodeIdEnd = match[1].toLowerCase();
      const p = products.find(prod => String(prod.id).toLowerCase().endsWith(barcodeIdEnd));
      if (p) {
        if (type === 'in') {
          setScanInId(p.id);
        } else {
          if (!p.isInscanned) {
            showToast('This product has not been in-scanned yet.', 'error');
            setScanOutBarcode('');
            return;
          }
          setScanOutId(p.id);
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
    
    try {
      await doInscan(id, qty);
      showToast(`In-scanned ${qty}× ${products.find(p => p.id === id)?.name.split(' ').slice(0, 3).join(' ')}…`, 'success');
      
      setScanInId('');
      setScanInQty('1');
      setScanInBarcode('');
    } catch (error) {
      showToast('In-scan failed', 'error');
    }
  };

  const handleOutscan = async () => {
    const id = scanOutId;
    const qty = parseInt(scanOutQty) || 1;
    const custName = customer.trim() || 'Walk-in Customer';
    const custMobile = mobile.trim();
    const custStr = custMobile ? `${custName} (${custMobile})` : custName;
    if (custMobile && custMobile.length !== 10) {
      showToast('Mobile number must be exactly 10 digits', 'error');
      return;
    }
    if (!id) { showToast('Select a product', 'error'); return; }

    const selectedProduct = products.find(p => p.id === id);
    if (selectedProduct) {
      if (!selectedProduct.isInscanned) {
        showToast('This product has not been in-scanned yet.', 'error');
        return;
      }
      if (qty <= 0) {
        showToast('Quantity must be at least 1.', 'error');
        return;
      }
      if (qty > selectedProduct.qty) {
        showToast(`Cannot out-scan ${qty}. Only ${selectedProduct.qty} left in stock!`, 'error');
        return;
      }
    }

    try {
      const result = await doOutscan(id, qty, custStr);
      if (!result) { showToast(`Not enough stock!`, 'error'); return; }
      
      setBill({ productName: result.product.name, price: result.product.price, qty, customer: custName, customerMobile: custMobile, time: new Date() });
      if (result.product.qty - qty === 0) showToast(`${result.product.name.split(' ').slice(0, 3).join(' ')} is now OUT OF STOCK`, 'error');
      else if (result.product.qty - qty <= 5) showToast(`Low stock warning: only ${result.product.qty - qty} left`, 'warn');
      else showToast('Out-scanned successfully. Bill generated.', 'success');
      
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
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: bill.customer,
          customerMobile: bill.customerMobile,
          productName: bill.productName,
          qty: bill.qty,
          price: bill.price,
          totalAmount: bill.price * bill.qty,
        })
      });
      
      if (res.ok) {
        setTimeout(() => {
          showToast('Payment successful! Order saved.', 'success');
        }, 800);
      } else {
        throw new Error('Failed to save order');
      }
    } catch (e) {
      setIsPaying(false);
      showToast('Payment failed to save', 'error');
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
      <PageHeader title="Scan Center" subtitle="In-scan stock, out-scan with billing — powered by Barcode" />

      <div className="two-col-grid" style={{ marginBottom: 20 }}>
        {/* IN-SCAN */}
        <Card>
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
              <Select value={scanInId} onChange={e => setScanInId(e.target.value)}>
                <option value="">— select product —</option>
                {products.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
              </Select>
            </Field>
            <Field label="Quantity to stock in">
              <Input type="number" value={scanInQty} onChange={e => setScanInQty(e.target.value)} min={1} />
            </Field>
            <Button variant="green" fullWidth onClick={handleInscan}>▼ Confirm In-Scan</Button>
          </CardBody>
        </Card>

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
                {products.filter(p => p.isInscanned).map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
              </Select>
            </Field>
            <Field label="Quantity">
              <Input type="number" value={scanOutQty} onChange={e => setScanOutQty(e.target.value)} min={1} />
            </Field>

            {(() => {
              const selectedProd = products.find(p => String(p.id) === scanOutId);
              if (selectedProd) {
                const q = parseInt(scanOutQty) || 1;
                return (
                  <div style={{ marginBottom: 16, padding: '12px 16px', background: 'var(--bg3)', borderRadius: 8, display: 'flex', justifyContent: 'space-between', alignItems: 'center', border: '1px solid var(--border)' }}>
                    <span style={{ fontSize: 12, color: 'var(--text3)', textTransform: 'uppercase', letterSpacing: 1 }}>Estimated Total</span>
                    <span style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 24, color: 'var(--gold)', letterSpacing: 1 }}>₹{(selectedProd.price * q).toLocaleString('en-IN')}</span>
                  </div>
                );
              }
              return null;
            })()}

            <Button variant="red" fullWidth onClick={handleOutscan} style={{ marginBottom: 14 }}>
              ▲ Confirm Out-Scan & Bill
            </Button>

            {/* GENERATED BILL */}
            {bill && (
              <div id="print-bill-area" className="animate-fade-up">
                <div className="generated-bill-title" style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: 1, color: 'var(--text3)', marginBottom: 8 }}>Generated Bill Preview</div>
                <div style={{ background: '#fff', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '40px', color: '#000', boxShadow: '0 8px 30px rgba(0,0,0,0.04)', fontFamily: "'DM Sans', sans-serif" }}>
                  
                  {/* Company Header */}
                  <div style={{ display: 'flex', alignItems: 'center', marginBottom: 20 }}>
                    <div style={{ background: '#84cc16', color: '#fff', padding: '6px 10px', borderRadius: 4, fontWeight: 800, fontSize: 18, marginRight: 8, fontStyle: 'italic' }}>AG</div>
                    <div style={{ fontSize: 24, fontWeight: 800, color: '#3b82f6', letterSpacing: 1 }}>ENTERPRISES</div>
                  </div>
                  
                  <div style={{ borderBottom: '1px solid #eee', marginBottom: 20 }}></div>

                  {/* Bill To & Dates */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 40 }}>
                    <div>
                      <p style={{ margin: '0 0 4px', color: '#333', fontSize: 13 }}>Bill To:</p>
                      <p style={{ margin: 0, fontWeight: 700, fontSize: 14, color: '#000' }}>{bill.customer}</p>
                      {bill.customerMobile && <p style={{ margin: '2px 0 0', color: '#333', fontSize: 13 }}>+91 {bill.customerMobile}</p>}
                    </div>
                    <div style={{ textAlign: 'right', color: '#333', fontSize: 13, lineHeight: '1.6' }}>
                      <div>Invoice Date: {bill.time.toLocaleDateString('en-US', { month: '2-digit', day: '2-digit', year: 'numeric' })}</div>
                      <div>Time: {bill.time.toLocaleTimeString('en-US', { hour: '2-digit', minute:'2-digit' })}</div>
                    </div>
                  </div>

                  {/* Table */}
                  <div style={{ borderTop: '2px solid #eee', borderBottom: '2px solid #eee', marginBottom: 20 }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                      <thead>
                        <tr>
                          <th style={{ padding: '12px 0', textAlign: 'left', fontSize: 13, fontWeight: 700, color: '#000' }}>Description</th>
                          <th style={{ padding: '12px 0', textAlign: 'center', fontSize: 13, fontWeight: 700, color: '#000' }}>Qty</th>
                          <th style={{ padding: '12px 0', textAlign: 'right', fontSize: 13, fontWeight: 700, color: '#000' }}>Unit Price</th>
                          <th style={{ padding: '12px 0', textAlign: 'right', fontSize: 13, fontWeight: 700, color: '#000' }}>Subtotal</th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr>
                          <td style={{ padding: '12px 0', fontSize: 13, color: '#333' }}>{bill.productName}</td>
                          <td style={{ padding: '12px 0', textAlign: 'center', fontSize: 13, color: '#333' }}>{bill.qty}</td>
                          <td style={{ padding: '12px 0', textAlign: 'right', fontSize: 13, color: '#333' }}>{bill.price.toLocaleString('en-IN', {minimumFractionDigits: 2})}</td>
                          <td style={{ padding: '12px 0', textAlign: 'right', fontSize: 13, color: '#333' }}>{(bill.price * bill.qty).toLocaleString('en-IN', {minimumFractionDigits: 2})}</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>

                  {/* Totals */}
                  <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 60 }}>
                    <div style={{ width: '220px', textAlign: 'right', fontSize: 13, color: '#333', lineHeight: '1.8' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span>Subtotal:</span>
                        <span>₹{(bill.price * bill.qty).toLocaleString('en-IN', {minimumFractionDigits: 2})}</span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span>TAX(0%):</span>
                        <span>₹0.00</span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, fontSize: 15, color: '#000', marginTop: 4 }}>
                        <span>Total:</span>
                        <span>₹{(bill.price * bill.qty).toLocaleString('en-IN', {minimumFractionDigits: 2})}</span>
                      </div>
                    </div>
                  </div>

                  <div style={{ borderBottom: '1px solid #eee', marginBottom: 20 }}></div>

                  {/* Footer */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: '#333', lineHeight: '1.5' }}>
                    <div style={{ fontWeight: 700, color: '#000' }}>AG Enterprises</div>
                    <div>
                      <div>123 Business Road, Tech Park</div>
                      <div>Phone: +91 98765 43210</div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div>Payment details:</div>
                      <div>Cash / UPI</div>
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
          </CardBody>
        </Card>
      </div>

      {/* Scan log */}
      <Card>
        <CardHead title="Scan Activity Log" />
        <CardBody style={{ padding: 0, paddingTop: 4 }}>
          {scanLog.length === 0
            ? <EmptyState message="No scan activity yet" />
            : (
              <Table headers={['Time', 'Product', 'Type', 'Qty', 'Customer']}>
                {scanLog.slice(0, 15).map((s, i) => (
                  <tr key={i}>
                    <td style={tdMonoStyle}>{s.time.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</td>
                    <td style={{ ...tdStyle, fontWeight: 500 }}>{s.product}</td>
                    <td style={tdStyle}><Pill variant={s.type === 'in' ? 'in' : 'outscan'}>{s.type === 'in' ? 'In-scan' : 'Out-scan'}</Pill></td>
                    <td style={tdMonoStyle}>{s.qty}</td>
                    <td style={tdStyle}>{s.customer}</td>
                  </tr>
                ))}
              </Table>
            )
          }
        </CardBody>
      </Card>
    </div>
    </>
  );
}
