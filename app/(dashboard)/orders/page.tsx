'use client';

import { useState, useEffect } from 'react';
import { PageHeader, Card, CardHead, CardBody, Table, Pill, EmptyState, tdStyle, tdMonoStyle, Pagination, Button } from '@/components/ui';
import { useStore } from '@/context/StoreContext';
import { DateRangeFilter, filterByDateRange } from '@/components/DateRangeFilter';
import { TaxInvoicePreview } from '@/components/TaxInvoicePreview';
import { Banknote, AlertTriangle } from 'lucide-react';

interface Order {
  _id: string;
  productId?: string;
  customerName: string;
  customerMobile: string;
  customerGst?: string;
  productName: string;
  qty: number;
  price: number;
  totalAmount: number;
  taxAmount?: number;
  priceType?: string;
  status: string;
  paymentMethod?: 'Cash' | 'UPI';
  time: string;
  isMonthlyPurchase?: boolean;
  isFromQuotation?: boolean;
  size?: string;
  color?: string;
  items?: Array<{
    productId?: string;
    productName: string;
    size?: string;
    color?: string;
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
  const [searchQuery, setSearchQuery] = useState('');
  const [paymentFilter, setPaymentFilter] = useState<'All' | 'Paid' | 'Unpaid'>('All');
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedBill, setSelectedBill] = useState<Order | null>(null);
  const [confirmDialog, setConfirmDialog] = useState<{ id: string, type: 'Paid' | 'Unpaid' } | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<'Cash' | 'UPI'>('Cash');
  const itemsPerPage = 30;
  const { products, vendors, showToast, setProductLocally, addScanLogLocally } = useStore();

  const handleMarkPaid = async (id: string, method: 'Cash' | 'UPI') => {
    try {
      const res = await fetch(`/api/orders/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'Paid', paymentMethod: method })
      });
      if (res.ok) {
        setOrders(prev => prev.map(o => o._id === id ? { ...o, status: 'Paid', paymentMethod: method } : o));
        showToast(`Order marked as Paid (${method})!`, 'success');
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
        setOrders(prev => prev.map(o => o._id === id ? { ...o, status: 'Unpaid', paymentMethod: undefined } : o));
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
      if (!searchQuery.trim()) return true;
      const q = searchQuery.trim().toLowerCase();
      const matchName = (o.customerName || '').toLowerCase().includes(q);
      const matchMobile = (o.customerMobile || '').toLowerCase().includes(q);
      return matchName || matchMobile;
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
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: 'var(--bg3)', border: '1px solid var(--border)', borderRadius: 8, padding: '6px 12px', flex: '1 1 180px' }}>
                <span style={{ color: 'var(--text3)' }}>⌕</span>
                <input
                  type="text"
                  placeholder="Search customer or mobile…"
                  value={searchQuery}
                  onChange={e => { setSearchQuery(e.target.value); setCurrentPage(1); }}
                  style={{ background: 'none', border: 'none', outline: 'none', fontFamily: "'DM Sans', sans-serif", fontSize: 13, color: 'var(--text)', width: '100%' }}
                />
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: 'var(--bg3)', border: '1px solid var(--border)', borderRadius: 8, padding: '6px 12px', flex: '1 1 120px' }}>
                <span style={{ color: 'var(--text3)' }}>⌕</span>
                <input
                  type="text"
                  placeholder="Filter size…"
                  value={sizeFilter}
                  onChange={e => { setSizeFilter(e.target.value); setCurrentPage(1); }}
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
                          <div key={idx}>• {item.productName} {[item.color, item.size].filter(Boolean).length > 0 ? `(${[item.color, item.size].filter(Boolean).join(' · ')})` : ''} (x{item.qty})</div>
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
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <Pill variant={order.status === 'Paid' ? 'ok' : 'out'}>{order.status}</Pill>
                      {order.status === 'Paid' && order.paymentMethod && (
                        <span style={{
                          fontSize: 11,
                          padding: '2px 8px',
                          borderRadius: 9999,
                          fontWeight: 600,
                          background: order.paymentMethod === 'UPI' ? 'var(--primary-dim)' : 'var(--bg3)',
                          color: order.paymentMethod === 'UPI' ? 'var(--primary)' : 'var(--text2)',
                          border: '1px solid var(--border)',
                        }}>
                          {order.paymentMethod}
                        </span>
                      )}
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
            <div style={{ fontSize: 15, color: 'var(--text2)', marginBottom: confirmDialog.type === 'Paid' ? 20 : 32, lineHeight: 1.5 }}>
              {confirmDialog.type === 'Paid' 
                ? 'Select the payment method used and confirm marking this order as Paid.'
                : 'Are you sure you want to mark this order as Unpaid? This indicates payment has not been received.'}
            </div>

            {confirmDialog.type === 'Paid' && (
              <div style={{ marginBottom: 24, textAlign: 'left' }}>
                <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text2)', marginBottom: 8, textTransform: 'uppercase', letterSpacing: 0.5 }}>
                  Payment Method
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                  {(['Cash', 'UPI'] as const).map(method => (
                    <button
                      key={method}
                      type="button"
                      onClick={() => setPaymentMethod(method)}
                      style={{
                        padding: '10px 14px',
                        borderRadius: 10,
                        fontSize: 14,
                        fontWeight: 600,
                        cursor: 'pointer',
                        border: paymentMethod === method ? '2px solid var(--primary)' : '1px solid var(--border)',
                        background: paymentMethod === method ? 'var(--primary-dim)' : 'var(--bg3)',
                        color: paymentMethod === method ? 'var(--primary)' : 'var(--text2)',
                        transition: 'all 0.15s',
                      }}
                    >
                      {method === 'Cash' ? '💵 Cash' : '📱 UPI'}
                    </button>
                  ))}
                </div>
              </div>
            )}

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
                  if (confirmDialog.type === 'Paid') handleMarkPaid(confirmDialog.id, paymentMethod);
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
            
            <TaxInvoicePreview
              invoiceNumber={selectedBill._id.slice(-6).toUpperCase()}
              invoiceDate={selectedBill.time}
              customerName={selectedBill.customerName}
              customerMobile={selectedBill.customerMobile}
              customerGst={selectedBill.customerGst}
              items={
                selectedBill.items && selectedBill.items.length > 0
                  ? selectedBill.items.map(item => ({
                      productName: item.productName,
                      size: item.size,
                      color: item.color || products.find(p => (item.productId && p.id === item.productId) || p.name === item.productName)?.color || '',
                      hsn: products.find(p => (item.productId && p.id === item.productId) || p.name === item.productName)?.hsn || '-',
                      qty: item.qty,
                      rate: item.price,
                      amount: item.total,
                    }))
                  : [{
                      productName: selectedBill.productName,
                      size: selectedBill.size,
                      color: selectedBill.color || products.find(p => (selectedBill.productId && p.id === selectedBill.productId) || p.name === selectedBill.productName)?.color || '',
                      hsn: products.find(p => (selectedBill.productId && p.id === selectedBill.productId) || p.name === selectedBill.productName)?.hsn || '-',
                      qty: selectedBill.qty,
                      rate: selectedBill.price,
                      amount: selectedBill.totalAmount - (selectedBill.taxAmount || 0),
                    }]
              }
              taxAmount={selectedBill.taxAmount}
              isPaid={selectedBill.status === 'Paid'}
            />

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
