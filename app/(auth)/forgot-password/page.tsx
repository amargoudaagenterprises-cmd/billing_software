'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useStore } from '@/context/StoreContext';
import { Card, CardBody, Button, Field, Input } from '@/components/ui';
import Link from 'next/link';

export default function ForgotPasswordPage() {
  const router = useRouter();
  const { showToast } = useStore();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!email) {
      showToast('Please enter your email address', 'error');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
      });
      
      const data = await res.json();
      
      if (res.ok) {
        showToast('If your email is registered, an OTP has been sent.', 'success');
        // Redirect to verify-otp page with the email in the query string
        router.push(`/verify-otp?email=${encodeURIComponent(email)}`);
      } else {
        showToast(data.error || 'Failed to request password reset', 'error');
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
            Reset Password
          </div>
          <div style={{ fontSize: 13, color: 'var(--text2)', lineHeight: 1.5 }}>
            Enter your email address and we'll send you a 6-digit OTP to reset your password.
          </div>
        </div>

        <form onSubmit={handleSubmit}>
          <Field label="Email Address">
            <Input
              type="email"
              placeholder="e.g. admin@ag.com"
              value={email}
              onChange={e => setEmail(e.target.value)}
              disabled={loading}
              required
            />
          </Field>

          <div style={{ marginTop: 24 }}>
            <Button
              type="submit"
              variant="gold"
              fullWidth
              disabled={loading}
            >
              {loading ? 'Sending OTP…' : 'Send Reset Link'}
            </Button>
          </div>

          <div style={{ textAlign: 'center', marginTop: 20 }}>
            <Link href="/login" style={{ fontSize: 12.5, color: 'var(--text2)', textDecoration: 'none' }}>
              ← Back to Sign In
            </Link>
          </div>
        </form>
      </CardBody>
    </Card>
  );
}
