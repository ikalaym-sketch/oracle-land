/* ==========================================================================
 * 檔案    : js/262_skin3.js
 * 版本    : r3.856.0  (2026-12-28)　進圖自動開演的任務改成排隊，一張圖一次只演一件（礁灣的海賊＋汐音的母親互卡）；前一段對話沒說完，後來的排隊，不再蓋掉；玩家追蹤哪件先演哪件；退潮、追海賊加箭頭
 * 舊版    : r3.834.0  (2026-12-23)　天下爭霸 v5：開局發展期、出兵後休整、收入與人口重算、威風降治安與逃兵、合戰士氣與軍令、武將獨立行動、敵將放招式卡、鏡頭縮放、探索試煉波數；右上主線欄只列主線，支線與委託要自己追蹤；外觀等頁拿掉說明文字
 * 舊版    : r3.827.0  (2026-12-22)　劇情模式水墨介面：對話框、選單、店舖、圖鑑、合戰面板；城內縮放移動修正；百鬼夜行兩隻快妖會停下喘氣
 * 舊版    : r3.657.0  (2026-12-11)　三套外觀（北歐符文劍、哥德獵人、重裝戰士）動作圖換新版；舊圖標記不使用
 * 舊版    : r3.509.0  (2026-12-06)　名物／兌換品：詞條、基礎、靈紋強度往上加且無上限；外傳兌換費×5、名物售價×10
 * 舊版    : r3.484.0  (2026-12-01)　外傳兌換店改商店頁；場景人物對話不再多生一個；世界樹詩蔻蒂通關後撤
 * 更新    : r3.657.0 三套外觀動作圖換新版（sk_*_v2_s*.webp，25 動作重出；缺的 rising／slam／charge／guard_break／backstep／shunpo／sheathe 以相近動作代替）；舊圖記在 a/deprecated.json
 * 說明    : ・圖集 a/p/sk_norse、sk_hoplite（標準 32 段：含 cast_1h 弓槍射擊、cast_2h 奧義）；尺寸與主角新圖相同（高 ×1.18、寬 ×1.30）。
 *           ・解鎖：買下外觀＝flags.sk_norse／sk_hoplite；測試「全部解鎖」也開。買完可以直接換上；之後在 角色 › 職業 清單切換。
 *           ・頭像：換上後 HUD 頭像改用外觀的半身像（a/bust/bust_sk_*.webp）。
 *           ・希臘套裝 4 件＋佩利翁之槍的道具圖示（a/gd/relic/icon_ol_*.webp）。
 * 依賴    : 176_skin2（G.SKIN2.IDS／okId）、232_gd_after（芙蕾雅商店）、258_rewards（雅典娜兌換）、16_growth（GROW.setSkin／portrait）、241_gd_art（名物圖示 gdrelic:）
 * ========================================================================== */
