'use client';

import { useState, useEffect } from 'react';
import { PageHeader, Card, CardBody, Table, Pill, EmptyState, tdStyle, tdMonoStyle, Pagination, Button } from '@/components/ui';
import { useStore } from '@/context/StoreContext';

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
}

export default function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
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

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this order? This will restore the stock for this product.')) return;
    
    try {
      const res = await fetch(`/api/orders/${id}`, {
        method: 'DELETE'
      });
      if (res.ok) {
        const data = await res.json();
        setOrders(prev => prev.filter(o => o._id !== id));
        if (data.product) setProductLocally(data.product);
        if (data.log) addScanLogLocally(data.log);
        showToast('Order deleted and stock restored!', 'success');
      } else {
        showToast('Failed to delete order', 'error');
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
                  <td style={tdStyle}>{order.productName}</td>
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
                      {order.status === 'Unpaid' && !order.isMonthlyPurchase && (
                        <Button variant="green" size="sm" onClick={() => handleMarkPaid(order._id)}>
                          Mark Paid
                        </Button>
                      )}
                      {!order.isMonthlyPurchase && (
                        <div title="Delete Order" style={{ marginLeft: 'auto' }}>
                          <Button variant="red" size="sm" onClick={() => handleDelete(order._id)} style={{ padding: '0 8px', minWidth: 'auto' }}>
                            🗑
                          </Button>
                        </div>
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
  );
}
