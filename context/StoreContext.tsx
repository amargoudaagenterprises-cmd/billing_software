'use client';

import React, { createContext, useContext, useState, useCallback, ReactNode, useEffect, useRef } from 'react';
import { Product, ScanLogEntry, ToastState, ToastType, Vendor, Quotation, QuotationItem } from '@/types';

const LOW_THRESH = 5;

interface StoreContextValue {
  products: Product[];
  vendors: Vendor[];
  quotations: Quotation[];
  scanLog: ScanLogEntry[];
  toast: ToastState;
  lowThresh: number;
  isLoading: boolean;
  addVendor: (name: string) => Promise<boolean>;
  deleteVendor: (id: string) => Promise<boolean>;
  fetchQuotations: () => Promise<void>;
  addQuotation: (q: Partial<Quotation>) => Promise<Quotation | null>;
  deleteQuotation: (id: string) => Promise<boolean>;
  addProduct: (name: string, landingPrice: number, customerPrice: number, ppPrice: number, mrpPrice: number, qty: number, vendor: string, size?: string, hsn?: string) => Promise<Product | null>;
  updateProductQty: (id: string, qty: number) => Promise<void>;
  updateProduct: (id: string, name: string, landingPrice: number, customerPrice: number, ppPrice: number, mrpPrice: number, qty: number, vendor: string, size?: string, hsn?: string) => Promise<void>;
  deleteProduct: (id: string) => Promise<void>;
  doInscan: (productId: string, qty: number) => Promise<void>;
  doOutscan: (productId: string, qty: number, customer: string) => Promise<{ product: Product; qty: number; customer: string } | null>;
  showToast: (message: string, type?: ToastType) => void;
  lowProducts: Product[];
  isSidebarOpen: boolean;
  setIsSidebarOpen: (open: boolean) => void;
  setProductLocally: (product: Product) => void;
  addScanLogLocally: (log: ScanLogEntry) => void;
  user: { name: string; email: string } | null;
  setUser: (user: { name: string; email: string } | null) => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [products, setProducts] = useState<Product[]>([]);
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [quotations, setQuotations] = useState<Quotation[]>([]);
  const [scanLog, setScanLog] = useState<ScanLogEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [toast, setToast] = useState<ToastState>({ message: '', type: 'success', visible: false });
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [user, setUser] = useState<{ name: string; email: string } | null>(null);
  const hasFetchedData = useRef(false);

  useEffect(() => {
    // Read from cache immediately on mount (client-side only) to avoid SSR hydration mismatch
    try {
      const cached = localStorage.getItem('user_cache');
      if (cached) {
        setUser(JSON.parse(cached));
      }
    } catch (e) {}

    async function fetchUser() {
      try {
        const userRes = await fetch('/api/auth/me');
        if (userRes.ok) {
          const fetchedUser = await userRes.json();
          setUser(fetchedUser);
          localStorage.setItem('user_cache', JSON.stringify(fetchedUser));
        } else {
          // If unauthorized and not already on an auth page, redirect to login
          const path = window.location.pathname;
          if (!path.startsWith('/login') && !path.startsWith('/forgot-password') && !path.startsWith('/verify-otp') && !path.startsWith('/reset-password')) {
            window.location.href = '/login';
          }
        }
      } catch (e) {
        console.error('Failed to fetch user', e);
      }
    }

    fetchUser();
  }, []);

  useEffect(() => {
    async function fetchAppData() {
      setIsLoading(true);
      try {
        const [prodRes, scanRes, vendRes, quotRes] = await Promise.all([
          fetch('/api/products'),
          fetch('/api/scan'),
          fetch('/api/vendors'),
          fetch('/api/quotations')
        ]);
        if (prodRes.ok) setProducts(await prodRes.json());
        if (vendRes.ok) setVendors(await vendRes.json());
        if (quotRes.ok) setQuotations(await quotRes.json());
        if (scanRes.ok) {
          const logs = await scanRes.json();
          setScanLog(logs.map((l: any) => ({ ...l, time: new Date(l.time) })));
        }
      } catch (e) {
        console.error('Failed to fetch initial data', e);
      } finally {
        setIsLoading(false);
      }
    }

    if (user && !hasFetchedData.current) {
      hasFetchedData.current = true;
      fetchAppData();
    } else if (!user) {
      hasFetchedData.current = false;
      setProducts([]);
      setVendors([]);
      setQuotations([]);
      setScanLog([]);
    }
  }, [user]);

  const showToast = useCallback((message: string, type: ToastType = 'success') => {
    const id = Date.now();
    setToast({ message, type, visible: true, id });
    setTimeout(() => setToast(t => (t.id === id ? { ...t, visible: false } : t)), 2800);
  }, []);

