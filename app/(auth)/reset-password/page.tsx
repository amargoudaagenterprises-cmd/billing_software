'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useStore } from '@/context/StoreContext';
import { Card, CardBody, Button, Field, Input } from '@/components/ui';
import Link from 'next/link';

export default function ResetPasswordPage() {
  const router = useRouter();
  const { showToast } = useStore();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (password.length < 6) {
      showToast('Password must be at least 6 characters long', 'error');
      return;
    }

    if (password !== confirmPassword) {
      showToast('Passwords do not match', 'error');
      return;
    }

    setLoading(true);
    setTimeout(() => {
      showToast('Password reset successfully! Please sign in with your new password.', 'success');
      router.push('/login');
    }, 1000);
  };

  return (
    <Card style={{ width: '100%', maxWidth: 400, boxShadow: '0 12px 40px rgba(0,0,0,0.06)' }}>
      <CardBody style={{ padding: '36px 32px' }}>
        <div style={{ textAlign: 'center', marginBottom: 28 }}>
          <div style={{
            fontFamily: "'Bebas Neue', sans-serif",
            fontSize: 34,
            letterSpacing: 1.5,
            background: 'linear-gradient(135deg, var(--text) 40%, var(--gold-light))',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            backgroundClip: 'text',
            lineHeight: 1,
            marginBottom: 8
          }}>
            New Password
          </div>
          <div style={{ fontSize: 13, color: 'var(--text2)' }}>
            Choose a strong, secure password for your account.
          </div>
        </div>

        <form onSubmit={handleSubmit}>
          <Field label="New Password">
            <Input
              type="password"
              placeholder="Min 6 characters"
              value={password}
              onChange={e => setPassword(e.target.value)}
              disabled={loading}
              required
            />
          </Field>

          <Field label="Confirm Password">
            <Input
              type="password"
              placeholder="Re-enter password"
              value={confirmPassword}
              onChange={e => setConfirmPassword(e.target.value)}
              disabled={loading}
              required
            />
          </Field>

          <div style={{ marginTop: 24 }}>
            <Button
              type="submit"
              variant="gold"
              fullWidth
            >
              {loading ? 'Saving Changes…' : 'Reset Password'}
            </Button>
          </div>

          <div style={{ textAlign: 'center', marginTop: 20 }}>
            <Link href="/login" style={{ fontSize: 12.5, color: 'var(--text2)', textDecoration: 'none' }}>
              Cancel and Sign In
            </Link>
          </div>
        </form>
      </CardBody>
    </Card>
  );
}
