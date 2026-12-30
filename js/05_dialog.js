/* ==========================================================================
 * 神諭之地 重製版 — 05_dialog.js
 * Version : r3.867.0  (2026-12-30)　人物站位、名牌與對話修正；21 位居民換新圖（頭身比例修正，阿紺、平八的娘、阿鈴、阿春、權太、小太郎、小六改用自己的圖，小六加半身像）；神木大小；外傳隊友台詞；測試頁新增立體模型感開關（預設關）
 * 舊版    : r3.859.0  (2026-12-28)　天下爭霸：三女神拆成三名武將、半身像換大圖、頭像方向、大型武將合戰大小、研究數量照研究所等級、談判重做（可要地、要名物）
 * 舊版    : r3.857.0  (2026-12-28)　修正對話重複播兩次、任務一次跳兩步；對話中同一個人不再站兩個；月夜城合戰第二波可以打完
 * 舊版    : r3.856.0  (2026-12-28)　進圖自動開演的任務改成排隊，一張圖一次只演一件（礁灣的海賊＋汐音的母親互卡）；前一段對話沒說完，後來的排隊，不再蓋掉；玩家追蹤哪件先演哪件；退潮、追海賊加箭頭
 * 舊版    : r3.851.0  (2026-12-26)　第七批任務 45 件、獵魔人亞瑟與塞拉（主線、支線、同行）、道場每件一條規則、終章夜晚、擊退任務補怪
 * 舊版    : r3.846.0  (2026-12-25)　第四批（劍豪的後來 8 段、道場、陌生人）＋後期難度調整＋介面與文字清理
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
    '柚吉': 'yuzukichi', '小六': 'koroku', '小百合': 'sayuri', '蓮太': 'renta', '笹音': 'sasane', '太助': 'tasuke', '拉車的太助': 'tasuke', '槇之介': 'makinosuke', '小太郎': 'kotaro', '阿吉': 'akichi', '渡船夫': 'ferryman', '無名武士': 'nameless_samurai',
    '傘妖': 'kasaobake', '鬼族的母親': 'oni_mother', '織娘之女': 'weaver_girl', '葦穗村的長老': 'ashiho_elder', '士兵隊長': 'guard_captain', '道摩兵': 'doma_soldier', '道摩的副將': 'doma_general',
    '鬼族的孩子': 'oni_child', '鬼族的大叔': 'oni_uncle', '人類的攤販': 'vendor_human', '鬼族的攤販': 'vendor_oni', '老人': 'old_man', '陰陽頭': 'onmyo_head', '漁婦': 'fishwife', '掌櫃': 'innkeeper', '老闆娘': 'landlady',
    '老爺爺': 'grandpa', '放牛的孩子': 'cowherd', '前鬼': 'zenki', '後鬼': 'goki', '形代御前': 'h_katashiro', '道反之大神・荒魂': 'h_chigaeshi', '被綁住的小妖': 'bound_imp', '黑符陰陽師': 'kurofu', '黑符': 'kurofu', '玄符': 'kurofu', '仙鶴': 'crane', '人類代表': 'rep_human', '鬼族代表': 'rep_oni',
    '村婦': 'village_woman', '小河童': 'kappa_child', '鬼族的長老': 'oni_elder', '使者': 'messenger', '宿場的老闆': 'post_owner', '農婦': 'farm_wife', '玄朔': 'gensaku', '鐵藏': 'tetsuzo', '朱鷺': 'toki' };
  /* r3.843.0：原本只有對話、沒有半身像的人——居民、委託人沿用現有的半身像（站在地圖上的人跟用同一張人物圖的半身像對齊）；專屬臉不借給別人。
   *  跟 BN 分開放：BN 同時是人物編號（同一個代號＝同一個人，地圖上只留一位），這裡只是共用臉 */
  const BN_R = { '農夫': 'res_farmer_jp', '村民': 'res_farmer_jp', '東村的人': 'res_farmer_jp', '茂作的哥哥': 'res_farmer_jp', '逃難的村民': 'res_refugee_jp',
    '茶屋老闆娘': 'landlady', '茶食攤': 'landlady', '旅店老闆娘': 'landlady', '旅籠老闆': 'post_owner', '茶屋老闆': 'innkeeper', '小孩': 'cowherd', '孩子': 'cowherd', '缺門牙的孩子': 'cowherd',
    '渡船頭': 'ferryman', '船夫': 'ferryman', '船頭・與作': 'ferryman', '商人': 'vendor_human', '鹽商': 'vendor_human', '賣布的人': 'vendor_human', '賣糰子的與吉': 'vendor_human', '迷路的貨郎': 'vendor_human',
    '漁夫的妻子': 'fishwife', '平八的娘': 'farm_wife', '阿鈴的母親': 'farm_wife', '阿鈴': 'village_woman', '多吉的妻子': 'village_woman', '布街的人': 'village_woman', '漁村的老漁夫': 'grandpa', '老鐵匠・又兵衛': 'old_man',
    '老婆婆': 'teahouse_granny', '阿久婆婆': 'otoku', '阿常婆婆': 'otoku', '芳庵': 'hoan', '鷺狐': 'sagitsune', '石工頭・權太': 'porter_akichi', '驛卒': 'messenger', '僧兵': 'res_monk_jp', '僧兵隊長': 'res_monk_jp',
    '老河童': 'kappa_elder', '河童長老': 'kappa_elder', '天狗長老': 'tengu_elder', '買鹽的鬼': 'oni_uncle', '醉鬼': 'oni_uncle', '阿岩': 'oni_keeper', '鬼族孩子': 'oni_child', '鬼族的老人': 'oni_elder', '被抓的小妖': 'bound_imp',
    '道摩軍兵': 'doma_soldier', '逃出來的小兵': 'doma_soldier', '大禍津日': 'b_omagatsuhi', '大禍津日神・幻影': 'b_omagatsuhi', '蚩尤': 'chiyou',
    '軒轅劍君': 'av_xuanyuan', '印龍君': 'av_kongtong', '百草仙姑': 'av_shennong', '忘弦樂君': 'av_fuxi', '補天神女': 'av_nuwa', '鏡中人': 'av_kunlun', '化妖仙翁': 'av_lianyao', '七曜神將': 'av_haotian', '東皇神女': 'av_donghuang', '開天戰神': 'av_pangu',
    '洛基的影子': 'gd_loki_abyss', '蘇爾特的影子': 'gd_surtr_abyss', '克洛諾斯的影子': 'kronos', '許珀里翁的影子': 'hyperion', '伊阿珀托斯的影子': 'iapetus', '蚩尤的影子': 'chiyou', '屠剛的影子': 'sz_tu_gang', '洛千機的影子': 'luo_qianji',
    '商隊的車夫': 'sz_folk_driver', '官兵': 'sz_gate_officer', '哨所的官兵': 'sz_gate_officer',
    /* r3.845.0：2026-12-25 交的 26 張 */
    '樵夫': 'res_woodcutter_jp', '獵戶': 'res_hunter_jp', '巡邏的捕快': 'res_constable_jp', '巡檢': 'res_constable_jp', '瞭望台的哨兵': 'res_guard_jp', '守衛': 'res_guard_jp', '衛兵': 'res_guard_jp', '足輕': 'res_guard_jp', '神社士兵': 'res_guard_jp', '士兵': 'res_guard_jp', '哨所的士兵': 'res_guard_jp', '槍足輕': 'res_guard_jp', '弓足輕': 'res_guard_jp',
    '小道場的館主': 'res_dojo_master', '神社的巫女': 'res_miko_jp', '商隊領隊': 'res_caravan_jp', '商隊老闆': 'res_caravan_jp', '浪人': 'res_ronin_jp', '手下': 'res_ronin_jp', '踢館者': 'res_ronin_jp', '浪人頭': 'res_ronin_boss_jp', '漁夫': 'res_fisher_jp', '釣魚的居民': 'res_fisher_jp', '前海賊': 'res_bandit_jp',
    '舊門生': 'res_disciple_jp', '吉岡門人': 'res_disciple_jp', '藥舖學徒': 'res_apprentice_jp', '東村青年': 'res_youth_jp', '路人': 'res_youth_jp', '礦工': 'res_youth_jp', '旅人': 'res_youth_jp', '西村的人': 'res_youth_jp', '商隊的夥計': 'res_youth_jp',
    '山賊': 'res_bandit_jp', '受傷的山賊': 'res_bandit_jp', '山賊頭': 'res_bandit_jp', '野盜': 'res_bandit_jp', '海賊': 'res_bandit_jp', '鐵頭甚五郎': 'res_bandit_jp', '黑帆鮫島': 'res_bandit_jp', '虎皮源八': 'res_ronin_boss_jp', '假角的熊五郎': 'res_ronin_boss_jp', '鍛冶': 'res_smith_jp', '鬼族哨兵': 'oni_guard', '守門的鬼': 'oni_guard', '鬼族': 'oni_guard',
    '木匠多吉': 'carpenter', '梢葉': 'kozueha', '鬼女': 'kijo', '老野狐': 'old_fox', '狐嫁新娘': 'fox_bride', '神子上典膳': 'tenzen', '阿直': 'naoki_jp', '咒壇的陰陽師': 'camp_onmyoji', '沙鬼將': 'camp_shagui', '牛鬼': 'camp_ushioni', '吸血鬼新娘': 'vp_bride', '窟之鬼王': 'cave_oni_king', '守塔老兵': 'sz_veteran', '道摩的陰陽大將': 'doma_general', '守路障的士兵': 'gd_soldier', '武士': 'gd_soldier', '福金': 'huginn', '渡鴉': 'huginn', '渡鴉（福金）': 'huginn' };
  /* 神州（終章）同名的人用中國服裝的那一張 */
  const BN_SZ = { '獵戶': 'sz_folk_hunter', '漁夫': 'sz_folk_fisher', '小孩': 'res_child_cn', '孩子': 'res_child_cn', '村民': 'sz_folk_grocer', '商人': 'sz_folk_grocer', '農夫': 'sz_folk_driver', '船夫': 'sz_folk_boatman', '採藥少女': 'sz_folk_herbalist', '山賊': 'sz_bandit_second', '商隊老闆': 'sz_caravan_boss', '士兵': 'sz_gate_officer', '路人': 'sz_folk_grocer', '捕快': 'sz_gate_officer', '鍛冶': 'sz_folk_smith' };
  const bOf = n => n[0] === '#' ? n.slice(1) : (BN_SZ[n] && G.SZM && G.SZM.SCN && G.SC && G.SZM.SCN[G.SC.id] ? BN_SZ[n] : BN[n] || BN_R[n]);
  const BREQ = {};
  function bustKey(n) { const b = n ? bOf(n) : null; if (!b) return null;   /* r3.266.0：'#角色ID'＝直接指定半身像（同名不同人，例：搬運工阿吉 vs 河童阿吉） */ const k = 'bust_' + b; if (G.IMG[k]) return k;
    if (!BREQ[k]) { BREQ[k] = 1; G.ASSET.img(k, 'a/bust/' + k + '.webp?v=' + G.VER).catch(() => { BREQ[k] = 2; }); }   /* 還沒有圖的角色：記下失敗，之後不再等 */ return null; }
  const D = G.DLG = { list: null, i: 0, shown: 0, done: null, choice: null, log: false, skip: false, B: {},
    active() { return !!this.list; },
    /* 別處又要開一段對話，而現在這段還沒說完：排在後面，說完再開（原本直接蓋掉，前一段的「說完之後」永遠不會發生，任務就卡住）。
     * 這段對話自己的動作（選項、do）開的不算，照舊接著開；換了圖就作廢 */
    later: [], late(list, done) { if (!Array.isArray(list)) return false; const t = L => { const x = (L || []).find(l => l && (l.text || l.choice)); return x && (x.text || (x.choice[0] || {}).label); }, rk = t(list) + '|' + list.length;
      if (!this.list || this._in) { this.rk = rk; return false; } if (this.rk === rk) return true;   /* 正在說的就是這一段：不再排一次 */
      if (this.later.length < 8 && !this.later.some(q => q.list === list || (q.k && q.k === t(list) && q.n === list.length))) this.later.push({ list, done, k: t(list), n: list.length, map: G.SC && G.SC.id }); return true; },
    pump() { if (this.list) return; const id = G.SC && G.SC.id; while (this.later.length) { const q = this.later.shift(); if (q.map === id) return this.start(q.list, q.done); } },
    get who() { const L = this.list && this.list[this.i]; return L && L.who; },
    start(list, done) { for (const e of G.E || []) if (e.st === 'dead' && !e.boss && !(e.t >= 200)) { e.t = 200; e.dHold = 200; }   /* r3.767.0：對話一開始，正在倒下的敵人直接跳到躺在地上那一格（對話中畫面不更新，會停在還站著的那格）；對話完再照常淡出 */
      if (G.ID && G.ID.norm) G.ID.norm(list);   /* r3.306.0：台詞可用人物編號（who:'xue' 或 'ibaraki|茨木'、c:'doman'），這裡換回顯示名＋半身像 */ const need = new Set(); const walk = A => { for (const L of A || []) { if (!L) continue; if (L.pid) need.add('#' + L.pid); else if (L.who && bOf(L.who)) need.add(L.who); if (L.choice) for (const c of L.choice) walk(c.then); } }; walk(list);   /* r3.157.2：連選項分支一起先載半身像 */
      for (const n of need) bustKey(n); for (const n of [...need]) { const b = bOf(n); if (G.IMG['bust_' + b] || BREQ['bust_' + b] === 2) need.delete(n); } this.hold = need.size ? { names: [...need], t: G.t } : null;   /* 半身像沒載好前先等（最多 0.6 秒），不再出現第一句沒頭像 */
      this.list = list.slice(); this.i = 0; this.done = done; this.skip = false; this.log = false; G.IN.stick = null; this.prep(); },
    prep() {
      while (this.list && this.list[this.i] && this.list[this.i].do) { const f = this.list[this.i].do; this.i++; const in0 = this._in; this._in = 1; try { f(); } finally { this._in = in0; } }
      const L = this.list && this.list[this.i]; this.shown = 0; this.choice = L && L.choice ? L.choice : null;
      if (!L) return this.finish();
      if (L.text) { const lg = G.SAVE.data.log; lg.push([L.who || '', L.text]); if (lg.length > 60) lg.splice(0, lg.length - 60); }
    },
    finish() { const d = this.done; this._endT = G.t; this.list = null; this.choice = null; G.SAVE.markDirty(); G.SAVE.flush(); d && d(); this.pump(); },
    advance() { const L = this.list && this.list[this.i]; if (!L || this.choice) return;
      if (this.shown < L.text.length) { this.shown = L.text.length; return; }
      this.i++; if (this.i >= this.list.length) this.finish(); else this.prep(); },
    step() { if (!this.list) return; const L = this.list[this.i]; if (!L || !L.text) return;
      if (this.shown < L.text.length) this.shown = Math.min(L.text.length, this.shown + SPEED[G.SAVE.data.textSpeed]);
      else if (this.skip && !this.choice && G.t % 6 === 0) this.advance(); },
    tap(p) { if (this.hold) return;
      const B = this.B, hit = G.UI.hit;
      if (this.log) return G.MENU.down(p);   /* 對話記錄：捲動、返回交給水墨頁（04 的移動／放開也會轉過去） */
      if (B.log && hit(p, B.log)) { this.log = true; this.skip = false; logN = 2; return; }
      if (B.skip && hit(p, B.skip)) { this.skip = !this.skip; return; }
      if (this.choice) { const ch = this.choice;
        for (let k = 0; k < ch.length; k++) { const c = ch[k]; if (!hit(p, (this.CR && this.CR.n === ch.length && this.CR.r[k]) || choiceRect(k, ch.length))) continue;
          if (c.set) G.SAVE.data.flags[c.set] = true;
          G.SAVE.data.log.push(['▶', c.label]); this.list.splice(this.i, 1, ...(c.then || [])); if (this.i >= this.list.length) this.finish(); else this.prep(); return; }
        return; }
      this.skip = false; this.advance();
    }
  };
  /* 選項排法：回傳 { s 字級, w 各寬, rows 每行有誰, two 要折兩行的 }
   * 1. 基本寬度 BW（六個字）：同一組裡不超過 1.6 倍的選項全部一樣寬；只有很長的句子用自己的寬度。
   * 2. 一行放得下就一行（字 16 → 15 → 14 依序試），字放在格子中間；分行時字靠左，上下對齊。
   *    三個以內還差一點的，短的可以縮到 100。
   * 3. 放不下：沒有長句的排成等寬格子（各行個數最平均，靠右對齊）；有長句的分行後每行拉到同寬，左右切齊。 */
  const BW = 140; let FK = '', FV = null; function flow(L, inW, fs) { const key = L.join('\n') + '|' + Math.round(inW) + '|' + fs; if (key === FK) return FV; const n = L.length, all = L.map((_, i) => i), sum = q => q.reduce((a, b) => a + b, 0); let best = null;
    const SZ = [[16, 40, 8], [15, 38, 7], [14, 36, 6]].map(([s, pad, gap]) => { ctx.font = `900 ${s * fs}px ${G.FONT_S}`; const base = BW * fs, lim = base * 1.6, two = [], nat = L.map((t, i) => { const q = ctx.measureText(t).width + pad * fs; if (q > inW) two[i] = 1; return Math.min(inW, q); }), sh = nat.filter(q => q <= lim), eq = Math.max(base, ...sh), w = nat.map(q => q <= lim ? eq : q), fit = q => sum(q) + (n - 1) * gap <= inW + .5; return { s, gap, two, nat, sh, eq, w, fit, base }; });
    /* 一行：先求一樣寬（字可以縮一點），再求基本寬度，最後三個以內的短選項可以縮到 100 */
    for (const F of [q => q.w, q => q.nat.map(v => Math.max(q.base, v)), n < 4 ? q => q.nat.map(v => Math.max(100 * fs, v)) : null]) { if (best || !F) continue; const q = SZ.find(q => q.fit(F(q))); if (q) best = { s: q.s, w: F(q), rows: [all], two: q.two, gap: q.gap, nat: q.nat, n: 1 }; }
    if (!best) for (const { s, gap, two, nat, sh, eq, w } of SZ) { let o; if (sh.length === n) { const col = e => Math.max(1, Math.floor((inW + gap) / (e + gap))), e2 = Math.max(100 * fs, ...nat), ce = Math.ceil(n / col(eq)) > 2 && Math.ceil(n / col(e2)) < Math.ceil(n / col(eq)) ? e2 : eq, r = Math.ceil(n / col(ce)), k = Math.ceil(n / r), rows = []; for (let a = 0; a < n; a += k) rows.push(all.slice(a, a + k)); o = { s, w: nat.map(() => ce), rows, two, gap, nat, n: rows.length }; }
      else { const memo = {}, cut = a => { if (a >= n) return { n: 0, e: 0, r: [] }; if (memo[a]) return memo[a]; let b = null, x = -gap; for (let k = a; k < n; k++) { x += w[k] + gap; if (x > inW + .5 && k > a) break; const q = cut(k + 1), m = q.n + 1, e = q.e + (inW - x) ** 2; if (!b || m < b.n || (m === b.n && e < b.e)) b = { n: m, e, r: [all.slice(a, k + 1), ...q.r] }; } return memo[a] = b; }, c = cut(0), v = w.slice(), W = Math.max(...c.r.map(q => sum(q.map(k => w[k])) + (q.length - 1) * gap));
        for (const q of c.r) { const e = (W - sum(q.map(k => w[k])) - (q.length - 1) * gap) / q.length; for (const k of q) v[k] += e; } o = { s, w: v, rows: c.r, two, gap, nat, n: c.n + two.filter(Boolean).length }; }
      if (!best || o.n < best.n) best = o; }
    FK = key; return FV = best; }
  const plate = (n, x, y, w) => { const k = G.FS(); G.SUMI.one('red', x - 12, y + 3 - 17 * k, w + 26, 32 * k, 14); G.txt(n, x + w / 2 + 1, y + 3, 17, '#FFF0D0', 'center', G.FONT_S, 900); };   /* 名牌：朱紅一筆 */
  const pill = D.pill = (b, t, on) => G.SUMI.btn(b.x, b.y - 1, b.w, b.h - 1, t, on, 0, 13);   /* 記錄／快進／跳過（106 共用） */
  /* 墨框高度：兩行字（一行字＋一排選項也是這個高度，不會跳）；這段對話裡有三行的台詞才用三行的高度，整段固定 */
  let boxL = null, boxK = '', boxN = 2; const box = () => { const fs = G.FS(), w = Math.min(G.LW - 32 - G.SAFE.l - G.SAFE.r, 800), key = w + '|' + fs; if (D.list !== boxL || key !== boxK || (D.list && D.list.length !== boxL._n)) { boxL = D.list; boxK = key; boxN = 2; if (boxL) { boxL._n = boxL.length; ctx.font = `700 ${17 * fs}px ${G.FONT_S}`; for (const q of boxL) if (q && q.text && q.text.length > 24 && G.wrap(q.text, w - 48).length > 2) { boxN = 3; break; } } }
    const h = Math.round(36 + 4 * fs + 26 * fs * boxN); return { x: (G.LW - w) / 2, y: G.LH - h - 4 - G.SAFE.b, w, h }; };
  const choiceRect = (k, n) => { const w = Math.min(560, G.LW - 80), h = 44, top = G.LH * 0.5 - (n * 54) / 2; return { x: (G.LW - w) / 2, y: top + k * 54, w, h }; };
  /* r3.90.0：選項文字太長時先縮字（15→12），還放不下就分兩行（不再超出選項框） */
  function choiceLabel(t, b) { const fs = G.FS(), maxW = b.w, cx = b.x, cy = b.y + b.h / 2 + 1, ink = '#FFF0D0';
    for (let s = 15; s >= 12; s--) { ctx.font = `900 ${s * fs}px ${G.FONT_S}`; if (ctx.measureText(t).width <= maxW) return G.txt(t, cx, cy, s, ink, 'left', G.FONT_S, 900); }
    ctx.font = `900 ${12 * fs}px ${G.FONT_S}`; const L = G.wrap(t, maxW), s2 = L.length > 2 ? 11 : 12, lh = Math.min(17, (b.h - 6) / Math.min(2, L.length));
    if (L.length > 2) { ctx.font = `900 ${11 * fs}px ${G.FONT_S}`; const L2 = G.wrap(t, maxW); L.length = 0; L.push(...L2.slice(0, 2)); if (L2.length > 2) L[1] = L[1].slice(0, -1) + '…'; }
    L.slice(0, 2).forEach((l, i) => G.txt(l, cx, cy + (i - (Math.min(2, L.length) - 1) / 2) * lh, s2, ink, 'left', G.FONT_S, 900)); }
  D.bustKey = bustKey;   /* r3.789.0：任務頁「可接」委託人頭像共用 */
  D.draw = function () { const hd = this.hold; if (hd) { if (G.t - hd.t > 36 || hd.names.every(n => G.IMG['bust_' + bOf(n)] || BREQ['bust_' + bOf(n)] === 2)) this.hold = null; else return; }
    const L = this.list && this.list[this.i]; if (!L) return;
    if (this.log) return drawLog();
    /* 選項不另開畫面：對話框維持原樣（半身像、名牌、上一句都留著），選項排在下方、靠右。
     * 寬度與換行見 flow；行數多的框往上長高。 */
    if (this.choice) { const ch = this.choice, n = ch.length, fs = G.FS(), b0 = box(); let pv = null; for (let q = this.i - 1; q >= 0; q--) { const qq = this.list[q]; if (qq && qq.text) { pv = qq; break; } }
      const x = b0.x, w = b0.w, tx = x + 22, inW = w - 44, narr = !pv || !pv.who || pv.text[0] === '（'; ctx.font = `${narr ? 500 : 700} ${17 * fs}px ${G.FONT_S}`; const lines = (pv ? G.wrap(pv.text, x + w - tx - 26) : ['你要怎麼做？']).slice(0, 3);
      const F = flow(ch.map(c => c.label), inW, fs), nr = F.rows.length, mxH = G.LH - G.SAFE.t - 10 - 46 - lines.length * 26 * fs, GY = nr > 3 ? 4 : 7, RH = Math.max(20, Math.min(Math.round(32 * fs), Math.floor((mxH - (nr - 1) * GY) / nr))), optH = F.rows.length * RH + (F.rows.length - 1) * GY;
      const h = Math.max(b0.h, Math.round(22 + lines.length * 26 * fs + 4 + optH + 8)), y = b0.y + b0.h - h, pl = pv || { who: null, text: '' };
      busts(this, pl, x, y, w);
      G.SUMI.shore(y + 12);
      const side = stage(this, pl), P = bustP(); if (pl.who) { ctx.font = `900 ${17 * G.FS()}px ${G.FONT_S}`; const nw = ctx.measureText(pl.who).width + 22, nx = side === 'R' ? x + w - P * 1.05 : side === 'L' ? x + P * 0.5 : (cast.L || cast.R) ? x + (w - nw) / 2 : tx - 4;   /* r3.767.0：說話的人沒有半身像、旁邊又有別人的半身像（變暗）時，名字牌放中間，不像是旁邊那張在講話 */ plate(pl.who, nx, y, nw); }
      lines.forEach((ln, q) => G.txt(ln, tx, y + 22 + (q + .6) * 26 * fs, 17, narr ? '#CDBFA2' : '#FFF0D0', 'left', G.FONT_S, narr ? 500 : 700));
      const oy = y + h - 8 - optH, R = []; F.rows.forEach((row, ri) => { let bx = tx + inW - row.reduce((a, k) => a + F.w[k], 0) - (row.length - 1) * F.gap; const by = oy + ri * (RH + GY);
        for (const k of row) { const cw = F.w[k], pulse = .5 + .5 * Math.sin(G.t * .12 + k * .9); R[k] = { x: bx - 3, y: by - 3, w: cw + 6, h: RH + 6 };
          ctx.save(); ctx.globalAlpha *= .17; G.SUMI.one('cream', bx, by, cw, RH, 12); ctx.restore(); const ix = F.rows.length < 2 && !F.two[k] ? Math.max(0, (cw - F.nat[k]) / 2) : 0; G.INKP.dia(bx + ix + 16 * fs, by + RH / 2, 4.2 * fs, `rgba(226,86,60,${(.65 + .35 * pulse).toFixed(2)})`);
          if (F.two[k]) choiceLabel(ch[k].label, { x: bx + 28 * fs, y: by, w: cw - 38 * fs, h: RH }); else G.txt(ch[k].label, bx + ix + 28 * fs, by + RH / 2 + 1, F.s, '#FFF0D0', 'left', G.FONT_S, 900); bx += cw + F.gap; } });
      this.CR = { n, r: R }; const B = this.B; B.log = { x: x + w - 64, y: y - 10, w: 56, h: 24 }; B.skip = null; pill(B.log, '記錄');
      return; }
    const { x, y, w, h } = box();
    busts(this, L, x, y, w);   // r3.145.0：半身頭像（框外上方）
    G.SUMI.shore(y + 12);
    let tx = x + 22; const side = stage(this, L), P = bustP();
    if (L.who) { ctx.font = `900 ${17 * G.FS()}px ${G.FONT_S}`; const nw = ctx.measureText(L.who).width + 22, nx = side === 'R' ? Math.min(x + w - P * 1.05, x + w - 216 - nw) : side === 'L' ? x + P * 0.5 : (cast.L || cast.R) ? x + (w - nw) / 2 : tx - 4;   /* r3.767.0：說話的人沒有半身像、旁邊又有別人的半身像（變暗）時，名字牌放中間，不像是旁邊那張在講話 */   /* 右側名字牌避開「跳過／記錄／快進」 */   // r3.145.0：名字牌在講話的人那一側
      plate(L.who, nx, y, nw); }
    const narr = !L.who || L.text[0] === '（';
    const fs = G.FS(); ctx.font = `${narr ? 500 : 700} ${17 * fs}px ${G.FONT_S}`; const lines = G.wrap(L.text.slice(0, Math.floor(this.shown)), x + w - tx - 26);
    lines.slice(0, 3).forEach((ln, i) => G.txt(ln, tx, y + 22 + (i + .6) * 26 * fs, 17, narr ? '#CDBFA2' : '#FFF0D0', 'left', G.FONT_S, narr ? 500 : 700));
    if (this.shown >= L.text.length && (G.t >> 4) % 2) G.txt('▼', x + w - 20, y + h - 16, 11, G.C.gold, 'center');
    const B = this.B; B.log = { x: x + w - 128, y: y - 10, w: 56, h: 24 }; B.skip = { x: x + w - 64, y: y - 10, w: 56, h: 24 };
    pill(B.log, '記錄'); pill(B.skip, this.skip ? '快進中' : '快進', this.skip);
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
    for (const s of ['L', 'R']) { const c = cast[s]; if (!c) continue; const on = !narr && c.n === idOf(L), im = bustImg(c.f, !on); if (!im) continue; const k = on ? 1 : 0.94, sz = P * k, bx = s === 'L' ? x + 8 : x + w - sz - 8, by = y + 12 - sz;
      ctx.save(); ctx.beginPath(); ctx.rect(bx - 4, by - 4, sz + 8, y + 12 - by + 4); ctx.clip();
      if (on && L.ghost) { L._t0 = L._t0 || G.t; ctx.globalAlpha = Math.min(0.7, (G.t - L._t0) / 70) * (0.82 + 0.18 * Math.sin(G.t * 0.07)); }   /* r3.709.0：ghost＝像記憶一樣慢慢浮現、半透明（無名線刻名） */
      const key = String(c.f || '').replace(/^bust_/, ''), z = BZ[key], fl = (s === 'R') !== BFL.has(key);   /* r3.696.0：朝左的圖反向、頭太小的放大（以頭頂為準） */
      if (fl) { ctx.translate(bx * 2 + sz, 0); ctx.scale(-1, 1); }
      if (z) { const zz = z[0], t = z[1] / 512, w2 = sz * zz; ctx.drawImage(im, bx - (w2 - sz) / 2, by + t * sz * (1 - zz) + (z[2] || 0) * sz, w2, w2); } else ctx.drawImage(im, bx, by, sz, sz); ctx.restore(); } }
  /* r3.696.0：外傳半身像檢查（規格：3/4 側面朝右、頭頂留 8%）——以下這些畫成朝左，左側直接畫會背對對方，改成反向（劇情與天下爭霸共用 G.BUSTL，新圖只在這裡標）；頭部明顯偏小的 7 張以頭頂為基準放大；牛頭人整張浮空下移 */
  const BFL = G.BUSTL = new Set(['ep_erik', 'ep_erin', 'ep_erin_cry', 'ep_fisher', 'ep_flower', 'ep_guard', 'ep_hunter_f', 'ep_hunter_m', 'ep_isabella', 'ep_isabella_sad', 'ep_marco', 'ep_nun', 'ep_tavern', 'ep_vandermeer', 'gd_fenrir', 'gd_fenrir_abyss', 'gd_hel', 'gd_hraes', 'gd_loki', 'gd_loki_abyss', 'gd_loki_shadow', 'gd_oslin', 'gd_oslin_fallen', 'gd_sigrun', 'gd_sigrun_mark',
    'ol_athena', 'ol_athena_battle', 'ol_chimera', 'ol_medusa', 'ol_medusa_gaze', 'ol_minotaur', 'ol_nemean_lion', 'ol_polyphemus', 'ol_sphinx', 'ol_sphinx_fight', 'ol_zeus', 'ol_zeus_laugh', 'sk_hoplite', 'sk_hunter', 'sk_norse', 'vp_dracula', 'vp_dracula_true']);
  const BZ = { gd_soldier: [1.25, 10], gd_soldier_cpt: [1.2, 10], ts_kagetaka: [1.3, 31], ts_sukekuni: [1.3, 33], ol_athena: [1.25, 41], gd_skuld: [1.3, 8], gd_verdandi: [1.25, 4], ol_minotaur: [1, 41, 0.084] };
  /* 對話記錄：水墨整頁，最新的在最下面，往上捲看舊的；「返回」、Esc、空白鍵關掉 */
  let logN = 0; const LOG = { icon: 'memory', title: '對話記錄', get host() { const L = D.list && D.list[D.i], w = (L && L.who) || (G.SAVE.data.log.filter(q => q[0] && q[0] !== '▶').pop() || [])[0], k = w && bustKey(w); return k ? k.replace(/^bust_/, '') : null; }, back() { D.log = false; return true; },
    draw(a) { const IP = G.INKP, C = IP.C, z = a.z, M = G.MENU, nw = 78 * z * Math.min(1.2, Math.max(1, G.FS0())), x = a.x + 8 * z, w = a.w - 12 * z, top = Math.max(a.y + 14 * z, a.brush(a.x + 14 * z) - 2); if (logN > 0) { M.scroll.inklog = 1e9; logN--; }
      IP.scroll('inklog', x, top, w, a.bot - top - 6 * z, y => { for (const [who, t] of G.SAVE.data.log) { const me = who === '▶', y0 = y + 5 * z, nar = !who; if (me) IP.dia(x + nw - 12 * z, y0 + 11 * z * Math.max(1, G.FS0()), 3.6 * z); else if (who) IP.fit(who, x, y0 + 11 * z * Math.max(1, G.FS0()), nw - 8 * z, 14, C.red, 'left', 900, 9); y = IP.para(t, x + nw, y0, w - nw, 14, me ? C.red : nar ? C.sub : C.ink, 21, me ? 900 : 700) + 5 * z; IP.line(x, y, w); } return y + 2; }); } };
  function drawLog() { G.INKP.frame(LOG); if (logN > 0) G.INKP.frame(LOG); }   /* 剛打開：先量高度再捲到最下面 */
})();