  const addVendor = useCallback(async (name: string): Promise<boolean> => {
    try {
      const res = await fetch('/api/vendors', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name })
      });
      if (res.ok) {
        const v = await res.json();
        setVendors(prev => [...prev, v].sort((a, b) => a.name.localeCompare(b.name)));
        return true;
      }
      const err = await res.json();
      showToast(err.error || 'Failed to add vendor', 'error');
      return false;
    } catch (e) {
      showToast('An error occurred', 'error');
      return false;
    }
  }, [showToast]);

  const deleteVendor = useCallback(async (id: string): Promise<boolean> => {
    try {
      const res = await fetch(`/api/vendors/${id}`, { method: 'DELETE' });
      if (res.ok) {
        setVendors(prev => prev.filter(v => v.id !== id));
        showToast('Vendor deleted successfully', 'success');
        return true;
      }
      const err = await res.json();
      showToast(err.error || 'Failed to delete vendor', 'error');
      return false;
    } catch (e) {
      showToast('An error occurred', 'error');
      return false;
    }
  }, [showToast]);

  const fetchQuotations = useCallback(async () => {
    try {
      const res = await fetch('/api/quotations');
      if (res.ok) setQuotations(await res.json());
    } catch (e) {
      console.error(e);
    }
  }, []);

  const addQuotation = useCallback(async (q: Partial<Quotation>): Promise<Quotation | null> => {
    try {
      const res = await fetch('/api/quotations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(q)
      });
      if (res.ok) {
        const newQ = await res.json();
        setQuotations(prev => [newQ, ...prev]);
        showToast('Quotation saved successfully!', 'success');
        return newQ;
      }
      const err = await res.json();
      showToast(err.error || 'Failed to save quotation', 'error');
      return null;
    } catch (e) {
      showToast('An error occurred', 'error');
      return null;
    }
  }, [showToast]);

  const deleteQuotation = useCallback(async (id: string): Promise<boolean> => {
    try {
      const res = await fetch(`/api/quotations/${id}`, { method: 'DELETE' });
      if (res.ok) {
        setQuotations(prev => prev.filter(q => q.id !== id));
        showToast('Quotation deleted', 'success');
        return true;
      }
      return false;
    } catch (e) {
      return false;
    }
  }, [showToast]);

  const addProduct = useCallback(async (name: string, landingPrice: number, customerPrice: number, ppPrice: number, mrpPrice: number, qty: number, vendor: string, size?: string, hsn?: string): Promise<Product | null> => {
    try {
      const res = await fetch('/api/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, size, landingPrice, customerPrice, ppPrice, mrpPrice, qty, vendor, hsn })
      });
      if (res.ok) {
        const p = await res.json();
        setProducts(prev => [p, ...prev]);
        return p;
      }
      return null;
    } catch (e) {
      console.error(e);
      return null;
    }
  }, []);

  const updateProductQty = useCallback(async (id: string, qty: number) => {
    try {
      const res = await fetch(`/api/products/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ qty })
      });
      if (res.ok) {
        const updated = await res.json();
        setProducts(prev => prev.map(p => p.id === id ? updated : p));
      }
    } catch (e) {
      console.error(e);
    }
  }, []);

  const updateProduct = useCallback(async (id: string, name: string, landingPrice: number, customerPrice: number, ppPrice: number, mrpPrice: number, qty: number, vendor: string, size?: string, hsn?: string) => {
    try {
      const res = await fetch(`/api/products/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, size, landingPrice, customerPrice, ppPrice, mrpPrice, qty, vendor, hsn })
      });
      if (res.ok) {
        const updated = await res.json();
        setProducts(prev => prev.map(p => p.id === id ? updated : p));
      }
    } catch (e) {
      console.error(e);
    }
  }, []);

  const deleteProduct = useCallback(async (id: string) => {
    try {
      const res = await fetch(`/api/products/${id}`, { method: 'DELETE' });
      if (res.ok) {
        setProducts(prev => prev.filter(p => p.id !== id));
      }
    } catch (e) {
      console.error(e);
    }
  }, []);

  const doInscan = useCallback(async (productId: string, qty: number) => {
    try {
      const res = await fetch('/api/scan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId, type: 'in', qty })
      });
      if (res.ok) {
        const { product, log } = await res.json();
        setProducts(prev => prev.map(p => p.id === productId ? product : p));
        setScanLog(prev => [{ ...log, time: new Date(log.time) }, ...prev]);
      } else {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || 'Inscan failed');
      }
    } catch (e) {
      console.error(e);
      throw e;
    }
  }, []);

  const doOutscan = useCallback(async (productId: string, qty: number, customer: string) => {
    try {
      const res = await fetch('/api/scan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId, type: 'out', qty, customer })
      });
      if (res.ok) {
        const { product, log } = await res.json();
        setProducts(prev => prev.map(p => p.id === productId ? product : p));
        setScanLog(prev => [{ ...log, time: new Date(log.time) }, ...prev]);
        return { product, qty, customer };
      } else {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || 'Outscan failed');
      }
    } catch (e) {
      console.error(e);
      throw e;
    }
  }, []);

  const lowProducts = products.filter(p => p.qty <= LOW_THRESH);

  const setProductLocally = useCallback((product: Product) => {
    setProducts(prev => prev.map(p => p.id === product.id ? product : p));
  }, []);

  const addScanLogLocally = useCallback((log: ScanLogEntry) => {
    setScanLog(prev => [{ ...log, time: new Date(log.time) }, ...prev]);
  }, []);

  return (
    <StoreContext.Provider value={{
      products, vendors, quotations, scanLog, toast, lowThresh: LOW_THRESH, isLoading,
      addVendor, deleteVendor, fetchQuotations, addQuotation, deleteQuotation, addProduct, updateProductQty, updateProduct, deleteProduct,
      doInscan, doOutscan, showToast, lowProducts,
      isSidebarOpen, setIsSidebarOpen,
      setProductLocally,
      addScanLogLocally,
      user, setUser,
    }}>
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
