'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState } from 'react';
import { Package, TrendingUp, DollarSign, CalendarDays, Users, LayoutDashboard, Database, Box, AlertTriangle, UserCheck } from 'lucide-react';
import { useStore } from '@/context/StoreContext';
import { Button } from '@/components/ui';

import { 
  MdOutlineDashboardCustomize, 
  MdOutlineInventory2, 
  MdOutlineReceiptLong, 
  MdOutlineQrCodeScanner, 
  MdOutlineFactCheck, 
  MdOutlineSettings,
  MdOutlineGroup,
  MdOutlineLocalShipping
} from "react-icons/md";

const navItems = [
  { href: '/', label: 'Dashboard', icon: <MdOutlineDashboardCustomize /> },
  { href: '/products', label: 'Products', icon: <MdOutlineInventory2 /> },
  { href: '/quotations', label: 'Quotations', icon: <MdOutlineFactCheck /> },
  { href: '/orders', label: 'Orders', icon: <MdOutlineReceiptLong /> },
  { href: '/monthly-customers', label: 'Monthly Customers', icon: <MdOutlineGroup /> },
  { href: '/vendors', label: 'Vendors', icon: <MdOutlineLocalShipping /> },
  { href: '/in-scan', label: 'In-Scan', icon: <MdOutlineQrCodeScanner /> },
  { href: '/out-scan', label: 'Out-Scan', icon: <MdOutlineReceiptLong /> },
  { href: '/audit', label: 'Audit Logs', icon: <MdOutlineFactCheck />, badge: true },
  { href: '/admin', label: 'Admin', icon: <MdOutlineSettings /> },
];

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { lowProducts, isSidebarOpen, setIsSidebarOpen, showToast } = useStore();
  const [logoutDialog, setLogoutDialog] = useState(false);

  return (
    <>
      <div
        className={`sidebar-backdrop ${isSidebarOpen ? 'show' : ''}`}
        onClick={() => setIsSidebarOpen(false)}
      />
      <aside className={`app-sidebar ${isSidebarOpen ? 'open' : ''}`}>
        {/* Logo */}
        <div style={{ padding: '28px 24px 20px', borderBottom: '1px solid var(--border)' }}>
          <div style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 28, letterSpacing: 2, color: 'var(--primary)', lineHeight: 1 }}>
            AG
          </div>
          <div style={{ fontSize: 10, letterSpacing: 3, textTransform: 'uppercase', color: 'var(--text3)', marginTop: 4 }}>
            Enterprises
          </div>
        </div>

        {/* Nav */}
        <nav style={{ padding: '16px 12px', flex: 1, overflowY: 'auto' }}>
          <div style={{ fontSize: 10, letterSpacing: 2, textTransform: 'uppercase', color: 'var(--text3)', padding: '8px 12px', marginBottom: 4 }}>
            Management
          </div>
          {navItems.slice(0, 3).map(item => (
            <NavLink key={item.href} item={item} active={pathname === item.href} badgeCount={0} onClick={() => setIsSidebarOpen(false)} />
          ))}

          <div style={{ fontSize: 10, letterSpacing: 2, textTransform: 'uppercase', color: 'var(--text3)', padding: '8px 12px', marginBottom: 4, marginTop: 16 }}>
            Operations
          </div>
          {navItems.slice(3, 8).map(item => (
            <NavLink key={item.href} item={item} active={pathname === item.href} badgeCount={item.badge ? lowProducts.length : 0} onClick={() => setIsSidebarOpen(false)} />
          ))}

          <div style={{ fontSize: 10, letterSpacing: 2, textTransform: 'uppercase', color: 'var(--text3)', padding: '8px 12px', marginBottom: 4, marginTop: 16 }}>
            System
          </div>
          {navItems.slice(8).map(item => (
            <NavLink key={item.href} item={item} active={pathname === item.href} badgeCount={0} onClick={() => setIsSidebarOpen(false)} />
          ))}
        </nav>

        {/* Footer */}
        <div style={{ padding: '16px 12px', borderTop: '1px solid var(--border)' }}>
          <div style={{
            display: 'flex', alignItems: 'center', gap: 10,
            padding: '10px 12px', borderRadius: 8,
            background: 'var(--glass)', border: '1px solid var(--glass-border)',
          }}>
            <div style={{
              width: 32, height: 32, borderRadius: '50%',
              background: 'linear-gradient(135deg, var(--primary-light), var(--primary))',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 12, fontWeight: 500, color: '#fff', flexShrink: 0,
            }}>A</div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 12.5, fontWeight: 500 }}>Admin</div>
              <div style={{ fontSize: 11, color: 'var(--text3)' }}>Administrator</div>
            </div>
            <button
              onClick={() => setLogoutDialog(true)}
              style={{ background: 'none', border: 'none', color: 'var(--text3)', cursor: 'pointer', fontSize: 15, transition: 'color 0.18s' }}
              title="Logout"
              suppressHydrationWarning
            >⎋</button>
          </div>
        </div>
      </aside>

      {logoutDialog && (
        <div style={{ position: 'fixed', inset: 0, background: 'var(--glass)', backdropFilter: 'blur(4px)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div className="animate-fade-up" style={{ background: 'var(--bg2)', padding: 32, borderRadius: 'var(--radius-lg)', maxWidth: 400, width: '90%', border: '1px solid var(--border)', boxShadow: '0 12px 40px rgba(0,0,0,0.1)' }}>
            <h3 style={{ fontSize: 20, fontWeight: 600, marginBottom: 12, color: 'var(--red)' }}>Logout</h3>
            <p style={{ color: 'var(--text2)', marginBottom: 24, lineHeight: 1.5 }}>
              Are you sure you want to log out from AG Enterprises?
            </p>
            <div style={{ display: 'flex', gap: 12 }}>
              <Button 
                variant="red" 
                onClick={() => {
                  setLogoutDialog(false);
                  showToast('Logged out successfully', 'info');
                  router.push('/login');
                }} 
                fullWidth
              >
                Yes, Logout
              </Button>
              <Button 
                variant="ghost" 
                onClick={() => setLogoutDialog(false)} 
                fullWidth
              >
                Cancel
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function NavLink({ item, active, badgeCount, onClick }: { item: typeof navItems[0]; active: boolean; badgeCount: number; onClick?: () => void }) {
  return (
    <Link href={item.href} style={{ textDecoration: 'none' }} onClick={onClick}>
      <div style={{
        display: 'flex', alignItems: 'center', gap: 10,
        padding: '10px 12px', borderRadius: 8,
        fontSize: 13.5, fontWeight: 500,
        color: active ? 'var(--primary)' : 'var(--text2)',
        background: active ? 'var(--primary-dim)' : 'transparent',
        border: active ? '1px solid var(--primary-dim)' : '1px solid transparent',
        marginBottom: 2, cursor: 'pointer', transition: 'all 0.18s',
      }}>
        <span style={{ fontSize: 18, display: 'flex', alignItems: 'center', justifyContent: 'center', width: 22, color: active ? 'var(--primary)' : undefined }}>
          {item.icon}
        </span>
        {item.label}
        {badgeCount > 0 && (
          <span style={{
            marginLeft: 'auto', background: 'var(--red)', color: '#fff',
            fontSize: 10, fontWeight: 500, padding: '2px 6px',
            borderRadius: 100, fontFamily: "'DM Mono', monospace",
          }}>{badgeCount}</span>
        )}
      </div>
    </Link>
  );
}
