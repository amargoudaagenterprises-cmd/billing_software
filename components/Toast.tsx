'use client';

import { useStore } from '@/context/StoreContext';

const colors = {
  success: { bg: 'rgba(61,158,114,0.15)', color: 'var(--green)', border: 'rgba(61,158,114,0.3)' },
  error:   { bg: 'var(--red-dim)',         color: 'var(--red)',   border: 'rgba(217,79,79,0.3)' },
  warn:    { bg: 'var(--amber-dim)',        color: 'var(--amber)', border: 'rgba(212,135,58,0.3)' },
  info:    { bg: 'var(--gold-dim)',         color: 'var(--gold-light)', border: 'rgba(201,146,42,0.3)' },
};

export default function Toast() {
  const { toast } = useStore();
  if (!toast.visible) return null;
  const c = colors[toast.type];
  return (
    <div key={toast.id} className={`toast-container animate-${toast.type}-wave`} style={{
      position: 'fixed', top: 32, right: 32,
      padding: '14px 24px', borderRadius: 12,
      fontSize: 14, fontWeight: 600, zIndex: 9999,
      backdropFilter: 'blur(10px)', border: `1px solid ${c.border}`,
      background: c.bg, color: c.color, maxWidth: 360,
    }}>
      {toast.message}
    </div>
  );
}
