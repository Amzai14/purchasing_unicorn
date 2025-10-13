// Script pour ajouter 'use client' aux pages qui utilisent des hooks
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const pagesToFix = [
  'app/familles-achat/logistique-transport/page.js',
  'app/familles-achat/marketing-communication/page.js',
  'app/familles-achat/prestations-intellectuelles-experts/page.js',
  'app/familles-achat/ressources-humaines-formation/page.js',
  'app/feeds/add/page.js',
  'app/feeds/[id]/page.js',
  'app/search/page.js',

  'app/collections/page.js',
  'app/bookmarks/page.js',
  'app/share/[token]/page.js',
  'app/admin/quotas/page.js'
];

pagesToFix.forEach(pagePath => {
  const fullPath = path.join(process.cwd(), pagePath);
  if (fs.existsSync(fullPath)) {
    const content = fs.readFileSync(fullPath, 'utf8');
    if (!content.startsWith("'use client';")) {
      const newContent = "'use client';\n\n" + content;
      fs.writeFileSync(fullPath, newContent);
      console.log(`Fixed: ${pagePath}`);
    } else {
      console.log(`Already fixed: ${pagePath}`);
    }
  } else {
    console.log(`Not found: ${pagePath}`);
  }
});

console.log('Done fixing use client directives!');