const fs = require('fs');
const path = require('path');

const p = path.join(__dirname, 'app/(dashboard)/quotations/page.tsx');
let content = fs.readFileSync(p, 'utf8');

// The modal code starts at `{viewQuotation && (` and ends right before `    </>` where I injected it.
// Actually it's easier to use regex or string methods.

const startMarker = "      {viewQuotation && (";
const startIndex = content.indexOf(startMarker);

if (startIndex !== -1) {
  // Find the end of the modal code.
  // The modal code I injected ends with:
  // `      )}`
  // `\n    </>`
  
  const endMarker = "      )}\n";
  const endIndex = content.indexOf(endMarker, startIndex);
  
  if (endIndex !== -1) {
    const fullModalString = content.substring(startIndex, endIndex + endMarker.length);
    
    // Remove it from its current position
    content = content.replace(fullModalString, "");
    
    // Now put it right before the final `    </>\n  );\n}`
    const finalTagIndex = content.lastIndexOf('    </>\n  );\n}');
    if (finalTagIndex !== -1) {
      content = content.substring(0, finalTagIndex) + fullModalString + content.substring(finalTagIndex);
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
