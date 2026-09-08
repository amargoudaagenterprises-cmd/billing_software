const fs = require('fs');
const path = require('path');

const srcPath = path.join(__dirname, 'app/(dashboard)/out-scan/page.tsx');
const destPath = path.join(__dirname, 'app/(dashboard)/quotations/page.tsx');

let content = fs.readFileSync(srcPath, 'utf8');

// 1. Rename Component
content = content.replace('export default function OutScanPage() {', 'export default function QuotationsPage() {');

// 2. Change hook destructuring
content = content.replace(
  'const { products, scanLog, doOutscan, showToast } = useStore();',
  'const { products, quotations, addQuotation, showToast } = useStore();'
);

// 3. Change Header
content = content.replace('<PageHeader title="Out-Scan Product" />', '<PageHeader title="Quotations" />');

// 4. Change "Out-Scan" to "Quotation" in titles
content = content.replace('title="Out-Scan (Cart)"', 'title="Quotation Cart"');

// 5. Remove doOutscan check in handlePayment and replace with addQuotation
content = content.replace(/const handlePayment = async \(\) => \{[\s\S]*?showToast\('Order created successfully!', 'success'\);\n      \}\n/m, `const handleSaveQuotation = async () => {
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
`);

content = content.replace(/onClick={handlePayment}/g, 'onClick={handleSaveQuotation}');
content = content.replace(/{isPaying \? '✔ Payed' : 'Payment'}/g, "{isPaying ? '✔ Saved' : 'Save & Print Quotation'}");

// 6. Change "Generated Bill Preview" to "Quotation Preview"
content = content.replace('Generated Bill Preview', 'Quotation Preview');
content = content.replace('BILL / CASH MEMO', 'QUOTATION / ESTIMATE');

// 7. Replace Scan Activity Log with Quotations List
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
                            setCustomer(q.customerName);
                            setMobile(q.customerMobile || '');
                            const newCart = q.items.map(item => ({
                                productId: item.productId,
                                productName: item.productName,
                                size: item.size,
                                qty: item.qty,
                                activePrice: item.price,
                                priceType: item.priceType,
                                subtotal: item.total,
                                hsn: item.hsn
                            }));
                            setCart(newCart);
                            showToast('Quotation loaded into cart', 'info');
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}>Load to Cart</Button>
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

fs.writeFileSync(destPath, content, 'utf8');
console.log('Done!');
