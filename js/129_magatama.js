/* ==========================================================================
 * 神諭之地 — 129_magatama.js
 * 版本    : r3.896.0  (2027-01-03)　修練與天命重新規劃：基礎、進階、輔助、身法、天命各 10 項，舊點數退回，巔峰每級多 1 點技能點；進階頁也有圓圈；跳過鍵只在說話時出現；回到標題的確認畫面修正
 * 舊版    : r3.894.0  (2027-01-03)　新手教學重做（五個人、選單教學、白丸陪練、鐵心強化）；任務追蹤全部任務共用一套指路；劇情走位被擋住時直接走過去；河童改用水妖叫聲
 * 舊版    : r3.889.0  (2027-01-02)　對話、閒聊、站在地圖上的人、物件圖全部用編號對應（半身像不再用名字找）；補人物與物件編號，發佈前檢查漏編號；妖怪與夥伴音效加大、音效大小改在最後輸出調；馬牛不能穿過；宙斯影子；妖怪村樹根；石像之庭三人與碎石；同行的人在場時任務說不到話修好
 * 舊版    : r3.885.0  (2027-01-01)　所有人都會走動、開場不再衝到面前、名牌跟人不重疊、頭目兩段狂暴與免疫冰凍、招式警戒重做、全部招式音效與擊退、留守夥伴、神社守城戰、五個小任務
 * 舊版    : r3.876.0  (2026-12-31)　白天地圖、空手圖、里歐特效、天候、鎌鼬之羽、程式合併
 * 舊版    : r3.875.0  (2026-12-31)　合併前各檔的版本歷史在 git
 * 說明    : 靈紋、勾玉、器魂、狀態異常
 * 內容    : 每一段的執行先後看順位號碼，跟在檔案裡的位置無關
 *            870　88_rune
 *           1250　129_magatama
 *           3180　352_sz_gear
 * ========================================================================== */

/* ■ 88_rune
 * 說明    : 靈紋 16 種、套裝 4 件招式 8 種、三神器 4 種、狀態異常（燃燒／冰凍／感電／破甲）、爆氣、增益圖示。
 *           ・公式：傷害＝主角攻擊 × 係數 × 靈紋等級倍率（Lv1 ×1.0／Lv2 ×1.3／Lv3 ×1.7）；可會心；不吃技能倍率與連段加成；敵防、難度照常。
 *             實作：G.damageOni(e, 係數×等級倍率, …, { rune: 1 })；rune 傷害不會再觸發靈紋（避免連鎖爆量）。
 *           ・靈紋：傳說裝備 1 條（Lv1～2）、神話 2 條（Lv2～3）；不佔原詞綴；同名取高等級。舊存檔的傳說／神話裝備第一次讀到時補上（it.rn）。
 *           ・套裝：原 2／4 件數值不變，4 件再多一招（合戰「陽陣」留待合戰）。
 *           ・三神器：草薙劍（叢雲）、八咫鏡（日鏡）、八尺瓊勾玉（勾玉輪）、三件全帶（天照）。
 *           ・素材：x2_ling（紙鶴／紙狐／紙人、勾玉、黃泉之手、日鏡、冰殼）、x2_core（燃燒、光柱、法陣、命中）、x2_ui（增益圖示）、
 *             精英氣紋（a/p/aura_*.webp，由 89_obj 載入）當爆氣光焰。
 *           ・護法童子：飛行物不好逐一辨識，改為 6 秒減傷 50%＋日鏡護盾（效果等同擋下大部分遠程傷害）。
 * 依賴    : 07_rpg（SETS／QUAL／recalc／S）、15_skill（G.BUFF）、03_actors（damageOni／hurtHero／drawFx／fxStep）、
 *           76_vfx／84_fxkit／86_fx2（VX.*）、13_weapons（G.WPN）、08_menu（itemCard 呼叫 G.RUNE.card）。
 * 存檔    : rpg.eq／bag 裡的裝備多一個欄位 rn＝[[靈紋id, 等級], …]。
 */
