/* ==========================================================================
 * 檔案    : js/414_tk_battle_ui.js
 * 版本    : r3.853.0  (2026-12-26)　攻寨重新設計：白天／晚上、五波增援、士兵會被打與退回本陣、本陣旗、撞門車會壞；任務人物遇妖怪躲避與退後；任務點不再多補人；天下爭霸卡片文字小修
 * 舊版    : r3.840.0  (2026-12-25)　天下爭霸：日期制（年月日、行軍天數、武將占用天數）、委任與出兵方針、出征可帶兵糧與軍資金、圍城斷糧與送糧、電腦會圍城、家臣交辦、多城合攻與改道、地圖部隊與旗幟新圖、據點大小與大地圖顯示、出征頁精簡、城內房屋與小道、居民走動；劇情：任務提示去括號、追蹤一致、海邊營火
 * 舊版    : r3.839.0  (2026-12-25)　天下爭霸：合戰高潮（突入、擊破、總攻、潰逃）與電腦指揮、士氣與城牆調整、戰前戰術；玩測報告修正；浪人來訪、具申提案人輪替；探索戰報、盟約到期、委任保留金；本丸升級鷹架
 * 舊版    : r3.834.0  (2026-12-23)　天下爭霸 v5：開局發展期、出兵後休整、收入與人口重算、威風降治安與逃兵、合戰士氣與軍令、武將獨立行動、敵將放招式卡、鏡頭縮放、探索試煉波數；右上主線欄只列主線，支線與委託要自己追蹤；外觀等頁拿掉說明文字
 * 舊版    : r3.827.0  (2026-12-22)　劇情模式水墨介面：對話框、選單、店舖、圖鑑、合戰面板；城內縮放移動修正；百鬼夜行兩隻快妖會停下喘氣
 * 舊版    : r3.826.0  (2026-12-22)　天下爭霸：招式卡與卡面、召喚與隱藏奧義（秘傳試煉）、武將技能分頁、探索用據點自己的地圖與妖怪；電腦後期出兵、買賣；宿場吸引浪人；後期結算與清單畫面加速
 * 說明    : 天下爭霸——戰鬥畫面。回合結束後，跟玩家有關的仗一場一場跳出「開戰」面板：
 *           雙方勢力、兵力、武將、戰力比 →「觀戰」進即時戰鬥（×1／×2／×4、我方可撤退），或「快進」直接算結果。
 *           戰場底圖：據點地圖（sites.json 的 sc，對到 a/m/ 底圖，可走範圍＝bf）；沒有地圖的用合戰地圖。
 *           兵：依陣營風格選圖集（日本足輕；北歐英靈兵；哥德＝北歐換色；中國、希臘新圖到之前用日本兵換色）；野怪用鬼兵。
 *           每個小隊畫 3 人；腳下勢力色圈、隊長頭上小旗；武將用自己的圖集，頭上名牌與血條。
 *           攻城（2B-2）：大合戰用 a/tk/war 的地形合戰圖（3000 寬，高度塞滿、鏡頭自動跟前線，左右拖曳可手動看 3 秒），小合戰用據點原圖；
 *           城牆：斜放方塊牆由程式畫（外牆面＋近端面＋頂面＋垛口，城門有門扇與門樓、凸出段有小櫓），顏色依區文化＋城防等級，地面影子落在牆右側，
 *           牆內側的弓、鐵砲守兵畫在牆頂上；打破＝碎石、輕傷疊裂痕（第四批新圖到了再換成圖）；
 *           防禦設施：日本用本傳合戰圖（x2_war），物見櫓、大筒有異國版，竹束西式三國用木盾牆；攻城器具 Lv1 用本傳合戰圖、投石車用新圖；
 *           本陣、兵營、兵站用 a/war 營地圖；本陣外圈虛線＋占領進度條；頂列中間顯示剩餘設施數或占領秒數；底部小地圖條（牆、雙方、鏡頭範圍）。
 *           親自操作（2B-3a）：開戰面板多「親自操作」；操作中武將腳下金圈、閃身半透明；放招時依動作種類從圖集挑動作（actNames）；
 *           刀光、旋風圈、奧義、殘影、遠擊光球；頭像列、軍令、8 鍵、搖桿由 411 畫；大合戰鏡頭跟著操作中的武將；操作時固定 ×1 速度。
 *           全部仗打完 → 一次顯示戰報。
 * 依賴    : 409（TK.BAT）、413（TK.UI 的面板與按鈕）、12_anim（G.ANIM）、86_fx2（VX.x2 合戰圖集）、402（家紋、勢力色、M.img）、407（肖像）、408（介面元件）
 * ========================================================================== */
