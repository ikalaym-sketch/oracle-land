/* ==========================================================================
 * 神諭之地 重製版 — 05_dialog.js
 * Version : r3.814.0  (2026-12-20)　天下爭霸 F 期（情報、結局、經濟平衡、援兵、交涉、對話場景、城內生活）；UI 檢查工具與按鈕固定寬；終章頭目戰對話不再重播；守護之龍進圖位置；盟友移速／出手頻率、頭目菁英擊退震飛夥伴盟友；本體對話選項固定寬、掉落名牌不重疊；常駐人物對話範圍
 * 舊版    : r3.800.0  (2026-12-18)　劇情演出逐場修位置／鏡頭：主角集合用站位終點、倒地跪下停住、演出旁白收半身像、特效拉回畫面內
 * 舊版    : r3.789.0  (2026-12-17)　匯出 bustKey 給任務頁頭像
 * 舊版    : r3.767.0  (2026-12-16)　說話的人沒有半身像時名字牌放中間（旁邊的半身像照常變暗）；對話開始時，倒下中的敵人直接躺平
 * 舊版    : r3.745.0  (2026-12-14)　百鬼夜行・龍篇第一批：百鬼夜行（第一章村子）、行列精英三種、新妖怪 12 種、腐化外觀、海邊平原（防守戰、據點、八咫烏）、圖鑑與稱號
 * 舊版    : r3.709.0  (2026-12-12)　劇情修正：第9章救援只算可操作時間、小太稱呼、第一卷改寫、無名線刻名浮現小雪半身像、終卷與第十二卷玉數依實際、雷原改道／紙閣燒閣的後日、第5章扣好感改到讓權太頂罪
 * 變更    : r2.0.0 對話框高度、行距、換行寬度隨字體大小縮放；新增鐵心頭像。
 * 變更    : r1.1.0 新增小雪／阿松／勘婆／權爺／小太頭像；G.DLG.who＝目前說話者（NPC 切說話格）。
 * 說明    : 視覺小說式對話——頭像（有素材才顯示，沒有就只顯示名牌）、打字機（三段速度）、
 *           選項（可設旗標）、{do} 動作行、記錄（最近 60 句）、快進。
 *           對話結束時才把旗標／記錄寫入存檔 1 次（不在每句寫）。
 * 行格式  : {who,text} ｜ {choice:[{label,set,then:[...]}]} ｜ {do:fn}
 * ========================================================================== */
