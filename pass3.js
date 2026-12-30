// Pass 3: settings residuals — global quoted literals + template prefix
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const ROOT = path.join(process.env.LOCALAPPDATA, 'Programs', 'learnharness', 'resources', 'server', 'standalone', '.next');
const BACKUP = path.join(__dirname, 'backup');
const dirs = [
  { dir: path.join(ROOT, 'server', 'chunks', 'ssr'), rel: 'server/chunks/ssr' },
  { dir: path.join(ROOT, 'static', 'chunks'), rel: 'static/chunks' },
];
const map = JSON.parse(fs.readFileSync(path.join(__dirname, 'map3.json'), 'utf8'));
const entries = Object.entries(map).map(([en, zh]) => ['"' + en + '"', '"' + zh + '"']);
entries.push(['Version ${', '版本 ${']); // template literal prefix (display)
let filesChanged = 0, total = 0; const perKey = {}; const errors = [];
for (const { dir, rel } of dirs) {
  for (const name of fs.readdirSync(dir)) {
    if (!name.endsWith('.js')) continue;
    const fp = path.join(dir, name);
    const src = fs.readFileSync(fp, 'utf8');
    let out = src, c = 0;
    for (const [from, to] of entries) {
      if (out.includes(from)) {
        const n = out.split(from).length - 1;
        out = out.split(from).join(to);
        c += n; perKey[from] = (perKey[from] || 0) + n;
      }
    }
    if (c > 0) {
      try { new vm.Script(out, { filename: name }); } catch (e) { errors.push(name + ': ' + e.message); continue; }
      const bp = path.join(BACKUP, rel, name);
      fs.mkdirSync(path.dirname(bp), { recursive: true });
      if (!fs.existsSync(bp)) fs.copyFileSync(fp, bp);
      fs.writeFileSync(fp, out, 'utf8');
      filesChanged++; total += c;
    }
  }
}
console.log('pass3 files changed:', filesChanged, '| replacements:', total);
console.log('per key:', JSON.stringify(perKey));
if (errors.length) console.log('SYNTAX ERRORS:\n' + errors.join('\n'));
if (errors.length) process.exitCode = 1;
