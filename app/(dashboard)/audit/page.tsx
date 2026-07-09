'use client';

import { useStore } from '@/context/StoreContext';
import {
  PageHeader, Button, Card, CardHead, CardBody,
  NotifItem, Table, Pill, EmptyState, GoldLine,
  tdStyle, tdMonoStyle,
} from '@/components/ui';

export default function AuditPage() {
  const { products, lowProducts, lowThresh, showToast } = useStore();

  const totalSold   = products.reduce((a, p) => a + p.outscans, 0);
  const totalRemain = products.reduce((a, p) => a + p.inscans, 0);

  const stockStatus = (p: { inscans: number }) => {
    if (p.inscans === 0) return <Pill variant="out">Out</Pill>;
    if (p.inscans <= lowThresh) return <Pill variant="low">Low</Pill>;
    return <Pill variant="ok">OK</Pill>;
  };

  const discrepancies = products.filter(p => p.inscans > p.qty);

  const runAudit = async () => {
    const payload = {
      totalSKUs: products.length,
      totalRemaining: totalRemain,
      totalSold,
      lowStockCount: lowProducts.length,
      discrepancies: discrepancies.map(p => ({
        productId: p.id,
        productName: p.name,
        inScans: p.inscans,
        outScans: p.outscans,
        remaining: p.inscans,
        missing: p.inscans - p.qty
      }))
    };

    try {
      const res = await fetch('/api/audit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        showToast('Monthly audit complete and logged successfully!', 'success');
      } else {
        showToast('Failed to log audit to database', 'error');
      }
    } catch (e) {
      showToast('An error occurred during audit', 'error');
    }
  };

  return (
    <div className="animate-fade-up">
      <PageHeader
        title="Audit Logs"
        subtitle="End-of-month inventory reconciliation · Low-stock alerts"
        action={<Button variant="gold" onClick={runAudit}>⊞ Run Monthly Audit</Button>}
      />

      {/* Audit Stats */}
      <div className="stats-grid">
        {[
          { val: products.length, lbl: 'Total SKUs',         col: 'var(--text)' },
          { val: totalSold,       lbl: 'Units Sold',          col: 'var(--gold-light)' },
          { val: totalRemain,     lbl: 'Remaining Stock',     col: 'var(--green)' },
          { val: lowProducts.length, lbl: 'Low-stock Alerts', col: 'var(--red)' },
        ].map((s, i) => (
          <div key={i} style={{ background: 'var(--bg3)', borderRadius: 'var(--radius)', border: '1px solid var(--border)', padding: '16px 18px' }}>
            <div style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 32, letterSpacing: 1, color: s.col }}>{s.val}</div>
            <div style={{ fontSize: 11, color: 'var(--text3)', textTransform: 'uppercase', letterSpacing: 0.8, marginTop: 2 }}>{s.lbl}</div>
          </div>
        ))}
      </div>

      {/* Notifications + Audit table */}
      <div className="two-col-grid">
        <Card>
          <CardHead title="⚠ Low-stock Notifications" />
          <CardBody>
            {lowProducts.length === 0
              ? <EmptyState icon="✓" message="No low-stock alerts. Great job!" />
              : lowProducts.map(p => <NotifItem key={p.id} name={p.name} qty={p.inscans} lowThresh={lowThresh} />)
            }
          </CardBody>
        </Card>

        <Card>
          <CardHead title="Inventory Audit — Remaining vs Sold" />
          <CardBody style={{ padding: 0, paddingTop: 4 }}>
            <Table headers={['Product', 'Remaining', 'Sold', 'Status']}>
              {products.map(p => (
                <tr key={p.id}>
                  <td style={{ ...tdStyle, fontSize: 12.5, fontWeight: 500 }}>{p.name}</td>
                  <td style={tdMonoStyle}>{p.inscans}</td>
                  <td style={tdMonoStyle}>{p.outscans}</td>
                  <td style={tdStyle}>{stockStatus(p)}</td>
                </tr>
              ))}
            </Table>
          </CardBody>
        </Card>
      </div>

      <GoldLine />

      {/* Discrepancies */}
      <Card>
        <CardHead title="⚑ Missed Out-Scan Discrepancies" />
        <CardBody>
          <div style={{ fontSize: 12.5, color: 'var(--text3)', marginBottom: 14 }}>
            Products with more in-scans than tracked out-scans — possible missed billing.
          </div>
          {discrepancies.length === 0
            ? <EmptyState icon="✓" message="No discrepancies found — inventory is clean" />
            : (
              <Table headers={['Product', 'In-scanned', 'Out-scanned', 'Remaining', 'Discrepancy']}>
                {discrepancies.map(p => (
                  <tr key={p.id}>
                    <td style={{ ...tdStyle, fontWeight: 500 }}>{p.name}</td>
                    <td style={tdMonoStyle}>{p.inscans + p.outscans}</td>
                    <td style={tdMonoStyle}>{p.outscans}</td>
                    <td style={tdMonoStyle}>{p.inscans}</td>
                    <td style={tdStyle}><Pill variant="low">−{p.inscans - p.qty} missing</Pill></td>
                  </tr>
                ))}
              </Table>
            )
          }
        </CardBody>
      </Card>
    </div>
  );
}
