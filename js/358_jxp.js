/* ==========================================================================
 * 檔案    : js/358_jxp.js
 * 版本    : r3.798.0  (2026-12-18)　雜貨舖用的消耗品（經驗香、武運符、熟練砥石、護身符）
 * 舊版    : r3.797.0  (2026-12-18)　新增：職業經驗道具與來源（修行之書小／中／大、職業經驗符）
 * 內容    : ・修行之書・小／中／大：讀了直接加「目前職業等級所需經驗」的 5%／15%／40%（不吃其他加成）。
 *           ・職業經驗符：30 分鐘內職業經驗 +100%（跟黃金蘋果同一種效果，不疊加，用新的重新計時）。
 *           ・來源：
 *             世界頭目：中 ×1，25% 再給大 ×1；
 *             其他頭目（不含劇情友軍、世界頭目）：40% 小 ×1，10% 中 ×1；
 *             精英：4% 小 ×1；
 *             合戰：勝利給中 ×1（困難以上再給經驗符 ×1）；
 *             孫六・合戰商店「修行」頁可用軍功換（93_kassen）；雜貨舖依等級用錢買（21_shop）。
 *           ・雜貨舖上架的消耗品（經驗香、武運符、熟練砥石、護身符）也定義在這裡。
 *           ・道場：切磋獲勝加目前等級所需的 門生 2%／師範代 5%／師範 10%；劍豪初勝 30%、再戰 10%；每天合計最多 100%。
 * 依賴    : 256_items（G.ITEMS.IT／add；修行之書的使用在 use() 的 jb 分支）、26_boss（onEnd）、54 STORY.onKill、141_wboss（G.WB2）、93_kassen。
 * ========================================================================== */
'use strict';
(function () {
  const J = G.JXP = { got: null };
  /* 世界頭目（141_wboss win 呼叫） */
  J.wbWin = () => { if (!J.got) return; J.got('jx_book_m', 1, '擊敗世界頭目'); if (Math.random() < 0.25) J.got('jx_book_l', 1, '擊敗世界頭目'); };
  (function hk() { const I = G.ITEMS, B = G.BOSS, ST = G.STORY; if (!I || !I.IT || !B || !B.onEnd || !ST || !ST.onKill) return setTimeout(hk, 80);
    Object.assign(I.IT, {
      jx_book_s: { n: '修行之書・小', jb: 0.05, d: '讀了：目前職業等級所需經驗 +5%', cur: 'kz', p: 40, ic: 'ic_sz_storybook' },
      jx_book_m: { n: '修行之書・中', jb: 0.15, d: '讀了：目前職業等級所需經驗 +15%', cur: 'kz', p: 120, ic: 'ic_sz_storybook' },
      jx_book_l: { n: '修行之書・大', jb: 0.40, d: '讀了：目前職業等級所需經驗 +40%', cur: 'kz', p: 300, ic: 'ic_sz_storybook' },
      jx_charm: { n: '職業經驗符', e: 'jxp', v: 100, m: 30, d: '職業經驗 +100%，30 分鐘', cur: 'kz', p: 100, ic: 'item_jx_charm' },
      /* r3.798.0：雜貨舖依等級上架（21_shop） */
      g_incense: { n: '經驗香', e: 'exp', v: 30, m: 15, d: '經驗 +30%，15 分鐘', cur: 'gd', ic: 'item_g_incense' },
      g_buun: { n: '武運符', e: 'atkdef', v: 12, m: 10, d: '攻擊 +12%、防禦 +12%，10 分鐘', cur: 'gd', ic: 'item_g_buun' },
      g_whet: { n: '熟練砥石', e: 'prof', v: 50, m: 10, d: '武器熟練 +50%，10 分鐘', cur: 'gd', ic: 'item_g_whet' },
      g_omamori: { n: '護身符', e: 'revive', v: 50, m: 30, d: '30 分鐘內倒下時自動站起來一次（回 50% 生命）', cur: 'gd', ic: 'item_g_omamori' } });
    const got = (id, n, why) => { const k = I.add(id, n || 1); if (k) G.STORY.later(140, () => G.UI.toast((why ? why + '：' : '') + '得到 ' + I.IT[id].n + (k > 1 ? ' ×' + k : ''))); };
    J.got = got;
    /* 頭目（onEnd 只在打贏時呼叫） */
    const oe0 = B.onEnd; B.onEnd = function (enc) { const r = oe0 && oe0.apply(this, arguments); try { if (!enc || enc.ally) return r; const x = Math.random(); if (x < 0.1) got('jx_book_m', 1, '擊敗頭目'); else if (x < 0.5) got('jx_book_s', 1, '擊敗頭目'); } catch (e) { console.warn('jxp boss', e); } return r; };
    /* 精英 */
    const k0 = ST.onKill.bind(ST); ST.onKill = function (e) { k0(e); try { if (e && e.elite && !e.boss && Math.random() < 0.04) got('jx_book_s', 1); } catch (x) {} };
  })();
  /* 道場：直接加「目前職業等級所需經驗」的 p（不吃加成）；每天合計最多 100% */
  J.pct = (p, why) => { const GR = G.GROW, j = GR && GR.jd && GR.jd(), id = j && j.cur, job = GR && GR.JB && GR.JB[id], L = j && (j.lv[id] || 1); if (!job || L >= job.max) return 0;
    const f = G.SAVE.data.flags, day = new Date().toDateString(); if (!f.djJx || f.djJx.d !== day) f.djJx = { d: day, p: 0 }; const q = Math.min(p, 1 - f.djJx.p);
    if (q <= 0.0001) { G.UI.toast('今天的道場修行經驗已經拿滿了'); return 0; } f.djJx.p += q; const v = Math.max(1, Math.round(GR.need(L) * q)); GR._raw = 1; try { GR.gainJxp(v); } finally { GR._raw = 0; }
    G.STORY.later(30, () => G.UI.toast((why ? why + '：' : '') + '職業經驗 +' + v + '（今日道場 ' + Math.round(f.djJx.p * 100) + '／100%）')); G.SAVE.markDirty(); return v; };
  /* 劍豪：第一次擊敗 30%，再戰 10% */
  (function hkD() { const DJ = G.DOJO; if (!DJ || !DJ.win) return setTimeout(hkD, 200); const w0 = DJ.win; DJ.win = function (kid) { let first = false; try { const o = G.RPG.d().dojo; first = !(o && o.kw && o.kw[kid]); } catch (e) {}
      const r = w0.apply(this, arguments); try { J.pct(first ? 0.30 : 0.10, (first ? '初勝' : '再戰') + '劍豪'); } catch (e) {} return r; }; })();
  /* 合戰勝利（93_kassen finishK 呼叫） */
  J.kzWin = c => { if (!J.got) return; J.got('jx_book_m', 1, '合戰勝利'); if ((c && c.diff) >= 2) J.got('jx_charm', 1, '合戰勝利'); };
})();
