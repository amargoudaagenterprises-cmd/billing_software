'use client';

import { useStore } from '@/context/StoreContext';
import { StatCard, Card, CardHead, CardBody, NotifItem, Table, Pill, EmptyState, PageHeader, Button, tdStyle, tdMonoStyle } from '@/components/ui';
import Link from 'next/link';
import { Package, IndianRupee, AlertTriangle, TrendingUp, Box, ArrowDownToLine, ArrowUpFromLine, FileWarning, CheckCircle } from 'lucide-react';

export default function DashboardPage() {
  const { products, scanLog, lowProducts, lowThresh } = useStore();
  const totalSold = products.reduce((a, p) => a + p.outscans, 0);
  const totalRevenue = products.reduce((a, p) => a + (p.outscans * p.price), 0);
  const totalStock = products.reduce((a, p) => a + p.inscans, 0);
  const totalValue = products.reduce((a, p) => a + (p.inscans * p.price), 0);
  const lowCount = products.filter(p => p.inscans > 0 && p.inscans <= lowThresh).length;
  const outCount = products.filter(p => p.inscans === 0).length;

  return (
    <div className="animate-fade-up">
      <PageHeader title="Dashboard" subtitle="Live overview of your Asian Paints inventory — AG Enterprises" />

      <div className="stats-grid">
        <StatCard icon={<Box size={22} />} value={products.length} label="Total SKUs" trend="Product variations" />
        <StatCard icon={<Package size={22} />} value={totalStock.toLocaleString('en-IN')} label="Total Stock" trend="Physical units" accentColor="var(--text2)" />
        <StatCard icon={<IndianRupee size={22} />} value={`₹${(totalValue / 1000).toFixed(1)}k`} label="Inventory Value" trend="Capital in stock" accentColor="var(--gold-light)" />
        <StatCard icon={<AlertTriangle size={22} />} value={lowCount + outCount} label="Low / Out" trend={`${outCount} completely out`} accentColor="var(--red)" valueColor="var(--red)" />
        <StatCard icon={<TrendingUp size={22} />} value={totalSold} label="Units Sold" trend="Total dispatched" accentColor="var(--text2)" />
        <StatCard icon={<IndianRupee size={22} />} value={`₹${totalRevenue.toLocaleString('en-IN')}`} label="Total Revenue" trend="Generated income" accentColor="var(--green)" valueColor="var(--green)" />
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
                    <td style={tdMonoStyle}>{s.time.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}</td>
                  </tr>
                ))}
              </Table>
            }
          </CardBody>
        </Card>
      </div>

      <div className="four-col-grid">
        {[
          { href: '/products', icon: <Box size={24} />, label: 'Add Products', desc: 'Add new SKUs and generate QR codes', color: 'var(--gold)' },
          { href: '/in-scan', icon: <ArrowDownToLine size={24} />, label: 'In-Scan', desc: 'Stock-in products into inventory', color: 'var(--blue)' },
          { href: '/out-scan', icon: <ArrowUpFromLine size={24} />, label: 'Out-Scan', desc: 'Out-scan and generate bills', color: 'var(--green)' },
          { href: '/audit', icon: <FileWarning size={24} />, label: 'Run Audit', desc: 'End-of-month inventory reconciliation', color: 'var(--amber)' },
        ].map((a, i) => (
          <Link key={i} href={a.href} style={{ textDecoration: 'none' }}>
            <div style={{ background: 'var(--bg2)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', padding: '20px 22px', cursor: 'pointer', transition: 'border-color 0.2s' }}
              onMouseEnter={e => (e.currentTarget.style.borderColor = a.color)}
              onMouseLeave={e => (e.currentTarget.style.borderColor = 'var(--border)')}>
              <div style={{ fontSize: 24, marginBottom: 10, color: a.color }}>{a.icon}</div>
              <div style={{ fontWeight: 500, marginBottom: 4 }}>{a.label}</div>
              <div style={{ fontSize: 12, color: 'var(--text3)' }}>{a.desc}</div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