G.MOD(870, '88_rune', (function () {
  'use strict';
  const R = G.RPG, VX = G.VX, H = G.H, A = G.ANIM, HH = G.FN.hh, S = G.FN.depth, TAU = 6.2832, ctx = G.ctx;
  /* r3.107.2：吸魂——魂從敵人身上被抽出、一縷一縷螺旋吸進主角胸口（12 顆柔光粒子錯開出發、加速、帶拖尾），最後在胸口亮一下；不再是一整顆圓球飛過來 */
  function soulDraw(o, hz) { const L = o.life - 12, tx = H.x, ty = H.y - hz * 0.55, c = '190,160,255', c2 = '235,225,255'; ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 12; i++) { const d0 = i * 1.4, sd = o.sd + i * 0.53, ox = Math.cos(sd) * hz * 0.22, oy = Math.sin(sd * 1.7) * hz * 0.18, sx = o.x + ox, sy = o.y + oy, side = (i % 2 ? 1 : -1) * hz * (0.35 + 0.1 * (i % 3));
      for (let k = 0; k < 7; k++) { const q = Math.max(0, Math.min(1, (o.t - d0 - k * 0.6) / L)); if (q <= 0 || q >= 1) continue; const e = q * q * (3 - 2 * q), u = e * e,   // 先慢後快
          mx = (sx + tx) / 2 - (ty - sy) / Math.hypot(tx - sx, ty - sy || 1) * side, my = (sy + ty) / 2 + (tx - sx) / Math.hypot(tx - sx, ty - sy || 1) * side * 0.5,
          x = (1 - u) * (1 - u) * sx + 2 * (1 - u) * u * mx + u * u * tx, y = (1 - u) * (1 - u) * sy + 2 * (1 - u) * u * my + u * u * ty, r = hz * (0.05 - k * 0.005) * (1 - u * 0.5), a = (1 - k * 0.13) * Math.min(1, q * 6) * (1 - Math.max(0, u - 0.85) / 0.15);
        const g = ctx.createRadialGradient(x, y, 0, x, y, r * 2.2); g.addColorStop(0, 'rgba(' + c2 + ',' + 0.85 * a + ')'); g.addColorStop(0.35, 'rgba(' + c + ',' + 0.45 * a + ')'); g.addColorStop(1, 'rgba(' + c + ',0)'); ctx.fillStyle = g; ctx.fillRect(x - r * 2.2, y - r * 2.2, r * 4.4, r * 4.4); } }
    const sq = Math.max(0, (o.t - o.life + 14) / 14); if (sq > 0) { const R = hz * (0.25 + 0.2 * sq), a = Math.sin(sq * Math.PI), g = ctx.createRadialGradient(tx, ty, 0, tx, ty, R); g.addColorStop(0, 'rgba(' + c2 + ',' + 0.5 * a + ')'); g.addColorStop(1, 'rgba(' + c + ',0)'); ctx.fillStyle = g; ctx.fillRect(tx - R, ty - R, R * 2, R * 2); }
    const fq = Math.max(0, 1 - o.t / 10); if (fq > 0) { const R = hz * 0.3, g = ctx.createRadialGradient(o.x, o.y, 0, o.x, o.y, R); g.addColorStop(0, 'rgba(' + c + ',' + 0.35 * fq + ')'); g.addColorStop(1, 'rgba(' + c + ',0)'); ctx.fillStyle = g; ctx.fillRect(o.x - R, o.y - R, R * 2, R * 2); }
    ctx.restore(); }
  if (!R || !VX) return;
  const rnd = G.FN.rnd, ri = (a, b) => Math.floor(rnd(a, b + 1)), sec = G.FN.frames;
  const BUF = () => G.BUFF;
  /* ======================= 資料 ======================= */
  const RN = G.DATA['88_rune'].RN;
  const IDS = Object.keys(RN), LVM = [0, 1.0, 1.3, 1.7];
  const SETM = { wind: ['風球環繞', '3 顆風球環繞，碰到敵人 100%，8 秒補滿'], mirror: ['鏡返', '閃避成功時反擊 180%（3 秒）'], foxfire: ['狐火', '會心時放出 3 團追蹤狐火，各 60%（2 秒）'],
    thunder: ['雷陣', '每 10 秒連劈 3 道落雷，各 120%'], onibi: ['鬼火爆', '擊殺後原地爆炸 150%，半徑 1.5 身高'], tide: ['潮浪', '每 8 秒掀起潮浪 130%，推開敵人'],
    yomi: ['黃泉之手', '對血量低於 20% 的敵人 250%（同一隻 6 秒）'], tenmon: ['天光', '每第 10 次命中降下光柱 300%'] };
  const JG = { akaorochi: ['叢雲・疾風', '攻擊 +30%、攻擊速度 +25%、移動速度 +15%（常駐）'], komakin: ['日鏡', '受致命傷時改成反射光束 500%，免死（60 秒）'], kinhannya: ['勾玉輪', '身上勾玉的共鳴件數 +2（有 1 顆以上的系）'] };
  const JG3 = ['天照', '三神器同時裝備（草薙劍・武器、八咫鏡・胴、八尺瓊勾玉・御守）可用裝備技：光柱雨 10 道，各 400%（60 秒）'];
  /* 套裝 4 件的裝備技說明：讀 257 的同一份（原本這裡還留著舊的自動效果，跟實際不一樣） */
  const setLn = k => (G.ESK && G.ESK.line && G.ESK.line(k)) || SETM[k][0] + '：' + SETM[k][1];
  /* ---------- 靈紋配給（傳說 1、神話 2；舊裝備補上） ---------- */
  function ensure(it) { if (!it || it.rn !== undefined) return it; if (it.q < 4) { it.rn = 0; return it; }
    const n = it.q >= 5 ? 2 : 1, pool = IDS.slice(), out = [];
    for (let i = 0; i < n; i++) { const k = pool.splice(ri(0, pool.length - 1), 1)[0]; out.push([k, it.q >= 5 ? ri(2, 3) : ri(1, 2)]); }
    it.rn = out; G.SAVE.markDirty(); return it; }
  const mk0 = R.make.bind(R); R.make = function () { return ensure(mk0.apply(this, arguments)); };
  /* 目前生效：靈紋（同名取高）、套裝 4 件、三神器 */
  const ON = { rn: {}, set: {}, own: {}, jg: {}, jg3: false };   /* r3.403.0：own＝4 件湊齊（裝備技可用）；set＝目前正在發動的效果（由 257 裝備技開關） */
  function scan() { const d = R.d(); ON.rn = {}; ON.pw = {}; ON.set = {}; ON.own = {}; ON.jg = {}; if (G.ESK && G.ESK.act) for (const k in G.ESK.act) ON.set[k] = 1; let nj = 0; if (!d || !d.eq) return;
    const cnt = {}; for (const k of R.SLOT) { const it = d.eq[k]; if (!it) continue; ensure(it); if (it.rn) for (const [id, lv] of it.rn) { ON.rn[id] = Math.max(ON.rn[id] || 0, Math.min(3, lv + ((it.en || 0) >= 20 ? 1 : 0))); if (it.rk) (ON.pw || (ON.pw = {}))[id] = Math.max((ON.pw && ON.pw[id]) || 1, it.rk); }   // r3.63.0：強化 +20 靈紋 +1 級（最高 3）
      if (it.set) cnt[it.set] = (cnt[it.set] || 0) + 1; const t = R.TPL[it.t]; if (t && t.jingi && !ON.jg[t.jingi]) { ON.jg[t.jingi] = 1; nj++; } }
    for (const k in cnt) if (cnt[k] >= 4 && SETM[k]) ON.own[k] = 1;   /* r3.403.0：4 件不再自動發動，改成裝備技（257） */
    // r3.348.0：八咫鏡改成胴 → 三件可同時裝備，天照＝三件都裝備中
    ON.jg3 = nj >= 3; }
  const rc0 = R.recalc.bind(R); R.recalc = function () { const r = rc0.apply(this, arguments); try { scan(); } catch (e) { console.warn('rune', e); } return r; };
  /* ---------- 物品卡：靈紋／套裝招式／神器招式 ---------- */
  /* r3.57.0：給物品卡折疊區用——回傳 [文字, 顏色]，由卡片自行換行 */
  function lines(it) { ensure(it); const L = [];
    if (it.rn && it.rn.length) for (const [id, lv] of it.rn) { const r = RN[id]; L.push(['◆ ' + r.n + ' Lv' + lv + '：' + r.d + (r.cd ? '（' + r.cd + ' 秒）' : ''), r.c]); }
    if (it.set && SETM[it.set]) L.push(['4 件裝備技・' + setLn(it.set), ON.own[it.set] ? '#f3d98a' : '#9a8f7c']);
    const t = R.TPL[it.t]; if (t && t.jingi && JG[t.jingi]) { L.push(['神器招式・' + JG[t.jingi][0] + '：' + JG[t.jingi][1], '#ffe28a']); L.push([JG3[0] + '：' + JG3[1], ON.jg3 ? '#ffe28a' : '#9a8f7c']); }
    return L; }
  function card(it, x, yy, w, L) { ensure(it); const T = (t, c, s, xx) => G.txt(t, xx || x + 16, yy, s || 11, c, 'left', G.FONT, 600);
    if (it.rn && it.rn.length) { yy += 2; T('靈紋', '#c8a8ff', 12); yy += L; for (const [id, lv] of it.rn) { const r = RN[id]; T('◆ ' + r.n + ' Lv' + lv + '：' + r.d + (r.cd ? '（' + r.cd + ' 秒）' : ''), r.c, 10.5, x + 22); yy += L; } }
    if (it.set && SETM[it.set]) { T('4 件裝備技・' + setLn(it.set), ON.own[it.set] ? '#f3d98a' : '#9a8f7c', 10.5, x + 22); yy += L; }
    const t = R.TPL[it.t]; if (t && t.jingi && JG[t.jingi]) { T('神器招式・' + JG[t.jingi][0] + '：' + JG[t.jingi][1], '#ffe28a', 10.5, x + 22); yy += L; T(JG3[0] + '：' + JG3[1], ON.jg3 ? '#ffe28a' : '#9a8f7c', 10.5, x + 22); yy += L; }
    return yy; }

  /* ======================= 共用 ======================= */
  const lvOf = id => ON.rn[id] || 0;
  const LVP = id => LVM[lvOf(id)] * ((ON.pw && ON.pw[id]) || 1);   /* r3.509.0：名物／兌換品的靈紋強度（it.rk 1.2～1.4） */
  const CD = {}, ready = (k, s) => { if ((CD[k] || 0) > G.t) return false; CD[k] = G.t + sec(s); return true; };
  const alive = e => e && e.st !== 'dead' && e.hp > 0 && e.alpha !== 0 && !(e.head && /^(sleep|cut|wake)$/.test(e.s));
  const foes = () => { const L = G.E.filter(alive), hd = L.some(e => e.head); return hd ? L.filter(e => e.head || !e.bb) : L; };
  const near = (x, y, r) => foes().filter(e => Math.hypot(e.x - x, (e.y - y) * 1.4) < r);
  const nearest = (x, y, r, ex) => { let b = null, bd = r || 1e9; for (const e of foes()) { if (ex && ex.includes(e)) continue; const d = Math.hypot(e.x - x, (e.y - y) * 1.4); if (d < bd) { bd = d; b = e; } } return b; };
  const chest = e => e.y - HH() * (e.ratio || 1) * S(e.y) * 0.55;
  function dmg(e, coef, big, o) { if (!alive(e)) return; G.damageOni(e, coef, !!big, false, Object.assign({ rune: 1 }, o || {})); }
  const RD = (e, id, coef, big) => dmg(e, coef * LVM[lvOf(id) || 1] * ((ON.pw && ON.pw[id]) || 1), big);
  const s2 = (n, o) => VX.s2 && VX.s2(n, o);
  ['x2_ling', 'x2_ui'].forEach(k => (function w() { if (!A.IDX || !VX.x2) return G.WAIT(w, 200); VX.x2(k); })());
  /* 自己的實體：投射物／召喚物（fxStep 更新、drawFx 繪製） */
  const E = []; G.RUNE = { RN, SETM, JG, ON, ensure, card, lines, scan, E, burn, frost, shock, armor, lvOf: id => lvOf(id) };   /* r3.512.0：lvOf 給 302 用 */   // r3.59.0：狀態函式給夥伴版靈紋（99_partner6）

  /* ======================= 狀態異常 ======================= */
  function burn(e) { const s = e.st2 = e.st2 || {}; s.bn = Math.min(3, (s.bn || 0) + 1); s.bnT = sec(4); }
  /* r3.885.0：頭目免疫冰凍——不結冰、不變慢；疊滿三層改成冰塊當場炸開多打一下（雪女之手甲、霜的靈紋對頭目照樣有用） */
  function frostB(e) { const s = e.st2 = e.st2 || {}; if ((s.frzCd || 0) > G.t) return; s.fb = (s.fb || 0) + 1; if (s.fb < 3) return; s.fb = 0; s.frzCd = G.t + sec(6); s.frb = G.t + sec(1.5); const k = HH() * S(e.y) * Math.min(1.8, e.ratio || e.size || 1); AFX.play('p_shion_fx', 'freeze_snap', { x: e.x, y: e.y + k * 0.05, size: k * 1.5, by: 'h', anc: 'b', tpf: 3 }); KU('moon', () => { G.KF.burst(e.x, e.y, 0.5, 2.2); }); dmg(e, 1.2, true); }
  function frost(e) { if (e.bb || e.boss) return frostB(e); const s = e.st2 = e.st2 || {}; if ((s.frzCd || 0) > G.t) return; s.fr = (s.fr || 0) + 1; s.frT = sec(4);
    if (s.fr >= 3) { KU('moon', () => { const K2 = G.KF; K2.burst(e.x, e.y, 0.5 * (e.ratio || 1), 2.2); K2.puff(e.x, e.y, 1.2); K2.glint(e.x, e.y, 0.6 * (e.ratio || 1), 0.5, 12); }); { const k = HH() * S(e.y) * (e.ratio || 1); AFX.play('p_shion_fx', 'freeze_snap', { x: e.x, y: e.y + k * 0.05, size: k * 1.7, by: 'h', anc: 'b', tpf: 4 }); }   /* r3.197.0：凍結瞬間＝夥伴紫苑的手繪冰牙合攏 */ if (!AFX.ok('p_shion_fx', 'freeze_snap')) KFa(22, 'o', (c2, u) => { const k = HH() * S(e.y) * (e.ratio || 1); for (let i = 0; i < 7; i++) { const an = i * 0.9 + 0.3, d = k * (0.2 + 0.5 * Math.min(1, u / 10)); snow(c2, e.x + Math.cos(an) * d, e.y - k * 0.5 + Math.sin(an) * d * 0.8, k * 0.07, u * 0.1 + i, 1 - u / 22); } }); s.fr = 0; s.frz = sec(1.5);   /* r3.196.0：凍住的瞬間白霜炸開＋雪花 */ s.frzCd = G.t + sec(6); s.frBig = !!e.bb; G.UI.toast && 0; } }
  function shock(e) { const s = e.st2 = e.st2 || {}; s.sk = sec(6); }
  function armor(e) { e.db = e.db || {}; e.db.def = Math.max(e.db.def || 0, 20); e.db.defT = Math.max(e.db.defT || 0, sec(5)); (e.st2 = e.st2 || {}).ha = sec(5); }
  function statusStep() { for (const e of G.E) { const s = e.st2; if (!s) continue; if (e.st === 'dead') { e.st2 = null; continue; }
      if (s.bnT > 0) { s.bnT--; if (s.bnT % 60 === 0) dmg(e, 0.35 * s.bn * LVM[lvOf('en') || 1] * ((ON.pw && ON.pw.en) || 1)); if (!s.bnT) s.bn = 0; }
      if (s.frT > 0 && --s.frT === 0) s.fr = 0;
      if (s.frz > 0) { s.frz--; if (!s.frz && !(G.STFX_V2 && G.STFX2) && !(G.STFX && G.STFX.on())) s2('fx_ice_shell_break', { x: e.x, y: e.y - HH() * S(e.y) * 0.6, k: Math.max(0.8, (e.ratio || 1) * 0.9), life: 20 }); }
      if (s.sk > 0) s.sk--; if (s.ha > 0) s.ha--; } }
  // 冰凍：一般敵人停住；頭目變慢 40%（跳過 40% 的格）
  const os0 = G.oniStep; G.oniStep = function (e) { const s = e.st2; if (s && s.frz > 0) { if (!s.frBig) { if (e.flash > 0) e.flash--; return; } s.acc = (s.acc || 0) + 0.6; if (s.acc < 1) return; s.acc -= 1; } return os0(e); };
  /* r3.59.0：燃燒＝身上 2～4 簇火苗往上竄＋身體橘紅閃爍（G.FLAMES 供茨木灼燒共用） */
  /* r3.358.0：灼燒火焰改用預先畫好的小圖（原本每格每團火建一次放射漸層＋路徑，敵人一多很吃效能）；WebGL 時順便照亮周圍 */
  let FLI = null, FLG = null; function flSpr() { if (FLI) return; const mk = G.FN.canvas;
    FLI = mk(64, 96, (g) => { const gr = g.createRadialGradient(32, 62, 0, 32, 62, 34); gr.addColorStop(0, 'rgba(255,240,170,1)'); gr.addColorStop(0.45, 'rgba(255,140,40,.8)'); gr.addColorStop(1, 'rgba(200,40,10,0)'); g.fillStyle = gr; g.beginPath(); g.moveTo(32, 4); g.quadraticCurveTo(62, 58, 32, 92); g.quadraticCurveTo(2, 58, 32, 4); g.fill(); });
    FLG = mk(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,110,40,1)'); gr.addColorStop(0.6, 'rgba(255,110,40,.45)'); gr.addColorStop(1, 'rgba(255,110,40,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); }); }
  function flames(e, n) { flSpr(); const h = HH() * (e.ratio || 1) * S(e.y), t = G.t; ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const a0 = 0.18 + 0.08 * Math.sin(t * 0.3); ctx.globalAlpha = a0 * 1.6; ctx.drawImage(FLG, e.x - h * 0.3, e.y - h * 0.98, h * 0.6, h * 0.96);
    for (let i = 0; i < Math.min(4, n); i++) { const ph = (t * 0.045 + i * 0.37 + (e._fs || (e._fs = Math.random()))) % 1, ox = Math.sin(i * 2.1 + (e._fs * 9)) * h * 0.16, by = e.y - h * (0.25 + 0.18 * i % 0.55),
        x = e.x + ox + Math.sin(t * 0.2 + i) * 2, y = by - ph * h * 0.35, sz = h * 0.17 * (1 - ph * 0.5), al = (1 - ph) * 0.9;
      ctx.globalAlpha = al; ctx.drawImage(FLI, x - sz * 1.1, y - sz * 2.2, sz * 2.2, sz * 3.1); }
    ctx.restore(); if (G.GLR && G.GLR.on) G.GLR.light(e.x, e.y - h * 0.5, h * 1.6, [1, 0.55, 0.2], 0.45 + 0.1 * Math.sin(t * 0.4 + (e._fs || 0) * 9)); }
  G.FLAMES = flames;
  function frostMotes(e, k, n) { const sc = S(e.y), h = HH() * (e.ratio || 1) * sc, t = G.t, seed = e._fs || (e._fs = Math.random()), m = Math.min(5, 2 + n);
    ctx.save(); { const rx = h * 0.42 * k; ctx.save(); ctx.translate(e.x, e.y); ctx.scale(1, 0.3); const gg = ctx.createRadialGradient(0, 0, 0, 0, 0, rx); gg.addColorStop(0, 'rgba(225,245,255,' + (0.3 + 0.08 * n) + ')'); gg.addColorStop(0.6, 'rgba(170,220,255,' + (0.16 + 0.05 * n) + ')'); gg.addColorStop(1, 'rgba(170,220,255,0)'); ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(0, 0, rx, 0, TAU); ctx.fill(); ctx.restore(); }   /* r3.195.0：腳下不畫藍色實線圈，改一小片霜霧（層數越多越濃） */
    /* r3.199.0：冰緩＝3～5 根細小、尖端朝下的手繪冰晶繞著身體轉（轉到背後的較淡） */
    if (AFX.ok('fx_common', 'skill_ice_shard_a')) { for (let i = 0; i < m; i++) { const a = t * 0.045 + i * TAU / m + seed * 6, bk = Math.sin(a) < 0; AFX.fr('fx_common', 'skill_ice_shard_a', Math.floor(t / 4 + i) % 4, e.x + Math.cos(a) * h * 0.4 * k, e.y - h * (0.62 + 0.08 * Math.sin(t * 0.06 + i * 1.9)) + Math.sin(a) * h * 0.09, { size: Math.max(18, h * 0.34), by: 'w', ang: Math.PI / 2, sy: 0.6, a: bk ? 0.5 : 0.95 }); } ctx.restore(); return; }
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < m; i++) { const a = t * 0.035 + i * TAU / m + seed * 6, ph = (t * 0.012 + i * 0.29 + seed) % 1, x = e.x + Math.cos(a) * h * 0.28 * k, y = e.y - h * (0.15 + 0.7 * ph), r = (2.2 + (i % 2)) * Math.max(0.7, sc), al = Math.sin(ph * Math.PI) * 0.9;
      ctx.strokeStyle = 'rgba(150,215,255,' + al + ')'; ctx.lineWidth = 1; ctx.beginPath();
      for (let j = 0; j < 3; j++) { const b = j * Math.PI / 3 + a * 0.5; ctx.moveTo(x - Math.cos(b) * r, y - Math.sin(b) * r); ctx.lineTo(x + Math.cos(b) * r, y + Math.sin(b) * r); } ctx.stroke(); }
    ctx.restore(); }
  /* ====================== r3.196.0 靈紋／套裝／神器／名物 美術元件 ======================
   * 原則：每個效果至少三層（深色收邊、主色漸層、高光），形狀有主題（狐臉火、浪頭、鏡片、裂盾…），不用單色圓／環／直線當主體。 */
  const KU = (pal, fn) => { try { if (G.KF && G.KF.use) G.KF.use(pal, fn); } catch (x) { console.warn('rfx', x); } }, KFa = (life, layer, draw, step) => { try { return G.KF && G.KF.add && G.KF.add(life, layer, draw, step); } catch (x) {} };
  const rgb = (c, a) => 'rgba(' + c + ',' + Math.max(0, Math.min(1, a)).toFixed(3) + ')';
  const PALF = { fox: ['70,24,6', '255,150,50', '255,220,140', '255,252,235'], kyubi: ['16,36,96', '90,170,255', '190,235,255', '255,255,255'], oni: ['30,10,60', '150,90,255', '170,255,200', '240,255,245'], sake: ['70,10,10', '220,60,50', '255,150,110', '255,230,210'], mura: ['24,4,10', '150,20,40', '230,70,80', '255,200,200'] };
  /* 帶臉的火（狐火／鬼火）：頭朝 ang 方向，後面拖一條會擺動的尾焰；face=1 畫狐耳與眼 */
  function wisp(c2, x, y, ang, k, pal, a, face, ph) { const P4 = PALF[pal] || PALF.fox, fl = 1 + 0.18 * Math.sin(G.t * 0.7 + (ph || 0)), wg = Math.sin(G.t * 0.45 + (ph || 0)) * 0.35; c2.save(); c2.translate(x, y); c2.rotate(ang); c2.globalAlpha *= a; { const gg = c2.createRadialGradient(0, 0, 0, 0, 0, k * 2.6); gg.addColorStop(0, rgb(P4[1], 0.45)); gg.addColorStop(1, rgb(P4[1], 0)); c2.fillStyle = gg; c2.beginPath(); c2.arc(0, 0, k * 2.6, 0, TAU); c2.fill(); }
    const body = (sc, col, al) => { c2.fillStyle = rgb(col, al); c2.beginPath(); c2.moveTo(-k * 0.2, -k * 0.62 * sc); c2.bezierCurveTo(k * 0.5 * sc, -k * 0.7 * sc, k * 0.95 * sc, -k * 0.3 * sc, k * 0.95 * sc, 0); c2.bezierCurveTo(k * 0.95 * sc, k * 0.3 * sc, k * 0.5 * sc, k * 0.7 * sc, -k * 0.2, k * 0.62 * sc);
      c2.bezierCurveTo(-k * 1.2 * fl, k * 0.5 * sc + wg * k, -k * 2.0 * fl, -k * 0.2 * sc + wg * k * 1.4, -k * 3.2 * sc * fl, wg * k * 2); c2.bezierCurveTo(-k * 2.0 * fl, k * 0.1 * sc + wg * k * 1.2, -k * 1.2 * fl, -k * 0.6 * sc + wg * k, -k * 0.2, -k * 0.62 * sc); c2.fill(); };   /* 圓頭＋一條會擺動的 S 形尾焰 */
    body(1.25, P4[0], 0.5); if (face) for (const sd of [-1, 1]) { c2.fillStyle = rgb(P4[1], 0.95); c2.beginPath(); c2.moveTo(k * 0.05, sd * k * 0.5); c2.quadraticCurveTo(k * 0.3, sd * k * 1.05, k * 0.62, sd * k * 0.98); c2.quadraticCurveTo(k * 0.55, sd * k * 0.6, k * 0.5, sd * k * 0.4); c2.fill(); }
    body(1, P4[1], 0.95); body(0.72, P4[2], 1); body(0.4, P4[3], 1);
    if (face) { c2.fillStyle = rgb(P4[0], 0.9); for (const sd of [-1, 1]) { c2.beginPath(); c2.ellipse(k * 0.4, sd * k * 0.26, k * 0.16, k * 0.055, sd * 0.5, 0, TAU); c2.fill(); } }
    c2.restore(); }
  /* 光箭：金白箭身＋箭羽＋深色收邊，朝 ang 飛 */
  function lightArrow(c2, x, y, ang, k, a) { c2.save(); c2.translate(x, y); c2.rotate(ang); c2.globalAlpha *= a; const sh = (w, l, col, al) => { c2.fillStyle = rgb(col, al); c2.beginPath(); c2.moveTo(k * 1.2, 0); c2.lineTo(k * 0.5, -w); c2.lineTo(-l, -w * 0.35); c2.lineTo(-l, w * 0.35); c2.lineTo(k * 0.5, w); c2.closePath(); c2.fill(); };
    sh(k * 0.3, k * 3.2, '70,44,10', 0.5); sh(k * 0.2, k * 3, '255,206,120', 0.95); sh(k * 0.09, k * 2.2, '255,252,240', 1); for (const sd of [-1, 1]) { c2.fillStyle = rgb('255,236,180', 0.9); c2.beginPath(); c2.moveTo(-k * 1.6, 0); c2.lineTo(-k * 2.6, sd * k * 0.55); c2.lineTo(-k * 2.2, 0); c2.fill(); } c2.restore(); }
  /* 黑羽／水滴／雪花／甲片（小圖示都帶收邊與高光） */
  function feather(c2, x, y, rot, k, a, col) { c2.save(); c2.translate(x, y); c2.rotate(rot); c2.globalAlpha *= a; c2.fillStyle = rgb('8,8,14', 0.6); c2.beginPath(); c2.moveTo(-k * 1.1, 0); c2.quadraticCurveTo(0, -k * 0.5, k * 1.1, 0); c2.quadraticCurveTo(0, k * 0.5, -k * 1.1, 0); c2.fill();
    c2.fillStyle = rgb(col || '34,36,52', 1); c2.beginPath(); c2.moveTo(-k, 0); c2.quadraticCurveTo(0, -k * 0.38, k, 0); c2.quadraticCurveTo(0, k * 0.38, -k, 0); c2.fill(); c2.strokeStyle = rgb('170,180,210', 0.8); c2.lineWidth = Math.max(0.6, k * 0.07); c2.beginPath(); c2.moveTo(-k, 0); c2.lineTo(k, 0); c2.stroke(); c2.restore(); }
  function droplet(c2, x, y, k, a) { c2.save(); c2.translate(x, y); c2.globalAlpha *= a; const sh = (sc, col, al) => { c2.fillStyle = rgb(col, al); c2.beginPath(); c2.moveTo(0, -k * 1.5 * sc); c2.bezierCurveTo(k * 0.9 * sc, -k * 0.2 * sc, k * 0.8 * sc, k * 0.9 * sc, 0, k * 0.9 * sc); c2.bezierCurveTo(-k * 0.8 * sc, k * 0.9 * sc, -k * 0.9 * sc, -k * 0.2 * sc, 0, -k * 1.5 * sc); c2.fill(); };
    sh(1.25, '14,50,70', 0.5); sh(1, '90,190,220', 0.95); sh(0.6, '200,240,250', 0.9); c2.fillStyle = rgb('255,255,255', 0.95); c2.beginPath(); c2.ellipse(-k * 0.25, k * 0.1, k * 0.12, k * 0.28, 0.4, 0, TAU); c2.fill(); c2.restore(); }
  function snow(c2, x, y, r, rot, a) { c2.save(); c2.translate(x, y); c2.rotate(rot); c2.globalAlpha *= a; c2.lineCap = 'round'; for (const [w, col, al] of [[0.34, '30,70,110', 0.45], [0.18, '200,235,255', 1], [0.07, '255,255,255', 1]]) { c2.strokeStyle = rgb(col, al); c2.lineWidth = Math.max(0.6, r * w); for (let j = 0; j < 3; j++) { const b = j * Math.PI / 3; c2.beginPath(); c2.moveTo(-Math.cos(b) * r, -Math.sin(b) * r); c2.lineTo(Math.cos(b) * r, Math.sin(b) * r); c2.stroke(); for (const sd of [-1, 1]) { const bx = Math.cos(b) * r * 0.6 * sd, by = Math.sin(b) * r * 0.6 * sd; c2.beginPath(); c2.moveTo(bx, by); c2.lineTo(bx + Math.cos(b + 0.9) * r * 0.28 * sd, by + Math.sin(b + 0.9) * r * 0.28 * sd); c2.stroke(); } } } c2.restore(); }
  /* 破甲：一面裂開的甲片（盾形），右半片慢慢往下剝落 */
  function brokenPlate(c2, x, y, k, t) { const off = 0.5 + 0.5 * Math.sin(t * 0.08); c2.save(); c2.translate(x, y); const half = (sd, dy, rot) => { c2.save(); c2.translate(sd * k * 0.08, dy); c2.rotate(rot); c2.beginPath(); c2.moveTo(0, -k); c2.lineTo(sd * k * 0.8, -k * 0.7); c2.lineTo(sd * k * 0.7, k * 0.3); c2.lineTo(0, k); c2.lineTo(-sd * k * 0.14, k * 0.3); c2.lineTo(sd * k * 0.12, -k * 0.1); c2.lineTo(-sd * k * 0.1, -k * 0.5); c2.closePath();
        c2.fillStyle = rgb('40,10,8', 0.85); c2.fill(); c2.save(); c2.clip(); c2.fillStyle = rgb('190,60,44', 1); c2.fillRect(-k, -k, k * 2, k * 2); c2.fillStyle = rgb('255,150,120', 0.9); c2.fillRect(-k, -k, k * 2, k * 0.55); c2.restore(); c2.strokeStyle = rgb('40,10,8', 0.9); c2.lineWidth = Math.max(0.8, k * 0.12); c2.stroke(); c2.restore(); };
    half(-1, 0, 0); half(1, k * 0.25 * off, 0.18 * off); c2.restore(); }
  /* 感電：在身上爬的電弧（每 3 格換一次形狀），深紫收邊＋紫＋白芯 */
  function arcs(c2, e) { const h = HH() * (e.ratio || 1) * S(e.y), sd0 = Math.floor(G.t / 3) * 7.13 + e.x; let q = sd0; const R2 = () => { q = (q * 9301 + 49297) % 233280; return q / 233280; }; c2.save(); c2.lineCap = 'round'; c2.lineJoin = 'round';
    for (let n = 0; n < 2; n++) { const pts = [], x0 = e.x + (R2() - 0.5) * h * 0.5, y0 = e.y - h * (0.15 + R2() * 0.7); let px = x0, py = y0; pts.push([px, py]); for (let i = 0; i < 4; i++) { px += (R2() - 0.5) * h * 0.3; py += (R2() - 0.5) * h * 0.3; pts.push([px, py]); }
      for (const [w, col, al] of [[0.05, '34,16,80', 0.6], [0.028, '170,140,255', 1], [0.011, '255,255,255', 1]]) { c2.strokeStyle = rgb(col, al); c2.lineWidth = Math.max(0.8, h * w); c2.beginPath(); pts.forEach((p2, i) => c2[i ? 'lineTo' : 'moveTo'](p2[0], p2[1])); c2.stroke(); } } c2.restore(); }
  G.RFX = { wisp, lightArrow, feather, droplet, snow, KU, KFa, rgb };
  /* r3.197.0：手繪素材特效播放器——直接播頭目／夥伴／里歐招式裡現成的手繪動畫（取代程式畫的幾何圖形）。
   * 素材第一次用到才下載（之後留在記憶體，不重複讀取）；還沒載好的那一次由呼叫端的 fb() 用舊畫法頂替。
   * fr(單位, 動畫, 第幾格, x, y, o)：立即畫一格。play(單位, 動畫, o)：播一段。
   * o：size＝畫面大小（像素，對齊 by：'w' 寬／'h' 高／預設長邊）、anc＝對位點（'c' 中心／'b' 底部中央／[fx,fy] 比例）、ang 旋轉、flip 翻面、a 透明度、add 加亮、sy 垂直壓扁、
   *    tpf 每格幾幀、fr＝[起,迄] 只播其中幾格、loop 重複幾次、hold 最後一格多停幾幀、at(u)→[x,y,ang] 跟隨、layer、delay、fb。 */
  const AFX = (function () { const asked = {}, isLv = k => k.slice(0, 3) === 'lv_';
    function unit(k) { const u = A.get(k); if (u) { u.lu = performance.now(); return u; } if (!asked[k]) { asked[k] = 1; try { const q = isLv(k) ? G.LEON.boot().then(() => G.LEON.LD(k)) : A.load(k); if (q && q.then) q.then(() => { asked[k] = 0; }, () => { asked[k] = 0; }); else asked[k] = 0; } catch (x) { asked[k] = 0; } } return null; }   /* r3.231.0：圖集被記憶體回收後會重新載入（原本只載一次，回收後一直用備用圖）；用到就標記使用中 */
    function rec(k, c) { const u = unit(k); if (!u) return null; const r = isLv(k) ? (u._xr || (u._xr = { f: u.x })) : ((u.fx && u.fx[c]) || (u.act && u.act[c])); if (!r || !r.f || !r.f.length) return null; const im = u.imgs && u.imgs[r.f[0][7] || 0]; if (!im || !(im.naturalWidth || im.width)) return null;
      if (!r._bb) { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const f of r.f) { const s8 = f[8] || 1; x0 = Math.min(x0, -f[4] * s8); y0 = Math.min(y0, -f[5] * s8); x1 = Math.max(x1, (f[2] - f[4]) * s8); y1 = Math.max(y1, (f[3] - f[5]) * s8); } r._bb = { x0, y0, w: x1 - x0, h: y1 - y0 }; } return [u, r]; }
    function fr(k, c, fi, x, y, o) { const R2 = rec(k, c); if (!R2) return false; const u = R2[0], r = R2[1], f = r.f[Math.max(0, Math.min(r.f.length - 1, fi | 0))], im = u.imgs[f[7] || 0]; if (!im) return false; o = o || {};
      const bb = r._bb, s8 = f[8] || 1, sc = (o.size || 100) / (o.by === 'w' ? bb.w : o.by === 'h' ? bb.h : Math.max(bb.w, bb.h)), an = o.anc || 'c', og = an === 'o', fx = og || an === 'c' || an === 'b' ? 0.5 : an[0], fy = og || an === 'c' ? 0.5 : an === 'b' ? 1 : an[1], ax = og ? 0 : bb.x0 + bb.w * fx, ay = og ? 0 : bb.y0 + bb.h * fy;
      ctx.save(); ctx.translate(x, y); if (o.flip) ctx.scale(-1, 1); if (o.ang) ctx.rotate(o.ang); if (o.sy) ctx.scale(1, o.sy); if (o.a !== undefined) ctx.globalAlpha *= Math.max(0, Math.min(1, o.a)); if (o.add) ctx.globalCompositeOperation = 'lighter';
      try { if (o.tint) { const t = tinted(u, f, im, o.tint); ctx.drawImage(t, 0, 0, f[2], f[3], (-f[4] * s8 - ax) * sc, (-f[5] * s8 - ay) * sc, f[2] * s8 * sc, f[3] * s8 * sc); } else ctx.drawImage(im, f[0], f[1], f[2], f[3], (-f[4] * s8 - ax) * sc, (-f[5] * s8 - ay) * sc, f[2] * s8 * sc, f[3] * s8 * sc); } catch (e) {} ctx.restore(); return true; }
    /* r3.200.0：染色（tint＝'r,g,b'）——把素材乘上指定顏色（例：米白新月→金色），每格只做一次、最多留 80 格 */
    /* 整張換色（tint 給色名）：照明暗重新上色，紅的圖也能變成金的；五段＝暗、深、中、亮、最亮 */
    const LP = { gold: '241804 9c6a10 e6b02e ffe88e fffdf0', jade: '04241e 12786a 3abca0 aaf0d8 ffffff', steel: '0c142a 3c62b0 7ea6ec d2e4ff ffffff', crimson: '200406 a81414 f04a2a ffb27a fff4e0', void: '12071f 4a1c86 9a4fe0 dcb4ff fff6ff', rose: '2a0a1c b03070 f07ab0 ffc8e0 fff6fb', stone: '1b1916 4a453d 7a7265 a59c8b cdc5b4' }, LT = {};
    function lutOf(p) { if (LT[p]) return LT[p]; const C = LP[p].split(' ').map(h => [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16))), X = [0, 0.28, 0.55, 0.8, 1], T = new Uint8Array(768); for (let v = 0, q = 0; v < 256; v++) { const t = v / 255; while (q < 3 && t > X[q + 1]) q++; const u = (t - X[q]) / (X[q + 1] - X[q]); for (let j = 0; j < 3; j++) T[v * 3 + j] = C[q][j] + (C[q + 1][j] - C[q][j]) * u; } return (LT[p] = T); }
    const TC = new Map(); function tinted(u, f, im, col) { const key = u.key + ':' + (f[7] || 0) + ':' + f[0] + ',' + f[1] + ':' + col; let c = TC.get(key); if (c) return c; c = document.createElement('canvas'); c.width = f[2]; c.height = f[3]; const g = c.getContext('2d'); g.drawImage(im, f[0], f[1], f[2], f[3], 0, 0, f[2], f[3]); if (LP[col]) { const D = g.getImageData(0, 0, f[2], f[3]), d = D.data, T = lutOf(col); for (let i = 0; i < d.length; i += 4) if (d[i + 3]) { const v = Math.max(d[i], d[i + 1], d[i + 2]) * 3; d[i] = T[v]; d[i + 1] = T[v + 1]; d[i + 2] = T[v + 2]; } g.putImageData(D, 0, 0); if (TC.size >= 200) TC.delete(TC.keys().next().value); TC.set(key, c); return c; } g.globalCompositeOperation = 'multiply'; g.fillStyle = 'rgb(' + col + ')'; g.fillRect(0, 0, f[2], f[3]); g.globalCompositeOperation = 'destination-in'; g.drawImage(im, f[0], f[1], f[2], f[3], 0, 0, f[2], f[3]); if (TC.size >= 200) TC.delete(TC.keys().next().value); TC.set(key, c); return c; }
    function play(k, c, o) { o = o || {}; const R2 = rec(k, c); if (!R2 || !G.KF || !G.KF.add) { if (o.fb) try { o.fb(); } catch (e) {} return false; }
      const r = R2[1], i0 = o.fr ? o.fr[0] : 0, i1 = o.fr ? o.fr[1] : r.f.length - 1, n = i1 - i0 + 1, tpf = o.tpf || 4, loop = o.loop || 1, hold = o.hold || 0, life = n * tpf * loop + hold, dl = o.delay || 0, fade = o.fade === undefined ? Math.min(6, tpf) : o.fade;
      G.KF.add(life + dl, o.layer || 'o', (c2, u) => { u -= dl; if (u < 0) return; const p = o.at ? o.at(u) : null; if (o.at && !p) return; const fi = u >= n * tpf * loop ? i1 : i0 + Math.floor(u / tpf) % n, a = (o.a === undefined ? 1 : o.a) * Math.min(1, (life - u) / Math.max(1, fade)) * (o.fin ? Math.min(1, (u + 1) / o.fin) : 1);
        const dr = () => fr(k, c, fi, p ? p[0] : o.x, p ? p[1] : o.y, { size: typeof o.size === 'function' ? o.size(u) : o.size, by: o.by, anc: o.anc, ang: p && p[2] !== undefined ? p[2] : o.ang, flip: o.flip, a, add: o.add, sy: o.sy, tint: o.tint }); if (o.gy !== undefined && G.GLR && G.GLR.sharp) G.GLR.sharp(o.gy, o.sh || 2, dr); else dr(); }); return true; }
    const pre = L => { for (const k of L) unit(k); };
    /* 手繪特效 fx_lv（取自里歐招式的特效圖，只留特效）：pil 岩柱、rock 大叢岩塊、col 雙環光柱、boom 落地炸光、spike 地面竄光、cross 十字、orb 光彈、ball 光球、fall 巨石、thrust 突刺、moon 弦月、arc 長弧、thin 細弧、heal 水光繞身、ring 光環、dust 塵土炸開。
     * x、y＝腳下那一點；w／h＝畫多寬／多高（像素）；p＝換什麼顏色；sy＝拉高 */
    const lv = (n, x, y, o) => play('fx_lv', n, Object.assign({ x, y, anc: 'o', gy: y, tpf: 3, size: o.w || o.h, by: o.w ? 'w' : 'h', tint: o.p }, o));
    /* 震地：中間炸開一下，再捲起一大片土煙；w＝多寬（像素） */
    const quakeAt = (x, y, w) => { const ok = lv('dust', x, y, { w, tpf: 3, sh: 1 }), k = HH() * S(y); if (VX.s2) VX.s2('fx_dust', { x, y, k: w / k * 0.62, sy: 0.7, life: 34, a: 0.95, _nd: 1 }); return ok; };
    setInterval(() => { try { if (G.mode === 'play' && !(G.TK && G.TK.LIVE && G.TK.LIVE.on)) unit('fx_lv'); } catch (e) { } }, 1500);
    return { fr, play, lv, quakeAt, pre, rec, ok: (k, c) => !!rec(k, c) }; })();
  G.AFX = AFX;
  G.RUNE.T = { windBlade: (...a) => windBlade(...a), moon: () => moon(), quake: () => quake(), strike: (...a) => strike(...a), tideFx: (...a) => tideFx(...a), mirrorFx: n => mirrorFx(n), homing: (...a) => homing(...a), sunMirror: () => sunMirror(), lv: (id, v) => { ON.rn[id] = v; }, ray: o => E.push(o) };   /* 測試面板用的觸發入口 */

  function statusDraw() { if (G.STFX_V2 && G.STFX2) return; /* r3.635.0：狀態特效 v2（324_stfx2）接手 */ for (const e of G.E) { const s = e.st2; if (!s || e.st === 'dead') continue; const k = Math.max(0.7, (e.ratio || 1) * 0.85);
      if (s.bnT > 0) (G.FLAMES || flames)(e, 1 + s.bn);   // r3.82.0：可由 117 換掉身上火苗   // r3.59.0：原本借用地面火圈圖（整圈火焰）→ 改成身上竄出的小火苗
      if (G.STFX && G.STFX.on()) { /* r3.237.0：冰凍／冰霜改由 172 畫手繪素材 */ } else if (s.frz > 0) VX.draw2 && VX.draw2(ctx, 'fx_ice_shell', 0, e.x, e.y - HH() * S(e.y) * k * 0.62, k, { a: 0.85 });
      else if (s.fr > 0) frostMotes(e, k, s.fr);   // r3.166.0：原本整片白色橢圓 → 改成身邊飄的冰晶＋腳下霜圈
      const bl = G.BOSS && G.BOSS.isBossLike && G.BOSS.isBossLike(e);   /* r3.625.0：頭目的感電／破甲改成血條下方文字標籤 */
      if (s.sk > 0 && !bl) { const hh = HH() * (e.ratio || 1) * S(e.y); if (!AFX.fr('b_raiju', 'raijuo_electric_burst', 1 + Math.floor((G.t + e.x) / 4) % 3, e.x, e.y - hh * 0.5, { size: hh * 1.15, a: 0.9 })) arcs(ctx, e); }   /* r3.197.0：感電＝雷獸的手繪電光 */   /* r3.196.0：感電＝身上爬的電弧（原本一條閃爍的紫色折線） */
      if (s.ha > 0 && !bl) { const px = e.x, py = e.y - HH() * (e.ratio || 1) * S(e.y) * 1.06 + Math.sin(G.t * 0.1 + e.x) * 2; if (!AFX.fr('b_oni', 'oniking_club_shards', 0, px, py, { size: Math.max(26, HH() * S(e.y) * 0.5), a: Math.min(1, s.ha / 12) })) brokenPlate(ctx, e.x, e.y - HH() * (e.ratio || 1) * S(e.y) * 1.2, Math.max(6, HH() * S(e.y) * 0.075), G.t); } } }   /* r3.199.0：破甲標記＝手繪的碎片 */   /* 破甲＝裂開剝落的甲片（原本一道紅折線＋圓圈） */

  /* ======================= 爆氣 ======================= */
  const QI = { t: 0, max: 1, big: false, end: null };
  function burst(s, atk, aspd, big, end) { QI.t = QI.max = sec(s); QI.big = big; QI.end = end; const B = BUF(); if (B) { B.add('atk', atk, sec(s)); if (aspd) B.add('aspd', aspd, sec(s)); }
    G.UI.banner(big ? '怒氣爆發' : '鬥氣', big ? '攻擊 +25%・攻速 +20%' : '攻擊 +15%'); VX.ring && VX.ring({ x: H.x, y: H.y, r1: 1.8, life: 18, col: big ? '255,120,80' : '255,210,120', lw: 0.1 }); G.SC.shake = Math.max(G.SC.shake || 0, 4); }
  function qiStep() { if (QI.t > 0 && --QI.t === 0 && QI.end) { const f = QI.end; QI.end = null; f(); } }
  function qiDraw() { if (QI.t <= 0) return; const AU = G.AURA, a = Math.min(1, QI.t / 20, (QI.max - QI.t) / 8 + 0.2), h = HH() * S(H.y) * 1.1;
    if (AU && AU.draw) AU.draw(ctx, H.x, H.y, h * 0.75, h, QI.big ? 'crimson' : 'gold', a, true); }
  G.QIB = { draw: qiDraw, on: () => QI.t > 0 };

  /* ======================= 觸發 ======================= */
  let hitN = 0, comboN = 0, lastHit = 0, lastAct = null, tenN = 0;
  const isFin = () => { const a = H.act, W = G.WPN; if (!a || a.kind !== 'atk' || !W || !W.cur) return false; const c = W.cur().combo || []; return c.indexOf(a.name) === c.length - 1; };
  function onHit(e, big, crit) {
    hitN++; comboN = G.t - lastHit < 120 ? comboN + 1 : 1; lastHit = G.t;
    const a = H.act, fin = isFin() && a !== lastAct && (lastAct = a);
    if (lvOf('rai') && big && e.st2 && e.st2.sk > 0 && ready('rai', 0.5)) { RD(e, 'rai', 1.0, true); if (!e.boss && !e.bb) e.stun = Math.max(e.stun || 0, 30); strike(e.x, e.y, 3); }   /* r3.512.0：雷擊 */
    if (lvOf('en') && G.PROC('r_en', 30, e) && Math.random() < 0.2) burn(e);
    if (lvOf('hyo') && G.PROC('r_hyo', 30, e)) frost(e);
    if (lvOf('den') && G.PROC('r_den', 30)) { const s = e.st2; if (s && s.sk > 0) { s.sk = 0; RD(e, 'den', 0.9); { const hh = HH() * (e.ratio || 1) * S(e.y); AFX.play('b_raiju', 'raijuo_electric_burst', { x: e.x, y: e.y - hh * 0.5, size: hh * 2.0, tpf: 3 }); } const n = nearest(e.x, e.y, HH() * 3, [e]); if (n) { RD(n, 'den', 0.45); VX.bolt && VX.bolt({ x0: e.x, y0: chest(e), x1: n.x, y1: chest(n), col: '200,190,255', life: 12 }); } } else if (Math.random() < 0.15) shock(e); }
    if (lvOf('ha') && big) armor(e);
    if ((fin || big) && lvOf('shin') && ready('shin', 4)) quake();
    /* r3.403.0：草薙劍改被動（257），不再放巨大風斬 */   /* r3.379.0：30 秒一次、倍率 ×5 */
    if (lvOf('toki') && comboN >= 30 && QI.t <= 0 && ready('toki', 30)) burst(5, 15, 0, false);
    if (ON.set.yomi && e.hp / e.hpMax < 0.2 && alive(e) && (e._ym || 0) < G.t) { e._ym = G.t + sec(6); s2('fx_yomi_hand', { x: e.x, y: e.y, k: 1, life: 30 }); G.STORY.later(10, () => dmg(e, 2.5, true)); }
    if (ON.set.tenmon && G.PROC('r_ten', 0) && ++tenN % (ON.tenN || 10) === 0) { VX.pillar && VX.pillar({ x: e.x, y: e.y, h: 4, wk: 1 }); VX.sigil && VX.sigil({ x: e.x, y: e.y, kind: 'shrine', r: 0.9, life: 34, a: 0.7 }); KU('holy', () => { const K2 = G.KF; K2.light(e.x, e.y, 1.6, 24, 0.6, 0.4); K2.glint(e.x, e.y, 0.1, 0.6, 14); }); G.STORY.later(6, () => dmg(e, 3.0 * (ON.tenK || 1), true)); }   /* r3.196.0：天光＝光柱＋落點金色紋樣＋飄落金羽 */
    if (ON.set.foxfire && crit && ready('fox', ON.foxCd || 2)) for (let i = 0; i < 3; i++) homing(e, 0.6 * (ON.foxK || 1), 'fox', i);
    if (lvOf('kitsu') && crit && G.BUFF) { G.BUFF.add('aspd', 15, 180); G.BUFF.add('spd', 15, 180); }   /* 狐憑 */

  }
  const do0 = G.damageOni; G.damageOni = function (e, mult, big, fc, opt) { const hero = e && e.st !== 'dead' && !(opt && (opt.party || opt.rune)) && !G._bleedTick, n0 = G.NUMS.length, hp0 = e && e.hp;
    if (hero && e.st2 && e.st2.sk > 0 && !lvOf('den') && !(big && lvOf('rai'))) e.st2.sk = 0;
    let kbX = 0; if (hero) { if (lvOf('zan') && (big || isFin())) { G.DZ.add(0.2 * LVP('zan')); kbX = 1.2; }   /* 重斬（r3.832.0：40% → 20%，原本比其他 9 種靈紋強太多） */
    }
    const r = do0.apply(this, arguments);
    if (kbX && e && e.st !== 'dead' && !e.boss && !e.bb) e.kb = H.face * kbX * HH() * S(e.y) / 6 / (e.ratio || 1);
    if (hero && e && e.hp < hp0) { const nm = G.NUMS[G.NUMS.length - 1], crit = G.NUMS.length > n0 && nm && nm.crit; try { onHit(e, big, crit); } catch (x) { console.warn('rune hit', x); } }
    return r; };
  const ok0 = R.onKill; R.onKill = function (e) { ok0.apply(this, arguments); try {
      if (lvOf('kon') && ready('kon', 0.5)) { const v = Math.round(H.hpMax * 0.03 * LVP('kon')); H.hp = Math.min(H.hpMax, H.hp + v); G.NUMS.push({ x: H.x, y: H.y - HH() * S(H.y) - 10, v: '+' + v, gold: true, t: 0 }); E.push({ k: 'soul', x: e.x, y: chest(e), t: 0, life: 40, sd: Math.random() * 6.28 }); }
      if (ON.set.onibi) { if (!(G.ESK && G.ESK.vf && G.ESK.vf('onibi', 'boom', { x: e.x, y: e.y }))) { VX.blast && VX.blast({ x: e.x, y: e.y, r: 1.0 }); const x0 = e.x, y0 = e.y, k0 = HH() * S(y0); let okW = 1; for (let i = 0; i < 4; i++) { const dx = (i - 1.5) * 0.42 + rnd(-0.1, 0.1), up = rnd(0.5, 1), fl = i % 2 === 0; if (!AFX.play('b_izanami', 'izanami_wisp', { size: k0 * rnd(1.1, 1.5), by: 'w', flip: fl, tpf: 5, delay: i * 3, at: u => [x0 + dx * k0, y0 - k0 * (0.45 + u * 0.03 * up)] })) { okW = 0; break; } }   /* r3.197.0：鬼火爆＝伊邪那美的手繪怨火 */
        if (!okW) { const x0 = e.x, y0 = e.y, W8 = []; for (let i = 0; i < 6; i++) W8.push([rnd(-1, 1), rnd(0.6, 1.2), rnd(0, 6)]); KFa(34, 'o', (c2, u) => { const k = HH() * S(y0); for (const w of W8) wisp(c2, x0 + w[0] * k * 0.6 + Math.sin(u * 0.2 + w[2]) * k * 0.12, y0 - k * (0.3 + u * 0.035 * w[1]), -Math.PI / 2, k * 0.13, 'oni', Math.min(1, u / 4) * (1 - u / 34), 0, w[2]); }); } }   /* r3.196.0：鬼火爆＝爆炸後幾縷紫綠怨火往上飄散 */ for (const n of near(e.x, e.y, HH() * 1.5)) if (n !== e) dmg(n, 1.5 * (ON.onibiK || 1), true); } } catch (x) { console.warn('rune kill', x); } };
  /* r3.196.0：鏡返＝身前閃現一面銅鏡（鏡框、鏡面漸層、一道反光）→ 碎成鏡片射向目標（原本一圈藍環） */
  function mirrorFx(n) { const hx = H.x, hy = H.y, f = Math.sign(n.x - H.x) || H.face, Sh = []; for (let i = 0; i < 8; i++) Sh.push([rnd(-0.35, 0.35), rnd(-0.5, 0.5), rnd(0, 6), rnd(0.6, 1.2)]);
    KFa(20, 'o', (c2, u) => { const k = HH() * S(hy), mx = hx + f * k * 0.5, my = hy - k * 0.62, tx = n.x, ty = n.y - k * 0.5;
      /* r3.197.0：鏡返＝狛金的手繪銅鏡立在身前，射出手繪鏡光打向目標（原本程式畫的圓鏡＋三角碎片） */
      if (AFX.ok('b_mb_komakin', 'komakin_mirror_a')) { const a = Math.min(1, u / 2) * Math.min(1, (20 - u) / 5), dx = tx - mx, dy = ty - my, L = Math.hypot(dx, dy) || 1, lf = dx < 0, an = Math.atan2(dy, dx);
        AFX.fr('b_mb_komakin', 'komakin_mirror_a', 0, mx, hy - k * 0.1, { size: k * 0.95, by: 'h', anc: 'b', flip: f < 0, a });
        if (u >= 3) AFX.fr('b_mb_komakin', 'komakin_mirror_ray', Math.min(3, Math.floor((u - 3) / 4)), mx, my, { size: Math.max(L, k * 1.2), by: 'w', anc: [0, 0.5], ang: lf ? Math.PI - an : an, flip: lf, sy: Math.min(1, k * 1.3 / (L * 0.39)), a: Math.min(1, (20 - u) / 4) }); return; }
      if (u < 6) { const g0 = Math.min(1, u / 2), r = k * 0.42 * g0; c2.save(); c2.translate(mx, my); c2.scale(0.55, 1); c2.fillStyle = rgb('40,26,8', 0.7); c2.beginPath(); c2.arc(0, 0, r * 1.14, 0, TAU); c2.fill(); c2.fillStyle = rgb('206,160,70', 1); c2.beginPath(); c2.arc(0, 0, r * 1.06, 0, TAU); c2.fill();
        const gr = c2.createLinearGradient(-r, -r, r, r); gr.addColorStop(0, rgb('235,250,255', 1)); gr.addColorStop(0.5, rgb('130,190,220', 1)); gr.addColorStop(1, rgb('60,100,150', 1)); c2.fillStyle = gr; c2.beginPath(); c2.arc(0, 0, r * 0.9, 0, TAU); c2.fill();
        c2.save(); c2.beginPath(); c2.arc(0, 0, r * 0.9, 0, TAU); c2.clip(); c2.fillStyle = rgb('255,255,255', 0.85); c2.rotate(-0.6); c2.fillRect(-r * 2, -r * 0.2 + (u - 3) * r * 0.3, r * 4, r * 0.22); c2.restore(); c2.restore(); }
      else { const q = (u - 6) / 14, e2 = q * q; for (const s2 of Sh) { const x = mx + (tx - mx) * e2 + s2[0] * k * (1 - e2), y = my + (ty - my) * e2 + s2[1] * k * (1 - e2), L = k * 0.11 * s2[3]; c2.save(); c2.translate(x, y); c2.rotate(s2[2] + u * 0.5); c2.globalAlpha = 1 - Math.max(0, q - 0.8) / 0.2;
          c2.fillStyle = rgb('20,40,70', 0.7); c2.beginPath(); c2.moveTo(L * 1.3, 0); c2.lineTo(-L * 0.8, -L * 0.8); c2.lineTo(-L * 0.5, L * 0.9); c2.fill(); c2.fillStyle = rgb('150,205,235', 1); c2.beginPath(); c2.moveTo(L, 0); c2.lineTo(-L * 0.6, -L * 0.6); c2.lineTo(-L * 0.35, L * 0.7); c2.fill(); c2.fillStyle = rgb('255,255,255', 0.95); c2.beginPath(); c2.moveTo(L, 0); c2.lineTo(-L * 0.6, -L * 0.6); c2.lineTo(-L * 0.1, -L * 0.1); c2.fill(); c2.restore(); } } }); }
  /* r3.196.0：潮浪＝一圈往外推的浪頭（深藍浪身、青色浪面、白色浪花）＋水沫（原本一圈藍環＋風線） */
  function tideFx(hx, hy) { const N = 12, F2 = []; for (let i = 0; i < 30; i++) F2.push([rnd(0, TAU), rnd(0.8, 1.1), rnd(0.1, 0.55)]);
    VX.ring && VX.ring({ x: hx, y: hy, r0: 0.3, r1: 2.7, life: 26, col: '120,200,255', lw: 0.22 }); KU('moon', () => { const k = HH() * S(hy); for (let i = 0; i < 8; i++) { const an = i / 8 * TAU; G.STORY.later(6, () => KU('moon', () => G.KF.puff(hx + Math.cos(an) * 1.6 * k, hy + Math.sin(an) * 0.6 * k, 1.0, 22))); } });
    KFa(26, 'o', (c2, u) => { const k = HH() * S(hy), q = u / 26, R0 = k * (0.4 + 2.3 * (1 - Math.pow(1 - q, 2))), a = q < 0.65 ? 1 : 1 - (q - 0.65) / 0.35;
      { const fi = Math.min(5, Math.floor(u / 4.4)), W8 = [[-2.4, 0.9], [2.4, 0.9], [-0.6, 0.75], [0.6, 0.75], [-3.7, 1], [3.7, 1], [-1.2, 1.1], [1.2, 1.1]]; let ok = 1;   /* r3.197.0：潮浪＝河童大將的手繪浪頭，一圈由內往外推（後排先畫） */
        for (const w8 of W8) { const cx = Math.cos(w8[0]), sy = Math.sin(w8[0]); if (!AFX.fr('b_kappa', 'kappataisho_tide_wave', fi, hx + cx * R0 * 0.85, hy + sy * R0 * 0.36 + k * 0.1, { size: k * 2.3 * w8[1] * (0.7 + 0.3 * q), by: 'w', anc: 'b', flip: cx < 0, a })) { ok = 0; break; } }
        if (!ok) KU('moon', () => { for (let i = 0; i < N; i++) { const an = i / N * TAU + 0.2, cx = Math.cos(an); if (Math.abs(cx) < 0.25) continue; G.KF.moonShape(c2, hx + cx * R0, hy + Math.sin(an) * R0 * 0.38 - k * 0.3, k * 0.42 * (1 - q * 0.3), cx > 0 ? 1 : -1, a, k); } }); }   /* 一圈往外推的浪頭（筆觸月牙） */
      c2.fillStyle = rgb('240,252,255', 0.95 * a); for (const f2 of F2) { const r = R0 * f2[1]; c2.beginPath(); c2.arc(hx + Math.cos(f2[0]) * r, hy + Math.sin(f2[0]) * r * 0.38 - k * f2[2] * Math.sin(q * Math.PI), Math.max(1, k * 0.02), 0, TAU); c2.fill(); } }); }
  /* 致命傷：紙人替身、八咫鏡（日鏡）；閃避成功：鏡返 */
  const hh0 = G.hurtHero; G.hurtHero = function (atk, srcX) {
    if (H.inv > 0 && H.act && /dodge|dash/.test(H.act.kind) && ON.set.mirror && ready('mirror', 3)) { const n = nearest(H.x, H.y, HH() * 3); if (n) { mirrorFx(n); G.STORY.later(4, () => { dmg(n, 1.8, true); VX.impact && VX.impact({ x: n.x, y: n.y, z: 0.6, big: 1 }); }); } }
    const r = hh0.apply(this, arguments);
    if (H.hp <= 0) { if (ON.jg.komakin && ready('yata', 60)) { H.hp = 1; H.inv = 90; sunMirror(); } else if (lvOf('mi') && ready('mi', 90)) { H.hp = 1; H.inv = 90; s2('shiki_doll', { x: H.x, y: H.y, k: 1, life: 36 }); G.UI.banner('紙人替身', '替你擋下了致命一擊'); } }
    else if (H.hp < H.hpMax * 0.5 && lvOf('goho') && ready('goho', 30)) { const B = BUF(); if (B) B.add('dr', 50, sec(6)); E.push({ k: 'goho', t: 0, life: sec(6) }); G.UI.toast('護法童子：6 秒減傷 50%'); }
    if (H.hp > 0 && H.hp < H.hpMax * 0.3 && lvOf('ikari') && QI.t <= 0 && ready('ikari', 60)) { const L = LVP('ikari'); burst(8, 25, 20, true, () => { { const x0 = H.x, y0 = H.y; KU('ember', () => { const K2 = G.KF, k = HH() * S(y0); /* r3.199.0：怒氣結束＝雷獸的手繪衝擊波往外擴 */ if (!AFX.play('b_raiju', 'raijuo_shock_wave', { x: x0, y: y0, size: u => k * (2.4 + u * 0.13), by: 'w', layer: 'g', tpf: 4 })) { K2.burst(x0, y0, 0.5, 3.2); K2.crack(x0, y0, 1.6, 70, true); for (let i = 0; i < 8; i++) { const an = i / 8 * TAU; K2.puff(x0 + Math.cos(an) * 1.6 * k, y0 + Math.sin(an) * 0.6 * k, 1.1); } } K2.embers(x0, y0, 0.4, 16, { sp: 1.6, life: 34 }); K2.light(x0, y0, 1.8, 16, 0.5, 0.3); }); }   /* r3.196.0：怒氣結束的震波＝焰色爆開＋地裂＋火星＋塵柱 */ for (const n of near(H.x, H.y, HH() * 2.2)) dmg(n, 2.0 * L, true); }); }
    return r; };

  /* ======================= 招式本體 ======================= */
  /* r3.196.0：落雷＝加粗帶墨邊的雷光＋分岔＋落點焦痕、塵與電光（原本一條折線） */
  function strike(x, y, w) { KU('moon', () => { const K2 = G.KF, k = HH() * S(y); /* r3.197.0：落雷＝伊邪那美的手繪落雷 */ AFX.play('b_izanami', 'izanami_thunder', { x, y: y + k * 0.08, size: k * (w >= 6 ? 5.2 : 4.4), by: 'h', anc: 'b', tpf: 3, hold: 2, flip: Math.random() < 0.5, fb: () => KU('moon', () => { G.KF.bolt(x + rnd(-0.5, 0.5) * k, y - 6 * k, x, y - 0.1 * k, 16, Math.min(3, w * 0.5), 3); }) }); K2.light(x, y, 1.3, 16, 0.7, 0.5); K2.puff(x, y, 0.9); K2.scar && K2.scar(x, y, 1, 1.5); }); }
  function windBlade(id, coef, len, col, giant) { const f = H.face, L = id === 'kusanagi' ? 1 : LVM[lvOf(id) || 1] * ((ON.pw && ON.pw[id]) || 1); E.push({ k: 'blade', x: H.x, y: H.y, f, d: 0, len: len * HH(), spd: HH() * (giant ? 0.32 : 0.22), coef: coef * L, hit: [], col, giant, t: 0, life: 99 });
    if (giant) { G.SC.shake = Math.max(G.SC.shake || 0, 6); G.UI.toast('草薙劍・叢雲'); } }
  function moon() { const f = H.face, L = LVP('zan'), cx = H.x + f * HH() * 1.0; { const k0 = HH() * S(H.y), hx0 = H.x, hy0 = H.y; AFX.play('b_yoshitsune', 'fx_yoshitsune_iai_slash', { x: hx0 + f * k0 * 0.9, y: hy0 - k0 * 0.6, size: k0 * 3.6, by: 'w', flip: f < 0, tpf: 4, hold: 3, fb: () => KU('moon', () => G.KF.smear({ x: hx0, y: hy0, f, cy: 0.6, r: 1.7, sq: 0.8, a0: -1.3, a1: 1.3, w: 0.6, dur: 4, life: 22, tier: 2, trail: 2.6 })) }); }   /* r3.197.0：斬月＝義經居合的手繪月弧 */
    KU('moon', () => { const K2 = G.KF; K2.glint(cx + f * HH() * 0.5, H.y, 0.6, 0.5, 12); K2.scar && K2.scar(cx, H.y, f, 2); });   /* r3.196.0：斬月＝帶墨邊的月白大月牙＋地面刀痕（原本一道純白弧線） */
    for (const n of near(cx, H.y, HH() * 1.5)) dmg(n, 1.6 * L, true); }
  function quake() { const L = LVP('shin'), x = H.x + H.face * HH() * 0.6; { const y0 = H.y; KU('lance', () => { const K2 = G.KF, k = HH() * S(y0); AFX.play('b_ezo', 'fx_ground_cracks', { x, y: y0, size: k * 4.4, by: 'w', layer: 'g', tpf: 4, hold: 50, fade: 24, fb: () => KU('lance', () => G.KF.crack(x, y0, 1.5, 70, true)) }); /* r3.197.0：震地的地裂＝手繪熔岩裂紋 */ if (!AFX.lv('rock', x, y0, { w: k * 3.3, tint: '206,192,186', sh: 1 })) { K2.rocks(x, y0, 14, 1.5); for (let i = 0; i < 6; i++) { const an = i / 6 * TAU; K2.puff(x + Math.cos(an) * 1.1 * k, y0 + Math.sin(an) * 0.45 * k, 1.0); } }   /* 震：手繪的大叢岩塊翻起來 */ K2.light(x, y0, 1.6, 16, 0.5, 0.2); }); VX.debris2 && VX.debris2({ x, y: y0, n: 6 }); }   /* r3.196.0：震地＝地裂透光＋掀起岩塊＋一圈塵柱（原本裂紋線＋一圈環） */
    G.SC.shake = Math.max(G.SC.shake || 0, 5); for (const n of near(x, H.y, HH() * 1.4)) { dmg(n, 1.4 * L, true); if (!n.bb) { n.stun = Math.max(n.stun || 0, 30); n.lift = 0; E.push({ k: 'lift', e: n, t: 0, life: 30 }); } } }
  function homing(e, coef, kind, i) { const y0 = H.y - HH() * S(H.y) * 0.7; E.push({ k: 'hm', kind, x: H.x + rnd(-10, 10), y: y0, z: 0, vx: H.face * 4 + (i || 0) * 1.5 - 1.5, vy: -3 - (i || 0), e, coef, t: 0, life: 90 }); }
  function sunMirror() { s2('fx_hikagami', { x: H.x, y: H.y, k: 1.2, life: 40, z: 0.8, add: 1 }); G.UI.banner('八咫鏡・日鏡', '致命傷被鏡光反射'); G.flash = 8;
    const f = H.face; E.push({ k: 'beam', x: H.x, y: H.y - HH() * S(H.y) * 0.7, f, t: 0, life: 24, col: '255,240,190' }); for (const n of foes()) if ((n.x - H.x) * f > 0 && Math.abs(n.x - H.x) < HH() * 9 && Math.abs(n.y - H.y) < HH() * 0.9) dmg(n, 5.0, true); }
  /* 常駐召喚：紙鶴 3、紙狐 1、勾玉 3、風球 3；週期：雷陣、潮浪、天照 */
  const PET = { crane: [], fox: null, mag: [], ball: [], ballT: 0 }; G.RUNE.PET = PET;
  /* r3.197.0：身上帶著的靈紋／套裝／神器用到的手繪素材先備好（每半秒檢查一次，已載入的不會重讀） */
  function afxPre() { const L = []; if (lvOf('kaze')) L.push('lv_windslash'); if (lvOf('zan')) L.push('b_yoshitsune'); if (lvOf('shin')) L.push('b_ezo'); if (lvOf('rai') || ON.set.thunder || ON.set.onibi) L.push('b_izanami'); if (lvOf('den')) L.push('b_raiju'); if (lvOf('un')) L.push('p_hayate_fx'); if (lvOf('hyo')) L.push('p_shion_fx');
    if (ON.jg.akaorochi) L.push('b_mb_akaorochi'); if (ON.set.tide) L.push('b_kappa'); if (ON.set.foxfire || lvOf('kitsu')) L.push('b_kyubi'); if (ON.set.mirror || ON.jg.komakin || ON.jg.kinhannya) L.push('b_mb_komakin'); if (lvOf('ha')) L.push('b_oni'); if (ON.set.wind) L.push('b_susanoo'); if (lvOf('ikari')) L.push('b_raiju'); if (lvOf('hyo')) L.push('fx_common');
    { const d = G.SC.def; if (G.mode === 'play' && d && !(d.safe || d.hub || d.town)) L.push('fx_common', 'x2_core', 'x2_boss'); }   /* r3.639.0：可戰鬥地圖先載入戰鬥共用圖集（原本第一次出招／預警才載，當下頓 0.1～0.35 秒），解碼完由 WebGL 預先上傳 */
    AFX.pre(L); }
  /* r3.293.3：隨身式神（紙鶴、狐、勾玉、風球）只在戰鬥時叫出來：附近有敵人才出現，敵人清光 3 秒後收回；對話、過場時不出現 */
  let lastF = -1e9;
  function petsOn() { const d = G.SC.def; if (G.mode !== 'play' || (G.DLG && G.DLG.active && G.DLG.active()) || G.SC.trans || (d && (d.safe || d.hub || d.town)) || (G.MENU && G.MENU.open)) return false;   /* r3.356.0：安全區、城鎮、選單中一律不出 */
    if (G.E.some(e => e && e.st !== 'dead' && e.hp > 0 && !e.ally && !e.train && e.alpha !== 0 && Math.abs(e.x - H.x) < 700 && Math.abs(e.y - H.y) < 400)) lastF = G.t; return G.t - lastF < 180; }
  function petSync() { const on = petsOn(), want = on ? { crane: 0, fox: false, mag: 0,   /* r3.512.0：紙鶴→護符、狐火靈→狐憑、勾玉輪→共鳴 +2，不再有跟隨物（風球＝裝備技疾風陣照舊） */ ball: ON.set.wind ? (ON.windN || 3) : 0 } : { crane: 0, fox: false, mag: 0, ball: 0 };
    while (PET.crane.length < want.crane) PET.crane.push({ a: PET.crane.length * TAU / 3, cd: 30 + PET.crane.length * 24, x: H.x, y: H.y, st: 0 }); PET.crane.length = want.crane;
    if (want.fox && !PET.fox) PET.fox = { x: H.x - 30, y: H.y + 8, cd: 60, st: 0, f: 1 }; if (!want.fox) PET.fox = null;
    while (PET.mag.length < want.mag) PET.mag.push({ a: PET.mag.length * TAU / 3, cd: 40 + PET.mag.length * 40 }); PET.mag.length = want.mag;
    if (!want.ball) { PET.ball.length = 0; PET.ballT = 0; } else if (!PET.ball.length && !PET.ballT) { const N = ON.windN || 3; PET.ball = Array.from({ length: N }, (_, i) => ({ a: i * TAU / N, i, u: 0 })); } }
  function petStep() { if (G.mode !== 'play') return; if (!petsOn() && !ON.amaGo) { if (PET.crane.length || PET.fox || PET.mag.length || PET.ball.length) { PET.crane.length = 0; PET.fox = null; PET.mag.length = 0; PET.ball.length = 0; PET.ballT = 0; } return; } const t = G.t, hx = H.x, hy = H.y, hz = HH() * S(hy);
    for (const c of PET.crane) { c.a += 0.035; const ox = hx + Math.cos(c.a) * hz * 0.9, oy = hy - hz * 1.15 + Math.sin(c.a) * hz * 0.25;
      if (c.st === 0) { c.x += (ox - c.x) * 0.2; c.y += (oy - c.y) * 0.2; if (--c.cd <= 0) { const e = nearest(hx, hy, hz * 4); if (e) { c.tg = e; c.st = 1; c.k = 0; } c.cd = sec(1.2); } }
      else { const e = c.tg; c.k++; if (!alive(e) || c.k > 40) { c.st = 0; continue; } const tx = e.x, ty = chest(e); c.x += (tx - c.x) * 0.25; c.y += (ty - c.y) * 0.25; if (Math.hypot(tx - c.x, ty - c.y) < 8) { RD(e, 'tsuru', 0.35); VX.impact && VX.impact({ x: e.x, y: e.y, z: 0.5 }); c.st = 0; } } }
    const fx = PET.fox; if (fx) { if (fx.st === 0) { const tx = hx - H.face * hz * 0.7, ty = hy + 10; fx.x += (tx - fx.x) * 0.08; fx.y += (ty - fx.y) * 0.08; fx.f = Math.sign(tx - fx.x) || fx.f;
        if (--fx.cd <= 0) { const e = nearest(hx, hy, hz * 3.5); if (e) { fx.tg = e; fx.st = 1; fx.k = 0; } fx.cd = sec(1.5); } }
      else { const e = fx.tg; fx.k++; if (!alive(e) || fx.k > 50) { fx.st = 0; } else { const tx = e.x - Math.sign(e.x - fx.x) * 10, ty = e.y; fx.f = Math.sign(e.x - fx.x) || fx.f; fx.x += (tx - fx.x) * 0.22; fx.y += (ty - fx.y) * 0.22;
          if (Math.hypot(tx - fx.x, ty - fx.y) < 10) { RD(e, 'kitsu', 0.7, true); VX.impact && VX.impact({ x: e.x, y: e.y, z: 0.4, big: 1 }); fx.st = 0; } } } }
    for (const m of PET.mag) { m.a += 0.03; if (--m.cd <= 0) { m.cd = sec(30);   /* r3.379.0：30 秒一次、倍率 ×15 */ const e = nearest(hx, hy, hz * 5); if (e) { const mx = hx + Math.cos(m.a) * hz * 0.9, my = hy - hz * 0.55 + Math.sin(m.a) * hz * 0.18; E.push({ k: 'ray', x0: mx, y0: my, x1: e.x, y1: chest(e), t: 0, life: 14 }); dmg(e, 7.5); } } }
    if (ON.set.wind) { if (!PET.ball.length) { if (++PET.ballT >= sec(ON.windN ? 2 : 8)) { PET.ballT = 0; const N = ON.windN || 3; PET.ball = Array.from({ length: N }, (_, i) => ({ a: i * TAU / N, i, u: 0 })); } }
      /* r3.199.0：風球軌道有變化——每顆的轉速忽快忽慢、半徑一伸一縮、高度上下飄，三顆不同步（原本固定一圈等速） */
      for (const b of PET.ball) { const bi = b.i || 0; b.u = (b.u || 0) + 1; b.a += 0.045 + 0.03 * Math.sin(b.u * 0.031 + bi * 2.1); const rr = 0.78 + 0.32 * Math.sin(b.u * 0.047 + bi * 1.7), zz = 0.5 + 0.28 * Math.sin(b.u * 0.039 + bi * 2.9), bx = hx + Math.cos(b.a) * hz * rr, by = hy - hz * zz + Math.sin(b.a) * hz * 0.3; b.x = bx; b.y = by;
        const e = foes().find(e => Math.hypot(e.x - bx, (e.y - hy) * 1.4) < hz * 0.45); if (e) { dmg(e, 1.0 * (ON.windK || 1), true); VX.wind && VX.wind({ x: bx, y: hy, r: 0.6, n: 3, life: 14, col: '200,255,235', face: 1, spin: 0.4 }); b.dead = 1; } }
      PET.ball = PET.ball.filter(b => !b.dead); }
    if (ON.set.thunder && t % sec(10) === 0) { const L = near(hx, hy, hz * 4.5); for (let i = 0; i < 3 && L.length; i++) { const e = L[i % L.length]; G.STORY.later(i * 10, () => { if (!alive(e)) return; strike(e.x, e.y, 6); VX.sigil && VX.sigil({ x: e.x, y: e.y, kind: 'raiden', r: 0.7, life: 22 }); dmg(e, 1.2, true); }); } }
    if (ON.set.tide && t % sec(8) === 0 && near(hx, hy, hz * 2.5).length) { tideFx(hx, hy);
      for (const e of near(hx, hy, hz * 2.6)) { dmg(e, 1.3, true); e.kb = Math.sign(e.x - hx || 1) * 9 / (e.ratio || 1); } }
    if (ON.amaGo && G.mode === 'play' && !(G.DLG && G.DLG.active && G.DLG.active())) { ON.amaGo = 0;   /* r3.403.0：天照改裝備技（按鍵發動，257） */   /* 附近有敵人才按得出來（257 的 foe），道場的木人也可以打 */ const VA = (k, o) => !!(G.ESK && G.ESK.vf && G.ESK.vf('ama', k, o)); if (!VA('on', {})) VX.sigil && VX.sigil({ x: hx, y: hy, kind: 'shrine', r: 3.2, life: 120, a: 0.5 }); G.UI.banner('天照', '三神器共鳴');
      for (let i = 0; i < 10; i++) G.STORY.later(8 + i * 8, () => { const L = near(hx, hy, hz * 6), e = L.length ? L[ri(0, L.length - 1)] : null, x = e ? e.x : hx + rnd(-hz * 4, hz * 4), y = e ? e.y : hy + rnd(-30, 30);
        if (!VA('pil', { x, y })) VX.pillar && VX.pillar({ x, y, h: 5, wk: 1.1 }); for (const n of near(x, y, hz * 0.8)) dmg(n, 4.0, true); }); } }   /* r3.379.0：60 秒一次、倍率 ×2 */
  /* 投射物與短效 */
  function entStep() { for (const o of E) { o.t++;
      if (o.k === 'blade') { o.d += o.spd; o.x += o.f * o.spd; for (const e of foes()) if (!o.hit.includes(e) && Math.abs(e.x - o.x) < HH() * (o.giant ? 0.9 : 0.5) && Math.abs(e.y - o.y) < HH() * (o.giant ? 1.0 : 0.6)) { o.hit.push(e); dmg(e, o.coef, true); }
        if (o.d >= o.len) o.t = o.life; }
      else if (o.k === 'hm') { const e = alive(o.e) ? o.e : nearest(o.x, o.y, HH() * 6); if (e) { o.e = e; const tx = e.x, ty = chest(e), dx = tx - o.x, dy = ty - o.y, d = Math.hypot(dx, dy) || 1; o.vx += dx / d * 0.9; o.vy += dy / d * 0.9; const sp = Math.hypot(o.vx, o.vy), mx = 9; if (sp > mx) { o.vx *= mx / sp; o.vy *= mx / sp; }
          if (d < 12) { dmg(e, o.coef); VX.impact && VX.impact({ x: e.x, y: e.y, z: 0.6 }); o.t = o.life; } } o.x += o.vx; o.y += o.vy; }
      else if (o.k === 'lift') { const q = o.t / o.life; o.e.lift = Math.sin(q * Math.PI) * HH() * 0.5; if (o.t >= o.life) o.e.lift = 0; } }
    for (let i = E.length - 1; i >= 0; i--) if (E[i].t >= E[i].life) E.splice(i, 1); }
  const sp = (n, fi, x, y, k, o) => VX.draw2 && VX.draw2(ctx, n, fi, x, y, k, o);
  function entDraw() { const hz = HH() * S(H.y);
    for (const o of E) { const q = o.t / o.life;
      if (o.k === 'blade') { const k = HH() * S(o.y), R0 = k * (o.giant ? 1.7 : 0.95), cy = o.y - k * 0.58;   /* r3.196.0：風刃／叢雲＝筆觸月牙風刃（薙刀那套青碧色）＋後方氣流與葉片；叢雲更大、中間一把劍影、帶雲氣 */
        /* r3.197.0：風刃＝里歐「風斬」的手繪風刃；叢雲＝赤大蛇的手繪劍氣（原本程式畫的月牙＋長條）。素材還沒載好時才用舊畫法 */
        const drawn = o.giant ? AFX.fr('b_mb_akaorochi', 'akaorochi_sword_wave', o.t < 3 ? 0 : 1 + Math.floor(o.t / 4) % 2, o.x - o.f * k * 0.4, cy, { size: k * 4.2, by: 'w', flip: o.f < 0 }) : AFX.fr('lv_windslash', null, 3 + Math.floor(o.t / 3) % 3, o.x, cy, { size: k * 3.3, by: 'w', ang: -0.96, flip: o.f < 0 });
        if (!drawn) {
        ctx.save(); ctx.lineCap = 'round'; for (let i = 0; i < 5; i++) { const yy = cy + (i - 2) * R0 * 0.22, L = R0 * (1.2 + ((i * 37) % 5) * 0.2), x1 = o.x - o.f * R0 * 0.2, x0 = x1 - o.f * L; for (const [w, col, al] of [[0.05, '8,46,42', 0.3], [0.022, '200,255,235', 0.8]]) { const g0 = ctx.createLinearGradient(x0, 0, x1, 0); g0.addColorStop(0, rgb(col, 0)); g0.addColorStop(1, rgb(col, al)); ctx.strokeStyle = g0; ctx.lineWidth = Math.max(1, k * w); ctx.beginPath(); ctx.moveTo(x0, yy + Math.sin(o.t * 0.5 + i) * k * 0.03); ctx.lineTo(x1, yy); ctx.stroke(); } } ctx.restore();
        KU('gale', () => G.KF.moonShape(ctx, o.x, cy, R0, o.f, 1, k));
        if (o.giant) { ctx.save(); ctx.translate(o.x, cy); ctx.scale(o.f, 1); const bl = (sc, col, al) => { ctx.fillStyle = rgb(col, al); ctx.beginPath(); ctx.moveTo(R0 * 0.75, 0); ctx.lineTo(R0 * 0.45, -k * 0.06 * sc); ctx.lineTo(-R0 * 1.0, -k * 0.045 * sc); ctx.lineTo(-R0 * 1.0, k * 0.045 * sc); ctx.lineTo(R0 * 0.45, k * 0.06 * sc); ctx.closePath(); ctx.fill(); }; bl(1.7, '8,46,42', 0.55); bl(1, '215,255,245', 1); bl(0.4, '255,255,255', 1); ctx.fillStyle = rgb('206,160,70', 1); ctx.fillRect(-R0 * 1.05, -k * 0.15, k * 0.05, k * 0.3); ctx.restore(); } }
        if (o.t % 4 === 0 && o._lt !== o.t) { o._lt = o.t; KU('gale', () => { G.KF.leaves(o.x, o.y, 0.55, o.giant ? 4 : 2, { sp: 1.6, life: 26, rx: 0.5 }); if (o.giant) G.KF.puff(o.x - o.f * k, o.y, 0.9, 20); }); } }
      else if (o.k === 'moon') { /* 斬月改在發動時用月牙元件畫 */ }
      else if (o.k === 'hm') { const an = Math.atan2(o.vy, o.vx), k = HH() * S(o.y); const lf = Math.cos(an) < 0, ag = lf ? Math.PI - an : an;   /* r3.197.0：狐火＝九尾的手繪狐火；穿雲＝夥伴疾風的手繪重箭 */
        if (o.kind === 'fox') { if (!AFX.fr('b_kyubi', 'kyubi_fox_fire', 1 + Math.floor(o.t / 4) % 2, o.x, o.y, { size: k * 1.25, by: 'w', ang: ag, flip: lf })) wisp(ctx, o.x, o.y, an, k * 0.1, 'fox', 1, 1, o.x); }
        else if (!AFX.fr('p_hayate_fx', 'heavy_arrow', 3 + Math.floor(o.t / 3) % 6, o.x, o.y, { size: k * 1.5, by: 'w', ang: ag, flip: lf })) lightArrow(ctx, o.x, o.y, an, k * 0.1, 1); }   /* r3.196.0：狐火＝有狐耳狐眼、拖尾焰的火；穿雲＝金白光箭（原本都是一顆光點） */
      else if (o.k === 'ray') { const a = 1 - q, dx = o.x1 - o.x0, dy = o.y1 - o.y0, L = Math.hypot(dx, dy) || 1, k = HH() * S(o.y1); ctx.save(); ctx.translate(o.x0, o.y0); ctx.rotate(Math.atan2(dy, dx));   /* r3.196.0：勾玉光線＝由粗到細的翠綠光束（墨邊、白芯），命中點綻開一枚小勾玉 */
        if (AFX.fr('b_mb_komakin', 'komakin_mirror_ray', Math.min(3, Math.floor(q * 4)), 0, 0, { size: L, by: 'w', anc: [0, 0.5], sy: Math.min(1, k * 0.9 / (L * 0.39)), a: Math.min(1, a * 2) })) { ctx.restore(); continue; }   /* r3.197.0：勾玉光線＝手繪鏡光 */
        const beam = (w, col, al) => { ctx.fillStyle = rgb(col, al * a); ctx.beginPath(); ctx.moveTo(0, -w); ctx.quadraticCurveTo(L * 0.5, -w * 0.5, L, 0); ctx.quadraticCurveTo(L * 0.5, w * 0.5, 0, w); ctx.closePath(); ctx.fill(); }; beam(k * 0.07, '8,50,40', 0.6); beam(k * 0.045, '120,240,190', 1); beam(k * 0.018, '255,255,255', 1); ctx.restore();
        sp('fx_magatama', 0, o.x1, o.y1 + k * 0.1, 0.5 + 0.4 * q, { add: 1, a: a }); }
      else if (o.k === 'beam') { const k = HH() * S(o.y), L = k * 6.5, a = 1 - q, h = k * 0.42 * (1 - q * 0.5); ctx.save(); ctx.translate(o.x, o.y); ctx.scale(o.f, 1);   /* r3.196.0：日鏡＝鏡前先亮起日輪（光芒旋轉）＋金邊白芯的光束＋金粉（原本一條白色漸層長方形） */
        if (AFX.fr('b_mb_komakin', 'komakin_mirror_ray', Math.min(3, Math.floor(q * 4)), 0, 0, { size: L, by: 'w', anc: [0, 0.5], sy: 0.75, a: Math.min(1, a * 2) })) { ctx.restore(); continue; }   /* r3.197.0：日鏡光束＝狛金的手繪鏡光 */
        const band = (w, col, al) => { ctx.fillStyle = rgb(col, al * a); ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(k * 0.5, -w, k * 1.2, -w); ctx.lineTo(L, -w * 0.7); ctx.lineTo(L, w * 0.7); ctx.lineTo(k * 1.2, w); ctx.quadraticCurveTo(k * 0.5, w, 0, 0); ctx.fill(); };
        band(h * 1.25, '90,50,6', 0.45); band(h, '255,196,90', 0.9); band(h * 0.62, '255,240,190', 1); band(h * 0.28, '255,255,255', 1);
        ctx.rotate(o.t * 0.12); for (let i = 0; i < 12; i++) { ctx.rotate(TAU / 12); ctx.fillStyle = rgb(i % 2 ? '255,196,90' : '255,244,200', 0.9 * a); ctx.beginPath(); ctx.moveTo(k * 0.3, -k * 0.045); ctx.lineTo(k * (i % 2 ? 0.62 : 0.8), 0); ctx.lineTo(k * 0.3, k * 0.045); ctx.fill(); }
        ctx.fillStyle = rgb('90,50,6', 0.6 * a); ctx.beginPath(); ctx.arc(0, 0, k * 0.34, 0, TAU); ctx.fill(); ctx.fillStyle = rgb('255,210,110', a); ctx.beginPath(); ctx.arc(0, 0, k * 0.3, 0, TAU); ctx.fill(); ctx.fillStyle = rgb('255,252,235', a); ctx.beginPath(); ctx.arc(-k * 0.04, -k * 0.04, k * 0.19, 0, TAU); ctx.fill(); ctx.restore();
        if (o.t % 3 === 0 && o._lt !== o.t) { o._lt = o.t; KU('holy', () => G.KF.motes(o.x + o.f * rnd(1, 8) * k, o.y + k * 0.55, 0.55, 2, { sp: 0.6, life: 22 })); } }
      else if (o.k === 'soul') soulDraw(o, hz);
      else if (o.k === 'goho') { const a = Math.min(1, (o.life - o.t) / 20, o.t / 8); if (!o.sh && G.PFX_SHIELD) { o.sh = 1; G.PFX_SHIELD({ c: '255,225,150', c2: '255,245,215' }, o.life - o.t); } else if (!G.PFX_SHIELD) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = 'rgba(255,230,150,' + 0.6 * a + ')'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(H.x, H.y - hz * 0.55, hz * 0.6, hz * 0.75, 0, 0, TAU); ctx.stroke(); ctx.restore(); }   // r3.43.0：改用結界光罩
        if (o.t % 40 < 20) sp('fx_hikagami', 0, H.x + H.face * hz * 0.5, H.y - hz * 0.2, 0.8, { add: 1, a: 0.5 * a }); } }
    const petHide = !!(G.DLG && G.DLG.active && G.DLG.active()) || !!G.SC.trans;   /* r3.293.3：對話、過場時不畫隨身式神 */
    for (const c of petHide ? [] : PET.crane) sp('shiki_crane', Math.floor(G.t / 6) % 4, c.x, c.y, 0.9, { flip: (c.st ? (c.tg && c.tg.x < c.x) : Math.sin(c.a) > 0) });
    /* r3.356.0：紙狐外觀改成九尾的手繪狐火（腰高飄浮、撲咬時拖焰衝過去）；圖沒載好時才用舊紙狐 */
    if (!petHide && PET.fox) { const fx = PET.fox, k = HH() * S(fx.y), fy = fx.y - k * 0.45 + Math.sin(G.t * 0.09) * k * 0.06, dx = fx.x - (fx.px === undefined ? fx.x : fx.px); fx.px = fx.x;
      const ang = fx.st ? Math.min(0.5, Math.max(-0.5, (fx.y - (fx.py === undefined ? fx.y : fx.py)) * 0.05)) : 0; fx.py = fx.y;
      if (!AFX.fr('b_kyubi', 'kyubi_fox_fire', 1 + Math.floor(G.t / 4) % 2, fx.x, fy, { size: k * (fx.st ? 1.15 : 0.9), by: 'w', ang, flip: (fx.st ? dx || fx.f : fx.f) < 0, a: 0.95 })) sp('shiki_fox', fx.st ? 4 + Math.floor(G.t / 5) % 4 : Math.floor(G.t / 8) % 4, fx.x, fx.y, 0.55, { flip: fx.f < 0 }); }
    for (const m of petHide ? [] : PET.mag) sp('fx_magatama', 0, H.x + Math.cos(m.a) * hz * 0.9, H.y - hz * 0.4 + Math.sin(m.a) * hz * 0.18, 0.7, { add: 1, a: Math.sin(m.a) < 0 ? 0.55 : 1 });   /* r3.356.0：勾玉輪改繞腰胸高度（原本在頭頂高度遮臉）、縮小；轉到身後時變淡 */
    for (const b of petHide ? [] : PET.ball) { if (AFX.fr('b_susanoo', 'fx_wind_gather', 1 + Math.floor((G.t + (b.i || 0) * 3) / 5) % 2, b.x, b.y, { size: hz * 1.05, flip: Math.sin(b.a) < 0 })) continue;   /* r3.199.0：風球＝須佐之男的手繪旋風 */
      if (true) continue;   /* r3.231.0：圖還沒載好時不畫（原本的白色光球拿掉） */
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, hz * 0.22); g.addColorStop(0, 'rgba(240,255,250,.9)'); g.addColorStop(0.5, 'rgba(150,240,210,.55)'); g.addColorStop(1, 'rgba(150,240,210,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(b.x, b.y, hz * 0.22, 0, TAU); ctx.fill();
      ctx.strokeStyle = 'rgba(220,255,245,.7)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(b.x, b.y, hz * 0.15, b.a * 3, b.a * 3 + 3.6); ctx.stroke(); ctx.restore(); } }

  /* ======================= 增益圖示（HUD：名字右邊） ======================= */
  const ICO = [['atk', 'fx_ico_atk'], ['aspd', 'fx_ico_aspd'], ['crit', 'fx_ico_crit'], ['nextCrit', 'fx_ico_nextcrit'], ['dr', 'fx_ico_guard'], ['spd', 'fx_ico_spd']];
  /* r3.507.3：所有增益都有圖示——沒有專屬圖的用字樣小圓章；道具（256）的效果也放進同一排 */
  const ICO2 = { mspd: 'fx_ico_spd', armorP: 'fx_ico_guard', armor: 'fx_ico_guard' }, KJ = { cdr: ['冷', '90,150,230'], critD: ['傷', '220,90,60'], exp: ['經', '200,160,60'], ls: ['吸', '170,40,90'], regen: ['回', '70,170,100'], gold: ['錢', '210,170,50'], home: null, nextCrit: null };
  const IKJ = { exp: ['經', '200,160,60'], revive: ['護', '230,230,230'], undead: ['聖', '240,220,140'], atkdef: ['攻', '200,70,50'], drop: ['寶', '120,200,220'], jxp: ['職', '150,110,220'], prof: ['熟', '180,140,90'], gold: ['錢', '210,170,50'] };
  function chip(x, y, ch, rgb) { ctx.save(); ctx.fillStyle = 'rgba(' + rgb + ',.92)'; ctx.beginPath(); ctx.arc(x + 7.5, y + 7.5, 7.5, 0, 6.283); ctx.fill(); ctx.strokeStyle = 'rgba(255,240,210,.85)'; ctx.lineWidth = 1; ctx.stroke();
    G.txt(ch, x + 7.5, y + 8, 9, '#fff8ea', 'center', G.FONT_S, 900); ctx.restore(); }
  function hud() { const B = BUF(); if (!B || G.mode !== 'play' || G.SC.trans || (G.BUFPOP && G.BUFPOP.on)) return; const u = A.get('x2_ui'); let x = 10 + Math.min(G.SAFE.l, 6) + 92, y = 12 + G.SAFE.t + 1; if (G.SUMI && G.SUMI.top && G.UI.HPB && !(G.TK && G.TK.LIVE && G.TK.LIVE.on)) { x = G.UI.HPB.bx - 1; y = G.SUMI.top - 1; } const L = [], seen = new Set();
    if (G.STFX_V2 && G.STFX2 && G.STFX2.hud && G.STFX2.hud(QI.t > 0 ? QI.t : 0, x, y)) return;   /* r3.637.0：新圖示列（324） */
    if (QI.t > 0) L.push(['fx_ico_qi']);
    for (const [k, n] of ICO) if (B.get(k) > 0) { L.push([n]); seen.add(k); }
    for (const k in B.t) { if (seen.has(k) || !(B.t[k] > 0) || !(B.v[k] > 0)) continue; if (ICO2[k]) { if (!L.some(q => q[0] === ICO2[k])) L.push([ICO2[k]]); continue; } const kj = KJ[k]; if (kj) L.push([null, kj[0], kj[1]]); }
    const I = G.ITEMS; if (I && I.buf) { const b = I.buf(); for (const e in b) if (b[e] && b[e].t > 0 && IKJ[e]) L.push([null, IKJ[e][0], IKJ[e][1]]); }
    for (const it of L) { if (it[0]) { const R0 = u && u.fx && u.fx[it[0]]; if (!R0) continue; const fr = R0.f[0], s = 15 / Math.max(fr[2], fr[3]); ctx.drawImage(u.imgs[fr[7] || 0], fr[0], fr[1], fr[2], fr[3], x, y, fr[2] * s, fr[3] * s); } else chip(x, y, it[1], it[2]); x += 17; } }

  /* r3.636.0：感電＝受到雷屬性傷害 +15%（武器帶雷屬性、或傷害標成雷屬性時）。頭目也吃 */
  { const thun = opt => !!(opt && opt.el === 'thunder') || !!(G.MAGA && G.MAGA.AG && (G.MAGA.AG().E || {}).wel_thunder);
    const dm0 = G.damageOni; G.damageOni = function (e, mult, big, fc, opt) { if (e && e.st2 && e.st2.sk > 0 && e.st !== 'dead' && !(opt && opt.party) && G.DZ && thun(opt)) G.DZ.add(0.15); return dm0.apply(this, arguments); }; }
  /* ======================= 掛勾 ======================= */
  let tick = 0;
  const fs0 = G.fxStep; G.fxStep = function () { fs0.apply(this, arguments); try { if (++tick % 30 === 1) { if (!R.S || !ON._t) scan(); ON._t = 1; petSync(); afxPre(); } statusStep(); qiStep(); entStep(); petStep(); } catch (x) { console.warn('rune step', x); } };
  const df0 = G.drawFx; G.drawFx = function (Z) { const r = df0.apply(this, arguments); try { statusDraw(); entDraw(); } catch (x) { console.warn('rune draw', x); } return r; };
  const ud0 = G.UI.draw.bind(G.UI); G.UI.draw = function () { ud0(); try { hud(); } catch (x) {} };
  const en0 = G.SC.enter; G.SC.enter = function () { E.length = 0; PET.crane.length = 0; PET.fox = null; PET.mag.length = 0; return en0.apply(this, arguments); };
  (function w() { if (!G.SAVE || !G.SAVE.data || !G.SAVE.data.rpg) return G.WAIT(w, 300); try { scan(); } catch (e) {} })();
  Object.assign(G.RUNE, { dmg, near, nearest, foes, strike, tideFx, mirrorFx, homing, s2, sec });   /* r3.403.0：給裝備技（257） */
}));