'use strict';
(function () {
  const F = () => G.SAVE.data.flags, d = () => G.RPG.d(), say = (who, text) => ({ who, text });
  const cheat = () => !!(G.CHEAT && G.CHEAT.on.unlock);
  const SK = { norse: { n: '北歐符文劍戰士', key: 'sk_norse', bust: 'bust_sk_norse', fac: '符文劍', desc: '狼毛披肩、刻著符文的長劍。', how: '芙蕾雅的商店（英靈之證 120）', cur: 'eiyu', cost: 120, by: '芙蕾雅' },
    hoplite: { n: '雅典娜的祝福', key: 'sk_hoplite', bust: 'bust_sk_hoplite', fac: '長槍與圓盾', desc: '青銅胸甲、紅披風、獅紋圓盾。', how: '雅典娜兌換（神諭石 30）', cur: 'olk', cost: 30, by: '雅典娜' },
    hunter: { n: '父親的威光', key: 'sk_hunter', bust: 'bust_sk_hunter', fac: '細劍', desc: '黑色哥德長大衣、紅襯披風、金柄細劍。', st: ['魔獸化', '阿魯卡多之劍・閃爍的金戒指'], how: '亞瑟兌換（獵魔徽章 30）', cur: 'vpk', cost: 30, by: '亞瑟' } };
  (function reg(n) { const S = G.SKIN2; if (!S || !S.IDS) { if ((n || 0) < 300) setTimeout(() => reg((n || 0) + 1), 50); return; }
    for (const id in SK) S.IDS[id] = Object.assign({}, SK[id], { lock: () => !!F()['sk_' + id] || cheat() }); })();
  /* ---------- 商店：芙蕾雅／雅典娜的選單多一項「外觀」 ---------- */
  const has = id => !!F()['sk_' + id];
  for (const k in SK) { SK[k].cost *= 5; if (SK[k].how) SK[k].how = SK[k].how.replace(/(\d+)）$/, (m, n) => (+n * 5) + '）'); }   /* r3.509.0：外傳兌換費 ×5 */
  function buy(id, back) { const s = SK[id], R = d(); if (has(id)) return; if ((R[s.cur] || 0) < s.cost) { G.UI.toast(({ eiyu: '英靈之證', olk: '神諭石', vpk: '獵魔徽章' })[s.cur] + '不夠（' + (R[s.cur] || 0) + '／' + s.cost + '）'); return back && G.STORY.later(4, back); }
    R[s.cur] -= s.cost; F()['sk_' + id] = 1; G.SAVE.markDirty();
    const line = id === 'norse' ? [say('芙蕾雅', '北方的戰士都穿這個。……你穿起來，比我想的還像樣。'), say('奧丁', '（遠處傳來一聲低笑）那把刀，配得上英靈殿的披肩。')]
      : id === 'hunter' ? [say('亞瑟', '……這件大衣，是很久以前一位客人留下的。說是「父親的東西，我不想再穿」。'), say('塞拉', '穿上看看？……嗯，比他還適合。'), say('亞瑟', '別告訴城堡裡的那位。他會不高興。')]
      : [say('雅典娜', '這是我年輕時，給第一位英雄的祝福。'), say('雅典娜', '……現在，給你。')];
    G.DLG.start(line.concat([{ choice: [{ label: '現在換上', then: [{ do: () => { if (G.LEON && G.LEON.on && G.LEON.on() && G.LEON.setOn) G.LEON.setOn(0); G.GROW.setSkin(id); } }] }, { label: '之後再換', then: [] }] }]));
    G.UI.banner('獲得外觀　' + s.n, ''); }
  G.SKIN3X = { SK, has, buy };   /* r3.484.0：兌換店頁（289）用 */
  const opt = (id, back) => ({ label: '外觀：' + SK[id].n + (has(id) ? '（已擁有）' : '　' + SK[id].cost), then: [{ do: () => { if (has(id)) { G.UI.toast('已經擁有了'); return back && back(); }
    G.DLG.start([{ who: '', text: '（' + SK[id].desc + '）' }, { choice: [{ label: '交換（' + SK[id].cost + '）', then: [{ do: () => buy(id, back) }] }, { label: '再看看', then: [{ do: back }] }] }]); } }] });
  const ds0 = G.DLG.start; G.DLG.start = function (list, done) { if (this === G.DLG && G.DLG.late(list, done)) return;   /* 最外層先擋：前一段還沒說完就排隊（05_dialog late） */ try { const L0 = Array.isArray(list) && list[0], ch = Array.isArray(list) && list[1] && list[1].choice;
      if (L0 && ch && !ch._sk) { const t = String(L0.text || '');
        const id = /用那些孩子掉下來的東西/.test(t) ? 'norse' : /神諭石，是眾神認可的證明/.test(t) ? 'hoplite' : /徽章帶來了/.test(t) ? 'hunter' : null;
        if (id) { const back = id === 'norse' ? (G.GDSHOP && G.GDSHOP.shop) : id === 'hunter' ? (G.ITEMS && G.ITEMS.shopVP) : (G.ITEMS && G.ITEMS.shopOL); const i = ch.findIndex(c => /離開|返回|算了/.test(c.label)); const c2 = ch.slice(); c2.splice(i < 0 ? c2.length : i, 0, opt(id, back)); c2._sk = 1; list = list.slice(); list[1] = Object.assign({}, list[1], { choice: c2 }); } } } catch (e) {}
    return ds0.call(this, list, done); };
  /* ---------- 頭像 ---------- */
  const BI = {}; const bust = k => { let im = BI[k]; if (!im) { im = BI[k] = new Image(); im.onload = () => { try { if (G.SKIN2.cur()) G.GROW.portrait(); } catch (e) {} }; im.src = 'a/bust/bust_' + k + '.webp?v=' + G.VER; } return im.complete && im.naturalWidth ? im : null; };
  (function pt(n) { const GR = G.GROW; if (!GR || !GR.portrait || !G.SKIN2) { if ((n || 0) < 300) setTimeout(() => pt((n || 0) + 1), 50); return; }
    const p0 = GR.portrait; GR.portrait = function () { const c = G.SKIN2.cur(); if (c && SK[c] && G.SKIN2.okId(c)) { const im = bust(SK[c].key); if (im) { G.IMG.face_soma = im; return; } } return p0.apply(this, arguments); }; })();
  /* ---------- 希臘套裝圖示 ---------- */
  const OLI = ['ol_laurel', 'ol_cuirass', 'ol_bracer', 'ol_greaves', 'ol_pelion', 'vp_alucard', 'vp_ring'];
  (function ic(n) { const R = G.RPG; if (!R || !R.icon || !G.drawIcon) { if ((n || 0) < 300) setTimeout(() => ic((n || 0) + 1), 80); return; }
    const i0 = R.icon; R.icon = it => { const k = i0(it); return it && OLI.includes(it.uq) && !(typeof k === 'string' && k.startsWith('gdrelic:')) ? 'gdrelic:' + it.uq + '|' + (k || '') : k; }; })();
  G.SKIN3 = { SK, buy, has };
})();
