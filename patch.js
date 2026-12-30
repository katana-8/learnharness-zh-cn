// Apply zh-CN map to LearnHarness UI chunks (display-property scoped), with backup + syntax check
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.join(process.env.LOCALAPPDATA, 'Programs', 'learnharness', 'resources', 'server', 'standalone', '.next');
const BACKUP = path.join(__dirname, 'backup');
const dirs = [
  { dir: path.join(ROOT, 'server', 'chunks', 'ssr'), rel: 'server/chunks/ssr' },
  { dir: path.join(ROOT, 'static', 'chunks'), rel: 'static/chunks' },
];
const map = JSON.parse(fs.readFileSync(path.join(__dirname, 'map.json'), 'utf8'));
const keys = new Set(Object.keys(map));
const hit = new Map(); // key -> count

const PROPS = '(?:children|label|description|"aria-label"|ariaLabel|title|placeholder|hint|heading|text|header|note|body|emptyLabel|empty|button|subtitle|tooltip|cta|emptyText|emptyTitle|emptyBody|confirmLabel|cancelLabel|roster)';
const propRe = new RegExp('(' + PROPS + '\\s*:\\s*)"((?:[^"\\\\\\n]|\\\\.)*)"', 'g');
const arrRe = /children:\[([^\]]*)\]/g;
const strRe = /"((?:[^"\\\n]|\\.)*)"/g;

function zh(s) { return map[s]; }

let filesChanged = 0, totalRepl = 0;
const changedFiles = [];
const errors = [];

for (const { dir, rel } of dirs) {
  for (const name of fs.readdirSync(dir)) {
    if (!name.endsWith('.js')) continue;
    const fp = path.join(dir, name);
    const src = fs.readFileSync(fp, 'utf8');
    let count = 0;
    let out = src.replace(propRe, (m, p1, s) => {
      if (keys.has(s)) { count++; hit.set(s, (hit.get(s) || 0) + 1); return p1 + '"' + zh(s) + '"'; }
      return m;
    });
    out = out.replace(arrRe, (m, inner) => {
      const ni = inner.replace(strRe, (mm, s) => {
        if (keys.has(s)) { count++; hit.set(s, (hit.get(s) || 0) + 1); return '"' + zh(s) + '"'; }
        return mm;
      });
      return 'children:[' + ni + ']';
    });
    if (count > 0) {
      // syntax check before writing
      try { new vm.Script(out, { filename: name }); }
      catch (e) { errors.push(name + ': ' + e.message); continue; }
      // backup original
      const bp = path.join(BACKUP, rel, name);
      fs.mkdirSync(path.dirname(bp), { recursive: true });
      if (!fs.existsSync(bp)) fs.copyFileSync(fp, bp);
      fs.writeFileSync(fp, out, 'utf8');
      filesChanged++; totalRepl += count;
      changedFiles.push(rel + '/' + name + ' (' + count + ')');
    }
  }
}

const missed = [...keys].filter(k => !hit.has(k));
console.log('files changed:', filesChanged, '| replacements:', totalRepl);
console.log('map keys used:', hit.size, '/', keys.size);
if (errors.length) console.log('SYNTAX ERRORS (skipped):\n' + errors.join('\n'));
if (missed.length) {
  fs.writeFileSync(path.join(__dirname, 'missed.json'), JSON.stringify(missed, null, 1), 'utf8');
  console.log('missed keys:', missed.length, '(saved to missed.json)');
}
fs.writeFileSync(path.join(__dirname, 'changed-files.txt'), changedFiles.join('\n'), 'utf8');
if (errors.length) process.exitCode = 1;
