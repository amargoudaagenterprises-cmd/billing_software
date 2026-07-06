'use client';

import { useState, useEffect } from 'react';
import { PageHeader, Card, CardBody, Table, Pill, EmptyState, tdStyle, tdMonoStyle } from '@/components/ui';

interface Order {
  _id: string;
  customerName: string;
  customerMobile: string;
  productName: string;
  qty: number;
  price: number;
  totalAmount: number;
  status: string;
  time: string;
}

export default function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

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
            <Table headers={['Date', 'Customer', 'Product', 'Qty', 'Total', 'Status']}>
              {orders.map(order => (
                <tr key={order._id}>
                  <td style={tdMonoStyle}>{new Date(order.time).toLocaleString('en-IN', { dateStyle: 'short', timeStyle: 'short' })}</td>
                  <td style={tdStyle}>
                    <div style={{ fontWeight: 500 }}>{order.customerName}</div>
                    {order.customerMobile && <div style={{ fontSize: 11, color: 'var(--text3)' }}>{order.customerMobile}</div>}
                  </td>
                  <td style={tdStyle}>{order.productName}</td>
                  <td style={tdMonoStyle}>{order.qty}</td>
                  <td style={tdMonoStyle}>
                    <span style={{ color: 'var(--gold)' }}>₹{order.totalAmount.toLocaleString('en-IN')}</span>
                  </td>
                  <td style={tdStyle}>
                    <Pill variant="ok">{order.status}</Pill>
                  </td>
                </tr>
              ))}
            </Table>
          )}
        </CardBody>
      </Card>
    </div>
  );
}
