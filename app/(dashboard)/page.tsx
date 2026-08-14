'use client';

import { useStore } from '@/context/StoreContext';
import { StatCard, Card, CardHead, CardBody, NotifItem, Table, Pill, EmptyState, PageHeader, Button, tdStyle, tdMonoStyle } from '@/components/ui';
import Link from 'next/link';
import { useState, useEffect } from 'react';
import { Package, IndianRupee, AlertTriangle, TrendingUp, Box, ArrowDownToLine, ArrowUpFromLine, FileWarning, CheckCircle, Tag } from 'lucide-react';
import { DateRangeFilter } from '@/components/DateRangeFilter';

export default function DashboardPage() {
  const { products, scanLog, lowProducts, lowThresh } = useStore();
  const totalSold = products.reduce((a, p) => a + p.outscans, 0);
  const totalStock = products.reduce((a, p) => a + p.inscans, 0);
  const lowCount = products.filter(p => p.inscans > 0 && p.inscans <= lowThresh).length;
  const outCount = products.filter(p => p.inscans === 0).length;

  const [pricingStats, setPricingStats] = useState({
    customerPrice: 0,
    landingPrice: 0,
    ppPrice: 0,
    mrpPrice: 0
  });
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  useEffect(() => {
    async function fetchStats() {
      try {
        let url = '/api/stats';
        const params = new URLSearchParams();
        if (startDate) params.append('startDate', startDate);
        if (endDate) params.append('endDate', endDate);
        if (params.toString()) url += `?${params.toString()}`;
        
        const res = await fetch(url);
        if (res.ok) {
          const data = await res.json();
          setPricingStats(data);
        }
      } catch (err) {
        console.error('Failed to fetch pricing stats', err);
      }
    }
    fetchStats();
  }, [startDate, endDate]);

  return (
    <div className="animate-fade-up">
      <PageHeader title="Dashboard" subtitle="Live overview of your Asian Paints inventory — AG Enterprises" />

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, flexWrap: 'wrap', gap: 12 }}>
        <h3 style={{ margin: 0, fontSize: 16, fontWeight: 600, color: 'var(--text2)' }}>Revenue by Price Category</h3>
        <DateRangeFilter 
          startDate={startDate} endDate={endDate} 
          onStartDateChange={setStartDate} onEndDateChange={setEndDate} 
        />
      </div>
      <div className="four-col-grid" style={{ marginBottom: 32 }}>
        <StatCard icon={<Tag size={22} />} value={`₹${pricingStats.customerPrice.toLocaleString('en-IN')}`} label="Customer Price Revenue" trend="Collected via Customer Price" accentColor="var(--blue)" />
        <StatCard icon={<Tag size={22} />} value={`₹${pricingStats.landingPrice.toLocaleString('en-IN')}`} label="Landing Price Revenue" trend="Collected via Landing Price" accentColor="var(--gold)" />
        <StatCard icon={<Tag size={22} />} value={`₹${pricingStats.ppPrice.toLocaleString('en-IN')}`} label="PP Price Revenue" trend="Collected via PP Price" accentColor="var(--amber)" />
        <StatCard icon={<Tag size={22} />} value={`₹${pricingStats.mrpPrice.toLocaleString('en-IN')}`} label="MRP Price Revenue" trend="Collected via MRP Price" accentColor="var(--red)" />
      </div>

      <h3 style={{ marginBottom: 16, fontSize: 16, fontWeight: 600, color: 'var(--text2)' }}>Inventory Overview</h3>
      <div className="four-col-grid" style={{ marginBottom: 32 }}>
        <StatCard icon={<Box size={22} />} value={products.length} label="Total SKUs" trend="Product variations" />
        <StatCard icon={<Package size={22} />} value={totalStock.toLocaleString('en-IN')} label="Total Stock" trend="Physical units" accentColor="var(--text2)" />
        <StatCard icon={<AlertTriangle size={22} />} value={lowCount + outCount} label="Low / Out" trend={`${outCount} completely out`} accentColor="var(--red)" valueColor="var(--red)" />
        <StatCard icon={<TrendingUp size={22} />} value={totalSold} label="Units Sold" trend="Total dispatched" accentColor="var(--text2)" />
      </div>

      <div className="two-col-grid">
        <Card>
          <CardHead title="⚠ Low Stock Alerts" right={<Link href="/audit" style={{ textDecoration: 'none' }}><Button variant="ghost" size="sm">View all →</Button></Link>} />
          <CardBody>
            {lowProducts.length === 0
              ? <EmptyState icon={<CheckCircle size={40} />} message="All products sufficiently stocked" />
              : lowProducts.slice(0, 5).map(p => <NotifItem key={p.id} name={p.name} qty={p.inscans} lowThresh={lowThresh} />)
            }
          </CardBody>
        </Card>
        <Card>
          <CardHead title="Recent Scan Activity" />
          <CardBody style={{ padding: 0 }}>
            {scanLog.length === 0
              ? <EmptyState message="No scan activity yet" />
              : <Table headers={['Product', 'Type', 'Time']}>
                {scanLog.slice(0, 7).map((s, i) => (
                  <tr key={i}>
                    <td style={{ ...tdStyle, fontSize: 12.5, maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{s.product}</td>
                    <td style={tdStyle}><Pill variant={s.type === 'in' ? 'in' : 'outscan'}>{s.type === 'in' ? 'In' : 'Out'}</Pill></td>
                    <td style={tdMonoStyle}>{new Date(s.time).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}</td>
                  </tr>
                ))}
              </Table>
            }
          </CardBody>
        </Card>
      </div>

      <h3 style={{ marginTop: 32, marginBottom: 16, fontSize: 16, fontWeight: 600, color: 'var(--text2)' }}>Quick Actions</h3>
      <div className="four-col-grid" style={{ marginBottom: 40 }}>
        {[
          { href: '/products', icon: <Box size={24} />, label: 'Add Products', desc: 'Add new SKUs and generate QR codes', color: 'var(--gold)' },
          { href: '/in-scan', icon: <ArrowDownToLine size={24} />, label: 'In-Scan', desc: 'Stock-in products into inventory', color: 'var(--blue)' },
          { href: '/out-scan', icon: <ArrowUpFromLine size={24} />, label: 'Out-Scan', desc: 'Out-scan and generate bills', color: 'var(--green)' },
          { href: '/audit', icon: <FileWarning size={24} />, label: 'Run Audit', desc: 'End-of-month inventory reconciliation', color: 'var(--amber)' },
        ].map((a, i) => (
          <Link key={i} href={a.href} style={{ textDecoration: 'none' }}>
            <div 
              style={{ 
                background: 'var(--bg2)', 
                border: '1px solid var(--border)', 
                borderRadius: 'var(--radius-lg)', 
                padding: '16px 20px', 
                cursor: 'pointer', 
                transition: 'all 0.2s',
                display: 'flex',
                alignItems: 'center',
                gap: 16,
                height: '100%'
              }}
              onMouseEnter={e => {
                e.currentTarget.style.borderColor = a.color;
                e.currentTarget.style.transform = 'translateY(-2px)';
                e.currentTarget.style.boxShadow = `0 8px 24px -8px ${a.color}40`;
              }}
              onMouseLeave={e => {
                e.currentTarget.style.borderColor = 'var(--border)';
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.boxShadow = 'none';
              }}
            >
              <div style={{ 
                display: 'flex', 
                alignItems: 'center', 
                justifyContent: 'center', 
                minWidth: 46, 
                height: 46, 
                borderRadius: 12, 
                background: `${a.color}15`, 
                color: a.color 
              }}>
                {a.icon}
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 600, color: 'var(--text)', marginBottom: 2, fontSize: 15 }}>{a.label}</div>
                <div style={{ fontSize: 13, color: 'var(--text2)', lineHeight: 1.3 }}>{a.desc}</div>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
