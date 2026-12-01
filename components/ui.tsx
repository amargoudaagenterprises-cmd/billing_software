import { CSSProperties, ReactNode } from 'react';

/* ── Card ── */
export function Card({ children, style }: { children: ReactNode; style?: CSSProperties }) {
  return (
    <div style={{
      background: 'var(--bg2)', border: '1px solid var(--border)',
      borderRadius: 'var(--radius-lg)', overflow: 'hidden',
      boxShadow: '0 4px 20px rgba(0, 0, 0, 0.02)', ...style,
    }}>
      {children}
    </div>
  );
}

export function CardHead({ title, right, style }: { title: string; right?: ReactNode; style?: CSSProperties }) {
  return (
    <div className="card-head" style={style}>
      <div style={{ fontSize: 11, fontWeight: 500, textTransform: 'uppercase', letterSpacing: '1.5px', color: 'var(--text3)' }}>
        {title}
      </div>
      {right}
    </div>
  );
}

export function CardBody({ children, style }: { children: ReactNode; style?: CSSProperties }) {
  return <div className="card-body" style={style}>{children}</div>;
}

/* ── Button ── */
type BtnVariant = 'gold' | 'green' | 'red' | 'ghost';
const btnStyles: Record<BtnVariant, CSSProperties> = {
  gold:  { background: 'linear-gradient(135deg, var(--gold), var(--gold-light))', color: '#ffffff', borderColor: 'var(--gold)', boxShadow: '0 4px 16px rgba(179,127,26,0.25)' },
  green: { background: 'var(--green-dim)', color: 'var(--green)', borderColor: 'rgba(37,125,83,0.18)' },
  red:   { background: 'var(--red-dim)',   color: 'var(--red)',   borderColor: 'rgba(201,59,59,0.18)' },
  ghost: { background: 'var(--bg2)',       color: 'var(--text2)', borderColor: 'var(--border)' },
};

interface ButtonProps {
  children: ReactNode;
  variant?: BtnVariant;
  size?: 'sm' | 'md';
  onClick?: () => void;
  type?: 'button' | 'submit';
  fullWidth?: boolean;
  disabled?: boolean;
  style?: CSSProperties;
  id?: string;
}
export function Button({ children, variant = 'ghost', size = 'md', onClick, type = 'button', fullWidth, disabled, style, id }: ButtonProps) {
  return (
    <button
      suppressHydrationWarning
      id={id}
      type={type}
      onClick={onClick}
      disabled={disabled}
      style={{
        display: 'inline-flex', alignItems: 'center', gap: 7,
        padding: size === 'sm' ? '6px 12px' : '9px 18px',
        borderRadius: 8, fontSize: size === 'sm' ? 12 : 13,
        fontFamily: "'DM Sans', sans-serif", fontWeight: 500,
        cursor: disabled ? 'not-allowed' : 'pointer', border: '1px solid transparent',
        opacity: disabled ? 0.6 : 1,
        whiteSpace: 'nowrap', transition: 'all 0.18s',
        width: fullWidth ? '100%' : undefined,
        justifyContent: fullWidth ? 'center' : undefined,
        ...btnStyles[variant], ...style,
      }}
    >
      {children}
    </button>
  );
}

/* ── Pill / Badge ── */
type PillVariant = 'ok' | 'low' | 'out' | 'in' | 'outscan' | 'ghost';
const pillStyles: Record<PillVariant, CSSProperties> = {
  ok:      { background: 'var(--green-dim)', color: 'var(--green)' },
  low:     { background: 'var(--amber-dim)', color: 'var(--amber)' },
  out:     { background: 'var(--red-dim)',   color: 'var(--red)' },
  in:      { background: 'rgba(61,158,114,0.1)', color: 'var(--green)', border: '1px solid rgba(61,158,114,0.2)' },
  outscan: { background: 'var(--red-dim)',   color: 'var(--red)', border: '1px solid rgba(217,79,79,0.2)' },
  ghost:   { background: 'var(--bg3)', color: 'var(--text2)' },
};
const pillDots: Record<PillVariant, string> = {
  ok: 'var(--green)', low: 'var(--amber)', out: 'var(--red)', in: 'var(--green)', outscan: 'var(--red)', ghost: 'var(--text3)',
};

export function Pill({ variant, children }: { variant: PillVariant; children: ReactNode }) {
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 4,
      padding: '3px 9px', borderRadius: 100, fontSize: 11, fontWeight: 500,
      ...pillStyles[variant],
    }}>
      <span style={{ width: 5, height: 5, borderRadius: '50%', background: pillDots[variant], flexShrink: 0 }} />
      {children}
    </span>
  );
}

