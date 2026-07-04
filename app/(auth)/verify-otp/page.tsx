'use client';

import { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useStore } from '@/context/StoreContext';
import { Card, CardBody, Button } from '@/components/ui';
import Link from 'next/link';

export default function VerifyOTPPage() {
  const router = useRouter();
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

  const handleVerify = (e: React.FormEvent) => {
    e.preventDefault();
    const code = otp.join('');
    if (code.length < 6) {
      showToast('Please enter the full 6-digit code', 'error');
      return;
    }
    setLoading(true);
    setTimeout(() => {
      if (code === '123456') {
        showToast('OTP verified successfully!', 'success');
        router.push('/reset-password');
      } else {
        showToast('Invalid OTP code. Try "123456"', 'error');
        setLoading(false);
      }
    }, 800);
  };

  const handleResend = () => {
    showToast('A new OTP has been sent to admin@AG.in', 'success');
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
            We sent a verification code to <span style={{ fontWeight: 500, color: 'var(--text)' }}>admin@AG.in</span>.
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

          <div style={{ fontSize: 11, color: 'var(--text3)', textAlign: 'center', marginBottom: 16 }}>
            Mock Verification Code: <span style={{ fontFamily: "'DM Mono', monospace", fontWeight: 500, color: 'var(--gold)' }}>123456</span>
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
