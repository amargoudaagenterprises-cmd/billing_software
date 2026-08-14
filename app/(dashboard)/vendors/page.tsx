'use client';

import { useState } from 'react';
import { PageHeader, Card, CardHead, CardBody, Button, Table, Field, Input, EmptyState, tdStyle, tdMonoStyle, Pagination } from '@/components/ui';
import { useStore } from '@/context/StoreContext';

export default function VendorsPage() {
  const { vendors, addVendor, deleteVendor, isLoading } = useStore();
  const [showAdd, setShowAdd] = useState(false);
  const [name, setName] = useState('');
  const [saving, setSaving] = useState(false);
  
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 15;
  const [confirmDialog, setConfirmDialog] = useState<{ id: string, name: string } | null>(null);

  const handleAdd = async () => {
    if (!name.trim()) return;
    setSaving(true);
    const success = await addVendor(name.trim());
    if (success) {
      setName('');
      setShowAdd(false);
    }
    setSaving(false);
  };

  const totalPages = Math.ceil(vendors.length / itemsPerPage);
  const paginatedVendors = vendors.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  return (
    <div className="animate-fade-up">
      <PageHeader 
        title="Vendors" 
        subtitle="Manage product suppliers and vendors"
        action={
          <div style={{ marginLeft: 'auto' }}>
            <Button variant="gold" onClick={() => setShowAdd(v => !v)}>+ Add Vendor</Button>
          </div>
        }
      />

      {showAdd && (
        <div className="animate-fade-up" style={{
          background: 'var(--bg2)', border: '1px solid var(--gold-dim)',
          borderRadius: 'var(--radius-lg)', padding: 24, marginBottom: 20,
        }}>
          <div style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 20, letterSpacing: 1, color: 'var(--gold-light)', marginBottom: 18 }}>
            Add New Vendor
          </div>
          <div style={{ display: 'flex', gap: 14, alignItems: 'flex-end', flexWrap: 'wrap' }}>
            <div style={{ flex: '1 1 250px' }}>
              <Field label="Vendor Name *">
                <Input 
                  value={name} 
                  onChange={e => setName(e.target.value)} 
                  placeholder="e.g. Acme Corp" 
                />
              </Field>
            </div>
            <div style={{ display: 'flex', gap: 10, marginBottom: 14, flex: '1 1 200px' }}>
              <Button variant="gold" onClick={handleAdd} disabled={saving} fullWidth>{saving ? 'Saving...' : 'Save Vendor'}</Button>
              <Button variant="ghost" onClick={() => setShowAdd(false)} fullWidth>Cancel</Button>
            </div>
          </div>
        </div>
      )}

      <Card>
        <CardHead title="Vendor Directory" />
        <CardBody style={{ padding: 0 }}>
          {isLoading ? (
            <div style={{ padding: 40, textAlign: 'center', color: 'var(--text3)' }}>Loading vendors...</div>
          ) : vendors.length === 0 ? (
            <EmptyState message="No vendors found." icon="🏢" />
          ) : (
            <Table headers={['Vendor Name', 'Added On', 'Action']}>
              {paginatedVendors.map(v => (
                <tr key={v.id}>
                  <td style={{ ...tdStyle, fontWeight: 500 }}>{v.name}</td>
                  <td style={tdMonoStyle}>{new Date(v.createdAt).toLocaleDateString('en-IN')}</td>
                  <td style={tdStyle}>
                    <Button variant="ghost" size="sm" onClick={() => setConfirmDialog({ id: v.id, name: v.name })} style={{ color: 'var(--red)', padding: '4px 8px' }}>
                      Delete
                    </Button>
                  </td>
                </tr>
              ))}
            </Table>
          )}
          {vendors.length > 0 && (
            <Pagination currentPage={currentPage} totalPages={totalPages} onPageChange={setCurrentPage} />
          )}
        </CardBody>
      </Card>

      {confirmDialog && (
        <div style={{ position: 'fixed', inset: 0, background: 'var(--glass)', backdropFilter: 'blur(4px)', zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div className="animate-fade-up" style={{ background: 'var(--bg2)', padding: 32, borderRadius: 'var(--radius-lg)', maxWidth: 400, width: '90%', border: '1px solid var(--border)', boxShadow: '0 12px 40px rgba(0,0,0,0.1)' }}>
            <h3 style={{ fontSize: 20, fontWeight: 600, marginBottom: 12, color: 'var(--red)' }}>Delete Vendor</h3>
            <p style={{ color: 'var(--text2)', marginBottom: 24, lineHeight: 1.5 }}>
              Are you sure you want to delete <strong>{confirmDialog.name}</strong>? This will remove them from the active vendor list. Their name will remain on historical records.
            </p>
            <div style={{ display: 'flex', gap: 12 }}>
              <Button 
                variant="red" 
                onClick={() => {
                  deleteVendor(confirmDialog.id);
                  setConfirmDialog(null);
                }} 
                fullWidth
              >
                Yes, Delete
              </Button>
              <Button 
                variant="ghost" 
                onClick={() => setConfirmDialog(null)} 
                fullWidth
              >
                Cancel
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
