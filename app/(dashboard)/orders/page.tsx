'use client';

import { useState, useEffect } from 'react';
import { PageHeader, Card, CardBody, Table, Pill, EmptyState, tdStyle, tdMonoStyle, Pagination, Button } from '@/components/ui';
import { useStore } from '@/context/StoreContext';
import { Banknote, AlertTriangle } from 'lucide-react';

interface Order {
  _id: string;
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
  items?: Array<{
    productName: string;
    qty: number;
    price: number;
    total: number;
    priceType?: string;
  }>;
}

export default function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [confirmDialog, setConfirmDialog] = useState<{ id: string, type: 'Paid' | 'Unpaid' } | null>(null);
  const itemsPerPage = 30;
  const { showToast, setProductLocally, addScanLogLocally } = useStore();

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

  const totalPages = Math.ceil(orders.length / itemsPerPage);
  const paginatedOrders = orders.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  return (
    <>
      <div className="animate-fade-up">
        <PageHeader title="Orders" subtitle="Track all successful payments and completed orders" />
      
      <Card>
        <CardBody style={{ padding: 0 }}>
          {loading ? (
            <div style={{ padding: 40, textAlign: 'center', color: 'var(--text3)' }}>Loading orders...</div>
          ) : orders.length === 0 ? (
            <EmptyState message="No orders have been placed yet." icon="🧾" />
          ) : (
            <Table headers={['Date', 'Customer', 'Mobile Number', 'Product', 'Qty', 'Total', 'Status']}>
              {paginatedOrders.map(order => (
                <tr key={order._id}>
                  <td style={tdMonoStyle}>{new Date(order.time).toLocaleString('en-IN', { dateStyle: 'short', timeStyle: 'short' })}</td>
                  <td style={{...tdStyle, fontWeight: 500}}>{order.customerName}</td>
                  <td style={tdStyle}>{order.customerMobile || '-'}</td>
                  <td style={tdStyle}>
                    <div style={{ fontWeight: 500 }}>{order.productName}</div>
                    {order.items && order.items.length > 0 && (
                      <div style={{ marginTop: 4, fontSize: 12, color: 'var(--text3)' }}>
                        {order.items.map((item, idx) => (
                          <div key={idx}>• {item.productName} (x{item.qty})</div>
                        ))}
                      </div>
                    )}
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

                    </div>
                  </td>
                </tr>
              ))}
            </Table>
          )}
          {orders.length > 0 && (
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
    </>
  );
}