/* ── Stat Card ── */
export function StatCard({
  icon, value, label, trend, accentColor = 'var(--gold)', valueColor,
}: {
  icon: ReactNode; value: string | number; label: string; trend?: string; accentColor?: string; valueColor?: string;
}) {
  const len = String(value).length;
  const dynamicFontSize = len >= 14 ? 22 : len >= 11 ? 26 : len >= 8 ? 30 : 32;

  return (
    <div style={{
      background: 'var(--bg2)', border: '1px solid var(--border)',
      borderRadius: 'var(--radius-lg)', padding: '20px 22px',
      position: 'relative', overflow: 'hidden',
      boxShadow: '0 4px 20px rgba(0, 0, 0, 0.02)',
      minWidth: 0,
    }}>
      <div style={{ width: 36, height: 36, borderRadius: 8, background: `color-mix(in srgb, ${accentColor} 12%, transparent)`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 17, marginBottom: 12 }}>
        {icon}
      </div>
      <div style={{
        fontFamily: "'Bebas Neue', sans-serif",
        fontSize: dynamicFontSize,
        letterSpacing: 0.8,
        lineHeight: 1.1,
        color: valueColor || 'var(--text)',
        whiteSpace: 'nowrap',
        overflow: 'hidden',
        textOverflow: 'ellipsis',
      }}>
        {value}
      </div>
      <div style={{ fontSize: 12, color: 'var(--text3)', textTransform: 'uppercase', letterSpacing: 1, marginTop: 4 }}>{label}</div>
      {trend && <div style={{ fontSize: 11, marginTop: 8, color: 'var(--text3)' }}>{trend}</div>}
    </div>
  );
}

/* ── Form Field ── */
export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div style={{ marginBottom: 14 }}>
      <label style={{ display: 'block', fontSize: 11, fontWeight: 500, textTransform: 'uppercase', letterSpacing: 1, color: 'var(--text3)', marginBottom: 6 }}>
        {label}
      </label>
      {children}
    </div>
  );
}

const inputStyle: CSSProperties = {
  width: '100%', padding: '10px 14px',
  background: 'var(--bg3)', border: '1px solid var(--border)',
  borderRadius: 8, color: 'var(--text)',
  fontFamily: "'DM Sans', sans-serif", fontSize: 14,
  outline: 'none',
};

export function Input(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input suppressHydrationWarning autoComplete="off" {...props} style={{ ...inputStyle, ...props.style }} />;
}