'use strict';
G.TK = G.TK || {};
(function () {
  const TK = G.TK, BT = TK.BAT, W = TK.WAR = { speed: 2, ev: [] };
  const ctx = () => G.ctx, U = () => TK.UI, H = () => TK.UI.h, M = () => TK.MAP, K = () => TK.KIT;
  /* ---------- 兵的圖集 ---------- */
  const STY = { tenkyo: 'cn', kokko: 'cn', kyoju: 'cn', shinno: 'cn', kunlun: 'cn', saki: 'cn', kyuri: 'cn', norse: 'no', vamp: 'go', greek: 'gr' };
  const SPR = { jp: { yari: 'e:yaribushi', tate: 'e:doma_shield_soldier', yumi: 'e:ashiyumi', teppo: 'e:ashigun', nin: 'e:ninja', musha: 'e:bushi' },
    no: { yari: 'n_gd_soldier', tate: 'e:rg_einherjar_sword', yumi: 'e:rg_einherjar_axe', teppo: 'n_gd_soldier_gun', nin: 'e:rg_einherjar_twin', musha: 'e:rg_einherjar_great' },
    cn: { yari: 'tk_cn_spear', tate: 'tk_cn_shield', yumi: 'tk_cn_bow', teppo: 'tk_cn_gun', nin: 'tk_cn_scout', musha: 'tk_cn_heavy' },   /* 異國兵種（ChatGPT 2026-12-19 交付，wide 版，大小全套共用 vm） */
    gr: { yari: 'tk_gr_spear', tate: 'tk_gr_shield', yumi: 'tk_gr_bow', teppo: 'tk_gr_gun', nin: 'tk_gr_scout', musha: 'tk_gr_heavy' },
    wild: { yari: 'e:onihei', musha: 'e:kurooni' } };
  const FILT = { cn: 'hue-rotate(-25deg) saturate(1.35)', gr: 'sepia(.45) hue-rotate(-12deg) saturate(1.5) brightness(1.05)', go: 'hue-rotate(205deg) saturate(.75) brightness(.85)' };
  function sprKey(f, k) { if (!f) return SPR.wild[k] || 'e:kioni'; const s = STY[f] || 'jp'; return ((s === 'no' || s === 'go') ? SPR.no : SPR[s] || SPR.jp)[k]; }
  /* 異國兵種：發射點（相對腳底，÷ 站姿高 405）、攻擊命中時間對齊 409 的 0.45×700ms、走路依實際速度播 */
  const REL = { tk_cn_bow: [147, 316], tk_gr_bow: [106, 306], tk_cn_gun: [198, 294], tk_gr_gun: [227, 324] };
  function tkMs(key, e, st, ms, dk) { const u = key && key.startsWith('tk_') && unit(key); if (!u || !u.act) return null;
    if (st === 'atk') { const r = u.act.attack; if (!r || r.hit === undefined) return null; const hT = r.f.slice(0, r.hit).reduce((a, f) => a + f[6], 0), D = r.f.reduce((a, f) => a + f[6], 0), H = 700 * 0.45;
      return [ms < H ? ms * hT / H : hT + (ms - H) * (D - hT) / (700 - H), null]; }
    if (st === 'walk') { const r = u.act.walk; if (!r || !r.step) return null; const D = r.f.reduce((a, f) => a + f[6], 0), stepMap = r.step / u.vm * (G.HERO_H || 64) * dk; return [ms * D * (e.sp || 1.2) * 0.06 / stepMap, null]; }
    if (st === 'idle' && e.rg && u.act.reload && e.cd > 0 && e.cdMax) { const ms2 = (e.cdMax - e.cd) * 16.67, D = u.act.reload.f.reduce((a, f) => a + f[6], 0); if (ms2 < D) return [ms2, { an: 'reload', k: 'atk' }]; }   /* 火銃、腹弩：開火後播裝填 */
    return null; }
  const filtOf = f => (f && !SPR[STY[f]] ? FILT[STY[f]] || '' : '');   /* 有專屬兵圖的國家不再調色 */
  const UN = {};
  function unit(key) { if (UN[key] !== undefined) return UN[key]; UN[key] = null; const A = G.ANIM; if (!A) return null;
    const e = key.startsWith('e:'), k = e ? key.slice(2) : key, EI = e && G.ENEMY_IDX && G.ENEMY_IDX[k], id = e ? 'e_' + k : k;
    if (e && !EI) return null;
    (A.get(id) ? Promise.resolve(A.get(id)) : A.load(id, EI ? JSON.parse(JSON.stringify(EI)) : undefined)).then(u => { UN[key] = u; }, () => {}); return null; }
  /* r3.821：給軍事畫面用的兵種站姿（腳底在 x,y，高 h）；圖集還沒載完回傳 false */
  W.unitPic = (f, k, x, y, h) => drawUnit(sprKey(f, k), 'idle', 0, 0, x, y, h, 1, filtOf(f));   /* r3.827：介面上的兵種固定第一格，不動（Laymu） */
  function rec(u, st) { const a = u.act || {}, ks = Object.keys(a), pick = re => ks.find(k => re.test(k));
    const nm = st === 'atk' ? (a.attack ? 'attack' : a.atk1 ? 'atk1' : pick(/attack1?$|atk1$/) || pick(/attack|atk/)) : st === 'walk' ? (a.walk ? 'walk' : a.run ? 'run' : pick(/walk|run|move/)) : st === 'death' ? (a.death ? 'death' : a.down ? 'down' : pick(/death|down|die/)) : st === 'hurt' ? (a.hit ? 'hit' : a.hurt ? 'hurt' : pick(/hit|hurt/) || (a.idle ? 'idle' : ks[0])) : (a.idle ? 'idle' : pick(/idle|stand/));
    return a[nm] || a.idle || a[ks[0]]; }
  /* 大小照本傳合戰：主角身高 HERO_H × 遠近係數 ÷ 圖集的 vm（敵人）／refE／refH，再乘動作自己的比例 k */
  const baseH = u => u.vm || u.refE || u.refH || 140;
  /* 武將放招：依動作種類從圖集挑動作（普攻＝attack／atk／n 系列輪流；技能、奧義＝其他招式動作） */
  function actNames(u) { if (u._an) return u._an; const ks = Object.keys(u.act || {}), bad = /(idle|walk|run|move|hurt|hit|death|dead|down|stand|_cue|_tell|^fx_|_fx|guard_loop|sleep|talk|wait_loop)/i;
    const atk = ks.filter(k => /^(attack\d*|atk\d*|n\d|normal_?\d*|attack_?\d+)$/i.test(k)), sk = ks.filter(k => !bad.test(k) && !atk.includes(k)), ult = sk.find(k => /ultimate|final|enrage|roar|howl|magax/i.test(k));
    return (u._an = { atk: atk.length ? atk : sk.slice(0, 1), sk: sk.length ? sk : atk, ult: ult || sk[sk.length - 1] || atk[0] }); }
  function actRec(u, a) { if (a.an && u.act[a.an]) return u.act[a.an]; const N = actNames(u), nm = a.k === 'atk' ? N.atk[a.i % Math.max(1, N.atk.length)] : a.k === 'ult' ? N.ult : a.k === 'dodge' || a.k === 'blink' ? null : N.sk[a.i % Math.max(1, N.sk.length)]; return nm && u.act[nm]; }
  function drawUnit(key, st, ms, durMs, x, y, hpx, face, filt, alpha, act) { const u = unit(key); if (!u) return false; const r = (act && actRec(u, act)) || rec(u, act && (act.k === 'dodge' || act.k === 'blink') ? 'walk' : st); if (!r) return false;
    const fr = G.ANIM.frameAt(r, ms, durMs), c = ctx(); if (filt) c.filter = filt; G.ANIM.draw(u, fr, x, y, hpx / baseH(u) * (r.k || 1), face < 0, alpha); if (filt) c.filter = 'none'; return true; }
  function sashimono(x, y, face, col, h) { const c = ctx(), bx = x - face * h * 0.16, top = y - h * 1.28;   /* 背旗（勢力色），同合戰的指物旗位置 */
    c.strokeStyle = '#3a2a1a'; c.lineWidth = Math.max(1, h * 0.03); c.beginPath(); c.moveTo(bx, y - h * 0.55); c.lineTo(bx, top); c.stroke();
    c.fillStyle = col; c.fillRect(bx - (face > 0 ? h * 0.2 : 0), top, h * 0.2, h * 0.3); }
  /* ---------- 戰場座標 → 畫面 ---------- */
  let MAPI = {}; function mapImg(F) { const src = (F.big ? 'a/tk/war/' : 'a/m/') + F.sc + '.webp?v=' + G.VER; let i = MAPI[src]; if (!i) { i = MAPI[src] = new Image(); i.src = src; } return i.complete && i.naturalWidth ? i : null; }
  /* 大合戰圖（3000 寬）：高度塞滿、左右用鏡頭捲動（自動跟著前線，拖曳可手動看，3 秒後回自動） */
  /* 戰場畫滿整個畫面（頂部資訊改成角落小牌，不再整條擋住）；小合戰：寬度塞滿，上下在底圖範圍內置中 */
  /* 鏡頭遠近：W.z＝1 遠（原本整體畫面）、1.6 中、2.3 近；中、近以焦點（操作中武將或前線）為中心，可拖曳、雙指縮放 */
  W.z = W.z || 1; const ZL = [['遠', 1], ['中', 1.6], ['近', 2.3]];
  function zgeo(F, k0, depth) { const k = k0 * W.z, vw = G.LW / k, vh = G.LH / k, big = F.big, lo = big ? F.vy0 : 0, hi = big ? F.vy1 : F.bf[5];
    const vx = vw >= F.bf[4] ? (F.bf[4] - vw) / 2 : cl(W.fx - vw / 2, 0, F.bf[4] - vw), vy = vh >= hi - lo ? lo + (hi - lo - vh) / 2 : cl(W.fy - vh / 2, lo, hi - vh);
    return { F, k, cam: vx, toS: (x, y) => [(x - vx) * k, (y - vy) * k], fromS: (x, y) => [x / k + vx, y / k + vy], depth }; }
  function k0Of(F) { if (F.big) return G.LH / (F.vy1 - F.vy0); const L0 = BT.b.sg && BT.b.sg.lines[0], ya = Math.min(F.y0, L0 && L0.ya || F.y0), yb = Math.max(F.y1, L0 && L0.yb || F.y1); return Math.min(G.LW / (F.x1 - F.x0), G.LH / (yb - ya + 110)); }
  function geo() { const F = BT.b.F, depth = y => 0.85 + 0.3 * (y - F.y0) / Math.max(1, F.y1 - F.y0);
    if (W.z > 1.01) { if (W.fx == null) focus(BT.b, 1); return zgeo(F, k0Of(F), depth); }
    if (F.big) { const k = G.LH / (F.vy1 - F.vy0), cam = W.cam; return { F, k, cam, toS: (x, y) => [(x - cam) * k, (y - F.vy0) * k], fromS: (x, y) => [x / k + cam, y / k + F.vy0], depth }; }
    const L0 = BT.b.sg && BT.b.sg.lines[0], ya = Math.min(F.y0, L0 && L0.ya || F.y0), yb = Math.max(F.y1, L0 && L0.yb || F.y1);
    const k = Math.min(G.LW / (F.x1 - F.x0), G.LH / (yb - ya + 110)), vw = G.LW / k, vh = G.LH / k, cx = (F.x0 + F.x1) / 2, cy = (ya + yb) / 2;   /* 寬或高塞得下整個戰場（小合戰的牆要整條看得到） */
    const vx = vw >= F.bf[4] ? (F.bf[4] - vw) / 2 : cl(cx - vw / 2, 0, F.bf[4] - vw), vy = vh >= F.bf[5] ? (F.bf[5] - vh) / 2 : cl(cy - vh / 2, 0, F.bf[5] - vh);
    return { F, k, cam: vx, toS: (x, y) => [(x - vx) * k, (y - vy) * k], fromS: (x, y) => [x / k + vx, y / k + vy], depth }; }
  W.geo = () => BT.b ? geo() : null;
  /* 焦點：操作中武將，否則我方（或攻方）前線；y 取該方士兵平均 */
  function focus(S, snap) { const F = S.F, si = S.ctl ? S.ctl.si : 0; let tx, ty; if (S.ctl && S.ctl.g && S.ctl.g.hp > 0) { tx = S.ctl.g.x; ty = S.ctl.g.y; }
    else { const A = S.men.concat(S.gen).filter(u => u.side === si && u.hp > 0); if (!A.length) { tx = (F.x0 + F.x1) / 2; ty = (F.y0 + F.y1) / 2; } else { const xs = A.map(u => u.x).sort((a, b) => si ? a - b : b - a); tx = xs[Math.min(xs.length - 1, 2)] + (si ? -120 : 120); ty = A.reduce((a, u) => a + u.y, 0) / A.length; } }
    if (snap || W.fx == null) { W.fx = tx; W.fy = ty; } else { W.fx += (tx - W.fx) * 0.08; W.fy += (ty - W.fy) * 0.08; } }
  W.setZ = function (z) { const S = BT.b; W.z = cl(z, 1, 2.6); if (S && W.z > 1.01 && W.fx == null) focus(S, 1); };
  W.zoom = function (f) { W.setZ(W.z * f); W.man = 120; };
  function camStep() { const S = BT.b, F = S.F; if (W.z > 1.01) { if (W.man > 0) W.man--; else focus(S); return; } if (!F.big) return; const k = G.LH / (F.vy1 - F.vy0), vw = G.LW / k, mx = F.bf[4] - vw;
    if (W.man > 0) W.man--; else if (S.ctl && S.ctl.g) { W.cam += (cl(S.ctl.g.x - vw * 0.45, 0, mx) - W.cam) * 0.12; }
    else { const A = S.men.concat(S.gen).filter(u => u.side === 0 && u.hp > 0).map(u => u.x).sort((a, b) => b - a), fr = A.length ? A[Math.min(A.length - 1, 2)] : F.x0;
      W.cam += (cl(fr + 220 - vw * 0.6, 0, mx) - W.cam) * 0.05; }
    W.cam = cl(W.cam, 0, mx); }
  W.pan = function (dx, dy) { const S = BT.b; if (!S) return; if (W.z > 1.01) { const k = k0Of(S.F) * W.z; W.fx -= dx / k; W.fy -= (dy || 0) / k; W.man = 180; return; } if (!S.F.big) return; const k = G.LH / (S.F.vy1 - S.F.vy0); W.cam = cl(W.cam - dx / k, 0, S.F.bf[4] - G.LW / k); W.man = 180; };
  const cl = (v, a, b) => Math.max(a, Math.min(b, v));
  function drawBg(g) { const c = ctx(), F = g.F, im = mapImg(F); c.fillStyle = '#1a1612'; c.fillRect(0, 0, G.LW, G.LH);
    if (im) { const [x, y] = g.toS(0, 0); c.drawImage(im, x, y, F.bf[4] * g.k, F.bf[5] * g.k); }
    c.fillStyle = 'rgba(0,0,0,.12)'; c.fillRect(0, 0, G.LW, G.LH); }
  /* ---------- 攻城物件 ---------- */
  const X2 = () => G.VX && G.VX.x2 && G.VX.x2('x2_war');
  function x2(n, fi, x, y, hpx, k, o) { const u = X2(), R = u && u.fx && u.fx[n]; if (!R) return false; const fr = R.f[Math.min(R.f.length - 1, fi | 0)], sc = o && o.H ? o.H / R.f[0][3] : hpx * k / (u.pph || 160), c = ctx();   /* o.H＝指定畫面高度 */
    c.save(); if (o && o.a !== undefined) c.globalAlpha *= o.a; if (o && o.filt) c.filter = o.filt; c.translate(x, y); if (o && o.flip) c.scale(-1, 1);
    c.drawImage(u.imgs[fr[7] || 0], fr[0], fr[1], fr[2], fr[3], -fr[4] * sc, -fr[5] * sc, fr[2] * sc, fr[3] * sc); c.restore(); return true; }
  const nF = n => { const u = X2(), R = u && u.fx && u.fx[n]; return R ? R.f.length : 0; };
  function art(n, x, y, sc, ax, ay, o) { const im = M().img(n, 'war'); if (!im) return false; const c = ctx(); c.save(); if (o && o.a !== undefined) c.globalAlpha *= o.a; if (o && o.filt) c.filter = o.filt;
    c.drawImage(im, x - ax * sc, y - ay * sc, im.naturalWidth * sc, im.naturalHeight * sc); c.restore(); return true; }
  let WARI = {}; function warImg(n) { let i = WARI[n]; if (!i) { i = WARI[n] = new Image(); i.src = 'a/war/' + n + '.webp?v=' + G.VER; } return i.complete && i.naturalWidth ? i : null; }
  const CAMPA = { base: ['fort_ours', [246, 698, 770, 1024], 300], camp: ['camp_shelter', [384, 808, 666, 1024], 200], depot: ['camp_bundles', [452, 949, 572, 1024], 110] };
  function camp(k, x, y, g, o) { const [n, bb, w] = CAMPA[k], im = warImg(n); if (!im) return false; const sc = w * g.k / (bb[2] - bb[0]), c = ctx(); c.save(); if (o && o.filt) c.filter = o.filt; if (o && o.a !== undefined) c.globalAlpha *= o.a;
    c.drawImage(im, bb[0], bb[1], bb[2] - bb[0], bb[3] - bb[1], x - (bb[2] - bb[0]) * sc / 2, y - (bb[3] - bb[1]) * sc, (bb[2] - bb[0]) * sc, (bb[3] - bb[1]) * sc); c.restore(); return true; }
  const DEAD = 'grayscale(1) brightness(.55)', DX2 = { fence: ['war_fence', 0.95], abatis: ['war_abatis', 1], bamboo: ['war_bamboo', 1], tower: ['war_tower', 0.78], cannon: ['war_cannon', 1.74], brazier: ['war_brazier', 0.9], banner: ['war_banner_ours', 0.9], caltrop: ['war_caltrop', 1], oil: ['war_oil', 0.75], ricepile: ['war_ricepile', 0.85] };
  function hpBar(x, y, w, r, col) { const c = ctx(); c.fillStyle = 'rgba(10,8,12,.72)'; c.fillRect(x - w / 2 - 1, y - 1, w + 2, 5); c.fillStyle = col; c.fillRect(x - w / 2, y, w * r, 3); }
  /* ---------- 斜放方塊牆（程式畫；新圖到之前用） ---------- */
  const WHT = [70, 90, 100, 120, 140], GHT = [150, 180, 200, 230, 260];   /* 牆身、城門高度（地圖像素） */
  const MATC = { jp: [[150, 112, 72], [140, 104, 66], [226, 220, 206], [160, 150, 132], [172, 162, 142]], cn: [[150, 118, 70], [128, 96, 62], [196, 164, 112], [128, 132, 138], [118, 122, 130]],
    no: [[128, 98, 64], [112, 86, 58], [120, 108, 82], [138, 132, 122], [124, 118, 108]], go: [[96, 82, 70], [78, 66, 58], [112, 100, 88], [104, 104, 110], [92, 92, 100]], gr: [[150, 118, 80], [136, 106, 72], [204, 174, 134], [214, 208, 192], [230, 226, 214]] };
  const ROOFC = { jp: [58, 64, 78], cn: [74, 80, 70], no: [96, 78, 52], go: [56, 54, 66], gr: [168, 92, 62] };
  const rgb = (c, k) => 'rgb(' + c.map(v => Math.max(0, Math.min(255, Math.round(v * k)))).join(',') + ')';
  function poly(c, P, fill, stroke) { c.beginPath(); P.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); c.closePath(); c.fillStyle = fill; c.fill(); if (stroke) { c.strokeStyle = stroke; c.lineWidth = 1; c.stroke(); } }
  /* 一塊斜放方塊：遠端 y0、近端 y1，左（攻方）厚 hl、右 hr，高 h；畫看得到的面：外牆面（左下）、近端面、頂面 */
  function block(S, g, L, y0, y1, hl, hr, h, col, o) { const c = ctx(), LX = BT.LX, k = g.k, up = (q, hh) => [q[0], q[1] - hh * k];
    const A = g.toS(LX(L, y0) - hl, y0), B = g.toS(LX(L, y0) + hr, y0), C = g.toS(LX(L, y1) + hr, y1), D = g.toS(LX(L, y1) - hl, y1);
    poly(c, [D, A, up(A, h), up(D, h)], rgb(col, 0.86), 'rgba(40,28,18,.35)');   /* 外牆面 */
    if (o && o.lines) { c.strokeStyle = rgb(col, 0.7); c.lineWidth = 1; c.beginPath();
      if (o.wood) for (let t = 0.08; t < 1; t += 0.11) { const p0 = [D[0] + (A[0] - D[0]) * t, D[1] + (A[1] - D[1]) * t]; c.moveTo(p0[0], p0[1]); c.lineTo(p0[0], p0[1] - h * k); }
      else for (let hh = 12; hh < h; hh += 14) { const a1 = up(D, hh), a2 = up(A, hh); c.moveTo(a1[0], a1[1]); c.lineTo(a2[0], a2[1]); }
      c.stroke(); }
    poly(c, [D, C, up(C, h), up(D, h)], rgb(col, 0.72), 'rgba(40,28,18,.35)');   /* 近端面 */
    poly(c, [up(A, h), up(B, h), up(C, h), up(D, h)], o && o.roof ? rgb(o.roof, 1) : rgb(col, 1.12), 'rgba(40,28,18,.35)');   /* 頂面 */
    if (o && o.cren) { const n = Math.max(2, Math.round((y1 - y0) / 26)); for (let i = 0; i < n; i++) { const ya = y0 + (y1 - y0) * (i + 0.2) / n, yb = y0 + (y1 - y0) * (i + 0.62) / n, a = g.toS(LX(L, ya) - hl, ya), b2 = g.toS(LX(L, yb) - hl, yb), w = 7 * k * 2;   /* 垛口 */
      poly(c, [up(b2, h), up(a, h), up(a, h + o.cren), up(b2, h + o.cren)], rgb(col, 0.92)); poly(c, [up(a, h + o.cren), up(b2, h + o.cren), [up(b2, h + o.cren)[0] + w, up(b2, h + o.cren)[1]], [up(a, h + o.cren)[0] + w, up(a, h + o.cren)[1]]], rgb(col, 1.15)); } }
    return { A, B, C, D, up }; }
  function wallShadow(S, g) { const c = ctx(), sg0 = S.sg, LX = BT.LX; c.fillStyle = 'rgba(30,20,8,.22)';
    for (const L of sg0.lines) { const sg = L.tier ? { tier: L.tier } : sg0, H = WHT[sg.tier - 1]; for (const p of L.P) { if (p.hp <= 0) continue; const [y0, y1] = span(S, p); if (y1 <= y0) continue; const h = (p.g ? GHT[sg.tier - 1] : H + (p.t ? 20 : 0)) * 0.55;
      const B = g.toS(LX(L, y0) + p.hr, y0), C = g.toS(LX(L, y1) + p.hr, y1), B2 = g.toS(LX(L, y0) + p.hr + h, y0 - h * 0.1), C2 = g.toS(LX(L, y1) + p.hr + h, y1 - h * 0.1);
      poly(c, [B, C, C2, B2], c.fillStyle); } } }
  /* 畫的範圍：大合戰 590–1210；小合戰到地圖可走範圍的上下緣 */
  function span(S, p) { const F = S.F, a = F.big ? 590 : (p.L.ya || F.y0) - 10, g = W.geoOv || W.geo(),   /* geoOv：本傳引擎合戰（432）用地圖座標畫 */ bot = g ? g.fromS(0, G.LH)[1] + 60 : (F.big ? 1210 : (p.L.yb || F.y1) + 10);   /* 近端一律畫到畫面下緣外，牆不在畫面中斷 */
    const last = !p.L.P.some(q => q.bot > p.bot); return [Math.max(p.top, a), last ? Math.max(p.bot, bot) : Math.min(p.bot, bot)]; }
  /* ---------- 城牆貼圖（wall-feature-v2）：有圖的文化／階級用貼圖，其他照舊程式畫 ----------
   * 每件：近端錨點 n、遠端錨點 f（畫布像素）；1 像素＝0.5 地圖像素。依牆段實際長度做仿射（沿牆方向伸縮、高度不變），由遠到近畫。 */
  /* 五文化 × 五階（assets_Q3.json）：[材質, 平台頂點 platformAnchor, 走道高, 平台高]（地圖像素） */
  const WSD = {"cn1":["fence",[187,390],56,90],"cn2":["stockade",[187,350],76,110],"cn3":["earth",[187,330],86,120],"cn4":["stone",[187,290],106,140],"cn5":["bastion",[187,250],126,160],"go1":["fence",[187,390],56,90],"go2":["stockade",[187,350],76,110],"go3":["earth",[187,330],86,120],"go4":["stone",[187,290],106,140],"go5":["bastion",[187,250],126,160],"gr1":["fence",[187,390],56,90],"gr2":["stockade",[187,350],76,110],"gr3":["earth",[187,330],86,120],"gr4":["stone",[187,290],106,140],"gr5":["bastion",[187,250],126,160],"jp1":["fence",[187,390],56,90],"jp2":["stockade",[187,350],76,110],"jp3":["earth",[187,330],86,120],"jp4":["stone",[198,303],112,140],"jp5":["bastion",[187,250],126,160],"no1":["fence",[187,390],56,90],"no2":["stockade",[187,350],76,110],"no3":["earth",[187,330],86,120],"no4":["stone",[187,290],106,140],"no5":["bastion",[187,250],126,160]};
  const WSP = {}; for (const k in WSD) { const [m, top, wh, ph] = WSD[k], t = k.slice(0, 2) + '_' + k[2] + '_' + m;
    WSP[k] = { b: 'wl/', wall: 'wall_' + t, gate: 'gate_' + t, tower: 'tower_' + t, endF: 'wallend_' + t + '_far', endN: 'wallend_' + t + '_near', A: { wall: [[210, 660], [88, 340]], gate: [[260, 836], [138, 516]], tower: [[320, 740], [198, 420]] }, top, wh, ph, px: 0.5, seg: 160 }; }
  const wset = sg => { const w = WSP[sg.sty + sg.tier]; if (!w || w.bad) return null; if (!w.ok) { const ks = ['wall', 'gate', 'tower']; let all = 1;   /* 整套到齊才換，避免半套貼圖半套方塊 */
      for (const k of ks) for (const st of ['_intact', '_breach']) { const im = M().img(w.b + w[k] + st, 'war'); if (!im) all = 0; }
      if (!M().img(w.b + w.gate + '_open', 'war')) all = 0; for (const k of ['endF', 'endN']) if (!M().img(w.b + w[k], 'war')) all = 0; if (!all) return null; w.ok = 1; } return w; };
  function tile(c, g, L, ya, yb, im, A, px) { const LX = BT.LX, N = g.toS(LX(L, yb), yb), Fp = g.toS(LX(L, ya), ya), ax = A[1][0] - A[0][0], ay = A[1][1] - A[0][1], bx = Fp[0] - N[0], by = Fp[1] - N[1], v = px * g.k;
    /* 解 M：M·(ax,ay)＝(bx,by)、M·(0,-1)＝(0,-v) */ const m11 = bx / ax, m21 = (by - v * ay) / ax;   /* 第二欄（垂直）：(0, v) */
    const e = N[0] - m11 * A[0][0], f = N[1] - m21 * A[0][0] - v * A[0][1]; c.save(); c.transform(m11, m21, 0, v, e, f); c.drawImage(im, 0, 0); c.restore(); return P => [m11 * P[0] + e, m21 * P[0] + v * P[1] + f]; }
  function sprPiece(S, p, g, w, y0, y1) { const c = ctx(), L = p.L, br = p.hp <= 0 ? '_breach' : p.op ? '_open' : '_intact',   /* p.op＝城門開著（432 openGate） */ im = n => M().img(w.b + n, 'war'), N = w.seg;
    /* r3.825：每件都照自己的真實長度畫（不再壓進畫面可見的那一截，鏡頭移動不會變形）；遠端超出戰場的整格不畫，近端延伸到畫面外的部分補一般牆段 */
    const P0 = p.top, P1 = p.bot, last = !L.P.some(q => q.bot > p.bot), first = !L.P.some(q => q.top < p.top);
    const run = (a, b2, nmF) => { if (b2 - a < 2) return; const n = Math.max(1, Math.round((b2 - a) / N)); for (let i = 0; i < n; i++) { const ya = a + (b2 - a) * i / n, yb = a + (b2 - a) * (i + 1) / n; if (yb < y0) continue; tile(c, g, L, ya, yb, im(nmF(i)), w.A.wall, w.px); } };
    if (last && y1 > P1 + 2) run(P1, y1, () => w.wall + '_intact');
    if (p.t) { const mp = tile(c, g, L, P0, P1, im(w.tower + br), w.A.tower, w.px); p._top = mp(w.top); return; }
    if (p.g) { tile(c, g, L, P0, P1, im(w.gate + br), w.A.gate, w.px); return; }   /* 小合戰原本把城門縮 0.8、兩端塞 10% 的直牆＝直牆被壓扁變形；改成照原尺寸 */
    run(P0, P1, i => p.hp <= 0 ? w.wall + br : first && i === 0 ? w.endF : w.wall + br); }
  function quad(g, L, y0, y1, hl, hr) { const LX = BT.LX, k = g.k; return { A: g.toS(LX(L, y0) - hl, y0), B: g.toS(LX(L, y0) + hr, y0), C: g.toS(LX(L, y1) + hr, y1), D: g.toS(LX(L, y1) - hl, y1), up: (q, hh) => [q[0], q[1] - hh * k] }; }
  function drawPiece(S, p, g) { const sg = p.L.tier ? Object.assign({}, S.sg, { tier: p.L.tier }) : S.sg, L = p.L, c = ctx(), [y0, y1] = span(S, p); if (y1 <= y0) return; const col = (MATC[sg.sty] || MATC.jp)[sg.tier - 1], roof = ROOFC[sg.sty] || ROOFC.jp, wood = sg.tier <= 2, H = WHT[sg.tier - 1];
    const w = wset(sg); if (w) { sprPiece(S, p, g, w, y0, y1); if (p.hp <= 0) return; const q = quad(g, L, y0, y1, p.hl, p.hr);
      if (p.hp < p.max) { const m = q.up([(q.A[0] + q.C[0]) / 2, (q.A[1] + q.C[1]) / 2], (p.g ? GHT[sg.tier - 1] : H + (p.t ? 20 : 0)) + 24); hpBar(m[0], m[1], 26, p.hp / p.max, '#e0b050'); }
      if (p.fl > 8) { const m = q.up([(q.A[0] + q.C[0]) / 2, (q.A[1] + q.C[1]) / 2], H * 0.5); c.globalAlpha = (p.fl - 8) / 16; c.fillStyle = '#fff4d8'; c.beginPath(); c.arc(m[0], m[1], 4, 0, 7); c.fill(); c.globalAlpha = 1; }
      return; }
    if (p.hp <= 0) { let r = (p.yc * 7) | 0; const rn = () => (r = (r * 16807) % 2147483647) / 2147483647;   /* 破口：碎石 */
      for (let i = 0; i < 14; i++) { const y = y0 + (y1 - y0) * rn(), x = BT.LX(L, y) + (rn() - 0.5) * (p.hl + p.hr), [sx, sy] = g.toS(x, y), rr = (4 + rn() * 7) * g.k * 2; c.fillStyle = rgb(col, 0.7 + rn() * 0.35); c.beginPath(); c.ellipse(sx, sy, rr, rr * 0.55, 0, 0, 7); c.fill(); }
      if (p.g) { const D = g.toS(BT.LX(L, y1) - p.hl, y1), A = g.toS(BT.LX(L, y0) - p.hl, y0); c.strokeStyle = 'rgba(60,40,24,.9)'; c.lineWidth = 3; c.beginPath(); c.moveTo(D[0] + 6, D[1] - 4); c.lineTo(A[0] + 10, A[1] + 2); c.stroke(); }
      return; }
    let q;
    if (p.g) { const GH = GHT[sg.tier - 1], bh = GH * 0.7; q = block(S, g, L, y0, y1, p.hl, p.hr, bh, col, { lines: 1, wood });
      const t0 = 0.28, t1 = 0.72, P0 = [q.D[0] + (q.A[0] - q.D[0]) * t0, q.D[1] + (q.A[1] - q.D[1]) * t0], P1 = [q.D[0] + (q.A[0] - q.D[0]) * t1, q.D[1] + (q.A[1] - q.D[1]) * t1], dh = bh * 0.72;   /* 門扇（外牆面） */
      poly(c, [P0, P1, q.up(P1, dh), q.up(P0, dh)], 'rgb(74,48,28)', 'rgba(20,12,6,.6)'); const m = [(P0[0] + P1[0]) / 2, (P0[1] + P1[1]) / 2]; c.strokeStyle = 'rgba(20,12,6,.8)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(m[0], m[1]); c.lineTo(m[0], m[1] - dh * g.k); c.stroke();
      const yc0 = y0 + (y1 - y0) * 0.12, yc1 = y1 - (y1 - y0) * 0.12; block(S, g, { x: L.x, yc: L.yc - bh * 0 }, yc0, yc1, p.hl * 0.7, p.hr * 0.7, GH, sg.tier >= 3 ? [218, 210, 194] : col, { roof });   /* 門樓 */ }
    else if (p.t) { q = block(S, g, L, y0, y1, p.hl, p.hr, H + 20, col, { lines: 1, wood, cren: 12 });
      if (sg.tier >= 2) block(S, g, { x: L.x - 35, yc: L.yc }, y0 + 30, y1 - 30, 34, 34, H + 52, sg.tier >= 3 ? [218, 210, 194] : col, { roof }); }   /* 凸出段上的小櫓 */
    else q = block(S, g, L, y0, y1, p.hl, p.hr, H, col, { lines: 1, wood, cren: wood ? 0 : 10 });
    if (p.hp < p.max * 0.6) { c.strokeStyle = 'rgba(20,12,8,.7)'; c.lineWidth = 1.5; const n2 = p.hp < p.max * 0.3 ? 3 : 2;   /* 輕傷：裂痕 */
      for (let i = 0; i < n2; i++) { const t = 0.25 + i * 0.25, a = [q.D[0] + (q.A[0] - q.D[0]) * t, q.D[1] + (q.A[1] - q.D[1]) * t]; c.beginPath(); c.moveTo(a[0], a[1] - 4); c.lineTo(a[0] + 4, a[1] - 18 * g.k * 2); c.lineTo(a[0] - 2, a[1] - 30 * g.k * 2); c.lineTo(a[0] + 3, a[1] - 46 * g.k * 2); c.stroke(); } }
    if (p.hp < p.max) { const m = q.up([(q.A[0] + q.C[0]) / 2, (q.A[1] + q.C[1]) / 2], (p.g ? GHT[sg.tier - 1] : H) + 24); hpBar(m[0], m[1], 26, p.hp / p.max, '#e0b050'); }
    if (p.fl > 8) { const m = q.up([(q.A[0] + q.C[0]) / 2, (q.A[1] + q.C[1]) / 2], H * 0.5); c.globalAlpha = (p.fl - 8) / 16; c.fillStyle = '#fff4d8'; c.beginPath(); c.arc(m[0], m[1], 4, 0, 7); c.fill(); c.globalAlpha = 1; } }
  /* 站在牆頂的守兵：弓、鐵砲貼著牆內側時，畫到牆頂上 */
  function onWall(S, u) { if (!S.sg || u.side !== 1 || !u.rg || u.hp <= 0) return null; for (const L of S.sg.lines) { const p = L.P.find(q => u.y >= q.top && u.y < q.bot); if (!p || p.hp <= 0 || p.g) continue; const X = BT.LX(L, u.y), d = u.x - X - p.hr; if (d > -2 && d < 16) return { p, X, h: (w => w ? (p.t ? w.ph : w.wh) : WHT[S.sg.tier - 1] + (p.t ? 20 : 0))(wset(S.sg)) }; }   /* 貼圖：走道 walkwayMid、平台 platformHeight（地圖像素） */ return null; }
  function drawBld(S, b, g) { const P0 = b.onP && b.onP.hp > 0 ? b.onP : null, sg = P0 && P0.L.tier ? Object.assign({}, S.sg, { tier: P0.L.tier }) : S.sg, w0 = P0 && wset(sg), [sx, sy] = P0 ? (w0 && P0._top ? P0._top : (q => [q[0], q[1] - (WHT[sg.tier - 1] + 20) * g.k])(g.toS(b.x, b.y))) : g.toS(b.x, b.y),   /* 放在凸出平台上的設施（炮台）：畫在平台頂 */ hpx = (G.HERO_H || 64) * g.depth(b.y) * g.k, dead = b.hp <= 0, o = dead ? { filt: DEAD, a: 0.6 } : null, sty = sg.sty;
    let ok = false, tw = null;   /* tw＝物見櫓實際畫的位置與高度（血條、閃光跟著） */
    if (b.k === 'camp' || b.k === 'depot') ok = camp(b.k, sx, sy, g, o);
    else if (b.k === 'tower') {   /* 物見櫓：站在凸出平台頂（貼圖的平台頂點／程式畫的平台高），沒有平台時放牆內地面、要高過牆 */
      const H = WHT[sg.tier - 1], T = H * 1.4 * g.k, x = sx, y = sy; tw = [x, y, T];   /* 物見櫓一律放牆內地面（不上平台） */
      ok = sty !== 'jp' ? art('def_tower_' + sty, x, y, T / 448, 256, 480, o) : x2('war_tower', dead ? 2 : b.hp < b.max * 0.5 ? 1 : 0, x, y, 0, 0, { H: T }); }
    else if (sty !== 'jp' && b.k === 'cannon') ok = art('def_' + b.k + '_' + sty, sx, sy, 1.8 * hpx / 456, 256, 480, o);   /* 依可見寬度（456）縮到 1.8 人寬，和日本炮台一致 */
    else if (b.k === 'bamboo' && sty !== 'jp' && sty !== 'cn') ok = art('def_bamboo_west', sx, sy, 1.0 * hpx / 456, 256, 480, o);
    if (!ok) { const D = DX2[b.k]; if (D) { const nf = nF(D[0]), anim = b.k === 'brazier' || b.k === 'banner', fi = anim ? Math.floor(S.t / 8) % Math.max(1, nf) : b.k === 'cannon' ? (dead ? 1 : 0) : nf >= 3 ? (dead ? 2 : b.hp < b.max * 0.5 ? 1 : 0) : 0;
        ok = x2(b.k === 'oil' && b.cd > 0 && b.shot ? 'war_oil_used' : b.k === 'brazier' && dead ? 'war_brazier_out' : D[0], fi, sx + (b.k === 'cannon' && !dead ? Math.max(0, 12 - (S.t - (b.shot || -99))) * 0.5 * g.k : 0), sy, hpx, D[1], (nf >= 3 && !anim) || b.k === 'cannon' ? null : o); } }
    if (!ok) { const c = ctx(); c.fillStyle = dead ? '#3a332c' : '#7a6248'; c.fillRect(sx - 10, sy - 26, 20, 26); }
    if (!dead && b.hp < b.max) { if (tw) hpBar(tw[0], tw[1] - tw[2] - 8, 30, b.hp / b.max, '#d8503c'); else hpBar(sx, sy - hpx * (b.k === 'camp' ? 2.4 : 1.25), 30, b.hp / b.max, '#d8503c'); }
    if (b.fl > 0 && !dead) { const c = ctx(); c.globalAlpha = b.fl / 30; c.fillStyle = '#fff'; c.beginPath(); c.arc(tw ? tw[0] : sx, tw ? tw[1] - tw[2] * 0.5 : sy - hpx * 0.6, 8, 0, 7); c.fill(); c.globalAlpha = 1; } }
  const ENGZ = { ladder: { w: 1.8 }, cart: { h: 1.1 }, ram: { h: 1.3 }, catapult: { h: 1.8 }, cannon: { h: 1.0 } };
  function drawEng(S, e, g) { const [sx, sy] = g.toS(e.x, e.y), hpx = (G.HERO_H || 64) * g.depth(e.y) * g.k, dead = e.hp <= 0 || e.st === 'dead', o = dead ? { a: Math.max(0, 1 - e.t / 120) } : null;
    if (dead && e.t > 120 && e.k !== 'cart' && e.k !== 'ladder') return;
    const sh = e.hitT > 0 ? (e.hitT--, Math.sin(e.hitT * 1.7) * 3) : 0;
    /* 器具大小統一以士兵身高 hpx 為單位（ENGZ：h＝高、w＝寬），攻守兩方、購買面板共用 */
    const Z = ENGZ[e.k] || { h: 1 }, fit = (n, fi, x, y, oo) => { const R = X2() && X2().fx && X2().fx[n]; if (!R) return false; const f0 = R.f[0]; return x2(n, fi, x, y, 0, 0, Object.assign({ H: Z.h ? Z.h * hpx : f0[3] * Z.w * hpx / f0[2] }, oo || {})); };
    if (e.k === 'ram') fit('war_ram', dead ? 5 : e.hp < e.max * 0.5 ? 4 : e.mv ? Math.floor(S.t / 7) % 4 : 0, sx + sh, sy, o);   /* 圖集 0–3 行進、4 半毀、5 殘骸 */
    else if (e.k === 'cart') fit(e.used || dead ? 'war_bamboo_cart_destroyed' : 'war_bamboo_cart', e.mv ? Math.floor(S.t / 8) % 4 : 0, sx, sy, dead && !e.used ? o : null);
    else if (e.k === 'ladder') { if (e.st === 'set' && !dead) x2('war_ladder_a', 0, sx, sy, 0, 0, { H: (WHT[S.sg.tier - 1] + 10) * g.k }); else fit('war_ladder_b', 0, sx, sy + 6 * g.k, o); }   /* 架上牆的雲梯＝牆高 */
    else if (e.k === 'catapult') art('siege_catapult_' + Math.min(3, e.lv), sx + sh, sy, Z.h * hpx / 385, 256, 480, o);
    else if (e.k === 'cannon') fit('war_cannon', dead ? 1 : 0, sx + (e.hitT > 0 ? -e.hitT * 0.5 * g.k : 0), sy, Object.assign({ flip: 1 }, o || {}));   /* 攻方大砲：沿用守方炮台圖、鏡像朝右 */
    if (!dead && e.hp < e.max) hpBar(sx, sy - hpx * ((ENGZ[e.k] || {}).h || 0.7) - 8, 30, e.hp / e.max, '#5aa0e8'); }
  function drawBase(S, g) { const B = S.sg.base, [sx, sy] = g.toS(B.x, B.y), c = ctx(), col = S.side[1].f ? TK.D.FB[S.side[1].f].col : '#7a7468';
    c.save(); c.globalAlpha = 0.28; c.strokeStyle = col; c.lineWidth = 2; c.setLineDash([6, 5]); c.beginPath(); c.ellipse(sx, sy, B.r * g.k, B.r * g.k * 0.45, 0, 0, 7); c.stroke(); c.restore();
    camp('base', sx, sy + 20 * g.k, g);
    if (B.n > 0) { const r = B.n / B.need; c.fillStyle = 'rgba(16,10,10,.8)'; G.rr(sx - 46, sy - 104 * g.k * 2 - 10, 92, 16, 4); c.fill(); c.fillStyle = '#e8c25a'; G.rr(sx - 44, sy - 104 * g.k * 2 - 8, 88 * r, 12, 3); c.fill();
      G.txt('占領 ' + Math.floor(B.n / 60) + '／' + Math.round(B.need / 60) + ' 秒', sx, sy - 104 * g.k * 2 - 2, 10, '#fff', 'center', G.FONT, 900); } }
  /* 借用特效：sp＝'來源|名稱'（x2:圖集／e:敵人／其他＝圖集代號）；寬度依整段最寬的一格縮到 w；不翻轉的環形特效 f＝0 */
  const FXU = {}, fxRec = sp => { const i = sp.indexOf('|'), src = sp.slice(0, i), n = sp.slice(i + 1), u = unit(src.startsWith('x2:') ? src.slice(3) : src); if (!u) return null; const r = (u.fx && u.fx[n]) || (u.act && u.act[n]); if (!r) return null;
    if (!FXU[sp]) { let w = 1, h = 1; for (const f of r.f) { w = Math.max(w, f[2]); h = Math.max(h, f[3]); } FXU[sp] = [w, h]; } return [u, r, FXU[sp]]; };
  function drawSp(sp, ms, x, y, wpx, hmax, flip, alpha, loop, rot) { const q = fxRec(sp); if (!q) return false; const [u, r, [w, h]] = q, A = G.ANIM, d = A.dur(r); loop = loop || r.loop;
    if (!loop) { const T = Math.max(d, 450); ms = ms * d / T; if (ms > d) return true; }   /* 循環特效（火球、旋風）放到 life 結束；太短的（約 0.24 秒）放慢到至少 0.45 秒，不會一閃就過 */
    const fr = A.frameAt(r, loop ? ms % d : ms), pg = fr[7] || 0; if (!u.imgs[pg]) { if (u.pg) u.pg(pg); return true; }   /* 該頁沒載好先不畫（A.draw 會拿待機圖代替） */
    const sc = Math.min(wpx / w, hmax / h); if (!rot) { A.draw(u, fr, x, y, sc, flip, alpha); return true; }
    const c = ctx(); c.save(); c.translate(x, y); c.rotate(rot); A.draw(u, fr, 0, 0, sc, flip, alpha); c.restore(); return true; }
  function drawFx(S, g) { const c = ctx(), HP = (G.HERO_H || 64) * g.k;
    for (const f of S.fx) { const [x, y] = g.toS(f.x, f.y), k = f.t / 40;
      if (f.k === 'sp') { const dk = g.depth(f.y); drawSp(f.sp, f.t * 16.67, x, y - (f.z || 0) * HP * dk, f.w * g.k, HP * dk * 3, f.f < 0, Math.min(1, ((f.life || 70) - f.t) / 15)); continue; }
      if (f.k === 'boom') { c.globalAlpha = 1 - k; c.fillStyle = '#ffcf70'; c.beginPath(); c.arc(x, y - 6, (10 + 40 * k) * g.k * 2, 0, 7); c.fill(); c.fillStyle = 'rgba(80,70,60,.6)'; c.beginPath(); c.arc(x, y - 14, (14 + 50 * k) * g.k * 2, 0, 7); c.fill(); }
      else if (f.k === 'fire') { c.globalAlpha = 1 - k; c.fillStyle = '#ff8a3a'; c.beginPath(); c.ellipse(x, y, 70 * g.k * (0.6 + k), 24 * g.k * (0.6 + k), 0, 0, 7); c.fill(); }
      else if (f.k === 'heal') { c.globalAlpha = 1 - k; G.txt(f.txt || '補給', x, y - 50 - 30 * k, 12, '#9fe07a', 'center', G.FONT_S, 900); }
      else if (f.k === 'arc' && f.t < 14) { const q = f.t / 14, r = f.r * g.k, hh = (G.HERO_H || 64) * g.k * 0.5; c.globalAlpha = 1 - q; c.strokeStyle = '#fff2c8'; c.lineWidth = 3; c.beginPath(); c.ellipse(x - f.f * r * 0.35, y - hh, r * 0.55, r * 0.3, 0, f.f > 0 ? -1.3 : Math.PI - 1.3 + 0.0, f.f > 0 ? 1.3 : Math.PI + 1.3); c.stroke(); }   /* 刀光 */
      else if ((f.k === 'ring' || f.k === 'ult') && f.t < 26) { const q = f.t / 26, r = f.r * g.k * (0.4 + 0.6 * q); c.globalAlpha = (1 - q) * (f.k === 'ult' ? 0.9 : 0.7); c.strokeStyle = f.col || (f.k === 'ult' ? '#ffcf5a' : '#cfe8ff'); c.lineWidth = f.k === 'ult' ? 5 : 3; c.beginPath(); c.ellipse(x, y, r, r * 0.45, 0, 0, 7); c.stroke();
        if (f.k === 'ult') { c.globalAlpha = (1 - q) * 0.25; c.fillStyle = '#ffe9a8'; c.fill(); } }
      else if (f.k === 'trail' && f.t < 12) { c.globalAlpha = (1 - f.t / 12) * 0.35; c.fillStyle = '#e8f0ff'; c.beginPath(); c.ellipse(x, y - (G.HERO_H || 64) * g.k * 0.5, 7, 16, 0, 0, 7); c.fill(); }
      c.globalAlpha = 1; } }
  /* 小地圖條（大合戰）：牆、本陣、鏡頭範圍 */
  function strip(S, g) { const F = S.F; if (!F.big || (S.ctl && S.ctl.menu && S.ctl.pane)) return;   /* 購買面板打開時收起小地圖條 */ const c = ctx(), x0 = S.ctl ? 150 : 180, w = S.ctl ? G.LW - 420 : G.LW - 300, y = S.ctl ? 92 : G.LH - 27, W3 = F.bf[4], X = v => x0 + v / W3 * w;
    c.fillStyle = 'rgba(16,10,10,.7)'; G.rr(x0 - 4, y - 5, w + 8, 14, 4); c.fill();
    c.fillStyle = 'rgba(240,216,150,.22)'; c.fillRect(X(g.cam), y - 3, G.LW / g.k / W3 * w, 10);
    for (const L of S.sg.lines) { const br = L.P.some(p => p.hp <= 0); c.fillStyle = br ? '#d8503c' : '#c8b48a'; c.fillRect(X(L.x) - 1.5, y - 3, 3, 10); }
    for (const u of S.men) if (u.hp > 0) { c.fillStyle = u.side ? '#d8503c' : '#5aa0e8'; c.fillRect(X(u.x) - 1, y + 1, 2, 2); }
    c.fillStyle = '#e8c25a'; c.beginPath(); c.arc(X(S.sg.base.x), y + 2, 3, 0, 7); c.fill(); }

  /* ---------- 開戰選擇 ---------- */
  const ratio = p => { const b = TK.battleOf(p); if (!b) return 1; const pf = TK.S.pf, pa = TK.power(b.A, b.B), pb = TK.power(b.B, b.A), my = b.A.f === pf ? pa : pb, en = b.A.f === pf ? pb : pa; return en ? my / en : 99; };
  W.lop = p => { const r = ratio(p); return r >= 3 || r <= 0.33; };   /* 懸殊戰 */
  /* 即時合戰打完：先出這一仗的結算（435 v2after），關掉再接下一仗 */
  W.live = (ev, r) => { if (r && r.sum && U().ext.v2after) { U().V.pnl = { k: 'v2after', r, ev: ev || [] }; return; } W.ev.push(...(ev || [])); if (!W.next()) U().V.pnl = null; };
  W.next = function () { const PP = () => TK.S.pend || []; if (TK.pendFix) for (const q of PP().slice()) TK.pendFix(q, W.ev);   /* 前一仗打完城可能易主、變成友軍：先重查 */
    if (TK.S.autoL) { let k = 0; while (PP().length && W.lop(PP()[0]) && k++ < 20) { const q = PP()[0], ev = TK.resolve(q); W.ev.push(...ev); if (PP()[0] === q) TK.S.pend.shift(); } }   /* 勾了「懸殊戰一律自動」：直接結算，最後一起看戰報 */
    const P = PP(); if (P.length) { U().V.pnl = { k: 'battle', p: P[0] }; return true; }
    if (W.ev.length) { U().V.pnl = { k: 'report', L: W.ev.slice() }; W.ev = []; return true; } return false; };
  function sideTxt(sd) { return (sd.f ? TK.D.FB[sd.f].n : '野怪') + '　' + TK.teams(sd.tr) + ' 隊'; }
  /* 戰前軍議：這一仗打算怎麼打（3 選 1，先幫玩家選好建議的）。開戰後沒有下軍令時，士兵照這個打法走（431 CM.think、432 SGM.think） */
  W.plans = function (p) { const b = TK.battleOf(p), mine = b.A.f === TK.S.pf, r = ratio(p), pv = b.k === 'siege' ? BT.preview(p) : null, eg = (pv && pv.eng) || [], ram = eg.includes('衝車'), lad = eg.includes('雲梯');
    if (b.k !== 'siege') return { rec: r >= 1.25 ? 'pincer' : r < 0.8 ? 'hold' : 'front', L: [['front', '正面突破', 'icon_act_adv'], ['pincer', '左右夾擊', 'icon_act_flank'], ['hold', '固守待援', 'icon_act_hold']] };
    if (mine) return { rec: ram ? 'gate' : lad ? 'climb' : r >= 1.3 ? 'gate' : 'lure', L: [['gate', '強攻城門', 'icon_eng_ram'], ['climb', '架梯登城', 'icon_eng_ladder', lad ? '' : '需要雲梯'], ['lure', '誘敵出城', 'icon_act_feint']] };
    const two = pv && pv.lines > 1; return { rec: r >= 1.15 ? 'sally' : two && r < 0.6 ? 'inner' : 'wall', L: [['wall', '死守城牆', 'icon_act_hold'], ['sally', '伺機出擊', 'icon_act_intercept'], ['inner', '退守內城', 'icon_act_relief', two ? '' : '只有一道牆']] }; };
  const SGE = () => ((TK.D.N.mil || {}).siege || {}).eng || {};
  function planRow(p, x, y, w) { const c = ctx(), P = K().P, Q = p.pq || (p.pq = W.plans(p.p)); if (!p.tac) p.tac = Q.rec; const gp = 10, cw = (w - gp * 2) / 3, ch = 50;
    Q.L.forEach(([k, n, ic, no], i) => { const px = x + i * (cw + gp), on = p.tac === k; c.fillStyle = on ? 'rgba(150,40,26,.92)' : 'rgba(70,48,28,.10)'; G.rr(px, y, cw, ch, 8); c.fill(); c.strokeStyle = on ? '#e8c25a' : 'rgba(110,78,42,.45)'; c.lineWidth = on ? 2 : 1; G.rr(px + 0.5, y + 0.5, cw - 1, ch - 1, 8); c.stroke();
      c.save(); if (no) c.globalAlpha = 0.4; if (on) { c.fillStyle = 'rgba(247,236,210,.92)'; c.beginPath(); c.arc(px + 32, y + ch / 2, 19, 0, 7); c.fill(); } K().icon(ic, px + 32, y + ch / 2, 34); G.txt(n, px + 62, y + (no ? 18 : 26), 16, on ? '#fff2d6' : P.ink, 'left', G.FONT_S, 900); c.restore();
      if (no) G.txt(no, px + 62, y + 37, 11, P.ng, 'left', G.FONT_S, 900); if (k === Q.rec) { c.fillStyle = on ? '#e8c25a' : '#7a5a2a'; G.rr(px + cw - 38, y - 6, 34, 15, 4); c.fill(); G.txt('建議', px + cw - 21, y + 2, 10, on ? '#3a1a0c' : '#fff2d6', 'center', G.FONT_S, 900); }
      if (!no) U().kit.push({ x: px, y, w: cw, h: ch, t: n, f: () => { p.tac = k; } }); }); }
  /* 開戰畫面：左我方、右敵方；頭像、兵種圖示、器具與城牆圖示，不寫說明 */
  function pBattle(p) { const h = H(), b = TK.battleOf(p.p); if (!b) { TK.S.pend = TK.S.pend.filter(q => q !== p.p); W.next(); return; }
    const pf = TK.S.pf, mineA = b.A.f === pf, sg = b.k === 'siege', title = sg ? (mineA ? '攻城：' : '守城：') + M().siteName(b.site) : (b.amb ? '攔截戰' : p.p.gd ? '守路戰' : '野戰') + '：' + TK.D.R[b.r].n;
    const f = h.frame(title, Math.min(620, G.LW - 40), 312), c = ctx(), P = K().P, hw = (f.w - 48 - 24) / 2, pv = sg ? (p.pv || (p.pv = BT.preview(p.p))) : null; (mineA ? [b.A, b.B] : [b.B, b.A]).forEach((sd, i) => { const x = f.x + 24 + i * (hw + 24), y = f.y + 42, col = sd.f ? TK.D.FB[sd.f].col : '#7a7468', def = sg && sd === b.B, L = (sd.H || []).slice(0, 6), s = 42;
      M().crest(x + 15, y + 14, 15, col, M().crestOf(sd.f)); G.txt(sd.f ? TK.D.FB[sd.f].n : '野武士', x + 38, y + 15, 17, P.ink, 'left', G.FONT_S, 900); G.txt(TK.teams(sd.tr) + ' 隊', x + hw, y + 15, 20, i ? P.ng : '#2f6fb0', 'right', G.FONT_S, 900);
      L.forEach((n, j) => { const px = x + j * (s + (L.length > 5 ? 4 : 5)), py = y + 36; TK.PORT.draw(n, px, py, s, s); c.strokeStyle = j ? 'rgba(90,60,30,.7)' : '#c9962e'; c.lineWidth = j ? 1 : 2.5; c.strokeRect(px, py, s, s); });   /* 金框＝總大將 */
      let tx = x; const ty = y + 104; for (const k of TK.TT) if (sd.tr[k]) { c.save(); c.beginPath(); c.rect(tx - 4, ty - 22, 40, 38); c.clip(); try { drawUnit(sprKey(sd.f, k), 'idle', G.t * 16.67, 0, tx + 14, ty + 15, 34, i ? -1 : 1); } catch (e) {} c.restore(); G.txt(String(sd.tr[k]), tx + 31, ty + 4, 14, P.ink, 'left', G.FONT, 900); tx += 58; }   /* 兵種＝那一家的兵本人 */
      if (pv && !def) (p.eic || (p.eic = [...new Set(pv.eng)].map(n => Object.keys(SGE()).find(k => SGE()[k].n === n)).filter(Boolean))).forEach((k, j) => K().icon('icon_eng_' + k, x + hw - 14 - j * 32, ty, 28));
      if (def) { K().icon('icon_tech_fortification', x + hw - 42, ty, 28); G.txt('Lv' + (sd.def || 1), x + hw, ty + 1, 13, P.ink, 'right', G.FONT_S, 900); } });
    const pa = TK.power(b.A, b.B), pb = TK.power(b.B, b.A), my = mineA ? pa : pb, en = mineA ? pb : pa, bx = f.x + 24, bw = f.w - 48, by = f.y + 166; c.fillStyle = '#b8483a'; G.rr(bx, by, bw, 15, 7); c.fill(); c.fillStyle = '#3f7fc4'; G.rr(bx, by, Math.max(14, bw * my / (my + en || 1)), 15, 7); c.fill(); G.txt('戰力 ' + (en ? (my / en).toFixed(1) : '∞') + ' 倍', bx + bw / 2, by + 8, 11, '#fff', 'center', G.FONT_S, 900);
    if (b.amb) { const me9 = (b.amb === 'A') === mineA; c.fillStyle = me9 ? '#2e7d32' : '#b8352a'; G.rr(bx + (me9 ? 0 : bw - 44), by - 7, 44, 16, 4); c.fill(); G.txt('伏兵', bx + (me9 ? 22 : bw - 22), by + 1.5, 11, '#fff', 'center', G.FONT_S, 900); }
    planRow(p, bx, f.y + 198, bw); let lx = bx + 22;
    if (sg && mineA && TK.besiege && b.B.f) { const a9 = TK.S.A.find(q => q.id === p.p.a); if (a9) h.btn(f.x + f.w - 150, f.y + 8, 96, 30, '圍困', () => { TK.besiege(a9); U().toast ? U().toast('圍住了 ' + M().siteName(b.site)) : G.UI.toast('圍住了 ' + M().siteName(b.site)); U().V.pnl = null; W.next() || (U().V.pnl = null); }, { fs: 13 }); }   /* 不打，先圍起來 */
    if (TK.REIN) { const me = mineA ? b.A : b.B, site = b.site || (TK.D.RS[b.r] || [])[0], RC = Object.assign({ calls: 2, food: 30 }, (TK.D.N.mil || {}).rein || {}), L = p.rl || (p.rl = site ? TK.REIN.cands(me.f, site, sg && mineA, []).slice(0, RC.calls) : []), off = !!TK.S.noRein;   /* 快進時戰力不足會自動調援軍：點一下開關 */
      if (L.length) { const n = L.reduce((a, q) => a + q.n, 0), y = f.y + f.h - 46; c.fillStyle = off ? 'rgba(70,48,28,.10)' : 'rgba(47,111,176,.16)'; G.rr(lx, y, 112, 32, 8); c.fill(); c.strokeStyle = off ? 'rgba(110,78,42,.4)' : '#2f6fb0'; c.lineWidth = 1.5; G.rr(lx, y, 112, 32, 8); c.stroke(); c.save(); if (off) c.globalAlpha = 0.45; K().icon('icon_st_aid', lx + 18, y + 16, 24); G.txt('援軍 ' + n + ' 隊', lx + 34, y + 17, 13, P.ink, 'left', G.FONT_S, 900); c.restore(); U().kit.push({ x: lx, y, w: 112, h: 32, t: '援軍', f: () => { TK.S.noRein = off ? 0 : 1; } }); lx += 122; } }
    const go = ctl => { const S = BT.start(p.p); if (!S) return; if (ctl) TK.CTRL.begin(S); W.cam = 0; W.man = 0; W.fx = null; U().V.pnl = { k: 'war' }; }, cc = TK.CTRL && TK.CTRL.can(b);
    h.btn(f.x + f.w - 372, f.y + f.h - 46, 110, 32, '快進', () => { const ev = TK.resolve(p.p); U().V.pnl = { k: 'report', L: ev, nx: 1 }; }, { fs: 12 });   /* 快進：馬上看這一仗的結果，關掉再接下一仗 */
    if (W.lop(p.p)) { const lw = Math.max(66, Math.min(112, f.x + f.w - 372 - 10 - lx)); h.btn(lx, f.y + f.h - 46, lw, 32, '懸殊自動', () => { TK.S.autoL = 1; const ev = TK.resolve(p.p); W.ev.push(...ev); U().V.pnl = null; W.next() || (U().V.pnl = null); }, { fs: 12 }); }   /* r3.826：窄畫面不壓到快進 */
    h.btn(f.x + f.w - 252, f.y + f.h - 46, 110, 32, '觀戰', () => { const L = TK.LIVE; if (L && L.can(p.p)) { U().V.pnl = null; L.fromBattle(p.p, W.live, { watch: 1, plan: p.tac }); return; } go(false); }, { fs: 12 });   /* 觀戰＝本傳引擎自動作戰（可隨時接手） */
    h.sealBtn(f.x + f.w - 132, f.y + f.h - 52, 110, 42, (mineA ? b.A : b.B).H.length ? '親自操作' : '指揮守軍', () => { const L = TK.LIVE; if (L && L.can(p.p)) { U().V.pnl = null; L.fromBattle(p.p, W.live, { plan: p.tac }); return; } if (cc) go(true); else G.UI.toast('這一戰我方沒有武將'); }, 14); }   /* 野戰：本傳引擎合戰（430／431）；攻城、守城暫用舊版 */

  /* ---------- 即時戰鬥畫面 ---------- */
  function pWar() { const S = BT.b; if (!S) { U().V.pnl = null; return; } const g = geo(), c = ctx(), h = H(), pf = TK.S.pf;
    drawBg(g);
    if (!S._ykpre && BT.ykList) { S._ykpre = 1; for (let i = 0; i < 2; i++) for (const y of BT.ykList(S, i)) unit('e:' + y.k); }   /* 開戰先載入雙方可召喚的妖怪圖集，召喚面板與召喚時不卡 */
    const HH = G.HERO_H || 64, mySide = S.info.A.f === pf ? 0 : 1;
    if (S.sg) wallShadow(S, g);
    const L = S.men.concat(S.gen).filter(e => e.alpha === undefined || e.alpha > 0).map(e => { const w = onWall(S, e); e._w = w; e._bh = 0; if (w) return [w.p.yc + 1, 0, e];
      /* 前後：牆段 y 範圍內的兵，在牆的守方側（後面）就先畫、被牆擋住，攻方側（前面）就後畫 */
      if (S.sg) for (const Ln of S.sg.lines) { const pc = Ln.P.find(q => e.y >= q.top && e.y < q.bot); if (!pc || pc.hp <= 0) continue; const lx = BT.LX(Ln, e.y); if (Math.abs(e.x - lx) > 260) continue;
        if (e.x > lx - 4) { e._bh = 1; return [pc.yc - 0.5, 0, e]; } return [pc.yc + 0.5, 0, e]; }
      return [e.y, 0, e]; });
    if (S.sg) { for (const Ln of S.sg.lines) for (const p of Ln.P) L.push([p.yc, 1, p]); for (const b of S.sg.B) L.push([b.y, 2, b]); for (const e of S.sg.eng) L.push([e.y, 3, e]); L.push([S.sg.base.y, 4, S.sg.base]); }
    L.sort((a, b) => a[0] - b[0]);
    for (const [, ty, e] of L) { if (ty === 1) { drawPiece(S, e, g); continue; } if (ty === 2) { drawBld(S, e, g); continue; } if (ty === 3) { drawEng(S, e, g); continue; } if (ty === 4) { drawBase(S, g); continue; }
      const sd = S.side[e.side], [sx, sy] = e._w ? (q => [q[0], q[1] - e._w.h * g.k])(g.toS(e._w.X + 4, e.y)) : g.toS(e.x, e.y), col = sd.f ? TK.D.FB[sd.f].col : '#7a7468', dk = g.depth(e.y), al = e.st === 'dead' ? (e.alpha === undefined ? Math.max(0, 1 - e.t / 60) : e.alpha) : 1;
      const st = e.st === 'dead' ? 'death' : e.st === 'atk' ? 'atk' : e.st === 'hurt' ? 'hurt' : e.mv ? 'walk' : 'idle', ms = e.st === 'atk' || e.st === 'hurt' || e.st === 'dead' ? e.t * 16.67 : S.t * 16.67 + (e.ph || 0);
      if (e.gen) { const h = TK.D.HB[e.n], key = h.at === 'hero' ? 'w_' + (e.w || ((G.SAVE.data || {}).rpg || {}).weapon || 'katana') : h.at,   /* 蒼真：出征選的武器 */ hpx = HH * dk * g.k * (BT.BODY[h.b] || 1) * 1.08;
        c.globalAlpha = 0.5 * al; c.fillStyle = col; c.beginPath(); c.ellipse(sx, sy, hpx * 0.32, hpx * 0.09, 0, 0, 7); c.fill(); c.globalAlpha = 1;
        const ctl = S.ctl && S.ctl.g === e; if (ctl) { c.strokeStyle = '#e8c25a'; c.lineWidth = 2; c.beginPath(); c.ellipse(sx, sy, hpx * 0.4, hpx * 0.12, 0, 0, 7); c.stroke(); }   /* 操作中 */
        if (e.inv > 0) c.globalAlpha = 0.55;
        if (!(key && drawUnit(/^(b_|n_|p_|w_)/.test(key) ? key : 'e:' + key, st, ms, e.act ? e.act.dur * 16.67 : st === 'atk' ? 700 : 0, sx, sy, hpx, e.face, '', al, e.act))) { c.fillStyle = col; c.fillRect(sx - 4, sy - hpx, 8, hpx); }
        if (e.st !== 'dead') { c.font = `900 ${10 * G.FS()}px ${G.FONT_S}`; const tw = c.measureText(e.n).width + 10, ny = sy - hpx * 1.25 - 10; c.fillStyle = 'rgba(16,10,10,.82)'; G.rr(sx - tw / 2, ny - 7, tw, 15, 3); c.fill(); c.fillStyle = col; c.fillRect(sx - tw / 2, ny - 7, 3, 15);
          G.txt(e.n, sx + 1, ny + 1, 10, '#f6ecd6', 'center', G.FONT_S, 900); c.fillStyle = 'rgba(0,0,0,.6)'; c.fillRect(sx - 16, ny + 10, 32, 3); c.fillStyle = '#e8c25a'; c.fillRect(sx - 16, ny + 10, 32 * e.hp / e.max, 3); }
        c.globalAlpha = 1; }
      else { const hpx = HH * dk * g.k;
        if (e.st !== 'dead') sashimono(sx, sy, e.face, col, hpx);
        const sk = e.yk ? 'e:' + e.yk : sprKey(sd.f, e.k), tm = e.yk ? null : tkMs(sk, e, st, ms, dk);
        const yh = e.yk ? hpx * (e.yt === 3 ? 1.6 : e.k === 'kyo' ? 1.35 : 1) : hpx;   /* 妖怪兵：巨型、強大級畫大一點 */
        const fl = e.stone > 0 ? 'grayscale(1) brightness(0.85)' : null;   /* 石化之瞳 */
        if (!(tm ? drawUnit(sk, fl ? e.st === 'dead' ? 'death' : 'idle' : st, tm[0], 0, sx, sy, hpx, e.face, fl || filtOf(sd.f), al, tm[1]) : drawUnit(sk, st, ms, st === 'atk' ? 700 : 0, sx, sy, yh, e.face, fl || (e.yk ? '' : filtOf(sd.f)), al))) { c.fillStyle = col; c.fillRect(sx - 3, sy - hpx, 6, hpx); }
        if (e.hp > 0 && e.hp < e.max) { const w = 22 * dk, y = sy - hpx - 4; c.fillStyle = 'rgba(10,8,12,.7)'; c.fillRect(sx - w / 2 - 1, y - 1, w + 2, 4); c.fillStyle = e.side === mySide ? '#5aa0e8' : '#d8503c'; c.fillRect(sx - w / 2, y, w * e.hp / e.max, 2); } }
      if (e.fl) { c.globalAlpha = e.fl / 24; c.fillStyle = '#fff'; c.beginPath(); c.arc(sx, sy - HH * dk * g.k * 0.5, 6, 0, 7); c.fill(); c.globalAlpha = 1; } }
    /* 透視：被牆擋住的兵，在牆上再畫一層淡淡的灰白剪影（看得到在牆後，不會像站在牆上） */
    if (S.sg) for (const e of S.men.concat(S.gen)) { if (!e._bh || e.hp <= 0 || e.st === 'dead') continue; const sd = S.side[e.side], [sx, sy] = g.toS(e.x, e.y), dk = g.depth(e.y), hpx = HH * dk * g.k * (e.gen ? (BT.BODY[TK.D.HB[e.n].b] || 1) * 1.08 : 1);
      const st = e.st === 'atk' ? 'atk' : e.st === 'hurt' ? 'hurt' : e.mv ? 'walk' : 'idle', ms = e.st === 'atk' || e.st === 'hurt' ? e.t * 16.67 : S.t * 16.67 + (e.ph || 0), GF = 'grayscale(1) brightness(1.9)';
      if (e.gen) { const h = TK.D.HB[e.n], key = h.at === 'hero' ? 'w_' + (e.w || ((G.SAVE.data || {}).rpg || {}).weapon || 'katana') : h.at; drawUnit(/^(b_|n_|p_|w_)/.test(key) ? key : 'e:' + key, st, ms, e.act ? e.act.dur * 16.67 : st === 'atk' ? 700 : 0, sx, sy, hpx, e.face, GF, 0.34, e.act); }
      else { const sk = e.yk ? 'e:' + e.yk : sprKey(sd.f, e.k), tm = e.yk ? null : tkMs(sk, e, st, ms, dk); if (tm) drawUnit(sk, st, tm[0], 0, sx, sy, hpx, e.face, GF, 0.34, tm[1]); else drawUnit(sk, st, ms, st === 'atk' ? 700 : 0, sx, sy, hpx * (e.yk ? (e.yt === 3 ? 1.6 : 1) : 1), e.face, GF, 0.34); } }
    for (const s of S.shots) { if (s.t < 0) continue; const k = s.t / s.T, rl = s.o && !s.o.gen && REL[sprKey(S.side[s.o.side].f, s.o.k)], dk0 = g.depth(s.y), hh = (G.HERO_H || 64) * g.k * (rl ? 0.55 + (rl[1] / 405 * dk0 - 0.55) * (1 - k) : 0.55), [x0, y0] = g.toS(rl ? s.x - s.f * 14 + s.f * rl[0] / 405 * (G.HERO_H || 64) * dk0 : s.x, s.y), [x1, y1] = g.toS(s.tx, s.ty), arc = s.k === 1 ? 26 : s.k >= 3 ? 70 * g.k * 2 : 4, x = x0 + (x1 - x0) * k, y = y0 - hh + (y1 - y0) * k - Math.sin(k * Math.PI) * arc;
      if (s.k === 6 && s.sp) { const dx = x1 - x0, dy = y1 - y0, l = dx < 0; if (drawSp(s.sp, s.t * 16.67, x, y, 60 * g.k, 60 * g.k, l, 1, 1, Math.atan2(l ? -dy : dy, Math.abs(dx)))) continue; }   /* 依飛行方向轉向（圖朝右；往左時鏡像） */
      if (s.k === 6) { c.fillStyle = '#bfe4ff'; c.globalAlpha = 0.9; c.beginPath(); c.arc(x, y, 6, 0, 7); c.fill(); c.globalAlpha = 0.35; c.beginPath(); c.arc(x, y, 11, 0, 7); c.fill(); c.globalAlpha = 1; continue; }   /* 遠擊 */
      if (s.k >= 3) { c.fillStyle = s.k === 3 ? '#8a8070' : '#2a2622'; c.beginPath(); c.arc(x, y, (s.k === 3 ? 7 : 5) * g.k * 2, 0, 7); c.fill(); continue; }   /* 投石、砲彈 */
      c.strokeStyle = s.k === 1 ? '#e8dcc0' : '#ffd27a'; c.lineWidth = s.k === 1 ? 1.5 : 2.5; c.beginPath(); c.moveTo(x, y); c.lineTo(x - (x1 - x0) * 0.04, y - (y1 - y0) * 0.04); c.stroke(); }
    drawFx(S, g);
    // 頂部：左右角落各一塊兵力牌＋中間計時牌（半透明，不整條擋住戰場）
    [0, 1].forEach(si => { const sd = S.side[si], col = sd.f ? TK.D.FB[sd.f].col : '#7a7468', rem = BT.remain(si), k = rem / Math.max(1, sd.t0), w = 232, x = si ? G.LW - 6 - w : 6, y = 5, d = si ? -1 : 1, cx = si ? x + w - 20 : x + 20;
      c.fillStyle = 'rgba(18,12,10,.62)'; G.rr(x, y, w, 32, 6); c.fill(); c.fillStyle = col; c.fillRect(si ? x + w - 3 : x, y + 4, 3, 24);
      M().crest(cx, y + 16, 11, col, M().crestOf(sd.f));
      G.txt(h.fit((sd.f ? TK.D.FB[sd.f].n : '野怪'), 120, 12), cx + d * 18, y + 11, 12, '#f0d896', si ? 'right' : 'left', G.FONT_S, 900);
      G.txt(Math.round(rem) + ' 隊', si ? x + 12 : x + w - 12, y + 11, 12, '#f6ecd6', si ? 'left' : 'right', G.FONT, 900);
      const bw = w - 52, bx = si ? x + 10 : x + 42; c.fillStyle = 'rgba(255,255,255,.14)'; c.fillRect(bx, y + 22, bw, 4); c.fillStyle = col; c.fillRect(si ? bx + bw * (1 - k) : bx, y + 22, bw * k, 4);
      if (S.sp) { const cap = (TK.D.N.mil.yk || { sp: { cap: 100 } }).sp.cap, v = S.sp[si], vw = 120, vx = x, vy = y + 35;   /* 都靠牌子左緣：右側的不會壓到軍令鈕 */   /* 靈力條（紫）：召喚妖怪兵用 */
        c.fillStyle = 'rgba(18,12,10,.62)'; G.rr(vx, vy, vw, 14, 4); c.fill(); c.fillStyle = 'rgba(160,110,230,.25)'; c.fillRect(vx + 22, vy + 4, vw - 50, 6); c.fillStyle = '#a978f0'; c.fillRect(si ? vx + 22 + (vw - 50) * (1 - v / cap) : vx + 22, vy + 4, (vw - 50) * v / cap, 6);
        G.txt('靈', vx + 11, vy + 7.5, 10, '#d8c0ff', 'center', G.FONT_S, 900); G.txt(String(Math.floor(v)), vx + vw - 6, vy + 7.5, 10, '#e8dcff', 'right', G.FONT, 900); } });
    const sec = Math.max(0, Math.round(S.tmax / 60) - Math.floor(S.t / 60)), tt = Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0'), pw = S.sg ? 108 : 64;
    c.fillStyle = 'rgba(18,12,10,.62)'; G.rr(G.LW / 2 - pw / 2, 5, pw, S.sg ? 34 : 24, 6); c.fill();
    if (S.sg) { const nb = BT.bldLeft(); G.txt(tt, G.LW / 2, 15, 13, '#f6ecd6', 'center', G.FONT, 900); G.txt(nb ? '設施 ' + nb + ' 座' : '本陣 ' + Math.floor(S.sg.base.n / 60) + '／' + Math.round(S.sg.base.need / 60) + ' 秒', G.LW / 2, 30, 10, nb ? '#d8c8a0' : '#e8c25a', 'center', G.FONT, 700); }
    else if (S.ex) { c.fillStyle = 'rgba(18,12,10,.62)'; G.rr(G.LW / 2 - 80, 5, 160, 24, 6); c.fill(); G.txt(tt, G.LW / 2 - 40, 17, 13, '#f6ecd6', 'center', G.FONT, 900); G.txt(S.ex.rest ? '整備 ' + Math.ceil(S.ex.rest / 60) : '第 ' + (S.ex.w + 1) + '／' + S.ex.n + ' 波', G.LW / 2 + 36, 17, 12, S.ex.rest ? '#9fe07a' : '#e8c25a', 'center', G.FONT_S, 900); }   /* 探索：波數、整備倒數 */
    else G.txt(tt, G.LW / 2, 17, 13, '#f6ecd6', 'center', G.FONT, 900);
    if (S.rein) for (let si = 0; si < 2; si++) { const Q = S.rein[si].q; if (!Q.length) continue; const q = Q.reduce((a, b) => (a.at < b.at ? a : b)), n = Q.reduce((a, b) => a + TK.teams(b.tr), 0), s2 = Math.max(0, Math.ceil((q.at - S.t) / 60)), t = '援兵 ' + n + ' 隊　' + s2 + ' 秒', w = 104, x0 = si ? G.LW - 248 - w : 248;   /* 424：在路上的援兵 */
      c.fillStyle = 'rgba(18,12,10,.66)'; G.rr(x0, 34, w, 20, 6); c.fill(); G.txt(t, x0 + w / 2, 44.5, 11, '#9fe07a', 'center', G.FONT_S, 900); }
    if (!S.done) ZL.forEach(([t, z], i) => h.btn(8 + G.SAFE.l + i * 34, 58, 32, 22, t, () => { W.setZ(z); W.man = 0; }, { fs: 11, on: Math.abs(W.z - z) < 0.05 }));   /* 鏡頭遠中近 */
    if (S.side.some(sd => sd.freeze > 0)) G.txt('伏兵！', G.LW / 2, 60, 18, '#ffd27a', 'center', G.FONT_S, 900);
    // 底列：速度、撤退
    const mySi = S.info.A.f === pf ? 0 : S.info.B.f === pf ? 1 : -1;
    if (S.ctl) { if (!S.done) TK.CTRL.draw(S); }   /* 親自操作：頭像列、軍令、8 鍵、搖桿（411） */
    else { const by = G.LH - 38; [1, 2, 4].forEach((v, i) => h.btn(10 + i * 52, by, 48, 28, '×' + v, () => { W.speed = v; }, { fs: 11, on: W.speed === v }));
      if (mySi >= 0 && !S.done) h.btn(G.LW - 100, by, 90, 28, '撤退', () => BT.retreat(mySi), { fs: 12 }); }
    strip(S, g);
    if (S.done) result(S, mySi); }
  function result(S, mySi) { const h = H(), win = (S.done.win === 'A' ? 0 : 1) === mySi, f = h.frame(S.done.retreat && !win ? '撤退' : win ? (S.ex ? (S.info.m === 'trial' ? '試煉通過' : '清除完成') : '勝利') : '敗北', 360, 170), P = K().P;
    if (S.ex) { G.txt('清掉 ' + Math.min(S.ex.n, win ? S.ex.n : S.ex.w) + '／' + S.ex.n + ' 波', f.x + 28, f.y + 56, 13, P.ink, 'left', G.FONT_S, 900); G.txt('我方剩 ' + Math.round(S.done.rem[0]) + '／' + S.side[0].t0 + ' 隊', f.x + 28, f.y + 82, 12, P.ok, 'left', G.FONT, 700);
      h.sealBtn(f.x + f.w - 120, f.y + f.h - 52, 100, 40, '確定', () => { W.ev.push(...(BT.commit() || [])); U().V.pnl = null; W.next(); }, 14); return; }
    [0, 1].forEach(si => { const sd = S.side[si]; G.txt((sd.f ? TK.D.FB[sd.f].n : '野怪') + '：剩 ' + Math.round(S.done.rem[si]) + '／' + sd.t0 + ' 隊', f.x + 28, f.y + 56 + si * 26, 12, si === mySi ? P.ok : P.ng, 'left', G.FONT, 700); });
    h.sealBtn(f.x + f.w - 120, f.y + f.h - 52, 100, 40, '確定', () => { W.ev.push(...(BT.commit() || [])); U().V.pnl = null; W.next(); }, 14); }
  W.step = function () { if (!BT.b) return; camStep(); if (BT.b.done) return; const n = BT.b.ctl ? 1 : W.speed; for (let i = 0; i < n; i++) BT.step(); };
  /* 軍令購買面板用的小圖：器具、設施（h＝畫面高，腳底在 (x,y)） */
  const ICO = { ladder: ['war_ladder_b', 0.9], cart: ['war_bamboo_cart', 1], ram: ['war_ram', 1], cannon: ['war_cannon', 1], tower: ['war_tower', 1.15], abatis: ['war_abatis', 1], bamboo: ['war_bamboo', 1] };
  W.icon = function (k, x, y, h) { if (k.startsWith('yk:')) { const u = unit('e:' + k.slice(3)); if (!u) return false; const r = rec(u, 'idle'); if (!r) return false; const fr = r.f[0]; G.ANIM.draw(u, fr, x, y, h / Math.max(fr[3], fr[2] * 0.9), false); return true; } if (k === 'catapult') return art('siege_catapult_1', x, y, h / 385, 256, 480); const q = ICO[k], u = X2(), R = q && u && u.fx && u.fx[q[0]]; if (!R) return false;
    const fr = R.f[0], s = h * q[1] / Math.max(fr[2], fr[3]); return x2(q[0], 0, x, y, 0, 0, { H: fr[3] * s }); };
  W.panels = { battle: pBattle, war: pWar };
  W.SGD = { piece: drawPiece, bld: drawBld, eng: drawEng, shadow: wallShadow }; W.sprKey = sprKey;   /* 431：敵兵照勢力換兵圖 */   /* 432：城牆、設施、器具照天下爭霸的畫法畫在本傳地圖上 */
})();
