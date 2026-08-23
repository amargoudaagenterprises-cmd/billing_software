'use client';

import { useState, useEffect } from 'react';
import { useStore } from '@/context/StoreContext';
import { PageHeader, Card, CardHead, CardBody, Button, Field, Input } from '@/components/ui';
import { Eye, EyeOff } from 'lucide-react';

export default function AdminPage() {
  const { showToast, user, setUser } = useStore();
  
  const [name, setName] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isUpdatingProfile, setIsUpdatingProfile] = useState(false);

  useEffect(() => {
    if (user) {
      setName(user.name);
    }
  }, [user]);

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      showToast('Name cannot be empty', 'error');
      return;
    }
    
    setIsUpdatingProfile(true);
    try {
      const res = await fetch('/api/auth/me', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name })
      });
      const data = await res.json();
      if (res.ok) {
        showToast('Profile updated successfully', 'success');
        setUser(data.user);
      } else {
        showToast(data.error || 'Failed to update profile', 'error');
      }
    } catch (err) {
      showToast('An error occurred', 'error');
    } finally {
      setIsUpdatingProfile(false);
    }
  };

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPassword || !newPassword) {
      showToast('Please enter both current and new password', 'error');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch('/api/auth/me', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword, newPassword })
      });
      
      const data = await res.json();
      if (res.ok) {
        showToast('Password updated successfully', 'success');
        setCurrentPassword('');
        setNewPassword('');
      } else {
        showToast(data.error || 'Failed to update password', 'error');
      }
    } catch (err) {
      showToast('An error occurred', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!user) {
    return (
      <div className="animate-fade-up">
        <PageHeader title="Profile & Settings" subtitle="Loading..." />
      </div>
    );
  }

  return (
    <div className="animate-fade-up">
      <PageHeader 
        title="Profile Settings" 
        subtitle="Manage your personal information and security" 
      />

      <div className="two-col-grid" style={{ alignItems: 'start' }}>
        <Card>
          <CardHead title="Personal Information" />
          <CardBody>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <form onSubmit={handleUpdateProfile} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <Field label="Name">
                  <Input 
                    value={name}
                    onChange={e => setName(e.target.value)}
                    placeholder="Enter your name"
                  />
                </Field>
                <div style={{ display: 'flex', justifyContent: 'flex-start' }}>
                  <Button type="submit" variant="gold" disabled={isUpdatingProfile || !user || name === user.name}>
                    {isUpdatingProfile ? 'Saving...' : 'Save Profile'}
                  </Button>
                </div>
              </form>
              
              <div style={{ marginTop: 8 }}>
                <div style={{ fontSize: 11, color: 'var(--text3)', textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: 4 }}>Email (Cannot be changed)</div>
                <div style={{ fontSize: 16, fontWeight: 500 }}>{user.email}</div>
              </div>
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardHead title="Security" />
          <CardBody>
            <form onSubmit={handleUpdatePassword} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <Field label="Current Password">
                <div style={{ position: 'relative' }}>
                  <Input 
                    type={showCurrentPassword ? "text" : "password"} 
                    value={currentPassword} 
                    onChange={e => setCurrentPassword(e.target.value)} 
                    placeholder="Enter current password" 
                    style={{ paddingRight: 40 }}
                  />
                  <button 
                    type="button"
                    onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                    style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text3)', display: 'flex', alignItems: 'center' }}
                  >
                    {showCurrentPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </Field>
              <Field label="New Password">
                <div style={{ position: 'relative' }}>
                  <Input 
                    type={showNewPassword ? "text" : "password"} 
                    value={newPassword} 
                    onChange={e => setNewPassword(e.target.value)} 
                    placeholder="Enter new password" 
                    style={{ paddingRight: 40 }}
                  />
                  <button 
                    type="button"
                    onClick={() => setShowNewPassword(!showNewPassword)}
                    style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text3)', display: 'flex', alignItems: 'center' }}
                  >
                    {showNewPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </Field>
              <Button type="submit" variant="gold" disabled={isSubmitting}>
                {isSubmitting ? 'Updating...' : 'Update Password'}
              </Button>
            </form>
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