'use strict';
(function () {
  const ctx = G.ctx, SPEED = [0.45, 0.8, 1.6];
  const FACE = { '蒼真': 'face_soma', '白丸': 'face_shiro', '小雪': 'face_xue', '阿松': 'face_matsu', '勘婆': 'face_okan', '權爺': 'face_gen', '小太': 'face_kota', '鐵心': 'face_smith' };
  /* r3.157.0：對話半身像（a/bust/bust_*.webp，512×512 去背、朝右）——講話時才載入，載好之前先用舊頭像 */
  /* r3.701.0：道場與劍豪（人物編號＝半身像代號） */
  const BN_DJ = { '嶽山玄齋': 'dj_gensai', '玄齋': 'dj_gensai', '堅田': 'dj_katada', '鬼塚': 'dj_onizuka', '千鶴': 'dj_chizuru', '新八': 'dj_shinpachi',
    '林崎甚助': 'kg_hayashizaki', '甚助': 'kg_hayashizaki', '塚原卜傳': 'kg_bokuden', '卜傳': 'kg_bokuden', '伊東一刀齋': 'kg_ittosai', '一刀齋': 'kg_ittosai', '東郷重位': 'kg_togo', '重位': 'kg_togo',
    '柳生石舟齋': 'kg_sekishusai', '石舟齋': 'kg_sekishusai', '佐佐木小次郎': 'kg_kojiro', '小次郎': 'kg_kojiro', '宮本武藏': 'kg_musashi', '武藏': 'kg_musashi', '上泉信綱': 'kg_nobutsuna', '信綱': 'kg_nobutsuna',
    '吉岡清十郎': 'ek_seijuro', '清十郎': 'ek_seijuro', '吉岡傳七郎': 'ek_denshichiro', '傳七郎': 'ek_denshichiro', '小野善鬼': 'ek_zenki', '善鬼': 'ek_zenki', '根岸兔角': 'ek_tokaku', '兔角': 'ek_tokaku', '宍戶梅軒': 'ek_baiken', '梅軒': 'ek_baiken' };
  /* r3.745.0：百鬼夜行・龍篇（人物編號＝半身像代號 hk_*） */
  const BN_HK = { '滑瓢': 'hk_nurarihyon', '白霙': 'hk_shirami', '千代丸': 'hk_chiyomaru', '鈴': 'hk_suzu', '八咫烏': 'hk_yatagarasu', '淵音': 'hk_fuchine', '赫灼': 'hk_kakushaku', '沙霧': 'hk_sagiri', '腐化巨龍': 'hk_iwamori', '磐守': 'hk_iwamori' };
  const BN = { '蒼真': 'soma', '小雪': 'xue', '白丸': 'shiro', '茨木童子': 'ibaraki', '茨木': 'ibaraki', '葛葉': 'kuzuha', '役小角': 'enno', '汐音': 'shion', '源賴光': 'yorimitsu', '颯': 'hayate',
    '建御雷': 'takemikazuchi', '小太': 'kota', '鐵心': 'smith', '阿松': 'matsu', '權爺': 'gen', '勘婆': 'okan', '文也': 'fumiya', '道摩': 'doma', '河童長者': 'kappa_elder', '須佐之男': 'susanoo',
    '酒吞童子': 'shuten', '酒吞': 'shuten', '綾小路景綱': 'kagetsuna', '景綱': 'kagetsuna', '茂兵衛爺': 'mohei', '狐族長者': 'fox_elder', '天狗長者': 'tengu_elder', '白衣的巫女': 'yuki', '雪': 'yuki', '平八': 'heihachi', '岩藏': 'iwakura',
    '牛若丸': 'ushiwaka', '伊邪那美': 'izanami', '綿津見': 'watatsumi', '冬乃': 'fuyuno', '八絃': 'yatsuo', '弁慶': 'benkei', '時雨': 'shigure', '傳送役・時雨': 'shigure', '五平': 'gohei', '鬼鍛冶權六': 'gonroku', '權六': 'gonroku',
    '長壁姬': 'osakabe', '源義經': 'yoshitsune', '鬼灘': 'onada', '道滿': 'doman', '年輕的陰陽師': 'doman', '澄岳': 'chogaku', '宗八': 'sohachi', '鬼王': 'oniou', '雷獸': 'raiju', '花澄': 'hanasumi', '砂狐': 'sagitsune',
    '阿德婆婆': 'otoku', '阿德': 'otoku', '蓬庵': 'hoan', '汀江': 'migiwae', '潮丸的娘': 'migiwae', '巡檢孫六': 'magoroku', '孫六': 'magoroku', '九尾': 'kyubi', '鬼族使者': 'oni_envoy', '阿紺': 'okon', '染布的阿紺': 'okon', '爐火女神': 'hearth_goddess',
    '海邊的河童': 'kappa_sea', '安倍晴明': 'seimei', '晴明': 'seimei', '阿春': 'oharu', '劍士的亡魂': 'swordsman_ghost', '鎌鼬': 'kamaitachi', '鎌鼬長兄': 'kamaitachi', '阿菊': 'kiku', '嵐丸的殘影': 'arashimaru', '嵐丸': 'arashimaru', '澪的回聲': 'mio', '澪': 'mio', '阿澄': 'sumi', '雪的殘影': 'yuki', '河童大將': 'kappa_general',
    '村長': 'village_chief', '鬼族守爐人': 'oni_keeper', '貓又': 'nekomata', '茶屋婆婆': 'teahouse_granny', '梅乃婆婆': 'umeno', '受傷的人魚': 'mermaid', '真穗': 'maho',
    '半兵衛': 'hanbei', '行商・半兵衛': 'hanbei', '潮丸': 'shiomaru', '甚藏': 'jinzo', '太吉': 'takichi', '挑夫太吉': 'takichi', '阿絹': 'okinu', '朔兵衛': 'sakubei', '千景': 'chikage', '鈴緒': 'suzuo', '冬馬': 'toma',
    '柚吉': 'yuzukichi', '小百合': 'sayuri', '蓮太': 'renta', '笹音': 'sasane', '太助': 'tasuke', '拉車的太助': 'tasuke', '槇之介': 'makinosuke', '小太郎': 'kotaro', '阿吉': 'akichi', '渡船夫': 'ferryman', '無名武士': 'nameless_samurai',
    '傘妖': 'kasaobake', '鬼族的母親': 'oni_mother', '織娘之女': 'weaver_girl', '葦穗村的長老': 'ashiho_elder', '士兵隊長': 'guard_captain', '道摩兵': 'doma_soldier', '道摩的副將': 'doma_general',
    '鬼族的孩子': 'oni_child', '鬼族的大叔': 'oni_uncle', '人類的攤販': 'vendor_human', '鬼族的攤販': 'vendor_oni', '老人': 'old_man', '陰陽頭': 'onmyo_head', '漁婦': 'fishwife', '掌櫃': 'innkeeper', '老闆娘': 'landlady',
    '老爺爺': 'grandpa', '放牛的孩子': 'cowherd', '前鬼': 'zenki', '後鬼': 'goki', '被綁住的小妖': 'bound_imp', '黑符陰陽師': 'kurofu', '黑符': 'kurofu', '玄符': 'kurofu', '仙鶴': 'crane', '人類代表': 'rep_human', '鬼族代表': 'rep_oni',
    '村婦': 'village_woman', '小河童': 'kappa_child', '鬼族的長老': 'oni_elder', '使者': 'messenger', '宿場的老闆': 'post_owner', '農婦': 'farm_wife', '玄朔': 'gensaku', '鐵藏': 'tetsuzo', '朱鷺': 'toki' };
  const BREQ = {};
  function bustKey(n) { const b = n && n[0] === '#' ? n.slice(1) : BN[n]; if (!b) return null;   /* r3.266.0：'#角色ID'＝直接指定半身像（同名不同人，例：搬運工阿吉 vs 河童阿吉） */ const k = 'bust_' + b; if (G.IMG[k]) return k;
    if (!BREQ[k]) { BREQ[k] = 1; G.ASSET.img(k, 'a/bust/' + k + '.webp?v=' + G.VER).catch(() => { BREQ[k] = 2; }); }   /* 還沒有圖的角色：記下失敗，之後不再等 */ return null; }
  const D = G.DLG = { list: null, i: 0, shown: 0, done: null, choice: null, log: false, skip: false, B: {},
    active() { return !!this.list; },
    get who() { const L = this.list && this.list[this.i]; return L && L.who; },
    start(list, done) { for (const e of G.E || []) if (e.st === 'dead' && !e.boss && !(e.t >= 200)) { e.t = 200; e.dHold = 200; }   /* r3.767.0：對話一開始，正在倒下的敵人直接跳到躺在地上那一格（對話中畫面不更新，會停在還站著的那格）；對話完再照常淡出 */
      if (G.ID && G.ID.norm) G.ID.norm(list);   /* r3.306.0：台詞可用人物編號（who:'xue' 或 'ibaraki|茨木'、c:'doman'），這裡換回顯示名＋半身像 */ const need = new Set(); const walk = A => { for (const L of A || []) { if (!L) continue; if (L.pid) need.add('#' + L.pid); else if (L.who && BN[L.who]) need.add(L.who); if (L.choice) for (const c of L.choice) walk(c.then); } }; walk(list);   /* r3.157.2：連選項分支一起先載半身像 */
      for (const n of need) bustKey(n); for (const n of [...need]) { const b = n[0] === '#' ? n.slice(1) : BN[n]; if (G.IMG['bust_' + b] || BREQ['bust_' + b] === 2) need.delete(n); } this.hold = need.size ? { names: [...need], t: G.t } : null;   /* 半身像沒載好前先等（最多 0.6 秒），不再出現第一句沒頭像 */
      this.list = list.slice(); this.i = 0; this.done = done; this.skip = false; this.log = false; G.IN.stick = null; this.prep(); },
    prep() {
      while (this.list && this.list[this.i] && this.list[this.i].do) { const f = this.list[this.i].do; this.i++; f(); }
      const L = this.list && this.list[this.i]; this.shown = 0; this.choice = L && L.choice ? L.choice : null;
      if (!L) return this.finish();
      if (L.text) { const lg = G.SAVE.data.log; lg.push([L.who || '', L.text]); if (lg.length > 60) lg.splice(0, lg.length - 60); }
    },
    finish() { const d = this.done; this._endT = G.t; this.list = null; this.choice = null; G.SAVE.markDirty(); G.SAVE.flush(); d && d(); },
    advance() { const L = this.list && this.list[this.i]; if (!L || this.choice) return;
      if (this.shown < L.text.length) { this.shown = L.text.length; return; }
      this.i++; if (this.i >= this.list.length) this.finish(); else this.prep(); },
    step() { if (!this.list) return; const L = this.list[this.i]; if (!L || !L.text) return;
      if (this.shown < L.text.length) this.shown = Math.min(L.text.length, this.shown + SPEED[G.SAVE.data.textSpeed]);
      else if (this.skip && !this.choice && G.t % 6 === 0) this.advance(); },
    tap(p) { if (this.hold) return;
      const B = this.B, hit = G.UI.hit;
      if (this.log) { this.log = false; return; }
      if (B.log && hit(p, B.log)) { this.log = true; return; }
      if (B.skip && hit(p, B.skip)) { this.skip = !this.skip; return; }
      if (this.choice) { const ch = this.choice;
        for (let k = 0; k < ch.length; k++) { const c = ch[k]; if (!hit(p, (this.CR && this.CR.n === ch.length && this.CR.r[k]) || choiceRect(k, ch.length))) continue;
          if (c.set) G.SAVE.data.flags[c.set] = true;
          G.SAVE.data.log.push(['▶', c.label]); this.list.splice(this.i, 1, ...(c.then || [])); if (this.i >= this.list.length) this.finish(); else this.prep(); return; }
        return; }
      this.skip = false; this.advance();
    }
  };
  const box = () => { const w = Math.min(G.LW - 32 - G.SAFE.l - G.SAFE.r, 800), h = Math.round(116 * Math.max(1, G.FS() * 1.06)); return { x: (G.LW - w) / 2, y: G.LH - h - 12 - G.SAFE.b, w, h }; };
  const choiceRect = (k, n) => { const w = Math.min(560, G.LW - 80), h = 44, top = G.LH * 0.5 - (n * 54) / 2; return { x: (G.LW - w) / 2, y: top + k * 54, w, h }; };
  /* r3.90.0：選項文字太長時先縮字（15→12），還放不下就分兩行（不再超出選項框） */
  function choiceLabel(t, b) { const fs = G.FS(), maxW = b.w - 28, cx = b.x + b.w / 2, cy = b.y + b.h / 2 + 1;
    for (let s = 15; s >= 12; s--) { ctx.font = `900 ${s * fs}px ${G.FONT_S}`; if (ctx.measureText(t).width <= maxW) return G.txt(t, cx, cy, s, G.C.ink, 'center', G.FONT_S, 900); }
    ctx.font = `900 ${12 * fs}px ${G.FONT_S}`; const L = G.wrap(t, maxW), s2 = L.length > 2 ? 11 : 12, lh = Math.min(17, (b.h - 6) / Math.min(2, L.length));
    if (L.length > 2) { ctx.font = `900 ${11 * fs}px ${G.FONT_S}`; const L2 = G.wrap(t, maxW); L.length = 0; L.push(...L2.slice(0, 2)); if (L2.length > 2) L[1] = L[1].slice(0, -1) + '…'; }
    L.slice(0, 2).forEach((l, i) => G.txt(l, cx, cy + (i - (Math.min(2, L.length) - 1) / 2) * lh, s2, G.C.ink, 'center', G.FONT_S, 900)); }
  D.bustKey = bustKey;   /* r3.789.0：任務頁「可接」委託人頭像共用 */
  D.draw = function () { const hd = this.hold; if (hd) { if (G.t - hd.t > 36 || hd.names.every(n => G.IMG['bust_' + (n[0] === '#' ? n.slice(1) : BN[n])] || BREQ['bust_' + (n[0] === '#' ? n.slice(1) : BN[n])] === 2)) this.hold = null; else return; }
    const L = this.list && this.list[this.i]; if (!L) return;
    if (this.log) return drawLog();
    /* r3.207.0：選項不再另開畫面——對話框維持原樣（半身像、名字牌、上一句台詞都留著），選項排在框內下方；
     * 每個選項只有一小塊淡底＋◆，沒有長外框。選項短＝排成一橫排；放不下＝兩欄；再長＝一欄多列（框往上長高，不縮小）。 */
    if (this.choice) { const ch = this.choice, n = ch.length, fs = G.FS(), b0 = box(); let pv = null; for (let q = this.i - 1; q >= 0; q--) { const qq = this.list[q]; if (qq && qq.text) { pv = qq; break; } }
      const x = b0.x, w = b0.w, tx = x + 22, inW = w - 44, narr = !pv || !pv.who || pv.text[0] === '（'; ctx.font = `${narr ? 500 : 700} ${16 * fs}px ${G.FONT}`; const lines = (pv ? G.wrap(pv.text, x + w - tx - 26) : ['你要怎麼做？']).slice(0, 2);
      ctx.font = `900 ${15 * fs}px ${G.FONT_S}`; const ws = ch.map(c => ctx.measureText(c.label).width + 40 * fs), mx = Math.max(...ws), gap = 10;
      const CW = Math.round(230 * fs), CWL = Math.min(inW, Math.round(380 * fs)), per = Math.max(1, Math.floor((inW + gap) / (CW + gap)));   /* 選項固定寬（不隨畫面撐開）：短的 230、長的 380 兩行，整組置中 */
      const long = mx > CW, cols = long ? (n > 1 && 2 * CWL + gap <= inW ? 2 : 1) : Math.min(n, per, n === 4 ? 2 : n), cw0 = long ? CWL : CW, rows = Math.ceil(n / cols), RH = Math.round((long ? 40 : 32) * fs), optH = rows * RH + (rows - 1) * 6;
      const h = Math.max(b0.h, Math.round(26 + lines.length * 25 * fs + 10 + optH + 14)), y = b0.y + b0.h - h, pl = pv || { who: null, text: '' };
      busts(this, pl, x, y, w);
      const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, 'rgba(20,14,18,.93)'); g.addColorStop(1, 'rgba(10,7,10,.97)'); ctx.fillStyle = g; G.rr(x, y, w, h, 10); ctx.fill(); ctx.strokeStyle = 'rgba(227,194,122,.55)'; ctx.lineWidth = 1; G.rr(x + .5, y + .5, w - 1, h - 1, 10); ctx.stroke();
      const side = stage(this, pl), P = bustP(); if (pl.who) { ctx.font = `900 15px ${G.FONT_S}`; const nw = ctx.measureText(pl.who).width + 22, nx = side === 'R' ? x + w - P * 1.05 : side === 'L' ? x + P * 0.5 : (cast.L || cast.R) ? x + (w - nw) / 2 : tx - 4;   /* r3.767.0：說話的人沒有半身像、旁邊又有別人的半身像（變暗）時，名字牌放中間，不像是旁邊那張在講話 */ ctx.fillStyle = G.C.gold; G.rr(nx, y - 13, nw, 26, 13); ctx.fill(); G.txt(pl.who, nx + nw / 2, y, 15, '#1a1014', 'center', G.FONT_S, 900); }
      lines.forEach((ln, q) => G.txt(ln, tx, y + 34 + q * 25 * fs, 16, narr ? '#d6c9b2' : '#f6eddb', 'left', G.FONT, narr ? 500 : 700));
      const oy = y + h - 14 - optH, cw = cw0, gx = tx + (inW - (cw * cols + gap * (cols - 1))) / 2, R = []; ctx.fillStyle = 'rgba(227,194,122,.22)'; ctx.fillRect(tx, oy - 8, inW, 1);
      ch.forEach((c, k) => { const col = k % cols, row = Math.floor(k / cols), rn = Math.min(cols, n - row * cols), bx = gx + (cols - rn) * (cw + gap) / 2 + col * (cw + gap), by = oy + row * (RH + 6), pulse = 0.5 + 0.5 * Math.sin(G.t * 0.12 + k * 0.9); R.push({ x: bx, y: by - 3, w: cw, h: RH + 6 });
        ctx.fillStyle = 'rgba(255,255,255,.06)'; G.rr(bx, by, cw, RH, 6); ctx.fill(); G.txt('◆', bx + 14 * fs, by + RH / 2 + 1, 10, `rgba(243,217,138,${(0.55 + 0.45 * pulse).toFixed(2)})`, 'center', G.FONT, 700);
        if (ws[k] > cw) choiceLabel(c.label, { x: bx + 22 * fs, y: by, w: cw - 26 * fs, h: RH }); else G.txt(c.label, bx + 28 * fs, by + RH / 2 + 1, 15, G.C.ink, 'left', G.FONT_S, 900); });
      this.CR = { n, r: R }; const B = this.B; B.log = { x: x + w - 64, y: y - 30, w: 56, h: 24 }; B.skip = null; G.UI.pill(B.log, '記錄');
      return; }
    const { x, y, w, h } = box();
    busts(this, L, x, y, w);   // r3.145.0：半身頭像（框外上方）
    const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, 'rgba(20,14,18,.93)'); g.addColorStop(1, 'rgba(10,7,10,.97)');
    ctx.fillStyle = g; G.rr(x, y, w, h, 10); ctx.fill(); ctx.strokeStyle = 'rgba(227,194,122,.55)'; ctx.lineWidth = 1; G.rr(x + .5, y + .5, w - 1, h - 1, 10); ctx.stroke();
    let tx = x + 22; const side = stage(this, L), P = bustP();
    if (L.who) { ctx.font = `900 15px ${G.FONT_S}`; const nw = ctx.measureText(L.who).width + 22, nx = side === 'R' ? x + w - P * 1.05 : side === 'L' ? x + P * 0.5 : (cast.L || cast.R) ? x + (w - nw) / 2 : tx - 4;   /* r3.767.0：說話的人沒有半身像、旁邊又有別人的半身像（變暗）時，名字牌放中間，不像是旁邊那張在講話 */   /* 右側名字牌避開「跳過／記錄／快進」 */   // r3.145.0：名字牌在講話的人那一側
      ctx.fillStyle = G.C.gold; G.rr(nx, y - 13, nw, 26, 13); ctx.fill(); G.txt(L.who, nx + nw / 2, y, 15, '#1a1014', 'center', G.FONT_S, 900); }
    const narr = !L.who || L.text[0] === '（';
    const fs = G.FS(); ctx.font = `${narr ? 500 : 700} ${16 * fs}px ${G.FONT}`; const lines = G.wrap(L.text.slice(0, Math.floor(this.shown)), x + w - tx - 26);
    lines.slice(0, 3).forEach((ln, i) => G.txt(ln, tx, y + 34 + i * 25 * fs, 16, narr ? '#d6c9b2' : '#f6eddb', 'left', G.FONT, narr ? 500 : 700));
    if (this.shown >= L.text.length && (G.t >> 4) % 2) G.txt('▼', x + w - 20, y + h - 16, 11, G.C.gold, 'center');
    const B = this.B; B.log = { x: x + w - 128, y: y - 30, w: 56, h: 24 }; B.skip = { x: x + w - 64, y: y - 30, w: 56, h: 24 };
    G.UI.pill(B.log, '記錄'); G.UI.pill(B.skip, this.skip ? '快進中' : '快進', this.skip);
  };
  /* ---------- r3.145.0：半身頭像——位置在一段對話內固定（蒼真右、其他人左；第三人接替最久沒講話的一側），講話的人亮、其他人暗 ---------- */
  const faceOf = n => { if (!n) return null; const bk = bustKey(n); if (bk) return bk; if (FACE[n]) return FACE[n]; const PD = G.PARTY && G.PARTY.DEF; if (PD) for (const id in PD) if (PD[id].name === n && PD[id].face) return PD[id].face; return null; };
  const BUST = {}; let castL = null, cast = { L: null, R: null };
  Object.assign(BN, BN_DJ, BN_HK); D.BN = BN; D.castNow = () => cast;   /* r3.306.0：給 202_ids（人物總表、顯示編號）用 */
  function bustImg(k, dim) { const im = G.IMG[k]; if (!im) return null; const c0 = BUST[k]; if (c0 && c0.src === im) return dim ? c0.d : c0.c;   /* 有底色的頭像去背一次後快取 */
    let c = im; try { const cv = document.createElement('canvas'); cv.width = im.width; cv.height = im.height; const x = cv.getContext('2d'); x.drawImage(im, 0, 0); const d = x.getImageData(0, 0, cv.width, cv.height), a = d.data;
      if (a[3] > 200) { const r0 = a[0], g0 = a[1], b0 = a[2]; for (let i = 0; i < a.length; i += 4) { const dd = Math.abs(a[i] - r0) + Math.abs(a[i + 1] - g0) + Math.abs(a[i + 2] - b0); if (dd < 30) a[i + 3] = 0; else if (dd < 60) a[i + 3] = Math.round((dd - 30) / 30 * 255); } x.putImageData(d, 0, 0); c = cv; } } catch (e) {}
    let dc = c; try { const cv = document.createElement('canvas'); cv.width = c.width; cv.height = c.height; const x = cv.getContext('2d'); x.drawImage(c, 0, 0); const d = x.getImageData(0, 0, cv.width, cv.height), a = d.data;   /* 變暗版（不用 ctx.filter，iOS Safari 也能用） */
      for (let i = 0; i < a.length; i += 4) { const l = (a[i] + a[i + 1] + a[i + 2]) / 3; a[i] = (a[i] * 0.6 + l * 0.4) * 0.45; a[i + 1] = (a[i + 1] * 0.6 + l * 0.4) * 0.45; a[i + 2] = (a[i + 2] * 0.6 + l * 0.4) * 0.45; } x.putImageData(d, 0, 0); dc = cv; } catch (e) {}
    BUST[k] = { src: im, c, d: dc }; return dim ? dc : c; }
  const bustP = () => Math.round(Math.min(G.LH * 0.6, 300));
  const idOf = L => L.who || (L.pid ? '#' + L.pid : null);   /* r3.441.0：同一人＝同名字（換表情／造型的 pid 不同，原本被當成兩個人、左右各一格） */
  function stage(D, L) { if (D.list !== castL) { castL = D.list; cast = { L: null, R: null }; } const n = idOf(L), f = faceOf(L.pid ? '#' + L.pid : L.who); if (!n || !f) return null;
    for (const s of ['L', 'R']) if (cast[s] && cast[s].n === n) { cast[s].t = G.t; cast[s].f = f; return s; }   /* 半身像載好後換掉暫用的舊頭像 */
    const pf = n === '蒼真' ? 'R' : 'L', ot = pf === 'L' ? 'R' : 'L', s = !cast[pf] ? pf : !cast[ot] ? ot : (cast.L.t <= cast.R.t ? 'L' : 'R');
    cast[s] = { n, f, t: G.t }; return s; }
  function busts(D, L, x, y, w) { const P = bustP(), narr = !L.who || L.text[0] === '（'; const BH = G.BUSTHIDE; if (BH && BH.list === D.list && D.i - BH.i <= 2 && D.i >= BH.i && !L.who) return;   /* r3.800.0：劇情演出（G.SZFX.cue）後的旁白不畫半身像 */
    for (const s of ['L', 'R']) { const c = cast[s]; if (!c) continue; const on = !narr && c.n === idOf(L), im = bustImg(c.f, !on); if (!im) continue; const k = on ? 1 : 0.94, sz = P * k, bx = s === 'L' ? x + 8 : x + w - sz - 8, by = y + 18 - sz;
      ctx.save(); ctx.beginPath(); ctx.rect(bx - 4, by - 4, sz + 8, y + 18 - by + 4); ctx.clip();
      if (on && L.ghost) { L._t0 = L._t0 || G.t; ctx.globalAlpha = Math.min(0.7, (G.t - L._t0) / 70) * (0.82 + 0.18 * Math.sin(G.t * 0.07)); }   /* r3.709.0：ghost＝像記憶一樣慢慢浮現、半透明（無名線刻名） */
      const key = String(c.f || '').replace(/^bust_/, ''), z = BZ[key], fl = (s === 'R') !== BFL.has(key);   /* r3.696.0：朝左的圖反向、頭太小的放大（以頭頂為準） */
      if (fl) { ctx.translate(bx * 2 + sz, 0); ctx.scale(-1, 1); }
      if (z) { const zz = z[0], t = z[1] / 512, w2 = sz * zz; ctx.drawImage(im, bx - (w2 - sz) / 2, by + t * sz * (1 - zz) + (z[2] || 0) * sz, w2, w2); } else ctx.drawImage(im, bx, by, sz, sz); ctx.restore(); } }
  /* r3.696.0：外傳半身像檢查（規格：3/4 側面朝右、頭頂留 8%）——以下 33 張畫成朝左，左側直接畫會背對對方，改成反向；頭部明顯偏小的 7 張以頭頂為基準放大；牛頭人整張浮空下移 */
  const BFL = new Set(['ep_erik', 'ep_fisher', 'ep_guard', 'ep_isabella', 'ep_isabella_sad', 'ep_marco', 'ep_nun', 'ep_tavern', 'ep_vandermeer', 'gd_fenrir', 'gd_hraes', 'gd_loki', 'gd_odin', 'gd_oslin', 'gd_oslin_fallen', 'gd_sigrun', 'gd_sigrun_mark',
    'ol_athena_battle', 'ol_chimera', 'ol_medusa', 'ol_medusa_gaze', 'ol_minotaur', 'ol_nemean_lion', 'ol_polyphemus', 'ol_sphinx', 'ol_sphinx_fight', 'ol_zeus', 'ol_zeus_laugh', 'sk_hoplite', 'sk_hunter', 'sk_norse', 'vp_dracula', 'vp_dracula_true']);
  const BZ = { gd_soldier: [1.25, 10], gd_soldier_cpt: [1.2, 10], ts_kagetaka: [1.3, 31], ts_sukekuni: [1.3, 33], ol_athena: [1.25, 41], gd_skuld: [1.3, 8], gd_verdandi: [1.25, 4], ol_minotaur: [1, 41, 0.084] };
  /* r3.275.1：對話記錄改和紙卷：漆木牌標題、斑馬條、名字深色粗體；點任意處或 ✕ 返回 */
  function drawLog() { const UV = G.UIV2; if (!UV || !UV.card) return drawLog0();
    G.veil(0.7); const fs = G.FS(), W = Math.min(720, G.LW - 24 - G.SAFE.l - G.SAFE.r), x = (G.LW - W) / 2, y = 12 + G.SAFE.t, H = G.LH - 24 - G.SAFE.t - G.SAFE.b;
    UV.card(x, y, W, H); UV.plaque('對話記錄', x + 14, y + 12, 13);
    ctx.fillStyle = 'rgba(90,60,30,.12)'; ctx.beginPath(); ctx.arc(x + W - 26, y + 24, 17, 0, 6.283); ctx.fill(); G.txt('✕', x + W - 26, y + 25, 15, '#2a1d10', 'center', G.FONT, 800);
    const top = y + 22 * fs + 20, bot = y + H - 10, nx = x + 14, tx = x + 14 + 84 * fs, tw = x + W - 22 - tx, LH = 19 * fs;
    ctx.font = `500 ${13 * fs}px ${G.FONT}`; const rows = []; let hgt = 0;
    for (const [who, t] of G.SAVE.data.log.slice().reverse()) { const ln = G.wrap(t, tw), hh = ln.length * LH + 10; if (hgt + hh > bot - top) break; rows.unshift([who, ln, hh]); hgt += hh; }
    let yy = top; rows.forEach(([who, ln, hh], i) => { const ch = who === '▶'; UV.zebra(i, x + 8, yy, W - 16, hh - 2);
      if (ch) G.txt('選擇', nx + 4, yy + 5 + LH / 2, 11, '#8a765e', 'left', G.FONT, 700); else { const [nt, ns] = UV.fit(who, 78 * fs, 13, 900); G.txt(nt, nx + 4, yy + 5 + LH / 2, ns, '#5a3220', 'left', G.FONT_S, 900); }
      ln.forEach((s, j) => G.txt(s, tx, yy + 5 + LH / 2 + j * LH, 13, ch ? '#b8442f' : '#2a1d10', 'left', G.FONT, ch ? 700 : 500)); yy += hh; }); }
  function drawLog0() {
    G.veil(0.86); const x = Math.max(40, (G.LW - 700) / 2), top = 60 + G.SAFE.t, bot = G.LH - 34 - G.SAFE.b;
    G.txt('對話記錄', G.LW / 2, 28 + G.SAFE.t, 16, G.C.gold, 'center', G.FONT_S, 900);
    ctx.font = `500 ${13 * G.FS()}px ${G.FONT}`;
    const rows = []; let hgt = 0;   // 由最新往回塞，塞滿為止，再由上往下畫
    for (const [who, t] of G.SAVE.data.log.slice().reverse()) { const ln = G.wrap(t, G.LW - x * 2 - 90), hh = ln.length * 20 + 8; if (hgt + hh > bot - top) break; rows.unshift([who, ln]); hgt += hh; }
    let y = top;
    for (const [who, ln] of rows) { G.txt(who, x, y, 13, G.C.gold, 'left', G.FONT_S, 900); ln.forEach((s, i) => G.txt(s, x + 84, y + i * 20, 13, G.C.ink, 'left', G.FONT, 500)); y += ln.length * 20 + 8; }
    G.txt('點擊任意處返回', G.LW / 2, G.LH - 16 - G.SAFE.b, 11, G.C.dim, 'center', G.FONT, 500);
  }
})();
