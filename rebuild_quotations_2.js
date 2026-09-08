const fs = require('fs');
const path = require('path');

const srcPath = path.join(__dirname, 'app/(dashboard)/out-scan/page.tsx');
const destPath = path.join(__dirname, 'app/(dashboard)/quotations/page.tsx');

let content = fs.readFileSync(srcPath, 'utf8');

// NORMALIZE LINE ENDINGS to \n
content = content.replace(/\r\n/g, '\n');

// 1. Rename Component & Imports
content = content.replace('export default function OutScanPage() {', 'export default function QuotationsPage() {');
content = content.replace("AlertTriangle } from 'lucide-react';", "AlertTriangle, X, Save } from 'lucide-react';");

// 2. Change hook destructuring and state
content = content.replace(
  'const { products, scanLog, doOutscan, showToast } = useStore();',
  'const { products, quotations, addQuotation, showToast } = useStore();'
);
content = content.replace(
  'const [showProductDropdown, setShowProductDropdown] = useState(false);',
  'const [showProductDropdown, setShowProductDropdown] = useState(false);\n  const [viewQuotation, setViewQuotation] = useState<any>(null);'
);

// 3. Change Header & Titles
content = content.replace('<PageHeader title="Out-Scan Product" />', '<PageHeader title="Quotations" />');
content = content.replace('title="Out-Scan (Cart)"', 'title="Quotation Cart"');

// 4. Remove handleOutscan completely
content = content.replace(/const handleOutscan = async \(\) => \{[\s\S]*?showToast\('Out-scan failed \(insufficient stock or server error\)', 'error'\);\n    \}\n  \};\n/, '');

// 5. Replace handlePayment with handleSaveQuotation
content = content.replace(/const handlePayment = async \(\) => \{[\s\S]*?showToast\('Payment failed to save', 'error'\);\n    \}\n  \};\n/m, `const handleSaveQuotation = async () => {
    if (cart.length === 0) {
      showToast('Cart is empty', 'error');
      return;
    }
    if (!customer.trim()) {
      showToast('Customer name is required', 'error');
      return;
    }

    setIsPaying(true);
    try {
      let sub = 0;
      cart.forEach(c => { sub += c.subtotal; });
      const tax = applyTax ? sub * 0.18 : 0;
      const fin = sub + tax;

      const quotation = await addQuotation({
        customerName: customer,
        customerMobile: mobile,
        totalAmount: fin,
        taxAmount: tax,
        items: cart.map(c => ({
          productId: c.productId,
          productName: c.productName,
          size: c.size,
          qty: c.qty,
          price: c.activePrice,
          total: c.subtotal,
          priceType: c.priceType,
          hsn: c.hsn
        }))
      });

      if (quotation) {
        setBill({
          id: quotation.id,
          customer,
          customerMobile: mobile,
          time: new Date(),
          items: cart,
          subtotal: sub,
          taxAmount: tax,
          finalTotal: fin
        });
        setCart([]);
        setCustomer('');
        setMobile('');
        setGstNo('');
        setBillingAddress('');
        showToast('Quotation saved successfully!', 'success');
      }
    } catch (e) {
      showToast('Failed to save quotation', 'error');
    } finally {
      setIsPaying(false);
    }
  };
`);

// 6. Change the Primary Submit Button
content = content.replace(
  `<button
                type="button"
                onClick={() => {
                  if (cart.length === 0) { showToast('Cart is empty', 'error'); return; }
                  handleOutscan();
                }}
                style={{
                  flex: 1, padding: '12px 24px', fontSize: 14, fontWeight: 600, borderRadius: 8,
                  background: '#fef2f2', color: '#ef4444', border: '1px solid #fecaca', cursor: 'pointer',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8
                }}
              >
                <AlertTriangle size={18} /> Confirm Out-Scan & Bill
              </button>`,
  `<button
                type="button"
                onClick={() => {
                  if (cart.length === 0) { showToast('Cart is empty', 'error'); return; }
                  handleSaveQuotation();
                }}
                style={{
                  flex: 1, padding: '12px 24px', fontSize: 14, fontWeight: 600, borderRadius: 8,
                  background: 'var(--blue)', color: '#fff', border: 'none', cursor: 'pointer',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8
                }}
              >
                {isPaying ? 'Saving...' : <><Save size={18} /> Save & Preview Quotation</>}
              </button>`
);

// 7. Remove the "Payment" button from the Bill Preview completely, since we only need Print there
content = content.replace(/<Button\s+variant="green"[\s\S]*?onClick=\{handlePayment\}[\s\S]*?<\/Button>/, '');

