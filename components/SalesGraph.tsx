'use client';

import { useState, useEffect, useMemo } from 'react';
import { Card, CardHead, CardBody } from '@/components/ui';

type TimeRange = 'today' | 'week' | 'month' | 'year';

interface OrderSummary {
  _id: string;
  totalAmount: number;
  time: string;
  status?: string;
}

interface ChartBucket {
  label: string;
  value: number;
  count: number;
}

export function SalesGraph() {
  const [range, setRange] = useState<TimeRange>('today');
  const [orders, setOrders] = useState<OrderSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    async function fetchOrders() {
      try {
        const res = await fetch('/api/orders');
        if (res.ok && active) {
          const data = await res.json();
          setOrders(Array.isArray(data) ? data : []);
        }
      } catch (e) {
        console.error('SalesGraph fetch error:', e);
      } finally {
        if (active) setLoading(false);
      }
    }
    fetchOrders();
    return () => { active = false; };
  }, []);

  const { buckets, totalPeriodSales } = useMemo(() => {
    const now = new Date();
    const list: ChartBucket[] = [];
    let total = 0;

    if (range === 'today') {
      const slots = [
        { label: '6-10am', start: 6, end: 10 },
        { label: '10-1pm', start: 10, end: 13 },
        { label: '1-4pm', start: 13, end: 16 },
        { label: '4-7pm', start: 16, end: 19 },
        { label: '7-11pm', start: 19, end: 24 },
      ];
      slots.forEach(s => list.push({ label: s.label, value: 0, count: 0 }));

      const todayStr = now.toDateString();
      orders.forEach(o => {
        const d = new Date(o.time);
        if (d.toDateString() === todayStr) {
          const hr = d.getHours();
          const amt = Number(o.totalAmount || 0);
          total += amt;
          const idx = slots.findIndex(s => hr >= s.start && hr < s.end);
          if (idx >= 0) {
            list[idx].value += amt;
            list[idx].count += 1;
          }
        }
      });
    } else if (range === 'week') {
      const days: string[] = [];
      for (let i = 6; i >= 0; i--) {
        const d = new Date(now);
        d.setDate(now.getDate() - i);
        const key = d.toDateString();
        days.push(key);
        list.push({
          label: d.toLocaleDateString('en-IN', { weekday: 'short' }),
          value: 0,
          count: 0,
        });
      }
      orders.forEach(o => {
        const d = new Date(o.time);
        const idx = days.indexOf(d.toDateString());
        if (idx >= 0) {
          const amt = Number(o.totalAmount || 0);
          total += amt;
          list[idx].value += amt;
          list[idx].count += 1;
        }
      });
    } else if (range === 'month') {
      for (let w = 1; w <= 5; w++) {
        list.push({ label: `Week ${w}`, value: 0, count: 0 });
      }
      const curMonth = now.getMonth();
      const curYear = now.getFullYear();
      orders.forEach(o => {
        const d = new Date(o.time);
        if (d.getMonth() === curMonth && d.getFullYear() === curYear) {
          const weekIdx = Math.min(4, Math.floor((d.getDate() - 1) / 7));
          const amt = Number(o.totalAmount || 0);
          total += amt;
          list[weekIdx].value += amt;
          list[weekIdx].count += 1;
        }
      });
    } else {
      const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      months.forEach(m => list.push({ label: m, value: 0, count: 0 }));
      const curYear = now.getFullYear();
      orders.forEach(o => {
        const d = new Date(o.time);
        if (d.getFullYear() === curYear) {
          const amt = Number(o.totalAmount || 0);
          total += amt;
          const mIdx = d.getMonth();
          list[mIdx].value += amt;
          list[mIdx].count += 1;
        }
      });
    }

    return { buckets: list, totalPeriodSales: total };
  }, [orders, range]);

  const maxVal = Math.max(...buckets.map(b => b.value), 1);

  const rangeTabs: { key: TimeRange; label: string }[] = [
    { key: 'today', label: 'Today' },
    { key: 'week', label: 'This Week' },
    { key: 'month', label: 'This Month' },
    { key: 'year', label: 'This Year' },
  ];

  return (
    <Card style={{ flex: 1, display: 'flex', flexDirection: 'column', height: '100%' }}>
      <CardHead
        title="Graph of Sales"
        right={
          <div style={{ display: 'flex', gap: 4, background: 'var(--bg3)', padding: 4, borderRadius: 8, border: '1px solid var(--border)', flexWrap: 'wrap' }}>
            {rangeTabs.map(t => (
              <button
                key={t.key}
                type="button"
                onClick={() => setRange(t.key)}
                style={{
                  padding: '4px 10px',
                  fontSize: 12,
                  fontWeight: range === t.key ? 600 : 400,
                  borderRadius: 6,
                  border: 'none',
                  cursor: 'pointer',
                  background: range === t.key ? 'var(--primary)' : 'transparent',
                  color: range === t.key ? '#fff' : 'var(--text2)',
                  transition: 'all 0.18s',
                }}
              >
                {t.label}
              </button>
            ))}
          </div>
        }
      />
      <CardBody style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
        <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 12 }}>
          <div>
            <div style={{ fontSize: 12, color: 'var(--text3)', textTransform: 'uppercase', letterSpacing: 1 }}>
              {rangeTabs.find(t => t.key === range)?.label} Sales
            </div>
            <div style={{ fontSize: 28, fontWeight: 700, fontFamily: "'DM Mono', monospace", color: 'var(--text)', marginTop: 2 }}>
              ₹{totalPeriodSales.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
            </div>
          </div>
        </div>

        {loading ? (
          <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: 240, color: 'var(--text3)', fontSize: 13 }}>
            Loading sales data...
          </div>
        ) : (
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'flex-end' }}>
            <div style={{
              flex: 1,
              display: 'flex',
              alignItems: 'flex-end',
              justifyContent: 'space-between',
              gap: buckets.length > 8 ? 6 : 12,
              minHeight: 300,
              paddingTop: 24,
              paddingBottom: 0,
              borderBottom: '1px solid var(--border)',
              position: 'relative',
            }}>
              {buckets.map((b, i) => {
                const heightPct = b.value > 0 ? Math.max(8, Math.round((b.value / maxVal) * 100)) : 2;
                const isHovered = hoveredIdx === i;
                return (
                  <div
                    key={b.label}
                    onMouseEnter={() => setHoveredIdx(i)}
                    onMouseLeave={() => setHoveredIdx(null)}
                    style={{
                      flex: 1,
                      height: '100%',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'flex-end',
                      position: 'relative',
                      cursor: 'pointer',
                    }}
                  >
                    {isHovered && (
                      <div style={{
                        position: 'absolute',
                        top: -24,
                        background: 'var(--text)',
                        color: 'var(--bg)',
                        fontSize: 11,
                        fontWeight: 500,
                        padding: '4px 8px',
                        borderRadius: 6,
                        whiteSpace: 'nowrap',
                        zIndex: 10,
                        pointerEvents: 'none',
                        boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
                      }}>
                        ₹{b.value.toLocaleString('en-IN', { maximumFractionDigits: 0 })} ({b.count})
                      </div>
                    )}
                    <div style={{
                      width: '100%',
                      maxWidth: 42,
                      height: `${heightPct}%`,
                      borderRadius: '6px 6px 0 0',
                      background: b.value > 0
                        ? (isHovered ? 'var(--primary-light)' : 'linear-gradient(180deg, var(--primary-light), var(--primary))')
                        : 'var(--bg4)',
                      transition: 'height 0.35s ease, background 0.18s ease',
                      opacity: b.value > 0 ? 1 : 0.45,
                    }} />
                  </div>
                );
              })}
            </div>

            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              gap: buckets.length > 8 ? 6 : 12,
              paddingTop: 8,
            }}>
              {buckets.map(b => (
                <div key={b.label} style={{
                  flex: 1,
                  textAlign: 'center',
                  fontSize: 12,
                  fontWeight: 500,
                  color: 'var(--text2)',
                  fontFamily: "'DM Mono', monospace",
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}>
                  {b.label}
                </div>
              ))}
            </div>
          </div>
        )}
      </CardBody>
    </Card>
  );
}