export function Select({ children, ...props }: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <div style={{ position: 'relative' }}>
      <select suppressHydrationWarning {...props} style={{ ...inputStyle, appearance: 'none', paddingRight: 36, ...props.style }}>
        {children}
      </select>
      <div style={{ position: 'absolute', right: 14, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', color: 'var(--text3)' }}>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="6 9 12 15 18 9"></polyline>
        </svg>
      </div>
    </div>
  );
}

/* ── Page Header ── */
export function PageHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <div style={{ marginBottom: 28, display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: 14 }}>
      <div>
        <h1 className="page-title">
          {title}
        </h1>
        {subtitle && <p style={{ fontSize: 13.5, color: 'var(--text2)', marginTop: 6 }}>{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

/* ── Table ── */
export function Table({ headers, children, emptyMessage }: { headers: string[]; children: ReactNode; emptyMessage?: string }) {
  return (
    <div className="table-responsive-wrapper">
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13.5 }}>
        <thead>
          <tr>
            {headers.map(h => (
              <th key={h} style={{
                padding: '10px 16px', textAlign: 'left',
                fontSize: 10.5, fontWeight: 500, textTransform: 'uppercase',
                letterSpacing: 1.2, color: 'var(--text3)',
                borderBottom: '1px solid var(--border)',
                background: 'rgba(255,255,255,0.02)',
                whiteSpace: 'nowrap'
              }}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}

export const tdStyle: CSSProperties = { padding: '12px 16px', borderBottom: '1px solid var(--border)', verticalAlign: 'middle', whiteSpace: 'nowrap' };
export const tdMonoStyle: CSSProperties = { ...tdStyle, fontFamily: "'DM Mono', monospace", fontSize: 12.5, color: 'var(--text2)', whiteSpace: 'nowrap' };

/* ── Gold Divider ── */
export function GoldLine() {
  return <div style={{ height: 1, background: 'linear-gradient(90deg, transparent, var(--gold), transparent)', margin: '24px 0', opacity: 0.4 }} />;
}

/* ── Stock mini bar ── */
export function MiniBar({ qty, max = 20 }: { qty: number; max?: number }) {
  const pct = Math.min(100, (qty / max) * 100);
  const col = qty === 0 ? 'var(--red)' : qty <= 5 ? 'var(--amber)' : 'var(--green)';
  return (
    <span style={{ display: 'inline-block', width: 60, height: 3, background: 'var(--bg4)', borderRadius: 100, overflow: 'hidden', verticalAlign: 'middle', marginLeft: 6 }}>
      <span style={{ display: 'block', height: '100%', width: `${pct}%`, background: col, borderRadius: 100 }} />
    </span>
  );
}

/* ── Low Stock Notification Item ── */
export function NotifItem({ name, qty, lowThresh }: { name: string; qty: number; lowThresh: number }) {
  const critical = qty === 0;
  const pct = Math.min(100, (qty / lowThresh) * 100);
  return (
    <div style={{ display: 'flex', alignItems: 'flex-start', gap: 14, padding: '14px 0', borderBottom: '1px solid var(--border)' }}>
      <div style={{
        width: 38, height: 38, borderRadius: 10, flexShrink: 0,
        display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 17,
        background: critical ? 'var(--red-dim)' : 'var(--amber-dim)',
      }}>
        {critical ? '✕' : '!'}
      </div>
      <div style={{ flex: 1 }}>
        <div style={{ fontSize: 13.5, fontWeight: 500, marginBottom: 3 }}>{name}</div>
        <div style={{ fontSize: 12, color: 'var(--text3)' }}>
          {critical ? 'Out of stock' : `${qty} units remaining`} · Threshold: {lowThresh}
        </div>
        <div style={{ height: 3, background: 'var(--bg4)', borderRadius: 100, marginTop: 6, overflow: 'hidden' }}>
          <div style={{ height: '100%', width: `${pct}%`, background: critical ? 'var(--red)' : 'var(--amber)', borderRadius: 100 }} />
        </div>
      </div>
      <Pill variant={critical ? 'out' : 'low'}>{critical ? 'Critical' : 'Low'}</Pill>
    </div>
  );
}

/* ── Scan Zone ── */
export function ScanZone({ label, sublabel, onClick }: { label: string; sublabel: string; onClick: () => void }) {
  return (
    <div
      onClick={onClick}
      style={{
        border: '2px dashed var(--border2)', borderRadius: 'var(--radius)',
        padding: 36, textAlign: 'center', cursor: 'pointer',
        transition: 'all 0.2s', marginBottom: 16,
        background: 'var(--glass)',
      }}
      onMouseEnter={e => {
        (e.currentTarget as HTMLDivElement).style.borderColor = 'var(--gold)';
        (e.currentTarget as HTMLDivElement).style.background = 'var(--gold-dim2)';
      }}
      onMouseLeave={e => {
        (e.currentTarget as HTMLDivElement).style.borderColor = 'var(--border2)';
        (e.currentTarget as HTMLDivElement).style.background = 'var(--glass)';
      }}
    >
      <span style={{ fontSize: 38, color: 'var(--text3)', display: 'block', marginBottom: 10 }}>⊙</span>
      <div style={{ fontSize: 13, color: 'var(--text3)' }}>{label}</div>
      <div style={{ fontSize: 11, color: 'var(--text3)', marginTop: 4, fontFamily: "'DM Mono', monospace" }}>{sublabel}</div>
    </div>
  );
}

/* ── Empty State ── */
export function EmptyState({ icon, message }: { icon?: ReactNode; message: string }) {
  const displayIcon = icon || '◈';
  return (
    <div style={{ textAlign: 'center', padding: '48px 24px', color: 'var(--text3)', fontSize: 13 }}>
      <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 10, opacity: 0.4, fontSize: 36 }}>{displayIcon}</div>
      {message}
    </div>
  );
}

/* ── Pagination ── */
export function Pagination({ currentPage, totalPages, onPageChange }: { currentPage: number; totalPages: number; onPageChange: (page: number) => void }) {
  // Always render to show it exists, even if 1 page
  const safeTotal = Math.max(1, totalPages);
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, padding: '16px 24px', borderTop: '1px solid var(--border)' }}>
      <Button variant="ghost" size="sm" disabled={currentPage <= 1} onClick={() => onPageChange(currentPage - 1)}>
        Prev
      </Button>
      <div style={{ fontSize: 13, color: 'var(--text2)', fontFamily: "'DM Mono', monospace" }}>
        Page {currentPage} of {safeTotal}
      </div>
      <Button variant="ghost" size="sm" disabled={currentPage >= safeTotal} onClick={() => onPageChange(currentPage + 1)}>
        Next
      </Button>
    </div>
  );
}