// 8. Change "Generated Bill Preview" to "Quotation Preview"
content = content.replace('Generated Bill Preview', 'Quotation Preview');
content = content.replace('BILL / CASH MEMO', 'QUOTATION / ESTIMATE');

// 9. Replace Scan Activity Log with Quotations List
const scanLogRegex = /\{\/\* Scan log \*\/\}.*?<\/Card>/s;
const quotationsLogContent = `{/* Quotations List */}
        <Card>
          <CardHead
            title="Saved Quotations"
            right={
              <DateRangeFilter
                startDate={startDate}
                endDate={endDate}
                onStartDateChange={setStartDate}
                onEndDateChange={setEndDate}
              />
            }
          />
          <CardBody>
            {quotations.length === 0 ? (
              <EmptyState title="No quotations found" icon={<FileText size={48} />} />
            ) : (
              <Table>
                <thead>
                  <tr>
                    <th style={tdStyle}>Date</th>
                    <th style={tdStyle}>Time</th>
                    <th style={tdStyle}>Customer</th>
                    <th style={tdStyle}>Total</th>
                    <th style={tdStyle}>Status</th>
                    <th style={tdStyle}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filterByDateRange(quotations, startDate, endDate, 'time')
                    .slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage)
                    .map((q, idx) => (
                    <tr key={idx}>
                      <td style={tdStyle}>{new Date(q.time).toLocaleDateString('en-IN')}</td>
                      <td style={tdStyle}>{new Date(q.time).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}</td>
                      <td style={tdStyle}>{q.customerName}</td>
                      <td style={tdMonoStyle}>₹{q.totalAmount.toLocaleString('en-IN')}</td>
                      <td style={tdStyle}>
                        {q.isConverted ? <Pill variant="green">Converted</Pill> : <Pill variant="out">Pending</Pill>}
                      </td>
                      <td style={tdStyle}>
                        <Button variant="ghost" size="sm" onClick={() => {
                            setViewQuotation(q);
                        }}>View</Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            )}
            {filterByDateRange(quotations, startDate, endDate, 'time').length > 0 && (
              <Pagination
                currentPage={currentPage}
                totalPages={Math.ceil(filterByDateRange(quotations, startDate, endDate, 'time').length / itemsPerPage)}
                onPageChange={setCurrentPage}
              />
            )}
          </CardBody>
        </Card>`;

content = content.replace(scanLogRegex, quotationsLogContent);

