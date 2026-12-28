/* ==========================================================================
 * 神諭之地 重製版 — 51_party_grow.js
 * Version : r3.858.0  (2026-12-28)　第 11 章照新順序（分藥、送亡魂、小雪失蹤、後山遺物、下黃泉）；漲潮重做、避潮台用得到；奪回兩岸城改 8 波；潮汐祭重做；同一張圖一次只打一件；說話與打鬥的人原地交接、同一人不再站兩個；普攻漏傷害補回；轉生後外傳不再直接開
 * 舊版    : r3.846.0  (2026-12-25)　第四批（劍豪的後來 8 段、道場、陌生人）＋後期難度調整＋介面與文字清理
 * 舊版    : r3.832.0  (2026-12-23)　戰鬥成長改制（裝備點數、會心、修練、武技係數）；白丸護衛改頭目減傷；困難以上舊章節敵人跟上主角等級；傷害數字重新設計；圖鑑補齊外傳與守護之龍；四套舊外觀換 400px
 * 舊版    : r3.829.0  (2026-12-23)　程式打包成四包；舊選單與舊戰鬥介面刪除；橫幅、提示框、名牌、地名、區域等級、招名、練習卡、下拉小窗改水墨；補回夥伴信物
 * 舊版    : r3.827.0  (2026-12-22)　劇情模式水墨介面：對話框、選單、店舖、圖鑑、合戰面板；城內縮放移動修正；百鬼夜行兩隻快妖會停下喘氣
 * 舊版    : r3.557.0  (2026-12-08)　怪物被打到出入口送回地圖中間；結局後夥伴（含白丸）離隊、找回前不能編隊、心事不主動開口；心事泡泡只出現一次
 * 變更    : r3.10.0 新增。夥伴成長：
 *           ・等級：出戰拿全額經驗、未出戰 50%；上限＝主角等級。
 *           ・技能點：招募 2＋首次切磋 1＋每 3 級 1＋巔峰每 10 級 1。
 *           ・技能樹：A／B 兩路各 6 節點；主動節點 5 級（每級效果 +12%、冷卻 −4%，滿 5 級質變）、被動 3 級；前置 1→2→(3,4)→5→6。
 *           ・三階外觀：累積獲得 3 點→第二階、15 點→第三階（看累積，不看花費）。
 *           ・基礎五招：夥伴 20／40／60／80 級各 +10%。
 *           ・裝備 6 格（同主角欄位），隨等級開放：Lv1 武器＋御守、10 胴、20 頭、30 手、40 足；只加數值，外觀不變。
 *           ・夥伴頁：出戰位、資料／技能樹／裝備三分頁、切磋、重置（神社／城鎮免費）。
 * 依賴    : 49_party、50_party_kit、07_rpg、08_menu（M.PAGE／M.ui）。
 * 存檔    : rpg.comp[id] = { lv, exp, nodes:{A1:lv…}, sel:{通道:節點}, eq:{部位:裝備}, prac }；rpg.party = [id, id]。只在變更時 markDirty。
 * ========================================================================== */
