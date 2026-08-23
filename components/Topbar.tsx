'use client';

import { useState, useRef, useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useStore } from '@/context/StoreContext';
import { Button } from '@/components/ui';

const getLabel = (path: string) => {
  if (path.startsWith('/monthly-customers')) return 'Monthly Customers';
  if (path.startsWith('/in-scan')) return 'In-Scan Center';
  if (path.startsWith('/out-scan')) return 'Out-Scan Center';
  if (path.startsWith('/products')) return 'Products';
  if (path.startsWith('/audit')) return 'Audit Logs';
  if (path.startsWith('/admin')) return 'Admin';
  if (path === '/') return 'Dashboard';
  return 'AG Enterprises';
};

export default function Topbar() {
  const pathname = usePathname();
  const router = useRouter();
  const label = getLabel(pathname);
  const [menuOpen, setMenuOpen] = useState(false);
  const [logoutDialog, setLogoutDialog] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const { isSidebarOpen, setIsSidebarOpen, showToast, user, setUser } = useStore();

  const [isVisible, setIsVisible] = useState(true);
  const lastScrollY = useRef(0);

  useEffect(() => {
    const handleScroll = () => {
      const currentScrollY = window.scrollY;
      // Only trigger if scrolled more than a threshold to avoid jitter
      if (currentScrollY > lastScrollY.current + 10 && currentScrollY > 60) {
        setIsVisible(false); // Scrolling down, hide
      } else if (currentScrollY < lastScrollY.current - 10 || currentScrollY <= 60) {
        setIsVisible(true); // Scrolling up, show
      }
      lastScrollY.current = currentScrollY;
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <>
      <div
        className="topbar-container"
        style={{
          width: '100%', height: 56, display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '0 32px', borderBottom: '1px solid var(--border)',
          background: 'rgba(255, 255, 255, 0.85)', backdropFilter: 'blur(16px)',
          position: 'sticky', top: isVisible ? 0 : -60, zIndex: 50,
          transition: 'top 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <button
            suppressHydrationWarning
            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
            style={{
              background: 'none', border: 'none', color: 'var(--text)',
              fontSize: 20, cursor: 'pointer',
              padding: 0, alignItems: 'center', justifyContent: 'center'
            }}
            className="mobile-hamburger-btn"
          >
            ☰
          </button>
          <div style={{ fontSize: 12, color: 'var(--text3)' }}>
            AG Enterprises / <span style={{ color: 'var(--gold)' }}>{label}</span>
          </div>
        </div>

        <div style={{ position: 'relative' }}>
          <div
            onClick={() => setMenuOpen(!menuOpen)}
            style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', userSelect: 'none' }}
          >
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
              <div style={{ fontSize: 13, fontWeight: 500, color: 'var(--text)' }}>{user ? user.name : 'Loading...'}</div>
              {/* <div style={{ fontSize: 11, color: 'var(--text3)' }}></div> */}
            </div>
            <div style={{
              width: 34, height: 34, borderRadius: '50%',
              background: 'linear-gradient(135deg, var(--gold), var(--gold-light))',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 13, fontWeight: 600, color: '#ffffff',
              boxShadow: '0 2px 8px rgba(179,127,26,0.2)',
            }}>
              {user && user.name ? user.name.charAt(0).toUpperCase() : 'A'}
            </div>
          </div>

          {menuOpen && (
            <>
              <div
                onClick={() => setMenuOpen(false)}
                style={{ position: 'fixed', inset: 0, zIndex: 998, background: 'transparent' }}
              />
              <div className="animate-fade-up" style={{
                position: 'absolute', top: 'calc(100% + 10px)', right: 0,
                width: 260, background: 'var(--bg2)', border: '1px solid var(--border)',
                borderRadius: 'var(--radius)', overflow: 'hidden', zIndex: 999,
                boxShadow: '0 10px 30px rgba(0, 0, 0, 0.08)', padding: 6,
              }}>
                <div style={{ padding: '10px 12px 8px', borderBottom: '1px solid var(--border)', marginBottom: 4 }}>
                  <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text)' }}>{user ? user.name : 'User'}</div>
                  <div style={{ fontSize: 11, color: 'var(--text3)', wordBreak: 'break-all' }}>{user ? user.email : ''}</div>
                </div>
                <button
                  onClick={() => {
                    router.push('/admin');
                    setMenuOpen(false);
                  }}
                  style={{
                    width: '100%', padding: '8px 12px', border: 'none', borderRadius: 6,
                    background: 'none', color: 'var(--text2)', textAlign: 'left',
                    fontFamily: "'DM Sans', sans-serif", fontSize: 12.5, cursor: 'pointer',
                    display: 'flex', alignItems: 'center', gap: 8,
                    transition: 'background 0.15s, color 0.15s',
                  }}
                  onMouseEnter={e => {
                    e.currentTarget.style.background = 'var(--bg3)';
                    e.currentTarget.style.color = 'var(--text)';
                  }}
                  onMouseLeave={e => {
                    e.currentTarget.style.background = 'none';
                    e.currentTarget.style.color = 'var(--text2)';
                  }}
                >
                  ⚙ Admin Settings
                </button>
                <button
                  onClick={() => setLogoutDialog(true)}
                  style={{
                    width: '100%', padding: '8px 12px', border: 'none', borderRadius: 6,
                    background: 'none', color: 'var(--red)', textAlign: 'left',
                    fontFamily: "'DM Sans', sans-serif", fontSize: 12.5, cursor: 'pointer',
                    display: 'flex', alignItems: 'center', gap: 8,
                    transition: 'background 0.15s',
                  }}
                  onMouseEnter={e => { e.currentTarget.style.background = 'var(--red-dim)'; }}
                  onMouseLeave={e => { e.currentTarget.style.background = 'none'; }}
                >
                  ⎋ Logout
                </button>
              </div>
            </>
          )}
        </div>

      </div>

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
                  document.cookie = 'token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT';
                  localStorage.removeItem('user_cache');
                  setUser(null);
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
