/* 打包：照 js/manifest.json 的順序把程式檔接成幾包（b/*.js），index.html 只載這幾包；test.html 仍一檔一檔載。
 * ・每個檔各自包一層函式＋try：一個檔出錯不影響別的檔，錯誤記在 G.LOADERR；'use strict' 維持每個檔自己的設定。
 * ・拿掉註解但保留換行：行號不變，00_core 的 G.crash 用 G.BMAP（每包：起始行 → 檔名）把錯誤位置換回原檔。
 * ・檔案之間不能共用最外層的 const／function（包起來就看不到了）：這裡會檢查，有就擋下來。
 * 用法：node tools/bundle.js（tools/gen_index.py 會呼叫）；輸出 b/packs.json＝[{f,v}] 給 gen_index 寫進 index.html。 */
const fs = require('fs'), path = require('path'), zlib = require('zlib'), crypto = require('crypto'); process.chdir(path.join(__dirname, '..'));
let ac; for (const p of ['acorn', '/home/claude/work/node_modules/acorn']) try { ac = require(p); break; } catch (e) {} if (!ac) { console.error('打包失敗：找不到 acorn'); process.exit(1); }
const F = JSON.parse(fs.readFileSync('js/manifest.json', 'utf8')).files.filter(x => x.on !== false).map(x => x.f), top = {}, src = {};
for (const f of F) { const s = fs.readFileSync('js/' + f, 'utf8'), C = []; const a = ac.parse(s, { ecmaVersion: 'latest', sourceType: 'script', onComment: (b, t, x, y) => C.push([x, y]) });
  for (const n of a.body) for (const id of n.type === 'VariableDeclaration' ? n.declarations.map(d => d.id.name) : /^(Function|Class)Declaration$/.test(n.type) ? [n.id.name] : []) if (id) (top[id] = top[id] || []).push(f);
  let o = '', p = 0; for (const [x, y] of C) { o += s.slice(p, x); const nl = s.slice(x, y).split('\n').length - 1; o += nl ? '\n'.repeat(nl) : ' '; p = y; } src[f] = (o + s.slice(p)).split('\n').map(l => l.replace(/\s+$/, m => /`/.test(o) ? m : '')).join('\n'); }
/* 最外層名稱有沒有被別的檔用到（用 eslint 的 no-undef：單看一個檔，沒宣告、又是別檔最外層名稱的） */
let Linter; for (const p of ['eslint', '/home/claude/work/node_modules/eslint']) try { ({ Linter } = require(p)); break; } catch (e) {}
if (Linter) { const L = new Linter(), bad = []; for (const f of F) for (const m of L.verify(fs.readFileSync('js/' + f, 'utf8'), { env: { browser: true, es2022: true }, parserOptions: { ecmaVersion: 2022 }, globals: { G: 'writable' }, rules: { 'no-undef': [2, { typeof: true }] } })) { const n = (/'([^']+)' is not defined/.exec(m.message) || [])[1]; if (n && top[n]) bad.push(f + ':' + m.line + ' 用到 ' + top[n].join() + ' 的最外層 ' + n); }
  if (bad.length) { console.error('打包失敗：檔案之間共用最外層變數，請改掛在 G 底下\n- ' + bad.join('\n- ')); process.exit(1); } }
const tk = F.findIndex(f => /^4\d\d_tk_/.test(f)); let te = tk; while (te < F.length && /^4\d\d_tk_/.test(F[te])) te++; if (F.slice(te).some(f => /^4\d\d_tk_/.test(f))) { console.error('打包失敗：天下爭霸的檔案不連續'); process.exit(1); }
const S = F.slice(0, tk); let half = 0, sum = 0; const tot = S.reduce((a, f) => a + src[f].length, 0); while (sum + src[S[half]].length < tot / 2) sum += src[S[half++]].length;
const P = [['s1', S.slice(0, half)], ['s2', S.slice(half)], ['tk', F.slice(tk, te)], ['ui', F.slice(te)]], out = []; fs.mkdirSync('b', { recursive: true });
for (const [n, L] of P) { let t = '/* 由 tools/bundle.js 產生，不要直接改；原始檔在 js/ */\n', ln = 2; const map = []; for (const f of L) { t += 'try{(function(){\n'; ln++; map.push([ln, f]); t += src[f] + '\n'; ln += src[f].split('\n').length; t += '}).call(window)}catch(e){(window.LOADERR=window.LOADERR||[]).push("' + f + '："+(e&&e.message));console.error("' + f + '",e)}\n'; ln++; }
  t += '(window.G.BMAP=window.G.BMAP||{}).' + n + '=' + JSON.stringify(map) + ';\n'; try { ac.parse(t, { ecmaVersion: 'latest', sourceType: 'script' }); } catch (e) { console.error('打包失敗：' + n + ' ' + e.message); process.exit(1); }
  const v = crypto.createHash('md5').update(t).digest('hex').slice(0, 10); fs.writeFileSync('b/' + n + '.js', t); out.push({ f: 'b/' + n + '.js', v, n: L.length, kb: t.length >> 10, gz: zlib.gzipSync(t).length >> 10 }); }
fs.writeFileSync('b/packs.json', JSON.stringify(out)); console.log(out.map(o => `${o.f} ${o.n} 檔 ${o.kb}K 字 壓縮 ${o.gz}KB`).join('\n'));
