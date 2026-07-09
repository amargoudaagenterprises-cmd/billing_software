'use client';

import { useState, useEffect } from 'react';
import { useStore } from '@/context/StoreContext';
import { PageHeader, Card, CardHead, CardBody, Button, Field, Input, Pill } from '@/components/ui';

function Toggle({ on, onToggle }: { on: boolean; onToggle: () => void }) {
  return (
    <div
      onClick={onToggle}
      style={{
        width: 38, height: 22, borderRadius: 100,
        background: on ? 'var(--gold)' : 'var(--bg4)',
        border: `1px solid ${on ? 'var(--gold)' : 'var(--border2)'}`,
        position: 'relative', cursor: 'pointer', transition: 'background 0.2s, border-color 0.2s', flexShrink: 0,
      }}
    >
      <div style={{
        position: 'absolute', width: 16, height: 16, borderRadius: '50%',
        background: '#fff', top: 2, left: on ? 18 : 2,
        transition: 'left 0.2s', boxShadow: '0 1px 4px rgba(0,0,0,0.4)',
      }} />
    </div>
  );
}

export default function AdminPage() {
  const { showToast } = useStore();
  const [companyName, setCompanyName] = useState('AG Enterprises');
  const [threshold, setThreshold] = useState('5');
  const [showPrice, setShowPrice] = useState(false);
  const [autoNotify, setAutoNotify] = useState(true);
  const [printOnAdd, setPrintOnAdd] = useState(true);

  const [users, setUsers] = useState<any[]>([]);
  const [showAddUser, setShowAddUser] = useState(false);
  const [newUserName, setNewUserName] = useState('');
  const [newUserEmail, setNewUserEmail] = useState('');
  const [newUserPassword, setNewUserPassword] = useState('');
  const [newUserRole, setNewUserRole] = useState('Operator');
  const [lastAuditDate, setLastAuditDate] = useState('Not run yet');

  useEffect(() => {
    fetch('/api/users')
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data)) setUsers(data);
      })
      .catch(err => console.error('Failed to fetch users', err));

    fetch('/api/audit')
      .then(res => res.json())
      .then(data => {
        if (data.date) {
          setLastAuditDate(new Date(data.date).toLocaleDateString('en-IN', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }));
        }
      })
      .catch(err => console.error('Failed to fetch audit', err));
  }, []);

  const handleAddUser = async () => {
    if (!newUserName || !newUserEmail || !newUserPassword) {
      showToast('Please fill all user fields', 'error');
      return;
    }
    try {
      const res = await fetch('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newUserName, email: newUserEmail, password: newUserPassword, role: newUserRole })
      });
      if (res.ok) {
        const u = await res.json();
        setUsers([...users, u]);
        setShowAddUser(false);
        setNewUserName('');
        setNewUserEmail('');
        setNewUserPassword('');
        setNewUserRole('Operator');
        showToast('User created successfully', 'success');
      } else {
        const data = await res.json();
        showToast(data.error || 'Failed to add user', 'error');
      }
    } catch (err) {
      showToast('An error occurred', 'error');
    }
  };

  const getUserColor = (role: string) => role === 'Administrator' ? 'linear-gradient(135deg, var(--gold), var(--amber))' : 'linear-gradient(135deg, #3d9e72, #1D9E75)';

  const settings = [
    { label: 'Show Price on Bills', desc: 'Currently OFF — no price on customer bill', val: showPrice, set: setShowPrice },
    { label: 'Auto-notify Low Stock', desc: 'Badge count updates in sidebar after each out-scan', val: autoNotify, set: setAutoNotify },
    { label: 'Print QR on Add', desc: 'Auto-open QR modal when a product is added', val: printOnAdd, set: setPrintOnAdd },
  ];

  return (
    <div className="animate-fade-up">
      <PageHeader title="Admin Panel" subtitle="System configuration · User management" />

      <div className="two-col-grid">
        {/* Settings */}
        <Card>
          <CardHead title="System Settings" />
          <CardBody>
            <Field label="Company Name">
              <Input value={companyName} onChange={e => setCompanyName(e.target.value)} />
            </Field>
            <Field label="Low-stock Threshold (units)">
              <Input type="number" value={threshold} onChange={e => setThreshold(e.target.value)} />
            </Field>
            <Field label="Default Bill Note">
              <Input defaultValue="Thank you for shopping with AG Enterprises" />
            </Field>

            <div style={{ height: 1, background: 'var(--border)', margin: '16px 0' }} />

            {settings.map(s => (
              <div key={s.label} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 0', borderBottom: '1px solid var(--border)' }}>
                <div>
                  <div style={{ fontSize: 13.5, fontWeight: 500 }}>{s.label}</div>
                  <div style={{ fontSize: 12, color: 'var(--text3)', marginTop: 2 }}>{s.desc}</div>
                </div>
                <Toggle on={s.val} onToggle={() => s.set(!s.val)} />
              </div>
            ))}

            <Button variant="gold" style={{ marginTop: 20 }} onClick={() => showToast('Settings saved', 'success')}>
              Save Settings
            </Button>
          </CardBody>
        </Card>

        {/* Users */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <Card>
            <CardHead title="User Management" />
            <CardBody>
              <div className="table-responsive-wrapper">
              <table style={{ width: '100%', borderCollapse: 'collapse', whiteSpace: 'nowrap' }}>
                <thead>
                  <tr>
                    {['User', 'Role', 'Status'].map(h => (
                      <th key={h} style={{ padding: '8px 0', borderBottom: '1px solid var(--border)', fontSize: 10.5, textTransform: 'uppercase', letterSpacing: 1, color: 'var(--text3)', textAlign: 'left' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {users.map((u, i) => (
                    <tr key={u._id || i}>
                      <td style={{ padding: '12px 0', borderBottom: i < users.length - 1 ? '1px solid var(--border)' : 'none' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <div style={{
                            width: 30, height: 30, borderRadius: '50%',
                            background: getUserColor(u.role),
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            fontSize: 11, fontWeight: 500, color: '#0e0e0f', flexShrink: 0,
                          }}>{u.name?.charAt(0).toUpperCase()}</div>
                          <div>
                            <div style={{ fontSize: 13, fontWeight: 500 }}>{u.name}</div>
                            <div style={{ fontSize: 11, color: 'var(--text3)' }}>{u.email}</div>
                          </div>
                        </div>
                      </td>
                      <td style={{ padding: '12px 0', color: 'var(--text2)', fontSize: 13, borderBottom: i < users.length - 1 ? '1px solid var(--border)' : 'none' }}>{u.role}</td>
                      <td style={{ padding: '12px 0', borderBottom: i < users.length - 1 ? '1px solid var(--border)' : 'none' }}><Pill variant="ok">Active</Pill></td>
                    </tr>
                  ))}
                </tbody>
              </table>
              </div>
              {showAddUser ? (
                <div style={{ marginTop: 16, padding: 16, border: '1px solid var(--border)', borderRadius: 8, background: 'var(--bg2)' }}>
                  <div style={{ marginBottom: 12, fontWeight: 500, fontSize: 13 }}>Create New User</div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <Input placeholder="Full Name" value={newUserName} onChange={e => setNewUserName(e.target.value)} />
                    <Input placeholder="Email Address" value={newUserEmail} onChange={e => setNewUserEmail(e.target.value)} />
                    <Input placeholder="Password" type="password" value={newUserPassword} onChange={e => setNewUserPassword(e.target.value)} />
                    <select 
                      value={newUserRole} onChange={e => setNewUserRole(e.target.value)}
                      style={{ padding: '8px 12px', borderRadius: 6, background: 'var(--bg3)', border: '1px solid var(--border)', color: 'var(--text)', outline: 'none' }}
                    >
                      <option value="Operator">Operator</option>
                      <option value="Administrator">Administrator</option>
                    </select>
                    <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
                      <Button variant="gold" onClick={handleAddUser}>Save User</Button>
                      <Button variant="ghost" onClick={() => setShowAddUser(false)}>Cancel</Button>
                    </div>
                  </div>
                </div>
              ) : (
                <Button variant="ghost" size="sm" style={{ marginTop: 14 }} onClick={() => setShowAddUser(true)}>
                  + Add User
                </Button>
              )}
            </CardBody>
          </Card>

          {/* Info card */}
          <Card>
            <CardHead title="System Info" />
            <CardBody>
              {[
                { label: 'Version', val: '1.0.0' },
                { label: 'Framework', val: 'Next.js 15 + TypeScript' },
                { label: 'Database', val: 'MongoDB (Connected)' },
                { label: 'Last Audit', val: lastAuditDate },
              ].map(row => (
                <div key={row.label} style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0', borderBottom: '1px solid var(--border)' }}>
                  <span style={{ fontSize: 12, color: 'var(--text3)', textTransform: 'uppercase', letterSpacing: 0.8 }}>{row.label}</span>
                  <span style={{ fontSize: 12.5, fontFamily: "'DM Mono', monospace", color: 'var(--text2)' }}>{row.val}</span>
                </div>
              ))}
            </CardBody>
          </Card>
        </div>
      </div>
    </div>
  );
}
