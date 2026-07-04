import Sidebar from '@/components/Sidebar';
import Topbar from '@/components/Topbar';
import { ReactNode } from 'react';

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <div className="layout-container">
      <Sidebar />
      <main className="main-content">
        <Topbar />
        <div className="content-area">
          {children}
        </div>
      </main>
    </div>
  );
}
