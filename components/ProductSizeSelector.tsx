'use client';

import { useState, useEffect, useRef, useMemo } from 'react';
import { Product } from '@/types';
import { Input, Select } from '@/components/ui';
import { PackageSearch, Ruler } from 'lucide-react';

interface ProductSizeSelectorProps {
  products: Product[];
  selectedProductId: string;
  onSelectProductId: (id: string) => void;
  scannedGroup?: { name: string; nonce: number } | null;
  priceType?: 'customerPrice' | 'landingPrice' | 'ppPrice' | 'mrpPrice';
  stockField?: 'inscans' | 'qty';
  label?: string;
  required?: boolean;
}

export function ProductSizeSelector({
  products,
  selectedProductId,
  onSelectProductId,
  scannedGroup,
  priceType = 'customerPrice',
  stockField = 'inscans',
  label = 'Product (Manual Select)',
  required = true,
}: ProductSizeSelectorProps) {
  const [search, setSearch] = useState('');
  const [selectedGroupName, setSelectedGroupName] = useState('');
  const [showDropdown, setShowDropdown] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const sizeWrapperRef = useRef<HTMLDivElement>(null);

  // Close dropdown on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowDropdown(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Triggered when a multi-size barcode is scanned externally
  useEffect(() => {
    if (!scannedGroup || !scannedGroup.name) return;
    setSelectedGroupName(scannedGroup.name.trim());
    setSearch(scannedGroup.name.trim());
    setShowDropdown(false);
    onSelectProductId('');
    setTimeout(() => {
      sizeWrapperRef.current?.querySelector('select')?.focus();
    }, 40);
  }, [scannedGroup]);

  const prevSelectedIdRef = useRef<string>(selectedProductId);

  // Sync internal state when selectedProductId changes externally (e.g., reset to '' or barcode scan)
  useEffect(() => {
    const prevId = prevSelectedIdRef.current;
    prevSelectedIdRef.current = selectedProductId;

    if (!selectedProductId) {
      if (prevId) {
        // Was previously selected and now cleared externally (e.g., after Add to Cart)
        setSelectedGroupName('');
        setSearch('');
      }
      return;
    }
    const found = products.find(p => p.id === selectedProductId);
    if (found) {
      setSelectedGroupName(found.name.trim());
      setSearch(found.name.trim());
    }
  }, [selectedProductId, products]);

  // Group products by normalized name
  const groupedProducts = useMemo(() => {
    const map = new Map<string, { displayName: string; variants: Product[] }>();
    for (const p of products) {
      const key = p.name.trim().toLowerCase();
      const existing = map.get(key);
      if (existing) {
        existing.variants.push(p);
      } else {
        map.set(key, { displayName: p.name.trim(), variants: [p] });
      }
    }
    return Array.from(map.values());
  }, [products]);

  const filteredGroups = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return groupedProducts;
    return groupedProducts.filter(g => g.displayName.toLowerCase().includes(q));
  }, [groupedProducts, search]);

  const activeGroup = useMemo(() => {
    if (!selectedGroupName) return null;
    const key = selectedGroupName.trim().toLowerCase();
    return groupedProducts.find(g => g.displayName.toLowerCase() === key) || null;
  }, [groupedProducts, selectedGroupName]);

  const selectedProduct = useMemo(
    () => products.find(p => p.id === selectedProductId) || null,
    [products, selectedProductId]
  );

  const handlePickGroup = (displayName: string, variants: Product[]) => {
    setSelectedGroupName(displayName);
    setSearch(displayName);
    setShowDropdown(false);
    if (variants.length === 1) {
      onSelectProductId(variants[0].id);
    } else {
      // Prompt user to pick from the size dropdown
      onSelectProductId('');
    }
  };

  return (
    <div style={{ display: 'grid', gridTemplateColumns: activeGroup ? '1.3fr 1fr' : '1fr', gap: 16 }}>
      {/* Product Name Search Dropdown */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <label style={{ fontSize: 12, fontWeight: 700, color: '#1f2937' }}>
          {label} {required && <span style={{ color: '#ef4444' }}>*</span>}
        </label>
        <div style={{ position: 'relative' }} ref={dropdownRef}>
          <div style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: '#60a5fa' }}>
            <PackageSearch size={18} strokeWidth={1.5} />
          </div>
          <Input
            value={search}
            onChange={e => {
              const val = e.target.value;
              setSearch(val);
              setShowDropdown(true);
              if (!val) {
                setSelectedGroupName('');
                onSelectProductId('');
              }
            }}
            onFocus={() => setShowDropdown(true)}
            placeholder="Search product name..."
            style={{ paddingLeft: 42, background: '#fff', border: '1px solid #e5e7eb' }}
          />
          {showDropdown && (
            <div style={{
              position: 'absolute', top: '100%', left: 0, right: 0,
              background: '#fff', border: '1px solid #e5e7eb', borderRadius: 8,
              marginTop: 4, maxHeight: 220, overflowY: 'auto', zIndex: 20,
              boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
            }}>
              {filteredGroups.length === 0 ? (
                <div style={{ padding: '10px 14px', fontSize: 13, color: '#9ca3af' }}>No products found</div>
              ) : (
                filteredGroups.map(g => {
                  const isSelected = selectedGroupName.toLowerCase() === g.displayName.toLowerCase();
                  return (
                    <div
                      key={g.displayName}
                      onClick={() => handlePickGroup(g.displayName, g.variants)}
                      style={{
                        padding: '10px 14px',
                        fontSize: 14,
                        cursor: 'pointer',
                        borderBottom: '1px solid #f3f4f6',
                        background: isSelected ? '#eff6ff' : 'transparent',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 8,
                      }}
                      onMouseEnter={e => e.currentTarget.style.background = '#f9fafb'}
                      onMouseLeave={e => e.currentTarget.style.background = isSelected ? '#eff6ff' : 'transparent'}
                    >
                      <span style={{ fontWeight: 500 }}>{g.displayName}</span>
                      <span style={{
                        fontSize: 11,
                        padding: '2px 8px',
                        borderRadius: 999,
                        background: g.variants.length > 1 ? '#dbeafe' : '#f1f5f9',
                        color: g.variants.length > 1 ? '#1d4ed8' : '#64748b',
                        fontWeight: 600,
                        whiteSpace: 'nowrap',
                      }}>
                        {g.variants.length > 1 ? `${g.variants.length} sizes` : (g.variants[0].size || 'Standard')}
                      </span>
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>
      </div>

      {/* Dynamic Size Selection Dropdown */}
      {activeGroup && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <label style={{ fontSize: 12, fontWeight: 700, color: '#1f2937' }}>
            Select Size <span style={{ color: '#ef4444' }}>*</span>
          </label>
          <div style={{ position: 'relative' }} ref={sizeWrapperRef}>
            <div style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: '#60a5fa', pointerEvents: 'none', zIndex: 1 }}>
              <Ruler size={18} strokeWidth={1.5} />
            </div>
            <Select
              value={selectedProductId}
              onChange={e => onSelectProductId(e.target.value)}
              style={{
                paddingLeft: 42,
                background: '#fff',
                border: !selectedProductId ? '2px solid #3b82f6' : '1px solid #e5e7eb',
              }}
            >
              {activeGroup.variants.length > 1 && (
                <option value="">-- Select Size ({activeGroup.variants.length}) --</option>
              )}
              {activeGroup.variants.map(v => {
                const activePrice = v[priceType] ?? v.price ?? 0;
                const stock = stockField === 'qty' ? v.qty : v.inscans;
                const variantLabel = [v.size || 'Standard', v.color].filter(Boolean).join(' · ');
                return (
                  <option key={v.id} value={v.id}>
                    {variantLabel} — ₹{activePrice.toLocaleString('en-IN')} (Stock: {stock})
                  </option>
                );
              })}
            </Select>
          </div>
        </div>
      )}

      {/* Selected Size Pricing Preview Strip */}
      {selectedProduct && (
        <div style={{
          gridColumn: '1 / -1',
          display: 'flex',
          flexWrap: 'wrap',
          gap: 14,
          padding: '10px 14px',
          borderRadius: 8,
          background: '#f8fafc',
          border: '1px solid #e2e8f0',
          fontSize: 12.5,
          color: '#334155',
        }}>
          {selectedProduct.color && <span><strong>Color:</strong> {selectedProduct.color}</span>}
          <span><strong>Size:</strong> {selectedProduct.size || 'Standard'}</span>
          <span><strong>LP:</strong> ₹{(selectedProduct.landingPrice || 0).toLocaleString('en-IN')}</span>
          <span><strong>CP:</strong> ₹{(selectedProduct.customerPrice || 0).toLocaleString('en-IN')}</span>
          <span><strong>PP:</strong> ₹{(selectedProduct.ppPrice || 0).toLocaleString('en-IN')}</span>
          <span><strong>MRP:</strong> ₹{(selectedProduct.mrpPrice || 0).toLocaleString('en-IN')}</span>
          <span style={{ marginLeft: 'auto', fontWeight: 600, color: selectedProduct.inscans > 0 ? '#059669' : '#dc2626' }}>
            In-Stock: {selectedProduct.inscans}
          </span>
        </div>
      )}
    </div>
  );
}
