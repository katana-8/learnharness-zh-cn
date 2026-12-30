// Extract UI strings by display-property context (safe, scoped)
const fs = require('fs');
const path = require('path');
const ROOT = path.join(process.env.LOCALAPPDATA, 'Programs', 'learnharness', 'resources', 'server', 'standalone', '.next');
const dirs = [path.join(ROOT, 'server', 'chunks', 'ssr'), path.join(ROOT, 'static', 'chunks')];

// display-only properties
const PROPS = ['children', 'label', 'description', '"aria-label"', 'ariaLabel', 'title', 'placeholder', 'hint', 'heading', 'text', 'header', 'note', 'body', 'emptyLabel', 'empty', 'button', 'subtitle', 'tooltip', 'cta', 'emptyText', 'emptyTitle', 'emptyBody', 'confirmLabel', 'cancelLabel'];
const propRe = new RegExp('(?:' + PROPS.join('|') + ')\\s*:\\s*"((?:[^"\\\\\\n]|\\\\.)*)"', 'g');

const map = new Map();
function add(s, file, prop, ctx) {
  if (!s || s.length < 2 || s.length > 400) return;
  if (!/[A-Za-z]/.test(s)) return;
  if (/[{}<>|@#^*`]/.test(s)) return;
  if (/\$\{/.test(s)) return;
  if (/^[a-z0-9-]+$/.test(s)) return;
  if (/^[A-Z][a-z]+ [A-Z][a-z]+$/.test(s) && false) return;
  let e = map.get(s);
  if (!e) { e = { n: 0, props: new Set(), files: new Set(), ctx: [] }; map.set(s, e); }
  e.n++; e.props.add(prop); e.files.add(file);
  if (e.ctx.length < 2) e.ctx.push(ctx.slice(-60));
}

let arrChildren = 0;
for (const dir of dirs) {
  for (const name of fs.readdirSync(dir)) {
    if (!name.endsWith('.js')) continue;
    const src = fs.readFileSync(path.join(dir, name), 'utf8');
    let m;
    propRe.lastIndex = 0;
    while ((m = propRe.exec(src)) !== null) {
      const prop = src.slice(Math.max(0, m.index - 0), m.index + 30).match(/^[A-Za-z"$-]+/);
      add(m[1], name, m[0].split(':')[0].trim(), src.slice(Math.max(0, m.index - 60), m.index));
    }
    // children arrays: children:["...", ...]
    const arrRe = /children:\[([^\]]{0,600})\]/g;
    while ((m = arrRe.exec(src)) !== null) {
      const inner = m[1];
      const strRe = /"((?:[^"\\\n]|\\.)*)"/g;
      let sm;
      while ((sm = strRe.exec(inner)) !== null) {
        if (/[A-Za-z]/.test(sm[1]) && /[A-Z]/.test(sm[1])) { arrChildren++; add(sm[1], name, 'children[]', src.slice(Math.max(0, m.index - 40), m.index)); }
      }
    }
  }
}
const arr = [...map.entries()].map(([s, e]) => ({ s, n: e.n, p: [...e.props].join(','), f: e.files.size, ctx: e.ctx }));
arr.sort((a, b) => b.n - a.n);
fs.writeFileSync(path.join(__dirname, 'ui-strings.json'), JSON.stringify(arr, null, 1), 'utf8');
console.log('unique UI strings:', arr.length, '| children-array hits:', arrChildren);
