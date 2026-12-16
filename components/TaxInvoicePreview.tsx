'use client';

import { numberToWords } from '@/lib/numberToWords';
import { useStore } from '@/context/StoreContext';

export interface TaxInvoiceItem {
  productName: string;
  size?: string;
  color?: string;
  hsn?: string;
  qty: number;
  rate: number;
  amount: number;
}

interface TaxInvoicePreviewProps {
  title?: 'TAX INVOICE' | 'INVOICE' | 'QUOTATION';
  invoiceNumber?: string;
  invoiceDate: Date | string;
  customerName?: string;
  customerMobile?: string;
  customerGst?: string;
  items: TaxInvoiceItem[];
  taxAmount?: number;
  isPaid?: boolean;
}

export function TaxInvoicePreview({
  title,
  invoiceNumber = '000001',
  invoiceDate,
  customerName,
  customerMobile,
  customerGst,
  items,
  taxAmount = 0,
  isPaid = true,
}: TaxInvoicePreviewProps) {
  const { storeSettings } = useStore();
  const hasTax = (taxAmount || 0) > 0;
  const resolvedTitle = title || (hasTax ? 'TAX INVOICE' : 'INVOICE');

  const dateObj = invoiceDate ? new Date(invoiceDate) : new Date();
  const formattedDate = isNaN(dateObj.getTime())
    ? new Date().toLocaleDateString('en-IN', { day: '2-digit', month: '2-digit', year: 'numeric' })
    : dateObj.toLocaleDateString('en-IN', { day: '2-digit', month: '2-digit', year: 'numeric' });

  const subTotal = Number(items.reduce((sum, i) => sum + Number(i.amount || 0), 0).toFixed(2));
  const cgstTotal = hasTax ? Number((subTotal * 0.09).toFixed(2)) : 0;
  const sgstTotal = hasTax ? Number((subTotal * 0.09).toFixed(2)) : 0;
  const rawTotal = Number((subTotal + cgstTotal + sgstTotal).toFixed(2));
  const roundedTotal = Math.round(rawTotal);
  const rounding = Number((roundedTotal - rawTotal).toFixed(2));
  const paymentMade = isPaid ? roundedTotal : 0;
  const balanceDue = isPaid ? 0 : roundedTotal;

  const fmt = (n: number) => n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  return (
    <div
      className="bill-preview"
      style={{
        padding: 0,
        border: '1px solid #6b7280',
        fontFamily: "'Segoe UI', Tahoma, Geneva, Verdana, sans-serif",
        color: '#111827',
        background: '#ffffff',
      }}
    >
      {/* Top Header Row */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-end',
          padding: '14px 16px',
          borderBottom: '1px solid #6b7280',
          gap: 16,
          flexWrap: 'wrap',
        }}
      >
        <div>
          <div style={{ fontSize: 18, fontWeight: 700, marginBottom: 4, color: '#000' }}>
            {storeSettings.companyName || 'AG Enterprises'}
          </div>
          <div style={{ fontSize: 12, lineHeight: 1.45, color: '#1f2937' }}>
            {storeSettings.address && <>{storeSettings.address}<br /></>}
            {storeSettings.gstin && <><strong>GSTIN:</strong> {storeSettings.gstin}<br /></>}
            {storeSettings.phone && <><strong>Phone:</strong> {storeSettings.phone}</>}
          </div>
        </div>
        <div style={{ textAlign: 'right' }}>
          <h2 style={{ margin: 0, fontSize: 28, fontWeight: 500, letterSpacing: 0.5, color: '#000' }}>
            {resolvedTitle}
          </h2>
        </div>
      </div>

      {/* Invoice Metadata Row */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          borderBottom: '1px solid #6b7280',
          fontSize: 12,
        }}
      >
        <div
          style={{
            padding: '10px 16px',
            borderRight: '1px solid #6b7280',
            display: 'grid',
            gridTemplateColumns: '130px 1fr',
            rowGap: 4,
          }}
        >
          <span>#</span>
          <strong>: {invoiceNumber}</strong>
          <span>Invoice Date</span>
          <strong>: {formattedDate}</strong>
          <span>Terms</span>
          <strong>: Due on Receipt</strong>
          <span>Due Date</span>
          <strong>: {formattedDate}</strong>
        </div>
        <div
          style={{
            padding: '10px 16px',
            display: 'grid',
            gridTemplateColumns: '130px 1fr',
            alignContent: 'start',
            rowGap: 4,
          }}
        >
          <span>Place Of Supply</span>
          <strong>: {storeSettings.placeOfSupply || 'Karnataka (29)'}</strong>
        </div>
      </div>

      {/* Customer Strip */}
      <div
        style={{
          padding: '10px 16px',
          borderBottom: '1px solid #6b7280',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 12,
          fontSize: 13,
        }}
      >
        <div>
          <span style={{ fontWeight: 700, textTransform: 'uppercase' }}>
            {customerName || 'Walk-in Customer'}
          </span>
          {customerMobile && (
            <span style={{ marginLeft: 12, fontSize: 12, color: '#374151' }}>
              Phone: +91 {customerMobile}
            </span>
          )}
        </div>
        {customerGst && (
          <div style={{ fontSize: 12 }}>
            <strong>GSTIN:</strong> {customerGst}
          </div>
        )}
      </div>

      {/* Items Table */}
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
        <thead>
          <tr style={{ backgroundColor: '#f3f4f6', borderBottom: '1px solid #6b7280' }}>
            <th rowSpan={2} style={{ padding: '6px 8px', borderRight: '1px solid #6b7280', textAlign: 'center', width: 36, fontWeight: 600 }}>#</th>
            <th rowSpan={2} style={{ padding: '6px 8px', borderRight: '1px solid #6b7280', textAlign: 'left', fontWeight: 600 }}>Description</th>
            <th rowSpan={2} style={{ padding: '6px 8px', borderRight: '1px solid #6b7280', textAlign: 'center', width: 78, fontWeight: 600 }}>HSN/SAC</th>
            <th rowSpan={2} style={{ padding: '6px 8px', borderRight: '1px solid #6b7280', textAlign: 'center', width: 64, fontWeight: 600 }}>Qty</th>
            <th rowSpan={2} style={{ padding: '6px 8px', borderRight: '1px solid #6b7280', textAlign: 'right', width: 82, fontWeight: 600 }}>Rate</th>
            <th colSpan={2} style={{ padding: '4px 8px', borderRight: '1px solid #6b7280', borderBottom: '1px solid #6b7280', textAlign: 'center', fontWeight: 600 }}>CGST</th>
            <th colSpan={2} style={{ padding: '4px 8px', borderRight: '1px solid #6b7280', borderBottom: '1px solid #6b7280', textAlign: 'center', fontWeight: 600 }}>SGST</th>
            <th rowSpan={2} style={{ padding: '6px 8px', textAlign: 'right', width: 92, fontWeight: 600 }}>Amount</th>
          </tr>
          <tr style={{ backgroundColor: '#f3f4f6', borderBottom: '1px solid #6b7280' }}>
            <th style={{ padding: '4px 6px', borderRight: '1px solid #6b7280', textAlign: 'center', width: 42, fontWeight: 600 }}>%</th>
            <th style={{ padding: '4px 6px', borderRight: '1px solid #6b7280', textAlign: 'right', width: 64, fontWeight: 600 }}>Amt</th>
            <th style={{ padding: '4px 6px', borderRight: '1px solid #6b7280', textAlign: 'center', width: 42, fontWeight: 600 }}>%</th>
            <th style={{ padding: '4px 6px', borderRight: '1px solid #6b7280', textAlign: 'right', width: 64, fontWeight: 600 }}>Amt</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item, idx) => {
            const taxPct = hasTax ? 9 : 0;
            const itemAmt = Number(item.amount || 0);
            const itemTax = hasTax ? Number((itemAmt * 0.09).toFixed(2)) : 0;

            return (
              <tr key={idx} style={{ borderBottom: '1px solid #d1d5db' }}>
                <td style={{ padding: '8px', borderRight: '1px solid #6b7280', textAlign: 'center', verticalAlign: 'top' }}>
                  {idx + 1}
                </td>
                <td style={{ padding: '8px', borderRight: '1px solid #6b7280', verticalAlign: 'top' }}>
                  <div style={{ fontWeight: 500 }}>{item.productName}</div>
                  {(item.color || item.size) && (
                    <div style={{ fontSize: 11, color: '#4b5563', marginTop: 2 }}>
                      {item.color && item.size
                        ? `${item.color}  |  Size: ${item.size}`
                        : item.color
                          ? item.color
                          : `Size: ${item.size}`}
                    </div>
                  )}
                </td>
                <td style={{ padding: '8px', borderRight: '1px solid #6b7280', textAlign: 'center', verticalAlign: 'top' }}>
                  {item.hsn || '-'}
                </td>
                <td style={{ padding: '8px', borderRight: '1px solid #6b7280', textAlign: 'center', verticalAlign: 'top' }}>
                  <div>{Number(item.qty).toFixed(2)}</div>
                  <div style={{ fontSize: 10.5, color: '#4b5563' }}>Nos</div>
                </td>
                <td style={{ padding: '8px', borderRight: '1px solid #6b7280', textAlign: 'right', verticalAlign: 'top' }}>
                  {fmt(item.rate)}
                </td>
                <td style={{ padding: '8px 6px', borderRight: '1px solid #6b7280', textAlign: 'center', verticalAlign: 'top' }}>
                  {taxPct}%
                </td>
                <td style={{ padding: '8px 6px', borderRight: '1px solid #6b7280', textAlign: 'right', verticalAlign: 'top' }}>
                  {fmt(itemTax)}
                </td>
                <td style={{ padding: '8px 6px', borderRight: '1px solid #6b7280', textAlign: 'center', verticalAlign: 'top' }}>
                  {taxPct}%
                </td>
                <td style={{ padding: '8px 6px', borderRight: '1px solid #6b7280', textAlign: 'right', verticalAlign: 'top' }}>
                  {fmt(itemTax)}
                </td>
                <td style={{ padding: '8px', textAlign: 'right', verticalAlign: 'top', fontWeight: 500 }}>
                  {fmt(itemAmt)}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>

      {/* Footer Totals & Words */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 310px',
          borderTop: '1px solid #6b7280',
        }}
      >
        {/* Left: Total in Words & Thanks */}
        <div
          style={{
            padding: '14px 16px',
            borderRight: '1px solid #6b7280',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
          }}
        >
          <div>
            <div style={{ fontSize: 11.5, color: '#374151', marginBottom: 4 }}>Total In Words</div>
            <div style={{ fontSize: 12.5, fontWeight: 700, fontStyle: 'italic', color: '#000' }}>
              {numberToWords(roundedTotal)} {roundedTotal === 1 ? 'Rupee' : 'Rupees'} Only
            </div>
            <div style={{ fontSize: 12, marginTop: 14, color: '#1f2937' }}>
              Thanks for your business.
            </div>
          </div>
        </div>

        {/* Right: SubTotal, CGST, SGST, Rounding, Total, Payment Made, Balance Due + Signature Box */}
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ padding: '10px 16px', fontSize: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5 }}>
              <span>Sub Total</span>
              <span>{fmt(subTotal)}</span>
            </div>
            {hasTax && (
              <>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5 }}>
                  <span>CGST9 (9%)</span>
                  <span>{fmt(cgstTotal)}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5 }}>
                  <span>SGST9 (9%)</span>
                  <span>{fmt(sgstTotal)}</span>
                </div>
              </>
            )}
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5 }}>
              <span>Rounding</span>
              <span>{rounding > 0 ? `+${rounding.toFixed(2)}` : rounding.toFixed(2)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5, fontWeight: 700, fontSize: 13 }}>
              <span>Total</span>
              <span>₹{fmt(roundedTotal)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5, color: '#dc2626' }}>
              <span>Payment Made</span>
              <span>{paymentMade > 0 ? `(-) ${fmt(paymentMade)}` : '0.00'}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, fontSize: 13 }}>
              <span>Balance Due</span>
              <span>₹{fmt(balanceDue)}</span>
            </div>
          </div>

          {/* Signature / Stamp Box */}
          <div
            style={{
              borderTop: '1px solid #6b7280',
              minHeight: 74,
              padding: '8px 16px',
              display: 'flex',
              alignItems: 'flex-end',
              justifyContent: 'center',
              fontSize: 11,
              color: '#6b7280',
            }}
          >
            Authorized Signatory
          </div>
        </div>
      </div>
    </div>
  );
}
