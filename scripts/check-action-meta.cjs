// GitHub Marketplace refuses an action.yml whose description is 125 characters or longer.
'use strict';
const fs = require('node:fs');
const m = fs.readFileSync(require('node:path').join(__dirname, '..', 'action.yml'), 'utf8').match(/^description: '(.*)'$/m);
if (!m) { console.error('no top-level description'); process.exit(1); }
if (m[1].length >= 125) { console.error(`description is ${m[1].length} characters; Marketplace needs under 125`); process.exit(1); }
console.log(`description: ${m[1].length} characters`);
