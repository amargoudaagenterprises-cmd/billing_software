'use client';

import { useState, useEffect } from 'react';
import { PageHeader, Card, CardHead, CardBody, Table, Pill, EmptyState, tdStyle, tdMonoStyle, Pagination, Button } from '@/components/ui';
import { useStore } from '@/context/StoreContext';
import { DateRangeFilter, filterByDateRange } from '@/components/DateRangeFilter';
import { Banknote, AlertTriangle } from 'lucide-react';

interface Order {
  _id: string;
  productId?: string;
  customerName: string;
  customerMobile: string;
  productName: string;
  qty: number;
  price: number;
  totalAmount: number;
  taxAmount?: number;
  priceType?: string;
  status: string;
  time: string;
  isMonthlyPurchase?: boolean;
  isFromQuotation?: boolean;
  size?: string;
  items?: Array<{
    productId?: string;
    productName: string;
    size?: string;
    qty: number;
    price: number;
    total: number;
    priceType?: string;
  }>;
}

export default function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [sizeFilter, setSizeFilter] = useState('');
  const [vendorFilter, setVendorFilter] = useState('');
  const [paymentFilter, setPaymentFilter] = useState<'All' | 'Paid' | 'Unpaid'>('All');
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedBill, setSelectedBill] = useState<Order | null>(null);
  const [confirmDialog, setConfirmDialog] = useState<{ id: string, type: 'Paid' | 'Unpaid' } | null>(null);
  const itemsPerPage = 30;
  const { products, vendors, showToast, setProductLocally, addScanLogLocally } = useStore();

  const handleMarkPaid = async (id: string) => {
    try {
      const res = await fetch(`/api/orders/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'Paid' })
      });
      if (res.ok) {
        setOrders(prev => prev.map(o => o._id === id ? { ...o, status: 'Paid' } : o));
        showToast('Order marked as Paid!', 'success');
      } else {
        showToast('Failed to mark order as paid', 'error');
      }
    } catch (e) {
      showToast('An error occurred', 'error');
    }
  };

  const handleMarkUnpaid = async (id: string) => {
    try {
      const res = await fetch(`/api/orders/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'Unpaid' })
      });
      if (res.ok) {
        setOrders(prev => prev.map(o => o._id === id ? { ...o, status: 'Unpaid' } : o));
        showToast('Order marked as Unpaid!', 'success');
      } else {
        showToast('Failed to mark order as unpaid', 'error');
      }
    } catch (e) {
      showToast('An error occurred', 'error');
    }
  };


  useEffect(() => {
    async function fetchOrders() {
      try {
        const res = await fetch('/api/orders');
        if (res.ok) {
          const data = await res.json();
          setOrders(data);
        }
      } catch (err) {
        console.error('Failed to fetch orders', err);
      } finally {
        setLoading(false);
      }
    }
    fetchOrders();
  }, []);

  const filteredOrders = orders
    .filter(o => filterByDateRange(o.time, startDate, endDate))
    .filter(o => paymentFilter === 'All' ? true : o.status === paymentFilter)
    .filter(o => {
      if (!vendorFilter) return true;
      const targetVendor = vendorFilter.toLowerCase();
      if (o.items && o.items.length > 0) {
        return o.items.some(item => {
          const prod = products.find(p => (item.productId && p.id === item.productId) || p.name.toLowerCase() === item.productName.toLowerCase());
          return prod?.vendor && prod.vendor.toLowerCase() === targetVendor;
        });
      }
      const prod = products.find(p => (o.productId && p.id === o.productId) || p.name.toLowerCase() === o.productName.toLowerCase());
      return prod?.vendor && prod.vendor.toLowerCase() === targetVendor;
    })
    .filter(o => {
      if (!sizeFilter) return true;
      const s = sizeFilter.toLowerCase();
      if (o.size && o.size.toLowerCase().includes(s)) return true;
      if (o.items && o.items.some(i => i.size && i.size.toLowerCase().includes(s))) return true;
      return false;
    });
  const totalPages = Math.ceil(filteredOrders.length / itemsPerPage);
  const paginatedOrders = filteredOrders.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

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
      <div className="animate-fade-up orders-content">
        <PageHeader title="Orders" subtitle="Track all successful payments and completed orders" />
      
      <Card>
        <CardHead 
          title="Order History" 
          right={
            <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
              <div style={{ display: 'flex', background: 'var(--bg2)', borderRadius: 8, padding: 4, border: '1px solid var(--border)' }}>
                {(['All', 'Paid', 'Unpaid'] as const).map(f => (
                  <button
                    key={f}
                    onClick={() => { setPaymentFilter(f); setCurrentPage(1); }}
                    style={{
                      padding: '4px 12px',
                      fontSize: 13,
                      fontWeight: paymentFilter === f ? 600 : 400,
                      color: paymentFilter === f ? 'var(--bg)' : 'var(--text2)',
                      background: paymentFilter === f ? 'var(--text)' : 'transparent',
                      border: 'none',
                      borderRadius: 6,
                      cursor: 'pointer',
                      transition: 'all 0.2s'
                    }}
                  >
                    {f}
                  </button>
                ))}
              </div>
              <DateRangeFilter 
                startDate={startDate} endDate={endDate} 
                onStartDateChange={setStartDate} onEndDateChange={setEndDate} 
              />
              {vendors.length > 0 && (
                <div style={{ display: 'flex', alignItems: 'center', background: 'var(--bg3)', border: '1px solid var(--border)', borderRadius: 8, padding: '6px 12px', flex: '1 1 140px' }}>
                  <select
                    value={vendorFilter}
                    onChange={e => { setVendorFilter(e.target.value); setCurrentPage(1); }}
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
            </div>
          }
        />
        <CardBody style={{ padding: 0 }}>
          {loading ? (
            <div style={{ padding: 40, textAlign: 'center', color: 'var(--text3)' }}>Loading orders...</div>
          ) : filteredOrders.length === 0 ? (
            <EmptyState message="No orders have been placed yet." icon="🧾" />
          ) : (
            <Table headers={['Date', 'Customer', 'Mobile Number', 'Product', 'Size', 'Vendor', 'Qty', 'Total', 'Status', 'Action']}>
              {paginatedOrders.map(order => (
                <tr key={order._id}>
                  <td style={tdMonoStyle}>
                    <div>{new Date(order.time).toLocaleDateString('en-IN')}</div>
                    <div style={{ fontSize: 11, color: 'var(--text3)', marginTop: 2 }}>
                      {new Date(order.time).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                    </div>
                  </td>
                  <td style={{...tdStyle, fontWeight: 500}}>{order.customerName}</td>
                  <td style={tdStyle}>{order.customerMobile || '-'}</td>
                  <td style={tdStyle}>
                    <div style={{ fontWeight: 500 }}>{order.productName}</div>
                    {order.items && order.items.length > 0 && (
                      <div style={{ marginTop: 4, fontSize: 12, color: 'var(--text3)' }}>
                        {order.items.map((item, idx) => (
                          <div key={idx}>• {item.productName} {item.size ? `(${item.size})` : ''} (x{item.qty})</div>
                        ))}
                      </div>
                    )}
                  </td>
                  <td style={tdStyle}>
                    {order.items && order.items.length > 1 
                      ? <span style={{ color: 'var(--text3)' }}>Multiple</span>
                      : (order.items && order.items.length === 1 ? (order.items[0].size || '-') : (order.size || '-'))}
                  </td>
                  <td style={{ ...tdStyle, color: 'var(--text3)' }}>
                    {order.items && order.items.length > 1 
                      ? 'Multiple' 
                      : (products.find(p => p.name === (order.items?.[0]?.productName || order.productName))?.vendor || '-')}
                  </td>
                  <td style={tdMonoStyle}>{order.qty}</td>
                  <td style={tdMonoStyle}>
                    <div style={{ color: 'var(--gold)' }}>₹{order.totalAmount.toLocaleString('en-IN')}</div>
                    {(order.taxAmount || 0) > 0 && (
                      <div style={{ fontSize: 11, color: 'var(--red)' }}>
                        Includes +₹{order.taxAmount!.toLocaleString('en-IN')} Tax
                      </div>
                    )}
                    {order.priceType && (
                      <div style={{ fontSize: 11, color: 'var(--text3)', textTransform: 'capitalize' }}>
                        {order.priceType.replace(/([A-Z])/g, ' $1').trim()}
                      </div>
                    )}
                  </td>
                  <td style={tdStyle}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <Pill variant={order.status === 'Paid' ? 'ok' : 'out'}>{order.status}</Pill>
                      {order.isMonthlyPurchase && <Pill variant="in">Monthly Tab</Pill>}
                      {order.isFromQuotation && (
                        <span style={{ fontSize: 11, padding: '2px 8px', borderRadius: 9999, fontWeight: 600, background: 'var(--gold-light)', color: 'var(--bg)' }}>
                          From Quotation
                        </span>
                      )}
                    </div>
                  </td>
                  <td style={tdStyle}>
                    <div style={{ display: 'flex', gap: 4 }}>
                      {order.status === 'Unpaid' && (
                        <Button variant="green" size="sm" onClick={() => setConfirmDialog({ id: order._id, type: 'Paid' })}>
                          Mark Paid
                        </Button>
                      )}
                      {order.status === 'Paid' && (
                        <Button variant="red" size="sm" onClick={() => setConfirmDialog({ id: order._id, type: 'Unpaid' })}>
                          Mark Unpaid
                        </Button>
                      )}
                      <Button variant="ghost" size="sm" onClick={() => setSelectedBill(order)}>
                        ⎙ Print
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </Table>
          )}
          {filteredOrders.length > 0 && (
            <Pagination currentPage={currentPage} totalPages={totalPages} onPageChange={setCurrentPage} />
          )}
        </CardBody>
      </Card>
      </div>

      {confirmDialog && (
        <div
          onClick={e => { if (e.target === e.currentTarget) setConfirmDialog(null); }}
          style={{
            position: 'fixed', inset: 0,
            background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(6px)',
            zIndex: 999, display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}
        >
          <div className="animate-fade-up" style={{
            background: 'var(--bg2)', border: '1px solid var(--border2)',
            borderRadius: 20, padding: 32, width: '90%', maxWidth: 400,
            boxShadow: '0 24px 64px rgba(0,0,0,0.6)', textAlign: 'center'
          }}>
            <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 16 }}>
              {confirmDialog.type === 'Paid' ? (
                <Banknote size={44} color="var(--gold)" strokeWidth={1.5} />
              ) : (
                <AlertTriangle size={44} color="var(--text1)" strokeWidth={1.5} />
              )}
            </div>
            <div style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 26, letterSpacing: 1, marginBottom: 8, color: confirmDialog.type === 'Paid' ? 'var(--gold)' : 'var(--text1)' }}>
              Confirm Payment Status
            </div>
            <div style={{ fontSize: 15, color: 'var(--text2)', marginBottom: 32, lineHeight: 1.5 }}>
              {confirmDialog.type === 'Paid' 
                ? 'Are you sure you want to mark this order as Paid? This will update the accounting records.'
                : 'Are you sure you want to mark this order as Unpaid? This indicates payment has not been received.'}
            </div>

            <div style={{ display: 'flex', gap: 12 }}>
              <Button 
                variant="ghost" 
                style={{ flex: 1, justifyContent: 'center' }} 
                onClick={() => setConfirmDialog(null)}
              >
                Cancel
              </Button>
              <Button 
                variant={confirmDialog.type === 'Paid' ? 'green' : 'red'} 
                style={{ flex: 1, justifyContent: 'center' }} 
                onClick={() => {
                  if (confirmDialog.type === 'Paid') handleMarkPaid(confirmDialog.id);
                  else handleMarkUnpaid(confirmDialog.id);
                  setConfirmDialog(null);
                }}
              >
                Confirm {confirmDialog.type}
              </Button>
            </div>
          </div>
        </div>
      )}

      {selectedBill && (
        <div className="modal-backdrop" style={{ position: 'fixed', inset: 0, background: '#f8fafc', zIndex: 1000, display: 'flex', alignItems: 'flex-start', justifyContent: 'center', padding: '40px 20px', overflowY: 'auto' }}>
          <div id="print-bill-area" style={{ background: '#fff', padding: 40, borderRadius: 12, width: '100%', maxWidth: 800, margin: 'auto', boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
              <div style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: 1, color: 'var(--text3)' }}>Historical Bill Preview</div>
              <button onClick={() => setSelectedBill(null)} id="print-bill-buttons" style={{ background: 'none', border: 'none', fontSize: 24, cursor: 'pointer', color: '#666' }}>×</button>
            </div>
            
            <div className="bill-preview" style={{ padding: 0, border: 'none', boxShadow: 'none' }}>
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
                        <div><strong>Date:</strong> {new Date(selectedBill.time).toLocaleDateString('en-IN', { month: '2-digit', day: '2-digit', year: 'numeric' })}</div>
                        <div><strong>Time:</strong> {new Date(selectedBill.time).toLocaleTimeString('en-US', { hour: '2-digit', minute:'2-digit' })}</div>
                        <div style={{ marginTop: 8 }}><strong>Payment:</strong> Cash / UPI</div>
                      </div>
                    </div>

                    {/* Customer Info */}
                    {selectedBill.customerName && (
                      <div style={{ marginBottom: 16, fontSize: 15 }}>
                        <strong>Customer Name:</strong> {selectedBill.customerName} {selectedBill.customerMobile && `(+91 ${selectedBill.customerMobile})`}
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
                        {selectedBill.items?.map((item, idx) => (
                          <tr key={idx} style={{ borderBottom: '1px solid #000' }}>
                            <td style={{ padding: 8, borderRight: '1px solid #000', textAlign: 'center' }}>{idx + 1}</td>
                            <td style={{ padding: 8, borderRight: '1px solid #000' }}>{item.productName}</td>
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
                          <td style={{ padding: 8, textAlign: 'right' }}>{(selectedBill.totalAmount - (selectedBill.taxAmount || 0)).toLocaleString('en-IN', {minimumFractionDigits: 2})}</td>
                        </tr>
                        {(selectedBill.taxAmount || 0) > 0 && (
                          <tr>
                            <td colSpan={4} style={{ borderRight: '1px solid #000' }}></td>
                            <td style={{ padding: 8, borderRight: '1px solid #000', fontWeight: 'bold', textAlign: 'right' }}>TAX (18%):</td>
                            <td style={{ padding: 8, textAlign: 'right' }}>{(selectedBill.taxAmount || 0).toLocaleString('en-IN', {minimumFractionDigits: 2})}</td>
                          </tr>
                        )}
                        <tr style={{ borderTop: '2px solid #000' }}>
                          <td colSpan={4} style={{ borderRight: '1px solid #000' }}></td>
                          <td style={{ padding: 8, borderRight: '1px solid #000', fontWeight: 'bold', fontSize: 16, textAlign: 'right' }}>TOTAL AMOUNT:</td>
                          <td style={{ padding: 8, fontWeight: 'bold', fontSize: 16, textAlign: 'right' }}>{selectedBill.totalAmount.toLocaleString('en-IN', {minimumFractionDigits: 2})}</td>
                        </tr>
                      </tbody>
                    </table>

                    {/* Footer Removed */}
                  </div>
            </div>

            <div id="print-bill-buttons" style={{ display: 'flex', gap: 12, marginTop: 30 }}>
              <Button variant="ghost" fullWidth onClick={() => setSelectedBill(null)}>Cancel</Button>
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
    </>
  );
}
