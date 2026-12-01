'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useStore } from '@/context/StoreContext';
import { StatCard, Card, CardHead, CardBody, NotifItem, EmptyState, PageHeader, Button } from '@/components/ui';
import { SalesGraph } from '@/components/SalesGraph';
import { Package, TrendingUp, Box, ArrowDownToLine, ArrowUpFromLine, CheckCircle, Tag, IndianRupee, Wallet } from 'lucide-react';

interface TodayStats {
  date: string;
  sales: { totalAmount: number; orderCount: number };
  payments: { totalPaid: number; cash: number; upi: number; other: number; paidCount: number };
  inscan: { totalUnits: number; scanCount: number };
  outscan: { totalUnits: number; scanCount: number };
}

export default function DashboardPage() {
  const { products, scanLog, lowProducts, lowThresh } = useStore();
  const [todayStats, setTodayStats] = useState<TodayStats | null>(null);
  const [loadingToday, setLoadingToday] = useState(true);

  useEffect(() => {
    let active = true;
    async function fetchTodayStats() {
      try {
        const res = await fetch('/api/stats/today');
        if (res.ok && active) {
          setTodayStats(await res.json());
        }
      } catch (e) {
        console.error('Failed to fetch today stats:', e);
      } finally {
        if (active) setLoadingToday(false);
      }
    }
    fetchTodayStats();
    return () => { active = false; };
  }, [scanLog]);

  const totalSold = useMemo(
    () => products.reduce((a, p) => a + (p.outscans || 0), 0),
    [products]
  );

  const totalStock = useMemo(
    () => products.reduce((a, p) => a + (p.inscans || 0), 0),
    [products]
  );

  // Fallback local calculation while /api/stats/today loads
  const { localInscanUnits, localInscanCount, localOutscanUnits, localOutscanCount } = useMemo(() => {
    const todayStr = new Date().toDateString();
    const todayLogs = scanLog.filter(s => new Date(s.time).toDateString() === todayStr);
    const inScans = todayLogs.filter(s => s.type === 'in');
    const outScans = todayLogs.filter(s => s.type === 'out');
    return {
      localInscanUnits: inScans.reduce((sum, s) => sum + (s.qty || 0), 0),
      localInscanCount: inScans.length,
      localOutscanUnits: outScans.reduce((sum, s) => sum + (s.qty || 0), 0),
      localOutscanCount: outScans.length,
    };
  }, [scanLog]);

  const inscanUnits = todayStats ? todayStats.inscan.totalUnits : localInscanUnits;
  const inscanCount = todayStats ? todayStats.inscan.scanCount : localInscanCount;
  const outscanUnits = todayStats ? todayStats.outscan.totalUnits : localOutscanUnits;
  const outscanCount = todayStats ? todayStats.outscan.scanCount : localOutscanCount;

  // Total inventory value across all products per pricing tier (with safe 2-decimal rounding)
  const productTotals = useMemo(() => {
    let lp = 0;
    let cp = 0;
    let pp = 0;
    let mrp = 0;

    for (const p of products) {
      const stock = p.inscans || 0;
      lp += stock * (p.landingPrice || 0);
      cp += stock * (p.customerPrice || 0);
      pp += stock * (p.ppPrice || 0);
      mrp += stock * (p.mrpPrice || 0);
    }

    return {
      lp: Number(lp.toFixed(2)),
      cp: Number(cp.toFixed(2)),
      pp: Number(pp.toFixed(2)),
      mrp: Number(mrp.toFixed(2)),
    };
  }, [products]);

  const todayFormatted = new Date().toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  return (
    <div className="animate-fade-up">
      <PageHeader title="Dashboard" subtitle="Live overview of your Asian Paints inventory — AG Enterprises" />

      {/* Top Row: Sales Graph (Left) + Today's Activity & Low Stock (Right Stacked) */}
      <div className="dashboard-top-grid" style={{ marginBottom: 24 }}>
        <div style={{ minWidth: 0, height: '100%', display: 'flex', flexDirection: 'column' }}>
          <SalesGraph />
        </div>

        <div style={{ minWidth: 0, display: 'flex', flexDirection: 'column', gap: 20 }}>
          {/* Today's Activity (4 Daily Sections) */}
          <Card style={{ display: 'flex', flexDirection: 'column' }}>
            <CardHead
              title="Today's Activity"
              right={
                <span style={{ fontSize: 11.5, color: 'var(--text3)', fontFamily: "'DM Mono', monospace" }}>
                  {todayFormatted}
                </span>
              }
            />
            <CardBody style={{ paddingTop: 14 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                {/* 1. About Sales */}
                <div style={{
                  padding: '12px 14px',
                  borderRadius: 12,
                  background: 'var(--bg3)',
                  border: '1px solid var(--border)',
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11.5, fontWeight: 600, color: 'var(--text2)', marginBottom: 6 }}>
                    <IndianRupee size={14} style={{ color: 'var(--primary)' }} />
                    <span>About Sales</span>
                  </div>
                  <div style={{ fontSize: 20, fontWeight: 700, fontFamily: "'DM Mono', monospace", color: 'var(--text)' }}>
                    {loadingToday && !todayStats ? '—' : `₹${(todayStats?.sales.totalAmount || 0).toLocaleString('en-IN')}`}
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--text3)', marginTop: 3 }}>
                    {todayStats?.sales.orderCount || 0} {(todayStats?.sales.orderCount || 0) === 1 ? 'order' : 'orders'} today
                  </div>
                </div>

                {/* 2. Cash & UPI */}
                <div style={{
                  padding: '12px 14px',
                  borderRadius: 12,
                  background: 'var(--bg3)',
                  border: '1px solid var(--border)',
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11.5, fontWeight: 600, color: 'var(--text2)', marginBottom: 6 }}>
                    <Wallet size={14} style={{ color: 'var(--green)' }} />
                    <span>Cash & UPI Paid</span>
                  </div>
                  <div style={{ fontSize: 20, fontWeight: 700, fontFamily: "'DM Mono', monospace", color: 'var(--green)' }}>
                    {loadingToday && !todayStats ? '—' : `₹${(todayStats?.payments.totalPaid || 0).toLocaleString('en-IN')}`}
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--text2)', marginTop: 3, display: 'flex', gap: 8, flexWrap: 'wrap', fontFamily: "'DM Mono', monospace" }}>
                    <span>Cash: ₹{(todayStats?.payments.cash || 0).toLocaleString('en-IN')}</span>
                    <span>UPI: ₹{(todayStats?.payments.upi || 0).toLocaleString('en-IN')}</span>
                    {(todayStats?.payments.other || 0) > 0 && (
                      <span>Other: ₹{todayStats!.payments.other.toLocaleString('en-IN')}</span>
                    )}
                  </div>
                </div>

                {/* 3. Today Inscan */}
                <div style={{
                  padding: '12px 14px',
                  borderRadius: 12,
                  background: 'var(--bg3)',
                  border: '1px solid var(--border)',
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11.5, fontWeight: 600, color: 'var(--text2)', marginBottom: 6 }}>
                    <ArrowDownToLine size={14} style={{ color: 'var(--blue, var(--primary))' }} />
                    <span>Today Inscan</span>
                  </div>
                  <div style={{ fontSize: 20, fontWeight: 700, fontFamily: "'DM Mono', monospace", color: 'var(--text)' }}>
                    {inscanUnits.toLocaleString('en-IN')}
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--text3)', marginTop: 3 }}>
                    {inscanCount} in-scan {inscanCount === 1 ? 'entry' : 'entries'}
                  </div>
                </div>

                {/* 4. Today Outscan */}
                <div style={{
                  padding: '12px 14px',
                  borderRadius: 12,
                  background: 'var(--bg3)',
                  border: '1px solid var(--border)',
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11.5, fontWeight: 600, color: 'var(--text2)', marginBottom: 6 }}>
                    <ArrowUpFromLine size={14} style={{ color: 'var(--amber)' }} />
                    <span>Today Outscan</span>
                  </div>
                  <div style={{ fontSize: 20, fontWeight: 700, fontFamily: "'DM Mono', monospace", color: 'var(--text)' }}>
                    {outscanUnits.toLocaleString('en-IN')}
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--text3)', marginTop: 3 }}>
                    {outscanCount} out-scan {outscanCount === 1 ? 'entry' : 'entries'}
                  </div>
                </div>
              </div>
            </CardBody>
          </Card>

          {/* Low Stock */}
          <Card style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
            <CardHead
              title="LOW STOCK"
              right={
                <Link href="/audit" style={{ textDecoration: 'none' }}>
                  <Button variant="ghost" size="sm">View all →</Button>
                </Link>
              }
            />
            <CardBody style={{ flex: 1 }}>
              {lowProducts.length === 0 ? (
                <EmptyState icon={<CheckCircle size={36} />} message="All products sufficiently stocked" />
              ) : (
                lowProducts.slice(0, 2).map(p => (
                  <NotifItem key={p.id} name={p.name} qty={p.inscans} lowThresh={lowThresh} />
                ))
              )}
            </CardBody>
          </Card>
        </div>
      </div>

      {/* Middle Row: Total Product, Total Stock, Today In Scan Product, Units Sold */}
      <div className="four-col-grid" style={{ marginBottom: 20 }}>
        <StatCard
          icon={<Box size={22} />}
          value={products.length.toLocaleString('en-IN')}
          label="Total Product"
          trend="Total SKUs in catalog"
        />
        <StatCard
          icon={<Package size={22} />}
          value={totalStock.toLocaleString('en-IN')}
          label="Total Stock"
          trend="Physical units in stock"
          accentColor="var(--blue)"
        />
        <StatCard
          icon={<ArrowDownToLine size={22} />}
          value={inscanUnits.toLocaleString('en-IN')}
          label="Today In Scan Product"
          trend={`${inscanCount} in-scan ${inscanCount === 1 ? 'entry' : 'entries'} today`}
          accentColor="var(--green)"
        />
        <StatCard
          icon={<TrendingUp size={22} />}
          value={totalSold.toLocaleString('en-IN')}
          label="Units Sold"
          trend="Total units dispatched"
          accentColor="var(--amber)"
        />
      </div>

      {/* Bottom Row: LP, CP, PP, MRP Totals */}
      <div className="four-col-grid" style={{ marginBottom: 32 }}>
        <StatCard
          icon={<Tag size={22} />}
          value={`₹${productTotals.lp.toLocaleString('en-IN')}`}
          label="LP (Landing Price)"
          trend="Total stock value at LP"
          accentColor="var(--gold)"
        />
        <StatCard
          icon={<Tag size={22} />}
          value={`₹${productTotals.cp.toLocaleString('en-IN')}`}
          label="CP (Customer Price)"
          trend="Total stock value at CP"
          accentColor="var(--blue)"
        />
        <StatCard
          icon={<Tag size={22} />}
          value={`₹${productTotals.pp.toLocaleString('en-IN')}`}
          label="PP (PP Price)"
          trend="Total stock value at PP"
          accentColor="var(--amber)"
        />
        <StatCard
          icon={<Tag size={22} />}
          value={`₹${productTotals.mrp.toLocaleString('en-IN')}`}
          label="MRP (MRP Price)"
          trend="Total stock value at MRP"
          accentColor="var(--red)"
        />
      </div>
    </div>
  );
}
