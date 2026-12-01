'use client';

import { Suspense, useState, useEffect } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { MonthlyCustomer } from '@/types';
import { PageHeader, Card, CardHead, CardBody, Button, Table, Field, Input, EmptyState, tdStyle, tdMonoStyle } from '@/components/ui';
import { useStore } from '@/context/StoreContext';
import { DateRangeFilter, filterByDateRange } from '@/components/DateRangeFilter';

function MonthlyCustomersContent() {
  const { showToast } = useStore();
  const searchParams = useSearchParams();
  const [customers, setCustomers] = useState<MonthlyCustomer[]>([]);
  const [loading, setLoading] = useState(true);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  
  const [showAdd, setShowAdd] = useState(searchParams.get('add') === 'true');
  const [name, setName] = useState('');
  const [mobile, setMobile] = useState('');
  const [address, setAddress] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setShowAdd(searchParams.get('add') === 'true');
  }, [searchParams]);

  useEffect(() => {
    fetchCustomers();
  }, []);

  const fetchCustomers = async () => {
    try {
      const res = await fetch('/api/monthly-customers');
      if (res.ok) setCustomers(await res.json());
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleAdd = async () => {
    if (!name.trim()) {
      showToast('Name is required', 'error');
      return;
    }
    if (mobile.length !== 10) {
      showToast('Mobile number must be exactly 10 digits', 'error');
      return;
    }
    setSaving(true);
    try {
      const res = await fetch('/api/monthly-customers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, mobile, address }),
      });
      if (res.ok) {
        const newCustomer = await res.json();
        setCustomers(prev => [newCustomer, ...prev]);
        showToast('Customer profile created', 'success');
        setName(''); setMobile(''); setAddress('');
        setShowAdd(false);
      } else {
        showToast('Failed to create customer', 'error');
      }
    } catch (e) {
      showToast('Failed to create customer', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="animate-fade-up">
      <PageHeader 
        title="Monthly Customers" 
        subtitle="Manage regular customers with active tabs"
        action={<Button variant="gold" onClick={() => setShowAdd(v => !v)}>+ New Customer Profile</Button>}
      />

      {showAdd && (
        <div className="animate-fade-up" style={{
          background: 'var(--bg2)', border: '1px solid var(--gold-dim)',
          borderRadius: 'var(--radius-lg)', padding: 24, marginBottom: 20,
        }}>
          <div style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 20, letterSpacing: 1, color: 'var(--gold-light)', marginBottom: 18 }}>
            Create Profile
          </div>
          <div className="three-col-grid" style={{ marginTop: 0 }}>
            <Field label="Customer Name *">
              <Input 
                value={name} 
                onChange={e => setName(e.target.value.replace(/[^a-zA-Z\s]/g, ''))} 
                placeholder="e.g. John Doe" 
              />
            </Field>
            <Field label="Mobile Number *">
              <Input 
                type="tel" 
                value={mobile} 
                onChange={e => {
                  const val = e.target.value.replace(/\D/g, '');
                  if (val.length <= 10) setMobile(val);
                }} 
                placeholder="10-digit number" 
              />
            </Field>
            <Field label="Address (Optional)">
              <Input 
                value={address} 
                onChange={e => setAddress(e.target.value)} 
                placeholder="Customer address" 
              />
            </Field>
          </div>
          <div style={{ display: 'flex', gap: 10, marginTop: 14 }}>
            <Button variant="gold" onClick={handleAdd} disabled={saving}>{saving ? 'Saving...' : 'Create Profile'}</Button>
            <Button variant="ghost" onClick={() => setShowAdd(false)}>Cancel</Button>
          </div>
        </div>
      )}

      {(() => {
        const filteredCustomers = customers.filter(c => filterByDateRange(c.createdAt, startDate, endDate));
        return (
          <Card>
            <CardHead 
              title="Customer Directory" 
              right={
                <DateRangeFilter 
                  startDate={startDate} endDate={endDate} 
                  onStartDateChange={setStartDate} onEndDateChange={setEndDate} 
                />
              }
            />
            <CardBody style={{ padding: 0 }}>
              {loading ? (
                <div style={{ padding: 40, textAlign: 'center', color: 'var(--text3)' }}>Loading customers...</div>
              ) : filteredCustomers.length === 0 ? (
                <EmptyState message="No monthly customers found for this period." icon="👥" />
              ) : (
                <Table headers={['Name', 'Mobile', 'Address', 'Profile Created', 'Purchased Qty', 'Action']}>
                  {filteredCustomers.map(c => (
                <tr key={c.id}>
                  <td style={{ ...tdStyle, fontWeight: 500 }}>{c.name}</td>
                  <td style={tdMonoStyle}>{c.mobile}</td>
                  <td style={tdStyle}>{c.address || '-'}</td>
                  <td style={tdMonoStyle}>{new Date(c.createdAt).toLocaleDateString('en-IN')}</td>
                  <td style={tdMonoStyle}>{c.totalPurchasedQty || 0}</td>
                  <td style={tdStyle}>
                    <Link href={`/monthly-customers/ledger?id=${c.id}`} style={{ textDecoration: 'none' }}>
                      <Button variant="ghost" size="sm">Open Ledger →</Button>
                    </Link>
                  </td>
                </tr>
              ))}
            </Table>
          )}
        </CardBody>
      </Card>
      );
      })()}
    </div>
  );
}

export default function MonthlyCustomersPage() {
  return (
    <Suspense fallback={<div style={{ padding: 40, textAlign: 'center', color: 'var(--text3)' }}>Loading customers...</div>}>
      <MonthlyCustomersContent />
    </Suspense>
  );
}
