const fs = require('fs');
const path = require('path');

const p = path.join(__dirname, 'app/(dashboard)/quotations/page.tsx');
let content = fs.readFileSync(p, 'utf8');

// The modal code starts at `{viewQuotation && (` and ends right before `    </>` where I injected it.

const startMarker = "      {viewQuotation && (";
const startIndex = content.indexOf(startMarker);

if (startIndex !== -1) {
  // Find the end of the modal code.
  const endMarker = "      )}\n";
  const endIndex = content.indexOf(endMarker, startIndex);
  
  if (endIndex !== -1) {
    const fullModalString = content.substring(startIndex, endIndex + endMarker.length);
    
    // Remove it from its current position
    content = content.replace(fullModalString, "");
    
    // Now put it right before the final `    </>`
    // The final characters of the file are `    </>\n  );\n}\n` (or similar)
    const finalTagMatch = content.match(/<\/>\s*\);\s*}\s*$/);
    if (finalTagMatch) {
      content = content.replace(finalTagMatch[0], fullModalString + "\n    </>\n  );\n}\n");
      fs.writeFileSync(p, content, 'utf8');
      console.log('Fixed modal position');
    } else {
      console.log('Could not find final tag');
    }
  } else {
    console.log('Could not find end marker');
  }
} else {
  console.log('Could not find start marker');
}
