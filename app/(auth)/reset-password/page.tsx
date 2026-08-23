'use client';

import { useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useStore } from '@/context/StoreContext';
import { Card, CardBody, Button, Field, Input } from '@/components/ui';
import Link from 'next/link';

function ResetPasswordContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const email = searchParams.get('email') || '';
  const resetToken = searchParams.get('token') || '';
  const { showToast } = useStore();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!email || !resetToken) {
      showToast('Invalid reset link', 'error');
      return;
    }

    if (password.length < 6) {
      showToast('Password must be at least 6 characters long', 'error');
      return;
    }

    if (password !== confirmPassword) {
      showToast('Passwords do not match', 'error');
      return;
    }

    setLoading(true);
    
    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, resetToken, newPassword: password })
      });
      const data = await res.json();
      
      if (res.ok) {
        showToast('Password reset successfully! Please sign in with your new password.', 'success');
        router.push('/login');
      } else {
        showToast(data.error || 'Failed to reset password', 'error');
        setLoading(false);
      }
    } catch (err) {
      showToast('An error occurred. Please try again.', 'error');
      setLoading(false);
    }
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

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <ResetPasswordContent />
    </Suspense>
  );
}