'use strict';
(function () {
  const PY = G.PARTY, D = () => G.RPG.d(), F = () => G.SAVE.data.flags;
  PY.K5 = { shiro: 185.6, hayate: 195.0, kuzuha: 197.8, ibaraki: 193.6, shion: 179.8 };
  for (const id in PY.K5) PY.DEF[id].refH = () => PY.K5[id];   // 三階已在圖集內對齊第二階：用同一身高基準

  /* ---------- 技能樹（p＝被動；其餘＝取代的通道） ---------- */
  const N = (n, ch, d, d5, st) => ({ n, ch, d, d5, st });
  const T = PY.TREE = {
    shiro: { A: '守門・坦克', B: '鎮地・控場', n: {
      A1: N('定足護身', 'p', '防禦 +6%／級', '', { def: 6 }), A2: N('迎矢護肩', 'autonomous', '取代自主：替主角擋 1 發投射', '滿級：擋投射後反撞'),
      A3: N('仁王留門', 'command', '取代指令：6 秒內擋 2 次攻擊（頭目的攻擊改為減傷 60%）＋嘲諷 3 隻小怪', '滿級：可擋 3 次'), A4: N('退路相承', 'smallCombo', '取代小連攜：收尾傷害 85%，附 1 次投射護擋', '滿級：護擋 2 次'),
      A5: N('守門展肩', 'p', '生命 +6%／級', '', { hp: 6 }), A6: N('一夫當關', 'grandCombo', '取代大連攜：重震＋1 次近擊護擋', '滿級：護擋 2 次'),
      B1: N('石爪借勢', 'p', '攻擊 +4%／級', '', { atk: 4 }), B2: N('偏門雙拒', 'autonomous', '取代自主：短撞 2 隻小怪並推退', '滿級：推退距離加倍'),
      B3: N('石爪鎮步', 'command', '取代指令：地裂讓 3 隻小怪失衡 0.6 秒（頭目改加破勢）', '滿級：範圍 +30%'), B4: N('裂隙合擊', 'smallCombo', '取代小連攜：窄地裂最多 3 目標', '滿級：附失衡'),
      B5: N('礎石餘壓', 'p', '控場後小怪緩速；攻擊 +4%／級', '', { atk: 4 }), B6: N('石門崩陣', 'grandCombo', '取代大連攜：推退 3 隻小怪並失衡', '滿級：最多 5 隻') } },
    hayate: { A: '穿雲・狙擊', B: '回嵐・控場', n: {
      A1: N('凝目風讀', 'p', '會心 +2／級', '', { crit: 2 }), A2: N('追隙一矢', 'autonomous', '取代自主：追射輕風箭', '滿級：連射 2 箭'),
      A3: N('穿雲定矢', 'command', '取代指令：蓄弓重箭，耗滿風讀強化', '滿級：穿透 +1'), A4: N('破雲追射', 'smallCombo', '取代小連攜：同目標兩箭', '滿級：第二箭必會心'),
      A5: N('風眼穿甲', 'p', '攻擊 +5%／級', '', { atk: 5 }), A6: N('一線天穿', 'grandCombo', '取代大連攜：三箭 20／20／60', '滿級：多一支重箭'),
      B1: N('聽風側移', 'p', '生命 +6%／級', '', { hp: 6 }), B2: N('截羽緩行', 'autonomous', '取代自主：低傷箭緩速 20%', '滿級：緩速 30%'),
      B3: N('回風牽線', 'command', '取代指令：牽引 2 隻小怪', '滿級：牽引 3 隻'), B4: N('弦返護路', 'smallCombo', '取代小連攜：分叉兩箭推離', '滿級：推離加倍'),
      B5: N('風讀示隙', 'p', '會心傷害 +6／級', '', { critD: 6 }), B6: N('四羽封徑', 'grandCombo', '取代大連攜：四箭建 4 秒緩速風路', '滿級：風路 6 秒') } },
    kuzuha: { A: '祓護・輔助', B: '縛印・控場', n: {
      A1: N('澄心紙衣', 'p', '防禦 +6%／級', '', { def: 6 }), A2: N('清祓一葉', 'autonomous', '取代自主：淨化主角 1 層異常', '滿級：冷卻 −30%'),
      A3: N('兩儀護印', 'command', '取代指令：護印讓主角下一擊減傷 20%', '滿級：減傷 30%'), A4: N('祓印照刃', 'smallCombo', '取代小連攜：收尾＋淨化', '滿級：附護印'),
      A5: N('護印延綿', 'p', '生命 +6%／級', '', { hp: 6 }), A6: N('神樂守界', 'grandCombo', '取代大連攜：淨化＋25% 減傷護印', '滿級：護印 6 秒'),
      B1: N('紙刃照隙', 'p', '攻擊 +4%／級', '', { atk: 4 }), B2: N('縛足紙環', 'autonomous', '取代自主：束縛 1 隻小怪 0.8 秒', '滿級：束縛 2 隻'),
      B3: N('封步印位', 'command', '取代指令：印位內 3 隻小怪首次踏入束縛', '滿級：印位 6 秒'), B4: N('封術合刃', 'smallCombo', '取代小連攜：打斷普通施法', '滿級：附束縛'),
      B5: N('印位回響', 'p', '會心 +2／級', '', { crit: 2 }), B6: N('六方封界', 'grandCombo', '取代大連攜：六符封界定身 3 隻小怪', '滿級：範圍 +30%') } },
    ibaraki: { A: '炎鬼・破城', B: '鎮陣・護撤', n: {
      A1: N('鬼勢鍛骨', 'p', '攻擊 +4%／級', '', { atk: 4 }), A2: N('炎腕進擊', 'autonomous', '取代自主：肩擊留炎印灼燒 3 次', '滿級：灼燒 5 次'),
      A3: N('灼腕破城', 'command', '取代指令：耗 3 鬼勢的灼腕重拳（無視 20% 防禦）', '滿級：無視 35% 防禦'), A4: N('烙印合拳', 'smallCombo', '取代小連攜：主擊＋短灼燒', '滿級：灼燒加倍'),
      A5: N('淬鋒回勢', 'p', '會心傷害 +6／級', '', { critD: 6 }), A6: N('羅生炎崩', 'grandCombo', '取代大連攜：上勾、短肘、重落三擊', '滿級：重落範圍 +30%'),
      B1: N('護撤筋骨', 'p', '防禦 +6%／級', '', { def: 6 }), B2: N('截身重踏', 'autonomous', '取代自主：重踏讓 2 隻小怪失衡', '滿級：失衡加倍'),
      B3: N('鬼腕截陣', 'command', '取代指令：架守 0.8 秒後反擊', '滿級：架守減傷 70%'), B4: N('攔肩護撤', 'smallCombo', '取代小連攜：推離 1 隻小怪', '滿級：推離 2 隻'),
      B5: N('不動鬼胄', 'p', '生命 +6%／級', '', { hp: 6 }), B6: N('羅門護撤', 'grandCombo', '取代大連攜：橫掃推離＋自身減傷', '滿級：減傷 35%') } },
    shion: { A: '潮生・治療', B: '霜潮・控場', n: {
      A1: N('調息定弦', 'p', '生命 +6%／級', '', { hp: 6 }), A2: N('潮息小曲', 'autonomous', '取代自主：主角 HP≤60% 時回 6%', '滿級：回 8%'),
      A3: N('還潮清歌', 'command', '取代指令：回主角 10%（先 6 後 4）', '滿級：回 13%'), A4: N('暖潮合拍', 'smallCombo', '取代小連攜：收尾 80%＋回 3%', '滿級：回 5%'),
      A5: N('殘響續歌', 'p', '防禦 +6%／級', '', { def: 6 }), A6: N('海月返潮', 'grandCombo', '取代大連攜：回主角 8%', '滿級：餘音再回 4%'),
      B1: N('凝音薄霜', 'p', '攻擊 +4%／級', '', { atk: 4 }), B2: N('霜音短波', 'autonomous', '取代自主治療：冰音緩速 25%', '滿級：緩速 35%'),
      B3: N('潮環凍步', 'command', '取代指令：潮環緩速，已緩速者短凍', '滿級：最多 3 隻'), B4: N('逆潮合拍', 'smallCombo', '取代小連攜：窄波推離 2 隻', '滿級：推離加倍'),
      B5: N('餘音留霜', 'p', '會心 +2／級', '', { crit: 2 }), B6: N('冰潮鳴奏', 'grandCombo', '取代大連攜：冰潮緩速 3 隻並短凍', '滿級：範圍 +30%') } },
    yorimitsu: { A: '童子切・攻', B: '鎮惡・守', n: {
      A1: N('見切之眼', 'p', '會心 +2／級', '', { crit: 2 }), A2: N('影步追斬', 'autonomous', '取代自主：短進挑斬單體', '滿級：附失衡'), A3: N('童子切・拔斷', 'command', '取代指令：蓄刀斷守（無視 20% 防禦）', '滿級：消耗見切再 +40%'),
      A4: N('雙刃斷惡', 'smallCombo', '取代小連攜：兩斬 40／60', '滿級：第二斬必會心'), A5: N('名刀研磨', 'p', '攻擊 +5%／級', '', { atk: 5 }), A6: N('童子切・百鬼斷', 'grandCombo', '取代大連攜：三斬 20／30／50', '滿級：末斬範圍 +30%'),
      B1: N('四天王之誓', 'p', '防禦 +6%／級', '', { def: 6 }), B2: N('鞘打截進', 'autonomous', '取代自主：鞘打打斷追擊', '滿級：打斷 2 隻'), B3: N('守勢返太刀', 'command', '取代指令：架守後返斬', '滿級：架守減傷 70%'),
      B4: N('斷追護撤', 'smallCombo', '取代小連攜：推退 1 隻小怪', '滿級：推退 2 隻'), B5: N('不退之心', 'p', '生命 +6%／級', '', { hp: 6 }), B6: N('童子切・鎮惡門', 'grandCombo', '取代大連攜：先斬後留 2 秒反擊', '滿級：反擊 2 次') } },
    takemikazuchi: { A: '布都・雷劍', B: '雷鼓・控場', n: {
      A1: N('雷荷蓄身', 'p', '攻擊 +4%／級', '', { atk: 4 }), A2: N('霹靂追刃', 'autonomous', '取代自主：單體追斬', '滿級：附麻痺'), A3: N('布都雷貫', 'command', '取代指令：劍線＋雷擊各半', '滿級：消耗雷荷再 +40%'),
      A4: N('斷空雙雷', 'smallCombo', '取代小連攜：兩雷 40／60', '滿級：多一雷'), A5: N('神劍淬雷', 'p', '會心傷害 +6／級', '', { critD: 6 }), A6: N('雷神・一劍天斷', 'grandCombo', '取代大連攜：神劍終斬', '滿級：範圍 +30%'),
      B1: N('震足', 'p', '生命 +6%／級', '', { hp: 6 }), B2: N('震足回雷', 'autonomous', '取代自主：低扇讓 2 隻小怪失衡', '滿級：失衡加倍'), B3: N('雷鼓定界', 'command', '取代指令：3 次雷鼓脈衝短控', '滿級：4 次脈衝'),
      B4: N('震雷合圍', 'smallCombo', '取代小連攜：窄弧拆群 3 目標', '滿級：附失衡'), B5: N('鼓聲綿延', 'p', '防禦 +6%／級', '', { def: 6 }), B6: N('神降・鳴雷天網', 'grandCombo', '取代大連攜：2.4 秒雷域 3 脈衝', '滿級：4 脈衝') } },
    enno: { A: '役靈・攻', B: '山行・護', n: {
      A1: N('役靈同心', 'p', '攻擊 +4%／級', '', { atk: 4 }), A2: N('朱行逐影', 'autonomous', '取代自主：役靈單點追擊', '滿級：追擊 2 次'), A3: N('役靈穿霞', 'command', '取代指令：光擊 70%＋法響 30%', '滿級：法響加倍'),
      A4: N('雙響合杖', 'smallCombo', '取代小連攜：杖點＋役靈兩擊', '滿級：多一擊'), A5: N('修驗之道', 'p', '會心 +2／級', '', { crit: 2 }), A6: N('神通・兩界渡', 'grandCombo', '取代大連攜：役靈兩次接力', '滿級：三次接力'),
      B1: N('山伏之身', 'p', '生命 +6%／級', '', { hp: 6 }), B2: N('風鈴退步', 'autonomous', '取代自主：側退後截停 1 個追擊', '滿級：截停 2 隻'), B3: N('行法・回風路', 'command', '取代指令：主角前方 3 秒風路（踏入移速 +10%）', '滿級：移速 +20%'),
      B4: N('留步合杖', 'smallCombo', '取代小連攜：主角 2 秒內抗 1 次小硬直', '滿級：3 秒'), B5: N('錫杖結界', 'p', '防禦 +6%／級', '', { def: 6 }), B6: N('神通・山行護陣', 'grandCombo', '取代大連攜：主角 3 秒抗小硬直', '滿級：5 秒') } }
  };
  const PRE = { 1: [], 2: [1], 3: [2], 4: [2], 5: [3, 4], 6: [5] };
  const maxOf = (id, k) => T[id].n[k].ch === 'p' ? 3 : 5;

  /* ---------- 點數 ---------- */
  PY.earned = id => { const c = PY.data(id); return 2 + (c.prac ? 1 : 0) + Math.floor(c.lv / 3) + Math.floor((D().peak || 0) / 10); };
  PY.spent = id => { const c = PY.data(id); let s = 0; for (const k in c.nodes) s += c.nodes[k]; return s; };
  PY.free = id => PY.earned(id) - PY.spent(id);
  PY.nodeLv = (id, k) => (PY.data(id).nodes[k] || 0);
  PY.canLearn = (id, k) => { const c = PY.data(id), L = c.nodes[k] || 0; if (L >= maxOf(id, k)) return '已滿級'; if (PY.free(id) <= 0) return '技能點不足';
    if (!L) { const path = k[0], miss = PRE[+k[1]].filter(i => !(c.nodes[path + i] > 0)); if (miss.length) return '需先學：' + miss.map(i => T[id].n[path + i].n).join('、'); } return ''; };
  let busy = 0;
  PY.learn = (id, k) => { if (busy > G.t) return false; busy = G.t + 8; const why = PY.canLearn(id, k); if (why) { G.UI.toast(why); return false; }
    const c = PY.data(id), st0 = PY.stage(id); c.nodes[k] = (c.nodes[k] || 0) + 1; const ch = T[id].n[k].ch; if (ch !== 'p' && c.nodes[k] === 1) c.sel[ch] = k;
    G.SAVE.markDirty(); G.UI.toast(T[id].n[k].n + ' → Lv' + c.nodes[k]); if (PY.stage(id) !== st0) { PY.load(id); G.UI.banner(PY.DEF[id].name + ' 外觀提升', '第 ' + PY.stage(id) + ' 階'); } return true; };
  PY.reset = id => { const c = PY.data(id); if (!(G.SC.def && (G.SC.def.safe || /^hub_|^T_/.test(G.SC.id)))) { G.UI.toast('只能在神社或城鎮重置'); return; } c.nodes = {}; c.sel = {}; G.SAVE.markDirty(); G.UI.toast('技能樹已重置，點數全數返還'); };
  PY.variant = (id, ch) => { const k = PY.data(id).sel[ch]; return k && PY.nodeLv(id, k) > 0 ? k : ch; };
  PY.nodeMul = (P, ch) => { if (!ch || ch === 'burn') return 1; const k = PY.variant(P.id, ch); if (k !== ch) return 1 + 0.12 * (PY.nodeLv(P.id, k) - 1);
    const lv = PY.data(P.id).lv; return 1 + 0.1 * ((lv >= 20) + (lv >= 40) + (lv >= 60) + (lv >= 80)); };
  PY.cdMul = (P, ch) => { const k = PY.variant(P.id, ch); return k !== ch ? 1 - 0.04 * (PY.nodeLv(P.id, k) - 1) : 1; };
  PY.passive = (id, s) => { const tr = T[id]; if (!tr) return; for (const k in tr.n) { const nd = tr.n[k], L = PY.nodeLv(id, k); if (!L || !nd.st) continue;
    for (const a in nd.st) { if (a === 'crit' || a === 'critD') s[a] += nd.st[a] * L; else s[a] *= 1 + nd.st[a] * L / 100; } } };

  /* ---------- 經驗 ---------- */
  const kill0 = G.RPG.onKill; G.RPG.onKill = function (e) { kill0.apply(this, arguments); const xp = Math.round(10 + (e.lv || 1) * 6), hl = D().lv;
    for (const id of PY.roster()) { const c = PY.data(id), on = PY.slots().includes(id); if (c.lv >= hl) { c.exp = 0; continue; }
      c.exp += on ? xp : Math.round(xp / 2); let up = false; while (c.exp >= G.RPG.need(c.lv) && c.lv < hl) { c.exp -= G.RPG.need(c.lv); c.lv++; up = true; }
      if (up && on) { G.UI.toast(PY.DEF[id].name + ' 升到 Lv' + c.lv + (c.lv % 3 === 0 ? '（技能點 +1）' : '')); const P = PY.list.find(q => q.id === id); if (P) P.hp = P.hpMax = Math.round(PY.stats(id).hp); } } };
  PY.roster = () => Object.keys(PY.DEF).filter(PY.joined);

  /* ---------- 裝備 ---------- */
  const SLOTLV = { weapon: 1, charm: 1, body: 10, head: 20, hands: 30, feet: 40 };
  PY.SLOTLV = SLOTLV; PY.nodeMax = maxOf;   /* r3.827.0：水墨夥伴頁（444）用 */
  PY.slotOpen = (id, sl) => PY.data(id).lv >= SLOTLV[sl];
  PY.equip = (id, sl) => { const d = D(), c = PY.data(id); if (!PY.slotOpen(id, sl)) { G.UI.toast(G.RPG.SLOTN[sl] + '欄：夥伴 Lv' + SLOTLV[sl] + ' 開放'); return; }
    const cand = d.bag.filter(it => G.RPG.TPL[it.t] && G.RPG.TPL[it.t].slot === sl).sort((a, b) => G.RPG.power(b) - G.RPG.power(a));
    if (!cand.length) { if (c.eq[sl]) { if (d.bag.length >= d.bagMax) { G.UI.toast('背包已滿'); return; } d.bag.push(c.eq[sl]); c.eq[sl] = null; G.SAVE.markDirty(); G.UI.toast('已卸下'); } else G.UI.toast('背包裡沒有可用的' + G.RPG.SLOTN[sl]); return; }
    const it = cand[0]; d.bag.splice(d.bag.indexOf(it), 1); if (c.eq[sl]) d.bag.push(c.eq[sl]); c.eq[sl] = it; G.SAVE.markDirty(); G.UI.toast(PY.DEF[id].name + ' 裝備 ' + G.RPG.name(it)); };

  /* ---------- 加入／換場 ---------- */
  PY.onJoin = id => { G.STORY.later(1, () => { const m = PY.list.find(q => q.id === id); if (m) m._jn = G.t; }); const s = PY.slots(); if (!s.includes(id)) { const i = s.indexOf(null); if (i >= 0) s[i] = id; } PY.sync(); };
  const en0 = G.STORY.onEnter; G.STORY.onEnter = function (id) { en0.apply(this, arguments); PY.enter(); };
  PY.testUnlock = () => { for (const id in PY.DEF) { if (id !== 'shiro') F()['test_' + id] = 1; PY.data(id); } F().shiroJoin = 1; G.SAVE.markDirty(); G.UI.toast('測試：8 位夥伴全部可出戰'); };

  /* ---------- 戰鬥畫面：夥伴頭像 ---------- */
  const ud0 = G.UI.draw; G.UI.draw = function () { ud0.apply(this, arguments); try { PY.hud(); } catch (x) { PY.err++; PY.lastErr = 'hud ' + x; } };

  /* ---------- 夥伴頁 ---------- */
  const M = G.MENU;
  M.HTABS = M.HTABS || {}; M.HTABS['夥伴'] = { list: () => ['資料', '技能樹', '裝備', '屬性', '心事'], get: () => M.sel.ptab || 0, set: i => { M.sel.ptab = i; } };   // r3.274.0：夥伴分頁放頂列
})();