/* ■ 129_magatama
 * 說明    : 勾玉重做（平衡第 8 步，含夥伴孔）。
 *           ・勾玉 28 種：基礎 10（剛堅命銳烈疾迅玄吸福）、元素 6（火雷冰風聖冥，附全抗）、秘法 12（每件裝備限 1 顆，同名只取最高）。
 *           ・每顆：品階 1～9（7～9 只在修羅／無間掉落）、品質凡～神、品相 80～120%、詞綴 0～4（預算 160／125+35／100+30×2／85+26×3／70+25×4）、
 *             特殊詞綴（增傷／對頭目／對精英／減傷，普通 5% 起）、玉銘（頭目掉落：輕鬆 3／普通 5／困難 8／修羅 12／無間 18%，隱藏頭目 ×1.5）。
 *           ・共鳴：身上同種 2／4／6 顆三段實際效果（燃燒、落雷、冰凍、護盾、回血…）；天命「共鳴專精」選一種 +3%／級，10 級計數 +1。
 *           ・夥伴孔：2 孔，Lv30、Lv60 各 +1（最多 4）；只能鑲剛堅命銳烈與元素；夥伴自己 3 顆同種有小共鳴，不算主角共鳴。
 *           ・神社小雪：第一輪第 8 章完成後解封（第二輪直接開放）；之前掉的是「未淨化勾玉」。舊存檔有舊勾玉的直接開放並轉換。
 *           ・玉屑（分解）＋素材製作七種道具：玉砥石（淬鍊）、玉髓（升品）、合玉符（合成）、洗玉水（洗詞綴）、護玉符（防掉級）、純化香（品相）、轉銘印（轉玉銘）。
 *             穿玉錐：隱藏頭目 2～12%，15 次保底；直接替裝備多開 1 孔（上限 6）。
 *           ・介面：選單 › 裝備 › 勾玉，分頁「玉匣／精煉／製作／共鳴／玉銘／夥伴」；所有清單都可上下捲動（右側捲動條）。
 *             角色 › 狀態另加「共鳴」「玉銘」分頁；鍛冶舖「鑲嵌勾玉」改用新清單。
 *           ・效能：數值只在 recalc 時彙整一次（AG），戰鬥掛點只讀彙整好的旗標；觸發都有內部冷卻（G.PROC）。
 * 存檔    : rpg.mg { on, inv[], un[], it{}, dust, pity, uid, spec }；裝備 it.sock[i]＝勾玉物件；夥伴 comp[id].gem[]。
 * 依賴    : 07_rpg、08/17_menu（PAGE／GROUPS／ui）、16_growth（apply／A）、58_forge（holes／drill／shrineCh）、49_party（stats／data）、
 *           26_boss（onEnd）、73_diff（GDIFF）、03_actors（damageOni／hurtHero／heroStep／PROC／DZ）、124_statui（CTABX）、126_peak（天命 resonance）。
 */
