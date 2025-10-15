const fs = require('fs');
const content = fs.readFileSync('googleNewsService.orig.js', 'utf8');
const start = content.indexOf('console.log(`Using internal API: ${apiUrl}`);');
console.log('start index', start);
if (start !== -1) {
  const snippet = content.slice(start - 200, start + 400);
  console.log(snippet);
}
