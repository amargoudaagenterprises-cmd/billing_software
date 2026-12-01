'use client';

import { Product } from '@/types';
import { Button } from './ui';
import Barcode from 'react-barcode';
import { createPortal } from 'react-dom';
import { useEffect, useState } from 'react';

interface BarcodeModalProps {
  product: Product | null;
  sizes?: string[];
  onClose: () => void;
  onPrint?: () => void;
}

export default function BarcodeModal({ product, sizes, onClose, onPrint }: BarcodeModalProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!product || !mounted) return null;

  return createPortal(
    <>
      <style>{`
        @media print {
          body * { visibility: hidden; }
          #barcode-print-area, #barcode-print-area * { visibility: visible; }
          #barcode-print-area {
            position: absolute; left: 0; top: 0; width: 100%;
            margin: 0; padding: 20px;
            box-shadow: none !important; border: none !important;
          }
          #barcode-print-buttons { display: none !important; }
        }
      `}</style>
      <div
        onClick={e => { if (e.target === e.currentTarget) onClose(); }}
        style={{
          position: 'fixed', inset: 0,
          background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(6px)',
          zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}
      >
        <div id="barcode-print-area" className="animate-fade-up" style={{
          background: 'var(--bg2)', border: '1px solid var(--border2)',
          borderRadius: 20, padding: 32, width: '90%', maxWidth: 360,
          boxShadow: '0 24px 64px rgba(0,0,0,0.6)',
        }}>
          <div style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 26, letterSpacing: 1, marginBottom: 4 }}>
            {product.name}
          </div>
          {sizes && sizes.length > 0 && (
            <div style={{ fontSize: 12, color: 'var(--text2)', marginBottom: 12 }}>
              Sizes: {sizes.filter(Boolean).join(', ') || 'Standard'}
            </div>
          )}

          {/* Barcode Display */}
          <div style={{ background: '#fff', borderRadius: 12, padding: 20, display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 12, overflow: 'hidden' }}>
            {/* @ts-ignore */}
            <Barcode value={`AG-${product.id.slice(-6).toUpperCase()}`} width={2.5} height={80} displayValue={false} background="#fff" lineColor="#000" margin={0} />
          </div>
          <div style={{ fontSize: 11, color: 'var(--text3)', textAlign: 'center', marginBottom: 20, fontFamily: "'DM Mono', monospace" }}>
            AG-{product.id.slice(-6).toUpperCase()}
          </div>

          <div id="barcode-print-buttons" style={{ display: 'flex', gap: 10 }}>
            <Button variant="gold" style={{ flex: 1, justifyContent: 'center' }} onClick={() => {
              window.print();
              if (onPrint) onPrint();
            }}>
              ⎙ Print Barcode
            </Button>
            <Button variant="ghost" onClick={onClose}>Close</Button>
          </div>
        </div>
      </div>
    </>,
    document.body
  );
}
