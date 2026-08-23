'use client';

import { useState, useRef, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useStore } from '@/context/StoreContext';
import { Card, CardBody, Button } from '@/components/ui';
import Link from 'next/link';

function VerifyOTPContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const email = searchParams.get('email') || '';
  const { showToast } = useStore();
  const [otp, setOtp] = useState<string[]>(Array(6).fill(''));
  const [loading, setLoading] = useState(false);
  const inputRefs = useRef<HTMLInputElement[]>([]);

  useEffect(() => {
    if (inputRefs.current[0]) {
      inputRefs.current[0].focus();
    }
  }, []);

  const handleChange = (index: number, value: string) => {
    if (!/^\d*$/.test(value)) return;

    const newOtp = [...otp];
    newOtp[index] = value.substring(value.length - 1);
    setOtp(newOtp);

    if (value && index < 5 && inputRefs.current[index + 1]) {
      inputRefs.current[index + 1].focus();
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0 && inputRefs.current[index - 1]) {
      inputRefs.current[index - 1].focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pasteData = e.clipboardData.getData('text').trim();
    if (!/^\d{6}$/.test(pasteData)) {
      showToast('Please paste a valid 6-digit number', 'error');
      return;
    }
    const chars = pasteData.split('');
    setOtp(chars);
    inputRefs.current[5]?.focus();
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) {
      showToast('No email address provided', 'error');
      return;
    }
    const code = otp.join('');
    if (code.length < 6) {
      showToast('Please enter the full 6-digit code', 'error');
      return;
    }
    setLoading(true);
    
    try {
      const res = await fetch('/api/auth/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, otp: code })
      });
      const data = await res.json();
      
      if (res.ok) {
        showToast('OTP verified successfully!', 'success');
        router.push(`/reset-password?email=${encodeURIComponent(email)}&token=${encodeURIComponent(data.resetToken)}`);
      } else {
        showToast(data.error || 'Invalid OTP code.', 'error');
        setLoading(false);
      }
    } catch (err) {
      showToast('An error occurred. Please try again.', 'error');
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (!email) return;
    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
      });
      if (res.ok) {
        showToast('A new OTP has been sent to your email', 'success');
      } else {
        showToast('Failed to resend OTP', 'error');
      }
    } catch (err) {
      showToast('An error occurred', 'error');
    }
  };

  return (
    <Card style={{ width: '100%', maxWidth: 400, boxShadow: '0 12px 40px rgba(0,0,0,0.06)' }}>
      <CardBody style={{ padding: '36px 32px' }}>
        <div style={{ textAlign: 'center', marginBottom: 24 }}>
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
            Verify Identity
          </div>
          <div style={{ fontSize: 13, color: 'var(--text2)', lineHeight: 1.4 }}>
            We sent a verification code to <span style={{ fontWeight: 500, color: 'var(--text)' }}>{email || 'your email'}</span>.
          </div>
        </div>

        <form onSubmit={handleVerify}>
          <div style={{ display: 'flex', gap: 8, justifyContent: 'center', marginBottom: 24 }}>
            {otp.map((digit, i) => (
              <input
                key={i}
                ref={el => { inputRefs.current[i] = el!; }}
                type="text"
                pattern="\d*"
                inputMode="numeric"
                maxLength={1}
                value={digit}
                onChange={e => handleChange(i, e.target.value)}
                onKeyDown={e => handleKeyDown(i, e)}
                onPaste={handlePaste}
                disabled={loading}
                style={{
                  width: 44,
                  height: 48,
                  textAlign: 'center',
                  fontSize: 20,
                  fontWeight: 600,
                  background: 'var(--bg3)',
                  border: '1px solid var(--border)',
                  borderRadius: 8,
                  color: 'var(--text)',
                  outline: 'none',
                  fontFamily: "'DM Sans', sans-serif",
                  transition: 'border-color 0.15s',
                }}
                onFocus={e => { e.target.style.borderColor = 'var(--gold)'; }}
                onBlur={e => { e.target.style.borderColor = 'var(--border)'; }}
              />
            ))}
          </div>



          <Button
            type="submit"
            variant="gold"
            fullWidth
            disabled={loading}
          >
            {loading ? 'Verifying…' : 'Verify Code'}
          </Button>

          <div style={{ textAlign: 'center', marginTop: 24, fontSize: 12.5, color: 'var(--text3)' }}>
            Didn't receive the code?{' '}
            <button
              type="button"
              onClick={handleResend}
              style={{ background: 'none', border: 'none', color: 'var(--gold)', fontWeight: 500, cursor: 'pointer', padding: 0 }}
            >
              Resend OTP
            </button>
          </div>

          <div style={{ textAlign: 'center', marginTop: 14 }}>
            <Link href="/login" style={{ fontSize: 12.5, color: 'var(--text2)', textDecoration: 'none' }}>
              ← Back to Sign In
            </Link>
          </div>
        </form>
      </CardBody>
    </Card>
  );
}

export default function VerifyOTPPage() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <VerifyOTPContent />
    </Suspense>
  );
}
