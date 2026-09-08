const fs = require('fs');
const path = require('path');

const p = path.join(__dirname, 'app/(dashboard)/quotations/page.tsx');
let content = fs.readFileSync(p, 'utf8');

// Remove handleOutscan
content = content.replace(/const handleOutscan = async \(\) => \{[\s\S]*?showToast\('Out-scan failed \(insufficient stock or server error\)', 'error'\);\n    \}\n  \};\n/, '');

// Remove handlePayment
content = content.replace(/const handlePayment = async \(\) => \{[\s\S]*?showToast\('Payment failed to save', 'error'\);\n    \}\n  \};\n/, '');

// Remove the Confirm Out-Scan & Bill button
content = content.replace(/<button\s+type="button"\s+onClick=\{\(\) => \{\s+if \(cart\.length === 0\) \{ showToast\('Cart is empty', 'error'\); return; \}\s+handleOutscan\(\);\s+\}\}[\s\S]*?<\/button>\s*/, '');

fs.writeFileSync(p, content, 'utf8');
console.log('Fixed quotations page');
