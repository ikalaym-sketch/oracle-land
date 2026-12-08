// 發佈前檢查 0：改到的 JS 不能有「沒定義的變數」（搬移程式段時漏帶小工具會在這裡抓到）
// 需要 eslint 8（找不到就跳過並提示）。用法：node tools/check_undef.js js/a.js js/b.js
let Linter; for (const p of ['eslint', '/home/claude/work/node_modules/eslint']) { try { ({ Linter } = require(p)); break; } catch (e) {} }
if (!Linter) { console.log('UNDEF SKIP（沒有 eslint）'); process.exit(0); }
const fs = require('fs'), L = new Linter(), bad = [];
for (const f of process.argv.slice(2)) { if (!/\.js$/.test(f) || !fs.existsSync(f)) continue;
  const m = L.verify(fs.readFileSync(f, 'utf8'), { env: { browser: true, es2022: true }, parserOptions: { ecmaVersion: 2022 }, globals: { G: 'writable' }, rules: { 'no-undef': 2 } });
  for (const x of m) bad.push(f + ':' + x.line + ' ' + x.message); }
if (bad.length) { console.log('UNDEF FAIL\n- ' + bad.slice(0, 30).join('\n- ')); process.exit(1); } console.log('UNDEF OK');
