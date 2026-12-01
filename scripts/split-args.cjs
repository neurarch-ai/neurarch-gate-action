// Split a string into arguments the way a POSIX shell would for quoting
// ('single', "double" with \" \\ \$ \` escapes, and backslash outside quotes),
// without expanding or running anything. Prints each argument followed by NUL.
// Exits 2 with a message on an unterminated quote, so a typo never silently
// drops the arguments.
'use strict';
const s = process.argv[2] ?? '';
const out = [];
let cur = '', has = false, i = 0;
while (i < s.length) {
  const c = s[i];
  if (/\s/.test(c)) { if (has) { out.push(cur); cur = ''; has = false; } i++; continue; }
  has = true;
  if (c === "'") {
    const j = s.indexOf("'", i + 1);
    if (j === -1) { process.stderr.write('unterminated single quote in args\n'); process.exit(2); }
    cur += s.slice(i + 1, j); i = j + 1; continue;
  }
  if (c === '"') {
    i++;
    for (;;) {
      if (i >= s.length) { process.stderr.write('unterminated double quote in args\n'); process.exit(2); }
      const d = s[i];
      if (d === '"') { i++; break; }
      if (d === '\\' && i + 1 < s.length && '"\\$`'.includes(s[i + 1])) { cur += s[i + 1]; i += 2; continue; }
      cur += d; i++;
    }
    continue;
  }
  if (c === '\\' && i + 1 < s.length) { cur += s[i + 1]; i += 2; continue; }
  cur += c; i++;
}
if (has) out.push(cur);
process.stdout.write(out.map(a => a + '\0').join(''));