G.MOD(1250, '129_magatama', (function () {
  'use strict';
  const R = G.RPG, M = G.MENU, ctx = G.ctx, GR = G.GROW, PY = G.PARTY, H = G.H, F = G.FORGE; if (!R || !M || !M.PAGE || !GR || !F) return;
  const rd = () => R.d(), dirty = G.FN.dirty, rnd = G.FN.rnd, pick = L => L[Math.floor(Math.random() * L.length)];
  const di = G.FN.diff, HH = G.FN.hh, SC = G.SC;
  const TN = ['', '壹', '貳', '參', '肆', '伍', '陸', '柒', '捌', '玖'], CAP = 300;
  const fmt = v => { const a = Math.abs(v); return a >= 10 ? String(Math.round(v * 10) / 10) : (Math.round(v * 10) / 10).toFixed(1).replace(/\.0$/, ''); };   /* r3.606.0：不再顯示兩位小數 */

  /* ---------- 種類 ---------- */
  /* [系, 名, 色, 主屬性, 每階基準] */
  const K = G.DATA['129_magatama'].K;
  const KS = Object.keys(K), ofS = s => KS.filter(k => K[k][0] === s && !K[k][5]);
  const PALLOW = ['gou', 'ken', 'mei', 'ei', 'retsu'];   // 夥伴可鑲
  /* 秘法：[基準, 每階, 說明] */
  const HI = {
    kikoku: [1.5, 0.4, v => '擊殺後 5 秒增傷 +' + v + '%（最多 5 層）'], raimei: [12, 1.5, v => '對感電中的敵人 +' + v + '%'],
    fukutsu: [8, 1.5, v => '生命低於 35% 時受到的傷害 −' + v + '%'], haji: [4, 1.2, v => '對精英 +' + v + '%'], zanyo: [3, 1, v => '對頭目 +' + v + '%'],
    ryumyaku: [0.6, 0.15, v => '戰鬥中每 5 秒回復 ' + v + '% 生命'], kitsunebi: [12, 1.5, v => '對燃燒中的敵人 +' + v + '%'],
    kaishun: [0.5, 0.12, v => '擊殺回復 ' + v + '% 生命'], jouka: [4, 1.2, v => '全抗 +' + v + '%（控制時間縮短）'], kenrei: [3, 0.8, v => '頭目招式減傷 +' + v + '%'],
    kagami: [60, 10, v => '受擊 20% 機率反射 ' + v + '% 傷害給附近敵人'], yoroi: [4, 0.8, v => '每 20 秒護盾，吸收 ' + v + '% 最大生命'], seicho: [0, 0, () => '鑲嵌的裝備隨主角等級成長'] };   /* r3.260.0：長生勾玉（不會隨機掉落） */
  /* 屬性名（套用到角色的） */
  const SN = { atkP: '攻擊%', defP: '防禦%', hpP: '生命%', crit: '會心率', critD: '會心傷害', aspd: '出手速度', spd: '移動速度', cdr: '冷卻縮減', ls: '吸血', mf: '寶物發現', gf: '金錢加成',
    res: '全抗', el: '屬性傷害', gdmg: '增傷', gboss: '對頭目', gelite: '對精英', gdr: '減傷', gsdr: '招式減傷', dmgP: '增傷', allyDmg: '夥伴傷害' };
  /* 觸發效果說明 */
  const PN = { vuln: '攻擊附帶易傷 +{v}%', regen: '戰鬥中每 5 秒回復 {v}% 生命', save: '致命傷留 1 血（120 秒一次）', killHeal: '擊殺回復 {v}% 生命', gemDrop: '勾玉掉落 +{v}%',
    burn: '命中 {v}% 機率燃燒 3 秒', thun: '命中 12% 機率落雷打附近敵人（{v}% 傷害）', thun2: '落雷改打 2 個敵人', frz: '命中 {v}% 機率冰凍 0.6 秒', frzV: '冰凍中的敵人受傷 +{v}%',
    holy: '命中回復 {v}% 生命（1 秒一次）', dk: '擊殺後 3 秒增傷 +{v}%' };
  /* 共鳴：同種 2／4／6 顆 */
  const RS = G.DATA['129_magatama'].RS;
  /* r3.512.0：共鳴改成「系」：同系的勾玉（含秘法）合計 2／4／6 顆生效；同一素質可以疊加，但總和不超過 MCAP */
  const GRP = G.DATA['129_magatama'].GRP;
  const GOF = {}; for (const gk in GRP) for (const k of GRP[gk].ks.concat(GRP[gk].hk)) GOF[k] = gk;
  /* 素質上限（勾玉、共鳴、玉銘加總後） */
  const MCAP = { atkP: 60, defP: 80, hpP: 80, crit: 25, critD: 100, aspd: 25, spd: 25, cdr: 25, ls: 6, mf: 200, gf: 200, el: 60, res: 60, gdr: 20, gsdr: 30, gdmg: 40, gboss: 40, gelite: 40, dmgP: 40, allyDmg: 60 };
  const GTX = { pg6: '連續 5 次會心 → 10 秒會心傷害 +100%（可超過上限；冷卻 30 秒）', tp4: '出手時不會被小怪打斷', tp6: '3 秒內受擊 5 次 → 8 秒減傷 30%，期間下一次重擊 +150%（冷卻 30 秒）',
    sp4: '閃避後 2 秒出手速度 +20%', sp6: '連段 30 下 → 8 秒出手速度 +30%、移速 +20%、技能冷卻加倍流速（冷卻 30 秒）', kt6: '致命傷保留 1 血，接著 5 秒吸血 ×3（冷卻 120 秒）',
    wel: '武器攻擊帶{n}屬性', e6: '{n}屬性追加攻擊（重擊必定、普攻 20%、技能第一下）' };
  const fxTxt = (o, mul, gn) => Object.keys(o).map(q => { const b = q.replace(/_\w+$/, ''); if (GTX[b]) return GTX[b].replace('{n}', gn); if (q === 'save') return null; if (SN[q]) return (q === 'el' ? gn + '屬性傷害' : SN[q]) + ' +' + fmt(o[q] * mul) + unit(q); return PN[q] ? PN[q].replace('{v}', fmt(o[q] * mul)) : q; }).filter(Boolean).join('、');
  /* 玉銘：[頭目 id, 頭目名, 銘名, 屬性, 基準, 每階] */
  const INS = G.DATA['129_magatama'].INS;
  const INSB = {}; INS.forEach(q => INSB[q[0]] = q);
  const INSRATE = [0.03, 0.05, 0.08, 0.12, 0.18], AWLRATE = [0.02, 0.03, 0.05, 0.08, 0.12];
  /* 數值 */
  const BUD = [[160, 0], [125, 35], [100, 30], [85, 26], [70, 25]], QK = [1, 1.1, 1.22, 1.38, 1.56, 1.8];
  const AB = { atkP: 0.25, defP: 0.3, hpP: 0.3, crit: 0.12, critD: 0.5, aspd: 0.12, spd: 0.15, cdr: 0.1, ls: 0.05, mf: 0.8, gdmg: 0.25, gboss: 0.35, gelite: 0.35, gdr: 0.1 };
  const BASEA = ['atkP', 'defP', 'hpP', 'crit', 'critD', 'aspd', 'spd', 'cdr', 'ls', 'mf'], SPK = ['gdmg', 'gboss', 'gelite', 'gdr'];
  const mOf = g => QK[g.q] * g.f / 100 * (1 + 0.06 * (g.lv || 0)), nA = g => Math.min(4, (g.a || []).length);
  /* r3.606.0：數值改「每階基本值 ±20%」：基本值＝1 階～9 階線性；±20% 由品相換算（75～125% → ×0.8～1.2）；品質、淬鍊照舊相乘 */
  const MT = { atkP: [2, 10], defP: [3, 12], hpP: [3, 12], crit: [1, 4.5], critD: [4, 18], aspd: [1, 4.5], spd: [1.5, 6], cdr: [1, 4], ls: [0.6, 2.4], mf: [8, 40] };
  const AT = { atkP: [1, 4], defP: [1.2, 5], hpP: [1.2, 5], crit: [0.5, 2], critD: [2, 7], aspd: [0.5, 2], spd: [0.6, 2.5], cdr: [0.5, 1.8], ls: [0.5, 1], mf: [4, 16], gdmg: [1, 4], gboss: [1, 4], gelite: [1, 4], gdr: [0.5, 2] };
  const SEAL = { el: [1, 5], res: [1, 4] }, ELS = ['fire', 'wind', 'thunder', 'water', 'ice'];
  const lerp = (r, t) => r[0] + (r[1] - r[0]) * (Math.max(1, Math.min(9, t)) - 1) / 8, rOf = g => 0.8 + (Math.max(75, Math.min(125, g.f || 100)) - 75) / 50 * 0.4, kOf = g => QK[g.q] * (1 + 0.06 * (g.lv || 0));
  const elV = g => g.el ? lerp(SEAL.el, g.t) * rOf(g) * kOf(g) : 0, sealRes = g => g.el ? lerp(SEAL.res, g.t) * rOf(g) * kOf(g) : 0;
  const mainV = g => { const k = K[g.k]; if (k[0] === 'h') { const h = HI[g.k]; return (h[0] + h[1] * g.t) * mOf(g) * BUD[nA(g)][0] / 160; } const r = MT[k[3]]; if (!r) return k[4] * g.t * mOf(g) * BUD[nA(g)][0] / 100; const b = lerp(r, g.t) * rOf(g) * kOf(g); return Math.max(b * BUD[nA(g)][0] / 160, r[0] * 0.7); };
  const affV = (g, a) => AT[a[0]] ? lerp(AT[a[0]], g.t) * a[1] * kOf(g) : AB[a[0]] * g.t * mOf(g) * a[1] * BUD[nA(g)][1] / 100;
  const resV = g => K[g.k][0] === 'e' ? 0.25 * g.t * mOf(g) : 0;
  function gStats(g) { const o = {}, k = K[g.k]; if (k[0] !== 'h') o[k[3]] = mainV(g); if (k[0] === 'e') o.res = resV(g); if (g.el) { o.el = (o.el || 0) + elV(g); o.res = (o.res || 0) + sealRes(g); }   /* 屬性印 */
    for (const a of g.a || []) o[a[0]] = (o[a[0]] || 0) + affV(g, a); return o; }
  /* r3.776.0：終章器魂勾玉（352 登記）：K[k][5]＝'sz'、K[k][6]＝完整名稱、K[k][7]＝限定武器種類；HI[k][3](g)＝依品階的說明；不掉落、不能精煉／合成／刻印 */
  const SPX = g => !!(g && K[g.k] && K[g.k][5] === 'sz');
  const gName = g => SPX(g) ? K[g.k][6] : (GOF[g.k] && GRP[GOF[g.k]] && !GRP[GOF[g.k]].el && GRP[GOF[g.k]].n !== K[g.k][1] ? GRP[GOF[g.k]].n + '・' : '') + (K[g.k][0] === 'h' ? K[g.k][1] + '秘玉' : K[g.k][1] + '之勾玉') + (g.el ? '〔' + K[g.el][1] + '〕' : '');   /* r3.606.0：派系・名〔屬性印〕 */
  const sealTxt = g => g.el ? '・' + K[g.el][1] + '印：' + K[g.el][1] + '屬性傷害 +' + fmt(elV(g)) + '%・全抗 +' + fmt(sealRes(g)) + '%' : '';
  const gMain = g => { const k = K[g.k]; if (SPX(g)) return HI[g.k][3](g); if (k[0] === 'h') return HI[g.k][2](fmt(mainV(g))) + sealTxt(g); return (k[0] === 'e' ? k[1] : '') + SN[k[3]] + ' +' + fmt(mainV(g)) + (k[3] === 'mf' ? '' : '%') + (k[0] === 'e' ? '・全抗 +' + fmt(resV(g)) + '%' : '') + sealTxt(g); };
  const unit = s => s === 'mf' || s === 'gf' ? '' : '%';
  const insTxt = (q, L) => '玉銘・' + q[2] + '：' + SN[q[3]] + ' +' + fmt(q[4] + q[5] * L) + unit(q[3]);
  const dustOf = g => Math.max(1, Math.round(g.t * (g.q + 1) * 2 * (K[g.k][0] === 'h' ? 1.5 : 1)));

  /* ---------- 存檔 ---------- */
  const OLD = { atk: 'gou', def: 'ken', hp: 'mei', crit: 'ei', critD: 'retsu', ls: 'kyu' };
  /* r3.512.0：聖、冥屬性玉 → 水、火（品階、品質、詞綴照舊；存檔裡所有勾玉一次轉完） */
  function migEl(d, m) { if (m.mgv >= 2) return; m.mgv = 2; const MAP = { holy: 'water', dark: 'fire' }, seen = new WeakSet();
    const walk = o => { if (!o || typeof o !== 'object' || seen.has(o)) return; seen.add(o); if (Array.isArray(o)) { for (const x of o) walk(x); return; }
      if (typeof o.k === 'string' && MAP[o.k] && o.u !== undefined && o.t !== undefined) o.k = MAP[o.k]; for (const k in o) if (o[k] && typeof o[k] === 'object') walk(o[k]); };
    walk(d); if (m.spec && MAP[m.spec]) m.spec = MAP[m.spec]; }
  /* r3.606.0：屬性玉併入派系玉——舊屬性玉改成派系玉（看最高詞條；沒有詞條＝剛）並帶原屬性印；其他舊玉屬性印＝無 */
  const A2K = { atkP: 'gou', crit: 'ei', critD: 'retsu', defP: 'ken', hpP: 'mei', aspd: 'shitsu', spd: 'jin', cdr: 'gen', ls: 'kyu' };
  function migSeal(d, m) { if (m.mgv >= 3) return; m.mgv = 3; const seen = new WeakSet();
    const walk = o => { if (!o || typeof o !== 'object' || seen.has(o)) return; seen.add(o); if (Array.isArray(o)) { for (const x of o) walk(x); return; }
      if (typeof o.k === 'string' && K[o.k] && o.u !== undefined && o.t !== undefined) { if (K[o.k][0] === 'e') { const el = o.k, A = (o.a || []).filter(a => A2K[a[0]]).sort((a, b) => b[1] - a[1]); const nk = A.length ? A2K[A[0][0]] : 'gou'; o.k = nk; o.a = (o.a || []).filter(a => a[0] !== K[nk][3]); o.el = el; } else if (o.el === undefined) o.el = null; return; }
      for (const k in o) if (o[k] && typeof o[k] === 'object') walk(o[k]); };
    walk(d); if (m.spec && K[m.spec] && K[m.spec][0] === 'e') m.spec = 'pogun'; }
  function data() { const d = rd(); let m = d.mg; if (m) { if (!(m.mgv >= 2)) migEl(d, m); if (!(m.mgv >= 3)) migSeal(d, m); return m; }
    m = d.mg = { v: 1, on: 0, inv: [], un: [], it: {}, dust: 0, pity: 0, uid: 1, spec: null }; let old = 0;
    const conv = s => { const [ty, t] = String(s).split(':'); old++; return { u: m.uid++, k: OLD[ty] || 'gou', t: Math.max(1, Math.min(9, +t || 1)), q: 1, f: 100, a: [], lv: 0 }; };
    for (const k in d.gems || {}) for (let i = 0; i < (d.gems[k] || 0) && m.inv.length < CAP; i++) m.inv.push(conv(k));
    const fix = it => { if (it && it.sock) it.sock = it.sock.map(g => typeof g === 'string' ? conv(g) : g); };
    R.SLOT.forEach(s => fix(d.eq[s])); (d.bag || []).forEach(fix); for (const id in d.comp || {}) for (const s in (d.comp[id].eq || {})) fix(d.comp[id].eq[s]);
    if (old) { m.on = 1; d.gems = {}; }   // 舊存檔已經在用勾玉：直接開放
    if (G.SAVE.data.rb && G.SAVE.data.rb.n) m.on = 1;   // 轉生後的新一輪：直接開放
    m.mgv = 3; return m; }
  const newG = o => Object.assign({ u: data().uid++, lv: 0, a: [] }, o);

  /* ---------- 掉落 ---------- */
  const fateL = id => ((rd().fate || {})[id]) || 0;
  function tierCap() { const i = di(); return i >= 4 ? 9 : i >= 3 ? 8 : 6; }
  function mergeCap() { const c = G.GDIFF && G.GDIFF.cleared; return c && c(4) ? 9 : c && c(3) ? 8 : c && c(2) ? 7 : 6; }
  function rollGem(lv, o) { o = o || {}; const i = di(), cap = tierCap();
    const t = Math.max(1, Math.min(cap, 1 + Math.floor((lv || 1) / 14) + (Math.random() < 0.35 ? 1 : 0) + (o.boss ? 1 : 0)));
    const r = Math.random(), s = r < (o.boss ? 0.22 : 0.07) ? 'h' : 'b', k = pick(ofS(s).filter(x => x !== 'seicho'));   /* r3.606.0：不再掉屬性玉；改成隨機屬性印（福系沒有） */
    const W = [40, 30, 17, 9, 3.5, 0.5].map((w, q) => q >= 2 ? w * (1 + 0.15 * Math.max(0, i - 1)) * (o.boss ? 1.5 : o.elite ? 1.2 : 1) : w);
    let x = Math.random() * W.reduce((a, b) => a + b), q = 0; while (q < 5 && (x -= W[q]) > 0) q++;
    if (o.boss) q = Math.max(1, q);
    const n = Math.min(s === 'h' ? 2 : 4, [0, Math.random() < 0.5 ? 0 : 1, 1, 1 + (Math.random() < 0.5 ? 1 : 0), 2 + (Math.random() < 0.5 ? 1 : 0), 3 + (Math.random() < 0.5 ? 1 : 0)][q]);
    const g = newG({ k, t, q, f: Math.round(rnd(75, 125)), el: k === 'fuku' || k === 'seicho' ? null : pick(ELS) });   /* r3.506.0：品相 ±25% */ g.a = rollAff(g, n); return g; }
  function rollAff(g, n) { const main = K[g.k][3], A = [], sp = [0.03, 0.05, 0.08, 0.12, 0.18][di()];
    for (let j = 0; j < n; j++) { const pool = (Math.random() < sp ? SPK : BASEA).filter(k => k !== main && !A.some(a => a[0] === k)); if (!pool.length) break; A.push([pick(pool), Math.round(rnd(0.8, 1.2) * 100) / 100]); }
    return A; }
  /* r3.286.0：打怪、頭目掉的一律是未淨化勾玉（詞綴已經決定好，交給砂狐鑑定才看得到）；身上有三神器時多掉一顆的機率 50% */
  const UCAP = 999;
  function drop(g) { const m = data(); let n = 0; const put = x => { if (m.un.length < UCAP) { m.un.push(x); n++; } else m.dust += dustOf(x); };
    put(g); if (G.NG2 && G.NG2.own && G.NG2.own() && Math.random() < 0.5) put(rollGem(Math.max(1, ((g.t || 1) - 1) * 14), { boss: !!g.m }));
    if (n) G.UI.toast('獲得未淨化勾玉' + (n > 1 ? ' ×' + n : '')); dirty(); }
  function give(g, quiet) { const m = data();
    if (!m.on) { if (m.un.length < CAP) m.un.push(g); if (!quiet) G.UI.toast('獲得未淨化勾玉'); }
    else if (m.inv.length >= CAP) { const n = dustOf(g); m.dust += n; G.UI.toast('玉匣已滿，' + gName(g) + ' 自動分解：玉屑 +' + n); }
    else { m.inv.push(g); if (!quiet) G.UI.toast('獲得 ' + gName(g) + '（' + TN[g.t] + '階・' + R.QUAL[g.q].n + '）' + (g.m ? '・玉銘 ' + INSB[g.m][2] : '')); }
    dirty(); }

  /* ---------- 位置與鑲嵌 ---------- */
  const heroItems = () => R.SLOT.map(s => rd().eq[s]).filter(Boolean);
  const pSlots = id => { const c = PY && PY.data(id); if (!c) return 0; return 2 + (c.lv >= 30 ? 1 : 0) + (c.lv >= 60 ? 1 : 0); };
  const pGems = id => { const c = PY.data(id); c.gem = c.gem || []; while (c.gem.length < 4) c.gem.push(null); return c.gem; };
  const pIds = () => PY && PY.DEF ? Object.keys(PY.DEF).filter(id => PY.joined(id)) : [];
  function locate(g) { if (!g) return null; const m = data(); if (m.inv.includes(g)) return { w: 'inv' };
    for (const it of heroItems().concat(rd().bag || [])) { const i = (it.sock || []).indexOf(g); if (i >= 0) return { w: 'eq', it, i, on: heroItems().includes(it) }; }
    for (const id of pIds()) { const i = pGems(id).indexOf(g); if (i >= 0) return { w: 'pt', id, i }; } return null; }
  const take = g => { const m = data(), i = m.inv.indexOf(g); if (i >= 0) m.inv.splice(i, 1); };
  const putBack = g => { const m = data(); if (m.inv.length < CAP) m.inv.push(g); else m.dust += dustOf(g); };
  const unCost = g => 30 * g.t;
  function canItem(it, i, g) { if (SPX(g) && K[g.k][7] && it.wk !== K[g.k][7]) return '只能鑲在' + ({ naginata: '薙刀', nodachi: '野太刀' }[K[g.k][7]] || K[g.k][7]) + '上'; if (K[g.k][0] === 'h' && (it.sock || []).some((x, j) => x && j !== i && K[x.k][0] === 'h')) return '每件裝備只能鑲 1 顆秘法勾玉'; return ''; }
  function sockIn(it, i, g) { if (!it.sock || i >= it.sock.length) return G.UI.toast('這個孔還沒打開'); const why = canItem(it, i, g); if (why) return G.UI.toast(why);
    const old = it.sock[i]; if (old) { if (rd().gold < unCost(old)) return G.UI.toast('替換需要 ' + unCost(old) + ' 錢'); rd().gold -= unCost(old); putBack(old); }
    take(g); it.sock[i] = g; R.recalc(); dirty(); G.UI.toast('鑲嵌：' + gName(g)); return true; }
  function sockOut(loc) { const g = loc.w === 'eq' ? loc.it.sock[loc.i] : pGems(loc.id)[loc.i]; if (!g) return; if (data().inv.length >= CAP) return G.UI.toast('玉匣已滿');
    if (rd().gold < unCost(g)) return G.UI.toast('拆下需要 ' + unCost(g) + ' 錢'); rd().gold -= unCost(g);
    if (loc.w === 'eq') loc.it.sock[loc.i] = null; else pGems(loc.id)[loc.i] = null; putBack(g); R.recalc(); dirty(); G.UI.toast('已拆下 ' + gName(g)); }
  function pIn(id, i, g) { if (i >= pSlots(id)) return G.UI.toast('夥伴 Lv' + (i === 2 ? 30 : 60) + ' 開放'); if (!PALLOW.includes(g.k)) return G.UI.toast('夥伴只能鑲：剛、堅、命、銳、烈');
    const L = pGems(id), old = L[i]; if (old) { if (rd().gold < unCost(old)) return G.UI.toast('替換需要 ' + unCost(old) + ' 錢'); rd().gold -= unCost(old); putBack(old); }
    take(g); L[i] = g; dirty(); G.UI.toast(PY.DEF[id].name + '：鑲嵌 ' + gName(g)); return true; }
  function useAwl(it) { const m = data(); if (!(m.it.awl > 0)) return; if (F.holes(it) >= 6) return G.UI.toast('孔數已達上限 6'); m.it.awl--; it.awl = (it.awl || 0) + 1; it.sock = it.sock || []; it.sock.push(null); dirty(); G.UI.toast('穿玉錐：' + R.name(it) + ' 多開 1 孔'); }

  /* ---------- 彙整（只在 recalc 時算） ---------- */
  let AG = { st: {}, cnt: {}, hi: {}, ins: {}, E: {}, gc: {} }; const PE = {};
  const APPLY = new Set(Object.keys(SN));
  function compute() { const m = data(), st = {}, cnt = {}, hi = {}, ins = {}, E = {}, add = (k, v) => { if (APPLY.has(k)) st[k] = (st[k] || 0) + v; else E[k] = (E[k] || 0) + v; };
    for (const it of heroItems()) for (const g of it.sock || []) { if (!g || typeof g !== 'object' || !K[g.k]) continue; const o = gStats(g); for (const k in o) add(k, o[k]);
      if (K[g.k][0] === 'h') { const v = mainV(g); if (!(hi[g.k] >= v)) hi[g.k] = v; } cnt[g.k] = (cnt[g.k] || 0) + 1; if (g.el) cnt[g.el] = (cnt[g.el] || 0) + 1;   /* r3.606.0：屬性印算屬性共鳴 */
      if (g.m && INSB[g.m] && !(ins[g.m] >= g.t)) ins[g.m] = g.t; }
    const gc = {}; for (const k in cnt) { const gk = GOF[k]; if (gk) gc[gk] = (gc[gk] || 0) + cnt[k]; }
    const fk = GRP[m.spec] ? m.spec : GOF[m.spec], fL = fateL('resonance'); if (fk && fL >= 10 && gc[fk]) gc[fk]++;
    if (G.RUNE && G.RUNE.ON && G.RUNE.ON.jg && G.RUNE.ON.jg.kinhannya) for (const gk in gc) gc[gk] += 2;   /* 三神器・八尺瓊勾玉：共鳴件數 +2 */
    for (const gk in gc) { const mul = gk === fk ? 1 + 0.03 * fL : 1; GRP[gk].fx.forEach((o, i) => { if (gc[gk] >= (i + 1) * 2) for (const q in o) add(q, typeof o[q] === 'number' && !/^(pg6|tp4|tp6|sp4|sp6|kt6|save|wel_|e6_)/.test(q) ? o[q] * mul : o[q]); }); }
    const HM = { kikoku: 'kik', raimei: 'rai', fukutsu: 'fuk', haji: 'gelite', zanyo: 'gboss', ryumyaku: 'regen', kitsunebi: 'kit', kaishun: 'killHeal', jouka: 'res', kenrei: 'gsdr', kagami: 'kag', yoroi: 'yor', seicho: 'grow' };
    for (const k in hi) add(HM[k], hi[k]);
    for (const k in ins) { const q = INSB[k]; add(q[3], q[4] + q[5] * ins[k]); }
    for (const k in st) if (MCAP[k] != null && st[k] > MCAP[k]) st[k] = MCAP[k];   /* r3.512.0：同素質疊加，但不超過上限 */
    E.el = st.el || 0; AG = { st, cnt, hi, ins, E, gc }; return AG; }
  const ap0 = GR.apply.bind(GR); GR.apply = function (s) { const r = ap0(s); try { compute(); const t = AG.st, A = GR.A || (GR.A = {});
      s._atkP = (s._atkP || 0) + (t.atkP || 0); s.def *= 1 + (t.defP || 0) / 100; s.hp *= 1 + (t.hpP || 0) / 100;
      for (const k of ['crit', 'critD', 'aspd', 'spd', 'cdr', 'ls', 'mf', 'gf', 'res', 'gdmg', 'gboss', 'gelite', 'gsdr']) if (t[k]) { if (R.RT[k] && s._rt) s._rt[k] += t[k]; else s[k] = (s[k] || 0) + t[k]; }   /* r3.832.0：會心、冷卻、移速和裝備一起算遞減（07 recalc） */
      if (t.gdr) { const g0 = s.gdr || 0; s.gdr = g0 + t.gdr; s.dr = Math.min(50, (s.dr || 0) + Math.min(25, s.gdr) - Math.min(25, g0)); }
      A.dmgP = (A.dmgP || 0) + (t.dmgP || 0); A.allyDmg = (A.allyDmg || 0) + (t.allyDmg || 0); } catch (x) { console.warn('maga', x); } return r; };
  /* 夥伴 */
  function pStats(id) { const st = {}, cnt = {}; for (const g of pGems(id).slice(0, pSlots(id))) { if (!g) continue; const o = gStats(g); for (const k in o) st[k] = (st[k] || 0) + o[k]; cnt[g.k] = (cnt[g.k] || 0) + 1; if (g.el) cnt[g.el] = (cnt[g.el] || 0) + 1; }
    const pg = {}; for (const k in cnt) if (GOF[k]) pg[GOF[k]] = (pg[GOF[k]] || 0) + cnt[k]; for (const gk in pg) if (pg[gk] >= 3) { const o = GRP[gk].fx[0]; for (const q in o) if (typeof o[q] === 'number') st[q] = (st[q] || 0) + o[q]; }   /* r3.512.0：夥伴同系 3 顆＝小共鳴 */
    PE[id] = st.el || 0; return { st, cnt }; }
  if (PY && PY.stats) { const ps0 = PY.stats; PY.stats = function (id) { const s = ps0.apply(this, arguments); try { const t = pStats(id).st;
      s.atk *= 1 + (t.atkP || 0) / 100; s.def *= 1 + (t.defP || 0) / 100; s.hp *= 1 + (t.hpP || 0) / 100; if (t.crit) { const q = s.rtc || 0; s.crit += R.rtDR(q + t.crit) - R.rtDR(q); s.rtc = q + t.crit; } s.critD += t.critD || 0; } catch (x) {} return s; }; }
  /* 裝備自己的數值不含勾玉（勾玉改由上面彙整） */
  const is0 = R.itemStats; R.itemStats = function (it) { const s = it && it.sock; if (!s || !s.length) return is0.apply(this, arguments); it.sock = null; try { return is0.apply(this, arguments); } finally { it.sock = s; } };

  /* ---------- 戰鬥掛點 ---------- */
  const near = (e, R2, n) => { const L = []; for (const o of G.E) if (o !== e && o.st !== 'dead' && o.hp > 0) { const d = Math.hypot(o.x - e.x, (o.y - e.y) * 1.4); if (d < R2) L.push([d, o]); } return L.sort((a, b) => a[0] - b[0]).slice(0, n).map(q => q[1]); };
  const FXP = { '燃': 'fxp_ember_leaf', '凍': 'fxp_ice_shard', '雷': 'fxp_rock_chip', '雷鳴': 'fxp_rock_chip', '映': 'fxp_talisman' };
  const pop = (e, v, col) => { G.NUMS.push({ x: e.x, y: e.y - HH() * SC.depth(e.y) * (e.ratio || 1) - 14, v, t: 0, col }); if (FXP[v] && G.ICO) G.ICO.burst(e, FXP[v], 4); };
  const heal = p => { if (H.hp <= 0) return; const v = Math.round(H.hpMax * p / 100); if (v > 0) H.hp = Math.min(H.hpMax, H.hp + v); };
  let kikS = 0, kikT = 0, dkT = 0, shield = 0, shT = 0, saveT = 0, tick = 0;
  let pgN = 0, pgCd = 0, tpHits = [], tpCd = 0, tpEnd = 0, tpNext = 0, spAct = null, spFast = 0, spCd = 0, spN = 0, spLast = 0, e6T = 0;
  const ELK = ['fire', 'wind', 'thunder', 'water', 'ice'];
  /* r3.512.0：共鳴 6 顆效果（破軍、疾風、屬性） */
  function reso6(e, big, crit) { const E = AG.E;
    if (E.pg6) { pgN = crit ? pgN + 1 : 0; if (pgN >= 5 && G.t >= pgCd) { pgN = 0; pgCd = G.t + 600 + 1800; if (G.BUFF) G.BUFF.add('critD', 100, 600); G.UI.toast('破軍共鳴：會心傷害 +100%（10 秒）'); SC.shake = Math.max(SC.shake || 0, 3); } }
    if (E.sp6) { spN = G.t - spLast < 120 ? spN + 1 : 1; spLast = G.t; if (spN >= 30 && G.t >= spCd) { spN = 0; spCd = G.t + 480 + 1800; spFast = G.t + 480; if (G.BUFF) { G.BUFF.add('aspd', 30, 480); G.BUFF.add('spd', 20, 480); } G.UI.toast('疾風共鳴：8 秒加速'); } }
    for (const k of ELK) if (E['e6_' + k]) { if (E6.go(e, big, k)) break; if (!E6.on() && big && G.t >= e6T) { e6T = G.t + 60; elBurst(e, k); } break; } }
  /* r3.603.0：屬性玉 6 顆追加攻擊（只算主角）。
   * 觸發：重擊必定；普攻 20%（觸發後冷卻 0.5 秒）；技能／招式／奧義／秘傳每次施放第一下必定。每個動作只判定一次。
   * 程度：小／中／大 70／25／5%，傷害 ×1／1.6／2.5、範圍 ×1／1.2／1.45。傷害＝倍率 × 主角攻擊 ×（1＋屬性攻擊%）。
   * 火：近戰前方燃燒 5 秒（形狀依武器）／遠程命中爆炸＋短燃燒；雷：近戰落雷 1／2／3 道／遠程連鎖 2～4 隻；
   * 冰：近戰前方冰原 4 秒（減速 40%、受傷 +15%）／遠程命中點小冰原；風：風刃 2／3／5 道穿透（遠程從命中點分裂）；水：近戰前方湧浪擊退／遠程命中水爆。
   * 地面效果每種同時最多 3 個，滿了只打一次傷害不留地面（避免特效堆積卡頓）。 */
  const E6 = (() => {
    const EL = () => G.YSK && G.YSK.ELFX, on = () => { const L = EL(); return !!(L && L.on && L.KIND && L.T); }, Kp = G.FN.hhAt;
    const LV = [1, 1.6, 2.5], SZ = [1, 1.2, 1.45], FLD = [], RN = () => G.RUNE; let cdN = 0;
    const roll = () => { const r = Math.random(); return r < 0.05 ? 2 : r < 0.3 ? 1 : 0; };
    const ok = o => o && o.st !== 'dead' && o.hp > 0 && !o.ally && !o.allyU && !o.prop && !o.bb_pass;
    const boss = o => o.boss || o.bb;
    function hit(o, m, k) { const E = AG.E; if (E.el) G.DZ.add(E.el / 100 * (G.FOES && G.FOES.elK ? G.FOES.elK(o, { [k]: 1 }) : 1)); G.damageOni(o, m, false, false, { rune: 1, mg: 1 }); }
    const inC = (o, C) => C.some(c => Math.hypot(o.x - c.x, (o.y - c.y) * 1.6) < c.R);
    const isR = () => /yumi|teppo/.test(G.WPN && G.WPN.curId ? G.WPN.curId() : '');
    /* 近戰形狀：d＝前方距離、R＝半徑、dy＝上下（身高倍） */
    const SH = { katana: [[1.1, 1.0, 0]], nodachi: [[1.3, 1.5, 0]], naginata: [[0.5, 1.05, -0.45], [1.3, 1.1, 0], [0.5, 1.05, 0.45]], yari: [[1.0, 0.65, 0], [2.1, 0.65, 0], [3.2, 0.65, 0]] };
    function shape(s) { const w = G.WPN.curId(), L = SH[w] || SH.katana, f = H.face || 1, k = Kp(H.y);
      return L.map(([d, R, dy]) => ({ x: H.x + f * d * s * k, y: H.y + dy * 0.6 * k, R: R * s * k })); }
    function field(kind, C, life, tk) { const n = FLD.filter(z => z.kind === kind && z.end > G.t).length; if (n >= 3) return false;
      const z = { kind, C, end: G.t + life }; FLD.push(z); while (FLD.length > 12) FLD.shift();
      G.VX.custom(() => {}, life + 1, 'o', { step: (q, tt) => { if (tt % 30 === 0) for (const o of G.E) if (ok(o) && inC(o, C)) tk(o); } }); return true; }
    const vis = (kind, C, life, P) => { const L = EL(); for (const c of C) L.KIND[kind](null, { p: P }, L.PAL[P], c.x, c.y, Kp(c.y), life, c.y, c.R / Kp(c.y) * 0.9); };
    function burstAt(x, y, R, m, k, fn) { for (const o of G.E) if (ok(o) && Math.hypot(o.x - x, (o.y - y) * 1.6) < R) { hit(o, m, k); fn && fn(o); } }
    /* ---- 火 ---- */
    function fire(e, lv, rg) { const m = LV[lv], s = SZ[lv], burn = o => { const r = RN(); if (r && r.burn) r.burn(o); };
      if (!rg) { const C = shape(s); if (field('fire', C, 300, o => hit(o, 0.2 * m, 'fire'))) vis('field', C, 300, 'fire'); else { for (const o of G.E) if (ok(o) && inC(o, C)) hit(o, 0.8 * m, 'fire'); vis('nova', C.slice(0, 1), 0, 'fire'); } return; }
      const tp = G.WPN.curId() === 'teppo', k = Kp(e.y), R = (tp ? 1.3 : 0.9) * s * k, L = EL();
      L.KIND.nova(null, { p: 'fire' }, L.PAL.fire, e.x, e.y, k, 0, e.y, R / k); burstAt(e.x, e.y, R * 1.2, 1.0 * m, 'fire', burn); if (lv) G.SC.shake = Math.max(G.SC.shake || 0, 3 + lv * 2);
      const C = [{ x: e.x, y: e.y, R: R * 0.9 }]; if (field('fire', C, 120, o => hit(o, 0.2 * m, 'fire'))) vis('field', C, 120, 'fire'); }
    /* ---- 雷 ---- */
    function thunder(e, lv, rg) { const m = LV[lv], L = EL(), P = L.PAL.thunder, st = o => { const r = RN(); if (r && r.shock) r.shock(o); if (!boss(o)) o.stun = Math.max(o.stun || 0, 18); };
      const strike = (o, i, R) => L.T.later(i * 5, () => { if (!ok(o)) return; const k = Kp(o.y); L.KIND.strike(null, {}, P, o.x, o.y, k, 0, o.y, R); hit(o, 0.9 * m, 'thunder'); st(o); });
      if (!rg) { const n = lv + 1, k0 = Kp(H.y), T = G.E.filter(o => ok(o) && Math.hypot(o.x - H.x, (o.y - H.y) * 1.4) < 4.5 * k0).sort((a, b) => Math.hypot(a.x - H.x, a.y - H.y) - Math.hypot(b.x - H.x, b.y - H.y)).slice(0, n);
        if (!T.length && e) T.push(e); T.forEach((o, i) => strike(o, i, 0.7 * SZ[lv])); return; }
      const n = lv + 2, seen = new Set([e]), T = [e]; let c = e;
      for (let i = 0; i < n; i++) { const k = Kp(c.y); let b = null, bd = 3.5 * k; for (const o of G.E) if (ok(o) && !seen.has(o)) { const d = Math.hypot(o.x - c.x, (o.y - c.y) * 1.4); if (d < bd) { bd = d; b = o; } } if (!b) break; seen.add(b); T.push(b); c = b; }
      T.forEach((o, i) => strike(o, i, 0.5 * SZ[lv])); }
    /* ---- 冰 ---- */
    function ice(e, lv, rg) { const m = LV[lv], s = SZ[lv], tk = o => { o.__iceT = G.t + 35; o.db = o.db || {}; o.db.slow = Math.max(o.db.slow || 0, 40); o.db.slowT = Math.max(o.db.slowT || 0, 35); const r = RN(); if (r && r.frost) r.frost(o); };
      const C = rg ? [{ x: e.x, y: e.y, R: 0.9 * s * Kp(e.y) }] : shape(s), life = rg ? 150 : 240;
      for (const o of G.E) if (ok(o) && inC(o, C)) hit(o, 0.6 * m, 'ice');
      if (field('ice', C, life, tk)) vis('pool', C, life, 'ice'); else vis('pool', C.slice(0, 1), 40, 'ice'); }
    /* ---- 風 ---- */
    function wind(e, lv, rg) { const n = [2, 3, 5][lv], m = [1, 1.2, 1.4][lv], f = H.face || 1, x0 = rg ? e.x : H.x + f * 0.3 * Kp(H.y), y0 = rg ? e.y : H.y, L = EL();
      for (let i = 0; i < n; i++) { const b = { dy: n === 1 ? 0 : (i / (n - 1) - 0.5) * 0.8, t: -i * 2, hit: new Set(rg ? [e] : []) }, sp = 0.26, D = 5;
        G.VX.custom((o, ctx) => { if (b.t < 0) return; const k = Kp(y0), x = x0 + f * b.t * sp * k, y = y0 + b.dy * k; L.prjAt('fan_blade', b, x, y - 0.55 * k, y, f * sp * k, 0, b.t, Math.round(D / sp) + 2, null); }, Math.round(D / sp) + 2 * n + 2, 'o',
          { step: () => { b.t++; if (b.t < 0) return; const k = Kp(y0), x = x0 + f * b.t * sp * k, y = y0 + b.dy * k; for (const o of G.E) if (ok(o) && !b.hit.has(o) && Math.abs(o.x - x) < 0.35 * k * (o.ratio || 1) && Math.abs(o.y - y) < 0.4 * k) { b.hit.add(o); hit(o, 0.5 * m, 'wind'); } } }); } }
    /* ---- 水 ---- */
    function water(e, lv, rg) { const m = LV[lv], s = SZ[lv], L = EL(), P = L.PAL.water, kb = (o, dir) => { if (!boss(o)) o.kb = dir * HH() * SC.depth(o.y) / 3 / (o.ratio || 1); };
      if (rg) { const k = Kp(e.y), R = 1.3 * s * k; L.T.part('WA8', e.x, e.y - 0.45 * R, 1.6 * R, { life: 520, col: P[0], mode: 'lighter', a: 0.85, grow: 0.15, fi: 0.05 }); L.T.part('WA8', e.x, e.y - 0.45 * R, 1.2 * R, { life: 420, col: P[1], mode: 'lighter', a: 0.9, fi: 0.05 });
        L.T.ring(e.x, e.y, k, R / k, P, 420); L.T.pt('water_drop', e.x, e.y, k, 10, { sp: 6, rx: R / k }); burstAt(e.x, e.y, R, 1.0 * m, 'water', o => kb(o, Math.sign(o.x - e.x) || H.face || 1)); return; }
      const f = H.face || 1, x0 = H.x + f * 0.4 * Kp(H.y), y0 = H.y, D = 3.5 * s, sp = 0.2, N = Math.round(D / sp), hs = new Set(), h = {}, nm = ['e6_wave', 'e6_wave2', 'e6_wave3'][lv];
      G.VX.custom((o, ctx) => { const k = Kp(y0), t = h.t || 0; L.prjAt(nm, h, x0 + f * t * sp * k, y0 - 0.1 * k, y0, f * sp * k, 0, t, N, null); }, N + 1, 'o',
        { step: () => { h.t = (h.t || 0) + 1; const k = Kp(y0), x = x0 + f * h.t * sp * k; for (const o of G.E) if (ok(o) && !hs.has(o) && Math.abs(o.x - x) < 0.5 * k * s * (o.ratio || 1) && Math.abs(o.y - y0) < 0.7 * k * s) { hs.add(o); hit(o, 1.0 * m, 'water'); kb(o, f); } } }); }
    const FN = { fire, thunder, ice, wind, water };
    /* 判定：每個動作只判一次；技能類第一下必定、重擊必定、普攻 20%（觸發後冷卻 30 格） */
    function go(e, big, k) { if (!on() || !e) return false; const A = H.act, kind = A && A.kind, rg = isR(); let yes = false;
      if (A && (kind === 'skill' || kind === 'ult')) { if (!A.__e6) yes = A.__e6 = 1; }
      else if (A && kind === 'atk') { if (big) { if (!A.__e6) yes = A.__e6 = 1; } else if (!A.__e6 && !A.__e6r && G.t >= cdN) { A.__e6r = 1; if (Math.random() < 0.2) { yes = A.__e6 = 1; cdN = G.t + 30; } } }
      else if (!A && rg) { if (big || (G.t >= cdN && Math.random() < 0.2)) { yes = true; cdN = G.t + 30; } }
      else return true;   /* 其他來源（道具、地面傷害）不觸發 */
      if (!yes) return true; try { FN[k](e, roll(), rg); } catch (x) { console.warn('e6', x); } return true; }
    return { go, on, FLD };
  })();
  /* r3.603.0：冰原內的敵人受傷 +15%（在 damageOni 掛鉤裡讀 __iceT） */
  const ELC = { fire: '255,120,60', wind: '120,230,180', thunder: '190,160,255', water: '90,160,240', ice: '170,225,255' };
  function elBurst(e0, k) { const x = e0.x, y = e0.y, R0 = HH() * SC.depth(y) * 1.6, RN = G.RUNE;
    try { G.VX.spark({ x, y, z: HH() * 0.4, n: 14, spd: 6, col: ELC[k] }); G.VX.s2('fx_dust', { x, y, k: 1.1, sy: 0.6, life: 20, a: 0.6 }); } catch (x2) {}
    for (const o of G.E) { if (o.st === 'dead' || o.hp <= 0 || o.ally || Math.hypot(o.x - x, (o.y - y) * 1.4) > R0) continue;
      G.damageOni(o, 1.5, false, false, { rune: 1, mg: 1 }); const big2 = o.boss || o.bb;
      if (k === 'fire' && RN && RN.burn) RN.burn(o); else if (k === 'ice' && RN && RN.frost) RN.frost(o); else if (k === 'thunder') { if (RN && RN.shock) RN.shock(o); if (!big2) o.stun = Math.max(o.stun || 0, 30); }
      else if (k === 'wind' && !big2 && G.KT && G.KT.lift) G.KT.lift(o, 0.8); else if (k === 'water' && !big2) o.kb = Math.sign(o.x - x || H.face) * HH() * SC.depth(o.y) / 3 / (o.ratio || 1); } }
  const dm0 = G.damageOni; G.damageOni = function (e, mult, big, fc, opt) {
    if (!e || e.st === 'dead' || (opt && opt.mg)) return dm0.apply(this, arguments);
    if (opt && opt.party) { const v = opt.party.id && PE[opt.party.id]; if (v) G.DZ.add(v / 100); return dm0.apply(this, arguments); }
    const E = AG.E; if (E.el) G.DZ.add(E.el / 100 * (G.FOES ? G.FOES.elK(e, AG.cnt) : 1)); if (E.kik && kikS && G.t < kikT) G.DZ.add(E.kik * kikS / 100); if (E.dk && G.t < dkT) G.DZ.add(E.dk / 100);
    if (E.vuln) G.DZ.vuln(E.vuln / 100); if (e.__iceT > G.t) G.DZ.vuln(0.15); if (E.frzV && e.stun > 0) G.DZ.vuln(E.frzV / 100);
    const s2 = e.st2 || {}, raw = !(opt && (opt.rune || opt.dot)) && !G._bleedTick;
    if (E.rai && s2.sk > 0) G.DZ.add(E.rai / 100); if (E.kit && (s2.bn > 0 || e.bleed > 0)) G.DZ.add(E.kit / 100);   /* r3.512.0：雷鳴／狐火＝對感電／燃燒中的敵人增傷 */
    if (raw) { for (const k of ELK) if (E['wel_' + k]) G.DZ.add(0.10 * (G.FOES && G.FOES.elK ? G.FOES.elK(e, { [k]: 1 }) : 1));   /* 4 顆：武器攻擊帶屬性 */
      if (big && tpNext && G.t < tpEnd) { tpNext = 0; G.DZ.add(1.5); } }
    const n0 = G.NUMS.length, hp0 = e.hp;
    const r = dm0.apply(this, arguments); if (opt && (opt.rune || opt.dot)) return r;
    if (raw && e.hp < hp0) try { reso6(e, big, G.NUMS.length > n0 && G.NUMS[G.NUMS.length - 1] && G.NUMS[G.NUMS.length - 1].crit); } catch (x) { console.warn('reso6', x); }
    try { if (E.burn && Math.random() < E.burn / 100 && G.PROC('mgBurn', 180, e)) { e.bleed = Math.max(e.bleed || 0, 180); pop(e, '燃', '#ff8a50'); }
      if (E.frz && e.hp > 0 && !e.bb && !e.boss && Math.random() < E.frz / 100 && G.PROC('mgFrz', 240, e)) { e.stun = Math.max(e.stun || 0, 36); pop(e, '凍', '#9fe0ff'); }
      if (E.thun && Math.random() < 0.12 && G.PROC('mgThun', 90)) for (const o of near(e, HH() * 3, E.thun2 ? 2 : 1)) { G.damageOni(o, E.thun / 100, false, false, { mg: 1 }); pop(o, '雷', '#c8b0ff'); }
      if (E.holy && G.PROC('mgHoly', 60)) heal(E.holy);
    } catch (x) {}
    return r; };
  const k0 = R.onKill; R.onKill = function (e) { const r = k0.apply(this, arguments); try { const E = AG.E;
      if (E.kik) { kikS = G.t < kikT ? Math.min(5, kikS + 1) : 1; kikT = G.t + 300; } if ((E.kik || E.dk) && e && G.ICO) G.ICO.burst(e, 'fxp_petal_spider', 5); if (E.dk) dkT = G.t + 180; if (E.killHeal) heal(E.killHeal);
      if (e && !e.boss && !e.bb && !e.train && !(G.KASSEN && G.KASSEN.on)) { const ch = (e.elite ? 0.10 : 0.025) * (1 + (E.gemDrop || 0) / 100); if (Math.random() < ch) drop(rollGem(e.lv || rd().lv, { elite: !!e.elite })); } } catch (x) { console.warn('maga kill', x); } return r; };
  const hh0 = G.hurtHero; G.hurtHero = function (atk, srcX) { const E = AG.E, hp0 = H.hp; if (E.fuk && H.hp < H.hpMax * 0.35) atk *= 1 - Math.min(60, E.fuk) / 100;
    if (E.tp4 && H.act && (H.act.kind === 'skill' || H.act.kind === 'atk') && G.BUFF && !(G.E || []).some(o => (o.boss || o.bb) && o.st !== 'dead' && Math.abs(o.x - srcX) < HH() * 2.5)) G.BUFF.add('armor', 1, 2);   /* 鐵壁 4：小怪打不斷出手 */
    const r = hh0.call(this, atk, srcX); if (!r || H.hp >= hp0) return r;
    if (E.tp6) { tpHits = tpHits.filter(t => G.t - t < 180); tpHits.push(G.t); if (tpHits.length >= 5 && G.t >= tpCd) { tpHits = []; tpCd = G.t + 1800 + 480; tpEnd = G.t + 480; tpNext = 1; if (G.BUFF) G.BUFF.add('dr', 30, 480); G.UI.toast('鐵壁共鳴：減傷 +30%，下一次重擊 +150%'); } }
    if (shield > 0) { const a = Math.min(shield, hp0 - H.hp); H.hp += a; shield -= a; }
    if (H.hp <= 0 && E.save && G.t > saveT) { H.hp = 1; saveT = G.t + 7200; G.UI.toast('血脈共鳴：撐住了！'); if (E.kt6 && G.BUFF) G.BUFF.add('ls', Math.max(2, ((R.S && R.S.ls) || 0) * 2), 300); }
    if (E.kag && Math.random() < 0.2) { const o = near({ x: H.x, y: H.y }, HH() * 2.5, 1)[0]; if (o) { G.damageOni(o, E.kag / 100, false, false, { mg: 1 }); pop(o, '映', '#e8f0ff'); } }
    return r; };
  const hs0 = G.heroStep; G.heroStep = function () { const r = hs0.apply(this, arguments); const E = AG.E;
    if (E.sp4 && H.act && H.act !== spAct && (H.act.kind === 'dodge' || H.act.kind === 'dash')) { spAct = H.act; if (G.BUFF) G.BUFF.add('aspd', 20, 120); }
    if (spFast > G.t) for (const k in H.cd) if (H.cd[k] > 0) H.cd[k]--;   /* 疾風 6：冷卻加倍流速 */
    if (++tick % 60 === 0 && (E.regen || E.yor)) { const fight = G.E.some(e => e.st !== 'dead' && e.hp > 0);
      if (E.regen && fight && tick % 300 === 0) heal(E.regen);
      if (E.yor && (shT += 60) >= 1200) { shT = 0; shield = Math.round(H.hpMax * E.yor / 100); } }
    return r; };

  /* ---------- 頭目掉落、穿玉錐 ---------- */
  if (G.BOSS) { const oe0 = G.BOSS.onEnd; G.BOSS.onEnd = function (enc) { const r = oe0 && oe0.apply(this, arguments); try { bossDrop(enc); } catch (x) { console.warn('maga boss', x); } return r; }; }
  function bossDrop(enc) { if (!enc || (G.KASSEN && (G.KASSEN.c || G.KASSEN.on))) return; const id = enc.id || '', hid = /^h_/.test(id), i = di(), m = data();
    const g = rollGem(Math.max(rd().lv, enc.lv || 1), { boss: 1 }), q = INS.find(x => id.indexOf(x[0]) === 0);
    if ((q || hid) && Math.random() < INSRATE[i] * (hid ? 1.5 : 1)) g.m = q ? q[0] : pick(INS)[0];
    drop(g);
    if (hid) { m.pity = (m.pity || 0) + 1; if (m.pity >= 15 || Math.random() < AWLRATE[i]) { m.pity = 0; m.it.awl = (m.it.awl || 0) + 1; G.UI.banner('穿玉錐', '裝備可多開 1 孔'); } dirty(); } }

  /* ---------- 精煉與製作 ---------- */
  const ITEMS = { whet: ['玉砥石', '淬鍊用'], marrow: ['玉髓', '升品用'], fuse: ['合玉符', '4 階以上合成用'], wash: ['洗玉水', '重洗詞綴'], guard: ['護玉符', '淬鍊失敗不掉級'], incense: ['純化香', '重抽品相（只升不降）'], seal: ['轉銘印', '轉移玉銘'], awl: ['穿玉錐', '裝備多開 1 孔'] };
  const RECIPE = { awl: { dust: 60, dm: { mugen: 2 }, g: 5000 }, whet: { dust: 6, m: { iron: 2 }, g: 100 }, marrow: { dust: 25, m: { jade: 4 }, g: 400 }, fuse: { dust: 10, m: { bone: 3 }, g: 200 }, wash: { dust: 12, m: { cloth: 3 }, g: 200 },
    guard: { dust: 18, y: 1, g: 0 }, incense: { dust: 14, m: { ember: 3 }, g: 300 }, seal: { dust: 40, y: 3, g: 800 } };
  const have = k => data().it[k] || 0, use = (k, n) => { data().it[k] -= n; };
  const EC = () => G.ECON, dmN = (r, n) => { const o = {}; for (const k in r.dm || {}) o[k] = r.dm[k] * n; return o; };   // r3.106.0：難度素材（134_econ）
  const rcOk = (r, n) => { const d = rd(), m = data(); return m.dust >= r.dust * n && Object.keys(r.m || {}).every(k => (d.mats[k] || 0) >= r.m[k] * n) && (!r.dm || (EC() && EC().dmOk(dmN(r, n)))) && (d.yg || 0) >= (r.y || 0) * n && d.gold >= (r.g || 0) * n; };
  function make(k, n) { const r = RECIPE[k]; if (!rcOk(r, n)) return G.UI.toast('材料不夠'); const d = rd(), m = data(); m.dust -= r.dust * n; if (r.dm) EC().dmPay(dmN(r, n)); for (const q in r.m || {}) d.mats[q] -= r.m[q] * n; d.yg = (d.yg || 0) - (r.y || 0) * n; d.gold -= (r.g || 0) * n;
    m.it[k] = (m.it[k] || 0) + n; dirty(); G.UI.toast('製作 ' + ITEMS[k][0] + ' ×' + n); }
  const TR = [1, 1, 0.85, 0.65, 0.45];   // 淬鍊成功率（升到 1～5 級）
  const OPS = {
    temper: { n: '淬鍊', d: g => '全部數值 +6%（目前 +' + (g.lv || 0) + '／5）', c: g => Object.assign({ whet: (g.lv || 0) + 1, g: 300 * g.t * ((g.lv || 0) + 1) }, EC() ? EC().gemDM(g, 'temper') : {}), ok: g => (g.lv || 0) < 5, rate: g => TR[g.lv || 0],
      run(g) { const L = g.lv || 0; if (Math.random() < TR[L]) { g.lv = L + 1; return '淬鍊成功 +' + g.lv; } if (L >= 3) { if (have('guard') > 0) { use('guard', 1); return '淬鍊失敗（護玉符保住等級）'; } g.lv = L - 1; return '淬鍊失敗，掉到 +' + g.lv; } return '淬鍊失敗'; } },
    rank: { n: '升品', d: g => g.q < 5 ? R.QUAL[g.q].n + ' → ' + R.QUAL[g.q + 1].n + '（全部數值 ×' + (QK[g.q + 1] / QK[g.q]).toFixed(2) + '）' : '已是神話', c: g => Object.assign({ marrow: g.q + 2, g: 1000 * g.t }, EC() ? EC().gemDM(g, 'rank') : {}), ok: g => g.q < 5,
      run(g) { g.q++; return '升品：' + R.QUAL[g.q].n; } },
    wash: { n: '洗詞綴', d: g => '詞綴種類與數值重抽（' + nA(g) + ' 條）', c: () => ({ wash: 2, g: 1500 }), ok: g => nA(g) > 0, run(g) { g.a = rollAff(g, nA(g)); return '詞綴已重洗'; } },
    pure: { n: '純化品相', d: g => '品相 ' + g.f + '% → 重抽 75～125%，只升不降', c: () => ({ incense: 2, g: 2000 }), ok: g => g.f < 125, run(g) { const f = g.f; g.f = Math.max(g.f, Math.round(rnd(75, 125))); return g.f > f ? '品相提升到 ' + g.f + '%' : '品相沒有變化'; } },
    fuse: { n: '合成', d: g => { const n = mates(g).length; return '再用 2 顆同種同階（玉匣有 ' + n + ' 顆）→ ' + TN[Math.min(9, g.t + 1)] + '階' + (g.t >= mergeCap() ? '（上限 ' + mergeCap() + ' 階，通關更高難度開放）' : ''); },
      c: g => Object.assign(g.t >= 4 ? { fuse: 1, g: 600 * g.t } : { g: 600 * g.t }, EC() ? EC().gemDM(g, 'fuse') : {}), ok: g => mates(g).length >= 2 && g.t < mergeCap(),
      run(g) { const L = mates(g).sort((a, b) => a.q - b.q || a.f - b.f).slice(0, 2); for (const x of L) { take(x); if (x.q > g.q) g.q = x.q; if (x.f > g.f) g.f = x.f; if (!g.m && x.m) g.m = x.m; } g.t++; return '合成成功：' + TN[g.t] + '階'; } },
    seal: { n: '轉銘', d: g => { const s = S().src; return s ? '把「' + INSB[s.m][2] + '」從 ' + gName(s) + ' 轉到這顆' + (g.m ? '（覆蓋原本的 ' + INSB[g.m][2] + '）' : '') : (g.m ? '這顆已有玉銘；' : '') + '玉匣沒有可轉的玉銘'; },
      c: () => ({ seal: 1, g: 500 }), ok: g => !!S().src && S().src !== g, run(g) { const s = S().src; g.m = s.m; s.m = null; S().src = null; return '玉銘已轉移'; } } };
  const mates = g => data().inv.filter(x => x !== g && x.k === g.k && x.t === g.t && !x.lk);
  const isDM = k => k.startsWith('dm:'), hv = k => isDM(k) ? EC().have(k) : k === 'dust' ? data().dust : k === 'yg' ? (rd().yg || 0) : have(k);   /* r3.608.0：刻印用玉屑／妖玉 */
  const opPay = c => { for (const k in c) if (k === 'g' ? rd().gold < c.g : hv(k) < c[k]) return false; for (const k in c) if (k === 'g') rd().gold -= c.g; else if (isDM(k)) EC().dmPay({ [k]: c[k] }); else if (k === 'dust') data().dust -= c[k]; else if (k === 'yg') rd().yg -= c[k]; else use(k, c[k]); return true; };
  /* r3.608.0：刻印——換掉或補上屬性印（派系、數值不變；福系不能刻） */
  for (const q in OPS) { const ok0 = OPS[q].ok; OPS[q].ok = g => !SPX(g) && (ok0 ? ok0(g) : true); }   /* r3.776.0：器魂勾玉只能用鎮妖塔代幣升級 */
  const noSeal = g => SPX(g) || g.k === 'fuku' || g.k === 'seicho';
  const ENG = { rnd: { n: '隨機刻印', c: () => ({ dust: 30, g: 2000 }), d: g => g.el ? '從另外 4 種屬性隨機換一個' : '隨機刻上 5 種屬性之一' }, pick: { n: '指定刻印', c: () => ({ yg: 5, g: 5000 }), d: () => '選一個屬性直接刻上' } };
  function engrave(id, g, el) { if (!g || noSeal(g)) return; if (id === 'pick' && (!el || el === g.el)) return G.UI.toast('先選一個屬性'); if (!opPay(ENG[id].c())) return G.UI.toast('道具或錢不夠');
    g.el = id === 'pick' ? el : pick(ELS.filter(k => k !== g.el)); S().pe = null; G.UI.toast('刻上〔' + K[g.el][1] + '〕印'); R.recalc(); dirty(); }
  function runOp(id, g) { const o = OPS[id]; if (!o.ok(g)) return; if (!opPay(o.c(g))) return G.UI.toast('道具或錢不夠'); G.UI.toast(o.run(g)); R.recalc(); dirty(); }
  function smashQ(q) { const m = data(); let n = 0, c = 0; m.inv = m.inv.filter(g => { if (g.q <= q && !g.lk && !g.m && K[g.k][0] !== 'h') { n += dustOf(g); c++; return false; } return true; }); m.dust += n; dirty(); G.UI.toast(c ? '分解 ' + c + ' 顆：玉屑 +' + n : '沒有可分解的'); }

  /* ---------- 小雪（神社） ---------- */
  const canOpen = () => { const f = G.SAVE.data.flags || {}; return !!(f.gameClear || f.everClear || (G.HUB && G.HUB.done && G.HUB.done(8)) || (G.CHEAT && G.CHEAT.on && G.CHEAT.on.unlock)); };
  function purify() { const m = data(); let n = 0; while (m.un.length && m.inv.length < CAP) { m.inv.push(m.un.shift()); n++; } dirty(); return n; }
  const sc0 = F.shrineCh.bind(F); F.shrineCh = function () { const L = sc0.apply(this, arguments) || [], m = data();
    void m; return L; };   /* r3.277.0：小雪不處理勾玉 */
  /* ---------- r3.277.0：砂狐的研究（支線 sg_research）----------
   * 身上有未淨化勾玉、靠近砂狐時他會叫住你（只叫一次）→ 答應＝接下支線；之後在珍品屋「勾玉研究」分頁交出未淨化勾玉，累計 100 顆完成。
   * 完成：勾玉解封（m.on＝1），剩下的未淨化勾玉一起醒過來。已經解封的存檔不出現。 */
  const RN = 100;
  const rs = () => (data().rs = data().rs || { q: 0, n: 0, call: 0 });
  const QID = 'sg_research';
  (function hkQ() { const Q = G.QST; if (!Q || !Q.add) return G.WAIT(hkQ, 80); if (Q.by[QID]) return;
    const st0 = { t: 'fn', map: '__sg', run: () => {}, aim: () => ({ map: 'hub_city', who: '砂狐' }) }; Object.defineProperty(st0, 'text', { get: () => '把未淨化勾玉交給珍品屋的砂狐　' + Math.min(RN, rs().n) + '／' + RN });
    Q.add({ id: QID, noAuto: 1, title: '砂狐的研究', desc: '砂狐說，被封住的勾玉裡，力量只是睡著了。', need: () => false, steps: [st0] }); })();
  function accept() { const r = rs(); r.q = 1; dirty(); const Q = G.QST; if (Q && Q.start) Q.start(QID); }
  const ASK = () => [...G.LN('129_magatama.1'),
    { choice: [{ label: '交給你', then: [{ do: accept }, ...G.LN('129_magatama.2')] }, { label: '下次吧', then: G.LN('129_magatama.3') }] }];
  function done() { const m = data(), r = rs(); if (m.on) return; r.q = 2; m.on = 1; R.recalc(); dirty(); const Q = G.QST; if (Q && Q.next && Q.active && Q.active(QID)) Q.next(QID);
    G.MENU.close(); G.STORY.later(2, () => G.DLG.start(G.LN('129_magatama.4'), () => G.UI.banner('勾玉', '砂狐可以鑑定未淨化勾玉了'))); }
  function hand() { const m = data(), r = rs(), k = Math.min(m.un.length, RN - r.n); if (k <= 0) return; m.un.splice(0, k); r.n += k; dirty(); if (r.n >= RN) done(); else G.UI.toast('交給砂狐 ' + k + ' 顆'); }
  /* 經過砂狐身邊：他會叫住你（身上有未淨化勾玉、還沒解封、還沒叫過） */
  (function hkN() { if (!G.NPCLIFE || !G.NPCLIFE.step || !G.AMB) return G.WAIT(hkN, 80); const l0 = G.NPCLIFE.step; let tk = 0;
    G.NPCLIFE.step = function () { const r0 = l0.apply(this, arguments); if (++tk % 15) return r0; try { const m = data(), r = rs();
        if (m.on || r.call || r.q || !m.un.length || G.mode !== 'play' || G.DLG.active() || G.MENU.open || G.STORY.cut || G.SC.trans) return r0;
        const n = G.AMB.list.find(q => q.name === '砂狐' || q.pid === 'sagitsune');   /* 認人不認圖：路上的行商長得像他，也不是他 */ if (!n || Math.hypot(G.H.x - n.x, (G.H.y - n.y) * 1.4) > 170) return r0;
        r.call = 1; dirty(); n.face = G.H.x < n.x ? -1 : 1; G.DLG.start(ASK()); } catch (e) {} return r0; }; })();
  (function hkS() { const SH = G.SHOP; if (!SH || !SH.type) return G.WAIT(hkS, 80);
    const XT = () => data().on ? ['鑑定', '精煉', '刻印', '製作'] : ['勾玉研究'];   /* r3.608.0：+刻印 */   /* r3.286.0：解封後砂狐負責鑑定、精煉、製作、分解 */
    const xt0 = SH.xtabs; SH.xtabs = ty => { const L = xt0 ? xt0(ty).slice() : []; if (ty === 'curio') for (const t of XT()) if (!L.includes(t)) L.push(t); return L; };
  })();
  /* 鑑定：未淨化勾玉 → 勾玉（詞綴在撿到時已經決定）；分解也在這裡 */
  function reveal(n) { const m = data(); let k = 0; while (k < n && m.un.length && m.inv.length < CAP) { const g = m.un.shift(); m.inv.push(g); k++; } dirty(); R.recalc();
    if (!k) return G.UI.toast(m.un.length ? '玉匣滿了（' + CAP + '），先分解一些' : '沒有未淨化勾玉');
    const L = m.inv.slice(-k), best = L.reduce((a, b) => (b.q > a.q || (b.q === a.q && b.t > a.t)) ? b : a, L[0]);
    G.UI.toast('鑑定 ' + k + ' 顆・最好的：' + gName(best) + '（' + TN[best.t] + '階・' + R.QUAL[best.q].n + '）' + (best.m ? '・玉銘' : '')); }
  /* ==================== 介面 ==================== */
  /* 可捲動區＋右側捲動條 */
  const shade = (c, k) => { const n = parseInt(c.slice(1), 16), f = v => Math.round(v * (k || 0.42)); return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`; };
  function mag(cx, cy, r, col, hi, dim) { const hx = cx - 0.12 * r, hy = cy - 0.24 * r, hr = 0.58 * r; ctx.save(); if (dim) ctx.globalAlpha = 0.55;
    ctx.beginPath(); ctx.arc(hx, hy, hr, 0, Math.PI * 0.7, true); ctx.quadraticCurveTo(hx - 0.25 * r, hy + 1.3 * r, hx + 0.85 * r, hy + 1.08 * r); ctx.quadraticCurveTo(hx + 0.5 * r, hy + 0.6 * r, hx + hr, hy); ctx.closePath();
    const gr = ctx.createRadialGradient(hx - hr * 0.35, hy - hr * 0.45, hr * 0.08, hx, hy + r * 0.25, r * 1.25); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.2, col); gr.addColorStop(1, shade(col)); ctx.fillStyle = gr; ctx.fill();
    ctx.lineWidth = hi ? 1.6 : 1; ctx.strokeStyle = hi ? '#f3c44a' : 'rgba(0,0,0,.5)'; ctx.stroke();
    ctx.beginPath(); ctx.arc(hx + hr * 0.08, hy - hr * 0.02, hr * 0.27, 0, 6.283); ctx.fillStyle = 'rgba(12,8,10,.6)'; ctx.fill(); ctx.restore(); }
  const S = () => M.sel.mg || (M.sel.mg = { tab: 0, f: 0, so: 0, sel: null, sk: null, pt: null, ps: null, src: null, inc: 1 });
  const FL = ['全部', '基礎', '有印', '秘法', '有銘'], SO = ['品階', '品質', '種類'];
  function filt(L, f) { return f === 1 ? L.filter(g => K[g.k][0] === 'b') : f === 2 ? L.filter(g => g.el) : f === 3 ? L.filter(g => K[g.k][0] === 'h') : f === 4 ? L.filter(g => g.m) : L; }
  function sorted(L, so) { const ki = g => KS.indexOf(g.k); return L.slice().sort(so === 0 ? (a, b) => b.t - a.t || b.q - a.q || ki(a) - ki(b) : so === 1 ? (a, b) => b.q - a.q || b.t - a.t || ki(a) - ki(b) : (a, b) => ki(a) - ki(b) || b.t - a.t || b.q - a.q); }
  /* 勾玉格：回傳實際高度 */
  /* 費用／按鈕列 */
  const locTxt = l => !l ? '' : l.w === 'inv' ? '在玉匣' : l.w === 'eq' ? (l.on ? '鑲在 ' + R.SLOTN[R.TPL[l.it.t].slot] + '：' : '鑲在背包裝備：') + R.name(l.it) : '夥伴 ' + PY.DEF[l.id].name + ' 第 ' + (l.i + 1) + ' 孔';

  /* 詳情（共用）：回傳內容高度 */

  /* 身上裝備的孔 */
  /* 玉匣 */

  /* 共鳴（也給角色頁用） */
  /* 玉銘（也給角色頁用） */
  /* 夥伴 */
  /* 未解封 */
  /* 頁面 */
  /* ---------- r3.606.0：鑲嵌頁（橫向三欄）：① 選裝備 → ② 選孔 → ③ 選勾玉；上方派系／屬性共鳴印章 ---------- */
  const FAC = ['pogun', 'teppeki', 'shippu', 'ketsu', 'fuku'], FGL = { pogun: '軍', teppeki: '壁', shippu: '風', ketsu: '血', fuku: '福' };
  const facG = g => GOF[g.k] && !GRP[GOF[g.k]].el ? GOF[g.k] : null;
  function elIco(el, cx, cy, sz) { if (!G.ICO) return false; if (el === 'water') { ctx.save(); ctx.filter = 'hue-rotate(25deg) saturate(1.6) brightness(.85)'; const r = G.ICO.drawC('ico_el_ice', cx, cy, sz); ctx.restore(); return r; } return G.ICO.drawC('ico_el_' + el, cx, cy, sz); }
  function mtTargets() { const d = rd(); return R.SLOT.map(sl => ({ k: 'eq', sl, it: d.eq[sl] })).filter(o => o.it).concat(pIds().map(id => ({ k: 'pt', id }))); }
  function mtSocks(tg) { if (tg.k === 'eq') { const it = tg.it, n = (it.sock || []).length, hol = F.holes(it), L = []; for (let i = 0; i < Math.max(n, hol); i++) L.push(i < n ? { st: 'open', g: it.sock[i] } : { st: 'drill' }); if (Math.max(n, hol) < 6) L.push({ st: 'awl' }); return L; }
    const P = pGems(tg.id), ns = pSlots(tg.id); return [0, 1, 2, 3].map(i => i < ns ? { st: 'open', g: P[i] } : { st: 'plv', lv: i === 2 ? 30 : 60 }); }
  /* r3.644.0：和紙介面會把顏色自動深淺反轉；鑲嵌頁的卡片底色改直接給和紙色（原本淺色底被反成灰黑，看起來像不能用、選到的反而最暗） */
  const TABS = ['鑲嵌', '玉匣', '共鳴', '玉銘'];   /* r3.606.0：新鑲嵌頁放第一；夥伴也在鑲嵌頁裡選 */   /* r3.286.0：精煉、製作、分解搬到砂狐（珍品屋）；選單只留鑲嵌與查看 */
  if (M.GROUPS) { const g = M.GROUPS.find(q => q[0] === '裝備'); if (g && !g[1].some(q => q[1] === '勾玉')) g[1].push(['勾玉', '勾玉']); }
  /* 角色 › 狀態：共鳴、玉銘分頁（124_statui） */
  /* r3.275.0：共鳴、玉銘只留在 裝備›勾玉（狀態頁不再重複）；分頁改頂列下拉 */
  if (M.OPTS) { const OP = { list: () => TABS.map(t => [t, '#e3c27a']), get: () => S().tab || 0, set: j => { S().tab = j; } }; Object.defineProperty(M.OPTS, '勾玉', { configurable: true, enumerable: true, get: () => (data().on ? OP : null) }); }
  /* 鍛冶舖：鑲嵌勾玉彈窗 */
  Object.assign(MG(), { data, compute, give, rollGem, gStats, gName, gMain, locate, sockIn, sockOut, pIn, pStats, purify, canOpen,
    X: { TN, GOF, FAC, FGL, ELS, SN, SPK, PALLOW, CAP, FL, SO, INSB, BUD, nA, affV, unit, fmt, insTxt, fxTxt, fateL, dustOf, take, canItem, useAwl, unCost, mtTargets, mtSocks, facG, sorted, filt, elIco, mag, locTxt, S, ITEMS, RECIPE, OPS, ENG, RN, have, hv, isDM, rcOk, make, runOp, engrave, noSeal, smashQ, reveal, accept, hand, rs, locate, pIds, pGems },   /* r3.827.0：X 給水墨勾玉頁（446）共用 */ AG: () => AG, K, HI, SPX, heroItems, INS, RS, GRP, MCAP,
    glyph: g => (g && K[g.k] ? K[g.k][1][0] : '玉'),
    sumGem() { const o = {}; for (const k in AG.st) o[k] = { nm: SN[k] + (unit(k) && SN[k].indexOf('%') < 0 ? '（%）' : ''), v: AG.st[k], n: '' }; return o; } });
  function MG() { return G.MAGA || (G.MAGA = {}); }
  /* 裝備被賣出／分解／移轉消耗時，鑲在上面的勾玉退回玉匣（存檔前、選單畫面、每格檢查；只有存檔標記變動後才做） */
  let HOLD = [], pend = 1;
  function rescue() { pend = 0; const D = G.SAVE.data; if (!D || !D.rpg || !D.rpg.mg) return; const d = D.rpg, S2 = new Set(); R.SLOT.forEach(s => d.eq[s] && S2.add(d.eq[s])); (d.bag || []).forEach(i => S2.add(i));
    for (const id in d.comp || {}) for (const s in (d.comp[id].eq || {})) if (d.comp[id].eq[s]) S2.add(d.comp[id].eq[s]);
    let n = 0; for (const it of HOLD) if (!S2.has(it)) { (it.sock || []).forEach((g, i) => { if (g && typeof g === 'object') { putBack(g); it.sock[i] = null; n++; } }); }
    HOLD = []; for (const it of S2) if (it.sock && it.sock.some(Boolean)) HOLD.push(it);
    if (n) { G.UI.toast('裝備離開了，' + n + ' 顆勾玉已退回玉匣'); G.SAVE.dirty = true; } }
  const md0 = G.SAVE.markDirty; G.SAVE.markDirty = function () { pend = 1; return md0.apply(this, arguments); };
  const fl0 = G.SAVE.flush; G.SAVE.flush = function () { if (pend) try { rescue(); } catch (x) {} return fl0.apply(this, arguments); };
  for (const f of ['load', 'newGame']) { const o = G.SAVE[f]; G.SAVE[f] = function () { HOLD = []; pend = 1; return o.apply(this, arguments); }; }
  const hs1 = G.heroStep; G.heroStep = function () { if (pend) try { rescue(); } catch (x) {} return hs1.apply(this, arguments); };
  const dr0 = M.draw; M.draw = function () { if (pend) try { rescue(); } catch (x) {} return dr0.apply(this, arguments); };
  /* 讀檔後轉換一次 */
  const in0 = R.init.bind(R); R.init = function () { const r = in0.apply(this, arguments); try { data(); R.recalc(); } catch (x) { console.warn('maga init', x); } return r; };
}));

/* ■ 352_sz_gear
 * 說明    : 一、取得：只能用鎮妖塔代幣換（351 守塔老兵）。器冢打贏第 N 層＝開放第 N 件神器；混鐵棍＝打倒牛魔王、墮天大劍＝打倒撒旦。
 *              購買 30 枚；升一階＝目前品階 ×6 枚；品階 1～5，器冢 10 層全破後開放到 9。
 *           二、品階：每階主數值 +12%；3 階數值質變；5 階專屬功能；9 階終極質變。
 *           三、勾玉系統（129）：K[k]＝['h', 名, 色, , , 'sz', 完整名稱, 限定武器]、HI[k]＝[0, 0, 簡述, 說明, 分行說明]；不掉落、不能精煉／合成／刻印。
 *           四、特效全部用現有特效：ELFX（stone_crack、stomp_wave、holy_*、weight、wail…）與 fx_common（skill_light_pillar_b、skill_light_glyph_a）。
 *           五、「重擊」＝主角自己的重擊命中（同一下打到多隻只算一次）。
 * 存檔    : 勾玉本體在 rpg.mg（129）；解鎖看 qz_floor／qz_clear／nm_clear／sa_clear，不另存旗標。
 * 依賴    : 129_magatama（MAGA.K／HI／heroItems／data／give）、205_yskill（YSK.ELFX）、03_actors（damageOni／hurtHero／spawnFx／DZ）、
 *           07_rpg（recalc／onKill／S）、15_skill（BUFF）、16_growth（apply／onDodge）、88_rune（burn）、351（鎮妖塔兌換）
 */
G.MOD(3180, '352_sz_gear', (function boot() {
  'use strict';
  const MG = G.MAGA, YS = G.YSK;
  if (!MG || !MG.K || !MG.HI || !MG.heroItems || !MG.data || !G.RPG || !G.RPG.onKill || !G.GROW || !G.GROW.apply || !YS || !YS.ELFX || !G.damageOni || !G.hurtHero) return G.WAIT(boot, 80);
  const R = G.RPG, H = G.H, SC = G.SC, K = MG.K, HI = MG.HI, GR = G.GROW, F = G.FN.flags;
  const fx = (n, x, y, life, face) => { try { YS.ELFX.go({ x, y, face: face || H.face || 1 }, n, x, y, { g: 1 }, life || 40); } catch (e) {} };
  const spr = (n, x, y, s) => { try { G.spawnFx(n, 0, x, y, H.face || 1, (s || 1) * SC.depth(y)); } catch (e) {} };
  const alive = e => e && e.st !== 'dead' && e.hp > 0 && !e.ally;
  const HK = () => G.HERO_H * SC.depth(H.y), isBoss = e => !!(e && (e.boss || e.bb));
  const near = (x, y, r) => G.E.filter(e => alive(e) && Math.hypot(e.x - x, (e.y - y) * 1.6) < r);
  const later = (f, fn) => { f = Math.max(1, Math.round(f)); if (G.STORY && G.STORY.later) G.STORY.later(f, fn); else setTimeout(fn, f * 17); };   /* r3.779.0：0 格的計時永遠不會觸發（06 的計時器是先減再比 0），至少 1 格 */
  const ST = {}, st = (k, v) => { const o = ST[k] || (ST[k] = { n: 0, v: 0 }); o.n++; o.v += v || 0; };   /* 測試用：觸發次數／總量 */
  const hit = (e, m, big, key) => { if (!alive(e)) return 0; const h0 = e.hp; G.damageOni(e, m, !!big, false, { rune: 1 }); const d = Math.max(0, h0 - Math.max(0, e.hp)); if (key) st(key, d); return d; };
  const kbAway = (e, ox, v) => { const dir = Math.sign(e.x - ox) || H.face || 1; e.kb = dir * (isBoss(e) ? Math.min(v, 6) : v) / (e.ratio || 1); };
  const launch = (e, n) => { if (isBoss(e)) return; e.air = Math.max(e.air || 0, n); e.stun = Math.max(e.stun || 0, n); };
  const vuln = (e, v, t) => { e.db = e.db || {}; e.db.vuln = Math.max(e.db.vuln || 0, v); e.db.vulnT = Math.max(e.db.vulnT || 0, t); };
  const defDown = (e, v, t) => { e.db = e.db || {}; e.db.def = Math.max(e.db.def || 0, v); e.db.defT = Math.max(e.db.defT || 0, t); };
  const heal = p => { if (H.hp <= 0) return 0; const a = Math.min(H.hpMax - H.hp, Math.ceil(H.hpMax * p)); if (a > 0) H.hp += a; return a; };
  const inFight = () => G.E.some(e => alive(e) && Math.abs(e.x - H.x) < 900);
  const mul = t => 1 + 0.12 * (Math.min(9, t) - 1);
  const cd = {}, ready = (k, s) => { if ((cd[k] || 0) > G.t) return false; cd[k] = G.t + Math.round(s * 60); return true; };

  /* ---------- 一、十二顆：名稱、顏色、限定武器、招式名、[基礎說明(t), 3 階, 5 階專屬, 9 階] ---------- */
  const P = v => Math.round(v) + '%';
  const D = {
    sz_xuanyuan: ['軒轅劍・器魂', '#e8c050', null, '劍氣波',
      t => '每 ' + (t >= 9 ? 4 : 5) + ' 次重擊：劍氣沿地面往前爆裂，擊退 ' + P(300 * mul(t)), '爆點 5 → 7，打得更遠', '斬業：被劍氣打中的敵人 5 秒內受傷 +20%', '一次放三道扇形劍氣；改成每 4 次重擊'],
    sz_pangu: ['盤古斧・器魂', '#8a8f98', null, '開天',
      t => '每 5 次重擊：身邊大範圍地裂炸開，擊飛 ' + P(400 * mul(t)), '範圍 +30%', '破甲：被打中的敵人防禦 −30%（6 秒）', '地裂留 4 秒持續傷害；頭目也會被震倒 1 秒'],
    sz_donghuang: ['東皇鐘・器魂', '#7fae86', null, '時停',
      t => '每 ' + (t >= 9 ? 20 : 30) + ' 秒鐘響：全場時停 ' + (t >= 9 ? 3 : 2) + ' 秒', '時停中傷害 +30%', '鐘鳴：鐘響時得到護盾（15% 生命）', '時停 3 秒、20 秒一次；結束時全場鐘震 ' + P(300 * mul(9))],
    sz_haotian: ['昊天塔・器魂', '#3f62c0', null, '封印',
      t => '打中疊封印，10 層封住 3 秒（封住時受傷 +25%）', '每次命中疊 2 層', '收妖：被封住的敵人倒下時，回 5% 生命、多掉一份錢', '封印擴散：目標周圍 2 身高內的敵人一起封住'],
    sz_lianyao: ['煉妖壺・器魂', '#4f8f84', null, '吸魂',
      t => '擊殺吸魂，每魂攻擊 +2%；重擊（5 魂以上）全部爆掉，每魂 ' + P(40 * mul(t)), '魂上限 20 → 30', '煉化：被魂爆打倒的敵人再炸一次 ' + P(150 * mul(5)), '魂滿自動爆發，之後 5 秒出手速度 +30%'],
    sz_kongtong: ['崆峒印・器魂', '#cfe0d0', null, '不死',
      t => '致命傷不死：無敵 3 秒並回 30% 生命（' + (t >= 3 ? 90 : 120) + ' 秒一次）', '冷卻 120 → 90 秒', '五嶽：觸發時落下五塊印石，擊飛周圍 ' + P(300 * mul(5)), '無敵期間打出的傷害轉成回血'],
    sz_shennong: ['神農鼎・器魂', '#4a8a4a', null, '回春',
      t => '戰鬥中每秒回 ' + (Math.round(mul(t) * 10) / 10) + '% 生命；所有回復 +' + (t >= 3 ? 75 : 50) + '%', '回復加成 50% → 75%', '百草：每 20 秒自動解除暈眩', '藥毒同源：補過頭的回復變成毒霧，對周圍造成等量傷害'],
    sz_kunlun: ['崑崙鏡・器魂', '#d8dde6', null, '反照',
      t => '受擊 25% 反射給最近的敵人 ' + P((t >= 3 ? 300 : 200) * mul(t)), '反射 200% → 300%', '鏡像：反射時出現鏡中分身 5 秒，每次攻擊再打一下 50%', '照妖：被反射打中的精英／頭目受傷 +25%（6 秒）'],
    sz_fuxi: ['伏羲琴・器魂', '#2a2420', null, '忘弦',
      t => '冷卻 −' + (t >= 3 ? 20 : 15) + '%；每 10 秒讓周圍敵人混亂 ' + (t >= 9 ? 3 : 2) + ' 秒（互相攻擊）', '冷卻 −15% → −20%', '忘弦：混亂中的敵人互打，傷害 ×3', '混亂 3 秒；同時夥伴傷害 +20%（8 秒）'],
    sz_nuwa: ['女媧石・器魂', '#c87ab0', null, '補天',
      t => '護盾＝' + P(Math.min(50, (t >= 3 ? 30 : 25) * (1 + 0.05 * (t - 1)))) + ' 最大生命，每 15 秒補滿', '護盾 25% → 30%', '補天：護盾被打破時爆開，擊退周圍 ' + P(200 * mul(5)), '造化：有護盾時不會被暈，而且每秒回 1% 生命'],
    sz_hunshi: ['混鐵棍・器魂', '#5a3a30', 'naginata', '連震',
      t => '重擊時往前連震 3 下，每下 ' + P((t >= 3 ? 150 : 120) * mul(t)) + '（1.5 秒一次）', '每下 120% → 150%', '牛魔：最後一下把敵人擊飛', '火焰山：連震後地上留火 4 秒，會燒傷'],
    sz_duotian: ['墮天大劍・器魂', '#3a2a4a', 'nodachi', '墮天',
      t => '每少 1% 生命傷害 +1%（最多 ' + P(t >= 9 ? 90 : t >= 3 ? 75 : 60) + '）；擊殺回 5% 生命', '最多 +60% → +75%', '墮天之翼：生命低於 30% 時移速 +30%，閃避後下一擊必定會心', '生命低於 10% 時無敵 5 秒、攻擊翻倍（120 秒一次）'] };
  const IDS = Object.keys(D);
  for (const k of IDS) { const d = D[k];
    K[k] = ['h', d[0].split('・')[0], d[1], null, 0, 'sz', d[0], d[2]];
    HI[k] = [0, 0, () => d[3] + '：' + d[4](1), g => d[3] + '：' + d[4](g.t),
      g => { const t = g.t, on = '#f3d98a', off = '#8a7f6e', cap = !F().qz_clear && t >= 5;
        const L = [[d[3] + '（' + t + ' 階）', '#f6ecd6', 13], [d[4](t), '#f6ecd6'], [(t >= 3 ? '◆' : '◇') + ' 3 階：' + d[5], t >= 3 ? on : off], [(t >= 5 ? '◆' : '◇') + ' 5 階專屬：' + d[6], t >= 5 ? on : off], [(t >= 9 ? '◆' : '◇') + ' 9 階：' + d[7], t >= 9 ? on : off]];
        if (d[2]) L.push(['只能鑲在' + (d[2] === 'naginata' ? '薙刀' : '野太刀') + '上', '#cbbfa8', 11]);
        L.push([cap ? '品階 6～9：器冢 10 層全破後開放' : '升級：鎮妖塔守塔老兵（代幣）', '#cbbfa8', 11]); return L; }]; }

  /* r3.777.0：圖示直接用既有的神器圖示（ic_sz_relic_01～10）與牛魔王、撒旦的武器圖示；勾玉頁畫 gem_hi_sz_* 時改畫這些圖 */
  const ICF = { sz_kongtong: 'ic_sz_relic_01', sz_shennong: 'ic_sz_relic_02', sz_kunlun: 'ic_sz_relic_03', sz_fuxi: 'ic_sz_relic_04', sz_nuwa: 'ic_sz_relic_05', sz_haotian: 'ic_sz_relic_06',
    sz_lianyao: 'ic_sz_relic_07', sz_donghuang: 'ic_sz_relic_08', sz_pangu: 'ic_sz_relic_09', sz_xuanyuan: 'ic_sz_relic_10', sz_hunshi: 'ic_sz_w_niumo', sz_duotian: 'ic_sz_w_satan' }, ICI = {};
  const icImg = k => { let im = ICI[k]; if (!im) { im = ICI[k] = new Image(); im.src = 'a/ic2/' + ICF[k] + '.webp?v=' + G.VER; } return im.complete && im.naturalWidth ? im : null; };
  (function icHook() { const IC = G.ICO; if (!IC || !IC.drawC) return G.WAIT(icHook, 120); const d0 = IC.drawC;
    IC.drawC = function (n, cx, cy, s, a, c) { const k = typeof n === 'string' && n.startsWith('gem_hi_sz_') ? n.slice(7) : null; if (!k || !ICF[k]) return d0.apply(this, arguments);
      const im = icImg(k); if (!im) return false; c = c || G.ctx; if (a !== undefined && a < 1) { c.save(); c.globalAlpha *= a; } c.drawImage(im, cx - s / 2, cy - s / 2, s, s); if (a !== undefined && a < 1) c.restore(); return true; }; })();

  /* ---------- 二、找、買、升 ---------- */
  const UNLOCK = { sz_kongtong: 1, sz_shennong: 2, sz_fuxi: 3, sz_nuwa: 4, sz_kunlun: 5, sz_lianyao: 6, sz_haotian: 7, sz_pangu: 8, sz_donghuang: 9, sz_xuanyuan: 10 };   /* 器冢 AVS 的層序 */
  const unlocked = k => k === 'sz_hunshi' ? !!F().nm_clear : k === 'sz_duotian' ? !!F().sa_clear : (F().qz_floor || 0) >= UNLOCK[k];
  const tMax = () => F().qz_clear ? 9 : 5, PRICE = 30, upCost = t => 6 * t;
  function find(k) { const m = MG.data(); let best = null; const see = g => { if (g && typeof g === 'object' && g.k === k && (!best || g.t > best.t)) best = g; };
    (m.inv || []).forEach(see); for (const it of MG.heroItems().concat(R.d().bag || [])) (it.sock || []).forEach(see); return best; }
  function buy(k) { if (!D[k] || !unlocked(k) || find(k)) return false; const m = MG.data(); if ((m.inv || []).length >= 300) { G.UI.toast('玉匣滿了，先整理一下'); return false; }
    const g = { u: m.uid++, lv: 0, a: [], k, t: 1, q: 5, f: 100, el: null, lk: 1 }; MG.give(g, true); R.recalc(); G.SAVE.markDirty(); fx('holy_burst', H.x, H.y - 60, 50); G.UI.banner('取得　' + D[k][0], '已放進玉匣'); return true; }
  function up(k) { const g = find(k); if (!g || g.t >= tMax()) return false; g.t++; R.recalc(); G.SAVE.markDirty(); fx('holy_burst', H.x, H.y - 60, 50);
    G.UI.banner(D[k][0] + '　' + g.t + ' 階', g.t === 3 ? '3 階：' + D[k][5] : g.t === 5 ? '專屬功能解鎖：' + D[k][6] : g.t === 9 ? '9 階：' + D[k][7] : '主數值 +12%'); return true; }

  /* ---------- 三、身上鑲了哪幾顆（recalc 時算一次） ---------- */
  const FX = { stop: 0, clone: 0, ally: 0, kInv: 0, souls: 0, sh: 0, shMax: 0, bellSh: 0 };
  let EQ = {};
  const lv = k => EQ[k] || 0;
  const rc0 = R.recalc.bind(R); R.recalc = function () { const r = rc0.apply(this, arguments);
    try { EQ = {}; for (const it of MG.heroItems()) for (const g of it.sock || []) if (g && typeof g === 'object' && D[g.k] && (!D[g.k][2] || it.wk === D[g.k][2])) EQ[g.k] = Math.max(EQ[g.k] || 0, g.t || 1);
      const f = lv('sz_fuxi'); if (f && R.S) R.S.cdr = (R.S.cdr || 0) + (f >= 3 ? 20 : 15); } catch (x) {} return r; };
  const ap0 = GR.apply.bind(GR); GR.apply = function (s) { const r = ap0(s); try { if (FX.ally > G.t) { const A = GR.A || (GR.A = {}); A.allyDmg = (A.allyDmg || 0) + 20; } } catch (x) {} return r; };

  /* ---------- 四、特效 ---------- */
  /* 1 軒轅劍：劍氣波（沿地面往前一路爆裂、擊退） */
  function swordWave() { const t = lv('sz_xuanyuan'), hk = HK(), f = H.face || 1, x0 = H.x, y0 = H.y, n = t >= 3 ? 7 : 5, step = hk * 0.55, m = 3 * mul(t), done = new Set();
    fx('holy_trail', x0 + f * hk * 0.3, y0 - hk * 0.4, 30, f); G.SC.shake = Math.max(G.SC.shake || 0, 4);
    for (const lane of t >= 9 ? [-1, 0, 1] : [0]) for (let i = 0; i < n; i++) later(2 + i * 3, () => { const x = x0 + f * (hk * 0.6 + step * i), y = y0 + lane * i * hk * 0.13;
        fx('stone_crack', x, y, 28, f); if (i % 2 === 0) fx('stomp_wave', x, y, 26, f); fx('holy_glint', x, y - hk * 0.35, 22, f);
        for (const e of near(x, y, hk * 0.6)) if (!done.has(e)) { done.add(e); hit(e, m, true, 'xy'); kbAway(e, x0, 16); if (t >= 5) vuln(e, 20, 300); } }); st('xyCast'); }
  /* 2 盤古斧：開天（以自己為中心，一圈一圈往外裂開，遠遠擊飛） */
  function kaiTian() { const t = lv('sz_pangu'), hk = HK(), x0 = H.x, y0 = H.y, R0 = hk * 2.5 * (t >= 3 ? 1.3 : 1), m = 4 * mul(t), done = new Set();
    spr('skill_light_pillar_b', x0, y0, 2.4); fx('wall_impact', x0, y0, 30); G.SC.shake = Math.max(G.SC.shake || 0, 12); G.hitstop = Math.max(G.hitstop || 0, 5);
    [0.35, 0.7, 1].forEach((rr, ri) => later(3 + ri * 5, () => { const r = R0 * rr, np = 6 + ri * 3;
      for (let i = 0; i < np; i++) { const a = (i + ri * 0.5) / np * 6.283, x = x0 + Math.cos(a) * r, y = y0 + Math.sin(a) * r * 0.45; fx('stone_crack', x, y, 30); if ((i + ri) % 2 === 0) fx(ri === 2 ? 'cart_crash' : 'stomp', x, y, 30); }
      for (const e of near(x0, y0, r + hk * 0.3)) if (!done.has(e)) { done.add(e); hit(e, m, true, 'pg'); kbAway(e, x0, 26); launch(e, 50); if (t >= 5) defDown(e, 30, 360); if (t >= 9 && isBoss(e)) e.stun = Math.max(e.stun || 0, 60); } }));
    if (t >= 9) for (let k = 1; k <= 8; k++) later(18 + k * 30, () => { for (let i = 0; i < 3; i++) { const a = Math.random() * 6.283, r = Math.random() * R0; fx('stone_crack', x0 + Math.cos(a) * r, y0 + Math.sin(a) * r * 0.45, 26); }
      for (const e of near(x0, y0, R0)) hit(e, 0.35 * m / 4, false, 'pgZone'); });
    st('pgCast'); }
  /* 11 混鐵棍：往前連震三下 */
  function quake() { const t = lv('sz_hunshi'), hk = HK(), f = H.face || 1, x0 = H.x, y0 = H.y, m = (t >= 3 ? 1.5 : 1.2) * mul(t);
    [0.7, 1.1, 1.5].forEach((dd, i) => later(i * 7, () => { const x = x0 + f * hk * dd; fx('stomp', x, y0, 26, f); fx('club_sweep', x, y0, 22, f); G.SC.shake = Math.max(G.SC.shake || 0, 5);
      for (const e of near(x, y0, hk * 0.7)) { hit(e, m, true, 'hs'); if (i === 2 && t >= 5) { launch(e, 45); kbAway(e, x0, 14); } }
      if (i === 2 && t >= 9) for (let k = 0; k < 8; k++) later(k * 30, () => { fx('fire_wave', x, y0, 30, f); for (const e of near(x, y0, hk * 0.9)) { hit(e, 0.25 * mul(t), false, 'hsFire'); try { G.RUNE.burn(e); } catch (q) {} } }); })); }
  /* 5 煉妖壺：魂爆 */
  function soulBurst(auto) { const t = lv('sz_lianyao'), n = FX.souls, hk = HK(); if (!n) return; FX.souls = 0; try { G.BUFF.drop('atk', 'lysoul'); } catch (x) {}
    fx('inward_vortex', H.x, H.y - hk * 0.4, 30); fx('grudge_fire', H.x, H.y, 40); const m = n * 0.4 * mul(t);
    for (const e of near(H.x, H.y, hk * 1.8)) { hit(e, m, true, 'ly'); if (t >= 5 && !alive(e)) { const ex = e.x, ey = e.y; later(8, () => { fx('blood_burst', ex, ey - 20, 30); for (const q of near(ex, ey, hk)) hit(q, 1.5 * mul(t), true, 'lyChain'); }); } }
    if (auto && t >= 9) { G.BUFF.add('aspd', 30, 300, 'lyrage'); G.UI.toast('煉妖壺：魂滿了——出手速度 +30%'); } st('lyBurst', n); }
  /* 4 昊天塔：封印 */
  function seal(e, spread) { const t = lv('sz_haotian'); e._szSealT = G.t + 180; e._szSeal = 0; e._szSealCd = G.t + (isBoss(e) ? 480 : 180) + 180; e.stun = Math.max(e.stun || 0, 180);
    spr('skill_light_glyph_a', e.x, e.y, 1.6); fx('gd_rune', e.x, e.y - 30, 40); st('htSeal');
    if (spread && t >= 9) for (const q of near(e.x, e.y, HK() * 2)) if (q !== e && !(q._szSealT > G.t)) seal(q, false); }

  /* 打中敵人（主角自己的攻擊） */
  let lastBig = -99, nX = 0, nP = 0;
  const do0 = G.damageOni; G.damageOni = function (e, mult, big, fc, opt) { const own = !(opt && (opt.party || opt.rune)) && e && !e.ally && e.st !== 'dead';
    if (own && G.DZ) { let b = 0;
      if (lv('sz_duotian')) { const t = lv('sz_duotian'); b += Math.min(t >= 9 ? 90 : t >= 3 ? 75 : 60, Math.max(0, (1 - H.hp / H.hpMax) * 100)) / 100; }
      if (FX.stop > G.t && lv('sz_donghuang') >= 3) b += 0.3;
      if (e._szSealT > G.t) b += 0.25;
      if (b) G.DZ.add(b); }
    const h0 = e ? e.hp : 0, r = do0.apply(this, arguments); if (!own) return r;
    try { const dealt = Math.max(0, h0 - Math.max(0, e.hp));
      if (FX.kInv > G.t && lv('sz_kongtong') >= 9 && dealt) { const a = Math.min(dealt, H.hpMax * 0.05); H.hp = Math.min(H.hpMax, H.hp + a); }
      if (FX.clone > G.t && ready('clone', 0.2)) { const tg = e; later(6, () => { if (alive(tg)) { fx('fox_split', tg.x, tg.y - 40, 20); hit(tg, 0.5, false, 'klClone'); } }); }
      const ht = lv('sz_haotian'); if (ht && alive(e) && !(e._szSealT > G.t) && !((e._szSealCd || 0) > G.t)) { e._szSeal = (e._szSeal || 0) + (ht >= 3 ? 2 : 1); if (e._szSeal >= 10) seal(e, true); }
      if (big && G.t - lastBig > 12) { lastBig = G.t;   /* 一次重擊（同一下打到多隻只算一次） */
        const tx = lv('sz_xuanyuan'); if (tx && ++nX >= (tx >= 9 ? 4 : 5)) { nX = 0; swordWave(); }
        if (lv('sz_pangu') && ++nP >= 5) { nP = 0; kaiTian(); }
        if (lv('sz_hunshi') && ready('hs', 1.5)) quake();
        if (lv('sz_lianyao') && FX.souls >= 5) soulBurst(false); } } catch (x) { ST.err = String(x && x.stack || x); }
    return r; };

  /* 打倒敵人 */
  const ok0 = R.onKill; R.onKill = function (e) { const r = ok0.apply(this, arguments); try {
      const ly = lv('sz_lianyao'); if (ly) { const cap = ly >= 3 ? 30 : 20; FX.souls = Math.min(cap, FX.souls + 1); G.BUFF.add('atk', FX.souls * 2, 600, 'lysoul'); fx('inward_vortex', e.x, e.y - 30, 24); if (FX.souls >= cap && ly >= 9) soulBurst(true); }
      if (lv('sz_duotian')) { heal(0.05); fx('drain', H.x, H.y - 30, 24); }
      if (lv('sz_haotian') >= 5 && e._szSealT > G.t) { heal(0.05); const lvE = e.lv || 1; G.LOOT.push({ x: e.x, y: e.y, t: 0, kind: 'gold', v: Math.round((5 + lvE * 2) * 2) }); fx('holy_glint', e.x, e.y - 30, 30); st('htKill'); } } catch (x) {} return r; };

  /* 受到傷害：護盾 → 崆峒印 → 崑崙鏡 */
  const hh0 = G.hurtHero; G.hurtHero = function (atk, srcX) { const hp0 = H.hp, r = hh0.apply(this, arguments);
    try { let dmg = Math.max(0, hp0 - H.hp);
      if (dmg && FX.bellSh > 0) { const a = Math.min(FX.bellSh, dmg); FX.bellSh -= a; H.hp += a; dmg -= a; st('dhAbs', a); fx('shield_contact', H.x, H.y - 40, 16); }
      if (dmg && FX.sh > 0) { const a = Math.min(FX.sh, dmg); FX.sh -= a; H.hp += a; dmg -= a; st('nwAbs', a); fx('shield_contact', H.x, H.y - 40, 16);
        if (FX.sh <= 0 && lv('sz_nuwa') >= 5) { const hk = HK(); fx('holy_burst', H.x, H.y - 30, 40); for (const e of near(H.x, H.y, hk * 1.6)) { hit(e, 2 * mul(lv('sz_nuwa')), true, 'nwBurst'); kbAway(e, H.x, 16); } } }
      const kt = lv('sz_kongtong'); if (kt && hp0 > 0 && H.hp <= 0 && ready('kt', kt >= 3 ? 90 : 120)) { H.hp = Math.ceil(H.hpMax * 0.3); H.inv = Math.max(H.inv || 0, 180); FX.kInv = G.t + 180; st('ktSave');
        fx('protective_ward', H.x, H.y, 60); G.UI.banner('崆峒印', '五嶽鎮住了這一擊'); const hk = HK();
        if (kt >= 5) for (let i = 0; i < 5; i++) later(4 + i * 5, () => { const a = i / 5 * 6.283 - 1.57, x = H.x + Math.cos(a) * hk * 1.3, y = H.y + Math.sin(a) * hk * 0.55; fx('weight', x, y, 34); fx('stomp', x, y, 28); G.SC.shake = Math.max(G.SC.shake || 0, 6);
          for (const e of near(x, y, hk * 0.8)) { hit(e, 3 * mul(kt), true, 'ktStone'); kbAway(e, H.x, 18); launch(e, 30); } }); }
      const kl = lv('sz_kunlun'); if (kl && dmg > 0 && Math.random() < 0.25) { let best = null, bd = HK() * 3; for (const e of G.E) if (alive(e)) { const d2 = Math.hypot(e.x - H.x, e.y - H.y); if (d2 < bd) { bd = d2; best = e; } }
        if (best) { fx('reveal', H.x, H.y - 40, 24); fx('holy_glint', best.x, best.y - 40, 24); hit(best, (kl >= 3 ? 3 : 2) * mul(kl), true, 'kl'); if (kl >= 9 && (best.elite || isBoss(best))) vuln(best, 25, 360);
          if (kl >= 5 && FX.clone <= G.t) { FX.clone = G.t + 300; fx('fox_split', H.x, H.y - 30, 40); } } } } catch (x) { ST.err = String(x && x.stack || x); }
    return r; };

  /* 閃避（墮天大劍 5 階：生命低於 30% 時，閃避後下一擊必定會心） */
  if (GR.onDodge) { const od0 = GR.onDodge.bind(GR); GR.onDodge = function () { const r = od0.apply(this, arguments); try { if (lv('sz_duotian') >= 5 && H.hp < H.hpMax * 0.3) { G.BUFF.add('nextCrit', 100, 180, 'dtCrit'); st('dtCrit'); } } catch (x) {} return r; }; }

  /* 計時（每 0.1 秒）：東皇鐘、伏羲琴、神農鼎、女媧石、墮天大劍 */
  let lastHp = -1, lastMax = -1, tk = 0;
  setInterval(() => { try { if (!G.SAVE.data.rpg || G.mode !== 'play' || (G.DLG && G.DLG.active()) || (G.MENU && G.MENU.open)) { lastHp = -1; return; } tk++;
      const hk = HK(), fight = inFight();
      /* 3 東皇鐘 */
      const dh = lv('sz_donghuang'); if (dh && fight && ready('dh', dh >= 9 ? 20 : 30)) { const dur = dh >= 9 ? 180 : 120; FX.stop = G.t + dur; G.flash = Math.max(G.flash || 0, 8);
        fx('dr_band_holy', H.x, H.y, 50); fx('holy_burst', H.x, H.y - hk * 0.5, 50); fx('wail', H.x, H.y - hk * 0.6, 40); for (const e of near(H.x, H.y, 2400)) e.stun = Math.max(e.stun || 0, dur); st('dhStop');
        if (dh >= 5) FX.bellSh = Math.round(H.hpMax * 0.15);
        if (dh >= 9) later(dur, () => { for (const e of near(H.x, H.y, 2400)) { fx('holy_strike', e.x, e.y, 30); hit(e, 3 * mul(dh), true, 'dhEnd'); } }); }
      /* 9 伏羲琴 */
      const fq = lv('sz_fuxi'); if (fq && fight && ready('fq', 10)) { const dur = fq >= 9 ? 180 : 120, L = near(H.x, H.y, hk * 2.2); if (L.length) { fx('wail', H.x, H.y - hk * 0.5, 40);
          for (const e of L) { e._szConf = G.t + dur; e.stun = Math.max(e.stun || 0, dur); fx('chaos_swap', e.x, e.y - 30, 30); } st('fqConf', L.length);
          if (fq >= 9) { FX.ally = G.t + 480; R.recalc(); later(482, () => R.recalc()); } } else cd.fq = G.t + 60; }
      if (fq && tk % 5 === 0) for (const e of G.E) if (alive(e) && e._szConf > G.t) { let tg = null, bd = hk * 1.5; for (const q of G.E) if (q !== e && alive(q)) { const d2 = Math.hypot(q.x - e.x, q.y - e.y); if (d2 < bd) { bd = d2; tg = q; } }
          if (tg) { fx('nail_cut', tg.x, tg.y - 30, 18); hit(tg, 0.4 * mul(fq) * (fq >= 5 ? 3 : 1), false, 'fqHit'); } }
      /* 7 神農鼎：每秒回血；所有回復加成；補過頭變毒霧 */
      const sn = lv('sz_shennong'); if (sn && H.hp > 0) {
        if (lastHp >= 0 && H.hpMax === lastMax) { const inc = H.hp - lastHp; if (inc > 0 && inc < H.hpMax * 0.35 && fight) { const ex = inc * (sn >= 3 ? 0.75 : 0.5), room = H.hpMax - H.hp; H.hp = Math.min(H.hpMax, H.hp + ex); st('snAmp', Math.min(ex, room));
            if (sn >= 9 && ex > room) { const over = ex - room; fx('rot_mist', H.x, H.y, 40); for (const e of near(H.x, H.y, hk * 1.5)) hit(e, Math.min(6, over / Math.max(1, R.S.atk)), false, 'snPoison'); } } }
        if (fight && tk % 10 === 0 && H.hp < H.hpMax) { const a = Math.ceil(H.hpMax * 0.01 * mul(sn)); H.hp = Math.min(H.hpMax, H.hp + a); st('snRegen', a); if (tk % 30 === 0) fx('shrine_heal', H.x, H.y - 30, 24); }
        if (sn >= 5 && H._stn > 0 && ready('snCure', 20)) { H._stn = 0; fx('regrowth', H.x, H.y - 30, 30); st('snCure'); } }
      /* 10 女媧石：護盾 */
      const nw = lv('sz_nuwa'); if (nw) { FX.shMax = Math.round(H.hpMax * Math.min(50, (nw >= 3 ? 30 : 25) * (1 + 0.05 * (nw - 1))) / 100);
        if (FX.sh < FX.shMax && ready('nw', 15)) { FX.sh = FX.shMax; fx('protective_ward', H.x, H.y, 40); st('nwFill'); }
        if (nw >= 9 && FX.sh > 0) { if (H._stn > 0) H._stn = 0; if (tk % 10 === 0 && H.hp > 0) H.hp = Math.min(H.hpMax, H.hp + Math.ceil(H.hpMax * 0.01)); } } else FX.sh = 0;
      /* 12 墮天大劍 */
      const dt = lv('sz_duotian'); if (dt && H.hp > 0) { if (dt >= 5 && H.hp < H.hpMax * 0.3) G.BUFF.add('mspd', 30, 15, 'dtWing');
        if (dt >= 9 && H.hp < H.hpMax * 0.1 && ready('dtLast', 120)) { H.inv = Math.max(H.inv || 0, 300); G.BUFF.add('atk', 100, 300, 'dtLast'); fx('grudge_fire', H.x, H.y, 50); fx('bat_swarm', H.x, H.y - 40, 40); G.UI.banner('墮天', '五秒內，什麼都傷不了你'); st('dtLast'); } }
      lastHp = H.hp; lastMax = H.hpMax;
    } catch (x) { ST.err = String(x && x.stack || x); } }, 100);

  /* ---------- 五、給 351（鎮妖塔兌換）與測試 ---------- */
  G.SZRELIC = { D, IDS, PRICE, upCost, tMax, unlocked, find, buy, up, lv: k => lv(k), ST, FX, EQ: () => EQ, cd };
}));
