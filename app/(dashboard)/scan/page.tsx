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

  const handleBarcodeScan = (type: 'in' | 'out', barcode: string) => {
    const match = barcode.match(/AG-(\d+)/i);
    if (match) {
      const idStr = String(parseInt(match[1], 10));
      const p = products.find(prod => String(prod.id) === idStr);
      if (p) {
        if (type === 'in') {
          setScanInId(idStr);
        } else {
          if (!p.isInscanned) {
            showToast('This product has not been in-scanned yet.', 'error');
            setScanOutBarcode('');
            return;
          }
          setScanOutId(idStr);
        }
        showToast('Barcode recognized! You can now adjust quantity and confirm.', 'info');
      } else {
        showToast('Product not found for this barcode', 'error');
      }
    } else {
      showToast('Invalid barcode format', 'error');
    }
  };

  const handleInscan = () => {
    const id = parseInt(scanInId);
    const qty = parseInt(scanInQty) || 1;
    if (!id) { showToast('Select a product', 'error'); return; }
    doInscan(id, qty);
    showToast(`In-scanned ${qty}× ${products.find(p => p.id === id)?.name.split(' ').slice(0, 3).join(' ')}…`, 'success');
    
    setScanInId('');
    setScanInQty('1');
    setScanInBarcode('');
  };

  const handleOutscan = () => {
    const id = parseInt(scanOutId);
    const qty = parseInt(scanOutQty) || 1;
    const custName = customer.trim() || 'Walk-in Customer';
    const custMobile = mobile.trim();
    const custStr = custMobile ? `${custName} (${custMobile})` : custName;
    if (!id) { showToast('Select a product', 'error'); return; }

    const selectedProduct = products.find(p => p.id === id);
    if (selectedProduct && !selectedProduct.isInscanned) {
      showToast('This product has not been in-scanned yet.', 'error');
      return;
    }

    const result = doOutscan(id, qty, custStr);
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
  };

  return (
    <>
      <style>{`
        @media print {
          body * { visibility: hidden; }
          #print-bill-area, #print-bill-area * { visibility: visible; }
          #print-bill-area {
            position: absolute; left: 0; top: 0; width: 100%;
            margin: 0; padding: 20px;
            background: none !important; box-shadow: none !important; border: none !important;
          }
          #print-bill-btn { display: none !important; }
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
                  if (val.trim().match(/^AG-\d{3}$/i)) {
                    handleBarcodeScan('in', val.trim());
                  }
                }}
                onKeyDown={e => { if (e.key === 'Enter') handleBarcodeScan('in', scanInBarcode); }}
                placeholder="e.g. AG-001"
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
              <Input type="tel" value={mobile} onChange={e => setMobile(e.target.value)} placeholder="Enter 10-digit mobile" />
            </Field>
            <Field label="Customer Name">
              <Input value={customer} onChange={e => setCustomer(e.target.value)} placeholder="Enter customer name" />
            </Field>
            <Field label="Scan Barcode (Focus & Scan)">
              <Input
                value={scanOutBarcode}
                onChange={e => {
                  const val = e.target.value;
                  setScanOutBarcode(val);
                  if (val.trim().match(/^AG-\d{3}$/i)) {
                    handleBarcodeScan('out', val.trim());
                  }
                }}
                onKeyDown={e => { if (e.key === 'Enter') handleBarcodeScan('out', scanOutBarcode); }}
                placeholder="e.g. AG-001"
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

            {/* Bill preview */}
            {bill && (
              <div id="print-bill-area" className="animate-fade-up">
                <div style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: 1, color: 'var(--text3)', marginBottom: 8 }}>Generated Bill</div>
                <div style={{ background: 'var(--bg)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: 20, fontSize: 13 }}>
                  <div style={{ textAlign: 'center', paddingBottom: 14, marginBottom: 14, borderBottom: '1px dashed var(--border2)' }}>
                    <div style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 22, letterSpacing: 2, color: 'var(--gold-light)' }}>AG Enterprises</div>
                    <div style={{ fontSize: 11, color: 'var(--text3)', marginTop: 2, fontFamily: "'DM Mono', monospace" }}>
                      {bill.time.toLocaleDateString('en-IN')} {bill.time.toLocaleTimeString('en-IN')}
                    </div>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10 }}>
                    <div style={{ display: 'flex', flexDirection: 'column' }}>
                      <span style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: 0.8, color: 'var(--text3)' }}>Customer</span>
                      <span style={{ fontSize: 13, fontWeight: 500 }}>{bill.customer}</span>
                      {bill.customerMobile && <span style={{ fontSize: 11, color: 'var(--text3)' }}>+91 {bill.customerMobile}</span>}
                    </div>
                  </div>
                  <div style={{ borderTop: '1px dashed var(--border2)', paddingTop: 10, marginTop: 6 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                      <span style={{ fontSize: 13, color: 'var(--text)' }}>{bill.productName}</span>
                      <span style={{ fontFamily: "'DM Mono', monospace", fontSize: 12, color: 'var(--text2)' }}>× {bill.qty}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                      <span style={{ fontSize: 11, color: 'var(--text3)' }}>₹{bill.price.toLocaleString('en-IN')} / unit</span>
                      <span style={{ fontFamily: "'DM Mono', monospace", fontSize: 13, fontWeight: 600, color: 'var(--text)' }}>₹{(bill.price * bill.qty).toLocaleString('en-IN')}</span>
                    </div>
                  </div>
                  <div style={{ borderTop: '1px dashed var(--border2)', marginTop: 10, paddingTop: 8, textAlign: 'center', fontSize: 11, color: 'var(--text3)', letterSpacing: 0.5 }}>
                    Thank you · AG Enterprises
                  </div>
                </div>
                <Button id="print-bill-btn" variant="ghost" fullWidth style={{ marginTop: 10 }} onClick={() => {
                  window.print();
                  showToast('Bill sent to printer', 'info');
                }}>
                  ⎙ Print Bill
                </Button>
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