// 10. Add the Modal before </>
const modalCode = `
      {viewQuotation && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.5)', zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
          <div style={{ background: '#fff', borderRadius: 12, width: '100%', maxWidth: 800, maxHeight: '90vh', display: 'flex', flexDirection: 'column', overflow: 'hidden', boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)' }}>
            <div style={{ padding: '16px 24px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--bg2)' }}>
              <div style={{ fontWeight: 600, fontSize: 16 }}>Quotation Details</div>
              <button onClick={() => setViewQuotation(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text3)' }}><X size={20} /></button>
            </div>
            
            <div style={{ padding: 24, overflowY: 'auto', flex: 1 }} id="print-bill-area" className="modal-print-area">
              <div className="bill-preview" style={{ padding: 16, border: '2px solid #000', borderRadius: 8, fontFamily: "'Times New Roman', serif", color: '#000', background: '#fff' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '2px solid #000', paddingBottom: 12, marginBottom: 16 }}>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 14, textTransform: 'uppercase', letterSpacing: 1 }}>QUOTATION / ESTIMATE</div>
                    <h1 style={{ margin: '4px 0', fontSize: 32, fontWeight: 800, letterSpacing: 1 }}>AG ENTERPRISES</h1>
                    <div style={{ fontSize: 14, fontWeight: 600 }}>Paints & Painting Services</div>
                    <div style={{ fontSize: 13, marginTop: 4 }}>Opp. Government Hospital, Near Union Bank, Saidapur 585221</div>
                    <div style={{ fontSize: 13 }}>Phone: +91 86604 11135</div>
                  </div>
                  <div style={{ textAlign: 'right', fontSize: 14, lineHeight: 1.6 }}>
                    <div><strong>Date:</strong> {new Date(viewQuotation.time).toLocaleDateString('en-IN', { month: '2-digit', day: '2-digit', year: 'numeric' })}</div>
                    <div><strong>Time:</strong> {new Date(viewQuotation.time).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}</div>
                  </div>
                </div>

                {viewQuotation.customerName && (
                  <div style={{ marginBottom: 16, fontSize: 15 }}>
                    <strong>Customer Name:</strong> {viewQuotation.customerName} {viewQuotation.customerMobile && \`(+91 \${viewQuotation.customerMobile})\`}
                  </div>
                )}

                <table style={{ width: '100%', borderCollapse: 'collapse', border: '2px solid #000', fontSize: 14, marginBottom: 0 }}>
                  <thead>
                    <tr style={{ borderBottom: '2px solid #000' }}>
                      <th style={{ padding: 8, borderRight: '1px solid #000', textAlign: 'center', width: 60 }}>SL.No</th>
                      <th style={{ padding: 8, borderRight: '1px solid #000', textAlign: 'left' }}>PARTICULARS</th>
                      <th style={{ padding: 8, borderRight: '1px solid #000', textAlign: 'center', width: 80 }}>HSN</th>
                      <th style={{ padding: 8, borderRight: '1px solid #000', textAlign: 'center', width: 80 }}>SIZE</th>
                      <th style={{ padding: 8, borderRight: '1px solid #000', textAlign: 'center', width: 60 }}>QTY</th>
                      <th style={{ padding: 8, borderRight: '1px solid #000', textAlign: 'right', width: 100 }}>RATE</th>
                      <th style={{ padding: 8, textAlign: 'right', width: 120 }}>AMOUNT (₹)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {viewQuotation.items.map((item: any, idx: number) => (
                      <tr key={idx} style={{ borderBottom: '1px solid #000' }}>
                        <td style={{ padding: 8, borderRight: '1px solid #000', textAlign: 'center' }}>{idx + 1}</td>
                        <td style={{ padding: 8, borderRight: '1px solid #000' }}>{item.productName}</td>
                        <td style={{ padding: 8, borderRight: '1px solid #000', textAlign: 'center' }}>{item.hsn || '-'}</td>
                        <td style={{ padding: 8, borderRight: '1px solid #000', textAlign: 'center' }}>{item.size || '-'}</td>
                        <td style={{ padding: 8, borderRight: '1px solid #000', textAlign: 'center' }}>{item.qty}</td>
                        <td style={{ padding: 8, borderRight: '1px solid #000', textAlign: 'right' }}>{item.price.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                        <td style={{ padding: 8, textAlign: 'right' }}>{item.total.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                      </tr>
                    ))}
                    <tr style={{ borderTop: '2px solid #000' }}>
                      <td colSpan={5} style={{ borderRight: '1px solid #000' }}></td>
                      <td style={{ padding: 8, borderRight: '1px solid #000', fontWeight: 'bold', textAlign: 'right' }}>Subtotal:</td>
                      <td style={{ padding: 8, textAlign: 'right' }}>{(viewQuotation.totalAmount - (viewQuotation.taxAmount || 0)).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                    </tr>
                    <tr>
                      <td colSpan={5} style={{ borderRight: '1px solid #000' }}></td>
                      <td style={{ padding: 8, borderRight: '1px solid #000', fontWeight: 'bold', textAlign: 'right' }}>TAX (18%):</td>
                      <td style={{ padding: 8, textAlign: 'right' }}>{(viewQuotation.taxAmount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                    </tr>
                    <tr style={{ borderTop: '2px solid #000' }}>
                      <td colSpan={5} style={{ borderRight: '1px solid #000' }}></td>
                      <td style={{ padding: 8, borderRight: '1px solid #000', fontWeight: 'bold', fontSize: 16, textAlign: 'right' }}>TOTAL AMOUNT:</td>
                      <td style={{ padding: 8, fontWeight: 'bold', fontSize: 16, textAlign: 'right' }}>{viewQuotation.totalAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            <div style={{ padding: '16px 24px', borderTop: '1px solid var(--border)', display: 'flex', gap: 12, background: 'var(--bg2)' }} id="print-bill-buttons">
              <Button variant="ghost" style={{ flex: 1 }} onClick={() => {
                window.print();
                showToast('Quotation sent to printer', 'info');
              }}>
                ⎙ Print
              </Button>
              {!viewQuotation.isConverted && (
                <Button variant="green" style={{ flex: 1 }} onClick={() => {
                  window.location.href = \`/out-scan?quotationId=\${viewQuotation.id}\`;
                }}>
                  🛒 Convert to Order
                </Button>
              )}
            </div>
          </div>
        </div>
      )}
`;

content = content.replace(/<\/>\s*\);\s*}\s*$/, modalCode + '\n    </>\n  );\n}\n');

fs.writeFileSync(destPath, content, 'utf8');
console.log('Rebuild complete natively!');
