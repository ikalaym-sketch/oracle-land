// 發佈前檢查 0：改到的 JS 不能有「沒定義的變數」（搬移程式段時漏帶小工具會在這裡抓到）
// 需要 eslint 8（找不到就跳過並提示）。用法：node tools/check_undef.js js/a.js js/b.js
let Linter; for (const p of ['eslint', '/home/claude/work/node_modules/eslint']) { try { ({ Linter } = require(p)); break; } catch (e) {} }
if (!Linter) { console.log('UNDEF SKIP（沒有 eslint）'); process.exit(0); }
const fs = require('fs'), path = require('path'), L = new Linter(), bad = [];
/* 經典 <script> 的頂層 const/let/function 會跨檔共用（例：06 的 AGAIN），先收集起來當全域 */
const GL = { G: 'writable' }; try { const M = JSON.parse(fs.readFileSync(path.join(__dirname, '../js/manifest.json'), 'utf8'));
  for (const x of M.files) { if (!x.on) continue; const src = fs.readFileSync(path.join(__dirname, '../js', x.f), 'utf8');
    for (const m of src.matchAll(/^(?:const|let|var|function|class)\s+([\w$]+)/gm)) GL[m[1]] = 'readonly'; } } catch (e) {}
/* 沒給檔名＝查清單裡的全部檔案（原本會什麼都不查就印 OK） */
const LIST = process.argv.length > 2 ? process.argv.slice(2) : JSON.parse(fs.readFileSync(path.join(__dirname, '../js/manifest.json'), 'utf8')).files.map(x => path.join(__dirname, '../js', x.f));
for (const f of LIST) { if (!/\.js$/.test(f) || !fs.existsSync(f)) continue;
  const m = L.verify(fs.readFileSync(f, 'utf8'), { env: { browser: true, es2022: true }, parserOptions: { ecmaVersion: 2022 }, globals: GL, rules: { 'no-undef': 2 } });
  for (const x of m) bad.push(f + ':' + x.line + ' ' + x.message); }
if (bad.length) { console.log('UNDEF FAIL\n- ' + bad.slice(0, 30).join('\n- ')); process.exit(1); } console.log('UNDEF OK（' + LIST.length + ' 檔）');
