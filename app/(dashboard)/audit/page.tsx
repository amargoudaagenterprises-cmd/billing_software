'use client';

import { useState, useEffect } from 'react';
import { useStore } from '@/context/StoreContext';
import {
  PageHeader, Button, Card, CardHead, CardBody,
  NotifItem, Table, Pill, EmptyState, GoldLine,
  tdStyle, tdMonoStyle, Input, Field, Pagination
} from '@/components/ui';
import { ChevronLeft, ChevronRight, Calendar } from 'lucide-react';

function CustomMonthPicker({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [isOpen, setIsOpen] = useState(false);
  const dateObj = value ? new Date(value + '-01T00:00:00') : new Date();
  const [year, setYear] = useState(dateObj.getFullYear());

  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  
  const handleSelect = (mIndex: number) => {
    const mm = String(mIndex + 1).padStart(2, '0');
    onChange(`${year}-${mm}`);
    setIsOpen(false);
  };

  const displayVal = value ? new Date(value + '-01T00:00:00').toLocaleDateString(undefined, { month: 'long', year: 'numeric' }) : 'Select Month...';

  return (
    <div style={{ position: 'relative', width: '100%', maxWidth: 300 }}>
      <div 
        onClick={() => setIsOpen(!isOpen)}
        style={{
          padding: '10px 14px', background: 'var(--bg3)', border: isOpen ? '1px solid var(--gold)' : '1px solid var(--border)',
          borderRadius: 8, color: value ? 'var(--text)' : 'var(--text3)', cursor: 'pointer',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          transition: 'all 0.2s', boxShadow: isOpen ? '0 0 0 3px rgba(212,175,55,0.1)' : 'none',
          fontSize: 14
        }}
      >
        <span style={{ fontWeight: value ? 500 : 400 }}>{displayVal}</span>
        <Calendar size={18} color="var(--text3)" />
      </div>

      {isOpen && (
        <>
          <div onClick={() => setIsOpen(false)} style={{ position: 'fixed', inset: 0, zIndex: 90 }} />
          <div style={{
            position: 'absolute', top: '100%', left: 0, marginTop: 8, width: 280,
            background: 'var(--bg2)', border: '1px solid var(--border)', borderRadius: 12,
            boxShadow: '0 10px 30px rgba(0,0,0,0.2)', zIndex: 100, overflow: 'hidden',
            animation: 'fadeUp 0.2s ease'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '14px 18px', background: 'var(--bg3)', borderBottom: '1px solid var(--border)' }}>
              <div 
                onClick={(e) => { e.stopPropagation(); setYear(y => y - 1); }} 
                style={{ cursor: 'pointer', padding: '4px 8px', color: 'var(--text2)', borderRadius: 4, background: 'var(--bg4)', display: 'flex', alignItems: 'center' }}
              >
                <ChevronLeft size={16} />
              </div>
              <div style={{ fontWeight: 600, fontSize: 15, letterSpacing: 0.5 }}>{year}</div>
              <div 
                onClick={(e) => { e.stopPropagation(); setYear(y => y + 1); }} 
                style={{ cursor: 'pointer', padding: '4px 8px', color: 'var(--text2)', borderRadius: 4, background: 'var(--bg4)', display: 'flex', alignItems: 'center' }}
              >
                <ChevronRight size={16} />
              </div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, padding: 16 }}>
              {months.map((m, i) => {
                const isSelected = value === `${year}-${String(i + 1).padStart(2, '0')}`;
                return (
                  <div 
                    key={m} 
                    onClick={() => handleSelect(i)}
                    style={{
                      padding: '10px 0', textAlign: 'center', borderRadius: 8, fontSize: 13,
                      cursor: 'pointer', transition: 'all 0.2s',
                      background: isSelected ? 'var(--gold)' : 'transparent',
                      color: isSelected ? '#fff' : 'var(--text2)',
                      fontWeight: isSelected ? 600 : 500,
                    }}
                    onMouseEnter={e => { if (!isSelected) (e.currentTarget as any).style.background = 'var(--bg3)'; }}
                    onMouseLeave={e => { if (!isSelected) (e.currentTarget as any).style.background = 'transparent'; }}
                  >
                    {m}
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export default function AuditPage() {
  const { products, lowProducts, lowThresh, showToast } = useStore();
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [auditDate, setAuditDate] = useState('');
  const [physicalCounts, setPhysicalCounts] = useState<Record<string, number>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [audits, setAudits] = useState<any[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [auditProdPage, setAuditProdPage] = useState(1);
  const [lowStockPage, setLowStockPage] = useState(1);
  const [currentModalPage, setCurrentModalPage] = useState(1);
  const modalItemsPerPage = 10;
  const auditProdPerPage = 15;
  const lowStockPerPage = 10;

  useEffect(() => {
    fetch('/api/audit')
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data)) setAudits(data);
        else if (data && data.date) setAudits([data]);
      })
      .catch(console.error);
  }, []);

  useEffect(() => {
    if (isModalOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isModalOpen]);

  const totalSold   = products.reduce((a, p) => a + p.outscans, 0);
  const totalRemain = products.reduce((a, p) => a + p.qty, 0);

  const stockStatus = (p: { qty: number }) => {
    if (p.qty === 0) return <Pill variant="out">Out</Pill>;
    if (p.qty <= lowThresh) return <Pill variant="low">Low</Pill>;
    return <Pill variant="ok">OK</Pill>;
  };

  // Legacy discrepancy calculation for display on the main page (if needed)
  const legacyDiscrepancies = products.filter(p => p.inscans > p.qty);

  const handlePhysicalCountChange = (productId: string, val: string) => {
    setPhysicalCounts(prev => ({
      ...prev,
      [productId]: val === '' ? NaN : Number(val)
    }));
  };

  const runAudit = async () => {
    if (!auditDate) {
      showToast('Please select a month for the audit', 'error');
      return;
    }

    setIsSubmitting(true);

    const discrepanciesToLog = products.map(p => {
      const expected = p.qty;
      const actual = isNaN(physicalCounts[p.id]) || physicalCounts[p.id] === undefined ? expected : physicalCounts[p.id];
      const missing = expected - actual;

      return {
        productId: p.id,
        productName: p.name,
        inScans: expected,
        outScans: p.outscans,
        remaining: actual, // This is the physical count entered
        missing: missing
      };
    }); // Log all products evaluated during the audit

    const newTotalRemaining = products.reduce((sum, p) => {
      const actual = isNaN(physicalCounts[p.id]) || physicalCounts[p.id] === undefined ? p.qty : physicalCounts[p.id];
      return sum + actual;
    }, 0);

    const payload = {
      date: auditDate,
      totalSKUs: products.length,
      totalRemaining: newTotalRemaining,
      totalSold,
      lowStockCount: lowProducts.length,
      discrepancies: discrepanciesToLog
    };

    try {
      const res = await fetch('/api/audit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        showToast('Monthly audit complete and logged successfully!', 'success');
        setIsModalOpen(false);
        setPhysicalCounts({});
        setAuditDate('');
        setTimeout(() => window.location.reload(), 1500); // Reload to fetch updated products
      } else {
        showToast('Failed to log audit to database', 'error');
      }
    } catch (e) {
      showToast('An error occurred during audit', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <div className="animate-fade-up">
        <PageHeader
        title="Audit Logs"
        subtitle="End-of-month inventory reconciliation · Low-stock alerts"
        action={<Button variant="gold" onClick={() => setIsModalOpen(true)}>⊞ Run Monthly Audit</Button>}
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
            {lowProducts.length === 0 ? (
              <EmptyState icon="✓" message="No low-stock alerts. Great job!" />
            ) : (
              <>
                {lowProducts
                  .slice((lowStockPage - 1) * lowStockPerPage, lowStockPage * lowStockPerPage)
                  .map(p => <NotifItem key={p.id} name={p.name} qty={p.qty} lowThresh={lowThresh} />)}
                {Math.ceil(lowProducts.length / lowStockPerPage) > 1 && (
                  <Pagination
                    currentPage={lowStockPage}
                    totalPages={Math.ceil(lowProducts.length / lowStockPerPage)}
                    onPageChange={setLowStockPage}
                  />
                )}
              </>
            )}
          </CardBody>
        </Card>

        <Card>
          <CardHead title="Inventory Audit — Remaining vs Sold" />
          <CardBody style={{ padding: 0, paddingTop: 4 }}>
            {products.length === 0 ? (
              <EmptyState message="No products found" />
            ) : (
              <>
                <Table headers={['Product', 'Remaining', 'Sold', 'Status']}>
                  {products
                    .slice((auditProdPage - 1) * auditProdPerPage, auditProdPage * auditProdPerPage)
                    .map(p => (
                      <tr key={p.id}>
                        <td style={{ ...tdStyle, fontSize: 12.5, fontWeight: 500 }}>{p.name}</td>
                        <td style={tdMonoStyle}>{p.qty}</td>
                        <td style={tdMonoStyle}>{p.outscans}</td>
                        <td style={tdStyle}>{stockStatus(p)}</td>
                      </tr>
                    ))}
                </Table>
                {Math.ceil(products.length / auditProdPerPage) > 1 && (
                  <Pagination
                    currentPage={auditProdPage}
                    totalPages={Math.ceil(products.length / auditProdPerPage)}
                    onPageChange={setAuditProdPage}
                  />
                )}
              </>
            )}
          </CardBody>
        </Card>
      </div>

      <GoldLine />

      {/* All Audit Discrepancies */}
      <Card>
        <CardHead title="⚑ Physical Audit Records" />
        <CardBody>
          <div style={{ fontSize: 12.5, color: 'var(--text3)', marginBottom: 14 }}>
            All product counts logged during physical audits across all months.
          </div>
          {(() => {
            const allDiscrepancies = audits.flatMap(audit => 
              (audit.discrepancies || []).map((d: any) => ({ ...d, auditDate: audit.date, auditId: audit._id }))
            );

            if (allDiscrepancies.length === 0) {
              return <EmptyState icon="✓" message="No discrepancies found in any audit" />;
            }

            const ITEMS_PER_PAGE = 20;
            const totalPages = Math.ceil(allDiscrepancies.length / ITEMS_PER_PAGE);
            const paginatedDiscrepancies = allDiscrepancies.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE);

            return (
              <>
                <Table headers={['Audit Month', 'Product', 'System Expected', 'Physical Count', 'Missing/Extra']}>
                  {paginatedDiscrepancies.map((d: any) => (
                    <tr key={`${d.auditId}-${d.productId}`}>
                      <td style={tdStyle}>
                        <Pill variant="ghost">{new Date(d.auditDate).toLocaleDateString(undefined, { month: 'short', year: 'numeric' })}</Pill>
                      </td>
                      <td style={{ ...tdStyle, fontWeight: 500 }}>{d.productName}</td>
                      <td style={tdMonoStyle}>{d.inScans}</td>
                      <td style={tdMonoStyle}>{d.remaining}</td>
                      <td style={tdMonoStyle}>
                        {d.missing > 0 ? (
                          <Pill variant="low">-{d.missing} missing</Pill>
                        ) : (
                          <Pill variant="ok">+{Math.abs(d.missing)} extra</Pill>
                        )}
                      </td>
                    </tr>
                  ))}
                </Table>
                
                {totalPages > 1 && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 16 }}>
                    <Button 
                      variant="ghost" 
                      onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                      disabled={currentPage === 1}
                    >
                      Previous
                    </Button>
                    <span style={{ fontSize: 13, color: 'var(--text2)' }}>
                      Page {currentPage} of {totalPages}
                    </span>
                    <Button 
                      variant="ghost" 
                      onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                      disabled={currentPage === totalPages}
                    >
                      Next
                    </Button>
                  </div>
                )}
              </>
            );
          })()}
        </CardBody>
      </Card>
      </div>

      {/* Modal for Monthly Audit */}
      {isModalOpen && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)',
          display: 'flex', alignItems: 'flex-start', justifyContent: 'center', zIndex: 1000,
          padding: '40px 20px 20px 20px'
        }}>
          <Card style={{ width: '100%', maxWidth: 800, maxHeight: '90vh', display: 'flex', flexDirection: 'column' }}>
            <CardHead title="Monthly Physical Audit" style={{ paddingTop: 12, paddingBottom: 8 }} />
            <div style={{ padding: '0 24px 16px', borderBottom: '1px solid var(--border)', flexShrink: 0 }}>
              <div style={{ fontSize: 13, color: 'var(--text2)', marginBottom: 16 }}>
                Select the audit month and enter the actual physical count of each product currently in the warehouse. 
                Blank fields will assume the physical count matches the system expected count perfectly.
              </div>
              <Field label="Audit Month">
                <CustomMonthPicker value={auditDate} onChange={setAuditDate} />
              </Field>
            </div>
            
            <div style={{ overflowY: 'auto', flex: 1, padding: '0' }}>
              <Table headers={['Product Name', 'System Count', 'Physical Count', 'Missing']}>
                {(() => {
                  const totalModalPages = Math.ceil(products.length / modalItemsPerPage);
                  const paginatedModalProducts = products.slice((currentModalPage - 1) * modalItemsPerPage, currentModalPage * modalItemsPerPage);

                  return paginatedModalProducts.map(p => {
                    const expected = p.qty;
                  const entered = physicalCounts[p.id];
                  const actual = isNaN(entered) || entered === undefined ? expected : entered;
                  const missing = expected - actual;

                  return (
                    <tr key={p.id}>
                      <td style={{ ...tdStyle, fontWeight: 500 }}>{p.name}</td>
                      <td style={tdMonoStyle}>{expected}</td>
                      <td style={tdStyle}>
                        <Input 
                          type="number" 
                          min={0}
                          placeholder={expected.toString()}
                          value={isNaN(entered) ? '' : entered}
                          onChange={e => handlePhysicalCountChange(p.id, e.target.value)}
                          style={{ width: 80, padding: '4px 8px', fontSize: 13, height: 32 }}
                        />
                      </td>
                      <td style={tdMonoStyle}>
                        {missing > 0 ? (
                          <Pill variant="low">-{missing} missing</Pill>
                        ) : missing < 0 ? (
                          <Pill variant="ok">+{Math.abs(missing)} extra</Pill>
                        ) : (
                          <span style={{ color: 'var(--text3)' }}>0</span>
                        )}
                      </td>
                    </tr>
                  );
                });
              })()}
              </Table>
              {products.length > 0 && (
                <Pagination 
                  currentPage={currentModalPage} 
                  totalPages={Math.ceil(products.length / modalItemsPerPage)} 
                  onPageChange={setCurrentModalPage} 
                />
              )}
            </div>

            <div style={{ padding: 24, borderTop: '1px solid var(--border)', display: 'flex', justifyContent: 'flex-end', gap: 12, flexShrink: 0 }}>
              <Button variant="ghost" onClick={() => setIsModalOpen(false)}>Cancel</Button>
              <Button variant="gold" onClick={runAudit} disabled={isSubmitting}>
                {isSubmitting ? 'Submitting...' : 'Submit Audit & Update Stock'}
              </Button>
            </div>
          </Card>
        </div>
      )}
    </>
  );
}
