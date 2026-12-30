const fs = require('fs'), path = require('path');
const ROOT = path.join(process.env.LOCALAPPDATA, 'Programs', 'learnharness', 'resources', 'server', 'standalone', '.next');
const dirs = [ROOT + '/server/chunks/ssr', ROOT + '/static/chunks'];
const words = ['All', 'Send', 'Dictate', 'Teaching', 'Practice', 'Start session', 'No sessions yet.', 'No sessions match.', 'What do you want to learn?', 'What do you want to practice?', 'Ask, answer, or steer the lesson…'];
for (const w of words) {
  const needle = '"' + w + '"';
  let total = 0; const ctxs = [];
  for (const dir of dirs) for (const n of fs.readdirSync(dir)) {
    if (!n.endsWith('.js')) continue;
    const s = fs.readFileSync(path.join(dir, n), 'utf8');
    let i = -1;
    while ((i = s.indexOf(needle, i + 1)) >= 0) {
      total++;
      if (ctxs.length < 6) ctxs.push(s.slice(Math.max(0, i - 55), i + needle.length + 25).replace(/\n/g, ' '));
    }
  }
  console.log('### "' + w + '" total=' + total);
  ctxs.forEach(c => console.log('   ' + c));
}
