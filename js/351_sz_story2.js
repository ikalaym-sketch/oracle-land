/* ==========================================================================
 * 神諭之地 — 351_sz_story2.js
 * 版本    : r3.894.0  (2027-01-03)　新手教學重做（五個人、選單教學、白丸陪練、鐵心強化）；任務追蹤全部任務共用一套指路；劇情走位被擋住時直接走過去；河童改用水妖叫聲
 * 舊版    : r3.889.0  (2027-01-02)　對話、閒聊、站在地圖上的人、物件圖全部用編號對應（半身像不再用名字找）；補人物與物件編號，發佈前檢查漏編號；妖怪與夥伴音效加大、音效大小改在最後輸出調；馬牛不能穿過；宙斯影子；妖怪村樹根；石像之庭三人與碎石；同行的人在場時任務說不到話修好
 * 舊版    : r3.888.0  (2027-01-02)　外傳、守護之龍、終章的物件不能再穿過去，終章 53 張圖重擺物件；終章妖怪縮到跟本傳同級；諸神、德古拉、英靈隊長與天京六位新居民，走動、聊天、名牌跟本傳同一套；士兵會上前打妖怪；西域商人；頭目變身不再被震開打斷
 * 舊版    : r3.887.0  (2027-01-01)　劇情人物都是居民：會走動、互相聊天、跟蒼真一來一往；同一個人不再出現兩個；人會找路，不走到水面、不穿過房子；河岸町可走範圍重做
 * 舊版    : r3.886.0  (2027-01-01)　四種結局與終章結局改成到各地實際演出、夥伴信物八件與晚上的小劇情、介面省電、第一章光柱拿掉、白丸休息一定在神社
 * 舊版    : r3.885.0  (2027-01-01)　所有人都會走動、開場不再衝到面前、名牌跟人不重疊、頭目兩段狂暴與免疫冰凍、招式警戒重做、全部招式音效與擊退、留守夥伴、神社守城戰、五個小任務
 * 說明    : 神州劇情後半
 * ========================================================================== */

/* ■ 351_sz_story2
 * 說明    : 一、接 350 的站位劇情（G.SZK：fn 站位、bossStep 頭目、luoFight 洛千機協戰、LOCKS 進圖鎖出口）。台詞照各段台詞稿（docs 2026-12-16_06xx～09xx）。
 *           二、代用圖 SI（圖到了一次換，只改這張表）：沒有圖的人物先借相近的圖；anim＝頭目圖集當站位人物（hk＝身高倍率，已換算成約一個人高）。
 *              缺圖清單同步記在 docs/2026-12-16_1255_SZ_ART_PENDING。
 *           三、每段一個任務（sz4…）：after 串前一段；選擇只能一次，選完立刻存檔。
 * 旗標    : 第四段 sz4_hut／sz4_wind／sz4_fairy／sz4_ask／sz_trust（1 信／0 不信）／sz_heart_4；第五段 sz5_duel（不信）／sz5_village／sz5_bed（信）／sz5_forest／sz_heart_5；sz9_door（古木石門，第九段）；第六段 sz6_riddle（0／1）／sz6_gods／sz6_jiuying／sz6_vault／sz6_fall、sz_relic（神器流向）、sz_ayuan_gone／sz_luo_gone（離隊）
 * 依賴    : 350_sz_story（G.SZK）、347_sz_boss（頭目）、348_sz_maps（地圖）、53_quest、87_story2（Q.stand）、157_hubwar
 */
G.MOD(3170, '351_sz_story2', (function () {
  'use strict';
  const K = G.SZK; if (!K) return;
  const { Q, F, SC, H, HW, AMB, say, nar, L, X, P, flag, fn, bossStep, pose, hold, npcGo, bye, faceTo, settle, luoFight, luoDrop, U_AY, U_LUO, U_ZN, 雪, 洛, 昭 } = K;
  const xueHere = K.xueHere, FREE = K.FREE;
  /* ---------- 代用圖（圖到了一次換） ---------- */
  const SI = {
    /* r3.771.0：女媧、伏羲、凌寒仙子（真身／洛基假扮）的人物圖到了（Chara02）；假扮＝同一套動作換灰綠衣、金綠眼半身像 */
    linghan: { u: 'n_sz_linghan', bust: 'linghan' }, fake: { u: 'n_sz_linghan_fake', bust: 'linghan_fake' }, nuwa: { u: 'n_sz_nuwa', bust: 'nuwa' }, fuxi: { u: 'n_sz_fuxi', bust: 'fuxi' },
    shadow: { anim: 'b_gd_loki', clip: 'lk_idle', hk: 1.0, nat: 1, bust: null }   /* 黑影：洛基現有圖＋全黑剪影（台詞稿指定，不另出圖） */
  };
  (function ids() { const ID = G.ID; if (!ID || !ID.CH) return G.WAIT(ids, 60);
    const reg = (id, n, bust, names) => { ID.CH[id] = { id, n, bust, names: names || [n] }; for (const x of names || [n]) ID.NM[x] = ID.NM[x] || id; };
    reg('sz_linghan_fake', '女仙', SI.fake.bust, ['女仙']); reg('sz_linghan', '凌寒仙子', SI.linghan.bust, ['凌寒仙子', '凌寒']);
    reg('sz_nuwa', '女媧', SI.nuwa.bust, ['女媧']); reg('sz_fuxi', '伏羲', SI.fuxi.bust, ['伏羲']); reg('sz_shadow', '黑影', null, ['黑影']); if (!ID.NM['雅典娜']) reg('sz_athena', '雅典娜', 'ol_athena', ['雅典娜']); reg('qin_xiaoling', '禽小鈴', 'qin_xiaoling', ['禽小鈴']); if (G.DLG && G.DLG.BN) G.DLG.BN['禽小鈴'] = 'qin_xiaoling'; })();
  const standIn = (k, key, name, at, face) => Object.assign({ k, name, at, face: face || -1 }, SI[key].u ? { u: SI[key].u } : SI[key].glow ? { glow: SI[key].glow } : { anim: SI[key].anim, clip: SI[key].clip, hk: SI[key].hk, nat: SI[key].nat });
  /* 光：還沒有圖的神祇站的位置，定時冒現有粒子（不另畫圖形） */
  (function gl() { const d0 = G.drawNpc; if (!d0) return G.WAIT(gl, 80); G.drawNpc = function (n) { if (n && n.szGlow) { if (n.alpha !== 0 && (G.t + (n.x | 0)) % 26 === 0) { const s = SC.depth(n.y), hh = G.HERO_H * s;
          try { G.YSK.ELFX.go({ x: n.x, y: n.y, face: 1 }, n.szGlow === 'ice' ? 'frost_breath' : 'holy_glint', n.x, n.y - hh * 0.6, { g: 1 }, 40); } catch (e) {} } return; } return d0.apply(this, arguments); }; })();
  /* 黑影：同一張圖畫成全黑剪影（金綠色的眼睛用小光點） */
  (function sh() { const d0 = G.drawNpc; if (!d0) return G.WAIT(sh, 80); G.drawNpc = function (n) { if (!n || !n.szShadow) return d0.apply(this, arguments); const c = G.ctx; c.save();
      try { c.filter = 'brightness(0.06) saturate(0)'; } catch (e) {} const r = d0.apply(this, arguments); c.restore();
      const s = SC.depth(n.y), hh = G.HERO_H * s, ex = n.x + (n.face || 1) * hh * 0.05, ey = n.y - hh * 0.88; c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = 'rgba(150,255,120,' + (0.75 + 0.25 * Math.sin(G.t * 0.1)) + ')';
      c.beginPath(); c.arc(ex - hh * 0.025, ey, hh * 0.012, 0, 6.283); c.arc(ex + hh * 0.025, ey, hh * 0.012, 0, 6.283); c.fill(); c.restore(); return r; }; })();
  const SCN = (q, done, run, o) => (G.QSTAGE ? G.QSTAGE.scene(Object.assign({ q, done }, o || {}), run) : done()), OB2 = n => 'a/p/objs/' + n + '.webp', HK9 = y => G.HERO_H * SC.depth(y);
  /* 條件步驟：條件不成立就直接跳過（信／不信洛千機兩條路） */
  const cfn = (cond, map, text, spec) => ({ t: 'fn', map, text, run: (q, done) => { if (!cond()) { done(); return; } K.ST.stage(spec, done); } });
  const cboss = (cond, map, id, text, at) => { const b = bossStep(map, id, text, at), r0 = b.run; b.run = (q, done) => { if (!cond()) { done(); return; } r0(q, done); }; return b; };
  const fx = (o, n, life) => { try { if (o) G.YSK.ELFX.go(o, n, o.x, o.y, { g: 1 }, life || 50); } catch (e) {} };

  /* ======================= 第四段　長白山的女仙（台詞稿 2026-12-16_0600_SZ_CH4_CHANGBAI_SCRIPT_v1） ======================= */
  const FAIRY = (at, face) => standIn('fa', 'fake', '女仙', at, face);
  Q.add({ id: 'sz4', ch: 17, main: true, after: 'sz3', title: '長白山的女仙', desc: '洛千機說，長白山上的女仙知道天下的古事。', reward: { exp: 2800, gold: 1800 },
    steps: [
      /* 第一場　獵戶的小屋 */
      fn('SZ11', '長白山雪原：山坡下的小屋', { near: 'hu', r: 200, label: '獵戶',
        cast: [{ k: 'hu', u: 'n_sz_folk_hunter', name: '獵戶', at: [430, 520], face: 1 }, { k: 'ay', u: U_AY, name: '阿鳶', at: [600, 560], face: -1 }, { k: 'lu', u: U_LUO, name: '洛千機', at: [690, 540], face: -1 }],
        keep: ['ay', 'lu'],
        beats: () => [{ say: L(...G.LN('sz4.1'), X('（伸手接雪）……這裡的雪，比神社的大好多。'), ...G.LN('sz4.2')) }],
        done: () => flag('sz4_hut') }),
      /* 第二場　大風 */
      fn('SZ11', '長白山雪原深處：繞圈的風', { near: null, cast: [{ k: 'ay', u: U_AY, name: '阿鳶', at: [900, 620], face: 1 }, { k: 'lu', u: U_LUO, name: '洛千機', at: [1000, 600], face: 1 }],
        beats: (C, m) => [{ say: L(P('hayate', '風不對。不是從山上吹下來的。是在繞圈。'), P('hayate', '……有東西在上面，用翅膀攪。'), { do: () => { if (G.SZFX) G.SZFX.cue('snow'); } }, ...G.LN('sz4.3')) }, luoFight(m)] }),
      { t: 'kill', map: 'SZ11', at: [1000, 640], text: '長白山雪原：擊退雪魈和白狼', n: 7, foes: ['sz_xueguai', 'sz_jueru', 'sz_mengji'] },
      fn('SZ11', '長白山雪原深處：遮住半邊天的鳥', { near: null, cast: [{ k: 'ay', u: U_AY, name: '阿鳶', at: [900, 620], face: 1 }],
        beats: () => [{ fn: () => { SC.shake = 8; }, say: L(...G.LN('sz4.4'), X('好大的鳥——！'),
            P('kuzuha', '大風……！傳說裡被射下來的六害之一。牠一拍翅膀，就能吹倒整座村子。'), ...G.LN('sz4.5')) }], keep: ['ay'] }),
      bossStep('SZ11', 'sz_dafeng', '長白山雪原：打倒大風', [1250, 600]),
      fn('SZ11', '長白山雪原：大風落在雪地上', { near: null, cast: [{ k: 'ay', u: U_AY, name: '阿鳶', at: [900, 640], face: 1 }, { k: 'lu', u: U_LUO, name: '洛千機', at: [1020, 620], face: -1 }],
        keep: ['ay', 'lu'],
        beats: () => [{ fn: () => luoDrop(), say: L(...G.LN('sz4.6')) }],
        done: () => flag('sz4_wind') }),
      /* 第三場　天池的女仙 */
      fn('SZ12', '天池冰面：湖心的白煙', { near: 'fa', r: 330, label: '湖心的白煙',
        cast: [{ k: 'ay', u: U_AY, name: '阿鳶', at: [640, 640], face: 1 }, { k: 'lu', u: U_LUO, name: '洛千機', at: [480, 620], face: 1 }, FAIRY([900, 560])],
        keep: ['ay', 'lu'],
        beats: C => [{ say: L(...G.LN('sz4.7'), X('……好安靜。連風都停了。'),
            ...G.LN('sz4.8')) },
          { fn: () => fx(C.fa, 'landing_splash', 40), wait: 30 },
          { say: L(...G.LN('sz4.9'), X('神農架……就是神女病倒的地方。'), ...G.LN('sz4.10'),
            () => xueHere() ? 雪('……') : null, ...G.LN('sz4.11')) },
          { fn: () => { fx(C.fa, 'leaf_smoke', 60); if (C.fa) C.fa.alpha = 0; G.STORY.later(6, () => { if (C.fa) G.NPC = G.NPC.filter(n => n !== C.fa); }); }, wait: 40 },
          { say: L(...G.LN('sz4.12'), X('（小聲）蒼真……她的眼睛，是金綠色的。'), ...G.LN('sz4.13'),
            X('……沒什麼。仙人的眼睛，大概都很奇怪吧。'), ...G.LN('sz4.14')) }],
        done: () => flag('sz4_fairy') }),
      /* 第四場　你信我嗎 */
      fn('SZ12', '天池湖邊：洛千機一個人站著', { near: 'lu', r: 170, label: '洛千機',
        cast: [{ k: 'lu', u: U_LUO, name: '洛千機', at: [1240, 520], face: -1 }, { k: 'ay', u: U_AY, name: '阿鳶', at: [520, 640], face: 1 }],
        beats: () => [{ say: L(...G.LN('sz4.15'),
            { choice: [
              { label: '信', then: [{ do: () => { F().sz_trust = 1; F().sz4_ask = 1; G.SAVE.markDirty(); G.SAVE.flush && G.SAVE.flush(); } }, ...G.LN('sz4.16')] },
              { label: '不信', then: [{ do: () => { F().sz_trust = 0; F().sz4_ask = 1; G.SAVE.markDirty(); G.SAVE.flush && G.SAVE.flush(); } }, ...G.LN('sz4.17')] }] }) }],
        done: () => flag('sz4_ask') }),
      /* 第五場　夥伴心事「雪與小雪」 */
      fn('SZ11', '獵戶小屋・夜：雪地裡的雪人', { near: null, cast: [{ k: 'hu', u: 'n_sz_folk_hunter', name: '獵戶', at: [430, 520], face: 1 }],
        beats: () => [{ say: L(() => xueHere() ? G.LN('sz4.18')
              : G.LN('sz4.19'),
            P('shiro', '雪地裡的腳印，我的最小。……不准笑。'), P('kuzuha', '狐狸在雪地裡最好看。（轉了一圈）不是嗎？'), P('ibaraki', '這種冷，比打架還難受。……誰把酒藏起來了？'),
            P('hayate', '天池上空的風，是往下吹的。往湖底吹。……那裡面有東西在呼吸。'), P('shion', '湖的水是暖的。山底下的火，離得很近。'), P('yorimitsu', '獵戶說，女仙用冰壓著火。……那今天那位，為什麼走過的地方冰都化了？'),
            P('enno', '前鬼想抱著雪人睡覺。後鬼說他會被凍成冰棍。……今天後鬼說得對。'), P('takemikazuchi', '雪山上的雷，聲音是悶的。這座山，在忍。')) }],
        done: () => flag('sz_heart_4') })] });
  /* ======================= 第五段　神農架（台詞稿 2026-12-16_0610_SZ_CH5_SHENNONG_SCRIPT_v1） ======================= */
  const noTrust = () => F().sz_trust === 0, trust = () => F().sz_trust === 1;
  Q.add({ id: 'sz5', ch: 17, main: true, after: 'sz4', title: '神農架的神女', desc: '女仙說，往崑崙要從神農架的古道上去。', reward: { exp: 3000, gold: 2000 },
    steps: [
      /* 第零場　〔不信〕試試你的本事 */
      cfn(noTrust, 'SZ14', '神農架入口：洛千機停下來', { near: null, cast: [{ k: 'lu', u: U_LUO, name: '洛千機', at: [700, 620], face: -1 }],
        beats: () => [{ say: L(...G.LN('sz5.1'),
            X('蒼真……'), ...G.LN('sz5.2')) }] }),
      cboss(noTrust, 'SZ14', 'sz_luo_duel', '神農架入口：跟洛千機切磋', [760, 620]),
      cfn(noTrust, 'SZ14', '神農架入口：切磋結束', { near: null, cast: [{ k: 'lu', u: U_LUO, name: '洛千機', at: [760, 620], face: -1 }],
        beats: () => [{ say: L(...G.LN('sz5.3'), P('ibaraki', '（小聲）……這傢伙，打起來比說話老實多了。')) }],
        done: () => flag('sz5_duel') }),
      /* 第一場　睡著的神女 */
      fn('SZ14', '神農架入口村：曬著藥草的村子', { near: 'hg', r: 200, label: '採藥少女',
        cast: [{ k: 'hg', u: 'n_sz_folk_herbgirl', name: '採藥少女', at: [760, 520], face: -1 }, { k: 'el', u: 'n_sz_village_chief', name: '村老', at: [940, 520], face: -1 },
          { k: 'ba', u: 'n_sz_old_nurse', name: '婆婆', at: [1260, 500], face: -1 }, { k: 'jz', u: 'n_sz_jiang_zhi', name: '姜芷', at: [800, 506], face: 1, act: 'sleep', lift: 24 }, { k: 'ay', u: U_AY, name: '阿鳶', at: [600, 560], face: 1 }, { k: 'lu', u: U_LUO, name: '洛千機', at: [500, 540], face: 1 }],
        keep: ['ay', 'lu'],
        beats: C => [{ say: L(...G.LN('sz5.4')) },
          { fn: () => { npcGo(C.ay, 1140, 520, 2.4); npcGo(C.lu, 1380, 470, 2.4); }, wait: 10 },
          { until: () => !C.ay.march && !C.lu.march && (settle(C.ay), settle(C.lu), true), late: () => { C.ay.x = 1140; C.ay.y = 520; C.lu.x = 1380; C.lu.y = 470; C.ay.march = C.lu.march = 0; settle(C.ay); settle(C.lu); }, wait: 360 },
          { fn: () => { faceTo(C.ay, C.ba); faceTo(C.ba, C.ay); }, say: L(...G.LN('sz5.5'),
            X('（伸手輕輕放在姜芷手上）……她的手心，有一個燙痕。鼎的形狀。'), X('鼎不是被偷走的。是被從她身上「拔」走的。……她的魂，有一半跟著鼎走了。'), ...G.LN('sz5.6'),
            X('……我不知道。可是只要她還在呼吸，就還有辦法。'), P('hayate', '（小聲）……口哨。'), P('kuzuha', '（小聲）官道上，有人學山賊吹過一模一樣的。'),
            ...G.LN('sz5.7')) }],
        done: () => flag('sz5_village') }),
      /* 第二場　〔信〕床邊 */
      cfn(trust, 'SZ14', '神農架入口村・夜：神女的屋子有燈光', { near: 'lu', r: 160, label: '洛千機', cast: [{ k: 'lu', u: U_LUO, name: '洛千機', at: [1300, 480], face: -1 }, { k: 'jz', u: 'n_sz_jiang_zhi', name: '姜芷', at: [800, 506], face: 1, act: 'sleep', lift: 24 }],
        beats: () => [{ say: L(...G.LN('sz5.8')) }],
        done: () => flag('sz5_bed') }),
      /* 第三場　古道與古木 */
      fn('SZ15', '神農架原始林：林口', { near: null,
        cast: [{ k: 'hg', u: 'n_sz_folk_herbgirl', name: '採藥少女', at: [320, 620], face: 1 }, { k: 'ay', u: U_AY, name: '阿鳶', at: [470, 640], face: -1 }, { k: 'lu', u: U_LUO, name: '洛千機', at: [560, 610], face: -1 }],
        beats: (C, m) => [{ say: L(...G.LN('sz5.9')) },
          { fn: () => bye(C.hg, -1), wait: 30 },
          { say: L(...G.LN('sz5.10'), P('kuzuha', '欽原。被牠螫到的鳥獸會死，樹木會枯。……別讓牠碰到。')) }, luoFight(m)], keep: ['ay'] }),
      /* 困在樹上的採藥老伯：點起三堆艾草，用煙把欽原趕走 */
      { t: 'fn', map: 'SZ15', at: [900, 640], text: '神農架原始林：點艾草，把毒蜂趕走', run: (q, done) => SCN(q, done, S => { S.here('洛千機', '採藥老伯'); const TR = [1130, 500], old = S.pet('n_sz_folk_herbalist', TR[0], TR[1], 1, { z: 128, noSh: 1, face: -1 }), P = [[620, 560], [900, 760], [1300, 600]]; let lit = [], L = [], n = 0, over = 0; 
          S.cam(1040, 520); S.later(50, () => S.say(G.LN('sz5.11'), () => { S.cam(); G.UI.banner('欽原', '點起三堆艾草，用煙把牠們趕走'); const add = m => S.mob([{ t: 'sz_qinyuan', n: m }], l => { if (over) return l.forEach(e => S.off3(e)); L = L.concat(l); }, { dist: 340 }); add(4);
            S.every(() => { L = L.filter(e => e.st !== 'dead' && e.hp > 0); if (!over && S.t % 360 === 0 && L.length < 3) add(2); for (const [x, y] of lit) { if (S.t % 14 === 0) S.fx('x2_core', 'fx_smoke', { x: x + (Math.random() - 0.5) * 40, y: y - 10 - Math.random() * 60, size: HK9(y) * (1.3 + Math.random()), by: 'w', tpf: 8, a: 0.6, tint: '215,225,205' }); if (S.t % 10 === 0) S.fx('fx_foeorb', 'fire', { x, y: y - 6, size: HK9(y) * 0.5, by: 'h', tpf: 5, add: 1, a: 0.8 });
                /* 煙的範圍裡，蜂待不住 */ for (const e of L) if (Math.hypot(e.x - x, (e.y - y) * 1.4) < HK9(y) * 2.2 && (e._sm = (e._sm || 0) + 1) > 50) S.off3(e); } });
            P.forEach(([x, y], i) => { S.prop(OB2('obj_herb_fever'), x, y, { wk: 0.5 }); S.pt('h' + i, x, y + 8, '艾草堆', () => { S.rm('h' + i); lit.push([x, y]); S.smoke(x, y, 1.6); if (++n < 3) return; over = 1; L.forEach((e, j) => S.later(20 + j * 8, () => S.off3(e))); S.later(80, () => S.say(G.LN('sz5.12'), () => { const f = S.every(() => { old.z -= 1.3; if (old.z > 0) return; old.z = 0; old.noSh = 0; S.off(f); S.say(G.LN('sz5.13'), () => S.end()); }); })); }, { obj: null, free: 1 }); }); })); }) },
      fn('SZ15', '神農架原始林：沼澤裡抬起頭', { near: null, cast: [{ k: 'ay', u: U_AY, name: '阿鳶', at: [900, 640], face: 1 }], keep: ['ay'],
        beats: () => [{ say: L(P('shion', '那條蛇……有翅膀，還在叫。聲音像人在罵人。'), P('kuzuha', '化蛇。牠一叫，就會淹大水。'), ...G.LN('sz5.14'),
            P('enno', '巴蛇……傳說能吞下一頭大象，三年才吐出骨頭。'), ...G.LN('sz5.15')) }] }),
      { t: 'kill', map: 'SZ15', at: [1100, 620], text: '神農架原始林：打倒巴蛇', n: 4, foes: ['sz_huashe'], elite: '巴蛇', eliteT: 'sz_bashe', eliteSub: '能吞下一頭大象' },
      fn('SZ15', '神農架原始林：像山一樣的古樹', { near: null, cast: [{ k: 'ay', u: U_AY, name: '阿鳶', at: [1180, 560], face: 1 }, { k: 'lu', u: U_LUO, name: '洛千機', at: [1040, 580], face: 1 }],
        beats: () => [{ fn: () => luoDrop(), say: L(...G.LN('sz5.16'),
            X('門上的鼎，跟神女手心的燙痕一模一樣。'), P('hayate', '門後面有風。……很深，很老，帶著藥味。'), ...G.LN('sz5.17'), X('阿鳶？'), ...G.LN('sz5.18')) }],
        done: () => flag('sz5_forest') }),
      /* 第四場　夥伴心事「藥與生死」 */
      fn('SZ14', '神農架入口村・夜：村口的藥田', { near: null, cast: [{ k: 'hg', u: 'n_sz_folk_herbgirl', name: '採藥少女', at: [760, 520], face: -1 }],
        beats: () => [{ say: L(() => xueHere() ? G.LN('sz5.19')
              : G.LN('sz5.20'),
            P('shiro', '這裡的草藥，好多我都沒聞過。……有一種聞起來像小雪的味道。'), P('kuzuha', '狐族的老人生病的時候，也是喝這種藥。……原來是從這裡來的。'),
            P('ibaraki', '鬼不太吃藥。……不過，那個婆婆擦額頭的手，很慢、很輕。……人類的手，也有這樣的。'), P('hayate', '神女屋子外面的風，一直在繞著她轉。風也在等她醒。'),
            P('shion', '古木的根，一直延伸到很遠的地下水。……那棵樹，活了幾千年。'), P('yorimitsu', '刀能斬鬼，卻斬不斷病。……我第一次覺得手上的東西不夠用。'),
            P('enno', '前鬼偷喝了一碗藥，苦到哭了。後鬼說活該，然後偷偷給他一顆糖。'), P('takemikazuchi', '雷劈過的樹，會變成藥。……這座山的樹，大概都被很老的雷劈過吧。')) }],
        done: () => flag('sz_heart_5') })] });
  /* 古木石門（煉藥遺跡）：第九段才開 */
  K.LOCKS.push((id, f) => { if (id === 'SZ15' && !f.sz9_door) SC.lock.east = '古木的石門被藤蔓封住了。'; });

  /* ======================= 第六段　崑崙（台詞稿 2026-12-16_0620_SZ_CH6_KUNLUN_SCRIPT_v1） ======================= */
  const 開 = t => say('開明獸', t), 羲 = t => say('sz_fuxi', t);
  const ckill = (cond, step) => Object.assign({}, step, { t: 'fn', run: (q, done) => { if (!cond()) { done(); return; } spawnKill(step, done); } });
  /* 條件討伐（開明獸答錯才打）：生一隻精英，打倒就往下 */
  function spawnKill(step, done) { Promise.resolve(G.ASSET.enemies([step.eliteT])).then(() => { if (SC.id !== step.map) return; const p = (SC.snap && SC.snap(step.at[0], step.at[1], 'open', 200)) || step.at;
      const e = G.spawnOni(p[0], p[1], 20, Math.max(SC.def.lv || 1, (G.RPG.d().lv || 1) + 2), step.eliteT); if (!e) { done(); return; } e.name = step.elite; e.ratio = (e.ratio || 1) * (step.eliteR || 1); e.r0 = e.ratio; e.hp = e.hpMax = Math.round(e.hpMax * 6); e.qelite = 1; e.qid = '_ck';
      if (G.UI.banner) G.UI.banner(step.elite, step.eliteSub || ''); const w = () => { if (SC.id !== step.map) return; if (e.st === 'dead' || e.hp <= 0) { G.STORY.later(40, done); return; } G.STORY.later(15, w); }; G.STORY.later(30, w); }); }
  Q.add({ id: 'sz6', ch: 17, main: true, after: 'sz5', title: '崑崙', desc: '阿鳶的頭痛越來越嚴重。崑崙就在前面。', reward: { exp: 3400, gold: 2200 },
    steps: [
      /* 第一場　山門的謎 */
      fn('SZ17', '崑崙山下：雲是金色的', { near: null, cast: [{ k: 'ay', u: U_AY, name: '阿鳶', at: [1300, 640], face: -1 }, { k: 'lu', u: U_LUO, name: '洛千機', at: [1400, 620], face: -1 }], keep: ['ay', 'lu'],
        beats: (C) => [{ fn: () => { pose(C.ay, 'headache'); if (C.ay) C.ay.ms = 0; }, wait: 80 }, { say: L(...G.LN('sz6.1'), X('阿鳶！'), ...G.LN('sz6.2')) }, { fn: () => { if (C.ay) { C.ay.lock = 0; C.ay.st = 'idle'; } } }] }),   /* r3.804.0：漁家版頭痛→台詞完回待機 */
      fn('SZ17', '崑崙山下：山門前的九頭巨獸', { near: 'km', r: 300, label: '開明獸',
        cast: [{ k: 'km', anim: 'e_sz_kaiming', clip: 'idle', hk: 0.85, nat: 1, name: '開明獸', at: [700, 560], face: 1 }, { k: 'ay', u: U_AY, name: '阿鳶', at: [1000, 640], face: -1 }, { k: 'lu', u: U_LUO, name: '洛千機', at: [1100, 620], face: -1 }],
        keep: ['ay', 'lu'],
        beats: C => [{ say: L(...G.LN('sz6.3'),
            { choice: [
              { label: '時間', then: [{ do: () => { F().sz6_riddle = 1; G.SAVE.markDirty(); } }, ...G.LN('sz6.4')] },
              { label: '風', then: [{ do: () => { F().sz6_riddle = 0; G.SAVE.markDirty(); } }, 開('……可惜。')] },
              { label: '河', then: [{ do: () => { F().sz6_riddle = 0; G.SAVE.markDirty(); } }, 開('……可惜。')] }] }) },
          { fn: () => { if (F().sz6_riddle === 0 && C.km) { C.km.alpha = 0; G.NPC = G.NPC.filter(n => n !== C.km); } }, wait: 5 }] }),
      ckill(() => F().sz6_riddle === 0, { map: 'SZ17', at: [720, 600], text: '崑崙山下：打倒開明獸', elite: '開明獸', eliteT: 'sz_kaiming', eliteR: 1.1, eliteSub: '崑崙之門，非請勿入' }),
      { t: 'fn', map: 'SZ17', text: '崑崙山下：開明獸讓路', run: (q, done) => { if (F().sz6_riddle !== 0) { done(); return; } G.DLG.start(G.LN('sz6.5'), done); } },
      /* 第二場　等待的神 */
      fn('SZ19', '崑崙深處：雲上的殿', { near: 'nw', r: 320, label: '殿中央的兩個人',
        cast: [standIn('nw', 'nuwa', '女媧', [900, 540], -1), standIn('fx', 'fuxi', '伏羲', [1060, 530], -1), { k: 'ay', u: U_AY, name: '阿鳶', at: [700, 620], face: 1 }, { k: 'lu', u: U_LUO, name: '洛千機', at: [560, 600], face: 1 }],
        keep: ['ay', 'lu'],
        beats: () => [{ say: L(...G.LN('sz6.6'), X('（小聲）……蒼真，伏羲大人一直在看洛千機。'), ...G.LN('sz6.7')) }],
        done: () => flag('sz6_gods') }),
      /* 第三場　九嬰 */
      fn('SZ20', '瑤池：黑色的桃花', { near: null, cast: [{ k: 'ay', u: U_AY, name: '阿鳶', at: [500, 640], face: 1 }, { k: 'lu', u: U_LUO, name: '洛千機', at: [600, 620], face: 1 }],
        beats: (C, m) => [{ say: L(...G.LN('sz6.8'), P('shion', '水在哭。……好多東西死在這個池子裡。'), ...G.LN('sz6.9')) }, luoFight(m)], keep: ['ay'] }),
      /* 英招和陸吾本來是守園子的：打到清醒就停手 */
      { t: 'fn', map: 'SZ20', at: [900, 640], text: '瑤池：把守園子的英招和陸吾打醒', run: (q, done) => SCN(q, done, S => { S.here('洛千機', '英招', '陸吾'); const D = {}; S.mob([{ t: 'sz_toulou', n: 3 }]);
          S.drive('英招和陸吾', '打到清醒就停手', [{ t: 'sz_yingzhao', n: 1, hp: 3.2 }, { t: 'sz_luwu', n: 1, hp: 3.2 }], null, { each: (p, e, left) => { D[e.type] = p; p.act = 'hit'; S.later(30, () => { p.act = 'idle'; }); S.fx('fx_seal_big', 'mend', { x: p.x, y: p.y - 40, size: HK9(p.y) * 1.7, by: 'w', tpf: 3, add: 1, tint: '255,190,215' }); if (left) return; for (const o of G.E) if (o.type === 'sz_toulou') S.off3(o);
              S.later(60, () => S.say(G.LN('sz6.10'), () => { const y9 = D.sz_yingzhao || p, X0 = y9.x, dir = X0 < 1150 ? 1 : -1; y9.act = 'walk'; y9.face = dir; const PT = [0, 1, 2, 3, 4, 5].map(i => S.prop(OB2('obj_black_talismans'), X0 + dir * (60 + i * 62), 640 + (i % 2) * 16, { wk: 0.4 }));
                S.go(y9, X0 + dir * 420, 640, () => { y9.act = 'idle'; y9.face = -dir; S.later(20, () => S.say(G.LN('sz6.11'), () => S.end())); }, 2.0); const f = S.every(() => { PT.forEach(n => { if (n._go) { n.y += 1.2; n.a = Math.max(0, (n.a === undefined ? 1 : n.a) - 0.02); } else if (Math.abs(n.x - y9.x) < 40) { n._go = 1; S.fx('x2_core', 'fx_dust', { x: n.x, y: n.y, size: HK9(n.y) * 0.9, by: 'w', tpf: 3, a: 0.6 }); } }); }); S.say(G.LN('sz6.12')); })); } }); }) },
      fn('SZ20', '瑤池：池心的水翻起來', { near: null, cast: [{ k: 'ay', u: U_AY, name: '阿鳶', at: [700, 640], face: 1 }], keep: ['ay'],
        beats: () => [{ fn: () => { SC.shake = 8; }, say: L(...G.LN('sz6.13'), P('kuzuha', '九嬰……！羿射下的六害之一，一半水、一半火，九顆頭要全部打斷才會死。'), ...G.LN('sz6.14')) }] }),
      bossStep('SZ20', 'sz_jiuying', '瑤池：打倒九嬰', [1150, 600]),
      fn('SZ20', '瑤池：池底的石階', { near: null, cast: [{ k: 'ay', u: U_AY, name: '阿鳶', at: [900, 640], face: 1 }, { k: 'lu', u: U_LUO, name: '洛千機', at: [1000, 620], face: -1 }], keep: ['ay', 'lu'],
        beats: () => [{ fn: () => luoDrop(), say: L(...G.LN('sz6.15')) }],
        done: () => flag('sz6_jiuying') }),
      /* 第四場　開天的記憶 */
      fn('SZ21', '瑤池寶庫：白玉大門', { near: 'ay', r: 230, label: '白玉大門',
        cast: [{ k: 'ay', u: U_AY, name: '阿鳶', at: [640, 640], face: 1 }, { k: 'lu', u: U_LUO, name: '洛千機', at: [480, 650], face: 1 }],
        beats: (C, m) => [{ say: L(...G.LN('sz6.16'), { do: () => { if (G.SZFX) G.SZFX.cue('bloodDoor'); } }, ...G.LN('sz6.17'), X('那把斧……跟阿鳶的墜子，是同一個形狀。')) },
          { fn: () => npcGo(C.ay, 720, 610, 1.8), wait: 10 }, { until: () => !C.ay.march && (settle(C.ay), true), late: () => { C.ay.x = 720; C.ay.y = 610; C.ay.march = 0; settle(C.ay); }, wait: 300 },
          { fn: () => { SC.shake = 4; }, say: L(...G.LN('sz6.18')) },
          { say: L(...G.LN('sz6.19')) },
          { fn: () => { const n = { anim: SI.shadow.anim, hk: SI.shadow.hk, nat: SI.shadow.nat, name: '黑影', x: 800, y: 600, face: -1, szShadow: 1, noName: 1 }; G.NPC.push(n); m.C.sh = n; (m.sts = m.sts || []).push(n);
              Promise.resolve(G.ANIM.load(SI.shadow.anim)).then(u => { if (u && u.act) { n.u = u; n.clip = u.act[SI.shadow.clip]; } }); }, wait: 10 },
          { until: () => m.C.sh && m.C.sh.u, late: () => 0, wait: 300 },
          { fn: () => { const f = F(); f.sz_relic = Object.assign({}, f.sz_relic || {}, { kunlun: 'loki', nuwa: 'loki', fuxi: 'loki', pangu: 'loki' }); G.SAVE.markDirty(); fx(m.C.sh, 'dark_wave', 50); },
            say: L(...G.LN('sz6.20'), X('神器——！'),
              ...G.LN('sz6.21')) },
          { fn: () => { npcGo(C.lu, 760, 640, 3.2); pose(C.lu, 'dash'); }, wait: 20 },
          { say: L(...G.LN('sz6.22')) },
          { fn: () => { fx(C.lu, 'dark_wave', 40); pose(C.lu, 'fall'); SC.shake = 10; }, wait: 30 },
          { fn: () => { if (C.lu && !G.SZFX) C.lu.alpha = 0.0001; }, say: L({ do: () => { if (G.SZFX) G.SZFX.cue('luoFly'); else if (C.lu) C.lu.alpha = 0.0001; } }, ...G.LN('sz6.23')) },
          { fn: () => { SC.shake = 16; fx(K.H, 'dark_wave', 40); }, say: L({ do: () => { if (G.SZFX) G.SZFX.cue('heroFly'); } }, ...G.LN('sz6.24'), X('蒼真——！！'), ...G.LN('sz6.25')) },
          { fn: () => { if (C.ay) C.ay.alpha = 0.0001; if (m.C.sh) { const s0 = m.C.sh; G.NPC = G.NPC.filter(n => n !== s0); } }, say: L(...G.LN('sz6.26')) }],
        done: () => { flag('sz6_vault'); flag('sz6_fall'); F().sz_ayuan_gone = 1; F().sz_luo_gone = 1; G.SAVE.markDirty(); G.STORY.later(20, () => { if (SC.id === 'SZ21') SC.trans = { t: 0, to: 'SZ19', at: [760, 640] }; }); } })] });
  K.LOCKS.push((id) => { if (id === 'SZ17' && G.ASSET && G.ASSET.enemies) try { G.ASSET.enemies(['sz_kaiming']); } catch (e) {} });

  /* ======================= 轉場「一個月」＋北歐・希臘之行（台詞稿 2026-12-16_0630_SZ_MONTH_SCRIPT_v1） ======================= */
  const 芙 = t => say('gd_freyja', t);
  const team = K.team, PX = (id, t, alt) => () => team().includes(id) ? say(K.PN[id], t) : (alt ? X(alt)() : null);   /* 夥伴不在 → 小雪轉述 */
  const GODS = () => [standIn('nw', 'nuwa', '女媧', [880, 560], -1), standIn('fx', 'fuxi', '伏羲', [1000, 550], -1)];
  const toastItem = n => { G.UI.toast('取得　' + n); try { SZI.get(n); } catch (x) {} };
  /* ---------- r3.773.0：終章道具進背包（選單「裝備 › 道具」） ----------
   * 劇情道具（key）：照旗標算有沒有（舊存檔也對得上；用掉的自動消失），不能使用，只顯示說明。
   * 消耗道具：地圖事件給的酒、乾糧、名產、珍珠，點了使用（256 的效果：經驗、攻防、金錢、掉寶）。 */
  const SZI = (() => { const IT = G.ITEMS && G.ITEMS.IT; if (!IT) return { get() {}, sync() {} };
    const D = {   /* id: [名稱, 圖示, 說明, 旗標→數量（劇情道具）或 效果 [e, v, 分鐘]] */
      sz_bonestone: ['女媧的補骨石', 'ic_sz_bonestone', '女媧給的五色小石頭。握著它，傷口好得比較快。', f => f.szm_birds ? 1 : 0],
      sz_surtsword: ['蘇爾特的斷劍', 'ic_sz_surtsword', '火巨人斷掉的劍，摸起來還是溫的。', f => f.szm_north ? 1 : 0],
      sz_owlfeather: ['貓頭鷹的羽毛', 'ic_sz_owlfeather', '雅典娜給的。需要奧林匹斯的時候，把它丟向天空。', f => f.szm_west && !f.sz17_athena ? 1 : 0],
      sz_hanbaflag: ['旱魃軍旗', 'ic_sz_hanbaflag', '真綠洲湖底撈起來的舊軍旗。赫連漠守了它很久。', f => f.sz7_helian ? 1 : 0],
      sz_pill_soul: ['喚魂金丹', 'ic_sz_pill_soul', '能把走散的魂叫回來。要給九黎的聖母。', f => f.sz9_bifang && !f.sz9_mother ? 1 : 0],
      sz_pill_ice: ['融冰金丹', 'ic_sz_pill_ice', '能讓冰化開一點點。要帶去長白山天池。', f => f.sz9_bifang && !f.sz10_linghan ? 1 : 0],
      sz_pill_shennong: ['神農金丹', 'ic_sz_pill_shennong', '戰鬥中倒下時，自動站起來一次，生命全滿（自動使用）。', f => f.sz_pillItem || 0],
      sz_jiaopearl: ['鮫人珠', 'ic_sz_pearl', '鮫人族長給的謝禮。放在耳邊，聽得到湖水的聲音。', f => f.sz_jiaopearl ? 1 : 0],
      sz_letter: ['黎鳶的信', 'ic_sz_letter_liyuan', '黎鳶寫的信，字有點歪。', f => f.ep_jiuli ? 1 : 0],
      sz_dragonjade: ['昭寧的龍紋玉', 'ic_sz_dragonjade', '昭寧公主送的白玉，刻著一條小龍。', f => f.ep_tianjing ? 1 : 0],
      sz_mark: ['器紋', 'ic_sz_mark', '刻著神器紋路的青銅片。集齊十枚交給凌寒仙子。', f => f.qz_open ? 0 : Object.keys(f.qz_marks || {}).length],
      sz_horn: ['牛角碎片', 'ic_sz_horn', '一截焦黑的巨大牛角。拿去拒馬關給鐵匠。', f => f.nm_horn && !f.nm_token ? 1 : 0],
      sz_fanleaf: ['芭蕉扇葉', 'ic_sz_fanleaf', '鮫人少女送的芭蕉葉，葉脈帶金。', f => f.nm_leaf && !f.nm_token ? 1 : 0],
      sz_firepearl: ['避火珠', 'ic_sz_firepearl', '凌寒仙子結的珠子。火燒不到它身邊一小圈。', f => f.nm_pearl ? 1 : 0],
      sz_pingtian: ['平天令', 'ic_sz_pingtian', '拒馬關鐵匠打的黑鐵令牌。火焰山的火牆會讓路。', f => f.nm_token ? 1 : 0],
      sz_greyfeather: ['灰燼之羽', 'ic_sz_greyfeather', '一半白、一半燒黑的大羽毛。從很深的地方來。', f => f.nm_clear ? 1 : 0],
      sz_abysskey: ['深淵之鑰', 'ic_sz_abysskey', '克洛諾斯的影子留下的黑石鑰匙。', f => f.zy_clear ? 1 : 0],
      sz_gourd: ['天京茶館的酒葫蘆', 'ic_sz_gourd', '李長歌以前的東西。拿去還給他。', f => f.b1_gourd && !f.mev_sz_B1 ? 1 : 0],
      sz_tassel_old: ['真綠洲的劍穗', 'ic_sz_tassel', '李長歌以前的東西。拿去還給他。', f => f.b1_tassel && !f.mev_sz_B1 ? 1 : 0],
      sz_brokendao: ['涿鹿的斷刀', 'ic_sz_brokendao', '李長歌以前的東西。拿去還給他。', f => f.b1_blade && !f.mev_sz_B1 ? 1 : 0],
      sz_tassel: ['李長歌的劍穗', 'ic_sz_tassel', '李長歌送的劍穗。他說：「我用不到了，你拿著。」', f => f.mev_sz_B1 ? 1 : 0],
      sz_storybook: ['說書人的話本', 'ic_sz_storybook', '說書人照你們的事寫的話本（收藏品）。', f => f.mev_sz_B5 ? 1 : 0],
      sz_clay: ['女媧的泥人', 'ic_sz_clayfigure', '女媧捏的泥人（收藏品）。', f => (f.mev_sz_B7 ? 1 : 0) + Math.min(12, f.c7_n || 0)],
      sz_tungwood: ['桐木', 'ic_sz_tungwood', '神農架的桐木，敲起來聲音很好。伏羲要 3 塊。', f => f.mev_sz_B9 ? 0 : (f.b9_wood || 0)],
      sz_mechpart: ['機關零件', 'ic_sz_mechpart', '禽小鈴給的零件（收藏品）。', null],
      sz_token: ['鎮妖塔代幣', 'ic_sz_tower_token', '鎮妖塔的影子散掉時留下的青銅牌，刻著一個「鎮」字。', f => f.zy_tok || 0],
      sz_wine: ['醉仙酒', 'ic_sz_wine', '經驗 +30%，10 分鐘', ['exp', 30, 10]],
      sz_ration: ['軍糧・乾糧', 'ic_sz_ration', '攻擊 +10%、防禦 +10%，10 分鐘', ['atkdef', 10, 10]],
      sz_specialty: ['各地名產', 'ic_sz_specialty', '金錢 +20%，10 分鐘', ['gold', 20, 10]],
      sz_pearl: ['鮫人珍珠', 'ic_sz_pearl', '掉寶 +20%、移動速度 +15%，10 分鐘', ['drop', 20, 10]] };
    for (const id in D) { const [n, ic, d, x] = D[id]; IT[id] = Array.isArray(x) ? { n, ic, d, e: x[0], v: x[1], m: x[2], sz: 1 } : { n, ic, d, key: 1, sz: 1 }; }
    let pre = 0; const preload = () => { if (pre || !G.ASSET || !G.ASSET.img) return; pre = 1; for (const id in D) G.ASSET.img(D[id][1], 'a/ic2/' + D[id][1] + '.webp?v=' + G.VER).catch(() => 0); };
    const inv = () => { const r = G.RPG.d(); return r.itm = r.itm || {}; };
    function sync() { preload(); const f = F(), c = inv(); for (const id in D) { const fn = D[id][3]; if (typeof fn !== 'function') continue; const n = Math.max(0, Math.min(99, fn(f) | 0)); if (n) c[id] = n; else delete c[id]; } }
    const add = (id, n) => { if (G.ITEMS && G.ITEMS.add) G.ITEMS.add(id, n); };
    function get(t) { t = String(t || ''); let m;   /* 地圖事件的獎勵字串 → 實體道具 */
      const n = (m = t.match(/×\s*(\d+)/)) ? +m[1] : 1;
      if (/^醉仙酒/.test(t)) add('sz_wine', n); else if (/軍糧|乾糧/.test(t)) add('sz_ration', n); else if (/^鮫人珍珠/.test(t)) add('sz_pearl', n); else if (/^機關零件/.test(t)) add('sz_mechpart', n);
      else if (/^(海鹽餅|糖葫蘆|藥膳湯|烤羊肉|醉蝦|楓葉糕|酥油茶|名產)/.test(t)) add('sz_specialty', n);
      else if (/^昭寧的謝禮/.test(t)) { G.RPG.d().gold += 1500; setTimeout(() => G.UI.toast('錢 +1500'), 600); }
      else if (/^銅錢/.test(t)) { G.RPG.d().gold += 300; }
      else if (/^回復藥/.test(t) && G.SHOP && G.SHOP.cons) { const c = G.SHOP.cons(); c.herb = Math.min(20, (c.herb || 0) + n); }
      sync(); G.SAVE.markDirty(); }
    G.SZITEMS = { D, sync, get };
    return { get, sync }; })();
  /* r3.773.0：終章稱號進稱號表（角色頁可配戴；條件達成後自動解鎖） */
  (function szT() { const T2 = G.TITLE; if (!T2 || !T2.add) return G.WAIT(szT, 300);
    const L2 = [['sz_guard', '公主的護衛', '陪昭寧公主逛完神州七個據點', f => !!f.mev_sz_A3, { gf: 10 }, '金錢 +10%'],
      ['sz_clay', '女媧的泥人', '收集女媧捏的十二個泥人', f => (f.c7_n || 0) >= 12, { hpP: 3 }, '生命 +3%'],
      ['sz_ten', '十器之主', '器冢十層全破', f => !!f.qz_clear, { atkP: 5, crit: 2 }, '攻擊 +5%、會心率 +2%'],
      ['sz_pingtian', '平天', '打倒火焰山的牛魔王', f => !!f.nm_clear, { defP: 5, hpP: 3 }, '防禦 +5%、生命 +3%'],
      ['sz_abyss', '深淵之底', '打倒深淵最底的撒旦', f => !!f.sa_clear, { atkP: 6, critD: 10 }, '攻擊 +6%、會心傷害 +10%']];
    for (const q of L2) T2.add([q[0], q[1], q[2], () => q[3](F()), q[4], q[5]]); })();
  const titleNow = () => { try { if (G.TITLE && G.TITLE.check) G.TITLE.check(); } catch (x) {} };
  const goMap = (to, at) => G.STORY.later(15, () => { SC.trans = { t: 0, to, at }; });
  const week = (n, text, lines) => fn('SZ19', '崑崙深處：第' + n + '週', { near: null, cast: GODS(), beats: () => [{ say: L(...lines) }], done: () => { F().szm_week = n; G.SAVE.markDirty(); } });
  Q.add({ id: 'szm', ch: 17, main: true, after: 'sz6', title: '一個月', desc: '阿鳶被帶走了。女媧把你從雲海裡撈了起來。', reward: { exp: 4000, gold: 2400 },
    steps: [
      fn('SZ19', '崑崙深處：醒來', { near: null, cast: GODS(),
        beats: () => [{ say: L(...G.LN('szm.1'), X('（猛地抬頭）……蒼真？蒼真！'), X('你醒了……你醒了……（把臉埋進袖子裡）'), ...G.LN('szm.2'), X('（站起來）……深淵。'),
            X('蒼真，你記得嗎？打完八岐的時候，須佐之男大人說過——「聽到『深淵』兩個字，要告訴我。」'), ...G.LN('szm.3'), X('我去寫信。神社的八咫烏，一定找得到他。'),
            ...G.LN('szm.4')) }],
        done: () => { flag('szm_wake'); flag('sz_crow'); } }),
      week(1, '', [X('（端著藥）女媧大人說，你的骨頭斷了三根。……不准下床。'), PX('hayate', '我飛下山看過了。西北的沙漠起了很大的沙暴，沙裡有人在走——一排一排的，像軍隊。'),
        PX('ibaraki', '西北那邊在打仗，可是看不到人。', '茨木說西北那邊在打仗，可是看不到人。'), X('山下的村子說，好多以前只在書上的兇獸，從地底下跑出來了。')]),
      week(2, '', [PX('kuzuha', '狐族的朋友從天京傳話來……城裡有人睡著了，叫不醒。一個、兩個……越來越多。'), X('昭寧公主寫了信來。（念）「天京的大夫都說是怪病。我不信。蒼真，你好了一定要回來。」'),
        PX('enno', '地震的線，我畫在地上了。你看——所有的裂縫，都往同一個方向延伸。西邊。很高的地方。')]),
      week(3, '', [PX('yorimitsu', '南邊的山裡有黑煙。不是燒村子的煙。是從一座寨子裡冒出來的，很黑，很臭。', '賴光大人說，南邊有一座寨子，冒著不好的黑煙。'),
        PX('shion', '湖、河、井……這個月所有的水，都在往西流一點點。很小，可是每一條都是。'), X('（低頭）……阿鳶，不知道現在怎麼樣。'), ...G.LN('szm.5'), X('你怎麼知道？'), ...G.LN('szm.6')]),
      week(4, '', [PX('takemikazuchi', '高原上的雷雲，三天沒有散了。雷是往地下打的。'), ...G.LN('szm.7')]),
      fn('SZ19', '崑崙深處：兩隻鳥', { near: null, cast: GODS().concat([{ k: 'ow', u: 'n_sz_owl_messenger', name: '貓頭鷹', at: [910, 610], face: -1, act: 'perch' }]),   /* r3.772.0：貓頭鷹＝SZV2_03 信鴞；福金＝北歐外傳的渡鴉本人（動物 NPC 會自己飛走 → 用圖集站位） */
        beats: (C, m) => [{ fn: () => { bStand(m, 'fj', 'n_gd_huginn', 'perch_idle', '福金', 980, 600, -1, 1); }, wait: 5 }, { say: L(...G.LN('szm.8'), X('……福金？'), ...G.LN('szm.9'), X('你骨頭還沒——'), ...G.LN('szm.10')) }],
        done: () => { flag('szm_birds'); toastItem('女媧的補骨石'); goMap('G11', [1150, 660]); } }),
      /* 北方 */
      fn('G11', '奧丁大廳：消失的冬天', { near: 'od', r: 260, label: '奧丁', cast: [{ k: 'od', who: '奧丁', at: [1380, 580] }, { k: 'fr', who: '芙蕾雅', at: [1250, 600] }],
        beats: () => [{ say: L(...G.LN('szm.11'),
            X('那裡……在叫牠們？'), ...G.LN('szm.12'), P('ibaraki', '火巨人的劍，被誰撿走了？'), ...G.LN('szm.13')) }],
        done: () => flag('szm_odin') }),
      fn('G12', '世界樹根：被拖過的痕跡', { near: 'ur', r: 260, label: '兀兒德', cast: [{ k: 'ur', who: '兀兒德', at: [520, 600] }],
        beats: () => [{ say: L(...G.LN('szm.14'), X('……兩條？'), ...G.LN('szm.15'),
            P('yorimitsu', '（指著刻痕的一角）……這個，是不是用斧頭在撐天的人？'), ...G.LN('szm.16')) }], keep: ['ur'] }),
      /* r3.796.0：真的「攔下」——巨人兵排著隊往樹根的洞口走，打到的會回頭打你，走進洞口就算下去了一隻（後面還有隊伍補上）；全部攔下才算完（356 chase） */
      { t: 'fn', map: 'G12', at: [900, 640], text: '世界樹根：攔下往地底走的巨人', run: (q, done) => { if (!G.QSTAGE) return done();
        G.QSTAGE.chase({ map: 'G12', exit: [470, 600], from: [1250, 630], runners: { foes: ['gd_frost_giant', 'gd_fire_giant'], n: 6 }, runSpd: 0.45, orb: 'dark', orbTint: '150,200,255',
          title: '攔下往地底走的巨人', sub: '別讓牠們走進洞口', barLabel: '攔下巨人', gotText: '攔下一隻', escTitle: '下去了一隻！', doneTitle: '巨人隊伍攔下了',
          lines: { start: ['yorimitsu', '排著隊往下走……像被叫回家的人。'], esc: ['shiro', '下去一隻了。後面還有。'] } }, done); } },
      fn('G12', '世界樹根：泉水旁的三女神', { near: 'ur', r: 260, label: '三女神',
        cast: [{ k: 'ur', who: '兀兒德', at: [760, 600] }, { k: 've', who: '薇兒丹蒂', at: [880, 590] }, { k: 'sk', who: '詩蔻蒂', at: [1000, 600] }],
        beats: () => [{ say: L(...G.LN('szm.17'), X('……人，可以把自己剪成兩半嗎？'), ...G.LN('szm.18'),
            () => F().gd_asmund_ok !== 0 ? G.LN('szm.20') : null,
            ...G.LN('szm.19')) }],
        done: () => { flag('szm_root'); flag('szm_norns'); } }),
      fn('G11', '奧丁大廳：換我借你', { near: 'od', r: 260, label: '奧丁', cast: [{ k: 'od', who: '奧丁', at: [1380, 580] }, { k: 'fr', who: '芙蕾雅', at: [1250, 600] }],
        beats: () => [{ say: L(...G.LN('szm.21')) }],
        done: () => { flag('szm_north'); toastItem('蘇爾特的斷劍'); goMap('O04', [760, 600]); } }),
      /* 西方 */
      fn('O04', '奧林匹斯神殿：十二座空王座', { near: 'ze', r: 280, label: '宙斯', cast: [{ k: 'ze', who: '宙斯', at: [1028, 470] }, { k: 'at', who: '雅典娜', at: [900, 500] }],
        beats: () => [{ say: L(...G.LN('szm.22'), X('（摀住嘴）……'), ...G.LN('szm.23'), P('takemikazuchi', '（很久沒有說話，然後只說了一句）……雷神，也有父親。'),
            ...G.LN('szm.24')) },
          { say: L(...G.LN('szm.25'), P('kuzuha', '（小聲）……一直在笑的聲音。'), P('hayate', '屠剛說過一樣的話。山頂上，給他黑石頭的那個人。'),
            ...G.LN('szm.26')) }],
        done: () => { flag('szm_zeus1'); flag('szm_athena'); } }),
      fn('O05', '奧林匹斯競技場：看台上的宙斯', { near: 'ze', r: 260, label: '宙斯', cast: [{ k: 'ze', who: '宙斯', at: [830, 560] }],
        beats: () => [{ say: L(...G.LN('szm.27')) }],
        done: () => flag('szm_zeus2') }),
      fn('O04', '奧林匹斯神殿：雅典娜在門口等著', { near: 'at', r: 240, label: '雅典娜', cast: [{ k: 'at', who: '雅典娜', at: [900, 500] }],
        beats: () => [{ say: L(...G.LN('szm.28')) }],
        done: () => { flag('szm_west'); toastItem('貓頭鷹的羽毛'); goMap('SZ19', [760, 640]); } }),
      /* 三個名字 */
      fn('SZ19', '崑崙深處：三個名字', { near: null, cast: GODS(),
        beats: () => [{ say: L(...G.LN('szm.29'), X('……所以，那個黑影要阿鳶，是為了從這邊打開它。'), ...G.LN('szm.30')) },
          { fn: () => { SC.shake = 14; }, wait: 30 },
          { say: L(...G.LN('szm.31'), P('takemikazuchi', '……雷，往下打了。'), ...G.LN('szm.32'),
            X('盤古斧不是被搶走了嗎？'), ...G.LN('szm.33')) }],
        done: () => flag('szm_done') }),
      fn('SZ19', '崑崙深處・夜：雲海邊', { near: null, cast: GODS(),
        beats: () => [{ say: L(() => xueHere() ? G.LN('szm.34')
              : G.LN('szm.35'),
            P('shiro', '奧丁的兩隻鳥，跟我說了好多話。……牠們也會累。'), P('kuzuha', '芙蕾雅大人還記得小雪的飯糰。……神也會記得這種小事呢。'), P('ibaraki', '宙斯那老頭……我收回所有說他是普通老頭子的話。他是個普通的兒子。'),
            P('hayate', '北方的風停了，西方的風在繞圈，這裡的風往下吹。……全世界的風，都在往同一個地方去。'), P('shion', '三個名字，同一個地方。……那裡一定很冷。'), P('yorimitsu', '神亦有不能斬之物。……吾等的刀，就替他們斬吧。'),
            P('enno', '前鬼說他要寫信給宙斯，叫他別怕。後鬼說宙斯看不懂前鬼的字。……我幫他寫。'), P('takemikazuchi', '（看著雷雲）他說「那是我的家務事」。……我懂。我們都有不能交給別人的那一戰。')) }],
        done: () => flag('sz_heart_6') })] });

  /* ======================= 第七段　西北荒漠（台詞稿 2026-12-16_0640_SZ_CH7_DESERT_SCRIPT_v1） ======================= */
  /* 代用：蒙驍＝官兵圖、副將＝戍卒、伙夫＝店小二（將軍組圖未交）；赫連漠＝沙鬼刀兵放大的精英（同一支軍隊的甲；頭目圖未交） */
  const U_MENG = 'n_sz_meng_xiao', U_VICE = 'n_sz_vice_general', U_COOK = 'n_sz_cook', U_LI = 'n_sz_li_changge', U_TG = 'n_sz_tu_gang';
  const 李 = t => say('li_changge', t);
  const 屠2 = t => say('sz_tu_gang', t);
  /* 地圖友軍（李長歌、屠剛）：同 350 的洛千機，換圖就換人；離開這張圖就收掉 */
  const ALLY = {};
  /* o.cl／o.q：動作名不同的協戰者（禽小鈴：沒有跑步、受傷，只有小錘 atk1、木鳥 skill1） */
  function allyJoin(k, u, name, x, y, o) { const M = G.MALLY; if (!M || ALLY[k]) return; const lv = Math.max(SC.def.lv || 1, (G.RPG.d().lv || 1)); const Qa = (o && o.q) || ['atk1', 'atk2', 'atk3', 'skill1'];
    ALLY[k] = M.spawn({ map: SC.id, x, y, u, lv, hpK: 6, atkK: 2.2, leash: G.HERO_H * 12, name, hk: 0.96, cl: Object.assign({ idle: 'idle', walk: 'run', attack: Qa[0], hurt: 'hurt' }, o && o.cl),
      hfx: s => { s.cl.attack = Qa[(Qa.indexOf(s.cl.attack) + 1) % Qa.length]; } }); }
  function allyDrop(k) { const M = G.MALLY; for (const kk of k ? [k] : Object.keys(ALLY)) { const a = ALLY[kk]; delete ALLY[kk]; if (M && a) { const i = M.list.indexOf(a); if (i >= 0) M.list.splice(i, 1); } } }
  K.LOCKS.push(() => allyDrop());
  const allyFight = (m, k, u, name) => ({ fn: () => { const n = m.C[k]; if (n) { allyJoin(k, u, name, n.x, n.y); AMB().remove(n); delete m.C[k]; } }, wait: 5 });
  /* 依序生精英（沙鬼精英 10 隻）：每打倒一隻才出下一隻；each(i) 可插台詞 */
  const eliteRun = (map, text, types, n, each) => ({ t: 'fn', map, text, run: (q, done) => { let i = 0; const one = () => { if (SC.id !== map) return; if (i >= n) { G.STORY.later(30, done); return; }
      const T = types[i % types.length]; Promise.resolve(G.ASSET.enemies([T])).then(() => { const c = SC.def.nodes.center, p = (SC.snap && SC.snap(c[0] + 220 * (i % 2 ? -1 : 1), c[1] - 20, 'open', 220)) || c;
        const e = G.spawnOni(p[0], p[1], 20, Math.max(SC.def.lv || 1, (G.RPG.d().lv || 1) + 1), T); if (!e) { i++; one(); return; } e.name = '沙鬼精英'; e.ratio = (e.ratio || 1) * 1.3; e.r0 = e.ratio; e.hp = e.hpMax = Math.round(e.hpMax * 3); e.qid = '_ck';
        G.UI.toast('沙鬼精英　' + (i + 1) + '／' + n); const w = () => { if (SC.id !== map) return; if (e.st === 'dead' || e.hp <= 0) { i++; const r = each && each(i); if (r) G.DLG.start(r, () => G.STORY.later(20, one)); else G.STORY.later(30, one); return; } G.STORY.later(15, w); }; G.STORY.later(30, w); }); };
    one(); } });
  /* 赫連漠：打到一半停下來演一段，再打完 */
  /* r3.771.0：赫連漠頭目圖到了（Chara03）→ 正式頭目戰（347 sz_helian_mo）；打到一半停下來演一段（李長歌的劍），再打完 */
  const helianStep = (() => { const b = bossStep('SZ26', 'sz_helian_mo', '真綠洲：打倒沙王・赫連漠', [1150, 640]), r0 = b.run;
    b.run = (q, done) => { r0(q, done); G.STORY.later(20, () => { if (SC.id === 'SZ26') allyJoin('li', U_LI, '李長歌', 850, 640); }); let i = 0;
      const w = () => { const B = G.BOSS, enc = B && B.enc; if (SC.id !== 'SZ26') return; if (!enc || enc.id !== 'sz_helian_mo') { G.STORY.later(20, w); return; } if (enc.done || i) return; const e = enc.units[0];
        if (e && e.hp <= e.hpMax * 0.5 && e.hp > 0 && !G.DLG.active()) { i = 1; G.DLG.start(L({ do: () => { const S = G.SZFX; if (S) S.clash(S.who('李長歌'), S.need('赫連漠', 'b_sz_helian_mo', 1.33, 260), { a: 'guard', b: 'skill1' }); } }, ...G.LN('351_sz_story2.1'), { do: () => { const S = G.SZFX, b = S && S.need('赫連漠', 'b_sz_helian_mo', 1.33, 260); if (b) { S.burst(b.x, b.y - 40, 'rot_mist', 60); S.burst(b.x, b.y, 'fear_cry', 50); } } }, ...G.LN('351_sz_story2.2'),
          P('kuzuha', '他身上有一股藥味……很好聞的藥味。跟神女手心的味道一樣。'), X('……神農鼎。有人用神農鼎，把他叫醒了。'))()); return; } G.STORY.later(6, w); }; G.STORY.later(60, w); }; return b; })();
  const HELIAN = (at, face, clip) => ({ k: 'hl', u: 'n_sz_helian_mo', name: '赫連漠', at, face, act: clip === 'hurt' ? 'down' : null });   /* r3.771.0：赫連漠站位（正式圖；打完＝單膝跪地停住） */
  const spare = () => F().sz_tugang === 'spare', killed = () => F().sz_tugang === 'kill';
  Q.add({ id: 'sz7', ch: 17, main: true, after: 'szm', title: '西北荒漠', desc: '伏羲說：被搶走的神器拿不回來，就把還沒被拿走的找齊。先去西北的拒馬關。', reward: { exp: 4400, gold: 2600 },
    steps: [
      /* 第一場　關上的火 */
      fn('SZ22', '拒馬關：守關的將軍', { near: 'mx', r: 220, label: '蒙驍',
        cast: [{ k: 'mx', u: U_MENG, name: '蒙驍', at: [1300, 600], face: 1 }, { k: 'vg', u: U_VICE, name: '副將', at: [1420, 580], face: 1 }, { k: 'ck', u: U_COOK, name: '伙夫', at: [1150, 620], face: 1 }],
        beats: () => [{ say: L(...G.LN('sz7.1'),
            X('是什麼樣的兵？'), ...G.LN('sz7.2'), P('yorimitsu', '（翻看甲片）……這種甲，我只在神社的古畫上看過。很老很老的形制。'), ...G.LN('sz7.3'),
            () => killed() ? G.LN('sz7.4')
              : G.LN('sz7.5')) }],
        done: () => flag('sz7_pass') }),
      /* 第二場　出兵 */
      fn('SZ23', '關下山谷：跟著沙鬼走', { near: null, cast: [{ k: 'mx', u: U_MENG, name: '蒙驍', at: [260, 650], face: 1 }],
        beats: () => [{ say: L(...G.LN('sz7.6')) }], keep: ['mx'] }),
      { t: 'kill', map: 'SZ23', at: [900, 640], text: '關下山谷：擊退沙鬼兵', n: 12, foes: ['sz_shagui_blade', 'sz_shagui_bow'] },
      fn('SZ23', '關下山谷：谷口岩石上的野獸', { near: null, cast: [{ k: 'zy', anim: 'e_sz_zhuyan', clip: 'idle', hk: 0.9, nat: 1, name: '朱厭', at: [1180, 560], face: -1 }, { k: 'mx', u: U_MENG, name: '蒙驍', at: [940, 640], face: 1 }],
        beats: C => [{ say: L(...G.LN('sz7.7'), P('kuzuha', '朱厭……書上說，牠一出現，天下就會有大兵。'), ...G.LN('sz7.8'),
            { choice: [
              { label: '讓牠走', then: [{ do: () => { F().sz7_zhuyan = 1; G.SAVE.markDirty(); } }, ...G.LN('sz7.9')] },
              { label: '打倒牠', then: [{ do: () => { F().sz7_zhuyan = 0; G.SAVE.markDirty(); } }] }] }) },
          { fn: () => { if (C.zy) { C.zy.alpha = 0; G.NPC = G.NPC.filter(n => n !== C.zy); } }, wait: 5 }] }),
      ckill(() => F().sz7_zhuyan === 0, { map: 'SZ23', at: [1150, 600], text: '關下山谷：打倒朱厭', elite: '朱厭', eliteT: 'sz_zhuyan', eliteR: 1.1, eliteSub: '一出現，天下就有大兵' }),
      { t: 'fn', map: 'SZ23', text: '關下山谷：朱厭倒下', run: (q, done) => { if (F().sz7_zhuyan !== 0) { flag('sz7_march'); done(); return; } G.DLG.start(G.LN('sz7.10'), () => { flag('sz7_march'); done(); }); } },
      /* 第三場　沙丘上的包圍 */
      fn('SZ25', '海市蜃樓綠洲：湖邊的歡呼', { near: null, cast: [{ k: 'mx', u: U_MENG, name: '蒙驍', at: [400, 650], face: 1 }, { k: 'sh', anim: 'e_sz_shen', clip: 'idle', hk: 0.9, nat: 1, name: '蜃', at: [700, 600], face: -1 }],
        keep: ['mx'],
        beats: C => [{ say: L(...G.LN('sz7.11'), P('shion', '……不對。那個湖，沒有水的味道。'),
            ...G.LN('sz7.12'),
            { choice: [
              { label: '指出真綠洲的方向', then: [{ do: () => { F().sz7_shen = 1; G.SAVE.markDirty(); } }, ...G.LN('sz7.13')] },
              { label: '打倒牠', then: [{ do: () => { F().sz7_shen = 0; G.SAVE.markDirty(); } }] }] }) },
          { fn: () => { if (C.sh) { C.sh.alpha = 0; G.NPC = G.NPC.filter(n => n !== C.sh); } }, wait: 5 }] }),
      ckill(() => F().sz7_shen === 0, { map: 'SZ25', at: [800, 620], text: '海市蜃樓綠洲：打倒蜃', elite: '蜃', eliteT: 'sz_shen', eliteR: 1.1, eliteSub: '吐出來的綠洲分不清真假' }),
      { t: 'kill', map: 'SZ25', at: [800, 640], text: '海市蜃樓綠洲：被沙鬼包圍', n: 10, foes: ['sz_shagui_blade', 'sz_shagui_bow', 'sz_shagui_rider'] },
      { t: 'fn', map: 'SZ25', text: '海市蜃樓綠洲：又一波沙鬼', run: (q, done) => { if (F().sz7_zhuyan === 1) { done(); return; } G.DLG.start(G.LN('sz7.14'), done); } },
      /* r3.796.0：和蒙驍背靠背撐住——沙鬼兵一波一波撲向他，上方「蒙驍」安危條與剩餘秒數（356 ritual 守護） */
      { t: 'fn', map: 'SZ25', at: [800, 640], text: '海市蜃樓綠洲：撐住', run: (q, done) => { if (!G.QSTAGE) return done();
        G.QSTAGE.ritual({ map: 'SZ25', p: [800, 640], npc: { u: U_MENG, name: '蒙驍', face: 1, fight: { q: ['atk1', 'atk2', 'atk3'], sk: 'skill1', fx: 'whirlwind', n: '破陣槍', line: '「拒馬關的槍，只往前！」' } }, guard: 1, dur: 35, hitDmg: 3, foes: ['sz_shagui_blade', 'sz_shagui_bow'], maxN: 6, every: 300, elite: false, dist: 360,
          sigil: false, aura: false, shards: false, inflow: false, marks: [], fin: 'calm', cam: 1.3, sfx: ['x2_core', 'fx_dust', '210,180,130', 1.4],
          title: '撐住', sub: '沙鬼兵從四面湧上來', barLabel: '蒙驍', failTitle: '蒙驍倒下了', doneTitle: '這一波退了', lines: { hit: '……還撐得住！', near: '沙鬼兵衝著蒙驍去了！' } }, done); } },
      fn('SZ25', '海市蜃樓綠洲：撐不住了', { near: null,
        cast: [{ k: 'mx', u: U_MENG, name: '蒙驍', at: [700, 650], face: 1 }, { k: 'tg', u: U_TG, name: '屠剛', at: [1500, 560], face: -1 }, { k: 'li', u: U_LI, name: '李長歌', at: [1100, 470], face: -1 }],
        keep: ['mx'],
        beats: (C, m) => [{ fn: () => { if (!spare() && C.tg) { C.tg.alpha = 0; } if (C.li) C.li.alpha = 0; if (G.SZFX) G.SZFX.foes(['sz_shagui_blade', 'sz_shagui_bow', 'sz_shagui_blade'], 12, { at: [760, 640], r: 330, from: [420, 620] }); }, say: L(...G.LN('sz7.15'), X('蒼真——西邊的沙丘！又來了！')) },   /* r3.798.0：沙鬼兵真的從西邊湧上來圍住 */
          { fn: () => { if (spare() && C.tg) npcGo(C.tg, 940, 620, 3.2); }, wait: 10 },
          { until: () => !spare() || !C.tg.march, late: () => { if (C.tg) { C.tg.x = 940; C.tg.y = 620; C.tg.march = 0; settle(C.tg); } }, wait: 300 },
          { say: L(() => spare() ? G.LN('sz7.16') : null) },
          { fn: () => { if (C.li) { C.li.alpha = 1; pose(C.li, 'drink'); if (G.SZFX) for (const e of G.SZFX.L) e.face = C.li.x > e.x ? 1 : -1; } }, say: L(...G.LN('sz7.17')) },
          { fn: () => { if (G.SZFX && C.li) { const t1 = G.SZFX.toward(C.li, 320) || [C.li.x + 800, C.li.y + 120]; G.SZFX.wave(C.li, t1[0], t1[1], { steps: 14, band: 1.6 }); G.SZFX.later(34, () => { const t2 = G.SZFX.toward(C.li, 380); if (t2) G.SZFX.wave(C.li, t2[0], t2[1] - 60, { steps: 12, band: 1.2, clip: 'skill2' }); }); } else { pose(C.li, 'skill1'); fx(C.li, 'holy_trail', 50); } }, wait: 95 },   /* r3.798.0：兩道劍氣真的推過去，沙鬼一隻一隻打飛化沙 */
          { fn: () => { if (G.SZFX) for (const e of G.SZFX.L) if (e.st !== 'dead') { e._to = [e.x + (e.y < 640 ? -60 : 60), e.y + (e.y < 640 ? -120 : 120)]; } }, wait: 30 },   /* 剩下的往兩邊退，包圍圈裂開一條路 */
          { say: L(...G.LN('sz7.18'), () => spare() ? 屠2('（張著嘴）……') : null, ...G.LN('sz7.19'),
            X('（小聲）……蒼真，那把劍……'), P('takemikazuchi', '……那不是凡人的劍。')) }, { fn: () => { if (G.SZFX) G.SZFX.clear(); }, wait: 20 }],
        done: () => flag('sz7_siege') }),
      /* 第四場　喝酒的劍客 */
      fn('SZ25', '海市蜃樓綠洲：喝酒的劍客', { near: 'li', r: 220, label: '李長歌',
        cast: [{ k: 'li', u: U_LI, name: '李長歌', at: [900, 600], face: -1 }, { k: 'mx', u: U_MENG, name: '蒙驍', at: [700, 650], face: 1 }, { k: 'tg', u: U_TG, name: '屠剛', at: [1020, 630], face: -1 }],
        beats: C => [{ fn: () => { if (!spare() && C.tg) { C.tg.alpha = 0; G.NPC = G.NPC.filter(n => n !== C.tg); } }, say: L(...G.LN('sz7.20'), X('那把劍……是哪裡來的？'), ...G.LN('sz7.21'),
            () => spare() ? G.LN('sz7.22') : null) }],
        done: () => flag('sz7_li') }),
      /* 第五場　海市蜃樓 */
      fn('SZ24', '西北荒漠：一層一層的假綠洲', { near: null, cast: [{ k: 'li', u: U_LI, name: '李長歌', at: [280, 640], face: 1 }],
        beats: (C, m) => [{ say: L(...G.LN('sz7.23')) }, allyFight(m, 'li', U_LI, '李長歌')] }),
      { t: 'kill', map: 'SZ24', at: [900, 640], text: '西北荒漠：打散沙鬼', n: 100, foes: ['sz_shagui_blade', 'sz_shagui_bow', 'sz_shagui_rider', 'sz_dayuan'] },
      eliteRun('SZ24', '西北荒漠：打倒沙鬼精英', ['sz_shagui_blade', 'sz_shagui_rider', 'sz_shagui_bow'], 10, i => i === 5 ? G.LN('sz7.24') : null),
      fn('SZ24', '西北荒漠：蜃樓剝落', { near: null, cast: [{ k: 'li', u: U_LI, name: '李長歌', at: [760, 650], face: 1 }],
        beats: () => [{ fn: () => { allyDrop('li'); F().sz_portal = 1; G.SAVE.markDirty(); }, say: L(...G.LN('sz7.25'),
            () => F().sz7_shen === 1 ? G.LN('sz7.27') : null, ...G.LN('sz7.26')) }],
        done: () => flag('sz7_portal') }),
      /* 第六場　仗打完了 */
      fn('SZ26', '真綠洲：背對著湖的將軍', { near: 'hl', r: 320, label: '湖邊的將軍', cast: [{ k: 'li', u: U_LI, name: '李長歌', at: [900, 650], face: 1 }, HELIAN([1150, 620], 1)],
        beats: C => [{ fn: () => { if (C.hl) C.hl.face = 1; }, wait: 2 }, { fn: () => { if (C.hl) C.hl.face = -1; }, say: L(...G.LN('sz7.28')) }, { fn: () => { if (C.hl) G.NPC = G.NPC.filter(n => n !== C.hl); }, wait: 2 }] }),
      helianStep,
      fn('SZ26', '真綠洲：仗，打完了嗎', { near: null, cast: [{ k: 'li', u: U_LI, name: '李長歌', at: [1000, 650], face: 1 }, HELIAN([1130, 640], -1, 'hurt')],
        beats: C => [{ fn: () => { allyDrop('li'); }, say: L(...G.LN('sz7.29')) },
          { fn: () => { fx(C.hl, 'sand_throw', 50); fx(C.hl, 'drop_dust', 50); if (C.hl) { hold(C.hl); AMB().remove(C.hl); } }, wait: 30 },
          { say: L(...G.LN('sz7.30')) },
          { fn: () => { SC.shake = 10; }, say: L(...G.LN('sz7.31'), P('kuzuha', '相柳……！共工的臣子，九個頭，吐出來的東西能讓土地變成毒沼。'),
            ...G.LN('sz7.32')) },
          { fn: () => { const n = C.li; if (n) { allyJoin('li', U_LI, '李長歌', n.x, n.y); AMB().remove(n); delete C.li; } }, wait: 5 }] }),
      bossStep('SZ26', 'sz_xiangliu', '真綠洲：打倒相柳', [1150, 620]),
      fn('SZ26', '真綠洲：湖底的軍旗', { near: null, cast: [{ k: 'li', u: U_LI, name: '李長歌', at: [1000, 650], face: 1 }],
        beats: () => [{ fn: () => allyDrop('li'), say: L(...G.LN('sz7.33'), X('……他真的守住了。一直守到最後。')) }],
        done: () => { flag('sz7_helian'); flag('sz7_xiangliu'); toastItem('旱魃軍旗'); } }),
      /* 第七場　回關 */
      fn('SZ22', '拒馬關：沙鬼沒有再來了', { near: 'mx', r: 220, label: '蒙驍',
        cast: [{ k: 'mx', u: U_MENG, name: '蒙驍', at: [1300, 600], face: 1 }, { k: 'ck', u: U_COOK, name: '伙夫', at: [1150, 620], face: 1 }, { k: 'li', u: U_LI, name: '李長歌', at: [1450, 620], face: -1 }],
        beats: C => [{ say: L(...G.LN('sz7.34')) },
          { fn: () => pose(C.li, 'drink'), say: L(() => xueHere() ? G.LN('sz7.36')
              : G.LN('sz7.37'),
            P('shiro', '沙子化掉的時候，我聽到很多人在說「回家」。……好吵，可是很好。'), P('kuzuha', '那個將軍最後笑了。……狐狸也會替別人高興的。'), P('ibaraki', '等了幾千年，只為了聽一句「打完了」。……鬼也做不到。'),
            P('hayate', '沙漠的風，以前一直往東吹。今天晚上，往西吹了。……好像在送人。'), P('shion', '湖底的旗子，我想把它洗乾淨。……可以嗎？'), P('yorimitsu', '武人之死，不在倒下之時，而在無人記得之時。……我會記得他。'),
            P('enno', '前鬼哭了。後鬼說他沒哭，只是沙子跑進眼睛。……後鬼自己也是。'), P('takemikazuchi', '那把劍……揮出去的時候，雷都安靜了。那個喝酒的，不簡單。'), ...G.LN('sz7.35')) }],
        done: () => flag('sz_heart_7') })] });

  /* ======================= 第八段　九黎（台詞稿 2026-12-16_0650_SZ_CH8_JIULI_SCRIPT_v1） ======================= */
  /* 代用：長老＝高原老人、巫祝＝九黎織布婦、守封印的戰士／平原醒來的戰士＝九黎獵手、說災星的老人＝村長、聖母黎素心＝貴婦（人物包未交，均無半身像）
   *       蚩尤＝對馬現有圖（不持斧；半身像只有持斧版，先不放）、赫爾＝北歐現有圖半透明 */
  const U_ELD = 'n_sz_jiuli_elder', U_WU = 'n_sz_jiuli_shaman', U_GRD = 'n_sz_jiuli_guard', U_KID = 'n_sz_folk_jiuli_child', U_OLD = 'n_sz_jiuli_oldman', U_SU = 'n_sz_li_suxin';
  const 巫 = t => say('sz_jiuli_shaman', t), 素 = t => say('li_suxin', t);
  /* 〔白〕：暴雨結局時這句換人說（who＝替代的人） */
  const XW = (t, who) => () => xueHere() ? say('xue', t) : say(who, t);
  /* 〔夥〕不指定誰：隊伍裡第一位說 */
  const PA = t => () => { const id = team()[0]; return id ? say(K.PN[id], t) : null; };
  /* 頭目圖集當站位人物（蚩尤、赫爾）：先載圖集再放進場；ghost＝半透明 */
  function bStand(m, k, anim, clip, name, x, y, face, hk, ghost) { const n = { anim, hk: hk || 1, nat: 1, name, x, y, face: face || -1, noName: 1, szGhost: ghost ? 1 : 0 }; G.NPC.push(n); m.C[k] = n; (m.sts = m.sts || []).push(n);
    Promise.resolve(G.ANIM.load(anim)).then(u => { if (u && u.act) { n.u = u; n.clip = u.act[clip]; } }); return n; }
  const bGone = (m, k) => { const n = m.C[k]; if (n) { G.NPC = G.NPC.filter(o => o !== n); delete m.C[k]; } };
  (function gh() { const d0 = G.drawNpc; if (!d0) return G.WAIT(gh, 80); G.drawNpc = function (n) { if (!n || !n.szGhost) return d0.apply(this, arguments); const c = G.ctx; c.save(); c.globalAlpha *= 0.55; const r = d0.apply(this, arguments); c.restore(); return r; }; })();
  /* 黎鳶：九黎寨長老說出名字之後，名牌與台詞一律「黎鳶」 */
  const liyuan = () => { const ID = G.ID, c = ID && ID.CH && ID.CH.sz_ayuan; if (!c) return; if (F().sz_liyuan_name) c.n = '黎鳶'; };   /* 只改名牌；「黎鳶」這個名字本身對到 349 的 liyuan（半身像照台詞指定） */
  K.LOCKS.push((id, f) => { liyuan(); if (f.sz10_linghan && !f.sz11_open) f.sz11_open = 1; if (id === 'SZ09' && f.sz11_open) delete SC.lock.east; if (id === 'SZ34' && !f.sz8_night) SC.lock.east = '守封印的戰士擋在山路口：「祭祀地，外人不准去。」'; });
  /* 蚩尤（未持斧）：打到一半由劇情接手——血鎖在一半，不倒、不播倒地 */
  const chiyouHalf = { t: 'fn', map: 'SZ35b', text: '蚩尤祭祀地：打退復活的蚩尤', run: (q, done) => { const B = G.BOSS; if (!B || !B.DEF.ts_chiyou) { done(); return; }
      Promise.resolve(B.load('ts_chiyou')).then(() => { if (SC.id !== 'SZ35b') return; let fin = 0; const end = () => { if (!fin) { fin = 1; G.STORY.later(10, done); } };
        B.start('ts_chiyou', { x: 920, y: 560, lv: Math.max(SC.def.lv || 1, (G.RPG.d().lv || 1) + 2), onWin: end });
        const w = () => { const enc = B.enc; if (SC.id !== 'SZ35b' || !enc || enc.id !== 'ts_chiyou' || enc.done) return; const e = enc.units[0];
          if (e && e.hp <= e.hpMax * 0.5) { e.hp = Math.max(e.hp, Math.round(e.hpMax * 0.5)); e.inv = 999; enc.done = true; enc.winT = 43; try { if (enc.D.finish) enc.D.finish(enc); } catch (x) {}
            B.tg.length = 0; B.zones.length = 0; B.proj.length = 0; G.E = G.E.filter(o => !o.cyFake); if (e.mv && B.api.end) try { B.api.end(e); } catch (x) {} e.st = 'walk'; try { B.api.play(e, 'idle', true); } catch (x) {} return; }
          G.STORY.later(3, w); }; G.STORY.later(30, w); }); } };
  Q.add({ id: 'sz8', ch: 17, main: true, after: 'sz7', title: '九黎', desc: '李長歌說，劍在東邊的平原上變重了。往涿鹿去。', reward: { exp: 4800, gold: 2800 },
    steps: [
      /* 第一場　古戰場 */
      fn('SZ33', '涿鹿平原：暗紅色的草', { near: null, cast: [{ k: 'li', u: U_LI, name: '李長歌', at: [700, 640], face: 1 }],
        beats: (C, m) => [{ fn: () => pose(C.li, 'drink'), say: L(...G.LN('sz8.1'), P('ibaraki', '人？……不對，被什麼東西套著。'),
            XW('他們臉上的花紋……跟阿鳶墜子上的，好像。', 'shiro')) }, allyFight(m, 'li', U_LI, '李長歌')] }),
      { t: 'kill', map: 'SZ33', at: [1000, 640], text: '涿鹿平原：擋下被附身的九黎戰士', n: 8, foes: ['sz_jiuli', 'sz_tongtou', 'sz_chimei'] },   /* r3.772.0：魑魅正式圖 */
      fn('SZ33', '涿鹿平原：醒過來的戰士', { near: 'jw', r: 260, label: '倒在地上的戰士', cast: [{ k: 'jw', u: U_GRD, name: '九黎戰士', at: [1100, 650], face: -1 }],
        beats: C => [{ fn: () => { allyDrop('li'); fx(C.jw, 'dark_wave', 40); }, say: L(...G.LN('sz8.2')) }],
        done: () => flag('sz8_plain') }),
      /* 第二場　搖籃曲 */
      fn('SZ34', '九黎寨：門都關著', { near: null, cast: [{ k: 'kd', u: U_KID, name: '孩童', at: [760, 600], face: 1 }, { k: 'gd', u: U_GRD, name: '守封印的戰士', at: [900, 620], face: -1 }, { k: 'li', u: U_LI, name: '李長歌', at: [560, 650], face: 1 }],
        beats: C => [{ say: L(...G.LN('sz8.3')) },
          { wait: 1 }] }),
      fn('SZ34', '九黎寨：巫祝與長老', { near: 'wu', r: 260, label: '巫祝',
        cast: [{ k: 'wu', u: U_WU, name: '巫祝', at: [1000, 600], face: -1 }, { k: 'gd', u: U_GRD, name: '守封印的戰士', at: [900, 620], face: -1 }, { k: 'el', u: U_ELD, name: '長老', at: [1160, 590], face: -1 },
          { k: 'od', u: U_OLD, name: '老人', at: [1260, 640], face: -1 }, { k: 'li', u: U_LI, name: '李長歌', at: [780, 650], face: 1 }],
        beats: C => [{ say: L(...G.LN('sz8.4'), XW('……那首歌，是什麼樣的歌？', 'soma'), ...G.LN('sz8.5'),
            () => xueHere() ? nar('（小雪想了一下，輕輕哼了出來。）') : nar('（蒼真哼得很低、很走調。白丸在旁邊用尾巴拍著拍子。）'), ...G.LN('sz8.6'),
            巫('（手在發抖）……' + (xueHere() ? '妳' : '你') + '、' + (xueHere() ? '妳' : '你') + '怎麼會唱？'), ...G.LN('sz8.7')) },
          { say: L(...G.LN('sz8.8'),
            XW('（摀住嘴）……', 'shiro'), ...G.LN('sz8.9')) },
          { fn: (C2, m2) => { F().sz_liyuan_name = 1; G.SAVE.markDirty(); liyuan(); const o = G.SZST.cur && G.SZST.cur.C.od; pose(o, 'point'); }, say: L(...G.LN('sz8.10')) }],
        done: () => flag('sz8_lullaby') }),
      /* 第三場　夜路 */
      fn('SZ34', '九黎寨：深夜的白衣女人', { near: null, cast: [{ k: 'su', u: U_SU, name: '黎素心', at: [700, 580], face: 1 }, { k: 'li', u: U_LI, name: '李長歌', at: [560, 660], face: 1 }],
        beats: C => [{ say: L(...G.LN('sz8.11')) },
          { fn: () => npcGo(C.su, 1600, 600), wait: 40 },
          { say: L(...G.LN('sz8.12'), XW('（小聲）她的眼睛……', 'shiro'), ...G.LN('sz8.13')) },
          { fn: () => bye(C.su), wait: 5 }],
        done: () => { flag('sz8_night'); if (SC.id === 'SZ34') delete SC.lock.east; } }),
      /* 第四場　霧裡的影子 */
      fn('SZ35b', '蚩尤祭祀地：楓林', { near: null, cast: [{ k: 'su', u: U_SU, name: '黎素心', at: [920, 520], face: -1 }, { k: 'li', u: U_LI, name: '李長歌', at: [640, 640], face: 1 }],
        beats: (C, m) => [{ say: L(...G.LN('sz8.14'), P('kuzuha', '（小聲）說書人說，蚩尤的枷鎖丟在山上，長成了楓林……'), P('yorimitsu', '那這一片，全都是枷鎖。'),
            ...G.LN('sz8.15'), XW('住手——！', 'shiro')) },
          { fn: () => { F().sz8_unseal = 1; G.SAVE.markDirty(); hold(C.su, 'possessed'); fx(C.su, 'dark_wave', 50); fx(C.su, 'stomp_wave', 50); G.SC.shake = 8; }, wait: 30 },
          { say: L(...G.LN('sz8.16')) },
          { fn: () => { npcGo(C.su, 1180, 540); const n = bStand(m, 'cy', 'b_ts_chiyou', 'cy_fog_appear', '蚩尤', 960, 640, -1, 1.3); fx(n, 'dark_wave', 50); }, wait: 10 },
          { until: () => m.C.cy && m.C.cy.u, late: () => 0, wait: 300 },
          { fn: () => { const n = m.C.cy; if (n && n.u) n.clip = n.u.act.cy_idle; }, say: L(...G.LN('sz8.17')) },
          { fn: () => { bGone(m, 'cy'); }, wait: 2 }] }),
      chiyouHalf,
      /* 第五場　黃帝的劍 */
      fn('SZ35b', '蚩尤祭祀地：黃帝的劍', { near: null, cast: [{ k: 'su', u: U_SU, name: '黎素心', at: [1180, 540], face: -1 }, { k: 'li', u: U_LI, name: '李長歌', at: [780, 640], face: 1 }],
        beats: (C, m) => [{ fn: () => bStand(m, 'cy', 'b_ts_chiyou', 'cy_idle', '蚩尤', 1000, 660, -1, 1.3), wait: 5 }, { until: () => m.C.cy && m.C.cy.u, late: () => 0, wait: 300 },
          { fn: () => { const n = m.C.cy; if (n && n.u) n.clip = n.u.act.cy_twin_slash || n.clip; }, say: L(...G.LN('sz8.18')) },
          { fn: () => { pose(C.li, 'guard'); fx(C.li, 'holy_glint', 60); fx(m.C.cy, 'kick_impact', 30); const n = m.C.cy; if (n && n.u) n.clip = n.u.act.cy_idle; }, wait: 20 },
          { say: L(...G.LN('sz8.19')) },
          { fn: () => { pose(C.li, 'skill1'); fx(C.li, 'holy_glint', 60); const n = m.C.cy; if (n) { fx(n, 'stomp_wave', 50); n.x += 90; if (n.u) n.clip = n.u.act.cy_hurt || n.clip; } G.SC.shake = 6; }, wait: 30 },
          { fn: () => { const n = m.C.cy; if (n && n.u) n.clip = n.u.act.cy_idle; }, say: L({ do: () => { if (G.SZFX) G.SZFX.cue('liWave'); } }, ...G.LN('sz8.20')) },
          { fn: () => { const n = m.C.cy; if (n && n.u) n.clip = n.u.act.cy_fog_vanish || n.clip; fx(n, 'dark_wave', 50); }, wait: 40 },
          { fn: () => bGone(m, 'cy'), say: L(...G.LN('sz8.21')) }],
        done: () => flag('sz8_chiyou50') }),
      /* 第六場　赫爾 */
      fn('SZ35b', '蚩尤祭祀地：聖母背上的黑氣', { near: null, cast: [{ k: 'su', u: U_SU, name: '黎素心', at: [1000, 560], face: -1 }, { k: 'li', u: U_LI, name: '李長歌', at: [780, 640], face: 1 }, { k: 'wu', u: U_WU, name: '巫祝', at: [160, 640], face: 1 }],
        beats: (C, m) => [{ say: L(...G.LN('sz8.22')) },
          { fn: () => { hold(C.su, 'collapse'); fx(C.su, 'dark_wave', 60); bStand(m, 'hl', 'b_gd_hel', 'hel_idle', '赫爾', 960, 610, -1, 1.1, 1); }, wait: 10 }, { until: () => m.C.hl && m.C.hl.u, late: () => 0, wait: 300 },
          { say: L(...G.LN('sz8.23'), XW('……赫爾。北方的冥界女王。', 'shiro'), ...G.LN('sz8.24')) },
          { fn: () => { const n = m.C.hl; if (n && n.u) n.clip = n.u.act.hel_talk || n.clip; fx(n, 'dark_wave', 50); const A = G.SZAXE; if (A) { Object.assign(A, { on: 1, x: 920, y: 580, a: 1 }); fx({ x: 920, y: 550, face: 1 }, 'dark_wave', 50); } }, say: L(...G.LN('sz8.25'), PA('……那把斧！寶庫裡的！'),
            ...G.LN('sz8.26')) },
          { fn: () => { const n = m.C.hl; if (n && n.u) n.clip = n.u.act.hel_descend || n.clip; fx(n, 'dark_wave', 60); const A = G.SZAXE; if (A && A.on) { let k = 0; const go = () => { if (!A.on || ++k > 40) return; A.x += (960 - A.x) * 0.12; A.y += (600 - A.y) * 0.12; A.a = 1 - k / 40; G.STORY.later(1, go); }; go(); } }, wait: 40 },
          { fn: () => { bGone(m, 'hl'); if (G.SZAXE) G.SZAXE.on = 0; const f = F(); f.sz_relic = Object.assign({}, f.sz_relic || {}, { pangu: 'chiyou' }); G.SAVE.markDirty(); }, say: L(...G.LN('sz8.27')) },
          { fn: () => { hold(C.su, 'collapse'); }, say: L(nar('（黎素心倒在地上。' + (xueHere() ? '小雪' : '白丸') + '跑過去扶住她。）'), ...G.LN('sz8.28'),
            XW('聖母大人……您的女兒，黎鳶……', 'shiro'), 素('（看著' + (xueHere() ? '她' : '牠') + '，很久）……'), ...G.LN('sz8.29'), nar(xueHere() ? '（小雪說不出話。）' : '（白丸說不出話。）'),
            ...G.LN('sz8.30')) },
          { fn: () => npcGo(C.wu, 900, 600), wait: 5 }, { until: () => !C.wu || !C.wu.march, late: () => 0, wait: 300 },
          { fn: () => faceTo(C.wu, C.su), say: L(...G.LN('sz8.31')) }],
        done: () => flag('sz8_hel') }),
      /* 第七場　夥伴心事「母親」 */
      fn('SZ34', '九黎寨：聖母的吊腳樓外', { near: null, cast: [{ k: 'li', u: U_LI, name: '李長歌', at: [1250, 600], face: -1 }],
        beats: C => [{ say: L(() => xueHere() ? G.LN('sz8.33')
              : G.LN('sz8.34'),
            P('shiro', '狗不太記得媽媽的臉。可是記得味道。……聖母身上，有黎鳶的味道。'), P('kuzuha', '狐族的母親，會把小狐狸藏在很遠的地方，自己去引開獵人。……原來人也是這樣。'),
            P('ibaraki', '（很久沒說話）……被忘記的那一個，最痛。可是記不起來的那一個，也不好受。'), P('hayate', '那首歌，風會記得。風記得，就不會真的忘掉。'), P('shion', '海送走了她，也送回了她。……海一直都知道。'),
            P('yorimitsu', '母者，以己為盾。……此乃世上最堅之盾。'), P('enno', '前鬼說他想他娘了。後鬼說你沒有娘，你是我撿的。……然後兩個抱在一起哭。'), P('takemikazuchi', '雷神也有母親。……很久沒回去看她了。'),
            ...G.LN('sz8.32')) }],
        done: () => { flag('sz_heart_8'); G.UI.toast('任務更新：三顆金丹——神農架深處'); } })] });

  /* ======================= 第九段　神農架深處（台詞稿 2026-12-16_0700_SZ_CH9_ELIXIR_SCRIPT_v1） ======================= */
  /* 代用：姜芷＝高原婦人（人物包未交，無半身像；昏迷時不放人，只有旁白）、山𤢖＝梟陽（同為山裡的猿形妖怪，名牌改山𤢖）；欽原沒有圖 → 巢邊改出蠱雕、化蛇 */
  const U_JZ = 'n_sz_jiang_zhi';
  const HERBS = ['甘草', '靈芝', '黃精', '斷腸草', '紫芝', '仙鶴草', '還魂草'];
  const HPOS = { 甘草: [420, 600], 靈芝: [640, 780], 黃精: [880, 560], 斷腸草: [1180, 700], 紫芝: [1320, 560], 仙鶴草: [1480, 780] };
  const near2 = (p, r) => Math.hypot(G.H.x - p[0], (G.H.y - p[1]) * 1.4) < r;
  const lvUp = k => Math.max(SC.def.lv || 1, (G.RPG.d().lv || 1) + (k || 0));
  /* 找藥草：六株散在林子裡（走過去就採），斷腸草旁邊是妖怪的巢；第七株還魂草在山𤢖懷裡（下一步） */
  const herbStep = { t: 'fn', map: 'SZ15', text: '神農架原始林：照手記找藥草', run: (q, done) => { let nest = 0, t = 0, fin = 0;
      const tick = () => { if (SC.id !== 'SZ15' || fin) return; const f = F(), got = f.sz9_herbs = f.sz9_herbs || {}; t++;
        if (!G.DLG.active()) for (const h in HPOS) { if (got[h]) continue; const p = HPOS[h]; if (t % 6 === 0) fx({ x: p[0], y: p[1] - 10, face: 1 }, 'regrowth', 36);
          if (!nest && h === '斷腸草' && near2(p, 300)) { nest = 1; Promise.resolve(G.ASSET.enemies(['sz_qinyuan', 'sz_huashe'])).then(() => { if (SC.id !== 'SZ15') return; for (const [T, dx] of [['sz_qinyuan', -120], ['sz_qinyuan', 120], ['sz_huashe', 0]]) { const e = G.spawnOni(p[0] + dx, p[1] - 30, 20, lvUp(1), T); if (e) e.qid = '_ck'; } G.UI.toast('斷腸草旁邊的巢裡衝出妖怪！'); }); }
          if (near2(p, 70)) { got[h] = 1; G.SAVE.markDirty(); G.UI.toast('取得　' + h + '　' + Object.keys(got).length + '／7');
            if (h === '斷腸草') G.DLG.start(L(P('kuzuha', '斷腸草……有毒的。手記上為什麼也有它？'), X('（看著手記）「第四日，誤食斷腸草，幾死。」……神農氏也吃過有毒的。所以它也是順序的一部分。'), ...G.LN('351_sz_story2.3'))());
            break; } }
        if (Object.keys(HPOS).every(h => got[h])) { fin = 1; G.STORY.later(30, done); return; } G.STORY.later(5, tick); };
      tick(); } };
  /* 七凹槽：照手記的日子放；放錯冒苦煙、全部退回（每格給三個選項，一定有對的那一株） */
  const doorStep = { t: 'fn', map: 'SZ15', text: '古木石門：照手記的順序放進七種藥草', run: (q, done) => { let i = 0, pick = null;
      const opts = () => { const rest = HERBS.slice(i + 1).sort(() => Math.random() - 0.5).slice(0, 2); return [HERBS[i]].concat(rest).sort(() => Math.random() - 0.5); };
      const slot = () => { if (SC.id !== 'SZ15') return; pick = null; G.DLG.start(L(nar('（第' + (i + 1) + '個凹槽。要放哪一株？）'), { choice: opts().map(h => ({ label: h, then: [{ do: () => { pick = h; } }, nar('（放進' + h + '。）')] })) })(), after); };
      const sk = j => { const p2 = G.SZDOOR ? G.SZDOOR.sock(j) : [G.H.x + 80, G.H.y - 40]; return { x: p2[0], y: p2[1], face: 1 }; };   /* r3.775.0：光點落在石門的凹槽上 */
      const after = () => { if (pick === HERBS[i]) { fx(sk(i), 'regrowth', 40); fx(sk(i), 'holy_glint', 30); i++; if (i < 7) { G.STORY.later(10, slot); return; }
          G.DLG.start(L(...G.LN('351_sz_story2.4'), P('hayate', '……我說過，門後面有風。很深、很老、帶著藥味。'))(), () => { flag('sz9_door'); delete SC.lock.east; G.STORY.later(10, done); }); return; }
        for (let j = 0; j <= i; j++) fx(sk(j), 'leaf_smoke', 40); i = 0; G.DLG.start(L(...G.LN('351_sz_story2.5'), X('……順序不對。手記上，每一株旁邊都寫了日子。'))(), () => G.STORY.later(20, slot)); };
      G.DLG.start(L(...G.LN('351_sz_story2.6'))(), () => G.STORY.later(10, slot)); } };
  setInterval(() => { try { if (SC.id !== 'SZ15' || !F().sz9_door || !G.SZDOOR || (G.DLG && G.DLG.active()) || Math.random() < 0.6) return; const p2 = G.SZDOOR.sock(Math.floor(Math.random() * 7)); fx({ x: p2[0], y: p2[1], face: 1 }, 'holy_glint', 30); } catch (x) {} }, 900);   /* r3.775.0：石門打開後，七株藥草輪流微光 */
  /* 畢方：守爐。牠在藥爐旁邊被打到，藥爐跟著受傷；藥爐耐久歸零＝重來 */
  const bifangStep = { t: 'fn', map: 'SZ16', text: '煉藥遺跡：打倒畢方', run: (q, done) => { Promise.resolve(G.ASSET.enemies(['sz_bifang'])).then(() => { if (SC.id !== 'SZ16') return;
      const FUR = [862, 520]; let dur = 100, mark = 4, e = null, fin = 0;
      const spawn = () => { const p = (SC.snap && SC.snap(862, 600, 'open', 200)) || [862, 600]; e = G.spawnOni(p[0], p[1], 20, lvUp(3), 'sz_bifang'); if (!e) return; e.name = '畢方'; e.ratio = (e.ratio || 1) * 1.6; e.r0 = e.ratio;
        e.hp = e.hpMax = Math.round(e.hpMax * 14); e.atk = Math.round(e.atk * 1.3); e.qid = '_ck'; e._lh = e.hp; G.UI.banner('畢方', '守著神農藥爐的火鳥'); };
      spawn(); if (!e) { done(); return; } G.UI.toast('牠在藥爐旁邊被打到，藥爐也會壞——把牠引開再打');
      const w = () => { if (SC.id !== 'SZ16' || fin) return; if (!e || e.st === 'dead' || e.hp <= 0) { fin = 1; G.STORY.later(40, done); return; }
        if (e.hp < e._lh) { const d = e._lh - e.hp; e._lh = e.hp; if (Math.abs(e.x - FUR[0]) < 140 && Math.abs(e.y - FUR[1]) < 100) { dur -= Math.max(3, Math.round(d / e.hpMax * 160)); fx({ x: FUR[0], y: FUR[1] - 60, face: 1 }, 'kick_impact', 30);
            const k = Math.ceil(Math.max(0, dur) / 25); if (k < mark) { mark = k; G.UI.toast('藥爐被打到了！耐久 ' + Math.max(0, dur) + '%'); } } }
        if (dur <= 0) { G.E = G.E.filter(o => o !== e); e = null; dur = 100; mark = 4; G.DLG.start(L(...G.LN('351_sz_story2.7'), X('爐子不能再打到了！把牠引開！'))(), () => { spawn(); G.STORY.later(20, w); }); return; }
        G.STORY.later(5, w); }; G.STORY.later(30, w); }); } };
  /* 神農金丹（第三顆自己留著）：戰鬥中倒下時自動站起來一次、生命全滿 */
  (function pill() { if (!G.heroDown) return G.WAIT(pill, 90); const h0 = G.heroDown; G.heroDown = function () { const f = F();
      if (f.sz_pillItem > 0 && !(G.KASSEN && G.KASSEN.on) && !(G.DUEL && G.DUEL.on) && ((G.BOSS && G.BOSS.enc && !G.BOSS.enc.done) || G.E.some(e => e.st !== 'dead' && !e.ally && Math.hypot(e.x - G.H.x, e.y - G.H.y) < 500))) {
        f.sz_pillItem--; G.SAVE.markDirty(); G.H.hp = G.H.hpMax; G.H.inv = Math.max(G.H.inv || 0, 150); fx(G.H, 'holy_burst', 50); G.UI.banner('神農金丹', '金光把你拉了回來——金丹用掉了'); return true; }
      return h0.apply(this, arguments); }; })();
  Q.add({ id: 'sz9', ch: 17, main: true, after: 'sz8', title: '神農架深處', desc: '巫祝說，神農架最深的古木裡，有一座能把魂叫回來的藥爐。', reward: { exp: 5000, gold: 3000 },
    steps: [
      /* 第一場　叫魂的藥 */
      fn('SZ34', '九黎寨：聖母床邊的巫祝', { near: 'wu', r: 240, label: '巫祝', cast: [{ k: 'wu', u: U_WU, name: '巫祝', at: [1100, 600], face: -1 }, { k: 'li', u: U_LI, name: '李長歌', at: [860, 640], face: 1 }],
        beats: () => [{ say: L(...G.LN('sz9.1'), X('神農架的神女也是這樣。手心有燙痕，魂被拔走了一半。'), ...G.LN('sz9.2')) }],
        done: () => flag('sz9_hint') }),
      /* 第二場　神女的手記 */
      fn('SZ14', '神農架入口村：神女的手記', { near: 'hg', r: 220, label: '採藥少女',
        cast: [{ k: 'hg', u: 'n_sz_folk_herbgirl', name: '採藥少女', at: [760, 560], face: -1 }, { k: 'ba', u: 'n_sz_old_nurse', name: '婆婆', at: [960, 540], face: -1 }, { k: 'jz', u: 'n_sz_jiang_zhi', name: '姜芷', at: [800, 506], face: 1, act: 'sleep', lift: 24 }, { k: 'li', u: U_LI, name: '李長歌', at: [560, 620], face: 1 }],
        beats: C => [{ say: L(...G.LN('sz9.3'), X('（翻開手記）……「神農嘗百草，一日遇七十毒」……'),
            X('她畫了七種草，每一種旁邊都寫了日子。——第一天、第二天……是順序。'), ...G.LN('sz9.4')) }],
        done: () => { flag('sz9_note'); G.UI.toast('任務：在原始林找齊七種藥草'); } }),
      /* 第三場　用藥草說話 */
      herbStep,
      fn('SZ15', '神農架原始林：抱著草的山𤢖', { near: 'sx', r: 260, label: '山𤢖', cast: [{ k: 'sx', anim: 'e_sz_shansao', clip: 'idle', hk: 1.0, nat: 1, name: '山𤢖', at: [1000, 620], face: -1 }],
        beats: (C, m) => [{ say: L(...G.LN('sz9.5'), P('shiro', '牠不是要打。牠是在保護那株草。'),
            { choice: [
              { label: '拿肉乾跟牠換', then: [{ do: () => { F().sz9_ape = 'trade'; G.SAVE.markDirty(); } }, ...G.LN('sz9.6')] },
              { label: '打倒牠', then: [{ do: () => { F().sz9_ape = 'fight'; G.SAVE.markDirty(); } }, { do: () => { if (G.SZFX) G.SZFX.cue('shanxiao'); } }, ...G.LN('sz9.7')] }] }) },
          { fn: () => { if (F().sz9_ape === 'trade') { const n = C.sx; if (n) { npcGo(n, 1700, 600); } } else { AMB().remove(C.sx); delete m.C.sx; } }, wait: 30 }] }),
      ckill(() => F().sz9_ape === 'fight', { map: 'SZ15', at: [1000, 620], text: '神農架原始林：打倒山𤢖', n: 1, foes: ['sz_shansao'], elite: '山𤢖', eliteT: 'sz_shansao', eliteR: 1.2, eliteSub: '抱著還魂草的山中猿妖' }),
      { t: 'fn', map: 'SZ15', text: '神農架原始林：還魂草', run: (q, done) => { const f = F(); (f.sz9_herbs = f.sz9_herbs || {}).還魂草 = 1; G.SAVE.markDirty(); G.UI.toast('取得　還魂草（手記：第七日）　7／7'); G.STORY.later(30, done); } },
      doorStep,
      /* 第四場　藥爐 */
      fn('SZ16', '煉藥遺跡：樹壁上的刻畫', { near: null, cast: [{ k: 'li', u: U_LI, name: '李長歌', at: [600, 640], face: 1 }],
        beats: (C, m) => [{ fn: () => { F().sz_dan = 1; G.SAVE.markDirty(); }, say: L(...G.LN('sz9.8'),
            X('……神農氏。'), P('yorimitsu', '這個人，一天嘗七十種毒。……這比上戰場還需要勇氣。'), ...G.LN('sz9.9'),
            P('kuzuha', '畢方！牠出現的地方，就會起火。'), P('shion', '牠在守火。……火熄了，爐裡的藥就廢了。'), ...G.LN('sz9.10')) }, allyFight(m, 'li', U_LI, '李長歌')] }),
      bifangStep,
      fn('SZ16', '煉藥遺跡：三顆金丹', { near: null, cast: [{ k: 'li', u: U_LI, name: '李長歌', at: [700, 640], face: 1 }],
        beats: () => [{ fn: () => allyDrop('li'), say: L(...G.LN('sz9.11'), P('shiro', '……牠沒有死。只是回去守火了。'),
            ...G.LN('sz9.12'), X('（念）「丹三枚。」'), X('「一枚喚魂。一枚融冰。一枚，留給最需要的人。」'), ...G.LN('sz9.13'), X('融冰……'),
            ...G.LN('sz9.14'), X('那第三顆……')) }],
        done: () => { flag('sz9_bifang'); toastItem('喚魂金丹、融冰金丹、第三顆金丹'); } }),
      /* 第五場　最需要的人 */
      fn('SZ14', '神農架入口村：神女的屋子', { near: 'ba', r: 220, label: '婆婆',
        cast: [{ k: 'ba', u: 'n_sz_old_nurse', name: '婆婆', at: [960, 540], face: -1 }, { k: 'jz', u: 'n_sz_jiang_zhi', name: '姜芷', at: [800, 506], face: 1, act: 'sleep', lift: 24 }, { k: 'hg', u: 'n_sz_folk_herbgirl', name: '採藥少女', at: [1120, 560], face: -1 }, { k: 'li', u: U_LI, name: '李長歌', at: [600, 620], face: 1 }],
        beats: (C, m) => [{ say: L(...G.LN('sz9.15'),
            { choice: [
              { label: '給姜芷', then: [{ do: () => { const f = F(); f.sz_pill = 'jiang'; f.sz9_choice = 1; G.SAVE.markDirty(); G.SAVE.flush && G.SAVE.flush(); } }, ...G.LN('sz9.16')] },
              { label: '自己留著', then: [{ do: () => { const f = F(); f.sz_pill = 'keep'; f.sz9_choice = 1; f.sz_pillItem = (f.sz_pillItem || 0) + 1; G.SAVE.markDirty(); G.SAVE.flush && G.SAVE.flush(); } },
                ...G.LN('sz9.17')] }] }) },
          { fn: () => { if (F().sz_pill === 'keep') { toastItem('神農金丹（戰鬥中倒下時自動站起來一次）'); return; } const n = m.C.jz; if (n) { hold(n, 'wake'); fx(n, 'holy_glint', 50); } }, wait: 10 },   /* r3.771.0：床上的姜芷醒來坐起（wake 停在坐姿） */
          { until: () => F().sz_pill !== 'jiang' || (m.C.jz && m.C.jz.alpha !== 0), late: () => 0, wait: 200 }, { fn: () => { if (m.C.jz) m.C.jz.alpha = 1; }, wait: 2 },
          { fn: () => { if (F().sz_pill === 'jiang') G.DLG.start(L(...G.LN('sz9.18'), X('（小聲）……金綠色。'), ...G.LN('sz9.19'))()); }, wait: 5 }, { until: () => !G.DLG.active(), late: () => 0, wait: 6000 },
          { fn: () => { const n = m.C.jz; if (n && F().sz_pill === 'jiang') hold(n, 'stand_up'); }, wait: 80 }, { fn: () => { const n = m.C.jz; if (n && F().sz_pill === 'jiang') { hold(n); n._szLift = 0; n.y = 540; } }, wait: 20 }],   /* r3.772.0：說完下床站起來（stand_up 接待機） */
        done: () => flag('sz9_choice') }),
      /* 第六場　我應該記得的人 */
      fn('SZ34', '九黎寨：聖母醒了', { near: 'wu', r: 260, label: '巫祝',
        cast: [{ k: 'wu', u: U_WU, name: '巫祝', at: [1100, 600], face: -1 }, { k: 'el', u: U_ELD, name: '長老', at: [1240, 590], face: -1 }, { k: 'su', u: U_SU, name: '黎素心', at: [1000, 580], face: -1 }, { k: 'li', u: U_LI, name: '李長歌', at: [760, 640], face: 1 }],
        beats: () => [{ say: L(...G.LN('sz9.20'),
            X('聖母大人……您記得黎鳶嗎？'), ...G.LN('sz9.21'),
            () => xueHere() ? nar('（小雪輕輕哼起搖籃曲。）') : nar('（白丸輕輕哼起搖籃曲——哼得比蒼真還走調。）'), ...G.LN('sz9.22')) }],
        done: () => { flag('sz9_mother'); G.UI.toast('任務更新：融冰——長白山天池'); } })] });

  /* ======================= 第十段　長白・真女仙（台詞稿 2026-12-16_0710_SZ_CH10_LINGHAN_SCRIPT_v1） ======================= */
  /* 凌寒仙子（真）：岩漿洞的封印冰柱（SZO7）裡就畫著她，站位只放冰光（不另放人）；冰蠶沒有圖 → 并封、雪怪代替 */
  const 凌 = t => say('linghan', t), ICEW = [870, 470];
  /* 修蛇：冰牆有耐久，牠在冰牆附近撞（出招）就扣；冰牆破了 → 修蛇回滿血重來 */
  const xiusheStep = { t: 'fn', map: 'SZ13', text: '天池岩漿洞：打倒撞冰牆的修蛇', run: (q, done) => { const B = G.BOSS; if (!B || !B.DEF.sz_xiushe) { done(); return; }
      Promise.resolve(B.load('sz_xiushe')).then(() => { if (SC.id !== 'SZ13') return; let dur = 100, mark = 4, fin = 0;
        B.start('sz_xiushe', { x: 1000, y: 650, lv: lvUp(2), onWin: () => { fin = 1; G.STORY.later(30, done); } }); G.UI.toast('修蛇在冰牆旁邊出招，冰牆就會裂——把牠引離冰牆');
        const w = () => { const enc = B.enc; if (fin || SC.id !== 'SZ13' || !enc || enc.id !== 'sz_xiushe' || enc.done) return; const e = enc.units[0];
          if (e && !G.DLG.active() && e.mv && Math.abs(e.x - ICEW[0]) < 300 && e.y < ICEW[1] + 220) { dur -= 0.6; if (G.t % 20 === 0) fx({ x: ICEW[0], y: ICEW[1] - 60, face: 1 }, 'stone_crack', 30);
            const k = Math.ceil(Math.max(0, dur) / 25); if (k < mark) { mark = k; G.UI.toast('冰牆裂開了！耐久 ' + Math.max(0, Math.round(dur)) + '%'); } }
          if (dur <= 0) { dur = 100; mark = 4; if (e) e.hp = e.hpMax; G.SC.shake = 10; fx({ x: ICEW[0], y: ICEW[1] - 60, face: 1 }, 'eruption', 50);
            G.DLG.start(L(...G.LN('351_sz_story2.8'), X('牠一靠近冰牆就撞！把牠引開！'))()); }
          G.STORY.later(5, w); }; G.STORY.later(30, w); }); } };
  Q.add({ id: 'sz10', ch: 17, main: true, after: 'sz9', title: '長白・真女仙', desc: '帶著融冰金丹回長白山。那位女仙腳下的冰，是會化的。', reward: { exp: 5200, gold: 3100 },
    steps: [
      /* 第一場　化掉的冰 */
      fn('SZ12', '天池：湖心冒著熱氣', { near: null, cast: [{ k: 'hu', u: 'n_sz_folk_hunter', name: '獵戶', at: [500, 640], face: 1 }, { k: 'li', u: U_LI, name: '李長歌', at: [760, 660], face: -1 }],
        beats: C => [{ say: L(...G.LN('sz10.1'), X('上次我們在這裡，見到她了。'), ...G.LN('sz10.2'), P('yorimitsu', '……上次我就說過了。那位走過的地方，冰都化了。'), P('shion', '湖的水是暖的。真正壓著火的人在，水不該是暖的。'),
            P('hayate', '天池上空的風，是往湖底吹的。往下。……真正在呼吸的，在下面。'), X('她的眼睛是金綠色的。……跟寶庫裡那個黑影一樣。'), ...G.LN('sz10.3')) }],
        done: () => { flag('sz10_lake'); if (G.SZM_EXITS) G.SZM_EXITS(); } }),
      /* 第二場　冰與火之間 */
      fn('SZ13', '湖心裂縫：冰與火之間', { near: null, cast: [{ k: 'li', u: U_LI, name: '李長歌', at: [300, 660], face: 1 }],
        beats: (C, m) => [{ say: L(...G.LN('sz10.4'), P('kuzuha', '冷的和熱的……在打架。'), P('shiro', '下面有人的味道。很淡，很冷。……像雪。'),
            { do: () => { if (G.SZFX) G.SZFX.cue('steam'); } }, ...G.LN('sz10.5')) }, allyFight(m, 'li', U_LI, '李長歌')] }),
      { t: 'kill', map: 'SZ13', at: [700, 660], text: '天池岩漿洞：擊退被熱氣逼瘋的妖怪', n: 7, foes: ['sz_bingcan', 'sz_xueguai'] },   /* r3.772.0：冰蠶正式圖 */
      /* 第三場　撞牆的蛇 */
      fn('SZ13', '天池岩漿洞：撞冰牆的黑蛇', { near: null, cast: [{ k: 'lh', glow: 'ice', name: '凌寒仙子', at: ICEW, face: 1 }],
        beats: () => [{ say: L(...G.LN('sz10.6'),
            { do: () => { if (G.SZFX) G.SZFX.cue('icewall'); } }, ...G.LN('sz10.7'), P('kuzuha', '修蛇……！羿斬的六害之一。牠能一口吞下一頭象。'), X('牠在撞冰牆——要把裡面的人撞出來！'),
            ...G.LN('sz10.8')) }] }),
      xiusheStep,
      /* 第四場　冰柱裡的人 */
      fn('SZ13', '天池岩漿洞：冰柱裡的人', { near: null, cast: [{ k: 'lh', glow: 'ice', name: '凌寒仙子', at: ICEW, face: 1 }, { k: 'li', u: U_LI, name: '李長歌', at: [700, 640], face: 1 }],
        beats: C => [{ fn: () => allyDrop('li'), say: L(...G.LN('sz10.9'), P('takemikazuchi', '……山的心跳，慢下來了。'),
            ...G.LN('sz10.10'), X('（把手貼在冰上）……冰裡面，有顏色。'), X('紅的、黃的、青的、白的、黑的……五種。'),
            ...G.LN('sz10.11'), X('……不是融掉整面牆。（看著女子的嘴唇）只要讓她能說話就好。'),
            ...G.LN('sz10.12')) },
          { fn: () => fx(C.lh, 'holy_glint', 60), wait: 30 },
          { say: L(...G.LN('sz10.13'), X('您是……長白山的女仙？'), ...G.LN('sz10.14')) },
          { say: L(...G.LN('sz10.15'), X('……寶庫裡的黑影。'), ...G.LN('sz10.16')) },
          { say: L(...G.LN('sz10.17'), X('考官？'), ...G.LN('sz10.18')) }],
        done: () => { flag('sz10_linghan'); flag('sz11_open'); G.UI.toast('任務更新：妖界的考官——天京山脈・地下宮殿陣法廳'); } }),
      /* 第五場　結冰的湖 */
      fn('SZ12', '天池：結冰的湖', { near: null, cast: [{ k: 'hu', u: 'n_sz_folk_hunter', name: '獵戶', at: [700, 620], face: 1 }, { k: 'li', u: U_LI, name: '李長歌', at: [980, 660], face: -1 }],
        beats: C => [{ say: L(...G.LN('sz10.19'),
            X('（看著冰面）……真的很漂亮。'), X('她說，替她看一眼。……我看到了。'), ...G.LN('sz10.20'), P('hayate', '風停了。不往下吹了。'), P('shion', '水，變冷了。……變回乾淨的冷。')) }],
        done: () => flag('sz10_ice') })] });

  /* ======================= 第十一段　妖界（台詞稿 2026-12-16_0720_SZ_CH11_YAOJIE_SCRIPT_v1） ======================= */
  /* 代用：壺公＝拄杖的村長圖（壺公本人沒有圖；「壺公寄身」機關身是第十三段之後的樣子、煉妖壺化身是器冢頭目，都不能借）；他的大青銅壺用壺心背景裡的壺
   *       第二考「打」：壺公沒有頭目圖 → 改成「壺口吐出的妖」一波一波打，打掉一半他就收手（台詞照稿） */
  const U_HUG = 'n_sz_hugong', U_QL = 'n_sz_qin_xiaoling', 壺 = t => say('hugong', t), 鈴 = t => say('qin_xiaoling', t), 吳 = t => say('天吳', t);
  /* r3.771.0：壺公頭目圖到了（Chara03）→ 正式頭目戰（347 sz_hugong）；打掉一半他就收手（考驗，不打倒） */
  const potFight = { t: 'fn', map: 'SZ31', text: '壺心：壺公的第二考', run: (q, done) => { const B = G.BOSS, id = 'sz_hugong'; if (!B || !B.DEF[id]) { done(); return; }
      Promise.resolve(B.load(id)).then(() => { if (SC.id !== 'SZ31') return; let fin = 0; const end = () => { if (!fin) { fin = 1; G.STORY.later(10, done); } };
        B.start(id, { x: 990, y: 600, lv: lvUp(2), onWin: end });
        const w = () => { const enc = B.enc; if (fin || SC.id !== 'SZ31' || !enc || enc.id !== id || enc.done) return; const e = enc.units[0];
          if (e && e.hp <= e.hpMax * 0.5) { e.hp = Math.max(e.hp, Math.round(e.hpMax * 0.5)); e.inv = 999; enc.done = true; enc.winT = 43; try { if (enc.D.finish) enc.D.finish(enc); } catch (x) {} B.tg.length = 0; B.zones.length = 0; B.proj.length = 0;
            for (const o of G.E) if (o.type === 'sz_huashe' && o.st !== 'dead') fx(o, 'dark_wave', 30); G.E = G.E.filter(o => o.type !== 'sz_huashe'); e.st = 'walk'; try { B.api.play(e, 'idle', true); } catch (x) {} return; }   /* 吐出來的妖收回壺裡 */
          G.STORY.later(3, w); }; G.STORY.later(30, w); }); } };
  FREE.push({ id: 'sz11tw', map: 'SZ32', when: () => F().sz11_outer && F().sz11_tianwu === undefined, near: 'tw', r: 300, label: '往上流的河',
    cast: [{ k: 'tw', anim: 'e_sz_tianwu', clip: 'idle', hk: 1.4, nat: 1, name: '天吳', at: [1000, 600], face: -1 }],
    beats: (C, m) => [{ say: L(...G.LN('sz11tw.1'),
        { choice: [
          { label: '從天上下的雨。', then: [{ do: () => { F().sz11_tianwu = 0; G.SAVE.markDirty(); } }, 吳('……不對。')] },
          { label: '從中間流出來，又流回中間。', then: [{ do: () => { F().sz11_tianwu = 1; G.SAVE.markDirty(); } }, ...G.LN('sz11tw.2')] },
          { label: '不知道。', then: [{ do: () => { F().sz11_tianwu = 0; G.SAVE.markDirty(); } }, 吳('……不對。')] }] }) },
      { fn: () => { const n = m.C.tw; if (!n) return; if (F().sz11_tianwu === 1) { fx(n, 'waterspout', 50); G.NPC = G.NPC.filter(o => o !== n); delete m.C.tw; return; }
          G.NPC = G.NPC.filter(o => o !== n); delete m.C.tw; const e = G.spawnOni(n.x, n.y, 20, lvUp(2), 'sz_tianwu'); if (e) { e.name = '天吳'; e.ratio = (e.ratio || 1) * 1.4; e.r0 = e.ratio; e.hp = e.hpMax = Math.round(e.hpMax * 6); G.UI.banner('天吳', '守著妖界唯一的河'); } }, wait: 5 }],
    done: () => { G.SAVE.markDirty(); } });
  Q.add({ id: 'sz11', ch: 17, main: true, after: 'sz10', title: '妖界', desc: '凌寒仙子說，東皇鐘在妖界。入口在天京山脈地下宮殿的陣法廳。', reward: { exp: 5400, gold: 3200 },
    steps: [
      /* 第一場　陣法廳的小姑娘 */
      fn('SZ10', '陣法廳：活的陣', { near: null, cast: [{ k: 'li', u: U_LI, name: '李長歌', at: [520, 660], face: 1 }],
        beats: (C, m) => [{ say: L({ do: () => { if (G.SZFX) G.SZFX.cue('circle'); } }, ...G.LN('sz11.1'), P('enno', '……這個陣，是活的。另一邊有東西在呼吸。'),
            ...G.LN('sz11.2'), X('是那天地震的時候，睜開眼睛的人偶！')) }, allyFight(m, 'li', U_LI, '李長歌')] }),
      { t: 'kill', map: 'SZ10', at: [1000, 640], text: '陣法廳：擋下失控的青銅機關衛士', n: 3, foes: ['sz_jiguan_guard'] },
      fn('SZ10', '陣法廳：抱住人偶的小女孩', { near: null, cast: [{ k: 'ql', u: U_QL, name: '禽小鈴', from: [1450, 600], at: [1060, 640], face: -1 }, { k: 'li', u: U_LI, name: '李長歌', at: [760, 660], face: 1 }],
        beats: C => [{ fn: () => allyDrop('li'), say: L(...G.LN('sz11.3')) },
          { fn: () => npcGo(C.ql, 1450, 620), wait: 40 },
          { fn: () => faceTo(C.ql, G.H), say: L(...G.LN('sz11.4')) },
          { fn: () => { bye(C.ql); flag('sz11_xiaoling'); if (G.SZM_EXITS) G.SZM_EXITS(); }, say: L(...G.LN('sz11.5'), X('……蒼真。'), ...G.LN('sz11.6')) },
          { fn: () => goMap('SZ30', [855, 780]), wait: 5 }],
        done: () => flag('sz11_xiaoling') }),
      /* 第二場　彎的天 */
      fn('SZ30', '妖界・外圍：彎的天', { near: null, cast: [{ k: 'li', u: U_LI, name: '李長歌', at: [700, 700], face: 1 }],
        beats: (C, m) => [{ say: L(...G.LN('sz11.7'), P('hayate', '……風在繞圈。這裡沒有邊。往哪裡吹，最後都會回到這裡。'),
            P('shion', '水也是。每一條小溪，都往中間流。'), P('kuzuha', '天上那張臉……我在哪裡看過。鼎上？還是壺上？'), ...G.LN('sz11.8'),
            { do: () => { if (G.SZFX) G.SZFX.cue('jiufeng'); } }, ...G.LN('sz11.9')) }, allyFight(m, 'li', U_LI, '李長歌')] }),
      { t: 'kill', map: 'SZ30', at: [1000, 640], text: '妖界・外圍：打倒九鳳', n: 3, foes: ['sz_jiufeng'], elite: '九鳳', eliteT: 'sz_jiufeng_elite', eliteR: 1.3, eliteSub: '九個人頭的大鳥' },
      fn('SZ30', '妖界・外圍：沒有臉的舞者', { near: 'dj', r: 280, label: '跳舞的影子', cast: [{ k: 'dj', anim: 'e_sz_dijiang', clip: 'idle', hk: 0.9, nat: 1, name: '帝江', at: [1150, 620], face: -1 }],
        beats: (C, m) => [{ fn: () => allyDrop('li'), say: L(...G.LN('sz11.10'),
            { choice: [
              { label: '「你跳得很好。」', then: [{ do: () => { F().sz11_dijiang = 1; G.SAVE.markDirty(); } }, ...G.LN('sz11.11')] },
              { label: '「你沒有臉。」', then: [{ do: () => { F().sz11_dijiang = 0; G.SAVE.markDirty(); } }, ...G.LN('sz11.12')] },
              { label: '打倒牠', then: [{ do: () => { F().sz11_dijiang = -1; G.SAVE.markDirty(); } }, { do: () => { if (G.SZFX) G.SZFX.cue('dijiang'); } }, ...G.LN('sz11.13')] }] }) },
          { fn: () => { const n = m.C.dj; if (!n) return; if (F().sz11_dijiang === 0) npcGo(n, 1700, 600); else if (F().sz11_dijiang === -1) { G.NPC = G.NPC.filter(o => o !== n); delete m.C.dj; } }, wait: 30 }] }),
      ckill(() => F().sz11_dijiang === -1, { map: 'SZ30', at: [1150, 620], text: '妖界・外圍：打倒帝江', n: 1, foes: ['sz_dijiang'], elite: '帝江', eliteT: 'sz_dijiang', eliteR: 1.2, eliteSub: '沒有臉的舞者' }),
      { t: 'fn', map: 'SZ30', text: '妖界・外圍：往有鐘聲的地方走', run: (q, done) => { flag('sz11_outer'); G.UI.toast(F().sz11_dijiang === 1 ? '往有鐘聲的地方走——東邊是壺心；西邊的迷霧谷，河往上流' : '東邊是壺心；西邊的迷霧谷，河往上流'); G.STORY.later(20, done); } },
      /* 第四場　看壺的 */
      fn('SZ31', '壺心：看壺的老人', { near: 'hg', r: 260, label: '鐘下的老人', cast: [{ k: 'hg', u: U_HUG, name: '壺公', at: [990, 540], face: -1 }, { k: 'li', u: U_LI, name: '李長歌', at: [700, 660], face: 1 }],
        beats: () => [{ say: L(...G.LN('sz11.14'), X('您是……這裡的主人？'),
            ...G.LN('sz11.15')) },
          { say: L(...G.LN('sz11.16'),
            { choice: [
              { label: '去救一個人。', then: G.LN('sz11.19') }, { label: '去打一個人。', then: G.LN('sz11.20') }, { label: '去關一扇門。', then: G.LN('sz11.21') }] },
            ...G.LN('sz11.17'),
            () => F().sz11_dijiang === 1 ? 壺('（看著他們，不等回答）……那個沒有臉的，說你們誇牠跳舞跳得好。牠高興得在外面轉了一整天。') : 壺('（看著他們，不等回答）……沒關係。打妖不是錯。只是有的妖，不用打。'),
            ...G.LN('sz11.18')) }],
        done: () => flag('sz11_ask') }),
      /* 第五場　第二考「打」 */
      fn('SZ31', '壺心：用手考', { near: null, cast: [{ k: 'hg', u: U_HUG, name: '壺公', at: [990, 540], face: -1 }, { k: 'li', u: U_LI, name: '李長歌', at: [700, 660], face: 1 }],
        beats: (C, m) => [{ say: L(...G.LN('sz11.22')) }, { fn: () => fx(C.hg, 'dark_wave', 60), wait: 10 }, allyFight(m, 'li', U_LI, '李長歌')] }),
      potFight,
      fn('SZ31', '壺心：考過了', { near: null, cast: [{ k: 'hg', u: U_HUG, name: '壺公', at: [990, 540], face: -1 }, { k: 'li', u: U_LI, name: '李長歌', at: [760, 660], face: 1 }],
        beats: C => [{ fn: () => { allyDrop('li'); pose(C.hg, 'test_pass'); }, say: L(...G.LN('sz11.23')) }],
        done: () => flag('sz11_fight') }),
      /* 第六場　還的鐘 */
      fn('SZ31', '壺心：還的鐘', { near: null, cast: [{ k: 'hg', u: U_HUG, name: '壺公', at: [990, 540], face: -1 }, { k: 'li', u: U_LI, name: '李長歌', at: [760, 660], face: 1 }],
        beats: C => [{ fn: () => { fx({ x: 990, y: 470, face: 1 }, 'holy_burst', 60); G.SC.shake = 4; }, say: L(...G.LN('sz11.24')) },
          { fn: () => { const f = F(); f.sz_relic = Object.assign({}, f.sz_relic || {}, { donghuang: 'hero' }); G.SAVE.markDirty(); toastItem('東皇鐘'); G.SC.shake = 8; }, wait: 20 },
          { say: L(...G.LN('sz11.25'), X('天……變低了？'), ...G.LN('sz11.26'),
            X('會走。還會拿戟。'), ...G.LN('sz11.27')) },
          { fn: () => goMap('SZ10', [855, 580]), wait: 5 }],
        done: () => flag('sz11_bell') }),
      fn('SZ10', '陣法廳：回頭看陣', { near: null, cast: [{ k: 'li', u: U_LI, name: '李長歌', at: [700, 660], face: 1 }],
        beats: () => [{ say: L(...G.LN('sz11.28'), PX('kuzuha', '（回頭看著陣）……那個壺，我想起來在哪裡看過那張臉了。'), PX('kuzuha', '……就是天上那張。')) }],
        done: () => G.UI.toast('任務更新：醉仙湖') })] });

  /* ======================= 第十二段　醉仙湖（台詞稿 2026-12-16_0730_SZ_CH12_LAKE_SCRIPT_v1） ======================= */
  /* 柳三娘＝湖岸客棧本來就在的老闆娘（進客棧時名牌改成柳三娘，劇情直接借她站）；湖心亭＝湖岸的棋桌（涼亭 SZQ21 待出圖）
   * 水虎沒有圖 → 旋龜、鮫人代替；蛟＝蛟放大的精英頭目 */
  const U_INN = 'n_sz_folk_innkeeper', U_SAGE = 'n_sz_lake_sage', 仙2 = t => say('sz_lake_sage', t);
  (function ids2() { const ID = G.ID; if (!ID || !ID.CH) return G.WAIT(ids2, 60); const BN = G.DLG && G.DLG.BN;
    for (const [id, n, b] of [['sz_lake_sage', '湖心亭的仙人', 'lake_sage'], ['sz_jiao_chief', '鮫人族長', 'jiao_chief'], ['sz_jiao_girl', '鮫人少女', 'jiao_girl'], ['sz_liu3', '柳三娘', 'sz_folk_innkeeper']]) {
      ID.CH[id] = { id, n, bust: b, names: [n] }; ID.NM[n] = ID.NM[n] || id; if (BN) BN[n] = BN[n] || b; } })();
  /* 客棧的老闆娘就是柳三娘 */
  K.LOCKS.push(id => { if (id !== 'SZ28') return; let k = 0; const r = () => { const n = G.NPC.find(o => o.u === U_INN && !o.sz); if (n) n.name = '柳三娘'; else if (k++ < 40) setTimeout(r, 150); }; r(); });
  const grabInn = (m, at) => ({ fn: () => { const n = G.NPC.find(o => o.u === U_INN && !o.sz); if (n) { n.name = '柳三娘'; m.C.ls = n; if (at) npcGo(n, at[0], at[1]); faceTo(n, G.H); return; }
      HW().add(U_INN, (at || [1000, 600])[0], (at || [1000, 600])[1], '柳三娘', {}).then(o => { if (!o) return; o.sz = 1; m.C.ls = o; m.ns.push(o); }); }, wait: 20 });
  /* 精英頭目（沒有頭目圖的兇獸：用同種妖怪放大）＋李長歌協戰 */
  const eliteBoss = (map, T, name, sub, at, hpK, rK, ally) => ({ t: 'fn', map, text: map === 'SZ45' ? '湖心珊瑚台：打倒' + name : '打倒' + name, run: (q, done) => { Promise.resolve(G.ASSET.enemies([T])).then(() => { if (SC.id !== map) return;
      const p = (SC.snap && SC.snap(at[0], at[1], 'open', 200)) || at; const e = G.spawnOni(p[0], p[1], 20, lvUp(3), T); if (!e) { done(); return; }
      e.name = name; e.ratio = (e.ratio || 1) * (rK || 1.6); e.r0 = e.ratio; e.hp = e.hpMax = Math.round(e.hpMax * (hpK || 12)); e.atk = Math.round(e.atk * 1.3); e.qid = '_ck'; G.UI.banner(name, sub);
      if (ally) allyJoin('li', U_LI, '李長歌', p[0] - 300, p[1]);
      const w = () => { if (SC.id !== map) return; if (e.st === 'dead' || e.hp <= 0) { G.STORY.later(40, done); return; } G.STORY.later(15, w); }; G.STORY.later(30, w); }); } });
  Q.add({ id: 'sz12', ch: 17, main: true, after: 'sz11', title: '醉仙湖', desc: '下一件神器在醉仙湖。李長歌說，這個湖他好像來過。', reward: { exp: 5600, gold: 3300 },
    steps: [
      /* 第一場　欠酒錢的人 */
      fn('SZ27', '醉仙湖岸：結霜的蘆葦', { near: 'fi', r: 240, label: '收網的漁夫', cast: [{ k: 'fi', u: 'n_sz_folk_fisher', name: '漁夫', at: [700, 560], face: -1 }, { k: 'li', u: U_LI, name: '李長歌', at: [520, 640], face: 1 }],
        beats: C => [{ say: L(...G.LN('sz12.1'), X('李長歌？'), ...G.LN('sz12.2')) }] }),
      fn('SZ28', '湖岸客棧：算盤拍在桌上', { near: null, cast: [{ k: 'li', u: U_LI, name: '李長歌', at: [700, 640], face: 1 }],
        beats: (C, m) => [grabInn(m, [900, 600]), { until: () => m.C.ls && !m.C.ls.march, late: () => 0, wait: 240 },
          { say: L(...G.LN('sz12.3'), X('（湊過去看）……每一天都是兩碗。'), ...G.LN('sz12.4')) }],
        done: () => flag('sz12_inn') }),
      /* 第二場　這一局 */
      fn('SZ27', '湖心亭：下到一半的棋', { near: 'sg', r: 260, label: '下棋的老人',
        cast: [{ k: 'sg', u: U_SAGE, name: '湖心亭的仙人', at: [1130, 560], face: 1 }, { k: 'li', u: U_LI, name: '李長歌', at: [900, 640], face: 1 }],
        beats: C => [{ fn: () => pose(C.sg, 'sit_play'), say: L(...G.LN('sz12.5')) },
          { fn: () => npcGo(C.li, 1240, 560), wait: 5 }, { until: () => !C.li.march, late: () => 0, wait: 240 },
          { fn: () => { C.li.face = -1; pose(C.li, 'drink'); }, say: L(...G.LN('sz12.6')) },
          { fn: () => pose(C.li, 'down'), say: L(...G.LN('sz12.7'),
            P('ibaraki', '這老頭，根本不理人。'), ...G.LN('sz12.8'),
            () => xueHere() ? nar('（小雪把自己的外衣脫下來，輕輕蓋在李長歌背上。）') : nar('（白丸叼來一件外衣，輕輕蓋在李長歌背上。）'), X('……會著涼的。'), ...G.LN('sz12.9'),
            仙2('（看著' + (xueHere() ? '小雪' : '白丸') + '，看了很久）……'), ...G.LN('sz12.10')) },
          { fn: () => pose(C.sg, 'talk'), say: L(...G.LN('sz12.11')) },
          { fn: () => pose(C.sg, 'sit_play'), wait: 2 }],
        done: () => { flag('sz12_pavilion'); if (G.SZM_EXITS) G.SZM_EXITS(); G.UI.toast('湖心亭的仙人給了每人一顆避水的貝殼——從湖岸的棧橋潛下去'); } }),
      /* 第三場　湖底的村子 */
      fn('SZ45', '鮫人村：哭著擋路的鮫人', { near: 'jr', r: 260, label: '拿珊瑚矛的鮫人', cast: [{ k: 'jr', anim: 'e_sz_jiaoren', clip: 'idle', hk: 1.0, nat: 1, name: '鮫人', at: [600, 620], face: -1 }],
        beats: (C, m) => [{ say: L(...G.LN('sz12.12'),
            { choice: [
              { label: '「我們不要珍珠。」（撿起珍珠還給他）', then: [{ do: () => { F().sz12_jiao = 1; G.SAVE.markDirty(); } }, ...G.LN('sz12.13')] },
              { label: '打倒他', then: [{ do: () => { F().sz12_jiao = 0; G.SAVE.markDirty(); } }, { do: () => { if (G.SZFX) G.SZFX.cue('jiaoren'); } }, ...G.LN('sz12.14')] }] }) },
          { fn: () => { const n = m.C.jr; if (!n) return; if (F().sz12_jiao === 1) npcGo(n, 200, 640); else { G.NPC = G.NPC.filter(o => o !== n); delete m.C.jr; } }, wait: 30 }] }),
      ckill(() => F().sz12_jiao === 0, { map: 'SZ45', at: [600, 620], text: '鮫人村：打倒擋路的鮫人', n: 1, foes: ['sz_jiaoren'], elite: '鮫人', eliteT: 'sz_jiaoren', eliteR: 1.1, eliteSub: '拿珊瑚矛的守衛' }),
      fn('SZ45', '鮫人村：族長的貝殼屋', { near: 'jc', r: 260, label: '鮫人族長', cast: [{ k: 'jc', u: 'n_sz_jiao_chief', name: '鮫人族長', at: [1060, 600], face: -1 }, { k: 'jg', u: 'n_sz_jiao_girl', name: '鮫人少女', at: [1180, 610], face: -1 }],
        beats: () => [{ say: L(...G.LN('sz12.15')) }],
        done: () => flag('sz12_village') }),
      /* 第四場　蛟 */
      fn('SZ45', '湖心珊瑚台：盤在台上的蛟', { near: null, cast: [{ k: 'jo', anim: 'e_sz_jiao', clip: 'idle', hk: 1.0, nat: 1, name: '蛟', at: [900, 640], face: -1 }, { k: 'li', u: U_LI, name: '李長歌', from: [100, 620], at: [500, 650], face: 1 }],
        beats: (C, m) => [{ say: L(...G.LN('sz12.16'), P('kuzuha', '蛟……還沒化成龍的蛟。牠想吃那顆珠子，化成龍。'), { do: () => { if (G.SZFX) G.SZFX.cue('jiaoBreath'); } }, ...G.LN('sz12.17')) },
          { fn: () => { const n = m.C.jo; if (n) { G.NPC = G.NPC.filter(o => o !== n); delete m.C.jo; } fx({ x: 900, y: 600, face: -1 }, 'water_jet', 40); }, wait: 5 }] }),
      eliteBoss('SZ45', 'sz_jiao', '蛟', '想吞下暖潮珠化龍的蛟', [900, 640], 14, 1.6, 1),
      fn('SZ45', '湖心珊瑚台：吞下去的珠子', { near: null, cast: [{ k: 'jc', u: 'n_sz_jiao_chief', name: '鮫人族長', from: [1500, 600], at: [1060, 610], face: -1 }, { k: 'jg', u: 'n_sz_jiao_girl', name: '鮫人少女', from: [1550, 620], at: [1180, 620], face: -1 }],
        beats: () => [{ fn: () => { allyDrop('li'); F().sz_pearl = 1; G.SAVE.markDirty(); }, say: L({ do: () => { if (G.SZFX) G.SZFX.cue('jiaoHit'); } }, ...G.LN('sz12.18'), X('珠子——！'),
            ...G.LN('sz12.19')) }],
        done: () => flag('sz12_jiao_boss') }),
      /* 第五場　滿月前夜 */
      fn('SZ28', '湖岸客棧・夜：對面那一碗', { near: null, cast: [{ k: 'li', u: U_LI, name: '李長歌', at: [760, 640], face: 1 }],
        beats: (C, m) => [grabInn(m, [880, 620]), { until: () => m.C.ls && !m.C.ls.march, late: () => 0, wait: 240 },
          { fn: () => pose(C.li, 'drink'), say: L(...G.LN('sz12.20')) },
          { say: L(() => xueHere() ? G.LN('sz12.22')
              : G.LN('sz12.23'),
            P('shiro', '三娘每天多擺一碗。……她記得那個碗是給誰的嗎？我覺得她記得。'), P('kuzuha', '狐族說，被人忘記的神，會慢慢消失。……那被忘記的人呢？'), P('ibaraki', '我記性很好。誰欠我的、我欠誰的，都記得。……這樣比較好嗎？'),
            P('hayate', '冰面下的風，在找出口。……三天就好。'), P('shion', '鮫人的眼淚會變成珍珠。……人的眼淚，什麼都不會變成。'), P('yorimitsu', '忘卻，有時是一種慈悲。……可我不願被如此對待。'),
            P('enno', '前鬼說他永遠不會忘記後鬼欠他的饅頭。後鬼說那是前鬼欠他的。……兩個都記錯了。'), P('takemikazuchi', '月亮快圓了。雷雲也退了。……那個喝酒的，今晚沒有喝醉。'),
            ...G.LN('sz12.21')) }],
        done: () => flag('sz_heart_12') }),
      /* 第六場　水中月 */
      fn('SZ27', '醉仙湖・滿月：冰面上的月亮', { near: 'sg', r: 300, label: '冰面上的仙人', cast: [{ k: 'sg', u: U_SAGE, name: '湖心亭的仙人', at: [1000, 600], face: -1 }, { k: 'li', u: U_LI, name: '李長歌', at: [760, 650], face: 1 }],
        beats: C => [{ say: L(...G.LN('sz12.24')) },
          { fn: () => fx(C.sg, 'holy_burst', 60), say: L(...G.LN('sz12.25')) },
          { fn: () => goMap('SZ29', [300, 640]), wait: 5 }] }),
      fn('SZ29', '水中月：倒過來的水', { near: null, cast: [{ k: 'li', u: U_LI, name: '李長歌', at: [460, 660], face: 1 }],
        beats: (C, m) => [{ say: L(...G.LN('sz12.26'), P('shion', '……這裡的水，是倒過來的。往上流，往月亮流。'),
            { do: () => { if (G.SZFX) G.SZFX.cue('moonFoes'); } }, ...G.LN('sz12.27')) }, allyFight(m, 'li', U_LI, '李長歌')] }),
      { t: 'kill', map: 'SZ29', at: [900, 660], text: '水中月：擊退月光裡的妖怪', n: 8, foes: ['sz_shuihu', 'sz_jiaoren'] },   /* r3.772.0：水虎正式圖 */
      fn('SZ29', '水中月：蛟的骨頭與昊天塔', { near: null, cast: [{ k: 'li', u: U_LI, name: '李長歌', at: [760, 660], face: 1 }, { k: 'sg', glow: 'holy', name: '湖心亭的仙人', at: [1000, 500], face: -1 }],
        beats: C => [{ fn: () => allyDrop('li'), say: L(...G.LN('sz12.28')) },
          { fn: () => npcGo(C.li, 1200, 500), wait: 5 },   /* r3.775.0：走到蛟骨旁（348 物件 Q24 在 (1250,470)） */
          { until: () => !C.li.march, late: () => 0, wait: 240 },
          { fn: () => fx(C.li, 'holy_glint', 40), say: L(...G.LN('sz12.29'), X('……塔。'),
            ...G.LN('sz12.30')) },
          { fn: () => { fx({ x: G.H.x, y: G.H.y - 40, face: 1 }, 'holy_burst', 60); const f = F(); f.sz_relic = Object.assign({}, f.sz_relic || {}, { haotian: 'hero' }); G.SAVE.markDirty(); toastItem('昊天塔'); },
            say: L(...G.LN('sz12.31')) }] }),
      fn('SZ45', '鮫人村：暖潮珠回到珊瑚台', { near: null, cast: [{ k: 'jc', u: 'n_sz_jiao_chief', name: '鮫人族長', at: [900, 620], face: -1 }, { k: 'jg', u: 'n_sz_jiao_girl', name: '鮫人少女', at: [1040, 630], face: -1 }],
        beats: C => [{ fn: () => { delete F().sz_pearl; G.SAVE.markDirty(); fx({ x: 774, y: 600, face: 1 }, 'holy_burst', 60); }, say: L(...G.LN('sz12.32')) },
          { fn: () => npcGo(C.jg, G.H.x + 90, G.H.y), wait: 5 }, { until: () => !C.jg.march, late: () => 0, wait: 200 },
          { fn: () => { faceTo(C.jg, G.H); pose(C.jg, 'cry'); }, say: L(...G.LN('sz12.33')) },
          { fn: () => toastItem('鮫人珠'), wait: 5 }] }),
      fn('SZ27', '湖心亭・天亮前：留著的棋', { near: 'sg', r: 260, label: '湖心亭的仙人', cast: [{ k: 'sg', u: U_SAGE, name: '湖心亭的仙人', at: [1130, 560], face: 1 }, { k: 'li', u: U_LI, name: '李長歌', at: [1240, 560], face: -1 }],
        beats: C => [{ fn: () => pose(C.sg, 'sit_play'), say: L(...G.LN('sz12.34')) }],
        done: () => { flag('sz12_tower'); F().sz_jiaopearl = 1; G.SAVE.markDirty(); G.UI.toast('任務更新：回長白天池岩漿洞，向凌寒仙子報告'); } })] });

  /* ======================= 第十三段　女仙解謎（台詞稿 2026-12-16_0740_SZ_CH13_RIDDLE_SCRIPT_v1） ======================= */
  const LH = () => ({ k: 'lh', glow: 'ice', name: '凌寒仙子', at: ICEW, face: 1 });
  Q.add({ id: 'sz13', ch: 17, main: true, after: 'sz12', title: '女仙解謎', desc: '回長白天池岩漿洞，向凌寒仙子報告。', reward: { exp: 3000, gold: 1800 },
    steps: [
      fn('SZ13', '天池岩漿洞：聽得到彼此', { near: 'lh', r: 320, label: '冰牆', cast: [LH(), { k: 'li', u: U_LI, name: '李長歌', at: [700, 640], face: 1 }],
        beats: () => [{ say: L(...G.LN('sz13.1'), X('結了。很漂亮。……我替妳看了。'), ...G.LN('sz13.2'), X('一張臉。饕餮的臉。'),
            ...G.LN('sz13.3')) }],
        done: () => flag('sz13_truth') }),
      fn('SZ13', '天池岩漿洞：起疑', { near: null, cast: [LH(), { k: 'li', u: U_LI, name: '李長歌', at: [700, 640], face: 1 }],
        beats: C => [{ say: L(P('kuzuha', '……我就知道。天上那張臉，跟壺上的一樣。'), P('ibaraki', '等一下。（往前一步）煉妖壺——煉「妖」的壺？'), ...G.LN('sz13.4'),
            P('ibaraki', '那我們在裡面走了一整圈，是在牠的肚子裡？'), P('ibaraki', '（轉向蒼真）牠為什麼要放我們出來？為什麼要把鐘給我們？那個老頭子笑得那麼開心——'), P('ibaraki', '說不定牠只是想讓我們把鐘帶出來，替牠做什麼事！'),
            P('kuzuha', '可是他考我們的時候，問的都是……要怎麼還、要怎麼對待妖。'), P('kuzuha', '想騙人的，不會問這種問題。'), P('ibaraki', '會笑著騙人的，我見多了！'), P('yorimitsu', '……兩邊都有道理。'),
            P('shiro', '他問了一個問題，我一直記得。「身邊有沒有你們不太相信的人。」'), P('shiro', '……他自己，是不是也在問「你們相不相信我」？'), ...G.LN('sz13.5')) },
          { fn: () => pose(C.li, 'drink'), say: L(...G.LN('sz13.6'),
            P('ibaraki', '（哼了一聲）……要是你說錯了呢？'), ...G.LN('sz13.7'), P('ibaraki', '……（扭頭）兩壺。'), X('凌寒仙子，您覺得呢？'), ...G.LN('sz13.8')) }],
        done: () => flag('sz13_doubt') }),
      fn('SZ13', '天池岩漿洞：還差兩樣', { near: null, cast: [LH(), { k: 'li', u: U_LI, name: '李長歌', at: [700, 640], face: 1 }],
        beats: () => [{ say: L(...G.LN('sz13.9'), X('可是他說他沒有腿……'), ...G.LN('sz13.10'),
            () => F().mo_kogong ? null : X('那個墨家的小姑娘……我們是不是該去找她？')()) }],
        done: () => { flag('sz13_done'); G.UI.toast('任務更新：開天的斧——涿鹿・蚩尤祭祀地' + (F().mo_kogong ? '' : '（墨家機關谷：天京山脈深處，有水車聲的地方）')); } })] });

  /* ======================= 墨家支線（台詞稿 2026-12-16_0750_SZ_MOHIST_SCRIPT_v1） ======================= */
  /* 第十一段見過禽小鈴後開放；第十五段崑崙會合前要完成（壺公要穿機關身體回崑崙）。謎題用選項做（陣盤方位、踏板），錯了出衛士 */
  const 守2 = t => say('sz_moshou', t), QL_O = { cl: { walk: 'walk', hurt: 'idle' }, q: ['atk1', 'skill1'] };
  (function ids3() { const ID = G.ID; if (!ID || !ID.CH) return G.WAIT(ids3, 60); if (!ID.NM['墨守']) { ID.CH.sz_moshou = { id: 'sz_moshou', n: '墨守', bust: 'moshou', names: ['墨守'] }; ID.NM['墨守'] = 'sz_moshou'; if (G.DLG && G.DLG.BN) G.DLG.BN['墨守'] = 'moshou'; } })();
  const guards = (n, at) => Promise.resolve(G.ASSET.enemies(['sz_jiguan_guard'])).then(() => { const out = []; for (let i = 0; i < n; i++) { const e = G.spawnOni(at[0] + (i - (n - 1) / 2) * 140, at[1], 20, lvUp(1), 'sz_jiguan_guard'); if (e) { e.qid = '_ck'; out.push(e); } } return out; });
  /* 謎題：選項答對才過；答錯出 n 具衛士，打完再選 */
  const riddle = (map, text, intro, prompt, opts, right, wrong, n, ok, okFn) => ({ t: 'fn', map, text, run: (q, done) => { let pick = null, first = 1;
      const ask = () => { if (SC.id !== map) return; pick = null; G.DLG.start(L(...(first ? intro : []), nar(prompt), { choice: opts.map(o => ({ label: o, then: [{ do: () => { pick = o; } }, nar('（' + o + '。）')] })) })(), after); first = 0; };
      const after = () => { if (pick === right) { if (okFn) okFn(); G.DLG.start(L(...ok)(), () => G.STORY.later(10, done)); return; }
        G.DLG.start(L(...wrong)(), () => guards(n, [G.H.x + 220, G.H.y]).then(es => { const w = () => { if (SC.id !== map) return; if (es.every(e => e.st === 'dead' || e.hp <= 0)) { G.STORY.later(30, ask); return; } G.STORY.later(15, w); }; G.STORY.later(30, w); })); };
      ask(); } });
  /* 機關衛士・首：打到兩成，選「打四肢讓它跪下」（不拆）或「打碎爐柵」（拆） */
  const chiefStep = { t: 'fn', map: 'SZ42', text: '機關城・核心：打倒機關衛士・首', run: (q, done) => { const B = G.BOSS; if (!B || !B.DEF.sz_jiguan_chief) { done(); return; }
      Promise.resolve(B.load('sz_jiguan_chief')).then(() => { if (SC.id !== 'SZ42') return; let asked = 0, fin = 0; const end = () => { if (!fin) { fin = 1; G.STORY.later(20, done); } };
        B.start('sz_jiguan_chief', { x: 900, y: 600, lv: lvUp(2), onWin: end }); allyJoin('ql', U_QL, '禽小鈴', 600, 640, QL_O);
        const w = () => { const enc = B.enc; if (fin || SC.id !== 'SZ42' || !enc || enc.id !== 'sz_jiguan_chief' || enc.done) return; const e = enc.units[0];
          if (!asked && e && e.hp <= e.hpMax * 0.2) { asked = 1; e.hp = Math.max(e.hp, 1); e.inv = 999; B.tg.length = 0; B.zones.length = 0; B.proj.length = 0;
            G.DLG.start(L(...G.LN('351_sz_story2.9'),
              { choice: [{ label: '打四肢，讓它跪下', then: [{ do: () => { F().mo_chief = 'calm'; G.SAVE.markDirty(); } }, ...G.LN('351_sz_story2.10')] }, { label: '打碎胸口的爐柵', then: [{ do: () => { F().mo_chief = 'break'; G.SAVE.markDirty(); } }, ...G.LN('351_sz_story2.11')] }] })(), () => {
              if (F().mo_chief === 'calm') { enc.done = true; enc.winT = 43; try { if (enc.D.finish) enc.D.finish(enc); } catch (x) {} e.st = 'walk'; try { B.api.play(e, 'kneel'); } catch (x) {} return; }   /* r3.772.0：跪下（SZV2_02_D） */
              e.inv = 0; e.hp = 1; G.STORY.later(15, w); }); return; }
          G.STORY.later(4, w); }; G.STORY.later(30, w); }); } };
  Q.add({ id: 'mo', ch: 17, main: false, after: 'sz11', title: '墨家機關谷', desc: '禽小鈴說，谷在天京山脈更深的地方，往有水車聲的方向走。', reward: { exp: 3600, gold: 2400 },
    steps: [
      fn('SZ40', '墨家機關谷：水車聲', { near: null, cast: [{ k: 'ql', u: U_QL, name: '禽小鈴', from: [1100, 560], at: [860, 620], face: -1 }, { k: 'ms', u: 'n_sz_moshou', name: '墨守', at: [1180, 600], face: -1 }, { k: 'li', u: U_LI, name: '李長歌', at: [560, 650], face: 1 }],
        beats: C => [{ fn: () => pose(C.ql, 'cheer'), say: L(...G.LN('mo.1')) },
          { fn: () => pose(C.ms, 'inspect'), say: L(...G.LN('mo.2')) }],
        done: () => flag('mo_valley') }),
      fn('SZ41', '機關城・外工坊：會動的城', { near: null, cast: [{ k: 'ql', u: U_QL, name: '禽小鈴', at: [600, 640], face: 1 }, { k: 'li', u: U_LI, name: '李長歌', at: [460, 660], face: 1 }],
        beats: (C, m) => [{ say: L(...G.LN('mo.3'), P('enno', '每一個齒輪都在動。……這座城，是活的。')) },
          { fn: () => { const n = m.C.ql; if (n) { allyJoin('ql', U_QL, '禽小鈴', n.x, n.y, QL_O); AMB().remove(n); delete m.C.ql; } }, wait: 5 }, allyFight(m, 'li', U_LI, '李長歌')] }),
      riddle('SZ41', '外工坊：照牆上的字轉陣盤', G.LN('mo.4'),
        '（要把「乾」轉到哪一個方位？）', ['乾對東', '乾對南', '乾對西', '乾對北'], '乾對南', G.LN('mo.5'), 2,
        G.LN('mo.6'), () => { const f = F(); f.mo_dial = 1; f.sz_mgate = 1; G.SAVE.markDirty(); }),
      fn('SZ41', '外工坊：缺兩個齒輪的升降台', { near: null, cast: [],
        beats: () => [{ say: L(...G.LN('mo.7')) }] }),
      { t: 'kill', map: 'SZ41', at: [900, 640], text: '外工坊：打倒胸口卡著齒輪的衛士', n: 1, foes: ['sz_jiguan_guard'], elite: '卡著齒輪的衛士', eliteT: 'sz_jiguan_guard_elite', eliteR: 1.15, eliteSub: '胸口卡著一個青銅齒輪' },
      fn('SZ41', '外工坊：齒輪接上', { near: null, cast: [],
        beats: () => [{ fn: () => { F().mo_gear = 1; G.SAVE.markDirty(); }, say: L(...G.LN('mo.8')) }] }),
      riddle('SZ41', '外工坊：踩踏板讓衛士停下', [...G.LN('mo.9'), X('只踩有方印的。')],
        '（要踩哪一種踏板？）', ['刻著圓輪的', '刻著方印的', '刻著劍的'], '刻著方印的', G.LN('mo.10'), 2, G.LN('mo.11')),
      fn('SZ41', '外工坊：一輩子都不動的機關', { near: null, cast: [{ k: 'ql', u: U_QL, name: '禽小鈴', at: [1200, 640], face: -1 }, { k: 'li', u: U_LI, name: '李長歌', at: [1080, 650], face: 1 }],
        beats: () => [{ fn: () => { allyDrop('ql'); allyDrop('li'); }, say: L(...G.LN('mo.12')) }],
        done: () => { flag('mo_outer'); if (G.SZM_EXITS) G.SZM_EXITS(); } }),
      fn('SZ42', '機關城・核心：首', { near: null, cast: [{ k: 'ql', u: U_QL, name: '禽小鈴', at: [560, 650], face: 1 }],
        beats: () => [{ say: L({ do: () => { const S = G.SZFX; if (S) S.need('機關衛士・首', 'b_sz_jiguan_chief', 2.8, 360); } }, ...G.LN('mo.13'),
            { do: () => { const S = G.SZFX; if (!S) return; const b = S.need('機關衛士・首', 'b_sz_jiguan_chief', 2.8, 360); S.arrive(b ? b.x : H.x + 300, b ? b.y : H.y, { fx: 'eruption', shake: 10, h: 2.8, top: 'holy_glint', top2: 'fire_burst' }); } }, ...G.LN('mo.14')) }] }),
      chiefStep,
      fn('SZ42', '機關城・核心：守印。印失，守人。', { near: null, cast: [{ k: 'ql', u: U_QL, name: '禽小鈴', at: [700, 640], face: 1 }],
        beats: (C, m) => [{ fn: () => { allyDrop('ql'); if (F().mo_chief === 'calm') bStand(m, 'jc', 'b_sz_jiguan_chief', 'jc_kneel_idle', '機關衛士・首', 900, 600, -1, 0.9); }, say: L(() => F().mo_chief === 'break' ? [{ do: () => { const S = G.SZFX; if (!S) return; const b = S.need('機關衛士・首', 'b_sz_jiguan_chief', 2.8, 360), x = b ? b.x : H.x + 300, y = b ? b.y : H.y; S.burst(x, y - 140, 'blast', 50); S.later(10, () => { S.burst(x, y, 'bone_crush', 60); S.burst(x, y, 'press_dust', 50); G.SC.shake = 12; }); if (b) S.fall(b, { delay: 12, how: 'parts' }); } }, ...G.LN('mo.15')]
            : [...G.LN('mo.16'), X('寫著什麼？')(),
              ...G.LN('mo.17')]) }],
        done: () => flag('mo_core') }),
      fn('SZ40', '墨家機關谷：非攻', { near: 'ms', r: 260, label: '墨守', cast: [{ k: 'ms', u: 'n_sz_moshou', name: '墨守', at: [1000, 600], face: -1 }, { k: 'ql', u: U_QL, name: '禽小鈴', at: [860, 620], face: 1 }, { k: 'li', u: U_LI, name: '李長歌', at: [640, 650], face: 1 }],
        beats: C => [{ say: L(nar(F().mo_chief === 'break' ? '（回到谷裡。谷口只站著小鈴修好的幾具衛士，面向山外。）' : '（回到谷裡。谷口站著一排青銅衛士，一動也不動，面向山外。）'), ...G.LN('mo.18')) },
          { fn: () => { npcGo(C.ql, C.ms.x - 40, C.ms.y + 4); }, wait: 5 }, { until: () => !C.ql.march, late: () => 0, wait: 200 },
          { fn: () => pose(C.ql, 'cheer'), say: L(...G.LN('mo.19')) }],
        done: () => flag('mo_vow') }),
      fn('SZ10', '陣法廳：壺公的身體', { near: null, cast: [{ k: 'ql', u: U_QL, name: '禽小鈴', from: [200, 640], at: [700, 640], face: 1 }, { k: 'gd', anim: 'e_sz_jiguan_guard', clip: 'idle', hk: 0.7, nat: 1, name: '壞掉的衛士', at: [855, 600], face: -1 }, { k: 'li', u: U_LI, name: '李長歌', at: [520, 660], face: 1 }],
        beats: (C, m) => [{ say: L(...G.LN('mo.20')) },
          { fn: () => { const g = m.C.gd; fx(g, 'holy_glint', 50); fx(g, 'leaf_smoke', 40); if (g) { G.NPC = G.NPC.filter(o => o !== g); delete m.C.gd; }
              Promise.resolve(G.ASSET.enemies(['sz_jiguan_kogong'])).then(() => { if (SC.id !== 'SZ10') return; const o = Q.stand({ anim: 'e_sz_jiguan_kogong', hk: 0.7, nat: 1, name: '壺公', clip: 'sit' }, 855, 600, m); if (o) { o.face = -1; m.C.kg = o; } }); }, wait: 10 },
          { until: () => m.C.kg && m.C.kg.u, late: () => 0, wait: 300 },
          { say: L(...G.LN('mo.21')) },
          { fn: () => { const o = m.C.kg; if (o && o.u) o.clip = o.u.act.wobble || o.clip; }, say: L(...G.LN('mo.22')) },
          { fn: () => { const o = m.C.kg; if (o) { if (o.u) o.clip = o.u.act.walk || o.clip; npcGo(o, 980, 610); } }, wait: 40 },
          { fn: () => { const o = m.C.kg; if (o && o.u) o.clip = o.u.act.wobble || o.u.act.idle; G.SC.shake = 3; }, say: L(...G.LN('mo.23'),
            () => xueHere() ? nar('（小雪摀著嘴，努力不笑。）') : nar('（白丸摀著嘴，努力不笑。）'), P('ibaraki', '（抱著手臂）……還沒走到崑崙，不算。'), ...G.LN('mo.24')) },
          { fn: () => { const o = m.C.kg; if (o && o.u) o.clip = o.u.act.idle; }, say: L(...G.LN('mo.25')) },
          { fn: () => { const o = m.C.kg; if (o) { if (o.u) o.clip = o.u.act.walk; npcGo(o, 60, 640); } }, wait: 60 }],
        done: () => { flag('mo_kogong'); const f = F(); f.sz_relic = Object.assign({}, f.sz_relic || {}, { lianyao: 'walking' }); G.SAVE.markDirty(); } })] });

  /* ======================= 第十四段　涿鹿決戰（台詞稿 2026-12-16_0800_SZ_CH14_ZHUOLU_SCRIPT_v1） ======================= */
  /* 蚩尤（盤古斧版）有頭目圖與半身像：台詞用 sz_chiyou_axe（只在本段用，第八段的未持斧蚩尤不放半身像） */
  (function ids3b() { const ID = G.ID; if (!ID || !ID.CH) return G.WAIT(ids3b, 60); ID.CH.sz_chiyou = { id: 'sz_chiyou', n: '蚩尤', bust: 'chiyou', names: [] }; })();   /* r3.804.0：第八段未持斧半身像 */
  (function ids4() { const ID = G.ID; if (!ID || !ID.CH) return G.WAIT(ids4, 60); ID.CH.sz_chiyou_axe = { id: 'sz_chiyou_axe', n: '蚩尤', bust: 'chiyou_axe', names: [] }; })();
  /* 頭目戰中途台詞：血量到門檻時停下來講一句（頭目戰在對話時會暫停） */
  const bossLines = (map, id, text, at, marks) => { const b = bossStep(map, id, text, at), r0 = b.run; b.run = (q, done) => { r0(q, done); const B = G.BOSS; let i = 0;
      const w = () => { const enc = B && B.enc; if (SC.id !== map) return; if (!enc || enc.id !== id) { G.STORY.later(20, w); return; } if (enc.done || i >= marks.length) return; const e = enc.units[0];
        if (e && e.hp <= e.hpMax * marks[i][0] && !G.DLG.active()) { G.DLG.start(L(...marks[i][1])()); i++; } G.STORY.later(6, w); }; G.STORY.later(60, w); }; return b; };
  Q.add({ id: 'sz14', ch: 17, main: true, after: 'sz13', title: '涿鹿決戰', desc: '開天的斧在蚩尤手上。他在涿鹿的平原上等著。', reward: { exp: 6400, gold: 3800 },
    steps: [
      fn('SZ33', '涿鹿平原：楓葉的霧', { near: null, cast: [{ k: 'wu', u: U_WU, name: '巫祝', from: [200, 620], at: [700, 620], face: 1 }, { k: 'su', u: U_SU, name: '黎素心', from: [150, 650], at: [580, 650], face: 1 },
          { k: 'w1', u: U_GRD, name: '九黎戰士', at: [1050, 600], face: -1 }, { k: 'w2', u: U_GRD, name: '九黎戰士', at: [1150, 640], face: -1 }, { k: 'li', u: U_LI, name: '李長歌', at: [880, 660], face: -1 }],
        beats: C => [{ say: L(...G.LN('sz14.1')) }],
        done: () => { flag('sz14_plain'); F().sz_altar = 1; G.SAVE.markDirty(); if (G.SZM_EXITS) G.SZM_EXITS(); } }),
      fn('SZ35', '蚩尤祭祀地：兩把神器', { near: null, cast: [{ k: 'li', u: U_LI, name: '李長歌', at: [720, 640], face: 1 }, { k: 'su', u: U_SU, name: '黎素心', at: [560, 610], face: 1 }, { k: 'w1', u: U_GRD, name: '九黎戰士', at: [500, 660], face: 1 }],
        beats: (C, m) => [{ fn: () => bStand(m, 'cy', 'b_sz_chiyou_axe', 'ca_idle', '蚩尤', 990, 630, -1, 1.25), wait: 5 }, { until: () => m.C.cy && m.C.cy.u, late: () => 0, wait: 300 },
          { say: L(...G.LN('sz14.2'), X('李長歌！'), ...G.LN('sz14.3')) },
          { fn: () => { npcGo(C.li, 900, 630); }, wait: 30 },
          { fn: () => { pose(C.li, 'skill1'); fx(C.li, 'holy_glint', 50); const n = m.C.cy; if (n && n.u) n.clip = n.u.act.ca_roar; fx(n, 'dark_wave', 40); }, say: L(...G.LN('sz14.4')) },
          { fn: () => { pose(C.li, 'atk1'); const n = m.C.cy; if (n && n.u) n.clip = n.u.act.ca_attack1; fx(C.li, 'holy_trail', 40); fx(n, 'kick_impact', 30); G.SC.shake = 6; }, wait: 25 },
          { fn: () => pose(C.li, 'idle'), say: L({ do: () => { if (G.SZFX) G.SZFX.cue('clashLi'); } }, ...G.LN('sz14.5')) },
          { fn: () => { pose(C.li, 'atk2'); const n = m.C.cy; if (n && n.u) n.clip = n.u.act.ca_attack2; fx(n, 'stone_crack', 40); G.SC.shake = 8; }, wait: 25 },
          { fn: () => pose(C.li, 'idle'), say: L(...G.LN('sz14.6'), X('（摀住嘴）……三娘。柳三娘！'), ...G.LN('sz14.7')) },
          { fn: () => { pose(C.li, 'skill2'); const n = m.C.cy; if (n && n.u) n.clip = n.u.act.ca_skill1; fx(n, 'stomp_wave', 50); fx(C.li, 'kick_impact', 30); G.SC.shake = 12; }, wait: 20 },
          { fn: () => { pose(C.li, 'down'); for (let i = 1; i <= 10; i++) G.SZFX.later(i, () => { C.li.x -= 16; });   /* 被打飛：滑出去，不是瞬間換位置 */ const n = m.C.cy; if (n && n.u) n.clip = n.u.act.ca_idle; }, say: L(...G.LN('sz14.8')) },
          { fn: () => pose(C.li, 'lost'), say: L(...G.LN('sz14.9')) },
          { fn: () => bGone(m, 'cy'), wait: 2 }],
        done: () => flag('sz14_duel') }),
      bossLines('SZ35', 'sz_chiyou_axe', '蚩尤祭祀地：打倒蚩尤', [1000, 620], [
        [0.7, [...G.LN('sz14.10'), X('往上跳！快！')]],
        [0.4, [{ do: () => { const S = G.SZFX; if (!S) return; const b = S.need('蚩尤', 'b_sz_chiyou_axe', 2.2, 320), x = b ? b.x : H.x + 300, y = b ? b.y : H.y; for (let i = 0; i < 6; i++) S.later(i * 6, () => S.burst(x + (i - 2.5) * 120, y - 30 + (i % 2) * 40, 'grudge_fire', 60)); S.later(30, () => S.burst(x, y - 120, 'bone_crush', 50)); } }, ...G.LN('sz14.11')]],
        [0.15, G.LN('sz14.12')]]),
      fn('SZ35', '蚩尤祭祀地：一群人', { near: null, cast: [{ k: 'li', u: U_LI, name: '李長歌', at: [560, 650], face: 1 }, { k: 'su', u: U_SU, name: '黎素心', at: [420, 620], face: 1 }, { k: 'w1', u: U_GRD, name: '九黎戰士', at: [320, 660], face: 1 }, { k: 'w2', u: U_GRD, name: '九黎戰士', at: [260, 610], face: 1 }],
        beats: (C, m) => [{ fn: () => bStand(m, 'cy', 'b_sz_chiyou_axe', 'ca_down', '蚩尤', 1000, 620, -1, 1.25), wait: 5 }, { until: () => m.C.cy && m.C.cy.u, late: () => 0, wait: 300 },
          { say: L(...G.LN('sz14.13'), nar('（蒼真回頭看。' + (xueHere() ? '小雪' : '白丸') + '、夥伴們、李長歌、九黎的戰士、聖母，全都站在後面。）'), ...G.LN('sz14.14')) },
          { fn: () => flag('sz14_chiyou'), say: L(...G.LN('sz14.15')) },
          { fn: () => { const n = m.C.cy; if (n && n.u) n.clip = n.u.act.ca_roar; fx(n, 'stomp_wave', 50); G.SC.shake = 12; }, say: L(...G.LN('sz14.16')) },
          { fn: () => { const n = m.C.cy; if (n && n.u) n.clip = n.u.act.ca_idle; fx({ x: G.H.x + 90, y: G.H.y, face: 1 }, 'stone_crack', 40); G.SC.shake = 6; },
            say: L(...G.LN('sz14.17')) },
          { fn: () => { const n = m.C.cy; fx(n, 'leaf_smoke', 60); fx(n, 'blood_burst', 30); bGone(m, 'cy'); const f = F(); f.sz_relic = Object.assign({}, f.sz_relic || {}, { pangu: 'hero' }); G.SAVE.markDirty(); toastItem('盤古斧'); }, wait: 20 },
          { say: L(...G.LN('sz14.18')) }],
        done: () => flag('sz14_axe') }),
      fn('SZ35', '蚩尤祭祀地：五件', { near: null, cast: [{ k: 'li', u: U_LI, name: '李長歌', at: [700, 650], face: 1 }],
        beats: C => [{ fn: () => pose(C.li, 'lost'), say: L(X('（數著）軒轅劍、東皇鐘、昊天塔、盤古斧……'), X('還差一樣。'), P('ibaraki', '那個壺老頭……真的走得到崑崙嗎？'), ...G.LN('sz14.19'), X('（蹲下來，在他旁邊）……甜的。最後有一點辣。你說過，像醉仙湖的風。'), ...G.LN('sz14.20')) },
          { fn: () => pose(C.li, 'idle'), say: L(...G.LN('sz14.21')) }],
        done: () => { flag('sz14_done'); G.UI.toast('任務更新：崑崙會合' + (F().mo_kogong ? '' : '（壺公還沒有腿——先去墨家機關谷）')); } })] });

  /* ======================= 第十五段　崑崙會合（台詞稿 2026-12-16_0810_SZ_CH15_REUNION_SCRIPT_v1） ======================= */
  /* 壺公＝機關身體（壺公寄身圖）；女媧、伏羲＝光點；五件神器放進八卦用粒子（神器沒有站位圖） */
  const KG = (at, face) => ({ k: 'kg', anim: 'e_sz_jiguan_kogong', clip: 'idle', hk: 0.7, nat: 1, name: '壺公', at, face: face || -1 });
  const kgClip = (m, c) => { const o = m.C.kg; if (o && o.u && o.u.act[c]) o.clip = o.u.act[c]; };
  Q.add({ id: 'sz15', ch: 17, main: true, after: 'sz14', title: '崑崙會合', desc: '五件神器差一件——壺公正自己走去崑崙。', reward: { exp: 4200, gold: 2600 },
    steps: [
      { t: 'fn', map: 'SZ18', text: '崑崙山道：等壺公', aim: () => (F().mo_kogong ? null : Q.via('mo')), run: (q, done) => { if (F().mo_kogong) { G.STORY.later(10, done); return; } G.UI.toast('壺公還沒有腿——先去天京山脈深處的墨家機關谷'); } },
      fn('SZ18', '崑崙山道：爬不上去的壺', { near: 'kg', r: 300, label: '卡在石階上的衛士', cast: [KG([1050, 560], -1), { k: 'li', u: U_LI, name: '李長歌', at: [760, 650], face: 1 }],
        beats: (C, m) => [{ fn: () => kgClip(m, 'wobble'), say: L(...G.LN('sz15.1'), X('壺公！'), ...G.LN('sz15.2')) },
          { fn: () => { const o = m.C.kg; if (o) { npcGo(o, o.x + 60, o.y - 30); } fx(o, 'drop_dust', 30); }, say: L(...G.LN('sz15.3')) },
          { fn: () => { kgClip(m, 'idle'); }, say: L(...G.LN('sz15.4')) },
          { say: L(() => team().includes('ibaraki') ? [...G.LN('sz15.5'), say(K.PN.ibaraki, '（扭過頭）……我輸了。'), say(K.PN.ibaraki, '（小聲）……壺老頭。之前說你想害人，是我說錯了。'),
              ...G.LN('sz15.6'), say(K.PN.ibaraki, '……你壺裡裝的是妖。'), ...G.LN('sz15.7')]
            : G.LN('sz15.8')) }],
        done: () => flag('sz15_pot') }),
      fn('SZ19', '崑崙深處：老相識', { near: null, cast: GODS().concat([KG([700, 600], 1), { k: 'li', u: U_LI, name: '李長歌', at: [560, 650], face: 1 }]),
        beats: (C, m) => [{ fn: () => kgClip(m, 'walk'), say: L(...G.LN('sz15.9')) },
          { fn: () => { kgClip(m, 'wobble'); G.SC.shake = 3; }, say: L(...G.LN('sz15.10')) },
          { fn: () => kgClip(m, 'idle'), say: L(...G.LN('sz15.11')) },
          { fn: () => { const c = [840, 640]; for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; fx({ x: c[0] + Math.cos(a) * 110, y: c[1] + Math.sin(a) * 40, face: 1 }, 'holy_glint', 60); } fx({ x: c[0], y: c[1], face: 1 }, 'holy_burst', 60); }, wait: 30 },
          { say: L(...G.LN('sz15.12'), P('hayate', '……殿裡的風，變了。五道風，繞著同一個點轉。'), X('它們……在說話。'),
            ...G.LN('sz15.13')) }],
        done: () => { flag('sz15_five'); const f = F(); f.sz_relic = Object.assign({}, f.sz_relic || {}, { xuanyuan: 'hero', donghuang: 'hero', haotian: 'hero', pangu: 'hero', lianyao: 'hero' }); G.SAVE.markDirty(); } }),
      fn('SZ19', '崑崙深處：原來妳還在', { near: null, cast: GODS().concat([{ k: 'li', u: U_LI, name: '李長歌', at: [560, 650], face: 1 }]),
        beats: () => [{ say: L(...G.LN('sz15.14'), X('她被封在冰裡。我碰到冰的時候……冰裡面有顏色。紅的、黃的、青的、白的、黑的。'),
            ...G.LN('sz15.15'), X('嗯。'), ...G.LN('sz15.16'),
            X('她說……她曾經被拿去換過什麼，換完了，就在那裡了。'), ...G.LN('sz15.17')) }],
        done: () => flag('sz15_linghan') }),
      fn('SZ19', '崑崙深處：兩個陣', { near: null, cast: GODS().concat([KG([700, 600], 1), { k: 'li', u: U_LI, name: '李長歌', at: [560, 650], face: 1 }]),
        beats: (C, m) => [{ fn: () => kgClip(m, 'sit'), say: L(...G.LN('sz15.18'), X('……那個黑影，帶著黎鳶去了哪裡？'), ...G.LN('sz15.19')) }],
        done: () => { flag('sz15_vow'); G.UI.toast('任務更新：高原'); } }),
      fn('SZ19', '崑崙深處・夜：劍在拿走什麼', { near: null, cast: [standIn('fx', 'fuxi', '伏羲', [1000, 560], -1), { k: 'li', u: U_LI, name: '李長歌', at: [880, 580], face: 1 }],
        beats: C => [{ fn: () => pose(C.li, 'drink'), say: L(...G.LN('sz15.20')) }],
        done: () => flag('sz15_li') })] });

  /* ======================= 萬人大陣（台詞稿 2026-12-16_0820_SZ_WANREN_SCRIPT_v1） ======================= */
  /* 「一個月」之後開放，第十七段香格里拉前要完成。魍魎沒有圖 → 地下宮殿的夔、敖因代替；昭寧提燈照混沌的機制先不做（照平常的頭目戰） */
  const U_PEI = 'n_sz_pei_wenzheng';
  /* 陣眼：石柱被打時陣紋召出妖怪；打完一波，柱子碎 */
  const eyeStep = (k, x, text, n) => ({ t: 'fn', map: 'SZ43', text, run: (q, done) => { Promise.resolve(G.ASSET.enemies(['sz_wangliang', 'sz_aoyin'])).then(() => { if (SC.id !== 'SZ43') return; const es = [];
      for (let i = 0; i < n; i++) { const e = G.spawnOni(x + (i - (n - 1) / 2) * 120, 640, 20, lvUp(1), i % 2 ? 'sz_aoyin' : 'sz_wangliang');   /* r3.772.0：魍魎正式圖 */ if (e) { e.qid = '_ck'; es.push(e); fx(e, 'dark_wave', 30); } }
      const w = () => { if (SC.id !== 'SZ43') return; if (es.every(e => e.st === 'dead' || e.hp <= 0)) { F()[k] = 1; G.SAVE.markDirty(); G.STORY.later(50, () => { G.E = G.E.filter(o => !es.includes(o)); }); fx({ x, y: 520, face: 1 }, 'stone_crack', 50); G.SC.shake = 6; G.STORY.later(40, done); return; } G.STORY.later(15, w); }; G.STORY.later(30, w); }); } });
  Q.add({ id: 'wr', ch: 17, main: false, after: 'szm', title: '萬人大陣', desc: '昭寧公主寫了三封信：天京的人睡著了，叫不醒。', reward: { exp: 4600, gold: 3000 },
    steps: [
      fn('SZ44', '天京・夜：醒著的人', { near: null, cast: [{ k: 'go', u: 'n_sz_gate_officer', name: '守門官', at: [600, 600], face: 1 }, { k: 'zn', u: U_ZN, name: '昭寧公主', from: [1200, 600], at: [860, 620], face: -1 }, { k: 'li', u: U_LI, name: '李長歌', at: [460, 660], face: 1 }],
        beats: C => [{ say: L(...G.LN('wr.1'), X('（伸手在他眼前晃了晃）……叫不醒。'),
            P('hayate', '風……往下吹。往地面下面吹。'), ...G.LN('wr.2'), X('妳為什麼沒有睡著？'), ...G.LN('wr.3')) }],
        done: () => flag('wr_night') }),
      fn('SZ44', '天京・夜：往下流的氣', { near: null, cast: [{ k: 'zn', u: U_ZN, name: '昭寧公主', at: [860, 620], face: -1 }, { k: 'od', u: 'n_sz_folk_villageelder', name: '睡著的老人', at: [980, 640], face: -1 }, { k: 'li', u: U_LI, name: '李長歌', at: [600, 660], face: 1 }],
        beats: C => [{ say: L(...G.LN('wr.4'),
            P('hayate', '（看著地圖）……第一次來天京的時候，我就說過。有人在這座城底下畫了什麼東西。'), ...G.LN('wr.5'), X('公主——'), ...G.LN('wr.6')) }],
        done: () => { flag('wr_clue'); delete SC.lock.east; } }),
      fn('SZ43', '天京地底：第一處陣眼', { near: null, cast: [{ k: 'zn', u: U_ZN, name: '昭寧公主', at: [200, 640], face: 1 }, { k: 'li', u: U_LI, name: '李長歌', at: [150, 680], face: 1 }],
        beats: (C, m) => [{ say: L(...G.LN('wr.7'),
            P('enno', '……好大的陣。這不是一個人一個晚上畫得出來的。'), X('是一個月前……地震那天晚上。')) }, allyFight(m, 'li', U_LI, '李長歌')] }),
      eyeStep('sz_eye1', 352, '天京地底：打碎第一根陣眼石柱', 4),
      fn('SZ43', '天京地底：笑著的嘴', { near: null, cast: [{ k: 'zn', u: U_ZN, name: '昭寧公主', at: [560, 640], face: 1 }],
        beats: () => [{ say: L(...G.LN('wr.8'), P('kuzuha', '屠剛說的那個人。一直在笑的那個。')) }] }),
      eyeStep('sz_eye2', 844, '天京地底：打碎第二根陣眼石柱', 5),
      fn('SZ43', '天京地底：最深處的陣', { near: null, cast: [{ k: 'zn', u: U_ZN, name: '昭寧公主', at: [1000, 640], face: 1 }],
        beats: C => [{ say: L(...G.LN('wr.9'), P('kuzuha', '混沌……！四凶之一。沒有臉、沒有七竅。牠不分好人壞人——只會撞向最靠近的東西。'),
            ...G.LN('wr.10')) }] }),
      bossStep('SZ43', 'sz_hundun', '天京地底：打倒混沌', [1331, 640]),
      fn('SZ43', '天京地底：紫光熄了', { near: null, cast: [{ k: 'zn', u: U_ZN, name: '昭寧公主', at: [1100, 640], face: 1 }],
        beats: () => [{ fn: () => { allyDrop('li'); F().sz_eye3 = 1; G.SAVE.markDirty(); fx({ x: 1331, y: 520, face: 1 }, 'stone_crack', 50); }, say: L(...G.LN('wr.11')) }],
        done: () => { flag('wr_eyes'); flag('wr_dawn'); if (G.SZM_EXITS) G.SZM_EXITS(); goMap('SZ05', [700, 640]); } }),
      fn('SZ05', '天京城內・清晨：天亮', { near: null, cast: [{ k: 'zn', u: U_ZN, name: '昭寧公主', at: [760, 630], face: 1 }, { k: 'go', u: 'n_sz_gate_officer', name: '守門官', at: [520, 600], face: 1 }, { k: 'cl', u: 'n_sz_clerk', name: '書吏', at: [1000, 620], face: -1 },
          { k: 'pw', u: U_PEI, name: '裴文正', from: [1500, 600], at: [880, 630], face: -1 }, { k: 'li', u: U_LI, name: '李長歌', at: [620, 660], face: 1 }],
        beats: C => [{ say: L(...G.LN('wr.12')) }] }),
      ...[true, false].map(withFx => cfn(() => !!F().sz15_vow === withFx, 'SZ05', '天京宮中：門縫', { near: null,
        cast: [{ k: 'pw', u: U_PEI, name: '裴文正', at: [880, 620], face: -1 }, { k: 'li', u: U_LI, name: '李長歌', at: [620, 650], face: 1 }].concat(withFx ? [standIn('fx', 'fuxi', '伏羲', [1020, 560], -1)] : []),
        beats: () => { const S = withFx ? 羲 : (t => X(t)()); return [{ say: L(...G.LN('wr.13'), () => [S('吸氣。一整座城的人的氣。'), S('一個人的氣很少。一萬個人、十萬個人的氣，加起來，就能把一扇很重的門，撐開一條縫。'), X('……無盡深淵的門。')(),
            S('崆峒印被偷的那一晚，畫陣的人順手做了這件事。一邊拿印，一邊在這座城底下畫陣。'), S('一個月，就把高原上的封印撐開了。'), ...G.LN('wr.15'), S('門縫撐不了那麼大了。……門後面的東西，要出來，會比他想的慢。')],
            ...G.LN('wr.14')) }]; },
        done: () => flag('wr_truth') })),
      fn('SZ05', '天京宮中・午後：昭寧', { near: null, cast: [{ k: 'zn', u: U_ZN, name: '昭寧公主', at: [760, 630], face: 1 }, { k: 'pw', u: U_PEI, name: '裴文正', at: [900, 620], face: -1 }, { k: 'li', u: U_LI, name: '李長歌', at: [600, 650], face: 1 }],
        beats: () => [{ say: L(...G.LN('wr.16'),
            () => F().sz_tugang === 'kill' ? G.LN('wr.18')
              : G.LN('wr.19'),
            ...G.LN('wr.17')) }],
        done: () => { flag('wr_done'); flag('sz_princess'); if (SC.id === 'SZ05') delete SC.lock.east; G.UI.toast('鎮妖塔開放：天京城內往東'); } })] });

  /* ======================= 第十六段　青藏高原（台詞稿 2026-12-16_0830_SZ_CH16_PLATEAU_SCRIPT_v1） ======================= */
  /* 洛基＝深淵終局版（b_sz_ab_loki：merge 合體動作、半身像 gd_loki_abyss）；黎鳶從這段起用黎鳶的正式圖（n_sz_liyuan：被鎖、醒來、頭痛動作） */
  (function ids5() { const ID = G.ID; if (!ID || !ID.CH) return G.WAIT(ids5, 60); ID.CH.sz_loki_abyss = { id: 'sz_loki_abyss', n: '洛基', bust: 'gd_loki_abyss', names: [] }; ID.CH.sz_fenrir_abyss = { id: 'sz_fenrir_abyss', n: '芬里爾', bust: 'gd_fenrir_abyss', names: [] }; })();
  const 黎 = t => say('liyuan', t), U_LY = 'n_sz_liyuan', trustLuo = () => F().sz_trust === 1;
  const NORNS = (x) => [{ k: 'ur', who: '兀兒德', at: [x, 600] }, { k: 've', who: '薇兒丹蒂', at: [x + 120, 580] }, { k: 'sk', who: '詩蔻蒂', at: [x + 240, 600] }, { k: 'as', who: '阿斯蒙德', at: [x - 140, 630] }];
  const LIa = at => ({ k: 'li', u: U_LI, name: '李長歌', at, face: 1 });
  Q.add({ id: 'sz16', ch: 17, main: true, after: 'sz15', title: '青藏高原', desc: '那個黑影帶著黎鳶，往西邊很高很冷的地方去了。', reward: { exp: 7000, gold: 4200 },
    steps: [
      fn('SZ36', '青藏高原：圍攻', { near: null, cast: NORNS(1060).concat([{ k: 'lu', u: U_LUO, name: '洛千機', at: [1180, 660], face: -1 }, LIa([620, 660]), standIn('nw', 'nuwa', '女媧', [480, 600], 1), standIn('fx', 'fuxi', '伏羲', [400, 620], 1)]),
        beats: C => [{ fn: () => pose(C.lu, 'down'), say: L(...G.LN('sz16.1'), X('……洛千機？！'),
            ...G.LN('sz16.2')) }],
        done: () => flag('sz16_siege') }),
      fn('SZ36', '青藏高原：兩半', { near: null, cast: NORNS(1060).concat([{ k: 'lu', u: U_LUO, name: '洛千機', at: [1180, 660], face: -1 }, LIa([620, 660])]),
        beats: (C, m) => [{ fn: () => pose(C.lu, 'idle'), say: L(...G.LN('sz16.3')) },
          { fn: () => { const n = { anim: SI.shadow.anim, hk: SI.shadow.hk, nat: SI.shadow.nat, name: '黑影', x: C.lu.x + 70, y: C.lu.y - 4, face: -1, szShadow: 1, noName: 1 }; G.NPC.push(n); m.C.sh = n; (m.sts = m.sts || []).push(n);
              Promise.resolve(G.ANIM.load(SI.shadow.anim)).then(u => { if (u && u.act) { n.u = u; n.clip = u.act[SI.shadow.clip]; } }); fx(n, 'dark_wave', 40); }, wait: 10 }, { until: () => m.C.sh && m.C.sh.u, late: () => 0, wait: 300 },
          { say: L(...G.LN('sz16.4'), X('……寶庫的黑影！'), ...G.LN('sz16.5')) },
          { fn: () => { const s = m.C.sh; if (s) { npcGo(s, C.lu.x + 6, C.lu.y); } pose(C.lu, 'unmask'); }, wait: 30 },
          { fn: () => { bGone(m, 'sh'); fx(C.lu, 'dark_wave', 50); }, say: L(...G.LN('sz16.6'),
            () => trustLuo() ? G.LN('sz16.7')
              : G.LN('sz16.8')) },
          { fn: () => { const lu = C.lu; const x = lu.x, y = lu.y; AMB().remove(lu); delete m.C.lu; bStand(m, 'lk', 'b_sz_ab_loki', 'al_merge', '洛基', x, y, -1, 1.0); fx({ x, y, face: -1 }, 'fire_burst', 40); }, wait: 10 },
          { until: () => m.C.lk && m.C.lk.u, late: () => 0, wait: 300 }, { wait: 50 },
          { fn: () => { const n = m.C.lk; if (n && n.u) n.clip = n.u.act.al_idle; }, say: L(...G.LN('sz16.9'), P('ibaraki', '……混帳。'), P('kuzuha', '（摀著嘴，說不出話）'),
            ...G.LN('sz16.10')) }],
        done: () => flag('sz16_merge') }),
      fn('SZ36', '青藏高原：結局由我來寫', { near: null, cast: NORNS(1060).concat([LIa([620, 660]), standIn('nw', 'nuwa', '女媧', [480, 600], 1), standIn('fx', 'fuxi', '伏羲', [400, 620], 1)]),
        beats: (C, m) => [{ fn: () => bStand(m, 'lk', 'b_sz_ab_loki', 'al_idle', '洛基', 1180, 660, -1, 1.0), wait: 5 }, { until: () => m.C.lk && m.C.lk.u, late: () => 0, wait: 300 },
          { say: L(X('你為什麼要做這些……拿走神器、抓走黎鳶、讓整座天京睡著——'), ...G.LN('sz16.11')) },
          { say: L(...G.LN('sz16.12')) },
          { fn: () => { G.SC.shake = 10; const n = m.C.lk; for (let i = 0; i < 5; i++) fx({ x: n.x + Math.cos(i * 1.256) * 70, y: n.y - 60 + Math.sin(i * 1.256) * 30, face: 1 }, 'dark_wave', 50); }, say: L(...G.LN('sz16.13')) },
          { fn: () => { fx(m.C.lk, 'leaf_smoke', 50); bGone(m, 'lk'); }, say: L(...G.LN('sz16.14')) }],
        done: () => flag('sz16_loki') }),
      fn('SZ37', '高原封印地：被鎖住的女孩', { near: null, cast: NORNS(1100).concat([{ k: 'ly', u: U_LY, name: '黎鳶', at: [836, 520], face: 1 }, LIa([560, 660])]),
        beats: (C, m) => [{ fn: () => pose(C.ly, 'captured'), say: L(...G.LN('sz16.15'),
            X('黎鳶——！'), ...G.LN('sz16.16')) },
          { fn: () => bStand(m, 'fr', 'b_sz_ab_fenrir', 'af_idle', '芬里爾', 1000, 600, -1, 1.6), wait: 5 }, { until: () => m.C.fr && m.C.fr.u, late: () => 0, wait: 300 },
          { say: L(...G.LN('sz16.17')) },
          { fn: () => bGone(m, 'fr'), wait: 2 }, allyFight(m, 'li', U_LI, '李長歌')] }),
      bossStep('SZ37', 'sz_ab_fenrir', '高原封印地：打倒強化芬里爾', [1000, 620]),
      fn('SZ37', '高原封印地：狼也知道', { near: null, cast: NORNS(1100).concat([{ k: 'ly', u: U_LY, name: '黎鳶', at: [836, 520], face: 1 }, LIa([620, 660]), standIn('nw', 'nuwa', '女媧', [700, 600], 1), standIn('fx', 'fuxi', '伏羲', [600, 590], 1)]),
        beats: (C, m) => [{ fn: () => { allyDrop('li'); pose(C.ly, 'captured'); bStand(m, 'fr', 'b_sz_ab_fenrir', 'af_idle', '芬里爾', 1000, 620, -1, 1.6); }, wait: 5 }, { until: () => m.C.fr && m.C.fr.u, late: () => 0, wait: 300 },
          { fn: () => { const n = m.C.fr; if (n && n.u) n.clip = n.u.act.af_idle_r || n.clip; }, say: L(...G.LN('sz16.18')) },
          { fn: () => { fx(m.C.fr, 'dark_wave', 60); bGone(m, 'fr'); }, say: L(...G.LN('sz16.19')) },
          { fn: () => { fx(C.ly, 'stone_crack', 40); fx(C.ly, 'holy_glint', 40); pose(C.ly, 'awaken'); }, say: L(nar('（蒼真用盤古斧劈開鎖鏈。黎鳶倒下來，' + (xueHere() ? '小雪' : '白丸') + '接住她。）'),
            黎('（抓著' + (xueHere() ? '小雪' : '白丸') + '，發抖）……他每天……都會來拿一點我的血。'), ...G.LN('sz16.20')) }],
        done: () => { flag('sz16_fenrir'); F().sz_seal = 1; G.SAVE.markDirty(); } }),
      fn('SZ37', '高原封印地：代價', { near: null, cast: NORNS(1100).concat([{ k: 'ly', u: U_LY, name: '黎鳶', at: [760, 600], face: 1 }, LIa([620, 660]), standIn('nw', 'nuwa', '女媧', [900, 580], -1), standIn('fx', 'fuxi', '伏羲', [980, 600], -1)]),
        beats: C => [{ say: L(...G.LN('sz16.21')) },
          { say: L(...G.LN('sz16.22'), X('（臉色發白）……最重要的那一段……'),
            ...G.LN('sz16.23'), X('（抱住她）……她忘了。可是她還會唱那首歌。'), X('她跟我們說，「如果你們找到一個我應該記得的人，帶她回來。」'), nar('（黎鳶把臉埋在' + (xueHere() ? '小雪' : '白丸') + '身上，哭得說不出話。）')) },
          { say: L(...G.LN('sz16.24'),
            X('蒼真！不行——！'), ...G.LN('sz16.25')) },
          { fn: () => npcGo(C.li, 836, 560), wait: 5 }, { until: () => !C.li.march, late: () => 0, wait: 240 },
          { say: L(...G.LN('sz16.26')) },
          { fn: () => { for (let i = 0; i < 5; i++) fx({ x: 836 + Math.cos(i * 1.256) * 110, y: 560 + Math.sin(i * 1.256) * 40, face: 1 }, 'holy_glint', 60); fx(C.li, 'holy_burst', 60); G.SC.shake = 8; F().sz16_price = 1; G.SAVE.markDirty(); }, wait: 40 },
          { fn: () => faceTo(C.li, G.H), say: L(...G.LN('sz16.27'), nar('（李長歌的身體晃了一下。他扶著劍，慢慢站直。他看著四周。看著蒼真、' + (xueHere() ? '小雪' : '白丸') + '、黎鳶、女媧、伏羲、三女神。）'),
            ...G.LN('sz16.28'), X('（摀住嘴）'), ...G.LN('sz16.29')) }],
        done: () => flag('sz16_price') }),
      fn('SZ37', '高原封印地・夜：代價', { near: null, cast: [{ k: 'ly', u: U_LY, name: '黎鳶', at: [860, 580], face: -1 }, LIa([1200, 560])],
        beats: C => [{ say: L(...G.LN('sz16.30')) },
          { say: L(() => xueHere() ? G.LN('sz16.32')
              : G.LN('sz16.33'),
            P('shiro', '那個喝酒的，身上的味道沒有變。……忘了，味道也不會變。'), P('kuzuha', '洛千機……他替黎鳶扛布包的時候，是真的在笑。我看得出來。……所以更難過。'), P('ibaraki', '（一拳打在石頭上）……我收回之前說的。最會騙人的，不是笑的人。是真心笑的人。'),
            P('hayate', '高原的風，在哭。……不，是我在哭。風只是吹過去而已。'), P('shion', '最重要的那一段過去……我的，是娘唱歌的聲音。我不要忘。'), P('yorimitsu', '自願付出的代價，最重。……此人，真乃俠也。'),
            P('enno', '前鬼說他要把李長歌忘掉的事，全部寫下來。後鬼說他不會寫字。……我教他。'), P('takemikazuchi', '雷雲散了。……可是更遠的地方，有東西在醒。'),
            ...G.LN('sz16.31')) }],
        done: () => { flag('sz_heart_16'); G.UI.toast('任務更新：香格里拉' + (F().wr_done ? '' : '（天京那邊還有事——昭寧公主的信）')); } })] });

  /* ======================= 第十七段　香格里拉（台詞稿 2026-12-16_0840_SZ_CH17_SHANGRILA_SCRIPT_v1） ======================= */
  /* 各國的神用既有人物站位（who）；守堡的神兵沒有圖 → 光點；前夜「一個一個去說話」先做成一段連續的城中漫步 */
  const 須 = t => say('susanoo', t), 伊 = t => say('izanami', t), 姜2 = t => say('jiang_zhi', t);
  const GODS2 = () => [standIn('nw', 'nuwa', '女媧', [820, 580], -1), standIn('fx', 'fuxi', '伏羲', [940, 570], -1)];
  Q.add({ id: 'sz17', ch: 17, main: true, after: 'sz16', title: '香格里拉', desc: '高原的盡頭，雲海裡有一座白色的城。各地的人和神，都會往那裡去。', reward: { exp: 4800, gold: 3000 },
    steps: [
      { t: 'fn', map: 'SZ38', text: '香格里拉：先替天京解決大陣', aim: () => (F().wr_done ? null : Q.via('wr')), run: (q, done) => { if (F().wr_done) { G.STORY.later(10, done); return; } G.UI.toast('天京那邊還有事——先去天京，看看昭寧公主的信'); } },
      fn('SZ38', '香格里拉：雲上的城', { near: null, cast: GODS2().concat([{ k: 'gd', u: 'n_sz_divine_guard', name: '守堡的神兵', at: [1100, 560], face: -1 }, { k: 'ly', u: U_LY, name: '黎鳶', at: [640, 640], face: 1 }, KG([520, 620], 1), LIa([720, 660])]),
        beats: (C, m) => [{ say: L({ do: () => { if (G.SZFX) G.SZFX.cue('cloudCity'); } }, ...G.LN('sz17.1'), P('hayate', '……城門外面，風是往下吹的。很深很深的下面。')) },
          { fn: () => { kgClip(m, 'walk'); npcGo(m.C.kg, 900, 600); }, wait: 30 }, { fn: () => { kgClip(m, 'wobble'); G.SC.shake = 3; }, say: L(...G.LN('sz17.2')) }],
        done: () => flag('sz17_arrive') }),
      fn('SZ38', '香格里拉城頭：灰色的羽毛', { near: null, cast: [{ k: 'at', who: '雅典娜', from: [1500, 560], at: [1000, 600], face: -1 }],
        beats: () => [{ fn: () => fx({ x: G.H.x, y: G.H.y - 60, face: 1 }, 'wing_gust', 40), say: L(...G.LN('sz17.3'),
            { do: () => { if (G.SZFX) G.SZFX.cue('goldCloud'); } }, ...G.LN('sz17.4'), X('……一個人？'), ...G.LN('sz17.5')) }],
        done: () => flag('sz17_athena') }),
      fn('SZ38', '香格里拉城門：兩個眾神之父', { near: null, cast: [{ k: 'od', who: '奧丁', from: [200, 600], at: [760, 600], face: 1 }, { k: 'fr', who: '芙蕾雅', from: [150, 630], at: [660, 630], face: 1 }, { k: 'at', who: '雅典娜', at: [1150, 610], face: -1 }],
        beats: (C, m) => [{ say: L(...G.LN('sz17.6'),
            芙('（跟在後面，對' + (xueHere() ? '小雪' : '白丸') + '微笑）' + (xueHere() ? '小雪' : '白丸') + '，好久不見。……這次也有飯糰嗎？'), X('（臉紅）……有、有！')) },
          { fn: () => { fx({ x: 1000, y: 600, face: -1 }, 'lightning_strike', 50); G.SC.shake = 10; }, wait: 20 },
          { fn: () => { const o = Q.stand({ who: '宙斯' }, 1000, 600, m); if (o) { o.face = -1; m.C.zs = o; } }, wait: 20 },
          { say: L(...G.LN('sz17.7'),
            P('takemikazuchi', '（小聲）……雷神之間，不需要多說。可是眾神之父之間，好像需要。'), ...G.LN('sz17.8')) }],
        done: () => flag('sz17_fathers') }),
      fn('SZ38', '香格里拉城頭・黃昏：沒忘記的約定', { near: null, cast: [{ k: 'ly', u: U_LY, name: '黎鳶', at: [640, 640], face: 1 }],
        beats: (C, m) => [{ say: L(...G.LN('sz17.9'), X('……八咫烏！'), ...G.LN('sz17.10')) },
          { fn: () => { fx({ x: 960, y: 600, face: -1 }, 'whirlwind', 50); const a = Q.stand({ who: '須佐之男' }, 960, 600, m), b = Q.stand({ who: '伊邪那美' }, 1100, 590, m); if (a) { a.face = -1; m.C.su2 = a; } if (b) { b.face = -1; m.C.iz = b; } }, wait: 25 },
          { say: L(須('（看著蒼真，又看著' + (xueHere() ? '小雪' : '白丸') + '）……信，收到了。'), ...G.LN('sz17.11'), X('怎麼會忘。'),
            ...G.LN('sz17.12'), P('shiro', '（小聲）……黃泉的女王，在笑。'),
            ...G.LN('sz17.13')) }],
        done: () => flag('sz17_susanoo') }),
      fn('SZ38', '香格里拉城門前：人間的人', { near: null, cast: [{ k: 'zn', u: U_ZN, name: '昭寧公主', from: [100, 640], at: [700, 630], face: 1 }, { k: 'pw', u: U_PEI, name: '裴文正', from: [60, 660], at: [560, 650], face: 1 },
          { k: 'ql', u: U_QL, name: '禽小鈴', from: [1600, 620], at: [1100, 620], face: -1 }, { k: 'ms', u: 'n_sz_moshou', name: '墨守', from: [1650, 650], at: [1220, 640], face: -1 }, { k: 'ly', u: U_LY, name: '黎鳶', at: [880, 600], face: 1 }],
        beats: (C, m) => [{ say: L(...G.LN('sz17.14'), X('神。很多國家的神。'), ...G.LN('sz17.15')) },
          { say: L(nar(F().mo_chief === 'break' ? '（喀啦、喀啦。山路另一邊，二十多具青銅衛士走上來。）' : '（喀啦、喀啦。山路另一邊，一排青銅衛士走上來——一長排，看不到尾巴。）'), ...G.LN('sz17.16')) },
          { fn: () => { if (F().sz_pill === 'jiang') HW().add(U_JZ, 200, 640, '姜芷', {}).then(o => { if (!o) return; o.sz = 1; m.C.jz = o; m.ns.push(o); npcGo(o, 780, 640); });
              if (F().sz_tugang === 'spare') HW().add(U_TG, 150, 600, '屠剛', {}).then(o => { if (!o) return; o.sz = 1; m.C.tg = o; m.ns.push(o); npcGo(o, 640, 600); }); }, wait: 60 },
          { say: L(() => F().sz_pill !== 'jiang' ? null : G.LN('sz17.17'),
            () => F().sz_tugang !== 'spare' ? null : G.LN('sz17.18'),
            X('（念）「拒馬關的兵走不開，要守住西北的門。可是每一個兵都在城牆上，往東邊行了一個軍禮。——蒙驍」'), () => F().sz_tugang === 'kill' ? X('「另外，公主派來的官兵，我讓他們一起去了。守，就要守在最前面。」')() : null) }],
        done: () => flag('sz17_allies') }),
      fn('SZ38', '香格里拉：軍議', { near: null, cast: GODS2().concat([{ k: 'od', who: '奧丁', at: [620, 600], face: 1 }, { k: 'at', who: '雅典娜', at: [1080, 600], face: -1 }, { k: 'zn', u: U_ZN, name: '昭寧公主', at: [700, 650], face: 1 }, { k: 'ms', u: 'n_sz_moshou', name: '墨守', at: [1180, 640], face: -1 }]),
        beats: () => [{ say: L(...G.LN('sz17.19'), () => F().sz_tugang === 'spare' ? 屠2('南邊算我一個。……欠的債，總要找地方還。') : null,
            ...G.LN('sz17.20'), () => F().mo_vow ? 守2('墨家的衛士，排在結界前面。爬過三條路的東西，一隻都不准碰到光。') : null,
            () => F().mo_vow ? 鈴('我站在衛士肩膀上射！高的地方看得比較清楚！') : 鈴('我在結界前面射！木鳶飛得比較遠！'), ...G.LN('sz17.21'),
            () => F().sz_pill === 'jiang' ? 姜2('我在結界裡面。撐不住的人，就退回來。我會把你們叫回來。') : null, ...G.LN('sz17.22')) }] }),
      /* 城裡自由走動，想找誰就找誰；不想說話，直接走上城頭 */
      { t: 'fn', map: 'SZ38', text: '香格里拉・前夜：在城裡走走，或走上城頭', run: (q, done) => SCN(q, done, S => { let n = 0; F().sz17_alone = 0; S.sky({ night: 1 }); const W = [
            ['奧丁', 300, 560, () => S.pet('n_gd_odin', 300, 560, 1.1, { face: 1 }), G.LN('sz17.23')],
            ['芙蕾雅', 380, 580, () => S.pet('n_gd_freyja', 380, 580, 1.05, { face: -1 }), G.LN('sz17.24')],
            ['兀兒德', 200, 700, () => S.star('兀兒德', 200, 700, { face: 1 }), G.LN('sz17.25')],
            ['薇兒丹蒂', 280, 720, () => S.star('薇兒丹蒂', 280, 720, { face: 1 }), G.LN('sz17.26')],
            ['詩蔻蒂', 360, 706, () => S.star('詩蔻蒂', 360, 706, { face: -1 }), G.LN('sz17.27')],
            ['阿斯蒙德', 480, 640, () => S.pet('n_gd_asmund_ein', 480, 640, 1.05, { face: 1 }), G.LN('sz17.28')],
            ['宙斯', 1500, 560, () => S.star('宙斯', 1500, 560, { face: -1 }), G.LN('sz17.29')],
            ['雅典娜', 1420, 580, () => S.star('雅典娜', 1420, 580, { face: -1 }), G.LN('sz17.30')],
            ['須佐之男', 700, 560, () => S.star('須佐之男', 700, 560, { face: 1 }), G.LN('sz17.31')],
            ['伊邪那美', 790, 570, () => S.star('伊邪那美', 790, 570, { face: -1 }), G.LN('sz17.32')],
            ['女媧', 960, 780, () => S.pet('n_sz_nuwa', 960, 780, 1, { face: 1 }), G.LN('sz17.33')],
            ['伏羲', 1040, 790, () => S.pet('n_sz_fuxi', 1040, 790, 1, { face: -1 }), G.LN('sz17.34')],
            ['壺公', 1180, 640, () => S.pet('n_sz_hugong', 1180, 640, 0.95, { face: 1 }), G.LN('sz17.35')],
            ['禽小鈴', 1240, 646, () => S.pet('n_sz_qin_xiaoling', 1240, 646, 0.92, { face: -1 }), G.LN('sz17.36')],
            ['昭寧公主', 600, 780, () => S.pet('n_sz_zhaoning', 600, 780, 0.95, { face: 1 }), G.LN('sz17.37')],
            ['李長歌', 760, 700, () => S.pet('n_sz_li_changge', 760, 700, 1, { face: -1 }), G.LN('sz17.38')]];
          for (const [nm] of W) S.here(nm); S.prop(OB2('camp_no_pyre'), 420, 660, { wk: 0.8 }); S.prop(OB2('obj_stone_lantern_on'), 1330, 600, { wk: 1.1 }); S.prop(OB2('obj_lantern_pole_on'), 860, 610, { wk: 0.4 }); S.prop(OB2('obj_lantern_pole_on'), 1100, 600, { wk: 0.4 }); for (const [x, y, r] of [[420, 620, 3.4], [860, 500, 2.8], [1100, 490, 2.8], [1330, 560, 2.4]]) S.lamp([x, y], r, 0.6);
          S.every(() => { if (S.t % 9 === 0) S.fx('fx_foeorb', 'fire', { x: 420, y: 640, size: HK9(660) * 0.9, by: 'h', tpf: 5, add: 1, a: 0.8 }); });
          S.say(G.LN('sz17.39'), () => { W.forEach(([nm, x, y, mk, L], i) => { mk(); S.pt('p' + i, x, y + 8, nm, () => S.say(L, () => { S.rm('p' + i); n++; }), { obj: null, free: 1, kind: 'talk' }); }); S.pt('up', 900, 500, '走上城頭', () => { S.rm('up'); F().sz17_alone = n ? 0 : 1; S.end(); }, { obj: null, free: 1 }); }); }) },
      fn('SZ38', '香格里拉城頭：明天見', { near: null, cast: [{ k: 'ly', u: U_LY, name: '黎鳶', at: [900, 580], face: -1 }],
        beats: C => [{ fn: () => { G.MAPFX && G.MAPFX.go('n'); }, say: L(...G.LN('sz17.40'), () => F().sz17_alone ? 黎('……你也睡不著？') : null, ...G.LN('sz17.41')) }],
        done: () => { flag('sz17_done'); G.UI.toast('任務更新：地淵戰場'); } })] });

  /* ======================= 第十八段　地淵戰場（台詞稿 2026-12-16_0850_SZ_CH18_ABYSSFIELD_SCRIPT_v1） ======================= */
  /* 守結界 30 波：用兩岸城攻防的波次導演（HW.startFight2，結界＝守護目標、有耐久）。每 2～3 波一段（打完立刻存檔，比稿上的每 10 波更細，失敗只重來這一段）。
   * 第 10／20／30 波的頭目照稿上的順序一個一個打（頭目戰一次只能一隻：洛基＋蘇爾特改成先後上場）；分身槍客沒有敵人圖 → 洛千機的站位圖，打倒洛基時一起化成紅霧 */
  (function ids6() { const ID = G.ID; if (!ID || !ID.CH) return G.WAIT(ids6, 60); ID.CH.sz_surtr_abyss = { id: 'sz_surtr_abyss', n: '蘇爾特', bust: 'gd_surtr_abyss', names: [] }; })();
  const GUARD = { x: 40, y: 620, r: 150, name: '女媧伏羲的結界' }, FROM = [[975, 540], [880, 580], [1080, 580], [1200, 620]];
  const WT = w => w < 10 ? ['sz_titan_fist', 'gd_frost_giant', 'sz_abyss_crawler'] : w < 20 ? ['sz_titan_fist', 'sz_titan_shield', 'gd_fire_giant', 'sz_abyss_crawler'] : ['sz_titan_shield', 'sz_titan_sling', 'gd_fire_giant', 'gd_frost_giant', 'sz_abyss_crawler'];
  /* r3.773.0：最終戰　女媧、伏羲站在結界兩側維持結界（barrier 動作，圖到了才有） */
  const GODN = []; K.LOCKS.push(() => { GODN.length = 0; });
  const godsUp = () => { if (GODN.length) return; for (const [u, nm, x, y] of [['n_sz_nuwa', '女媧', 120, 560], ['n_sz_fuxi', '伏羲', 120, 700]]) HW().add(u, x, y, nm, {}).then(n => { if (!n) return; if (SC.id !== 'SZ39') { AMB().remove(n); return; } n.sz = 1; n.hold = true; n.face = 1; hold(n, 'barrier'); GODN.push(n); }); };
  /* r3.801.0：守結界改由 363（G.SZDEF）：敵人 12～30 隻分批、ABCD 四區輪流出現、盟友上場（有血量、沒血退回結界、過兩段才回來）；CI＝第幾段（退場計算用） */
  const CI = { 1: 1, 4: 2, 6: 3, 8: 4, 11: 5, 14: 6, 16: 7, 18: 8, 21: 9, 24: 10, 26: 11, 28: 12 };
  const waveChunk = (a, b, after) => ({ t: 'fn', map: 'SZ39', text: '地淵戰場：守住結界', run: (q, done) => { const HWo = G.HW; if (!HWo || !HWo.startFight2) { done(); return; }
      const go = () => { if (SC.id !== 'SZ39') return; const DF = G.SZDEF, waves = DF ? DF.waves(a, b, WT) : (() => { const o = []; for (let w = a; w <= b; w++) o.push({ t: WT(w), n: 4 + Math.floor(w / 4), lv: Math.floor(w / 6) }); return o; })();
        godsUp();
        HWo.startFight2({ map: 'SZ39', title: '守住結界', label: '第', from: FROM, guard: Object.assign({}, GUARD), waves,
          onWin: () => { const L2 = after && after(); if (L2 && L2.length) G.DLG.start(L(...L2)(), () => G.STORY.later(20, done)); else G.STORY.later(20, done); },
          onFail: () => G.DLG.start(L({ do: () => { if (G.SZFX) G.SZFX.cue('shieldHole'); } }, ...G.LN('351_sz_story2.12'))(), () => G.STORY.later(40, go)) }); sup(); if (G.SZDEF) G.SZDEF.begin(HWo.fight, CI[a] || 1); };
      /* 盟友的回響：〔給金丹〕姜芷每 20 秒補主角與結界一成；墨家衛士守兩側（不拆＝每 10 秒補結界 2、拆＝1） */
      const sup = () => { let k = 0; const w = () => { const f = HWo.fight; if (!f || f.map !== 'SZ39' || SC.id !== 'SZ39') return; if (G.DLG.active()) { G.STORY.later(30, w); return; } k++;
          if (F().mo_vow && k % 10 === 0) f.dur = Math.min(100, f.dur + (F().mo_chief === 'break' ? 1 : 2));
          if (F().sz_pill === 'jiang' && k % 20 === 0) { f.dur = Math.min(100, f.dur + 10); G.H.hp = Math.min(G.H.hpMax, G.H.hp + Math.round(G.H.hpMax * 0.1)); fx(G.H, 'shrine_heal', 40); G.UI.toast('姜芷：——回來！'); }
          if (k % 8 === 0) { f.dur = Math.min(100, f.dur + 1); for (const n of GODN) fx({ x: n.x, y: n.y - 60, face: 1 }, 'holy_glint', 30); }   /* r3.773.0：女媧、伏羲在結界旁施術，每 8 秒補結界 1 */
          G.STORY.later(60, w); }; G.STORY.later(60, w); };
      go(); } });
  const pill2 = () => F().sz_pill === 'jiang';
  /* r3.773.0：頭目機制
   * 克洛諾斯（剩 70% 以下）：每 20 秒日晷停住時間——先亮三個金線圈 3 秒，停住那一刻站在圈外的人定住 2.5 秒（三女神的線護住的人才能動）
   * 蘇爾特：每 18 秒舉起火劍 6 秒（攻擊 +40%）；身上帶著「蘇爾特的斷劍」時，火劍期間打中他 3 下，斷劍發光、火熄 5 秒（攻擊變回來）
   * 混沌：看不清——畫面變暗，只有主角身邊一圈看得見；每 15 秒昭寧舉燈，亮圈變大 4 秒 */
  (function bossMech() { const KR = { n: 0, ph: 0, pts: [] }, SR = { t: 0, on: 0, hits: 0, out: 0, hp: 0, a0: 0 }, HD = { t: 0, big: 0 };
    setInterval(() => { try { const B = G.BOSS, enc = B && B.enc, H2 = G.H; if (!enc || enc.done || (G.DLG && G.DLG.active())) return; const e = enc.units[0]; if (!e || e.st === 'dead') return; const k2 = G.HERO_H * SC.depth(H2.y);
      if (enc.id === 'sz_kronos' && SC.id === 'SZ39' && e.hp <= e.hpMax * 0.7) { KR.n++;
        if (KR.ph === 0 && KR.n >= 40) { KR.ph = 1; KR.n = 0; KR.pts = [[H2.x - 160, H2.y], [H2.x + 170, H2.y + 30], [H2.x + 10, H2.y - 50]].map(([x, y]) => (SC.snap && SC.snap(x, y, 'walk', 200)) || [x, y]);
          for (const [x, y] of KR.pts) { if (B.api && B.api.circle) B.api.circle(x, y, k2 * 0.9, 180, '255,236,170').safe = 1;   /* r3.802.0：安全圈（原本顏色不在 221 的安全色裡 → 被畫成紅色） */ fx({ x, y, face: 1 }, 'holy_glint', 40); } G.UI.toast('日晷亮了——站進三女神的金線圈裡！'); }
        else if (KR.ph === 1 && KR.n >= 6) { KR.ph = 0; KR.n = 0; const safe = KR.pts.some(([x, y]) => Math.hypot(H2.x - x, (H2.y - y) * 1.8) < k2 * 0.9 + 16);
          G.SC.shake = 6; fx({ x: e.x, y: e.y - 80, face: 1 }, 'dark_wave', 40); if (!safe) { H2._stn = Math.max(H2._stn || 0, 150); G.UI.toast('時間停住了——動不了！'); } else G.UI.toast('金線護住了你——還能動！'); } }
      else if (enc.id !== 'sz_kronos') { KR.n = 0; KR.ph = 0; }
      if (enc.id === 'sz_ab_surtr') { SR.t++; if (!SR.a0) SR.a0 = e.atk;
        if (!SR.on && SR.t >= 36) { SR.on = 1; SR.t = 0; SR.hits = 0; SR.hp = e.hp; e.atk = Math.round(SR.a0 * 1.4); fx(e, 'fire_burst', 40); G.UI.toast(F().szm_north ? '蘇爾特舉起火劍——打中他 3 下，斷劍會發光！' : '蘇爾特舉起火劍——退開！'); }
        else if (SR.on === 1) { if (e.hp < SR.hp) { SR.hits++; SR.hp = e.hp; } if (SR.t % 2 === 0) fx({ x: e.x, y: e.y - 40, face: 1 }, 'fire_burst', 25);
          if (F().szm_north && SR.hits >= 3) { SR.on = 2; SR.t = 0; e.atk = SR.a0; fx({ x: H2.x, y: H2.y - 70, face: 1 }, 'holy_glint', 40); G.UI.banner('斷劍發光了', '蘇爾特的火熄了 5 秒'); }
          else if (SR.t >= 12) { SR.on = 0; SR.t = 0; e.atk = SR.a0; } }
        else if (SR.on === 2 && SR.t >= 10) { SR.on = 0; SR.t = 0; } }
      else { SR.t = 0; SR.on = 0; SR.a0 = 0; }
      if (enc.id === 'sz_hundun' && SC.id === 'SZ43') { HD.t++; if (HD.t % 30 === 0) { HD.big = 8; G.UI.toast('昭寧舉起燈——看得到了！'); fx({ x: H2.x, y: H2.y - 80, face: 1 }, 'holy_glint', 40); } if (HD.big > 0) HD.big--; HD.on = 1; } else HD.on = 0;
    } catch (x) {} }, 500);
    (function dk() { const d0 = G.drawFx; if (!d0) return G.WAIT(dk, 80); G.drawFx = function () { const r = d0.apply(this, arguments); try { const enc = G.BOSS && G.BOSS.enc; if (!HD.on || !enc || enc.done || enc.id !== 'sz_hundun') return r;
        const c = G.ctx, H2 = G.H, k2 = G.HERO_H * SC.depth(H2.y), R0 = k2 * (HD.big > 0 ? 3.4 : 1.6), R1 = R0 * 1.6, g = c.createRadialGradient(H2.x, H2.y - k2 * 0.5, R0, H2.x, H2.y - k2 * 0.5, R1);
        g.addColorStop(0, 'rgba(6,4,10,0)'); g.addColorStop(1, 'rgba(6,4,10,0.86)'); c.save(); c.fillStyle = g; c.fillRect(-400, -400, 2600, 1800); c.restore(); } catch (x) {} return r; }; })();
     })();
  Q.add({ id: 'sz18', ch: 17, main: true, after: 'sz17', title: '地淵戰場', desc: '城門外的雲海底下，是地淵。守住女媧伏羲的結界，三十波。', reward: { exp: 12000, gold: 8000 },
    steps: [
      fn('SZ39', '地淵戰場：結界張開', { near: null, cast: [standIn('nw', 'nuwa', '女媧', [260, 640], 1), standIn('fx', 'fuxi', '伏羲', [180, 660], 1), { k: 'od', who: '奧丁', at: [520, 620] }, { k: 'zn', u: U_ZN, name: '昭寧公主', at: [380, 700], face: 1 }],
        beats: (C, m) => [{ say: L(...G.LN('sz18.1'), { do: () => { if (G.SZFX) G.SZFX.cue('barrierUp'); } }, ...G.LN('sz18.2')) },
          { fn: () => { bStand(m, 'lk', 'b_sz_ab_loki', 'al_idle', '洛基', 1080, 540, -1, 1.0); }, wait: 10 }, { until: () => m.C.lk && m.C.lk.u, late: () => 0, wait: 300 },
          { say: L(...G.LN('sz18.3'), () => F().mo_vow ? 守2('衛士，往前。……守。') : null) }, { fn: () => bGone(m, 'lk'), wait: 2 }],
        done: () => flag('sz18_start') }),
      waveChunk(1, 3, () => [...G.LN('sz18.4'), pill2() ? 姜2('倒下的，往後退！我在這裡！') : null]),
      waveChunk(4, 5, () => [{ do: () => { if (G.SZFX) G.SZFX.cue('barrierCrack'); } }, ...G.LN('sz18.5')]),
      waveChunk(6, 7, () => G.LN('sz18.6')),
      waveChunk(8, 9, () => [P('hayate', '……風停了。接下來的，不一樣。'), X('蒼真——門那邊！')]),
      fn('SZ39', '地淵戰場・火之劍', { near: null, cast: [{ k: 'fy', who: '芙蕾雅', at: [560, 640] }, { k: 'od', who: '奧丁', at: [460, 620] }],
        beats: (C, m) => [{ fn: () => { fx({ x: 975, y: 560, face: -1 }, 'fire_burst', 60); G.SC.shake = 10; bStand(m, 'sr', 'b_sz_ab_surtr', 'as_idle', '蘇爾特', 1000, 600, -1, 1.7); bStand(m, 'lk', 'b_sz_ab_loki', 'al_idle', '洛基', 1150, 620, -1, 1.0); }, wait: 10 },
          { until: () => m.C.sr && m.C.sr.u && m.C.lk && m.C.lk.u, late: () => 0, wait: 300 },
          { say: L(...G.LN('sz18.7')) },
          { fn: () => { bGone(m, 'sr'); bGone(m, 'lk'); }, wait: 2 }] }),
      bossStep('SZ39', 'sz_ab_surtr', '地淵戰場・打倒蘇爾特', [1000, 620]),
      bossStep('SZ39', 'sz_ab_loki', '地淵戰場・打倒洛基', [1000, 620]),
      fn('SZ39', '地淵戰場・還有兩次', { near: null, cast: [],
        beats: (C, m) => [{ fn: () => { bStand(m, 'sr', 'b_sz_ab_surtr', 'as_idle', '蘇爾特', 1000, 600, -1, 1.7); bStand(m, 'lk', 'b_sz_ab_loki', 'al_idle', '洛基', 1150, 620, -1, 1.0); }, wait: 5 }, { until: () => m.C.sr && m.C.sr.u, late: () => 0, wait: 300 },
          { say: L(...G.LN('sz18.8')) },
          { fn: () => { fx(m.C.sr, 'fire_burst', 40); bGone(m, 'sr'); bGone(m, 'lk'); }, wait: 10 }],
        done: () => flag('sz18_w10') }),
      waveChunk(11, 13, () => G.LN('sz18.9')),
      waveChunk(14, 15, () => [{ do: () => { if (G.SZFX) G.SZFX.cue('shieldRock'); } }, ...G.LN('sz18.10'),
        pill2() ? 姜2('（跑到女媧身後，雙手按在她背上）——回來！') : X('（跪在結界邊，雙手合十）……拜託，撐住。')()]),
      waveChunk(16, 17, () => [F().sz_tugang === 'spare' ? 屠2('（大刀砍翻一個冰巨人）……還債的！往前！') : null, ...G.LN('sz18.11')]),
      waveChunk(18, 19, () => G.LN('sz18.12')),
      fn('SZ39', '地淵戰場・空的笑', { near: null, cast: [{ k: 'c1', u: U_LUO, name: '分身槍客', at: [900, 620], face: -1 }, { k: 'c2', u: U_LUO, name: '分身槍客', at: [1000, 600], face: -1 }, { k: 'c3', u: U_LUO, name: '分身槍客', at: [1100, 640], face: -1 },
          { k: 'ly', u: U_LY, name: '黎鳶', at: [700, 640], face: 1 }, LIa([620, 660])],
        beats: (C, m) => [{ say: L(...G.LN('sz18.13'), X('（摀住嘴）……洛千機……'),
            ...G.LN('sz18.14')) },
          { fn: () => bStand(m, 'lk', 'b_sz_ab_loki', 'al_idle', '洛基', 1200, 600, -1, 1.0), wait: 5 }, { until: () => m.C.lk && m.C.lk.u, late: () => 0, wait: 300 },
          { say: L(...G.LN('sz18.15')) },
          { fn: () => bGone(m, 'lk'), wait: 2 }] }),
      bossStep('SZ39', 'sz_ab_surtr', '地淵戰場・打倒蘇爾特', [1000, 620]),
      bossStep('SZ39', 'sz_ab_loki', '地淵戰場・打倒洛基', [1000, 620]),
      fn('SZ39', '地淵戰場・三束紅纓', { near: null, cast: [{ k: 'c1', u: U_LUO, name: '分身槍客', at: [900, 620], face: -1 }, { k: 'c2', u: U_LUO, name: '分身槍客', at: [1000, 600], face: -1 }, { k: 'c3', u: U_LUO, name: '分身槍客', at: [1100, 640], face: -1 }],
        beats: (C, m) => [{ fn: () => { for (const k of ['c1', 'c2', 'c3']) { const n = C[k]; if (n) { fx(n, 'blood_burst', 40); fx(n, 'leaf_smoke', 40); AMB().remove(n); delete m.C[k]; } } bStand(m, 'lk', 'b_sz_ab_loki', 'al_idle', '洛基', 1150, 620, -1, 1.0); }, wait: 20 },
          { until: () => m.C.lk && m.C.lk.u, late: () => 0, wait: 300 },
          { say: L(...G.LN('sz18.16')) }, { fn: () => { fx(m.C.lk, 'dark_wave', 40); bGone(m, 'lk'); }, wait: 5 }],
        done: () => flag('sz18_w20') }),
      waveChunk(21, 23, () => G.LN('sz18.17')),
      waveChunk(24, 25, () => [{ do: () => { if (G.SZFX) G.SZFX.cue('shieldDark'); } }, ...G.LN('sz18.18'), { do: () => { if (G.SZFX) G.SZFX.cue('potYokai'); } }, ...G.LN('sz18.19')]),
      waveChunk(26, 27, () => G.LN('sz18.20')),
      waveChunk(28, 29, () => G.LN('sz18.21')),
      fn('SZ39', '地淵戰場・芬里爾', { near: null, cast: [{ k: 'od', who: '奧丁', at: [620, 620] }],
        beats: (C, m) => [{ fn: () => bStand(m, 'fr', 'b_sz_ab_fenrir', 'af_idle', '芬里爾', 1000, 620, -1, 1.6), wait: 5 }, { until: () => m.C.fr && m.C.fr.u, late: () => 0, wait: 300 },
          { say: L(...G.LN('sz18.22')) }, { fn: () => bGone(m, 'fr'), wait: 2 }] }),
      bossStep('SZ39', 'sz_ab_fenrir', '地淵戰場・打倒芬里爾', [1000, 620]),
      fn('SZ39', '地淵戰場・赫爾', { near: null, cast: [{ k: 'od', who: '奧丁', at: [620, 620] }, { k: 'ly', u: U_LY, name: '黎鳶', at: [760, 640], face: 1 }, { k: 'iz', who: '伊邪那美', at: [860, 600] }],
        beats: (C, m) => [{ say: L(...G.LN('sz18.23')) },
          { fn: () => bStand(m, 'hl', 'b_gd_hel', 'hel_idle', '赫爾', 1050, 600, -1, 1.1), wait: 5 }, { until: () => m.C.hl && m.C.hl.u, late: () => 0, wait: 300 },
          { say: L(...G.LN('sz18.24')) }, { fn: () => bGone(m, 'hl'), wait: 2 }] }),
      /* 赫爾：北歐外傳的頭目戰綁著冥界王座的階段（只在她的地圖能走完）→ 這裡改成她召出的冥界亡者一波，赫爾站在霧裡看 */
      { t: 'fn', map: 'SZ39', text: '地淵戰場・擋下赫爾召出的冥界亡者', run: (q, done) => { const HWo = G.HW; if (!HWo || !HWo.startFight2) { done(); return; } const m = { C: {}, sts: [] };
          bStand(m, 'hl', 'b_gd_hel', 'hel_throne_cast', '赫爾', 1150, 560, -1, 1.1);
          const Z = G.SZDEF ? G.SZDEF.ZONES : null, go = () => { HWo.startFight2({ map: 'SZ39', title: '赫爾的冥界', label: '第', from: FROM, guard: Object.assign({}, GUARD), waves: [{ t: ['sz_abyss_crawler', 'gd_frost_giant'], n: 18, lv: 5, zones: Z ? [Z.A, Z.D] : null, batch: 2, gap: 200 }, { t: ['sz_abyss_crawler', 'gd_frost_giant'], n: 22, lv: 5, zones: Z ? [Z.A, Z.C, Z.D] : null, batch: 3, gap: 200, elite: '冥界的守門犬', eliteT: 'gd_frost_giant', eliteSub: '赫爾的僕從', eliteK: 6 }],   /* r3.801.0：亡者從大門和地裂一起湧上來 */
            onWin: () => { bGone(m, 'hl'); G.STORY.later(20, done); }, onFail: () => G.DLG.start(L({ do: () => { if (G.SZFX) G.SZFX.cue('shieldHole'); } }, ...G.LN('sz18.25'))(), () => G.STORY.later(40, go)) }); if (G.SZDEF) G.SZDEF.begin(HWo.fight, 13); helMech(HWo.fight); };
          /* r3.802.0：赫爾不只召亡者——她在霧裡出手：每 8 秒「亡者之手」（主角腳下三隻手破土，抓到定住 1 秒）；每 14 秒「生死審判」（主角頭上出現生或死，
           *   地面從主角站的位置分成兩邊，左＝生、右＝死；跟印記不同的那一邊亮紅，2 秒後重擊）。圖用外傳赫爾的特效（hel_fx_*） */
          const helMech = f => { let t = 0; const Hh = G.H, AT = () => (G.LVS ? G.LVS.atk(SC.def.lv || 150) : 500) * 2.2, AF = (c, o) => { try { G.AFX && G.AFX.play('b_gd_hel', c, o); } catch (x) {} };
            const lp = () => { if (G.HW.fight !== f || SC.id !== 'SZ39') return; if (G.DLG.active()) { G.STORY.later(30, lp); return; } t++; const k = G.HERO_H * SC.depth(Hh.y), Bc = G.BOSS && G.BOSS.api;
              if (t % 8 === 0 && Bc) { const pts = [[Hh.x, Hh.y], [Hh.x + k * 1.2, Hh.y + 20], [Hh.x - k * 1.2, Hh.y - 20]]; for (const q of pts) Bc.circle(q[0], q[1], k * 0.7, 60);
                G.STORY.later(60, () => { let got = 0; for (const q of pts) { AF('hel_fx_dead_hand', { x: q[0], y: q[1], size: k * 1.5, by: 'h', anc: 'b', tpf: 3 }); if (G.BOSS.impactFx) G.BOSS.impactFx(q[0], q[1], 0.6, ['#9ac8e8', '#eef8ff', '#101822']);
                    if (!got && Math.hypot(Hh.x - q[0], (Hh.y - q[1]) * 1.5) < k * 0.7) { got = 1; Hh._stn = Math.max(Hh._stn || 0, 60); G.hurtHero && G.hurtHero(AT() * 0.6, q[0]); } } }); }
              if (t % 14 === 7 && Bc) { const mk = Math.random() < 0.5 ? 'life' : 'death', x0 = Hh.x, bad = mk === 'life' ? 1 : -1;   /* 生＝左邊安全；死＝右邊安全 */
                AF('hel_fx_judgment_' + mk, { x: Hh.x, y: Hh.y - k * 1.55, size: k * 1.1, by: 'h', tpf: 4 }); AF('hel_fx_floor_divide', { x: x0, y: Hh.y, size: k * 4, by: 'w', tpf: 4, layer: 'g' });
                Bc.lane(x0, Hh.y, x0 + bad * k * 9, Hh.y, k * 3, 120);
                G.STORY.later(120, () => { if (G.HW.fight !== f) return; AF('hel_fx_soul', { x: x0 + bad * k * 2.5, y: Hh.y - k * 0.5, size: k * 2.4, by: 'h', tpf: 3 }); SC.shake = Math.max(SC.shake || 0, 8);
                  if ((Hh.x - x0) * bad > 0) { G.hurtHero && G.hurtHero(AT() * 1.4, x0); if (G.knockHero) G.knockHero(x0, Hh.y, 1.2); } }); }
              G.STORY.later(60, lp); }; G.STORY.later(150, lp); };
          go(); } },
      fn('SZ39', '地淵戰場・蘇爾特', { near: null, cast: [{ k: 'ly', u: U_LY, name: '黎鳶', at: [760, 640], face: 1 }, { k: 'iz', who: '伊邪那美', at: [860, 600] }, { k: 'fy', who: '芙蕾雅', at: [880, 660] }],
        beats: (C, m) => [{ fn: () => bStand(m, 'hl', 'b_gd_hel', 'hel_down', '赫爾', 1050, 620, -1, 1.1), wait: 5 }, { until: () => m.C.hl && m.C.hl.u, late: () => 0, wait: 300 },
          { say: L(...G.LN('sz18.26')) },
          { fn: () => { fx(m.C.hl, 'dark_wave', 50); bGone(m, 'hl'); }, say: L(...G.LN('sz18.27')) },
          { fn: () => { fx({ x: 975, y: 560, face: -1 }, 'eruption', 60); G.SC.shake = 12; bStand(m, 'sr', 'b_sz_ab_surtr', 'as_idle', '蘇爾特', 1000, 600, -1, 1.9); }, wait: 10 }, { until: () => m.C.sr && m.C.sr.u, late: () => 0, wait: 300 },
          { say: L(...G.LN('sz18.28'),
            { do: () => { const S = G.SZFX; if (!S) return; const b = S.need('蘇爾特', 'b_sz_ab_surtr', 2.6, 340); S.burst(H.x, H.y - 60, 'fire_burst', 50); if (b) { S.burst(b.x, b.y - 80, 'heat_wave', 60); S.later(10, () => S.burst((H.x + b.x) / 2, H.y - 80, 'fire_wave', 50)); } } }, ...G.LN('sz18.29')) }, { fn: () => bGone(m, 'sr'), wait: 2 }] }),
      bossStep('SZ39', 'sz_ab_surtr', '地淵戰場・打倒蘇爾特', [1000, 620]),
      fn('SZ39', '地淵戰場・洛基', { near: null, cast: [{ k: 'fy', who: '芙蕾雅', at: [620, 620] }, { k: 'od', who: '奧丁', at: [740, 600] }].concat(NORNS(860).slice(0, 3)),
        beats: (C, m) => [{ say: L(...G.LN('sz18.30')) },
          { fn: () => bStand(m, 'lk', 'b_sz_ab_loki', 'al_idle', '洛基', 1220, 600, -1, 1.0), wait: 5 }, { until: () => m.C.lk && m.C.lk.u, late: () => 0, wait: 300 },
          { say: L(...G.LN('sz18.31')) },
          { fn: () => { const n = m.C.lk; for (let i = 0; i < 5; i++) fx({ x: n.x + Math.cos(i * 1.256) * 80, y: n.y - 60 + Math.sin(i * 1.256) * 30, face: 1 }, 'holy_burst', 40); G.SC.shake = 10; }, say: L(...G.LN('sz18.32')) },
          { fn: () => bGone(m, 'lk'), wait: 2 }] }),
      bossLines('SZ39', 'sz_ab_loki', '地淵戰場・打倒洛基', [1000, 620], [[0.5, [() => trustLuo() ? G.LN('sz18.33') : G.LN('sz18.34')]]]),
      fn('SZ39', '地淵戰場：我只要撐到這一刻', { near: null, cast: [standIn('nw', 'nuwa', '女媧', [780, 640], 1), standIn('fx', 'fuxi', '伏羲', [700, 660], 1)],
        beats: (C, m) => [{ fn: () => bStand(m, 'lk', 'b_sz_ab_loki', 'al_down', '洛基', 1000, 560, -1, 1.0), wait: 5 }, { until: () => m.C.lk && m.C.lk.u, late: () => 0, wait: 300 },
          { say: L(...G.LN('sz18.35')) },
          { fn: () => { F().sz_abyss = 1; G.SAVE.markDirty(); G.SC.shake = 16; for (let i = 0; i < 4; i++) fx({ x: 975, y: 520 - i * 40, face: 1 }, 'dark_wave', 70); fx({ x: 260, y: 620, face: 1 }, 'stone_crack', 60); }, wait: 30 },
          { say: L(...G.LN('sz18.36'), { do: () => { if (G.SZFX) G.SZFX.cue('barrierShatter'); } }, ...G.LN('sz18.37')) },
          { fn: () => { fx(m.C.lk, 'dark_wave', 60); bGone(m, 'lk'); }, say: L(...G.LN('sz18.38')) }],
        done: () => { flag('sz18_done'); G.UI.toast('任務更新：無盡深淵・大門'); } })] });

  /* ======================= 第十九段　無盡深淵・大門（台詞稿 2026-12-16_0900_SZ_CH19_ABYSS_SCRIPT_v1 v1.1） ======================= */
  /* 雙泰坦：頭目戰一次一隻 → 許珀里翁、伊阿珀托斯先後上場；克洛諾斯血鎖在 5% 接第五場演出 */
  (function ids7() { const ID = G.ID; if (!ID || !ID.CH) return G.WAIT(ids7, 60); for (const [id, n] of [['sz_kronos', '克洛諾斯'], ['sz_hyperion', '許珀里翁'], ['sz_iapetus', '伊阿珀托斯']]) ID.CH[id] = { id, n, bust: id.slice(3), names: [] }; ID.CH.sz_odin_w = { id: 'sz_odin_w', n: '奧丁', bust: 'gd_odin_wounded', names: [] }; })();
  /* 頭目血量鎖在 thr，接演出；marks＝中途台詞 */
  const lockBoss = (map, id, text, at, thr, marks) => ({ t: 'fn', map, text, run: (q, done) => { const B = G.BOSS; if (!B || !B.DEF[id]) { done(); return; }
      Promise.resolve(B.load(id)).then(() => { if (SC.id !== map) return; let fin = 0, i = 0; const end = () => { if (!fin) { fin = 1; G.STORY.later(10, done); } };
        B.start(id, { x: at[0], y: at[1], lv: lvUp(3), onWin: end });
        const w = () => { const enc = B.enc; if (fin || SC.id !== map || !enc || enc.id !== id || enc.done) return; const e = enc.units[0];
          if (e && i < marks.length && e.hp <= e.hpMax * marks[i][0] && !G.DLG.active()) { G.DLG.start(L(...marks[i][1])()); i++; }
          if (e && e.hp <= e.hpMax * thr) { e.hp = Math.max(e.hp, Math.round(e.hpMax * thr)); e.inv = 999; enc.done = true; enc.winT = 43; try { if (enc.D.finish) enc.D.finish(enc); } catch (x) {} B.tg.length = 0; B.zones.length = 0; B.proj.length = 0; e.st = 'walk'; try { B.api.play(e, 'idle', true); } catch (x) {} return; }
          G.STORY.later(3, w); }; G.STORY.later(30, w); }); } });
  const TITAN = (m, k, u, clip, name, x, y, hk) => bStand(m, k, u, clip, name, x, y, -1, hk || 2.0);
  Q.add({ id: 'sz19', ch: 17, main: true, after: 'sz18', title: '無盡深淵・大門', desc: '門全開了。門裡走出來的，是比神更老的東西。', reward: { exp: 15000, gold: 10000 },
    steps: [
      fn('SZ39', '無盡深淵：門開了', { near: null, cast: [standIn('nw', 'nuwa', '女媧', [600, 640], 1), standIn('fx', 'fuxi', '伏羲', [520, 660], 1), { k: 'zs', who: '宙斯', at: [760, 620] }, { k: 'od', who: '奧丁', at: [680, 600] }, { k: 'at', who: '雅典娜', at: [560, 600] }],
        beats: (C, m) => [{ fn: () => { F().sz_abyss = 1; G.SAVE.markDirty(); }, say: L(...G.LN('sz19.1')) },
          { fn: () => TITAN(m, 'ia', 'b_sz_iapetus', 'ia_idle', '伊阿珀托斯', 1050, 580, 1.4), wait: 5 }, { until: () => m.C.ia && m.C.ia.u, late: () => 0, wait: 300 },
          { say: L(...G.LN('sz19.2')) },
          { fn: () => TITAN(m, 'hy', 'b_sz_hyperion', 'hp_idle', '許珀里翁', 1220, 620, 1.4), wait: 5 }, { until: () => m.C.hy && m.C.hy.u, late: () => 0, wait: 300 },
          { say: L({ do: () => { const S = G.SZFX; if (!S) return; const b = S.need('許珀里翁', 'b_sz_hyperion', 2.8, 320); S.arrive(b ? b.x : H.x + 320, b ? b.y : H.y - 40, { fx: 'holy_burst', h: 2.8, top: 'holy_glint', top2: 'holy_burst' }); } }, ...G.LN('sz19.3')) }],
        done: () => flag('sz19_open') }),
      fn('SZ39', '無盡深淵：苦戰', { near: null, cast: [{ k: 'zs', who: '宙斯', at: [820, 620] }, { k: 'od', who: '奧丁', at: [760, 600] }, { k: 'fy', who: '芙蕾雅', at: [520, 620] }, { k: 'at', who: '雅典娜', at: [460, 600] }],
        beats: (C, m) => [{ fn: () => { TITAN(m, 'ia', 'b_sz_iapetus', 'ia_idle', '伊阿珀托斯', 1050, 580, 1.4); TITAN(m, 'hy', 'b_sz_hyperion', 'hp_idle', '許珀里翁', 1220, 620, 1.4); }, wait: 5 }, { until: () => m.C.ia && m.C.ia.u && m.C.hy && m.C.hy.u, late: () => 0, wait: 300 },
          { fn: () => { const n = m.C.ia; n.clip = n.u.act.ia_skill1; fx({ x: 900, y: 600, face: -1 }, 'bamboo_spikes', 50); G.SC.shake = 8; }, say: L({ do: () => { if (G.SZFX) G.SZFX.cue('iapRock'); } }, ...G.LN('sz19.4')) },
          { fn: () => { const n = m.C.ia; n.clip = n.u.act.ia_hurt; fx(n, 'holy_trail', 40); fx(n, 'stone_crack', 40); }, say: L(...G.LN('sz19.5')) },
          { fn: () => { const n = m.C.ia; n.clip = n.u.act.ia_idle; C.od.x -= 120; fx(C.od, 'drop_dust', 40); G.SC.shake = 8; }, say: L(...G.LN('sz19.6')) },
          { fn: () => { const n = m.C.hy; n.clip = n.u.act.hp_skill1; for (let i = 0; i < 4; i++) fx({ x: 500 + i * 120, y: 560, face: -1 }, 'holy_strike', 40); }, say: L({ do: () => { if (G.SZFX) G.SZFX.cue('hypLance'); } }, ...G.LN('sz19.7')) },
          { fn: () => { const n = m.C.hy; fx(n, 'lightning_strike', 50); n.clip = n.u.act.hp_hurt; G.SC.shake = 10; }, say: L({ do: () => { if (G.SZFX) G.SZFX.cue('zeusBolt'); } }, ...G.LN('sz19.8')) },
          { fn: () => { const n = m.C.hy; n.clip = n.u.act.hp_skill2; fx(C.zs, 'fire_burst', 60); }, say: L(...G.LN('sz19.9')) },
          { fn: () => { const n = m.C.hy; n.clip = n.u.act.hp_idle; TITAN(m, 'kr', 'b_sz_kronos', 'kr_walk', '克洛諾斯', 1100, 520, 1.6); fx({ x: 975, y: 520, face: -1 }, 'dark_wave', 60); }, wait: 10 }, { until: () => m.C.kr && m.C.kr.u, late: () => 0, wait: 300 },
          { fn: () => { const n = m.C.kr; n.clip = n.u.act.kr_idle; }, say: L({ do: () => { const S = G.SZFX; if (!S) return; const b = S.need('克洛諾斯', 'b_sz_kronos', 2.8, 380); S.arrive(b ? b.x : H.x + 320, b ? b.y : H.y - 60, { roar: 1, shake: 14, h: 2.8, top: 'dark_wave', top2: 'holy_burst' }); } }, ...G.LN('sz19.10')) },
          { fn: () => { const n = m.C.kr; fx(n, 'lightning_strike', 50); fx(n, 'holy_trail', 40); n.clip = n.u.act.kr_hurt; G.SC.shake = 12; }, say: L(...G.LN('sz19.11')) },
          { fn: () => { const n = m.C.kr; n.clip = n.u.act.kr_skill3 || n.clip; fx(n, 'holy_burst', 60); }, say: L(...G.LN('sz19.12'), { do: () => { if (G.SZFX) G.SZFX.cue('timeStop'); } }, ...G.LN('sz19.13')) },
          { fn: () => { const n = m.C.kr; n.clip = n.u.act.kr_attack1; G.SC.shake = 14; fx(C.zs, 'kick_impact', 40); fx(C.od, 'kick_impact', 40); C.zs.x = 240; C.od.x = 180; }, wait: 30 },
          { fn: () => { const n = m.C.kr; n.clip = n.u.act.kr_idle; }, say: L({ do: () => { if (G.SZFX) G.SZFX.cue('scythe'); } }, ...G.LN('sz19.14')) },
          { fn: () => { bGone(m, 'ia'); bGone(m, 'hy'); bGone(m, 'kr'); }, wait: 2 }],
        done: () => flag('sz19_gods') }),
      fn('SZ39', '無盡深淵：雙泰坦', { near: null, cast: NORNS(700).concat([LIa([560, 660])]),
        beats: (C, m) => [{ fn: () => { TITAN(m, 'ia', 'b_sz_iapetus', 'ia_idle', '伊阿珀托斯', 1000, 600, 1.4); TITAN(m, 'hy', 'b_sz_hyperion', 'hp_idle', '許珀里翁', 1180, 620, 1.4); }, wait: 5 }, { until: () => m.C.ia && m.C.ia.u, late: () => 0, wait: 300 },
          { say: L(...G.LN('sz19.15'), X('……蒼真。我在這裡。'), ...G.LN('sz19.16')) },
          { fn: () => { bGone(m, 'ia'); bGone(m, 'hy'); }, wait: 2 }, allyFight(m, 'li', U_LI, '李長歌')] }),
      bossStep('SZ39', 'sz_hyperion', '無盡深淵：打倒許珀里翁', [1100, 620]),
      fn('SZ39', '無盡深淵：日輪熄滅', { near: null, cast: [], beats: () => [{ say: L(...G.LN('sz19.17')) }] }),
      bossStep('SZ39', 'sz_iapetus', '無盡深淵：打倒伊阿珀托斯', [1000, 620]),
      fn('SZ39', '無盡深淵：時間之王', { near: null, cast: NORNS(700).concat([{ k: 'ly', u: U_LY, name: '黎鳶', at: [820, 660], face: 1 }]),
        beats: (C, m) => [{ fn: () => TITAN(m, 'kr', 'b_sz_kronos', 'kr_idle', '克洛諾斯', 1100, 560, 1.6), wait: 5 }, { until: () => m.C.kr && m.C.kr.u, late: () => 0, wait: 300 },
          { say: L(...G.LN('sz19.18'), { do: () => { const S = G.SZFX; if (S) S.need('克洛諾斯', 'b_sz_kronos', 2.8, 380); } }, ...G.LN('sz19.19')) }, { fn: () => bGone(m, 'kr'), wait: 2 }] }),
      lockBoss('SZ39', 'sz_kronos', '無盡深淵：擋住克洛諾斯', [1100, 600], 0.05, [
        [0.7, G.LN('sz19.20')],
        [0.4, [{ do: () => { const S = G.SZFX; if (!S) return; const b = S.need('克洛諾斯', 'b_sz_kronos', 2.8, 380), x = b ? b.x : H.x + 260, y = b ? b.y : H.y; S.dash(H, x - 90, y, { trail: 'holy_trail', end: 'bone_crush', how: 'light' }); S.later(14, () => { S.burst(x, y - 150, 'cross_cut', 40); S.burst(x, y - 150, 'holy_burst', 50); }); } }, ...G.LN('sz19.21')]],
        [0.15, G.LN('sz19.22')]]),
      fn('SZ39', '無盡深淵：最後一擊', { near: null, cast: [{ k: 'ly', u: U_LY, name: '黎鳶', at: [940, 560], face: 1 }, LIa([700, 640])],
        beats: (C, m) => [{ fn: () => { allyDrop('li'); flag('sz19_kronos_fight'); TITAN(m, 'kr', 'b_sz_kronos', 'kr_down', '克洛諾斯', 1150, 600, 1.6); }, wait: 5 }, { until: () => m.C.kr && m.C.kr.u, late: () => 0, wait: 300 },
          { say: L({ do: () => { const S = G.SZFX; if (!S) return; const k = S.need('克洛諾斯', 'b_sz_kronos', 2.8, 380); S.pose && 0; if (k) S.kneel(k); } }, ...G.LN('sz19.23')) },
          { fn: () => { const n = m.C.kr; if (n.u) n.clip = n.u.act.kr_attack2; if (trustLuo()) { fx({ x: 975, y: 500, face: 1 }, 'blood_trail', 50); HW().add(U_LUO, 1000, 570, '洛千機', {}).then(o => { if (!o) return; o.sz = 1; o.szGhost = 1; m.C.lu = o; m.ns.push(o); o.face = 1; }); }
              else { npcGo(C.li, 1000, 570); } }, wait: 30 },
          { say: L(() => trustLuo() ? [{ do: () => { const S = G.SZFX; if (!S) return; const b = S.need('克洛諾斯', 'b_sz_kronos', 2.8, 380), x = b ? b.x : H.x + 300; S.burst(x + 200, H.y - 60, 'blood_trail', 50); S.later(8, () => S.burst(x, H.y - 80, 'fire_burst', 40)); } }, ...G.LN('sz19.24'),
              { do: () => { const S = G.SZFX; if (!S) return; const n = S.who('洛千機') || S.who('黎鳶'), x = n ? n.x : H.x + 200, y = n ? n.y : H.y; S.burst(x, y - 120, 'cross_cut', 40); S.later(6, () => { S.burst(x, y - 100, 'holy_burst', 60); G.hitstop = 10; G.SC.shake = 10; }); } }, ...G.LN('sz19.25')]
            : G.LN('sz19.26')) },
          { fn: () => { if (trustLuo()) { const o = m.C.lu; if (o) { fx(o, 'blood_burst', 40); fx(o, 'holy_glint', 50); AMB().remove(o); delete m.C.lu; } flag('sz19_luo'); } else flag('sz19_li'); }, say: L(() => trustLuo() ? G.LN('sz19.27') : null) },
          { fn: () => { const o = Q.stand({ who: '宙斯' }, 1240, 610, m); if (o) { o.face = -1; m.C.zs = o; } }, wait: 15 },
          { say: L(...G.LN('sz19.28')) },
          { fn: () => { fx(m.C.kr, 'lightning_strike', 50); fx(m.C.kr, 'holy_trail', 40); G.SC.shake = 10; }, say: L(...G.LN('sz19.29')) }],
        done: () => flag('sz19_zeus') }),
      fn('SZ39', '無盡深淵：關門', { near: null, cast: [{ k: 'ly', u: U_LY, name: '黎鳶', at: [940, 560], face: 1 }, standIn('nw', 'nuwa', '女媧', [880, 520], 1), standIn('fx', 'fuxi', '伏羲', [1010, 520], -1), LIa([700, 640]), KG([600, 620], 1), { k: 'zs', who: '宙斯', at: [1240, 610] }, { k: 'at', who: '雅典娜', at: [1160, 640] }],
        beats: (C, m) => [{ fn: () => TITAN(m, 'kr', 'b_sz_kronos', 'kr_idle', '克洛諾斯', 1100, 520, 1.6), wait: 5 }, { until: () => m.C.kr && m.C.kr.u, late: () => 0, wait: 300 },
          { say: L(...G.LN('sz19.30')) },
          { fn: () => { for (let i = 0; i < 5; i++) fx({ x: 940 + Math.cos(i * 1.256) * 120, y: 580 + Math.sin(i * 1.256) * 40, face: 1 }, 'holy_glint', 60); fx(C.ly, 'holy_burst', 60); pose(C.ly, 'lift'); }, say: L(...G.LN('sz19.31')) },
          { say: L(...G.LN('sz19.32')) },
          { fn: () => { bGone(m, 'kr'); F().sz_abyss = 0; delete F().sz_abyss; G.SAVE.markDirty(); G.SC.shake = 16; fx({ x: 975, y: 500, face: 1 }, 'holy_burst', 70); }, say: L(...G.LN('sz19.33')) },
          { fn: () => pose(C.ly, 'idle'), say: L(...G.LN('sz19.34'), X('（衝過去抱住她）……關上了……關上了……！'), 李('（拔起軒轅劍，看著劍身' + (trustLuo() ? '' : '上的裂痕') + '）……結束了？'), ...G.LN('sz19.35')) },
          { fn: () => { const o = Q.stand({ who: '奧丁' }, 760, 600, m); if (o) m.C.od = o; for (const [k, w, x] of [['ur', '兀兒德', 840]]) { const s = Q.stand({ who: w }, x, 620, m); if (s) m.C[k] = s; } }, wait: 15 },
          { say: L(...G.LN('sz19.36'), X('……凌寒仙子壓著的那個火口！'), ...G.LN('sz19.37')) }],
        done: () => { flag('sz19_done'); flag('sz_loki_lost'); G.UI.toast('任務更新：長白山天池'); } })] });

  /* ======================= 尾聲（台詞稿 2026-12-16_0910_SZ_EPILOGUE_SCRIPT_v1 v1.1） ======================= */
  const LH2 = at => ({ k: 'lh', u: SI.linghan.u, name: '凌寒仙子', at, face: -1 }), split = () => F().sz_trust === 1, gdTrue = () => !!F().gd_true;
  const iceLoki = (m, x, y) => { const n = bStand(m, 'lk', 'b_sz_ab_loki', 'al_idle', '洛基', x, y, -1, 1.0); n.szIce = 1; return n; };
  (function ice() { const d0 = G.drawNpc; if (!d0) return G.WAIT(ice, 80); G.drawNpc = function (n) { if (!n || !n.szIce) return d0.apply(this, arguments); const r = d0.apply(this, arguments);
      if ((G.t + (n.x | 0)) % 20 === 0) try { G.YSK.ELFX.go({ x: n.x, y: n.y, face: 1 }, 'ice_spires', n.x, n.y - 10, { g: 1 }, 30); } catch (e) {} return r; }; })();   /* 冰封的洛基：用現有冰柱粒子罩著 */
  Q.add({ id: 'szep', ch: 17, main: true, after: 'sz19', title: '尾聲', desc: '女媧說：去長白山，接她的石頭——順便把那個愛笑的傢伙帶回來。', reward: { exp: 8000, gold: 6000 },
    steps: [
      fn('SZ13', '長白山・天池岩漿洞：冰裡的火', { near: null, cast: [LH2([760, 600]), standIn('nw', 'nuwa', '女媧', [520, 600], 1), { k: 'ly', u: U_LY, name: '黎鳶', at: [440, 650], face: 1 }],
        beats: (C, m) => [{ fn: () => iceLoki(m, 980, 560), wait: 5 }, { until: () => m.C.lk && m.C.lk.u, late: () => 0, wait: 300 },
          { say: L(...G.LN('szep.1'),
            X('凌寒仙子……您可以走出冰牆了？'), ...G.LN('szep.2')) },
          { fn: () => npcGo(C.nw, 680, 600), wait: 30 },
          { say: L(...G.LN('szep.3')) },
          { say: L(() => split() ? G.LN('szep.4')
            : G.LN('szep.5')) },
          { fn: () => { if (!split()) return; fx(m.C.lk, 'stone_crack', 40); HW().add(U_LUO, 900, 600, '洛千機', {}).then(o => { if (!o) return; o.sz = 1; o.szGhost = 1; m.C.lu = o; m.ns.push(o); o.face = -1; fx(o, 'blood_trail', 40); }); }, wait: 20 },
          { say: L(() => split() ? G.LN('szep.6') : null) }],
        done: () => { F().ep_split = split() ? 1 : 0; flag('ep_changbai'); G.SAVE.markDirty(); } }),
      fn('SZ39', '香格里拉・大門：送回去', { near: null, cast: [LH2([900, 560]), { k: 'od', who: '奧丁', at: [640, 620] }, { k: 'zs', who: '宙斯', at: [560, 640] }, standIn('fx', 'fuxi', '伏羲', [760, 580], -1)],
        beats: (C, m) => [{ fn: () => iceLoki(m, 1020, 560), wait: 5 }, { until: () => m.C.lk && m.C.lk.u, late: () => 0, wait: 300 },
          { fn: () => { fx(C.lh, 'holy_burst', 60); F().sz_abyss = 1; G.SAVE.markDirty(); }, say: L(...G.LN('szep.7')) },
          { fn: () => { npcGo(m.C.lk, 975, 470); fx(m.C.lk, 'dark_wave', 50); }, wait: 30 },
          { fn: () => { bGone(m, 'lk'); delete F().sz_abyss; G.SAVE.markDirty(); for (let i = 0; i < 5; i++) fx({ x: 860 + i * 60, y: 560, face: 1 }, 'holy_glint', 60); }, say: L(...G.LN('szep.8'), X('……神器？'),
            ...G.LN('szep.9'),
            () => F().sz_pill === 'jiang' ? 姜2('（按著手心的燙痕）……燙痕，涼了。鼎……睡了。') : nar('（門關上的同時，很遠很遠的神農架，一個睡了很久的少女，手指動了一下。）')) }],
        done: () => flag('ep_seal') }),
      fn('SZ38', '香格里拉：眾神', { near: null, cast: [{ k: 'od', who: '奧丁', at: [700, 600] }, { k: 'fy', who: '芙蕾雅', at: [600, 620] }, { k: 'zs', who: '宙斯', at: [1000, 600] }, { k: 'at', who: '雅典娜', at: [1100, 620] }, standIn('nw', 'nuwa', '女媧', [860, 560], -1), standIn('fx', 'fuxi', '伏羲', [940, 570], -1), KG([480, 640], 1), { k: 'ql', u: U_QL, name: '禽小鈴', at: [400, 650], face: 1 }],
        beats: (C, m) => [{ fn: () => { if (split()) HW().add(U_LUO, 780, 640, '洛千機', {}).then(o => { if (!o) return; o.sz = 1; o.szGhost = 1; m.C.lu = o; m.ns.push(o); }); }, wait: 15 },
          { say: L(() => split() ? [...G.LN('szep.10'), 洛('（看著蒼真，看著黎鳶，看著' + (xueHere() ? '小雪' : '白丸') + '）……那我走囉。'), ...G.LN('szep.11')] : null) },
          { fn: () => { if (m.C.lu) npcGo(m.C.lu, G.SC.cam.x - G.SC.view().vw / 2 - 60, 620, 2.6, 1); }, until: () => !m.C.lu || !G.NPC.includes(m.C.lu), wait: 260 },
          { say: L(...G.LN('szep.12')) }],
        done: () => { if (split()) flag('ep_luo_north'); flag('ep_gods'); } }),
      fn('SZ28', '醉仙湖・客棧：兩碗酒', { near: null, cast: [LIa([760, 640]), { k: 'ly', u: U_LY, name: '黎鳶', at: [600, 660], face: 1 }],
        beats: (C, m) => [grabInn(m, [880, 620]), { until: () => m.C.ls && !m.C.ls.march, late: () => 0, wait: 240 },
          { say: L(...G.LN('szep.13')) },
          { say: L(...G.LN('szep.14'),
            () => split() ? null : G.LN('szep.17'),
            ...G.LN('szep.15'),
            X('（小聲）……我們會一直記得你。全部都記得。'), ...G.LN('szep.16')) },
          { fn: () => { const f = F(); f.sz_relic = Object.assign({}, f.sz_relic || {}, { xuanyuan: 'hero' }); G.SAVE.markDirty(); toastItem('軒轅劍' + (split() ? '' : '（帶著一道裂痕）')); }, wait: 10 }] }),
      fn('SZ27', '醉仙湖・湖心亭：一顆都沒動', { near: 'sg', r: 300, label: '湖心亭的仙人', cast: [{ k: 'sg', u: U_SAGE, name: '湖心亭的仙人', at: [1130, 560], face: 1 }, LIa([1240, 560])],
        beats: C => [{ fn: () => { pose(C.sg, 'sit_play'); C.li.face = -1; }, say: L(...G.LN('szep.18')) }],
        done: () => flag('ep_lake') }),
      fn('SZ34', '九黎寨：唱給誰聽', { near: null, cast: [{ k: 'ly', u: U_LY, name: '黎鳶', at: [640, 640], face: 1 }, { k: 'h1', u: 'n_sz_folk_jiuli_hunter', name: '九黎獵手', at: [820, 600], face: -1 }, { k: 'h2', u: 'n_sz_folk_jiuli_hunter', name: '九黎獵手', at: [820, 680], face: -1 },
          { k: 'el', u: U_ELD, name: '長老', from: [1300, 600], at: [1000, 620], face: -1 }, { k: 'od', u: U_OLD, name: '老人', at: [1140, 650], face: -1 }],
        beats: C => [{ say: L(...G.LN('szep.19')) }] }),
      fn('SZ34', '九黎寨・聖母的吊腳樓：媽媽', { near: null, cast: [{ k: 'su', u: U_SU, name: '黎素心', at: [1000, 600], face: -1 }, { k: 'ly', u: U_LY, name: '黎鳶', at: [760, 620], face: 1 }, { k: 'wu', u: U_WU, name: '巫祝', at: [1100, 620], face: -1 },
          { k: 'el', u: U_ELD, name: '長老', at: [1180, 600], face: -1 }, { k: 'gd', u: U_GRD, name: '守封印的戰士', at: [1240, 640], face: -1 }, { k: 'kd', u: U_KID, name: '孩童', at: [1060, 650], face: -1 }],
        beats: C => [{ say: L(...G.LN('szep.20')) },
          { fn: () => npcGo(C.ly, 940, 610), wait: 5 }, { until: () => !C.ly.march, late: () => 0, wait: 240 },
          { say: L(...G.LN('szep.21'), nar(xueHere() ? '（小雪站在門外，摀著嘴，哭得說不出話。）' : '（白丸趴在門外，把臉埋進前腳裡。）')) },
          { say: L(...G.LN('szep.22')) }],
        done: () => { flag('ep_jiuli'); toastItem('黎鳶的信'); } }),
      fn('SZ05', '天京：公主', { near: null, cast: [{ k: 'zn', u: U_ZN, name: '昭寧公主', at: [860, 620], face: -1 }, { k: 'pw', u: U_PEI, name: '裴文正', at: [1000, 610], face: -1 }],
        beats: () => [{ say: L(...G.LN('szep.23'),
            () => F().sz_tugang === 'kill' ? G.LN('szep.25')
              : G.LN('szep.26'),
            X('昭寧。……我想邀請妳來我們那邊的祭典。'), X('兩岸城的夏祭。小小的，可是很熱鬧。有燈籠、有煙火、有很好吃的糰子。'), ...G.LN('szep.24')) }],
        done: () => { flag('ep_tianjing'); toastItem('昭寧的龍紋玉'); } }),
      fn('SZ01', '琅琊港・碼頭：孕育大蛇的混沌', { near: null, cast: [{ k: 'su2', who: '須佐之男', at: [1000, 600] }, { k: 'iz', who: '伊邪那美', at: [1100, 610] }, { k: 'is', u: 'n_ep_isabella', name: '伊莎貝拉', at: [1250, 630], face: -1 }],
        beats: () => [{ say: L(...G.LN('szep.27'), X('（鬆了一口氣）……那太好了。')) },
          { say: L(P('shion', '伊邪那美大人……那我們那邊的事呢？風玉、水玉、雷獸、九尾、酒吞……那些也是從深淵來的嗎？'), ...G.LN('szep.28'), 伊('（看著' + (xueHere() ? '小雪' : '白丸') + '）……大禍津日。'),
            ...G.LN('szep.29'),
            () => F().ng2_done ? 伊('……不過，你們已經把牠徹底消滅了。這次門關上，牠就連借力氣的地方都沒有了。') : 伊('……這次門關上，牠能借的力氣，少了很多。下一次醒來，會比你們想的晚很多。'),
            X('（看著海，很久）……三百年前，雪走進寶珠。原來我們一直在擋的東西，根比我們想的還深。'), 伊('（看著' + (xueHere() ? '她' : '牠') + '，第一次溫柔地笑了）……可是你們擋住了。每一次。'), ...G.LN('szep.30')) },
          { say: L(...G.LN('szep.31'), Object.assign(nar('（夜裡的海。甲板上，' + (xueHere() ? '小雪' : '白丸') + '靠著船舷。）'), { sky: 'n' }), ...G.LN('szep.32')) },
          { fn: () => goMap('hub_city'), wait: 5 }],
        done: () => flag('ep_susanoo') }),
      fn('hub_city', '兩岸城的漁港：太吉', { near: null, cast: [{ k: 'ta', u: 'n_t_human_carrier', name: '挑夫太吉', at: [1030, 650], face: -1 }],
        beats: () => [{ say: L(...G.LN('szep.33'), P('shion', '（看著海的西邊）……海送走了她，又把她送回家了。')) }],
        done: () => flag('ep_harbor') }),
      fn('hub_shrine', '神社：回家', { near: null, cast: [{ k: 'mg', who: '孫六', at: [900, 560] }, { k: 'fm', who: '文也', at: [1000, 580] }, { k: 'um', who: '梅乃婆婆', at: [800, 590] }],
        beats: () => [{ say: L(...G.LN('szep.34'), X('（接過飯糰，笑著掉眼淚）……我們回家了。'),
            ...G.LN('szep.35'),
            () => split() ? null : G.LN('szep.36')) },
          { say: L(P('shiro', '（趴在拜殿前）……那個喝酒的，最後喝的酒，是甜的。我聞到了。……下次我們去看他，要帶神社的酒。'), P('kuzuha', '狐族的老人說，狐狸的祖先是從那片大陸過海來的。……我這次，好像替祖先回去看了一眼家。'),
            P('ibaraki', '（坐在鳥居上）……那個壺老頭請的那一壺酒，我還沒喝。（停了一下）……留著。下次跟那個喝酒的一起喝。'), P('hayate', '全世界的風，都安靜了。……不對，是我第一次聽清楚，風原本的聲音。'),
            P('shion', '伊邪那美大人說，混沌被封住了。……河、海、湖，所有的水，這次都好好地流回自己的地方了。'), P('yorimitsu', '異國之神、異國之劍、異國之戰。……吾等之刀，原來能走這麼遠。'),
            P('enno', '前鬼說他要去九黎寨當守門的。後鬼說九黎寨不收鬼。……我說，問黎鳶。'), P('takemikazuchi', '宙斯說，下次不會手下留情。……正好。我也想跟他認真打一場。'),
            () => gdTrue() ? G.LN('szep.37') : null) },
          { say: L(...G.LN('szep.38')) }],
        done: () => flag('ep_home') }),
      /* 最後一步：兩個月後的夏祭（演出、台詞在 70_ending 的 beginSz＋175_end.json 的 sz、sz_end）→ 煙火插畫 → 名單 → 回神社 */
      { t: 'fn', map: 'hub_shrine', text: '兩岸城的夏祭：約好的那一天', run: (q, done) => G.ENDING.beginSz(() => { flag('sz_end'); G.SAVE.markDirty(); G.SAVE.flush && G.SAVE.flush(); G.UI.banner('終章　神州大陸　完', ''); done(); }) }] });

  /* ======================= 通關後（台詞稿 2026-12-16_0930_SZ_POSTGAME_SCRIPT_v1）：器紋、器冢、鎮妖塔、牛魔王、撒旦 ======================= */
  const done2 = () => !!F().sz_end;
  /* 頭目戰（不在任務裡）：開打、中途台詞、打贏回呼 */
  const watchLines = (id, marks) => { const B = G.BOSS; let i = 0, e0 = null; const w = () => { const enc = B && B.enc; if (!enc || (e0 ? enc !== e0 : enc.id !== id) || enc.done || i >= marks.length) return; e0 = enc;   /* 打到一半換樣子（撒旦→黑羽撒旦）編號會變，還是同一場：後面的話照樣說 */ const e = enc.units[0];
      if (e && e.hp <= e.hpMax * marks[i][0] && !G.DLG.active()) { G.DLG.start(L(...marks[i][1])()); i++; } G.STORY.later(6, w); }; G.STORY.later(60, w); };
  /* FB.on：通關後的頭目戰打完到台詞演完之前，別讓同一個地圖事件又開一次 */
  const FB = { on: 0 }; K.LOCKS.push(() => { FB.on = 0; });
  const freeBoss = (map, id, at, kLv, marks, win, lv0) => { if (!lv0 && FLV) { lv0 = FLV; } FLV = 0; const B = G.BOSS; if (!B || !B.DEF[id]) return; FB.on = 1; Promise.resolve(B.load(id)).then(() => { if (SC.id !== map) { FB.on = 0; return; }
      B.start(id, { x: at[0], y: at[1], lv: lv0 || lvUp(kLv || 4), onWin: () => G.STORY.later(30, () => { win(); G.STORY.later(60, () => { FB.on = 0; }); }) }); if (marks && marks.length) watchLines(id, marks); }); };
  const afterTalk = (lines, then) => { const l = lines && lines.filter(Boolean); if (l && l.length) G.DLG.start(L(...l)(), () => then && then()); else if (then) then(); };

  /* ---------- 器紋：終章通關後才掉；十區各一枚，該區的怪才掉；同一區第 150 隻必掉 ---------- */
  const MK = { kongtong: ['印紋', ['SZ06', 'SZ07', 'SZ08', 'SZ09', 'SZ10']], fuxi: ['琴紋', ['SZ03', 'SZ04']], donghuang: ['鐘紋', ['SZ01', 'SZ02']], shennong: ['鼎紋', ['SZ14', 'SZ15', 'SZ16']],
    kunlun: ['鏡紋', ['SZ17', 'SZ18', 'SZ19', 'SZ20', 'SZ21']], nuwa: ['石紋', ['SZ11', 'SZ12', 'SZ13']], xuanyuan: ['劍紋', ['SZ22', 'SZ23', 'SZ24', 'SZ25', 'SZ26']], pangu: ['斧紋', ['SZ33', 'SZ34', 'SZ35', 'SZ35b']],
    haotian: ['塔紋', ['SZ27', 'SZ28', 'SZ29', 'SZ45']], lianyao: ['壺紋', ['SZ30', 'SZ31', 'SZ32']] };
  const MKORD = ['kongtong', 'shennong', 'fuxi', 'nuwa', 'kunlun', 'lianyao', 'haotian', 'donghuang', 'pangu', 'xuanyuan'];
  const MKAREA = { kongtong: '天京山脈', fuxi: '天京外圍的官道', donghuang: '琅琊港外的海岸', shennong: '神農架', kunlun: '崑崙', nuwa: '長白山', xuanyuan: '西北荒漠', pangu: '涿鹿', haotian: '醉仙湖', lianyao: '妖界' };
  const marks = () => F().qz_marks = F().qz_marks || {}, markN = () => Object.keys(marks()).length;
  /* r3.775.0：器紋要等通關後、和凌寒仙子說過話（qz_told）才會掉、才會提示；舊存檔已有器紋的視同說過 */
  const told = () => { const f = F(); if (!f.qz_told && f.qz_marks && Object.keys(f.qz_marks).length) f.qz_told = 1; return !!(f.sz_end && f.qz_told); };
  const regionOf = id => MKORD.find(k => MK[k][1].includes(id));
  (function mk() { const R = G.RPG; if (!R || !R.onKill) return G.WAIT(mk, 90); const k0 = R.onKill; R.onKill = function (e) { const r = k0.apply(this, arguments); try { if (!done2() || !e || e.ally) return r; const elite = !!(e.elite || e.qid === '_ck');   /* r3.827.0：牛角碎片那段也要用（原本宣告在器紋的區塊裡，走到牛角碎片就出錯、永遠不掉） */
        const k = told() ? regionOf(SC.id) : null; if (k && !marks()[k]) { const c = F().qz_cnt = F().qz_cnt || {}; c[k] = (c[k] || 0) + 1; const boss = !!(G.BOSS && G.BOSS.enc && G.BOSS.enc.units.includes(e));
          const p = boss ? 0.25 : elite ? 0.03 : 0.005; if (c[k] >= 150 || Math.random() < p) { marks()[k] = 1; G.SAVE.markDirty(); G.UI.banner('取得　' + MK[k][0], '器紋 ' + markN() + '／10'); fx({ x: e.x, y: e.y - 30, face: 1 }, 'holy_glint', 50);
            if (markN() === 1) G.STORY.later(40, () => afterTalk([X('蒼真，這個……上面的花紋，跟崆峒印一模一樣。')(), ...G.LN('351_sz_story2.13'), X('那我們就去找吧！十個地方，十枚。')()])); } }
        if (SC.id === 'SZ24' && F().nm_rumor && !F().nm_horn && (elite || (F().nm_hc = (F().nm_hc || 0) + 1) >= 40 || Math.random() < (elite ? 0.05 : 0.01))) { F().nm_horn = 1; G.SAVE.markDirty(); toastItem('牛角碎片');
          G.STORY.later(30, () => afterTalk([X('（撿起一塊黑色的角）……好重。這頭牛，到底有多大？')()])); }   /* 牛角碎片：荒漠精英 5%（一般怪也會掉、第 40 隻保底） */
      } catch (x) {} return r; }; })();
  /* 凌寒仙子（通關後常駐天池岩漿洞）：器紋、避火珠 */
  FREE.push({ id: 'szlh', map: 'SZ13', when: () => done2(), near: 'lh', r: 260, label: '凌寒仙子', repeat: 1, walkIn: 1, cast: [LH2([900, 600])],
    beats: () => [{ say: L(() => {
        const pre = F().nm_rumor && !F().nm_pearl ? [...G.LN('szlh.1'), { do: () => { F().nm_pearl = 1; G.SAVE.markDirty(); toastItem('避火珠'); } }] : [];
        const d9 = pre.length ? [] : (Math.random() < 0.5 && G.AMB.dayLine({ name: '凌寒仙子' })) || [];
        return pre.concat(d9, (() => {
        const n = markN(); if (F().qz_open) return G.LN('szlh.2').concat((F().qz_floor || 0) > 0 ? [...G.LN('szlh.3'), { choice: [{ label: '再戰器魂', then: [{ do: () => G.STORY.later(2, qzPanel) }] }, { label: '不用', then: [] }] }] : []);
        if (n >= 10) return [...G.LN('szlh.4'), { do: () => { if (G.SZFX) G.SZFX.cue('iceStair'); } }, ...G.LN('szlh.5'), { do: () => { F().qz_open = 1; G.SAVE.markDirty(); if (G.SZM_EXITS) G.SZM_EXITS(); } }];
        if (!n) return [...G.LN('szlh.6'), { do: () => { if (!F().qz_told) { F().qz_told = 1; G.SAVE.markDirty(); G.UI.toast('器紋開始出現了——打倒各地的妖怪，有機會撿到'); } } }];
        const miss = MKORD.filter(k => !marks()[k]).map(k => MKAREA[k]); return [凌('（看著你手上的器紋）……還差' + miss.length + '枚。'), 凌(miss.slice(0, 3).join('、') + (miss.length > 3 ? '……' : '') + '那邊的，還沒找到。那些地方的妖怪身上，常沾著神器的味道。'), ...G.LN('szlh.7')]; })()); }) }] });
  /* ---------- 器冢：十層，器冢・中層（SZ47）每進一次打下一層；第十層在最深處（SZ48） ---------- */
  const AVS = [
    ['kongtong', G.LN('351_sz_story2.14'), G.LN('351_sz_story2.15'),
      G.LN('351_sz_story2.16')],
    ['shennong', [...G.LN('351_sz_story2.17'),
      () => F().sz_pill === 'jiang' ? G.LN('351_sz_story2.19') : G.LN('351_sz_story2.20'),
      ...G.LN('351_sz_story2.18')], G.LN('351_sz_story2.21'), G.LN('351_sz_story2.22')],
    ['fuxi', G.LN('351_sz_story2.23'),
      G.LN('351_sz_story2.24'), G.LN('351_sz_story2.25')],
    ['nuwa', [...G.LN('351_sz_story2.26'), X('……她跟凌寒仙子，有點像。'), ...G.LN('351_sz_story2.27')], G.LN('351_sz_story2.28'), G.LN('351_sz_story2.29')],
    ['kunlun', [...G.LN('351_sz_story2.30'), X('……我不想回去。我想往前走。'), ...G.LN('351_sz_story2.31')],
      G.LN('351_sz_story2.32'),
      G.LN('351_sz_story2.33')],
    ['lianyao', [...G.LN('351_sz_story2.34'), P('ibaraki', '……你們那個壺公，欠我一壺酒。'),
      ...G.LN('351_sz_story2.35')],
      G.LN('351_sz_story2.36'), G.LN('351_sz_story2.37')],
    ['haotian', G.LN('351_sz_story2.38'), G.LN('351_sz_story2.39'), G.LN('351_sz_story2.40')],
    ['pangu', G.LN('351_sz_story2.41'), G.LN('351_sz_story2.42'), G.LN('351_sz_story2.43')],
    ['donghuang', G.LN('351_sz_story2.44'), G.LN('351_sz_story2.45'), G.LN('351_sz_story2.46')],
    ['xuanyuan', [...G.LN('351_sz_story2.47'), () => F().sz19_li ? say('sz_av_xuanyuan', '我身上這道傷，是替一個女孩擋下來的。我不後悔。') : null, ...G.LN('351_sz_story2.48')],
      G.LN('351_sz_story2.49'),
      G.LN('351_sz_story2.50')]];
  (function avIds() { const ID = G.ID; if (!ID || !ID.CH) return G.WAIT(avIds, 60); const nm = { kongtong: '印龍君', shennong: '百草仙姑', fuxi: '忘弦樂君', nuwa: '補天神女', kunlun: '鏡中人', lianyao: '化妖仙翁', haotian: '七曜神將', donghuang: '東皇神女', pangu: '開天戰神', xuanyuan: '軒轅劍君' };
    for (const k in nm) { const id = 'sz_av_' + k; ID.CH[id] = { id, n: nm[k], bust: 'av_' + k, names: [nm[k]] }; ID.NM[nm[k]] = id; } })();
  const qzFloor = () => F().qz_floor || 0;
  const qzScene = (map, test) => ({ id: 'szqz_' + map, map, when: () => !FB.on && F().qz_open && F().qz_rp == null && test(qzFloor()), near: null, cast: [],
    beats: () => { const f = qzFloor(), A = AVS[f]; return [{ say: L(...A[1]) }, { fn: () => freeBoss(map, 'sz_av_' + A[0], [1000, 620], 6 + f, [[0.5, A[2]]], () => afterTalk(A[3], () => {
        const g = F(); g.qz_floor = f + 1; if (f === 4) g.qz_lost = 1; if (f === 9) { g.qz_void = 1; g.qz_clear = 1; G.UI.banner('器冢全破', '稱號「十器之主」'); titleNow(); } G.SAVE.markDirty(); if (G.SZM_EXITS) G.SZM_EXITS();
        if (f < 8) { G.UI.toast('第 ' + (f + 2) + ' 層的門開了'); goMap('SZ47'); } else if (f === 8) G.UI.toast('往東——器冢最深處'); })), wait: 2 }]; } });
  FREE.push(qzScene('SZ47', f => f < 9), qzScene('SZ48', f => f === 9));
  K.LOCKS.push((id, f) => { if (id === 'SZ47' && (f.qz_floor || 0) < 9) SC.lock.east = '下一層的門還關著——先打倒這一層的化身。'; if (id === 'SZ46' && f.qz_open && !f.qz_floor) G.STORY.later(40, () => G.UI.toast('器冢：往東，第一層')); });
  /* ---------- 鎮妖塔：每打倒一個終章頭目多一層；塔層（SZ50）每進一次打下一層 ---------- */
  const ZY = [['sz_tu_gang', 'sz3', G.LN('351_sz_story2.51')], ['sz_kui_king', 'sz2', [{ do: () => { if (G.SZFX) G.SZFX.cue('roar'); } }, ...G.LN('351_sz_story2.52')]], ['sz_dafeng', 'sz4', G.LN('351_sz_story2.53')],
    ['sz_jiuying', 'sz6', G.LN('351_sz_story2.54')], ['sz_xiangliu', 'sz7', G.LN('351_sz_story2.55')], ['sz_xiushe', 'sz10', [{ do: () => { if (G.SZFX) G.SZFX.cue('icewall'); } }, ...G.LN('351_sz_story2.56')]], ['sz_hundun', 'wr_eyes', [{ do: () => { if (G.SZFX) G.SZFX.cue('shadowHit'); } }, ...G.LN('351_sz_story2.57')]],
    ['sz_jiguan_chief', 'mo_core', G.LN('351_sz_story2.58')], ['sz_chiyou_axe', 'sz14_axe', G.LN('351_sz_story2.59')], ['sz_ab_fenrir', 'sz16_fenrir', G.LN('351_sz_story2.60')],
    ['sz_ab_surtr', 'sz18_w10', G.LN('351_sz_story2.61')],
    ['sz_ab_loki', 'sz18_done', [...G.LN('351_sz_story2.62'),
      () => F().sz_trust === 1 ? say('gd_loki_shade', '至於另一半——聽說在北邊修樹根？真丟臉。') : null, ...G.LN('351_sz_story2.63')], G.LN('351_sz_story2.64')],
    ['sz_hyperion', 'zy_top', G.LN('351_sz_story2.65')], ['sz_iapetus', 'zy_top', G.LN('351_sz_story2.66')],
    ['sz_kronos', 'zy_top', G.LN('351_sz_story2.67'),
      G.LN('351_sz_story2.68')]];
  const zyOpen = () => ZY.filter(z => F()[z[1]] || (Q.state(z[1]) || {}).done), zyFloor = () => F().zy_floor || 0;
  /* r3.773.0：鎮妖塔　每週詞綴（週一換）、限時 5 分鐘（時間內打倒才記紀錄、給代幣）、紀錄牆、全部壓回去之後可以重打刷紀錄 */
  const ZYA = [['堅韌', '影子的生命 +30%'], ['狂暴', '影子的攻擊 +25%'], ['再生', '影子每秒回 1% 生命（被打中後停 3 秒）'], ['召喚', '每 20 秒叫出兩隻深淵之物'], ['越打越兇', '影子每少 25% 生命，攻擊 +12%']];
  /* r3.775.0：詞綴改成每次進塔層抽一個（不和上一次相同）；zy_aff＝這次的；zy_affT：測試用 */
  const zyRoll = () => { const f = F(); let a; if (f.zy_affT != null) a = f.zy_affT % ZYA.length; else { do a = Math.floor(Math.random() * ZYA.length); while (a === f.zy_aff && ZYA.length > 1); } f.zy_aff = a; G.SAVE.markDirty(); return a; },
    zyAffI = () => (F().zy_aff != null ? F().zy_aff : 0) % ZYA.length, ZYLIM = 300;
  const zyName = id => { const d0 = G.BOSS && G.BOSS.DEF[id]; return (d0 && d0.name) || id; };
  const zyT = s2 => Math.floor(s2 / 60) + ':' + String(Math.floor(s2 % 60)).padStart(2, '0');
  let ZYB = 0; K.LOCKS.push(() => { ZYB = 0; });   /* 同一層只開一場（防止塔層劇情重複觸發又開第二場，把第一場的勝利蓋掉） */
  function zyFight(i, z, replay, sh) { if (ZYB) return; ZYB = 1; const B = G.BOSS, aff = zyRoll(), dd = ZD; ZD = null; if (dd) gdSet(dd.d); FLV = dd ? Math.round(lvUp(5 + i) * dLv(dd.d)) : 0; let t0 = 0, lastHp = 0, lastHit = 0, sumT = 0, rg = 0;
    G.UI.banner(sh ? sh.title : '鎮妖塔　第 ' + (i + 1) + ' 層', '這次的怪毛病「' + ZYA[aff][0] + '」：' + ZYA[aff][1] + '　限時 ' + zyT(ZYLIM));
    freeBoss('SZ50', z[0], [1000, 620], sh ? sh.lv : 5 + i, [], () => { ZYB = 0; gdBack(); const sec = Math.round((G.t - t0) / 60), f = F(), best = f.zy_best = f.zy_best || {}, ok = sec <= ZYLIM, nb = !sh && ok && (!best[i] || sec < best[i]);
      if (nb) best[i] = sec; let tok = ok ? Math.round((sh ? sh.tok : replay ? 2 : 3) * (dd ? DK[dd.d] : 1)) : 0; const day = Math.floor((Date.now() / 864e5) + 8 / 24); if (tok && f.zy_day !== day) { f.zy_day = day; tok *= 2; }   /* r3.776.0：每天第一次打贏加倍 */
      f.zy_tok = (f.zy_tok || 0) + tok; G.SAVE.markDirty();
      G.UI.toast((ok ? '用時 ' + zyT(sec) + (nb ? '　新紀錄！' : sh ? '' : '　紀錄 ' + zyT(best[i])) : '超過 ' + zyT(ZYLIM) + '，這次不給代幣') + (tok ? '　鎮妖塔代幣 +' + tok : ''));
      if (replay) { afterTalk([say('sz_veteran', sh ? '（聲音從底下傳上來）……影子散了。代幣收好。' : nb ? '（聲音從底下傳上來）……刻上去了！' : '（聲音從底下傳上來）……打完了。下來吧。')], () => { delete F().zy_replay; G.SAVE.markDirty(); goMap('SZ49'); }); return; }
      afterTalk((z[3] || []).concat(G.LN('351_sz_story2.69')), () => {
        F().zy_floor = i + 1; if (z[0] === 'sz_kronos') { F().zy_clear = 1; toastItem('深淵之鑰'); } G.SAVE.markDirty(); if (zyFloor() < zyOpen().length) goMap('SZ50'); else G.UI.toast(F().sz_end ? '鎮妖塔：已經全部壓回去了' : '鎮妖塔：上面的封印還沒裂——之後會再多幾層'); }); });
    const w = () => { const enc = B && B.enc; if (SC.id !== 'SZ50') return; if (!enc || enc.id !== z[0]) { G.STORY.later(10, w); return; } const e = enc.units[0]; if (!e) return;
      if (!t0) { t0 = G.t; lastHp = e.hp; if (aff === 0) { e.hpMax = Math.round(e.hpMax * 1.3); e.hp = e.hpMax; lastHp = e.hp; } if (aff === 1) e.atk = Math.round(e.atk * 1.25); e._zyA = e.atk; }
      if (enc.done || e.st === 'dead') return;
      if (e.hp < lastHp) lastHit = G.t; lastHp = e.hp;
      if (aff === 2 && G.t - lastHit > 180 && e.hp < e.hpMax && (G.t % 60) < 15) { e.hp = Math.min(e.hpMax, e.hp + Math.ceil(e.hpMax * 0.01)); lastHp = e.hp; }
      if (aff === 3 && (sumT += 15) >= 1200 && G.spawnOni) { sumT = 0; Promise.resolve(G.ASSET.enemies(['sz_abyss_crawler'])).then(() => { for (let k = 0; k < 2; k++) { const q = G.spawnOni(e.x + (k ? -1 : 1) * 160, e.y + 20, 10, e.lv || lvUp(3), 'sz_abyss_crawler'); if (q) { q.qid = '_ck'; fx(q, 'dark_wave', 30); } } }); }
      if (aff === 4) { const lv2 = Math.min(3, Math.floor((1 - e.hp / e.hpMax) * 4)); if (lv2 > rg) { rg = lv2; e.atk = Math.round(e._zyA * (1 + 0.12 * rg)); G.UI.toast('影子越打越兇（攻擊 +' + 12 * rg + '%）'); } }
      if (G.t - t0 === ZYLIM * 60) G.UI.toast('超過 ' + zyT(ZYLIM) + ' 了——這一層這次不會記紀錄');
      G.STORY.later(15, w); }; G.STORY.later(30, w); }
  FREE.push({ id: 'szzy', map: 'SZ50', when: () => !FB.on && !ZYB && F().wr_done && F().zy_replay == null && zyFloor() < zyOpen().length, near: null, cast: [],
    beats: () => { const i = zyFloor(), z = zyOpen()[i]; return [{ say: L(nar('（鎮妖塔　第 ' + (i + 1) + ' 層）'), ...z[2]) }, { fn: () => zyFight(i, z, 0), wait: 2 }]; } });
  FREE.push({ id: 'szzyr', map: 'SZ50', repeat: 1, when: () => !FB.on && !ZYB && F().zy_replay != null, near: null, cast: [],
    beats: () => { const i = F().zy_replay; if (typeof i === 'string') { const sh = zySh(i); if (!sh) { delete F().zy_replay; return []; } return [{ say: L(...sh.lines) }, { fn: () => zyFight(-1, [sh.boss], 1, sh), wait: 2 }]; }
      const z = zyOpen()[i]; if (!z) { delete F().zy_replay; return []; } return [{ say: L(nar('（鎮妖塔　第 ' + (i + 1) + ' 層・重打）'), ...z[2]) }, { fn: () => zyFight(i, z, 1), wait: 2 }]; } });
  G.SZZY = { open: () => zyOpen(), aff: () => zyAffI(), A: ZYA, zyPanel: () => zyPanel(), qzPanel: () => qzPanel(), hbPanel: () => hbPanel(), shopPanel: () => shopPanel() };   /* 測試用 */
  /* r3.774.0：鎮妖塔代幣兌換（守塔老兵）；r3.776.0：改成器魂勾玉（352 G.SZRELIC）購買／升級＋限時道具 */
  const ZYS = [['醉仙酒 ×3', 'sz_wine'], ['軍糧・乾糧 ×3', 'sz_ration'], ['各地名產 ×3', 'sz_specialty'], ['鮫人珍珠 ×3', 'sz_pearl']];
  const zyPay = n => { const f = F(); if ((f.zy_tok || 0) < n) { G.UI.toast('鎮妖塔代幣不夠（' + (f.zy_tok || 0) + '／' + n + '）'); return false; } f.zy_tok -= n; G.SAVE.markDirty(); try { SZI.sync(); } catch (x) {} return true; };
  const zyRefund = n => { F().zy_tok = (F().zy_tok || 0) + n; G.SAVE.markDirty(); };
  /* 選項太多時分頁（每頁 5 個＋下一頁＋再想想） */
  /* r3.776.0：影子挑戰（刷代幣）：鎮妖塔重打 2、器冢化身 2、牛魔王／撒旦 5；每天第一次打贏加倍；五分鐘內打倒才給 */
  const zySh = key => { if (key === 'nm') return F().nm_clear ? { boss: 'sz_niumo', lv: 10, tok: 5, title: '牛魔王的影子', lines: G.LN('351_sz_story2.70') } : null;
    if (key === 'sa') return F().sa_clear ? { boss: 'sz_satan', lv: 14, tok: 5, title: '撒旦的影子', lines: G.LN('351_sz_story2.71') } : null;
    const f = +String(key).slice(1); const A = AVS[f]; return A && (F().qz_floor || 0) > f ? { boss: 'sz_av_' + A[0], lv: 6 + f, tok: 2, title: zyName('sz_av_' + A[0]) + '的影子', lines: G.LN('351_sz_story2.72') } : null; };
  const zyWall = () => { const best = F().zy_best || {}, o = zyOpen(); const rows = o.slice(0, zyFloor()).map((z, i) => (i + 1) + '　' + zyName(z[0]) + '　' + (best[i] ? zyT(best[i]) : '—'));
    const out = G.LN('351_sz_story2.73'); for (let k = 0; k < rows.length; k += 5) out.push(nar(rows.slice(k, k + 5).join('\n'))); return out; };
  FREE.push({ id: 'szzyh', map: 'SZ49', when: () => F().wr_done, near: 'vt', r: 200, label: '守塔老兵', repeat: 1, walkIn: 1, cast: [{ k: 'vt', u: 'n_sz_folk_soldier', name: '守塔老兵', at: [900, 600], face: -1 }],
    beats: () => [{ say: L(() => F().sz_end && !F().zy_top ? [{ do: () => { F().zy_top = 1; G.SAVE.markDirty(); } }, ...G.LN('szzyh.1')]
        : [...G.LN('szzyh.2'),
          say('sz_veteran', '已經壓回去 ' + zyFloor() + ' 層，還有 ' + Math.max(0, zyOpen().length - zyFloor()) + ' 層。五分鐘內打倒的，我才刻上牆。'),
          { choice: [{ label: '挑戰鎮妖塔', then: [{ do: () => G.STORY.later(2, zyPanel) }] }, { label: '用代幣換東西', then: [{ do: () => G.STORY.later(2, shopPanel) }] }, { label: '看紀錄牆', then: zyWall() }, { label: '走了', then: [] }] }]) }] });
  /* ======================= r3.781.0：挑戰面板（照本傳五條大橋的再戰頁）＋難度 ======================= */
  /* 難度＝遊戲難度（普通／困難／修羅／無間，數值照 73_diff）：開打時暫時換成選的難度，打完或離開就換回（存在 save.gdRe，跟五條大橋同一套）；
   * 等級＝原本等級 × 難度等級倍率（BAL.DLV）；代幣 ×1／1.5／2／3。 */
  let ZD = null, FLV = 0;
  const DIF = [1, 2, 3, 4], DK = { 1: 1, 2: 1.5, 3: 2, 4: 3 }, dLv = d => (G.BAL && G.BAL.DLV && G.BAL.DLV[d]) || 1, dOpen = d => !G.GDIFF || !G.GDIFF.open || G.GDIFF.open(d);
  const gdSet = d => { const s = G.SAVE.data; if (s.gdRe === undefined) s.gdRe = s.gdiff === undefined ? 1 : s.gdiff; s.gdiff = d; G.SAVE.markDirty(); };
  const gdBack = () => { const s = G.SAVE.data; if (s.gdRe === undefined) return; s.gdiff = s.gdRe; delete s.gdRe; G.SAVE.markDirty(); };
  const tokDay = n => { const f = F(), day = Math.floor((Date.now() / 864e5) + 8 / 24); if (n && f.zy_day !== day) { f.zy_day = day; n *= 2; } f.zy_tok = (f.zy_tok || 0) + n; G.SAVE.markDirty(); return n; };
  /* 共用面板：左＝這個人能開的挑戰；右＝名稱、難度、說明列、出戰 */
  const CP = { d: 0 };
  function chPanel(o) { const IP = G.INKP, C = IP.C; if (!o.items().length) return G.UI.toast('目前沒有可以挑戰的對手');
    IP.rematch({ icon: 'battle', title: o.title, host: o.host, head: o.head, stat: () => ['代幣', String(F().zy_tok || 0)], tabs: [{ t: o.tab, items: o.items }].concat(o.link || []), note: o.note, art: it => IP.boss(it.id, it.n),
      dif: { L: () => DIF.map(i => ({ t: G.GDIFF[i].n, off: !dOpen(i) })), get: () => CP.d, set: i => { CP.d = i; } },
      rows: (it, i) => { const di = DIF[i]; return [['等級', '×' + dLv(di), di > 1 ? C.red : C.ink], ['敵人', '生命 ×' + G.GDIFF[di].hp + '　攻擊 ×' + G.GDIFF[di].atk, di > 1 ? C.red : C.ink]].concat(it.rows(di)); }, go: (it, i) => it.go(DIF[i]) }); }
  /* 鎮妖塔（守塔老兵）：左＝已打倒的各層＋下一層 */
  function zyPanel() { const n2 = () => zyOpen().length, best = () => F().zy_best || {};
    chPanel({ title: '鎮妖塔', head: '塔裡的影子', tab: '挑戰', link: [{ t: '代幣兌換', link: () => shopPanel() }], note: () => '已壓回　' + zyFloor() + '／' + n2() + ' 層', items: () => zyOpen().slice(0, Math.min(n2(), zyFloor() + 1)).map((z, i) => ({
      id: z[0], n: zyName(z[0]), tag: i === zyFloor() ? '下一層' : '第 ' + (i + 1) + ' 層',
      rows: d => [['代幣', Math.round((i === zyFloor() ? 3 : 2) * DK[d]) + ' 枚（每天第一次加倍）'], ['時限', zyT(ZYLIM) + ' 內打倒'], ['怪毛病', '進塔時隨機'], ['最快紀錄', best()[i] ? zyT(best()[i]) : '還沒有']],
      go: d => { ZD = { d }; const f = F(); if (i === zyFloor()) delete f.zy_replay; else f.zy_replay = i; G.SAVE.markDirty(); goMap('SZ50'); } })) }); }
  /* 器魂（凌寒仙子）：左＝打過的器冢化身；在器冢・中層開打，打完回到凌寒身邊 */
  function qzPanel() { chPanel({ title: '器魂再戰', host: 'linghan', head: '器冢的化身', tab: '器魂', note: () => '打完會回到凌寒仙子身邊', items: () => AVS.slice(0, Math.min(10, F().qz_floor || 0)).map((A, f) => ({
      id: 'sz_av_' + A[0], n: zyName('sz_av_' + A[0]), tag: '第 ' + (f + 1) + ' 層', rows: d => [['代幣', Math.round(2 * DK[d]) + ' 枚（每天第一次加倍）'], ['地點', '器冢']],
      go: d => { F().qz_rp = { f, d }; G.SAVE.markDirty(); goMap('SZ47', [700, 640]); } })) }); }
  let RPB = 0, RPS = 0;   /* 再戰進行中（FB.on 會被 LOCKS 重設，自己另外擋，避免打完又開一場） */
  FREE.push({ id: 'szqzr', map: 'SZ47', repeat: 1, when: () => !FB.on && !RPB && F().qz_rp != null, near: null, cast: [],
    beats: () => { const r = F().qz_rp, A = r && AVS[r.f]; if (!A) { delete F().qz_rp; return []; } RPB = 1; return [{ say: L(...G.LN('szqzr.1'), ...A[1].slice(-1)) }, { fn: () => { if (RPS) return; RPS = 1; gdSet(r.d);
        freeBoss('SZ47', 'sz_av_' + A[0], [1000, 620], 6 + r.f, [[0.5, A[2]]], () => { gdBack(); const n = tokDay(Math.round(2 * DK[r.d])); G.UI.toast('器魂再戰　鎮妖塔代幣 +' + n); delete F().qz_rp; G.SAVE.markDirty(); RPB = 0; RPS = 0;
          afterTalk([say(zyName('sz_av_' + A[0]), '……下次，再來。')], () => goMap('SZ13', [820, 610])); }, Math.round(lvUp(6 + r.f) * dLv(r.d))); }, wait: 2 }]; } });
  /* 隱藏頭目（崑崙深處的伏羲、女媧）：牛魔王在火焰山、撒旦在深淵最底開打，打完回到伏羲身邊 */
  const HB = [['nm', 'sz_niumo', '牛魔王', 'SZ51', [1050, 620], 10, () => F().nm_clear], ['sa', 'sz_satan', '撒旦', 'SZ52', [1050, 620], 14, () => F().sa_clear]];
  function hbPanel() { chPanel({ title: '隱藏頭目', host: 'fuxi', head: '伏羲叫回來的影子', tab: '隱藏頭目', note: () => '打完會回到伏羲身邊', items: () => HB.filter(q => q[6]()).map(q => ({
      id: q[1], n: q[2], tag: '', rows: d => [['代幣', Math.round(5 * DK[d]) + ' 枚（每天第一次加倍）'], ['地點', q[3] === 'SZ51' ? '火焰山・芭蕉谷' : '無盡深淵・最底']],
      go: d => { F().hb_rp = { k: q[0], d }; G.SAVE.markDirty(); goMap(q[3], [500, 640]); } })) }); }
  for (const q of HB) FREE.push({ id: 'szhb_' + q[0], map: q[3], repeat: 1, when: () => !FB.on && !RPB && F().hb_rp && F().hb_rp.k === q[0], near: null, cast: [],
    beats: () => { const r = F().hb_rp; if (!r) return []; RPB = 1; return [{ say: L(nar(q[0] === 'nm' ? '（火又燒起來了。山頂上，那個牛頭的身影，扛著混鐵棍站起來。）' : '（光一下子沒了。六隻翅膀的影子，從上面慢慢落下來。）')) }, { fn: () => { if (RPS) return; RPS = 1; gdSet(r.d);
        freeBoss(q[3], q[1], q[4], q[5], [], () => { gdBack(); const n = tokDay(Math.round(5 * DK[r.d])); G.UI.toast(q[2] + '再戰　鎮妖塔代幣 +' + n); delete F().hb_rp; G.SAVE.markDirty(); RPB = 0; RPS = 0; goMap('SZ19', [760, 640]); }, Math.round(lvUp(q[5]) * dLv(r.d))); }, wait: 2 }]; } });
  FREE.push({ id: 'szfx', map: 'SZ19', when: () => !!F().sz_end, near: 'fx', r: 220, label: '伏羲', repeat: 1, walkIn: 1, cast: [standIn('fx', 'fuxi', '伏羲', [860, 600], -1), standIn('nw', 'nuwa', '女媧', [960, 620], -1)],
    beats: () => [{ say: L(() => { const any = HB.some(q => q[6]()); return [say('fuxi', any ? '（撥了一下琴弦）打過的那些大傢伙，我可以替你們把牠們的影子叫回來。' : '（撥了一下琴弦）……火焰山、深淵底下，還有很兇的東西。'), say('nuwa', any ? '打完就回來。我們在這裡等。' : '先去看看吧。打得過，再回來找我們。')]
        .concat(any ? [{ choice: [{ label: '再戰隱藏頭目', then: [{ do: () => G.STORY.later(2, hbPanel) }] }, { label: '下次再說', then: [] }] }] : []); }) }] });
  /* 離開挑戰地圖：難度換回、未完成的再戰取消 */
  { const en0 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function (id) { en0(id); try { const f = F();
      if (!['SZ47', 'SZ51', 'SZ52'].includes(id)) { RPB = 0; RPS = 0; } if (f.qz_rp && id !== 'SZ47') { delete f.qz_rp; gdBack(); } if (f.hb_rp && id !== 'SZ51' && id !== 'SZ52') { delete f.hb_rp; gdBack(); } if (!['SZ50', 'SZ47', 'SZ51', 'SZ52'].includes(id)) gdBack(); } catch (_) {} }; }
  /* r3.827.0：鎮妖塔代幣兌換（守塔老兵）改水墨頁：左分頁＝挑戰／器魂勾玉／限時道具，中＝物品圖，右＝說明＋購買／升階 */
  const SP = { tab: 0, s: 0 }, ZIC = { sz_kongtong: 'relic_01', sz_shennong: 'relic_02', sz_kunlun: 'relic_03', sz_fuxi: 'relic_04', sz_nuwa: 'relic_05', sz_haotian: 'relic_06', sz_lianyao: 'relic_07', sz_donghuang: 'relic_08', sz_pangu: 'relic_09', sz_xuanyuan: 'relic_10', sz_hunshi: 'w_niumo', sz_duotian: 'w_satan' };
  function shopPanel() { const IP = G.INKP, RL = G.SZRELIC; SP.s = 0;
    const items = () => SP.tab === 0 ? (RL ? RL.IDS.map(k => ({ k, n: RL.D[k][0], g: RL.find(k), open: RL.unlocked(k) })).sort((a, b) => (b.open ? 1 : 0) - (a.open ? 1 : 0)) : []) : ZYS.map(([n, id]) => ({ n: n.replace(/ ×3$/, ''), id, open: 1 }));
    const tab = (t, i) => ({ t, on: SP.tab === i, f: () => { SP.tab = i; SP.s = 0; G.MENU.scroll.inkzs = 0; } });
    IP.open({ icon: 'shop', title: '代幣兌換', stat: () => ['代幣', String(F().zy_tok || 0)], tabs: () => (zyOpen().length ? [{ t: '挑戰', on: false, f: () => zyPanel() }] : []).concat([tab('器魂勾玉', 0), tab('限時道具', 1)]), draw(a) { const C = IP.C, z = a.z, { lw, rx, rw, hy } = IP.cols(a), L2 = items(); if (!L2.length) return; SP.s = Math.min(SP.s, L2.length - 1); const it = L2[SP.s];
      const top = IP.head(SP.tab === 0 ? '器魂勾玉' : '限時道具', a.x, hy, lw); IP.list('inkzs', a.x, top, lw, a.bot - top - 14 * z, L2.map(q => ({ n: q.n, dim: !q.open, tag: SP.tab ? '×3' : !q.open ? '未開放' : q.g ? q.g.t + ' 階' : '', tagc: q.g ? C.up : C.dim })), SP.s, i => { SP.s = i; });
      const mw = rx - a.x - lw; if (mw > 90 * z) IP.pic('ic_sz_' + (SP.tab ? it.id.slice(3) : ZIC[it.k]), a.x + lw + mw / 2, a.y + a.h * .5, Math.min(mw * .72, 120 * z), it.open ? 1 : .45);
      const g = it.g, bh = IP.BH(), by = a.bot - bh - 4 * z, bw = Math.min(rw, 184 * z), bx = rx + (rw - bw) / 2; let y = IP.name(it.n, rx, a.y + 48 * z, rw, g ? g.t + ' 階' : null, 21) + 2 * z;
      if (SP.tab === 1) { const d0 = G.ITEMS && G.ITEMS.IT[it.id]; if (d0) y = IP.para(d0.d, rx, y, rw, 13.5) + 6 * z; y = IP.row('一次換', '3 個', rx, y, rw, IP.rh()); IP.row('花費', '代幣 6 枚', rx, y, rw, IP.rh());
        const ok = (F().zy_tok || 0) >= 6; IP.btn(bx, by, bw, bh, '兌換', () => { if (zyPay(6) && G.ITEMS) { G.ITEMS.add(it.id, 3); G.UI.toast('換到了 ' + it.n + ' ×3'); } }, ok ? 'main' : 'off'); return; }
      const lines = g ? G.MAGA.HI[it.k][4](g).map(q => q[0]) : [RL.D[it.k][3] + '（1 階）', RL.D[it.k][4](1), '◇ 3 階：' + RL.D[it.k][5], '◇ 5 階專屬：' + RL.D[it.k][6], '◇ 9 階：' + RL.D[it.k][7]];
      const lim = by - y - 4 * z, est = s => { G.ctx.font = '700 ' + s * G.FS() + 'px ' + G.FONT_S; return lines.reduce((n, t) => n + G.wrap(t, rw).length, 0) * s * 1.42 * G.FS() + lines.length * 2 * z; }; let fsz = 13; while (fsz > 10 && est(fsz) > lim) fsz -= .5;
      lines.forEach((t, i) => { y = IP.para(t, rx, y, rw, fsz, t[0] === '◆' ? C.up : t[0] === '◇' ? C.sub : C.ink, fsz * 1.42, i === 0 ? 900 : 700) + 2 * z; });
      if (!it.open) return IP.btn(bx, by, rw < bw ? rw : bw, bh, it.k === 'sz_hunshi' ? '打倒牛魔王後開放' : it.k === 'sz_duotian' ? '打倒撒旦後開放' : '器冢第 ' + ({ sz_kongtong: 1, sz_shennong: 2, sz_fuxi: 3, sz_nuwa: 4, sz_kunlun: 5, sz_lianyao: 6, sz_haotian: 7, sz_pangu: 8, sz_donghuang: 9, sz_xuanyuan: 10 })[it.k] + ' 層後開放', null, 'off');
      if (!g) return IP.btn(bx, by, bw, bh, '購買　' + RL.PRICE + ' 枚', () => { if (RL.find(it.k)) return; if (zyPay(RL.PRICE) && !RL.buy(it.k)) zyRefund(RL.PRICE); }, (F().zy_tok || 0) >= RL.PRICE ? 'main' : 'off');
      if (g.t >= RL.tMax()) return IP.btn(bx, by, bw, bh, g.t >= 9 ? '最高品階' : '器冢全破後開放', null, 'off');
      const c = RL.upCost(g.t); IP.btn(bx, by, bw, bh, '升一階　' + c + ' 枚', () => { const g2 = RL.find(it.k); if (!g2 || g2.t >= RL.tMax()) return; const c2 = RL.upCost(g2.t); if (zyPay(c2) && !RL.up(it.k)) zyRefund(c2); }, (F().zy_tok || 0) >= c ? 'main' : 'off'); } }); }
  const rnd2 = G.FN.pick;
  /* 天京城內：昭寧常駐（尾聲之後），兇獸懸賞 */
  FREE.push({ id: 'szzn', map: 'SZ05', when: () => !!F().ep_tianjing, near: 'zn', r: 220, label: '昭寧公主', repeat: 1, walkIn: 1, cast: [{ k: 'zn', u: U_ZN, name: '昭寧公主', at: [1120, 620], face: -1 }],
    beats: () => [{ say: L(() => { const n = G.SZWEV && G.SZWEV.BT ? G.SZWEV.BT().claim.length : 0;
        const d9 = !n && Math.random() < 0.65 ? G.AMB.dayLine({ name: '昭寧公主' }) : null;
        return [...(d9 || [昭(n ? '（看見你們，眼睛一亮）回來啦！兇獸的懸賞，我替你們留著。' : rnd2(['（翻著一疊公文）……又溜出來了。別跟裴大人說。', '外面的兇獸，我都記在這裡。打倒了，就來找我領賞。', '天京這幾天很安靜。……是你們的功勞。']))]),
          { choice: [{ label: '兇獸懸賞', then: [{ do: () => G.STORY.later(2, () => G.SZWEV && G.SZWEV.bountyPanel()) }] }, { label: '沒事', then: [] }] }]; }) }] });
  /* 器紋：給 354 用（世界頭目 5% 掉落）——通關後、跟凌寒說過話、還沒開器冢時，掉這一區還缺的那一枚 */
  G.SZMK = { give: () => { if (!told() || F().qz_open) return false; const k = regionOf(SC.id); if (!k || marks()[k]) return false; marks()[k] = 1; G.SAVE.markDirty(); G.UI.banner('取得　' + MK[k][0], '器紋 ' + markN() + '／10'); return true; } };
  /* r3.773.0：器紋提示——通關後、和凌寒說過話（r3.775.0）、還沒交給凌寒前，走進還缺器紋的區域時，背包裡已有的器紋會發出微光（一張圖一次） */
  K.LOCKS.push(id => { const f = F(); if (!told() || f.qz_open) return; const mk = f.qz_marks || {}; if (!Object.keys(mk).length) return;
    for (const k in MK) if (MK[k][1].includes(id) && !mk[k]) { G.STORY.later(60, () => { if (SC.id !== id) return; fx({ x: G.H.x, y: G.H.y - 70, face: 1 }, 'holy_glint', 40); G.UI.toast('背包裡的器紋微微發光——這一帶還有一枚「' + MK[k][0] + '」'); }); return; } });
  /* r3.773.0：牛魔王　6 分鐘狂暴（前 30 秒喊話）；大白牛時，避火珠的冷光圈是唯一安全的地方（圈外每秒燒 3% 生命；冷光每 8 秒換位置） */
  (function nmWatch() { let t0 = 0, warned = 0, raged = 0, cx = 0, cy = 0, mv = 0;    /* 測試用 */
    setInterval(() => { try { const B = G.BOSS, enc = B && B.enc; if (SC.id !== 'SZ51' || !enc || enc.done || !/^sz_niumo/.test(enc.id || '')) { t0 = 0; warned = raged = 0; return; }
      if (G.DLG && G.DLG.active()) return; const e = enc.units[0], H2 = G.H; if (!e || e.st === 'dead') return; if (!t0) t0 = G.t; const sec = (G.t - t0) / 60;
      if (!warned && sec >= 330) { warned = 1; G.DLG.start(L(...G.LN('351_sz_story2.77'))()); }
      if (!raged && sec >= 360) { raged = 1; e.atk = Math.round(e.atk * 1.6); G.SC.shake = 10; G.UI.banner('火焰山　全面燃燒', '牛魔王的攻擊大幅提升'); }
      if (enc.id === 'sz_niumo_bull') { const k2 = G.HERO_H * SC.depth(H2.y) * 1.1;
        if (!cx || ++mv >= 16) { mv = 0; const pts = [[700, 640], [1050, 600], [1350, 660], [900, 720], [1200, 720]]; const q = pts[Math.floor(Math.random() * pts.length)]; cx = q[0]; cy = q[1]; }
        if (B.api && B.api.circle && mv % 2 === 0) B.api.circle(cx, cy, k2, 62, '120,200,255'); if (mv % 4 === 0) fx({ x: cx, y: cy, face: 1 }, 'frost_breath', 40);
        if (H2.hp > 0 && !(H2.inv > 0) && Math.hypot(H2.x - cx, (H2.y - cy) * 1.8) > k2 + 16 && mv % 2 === 1) { H2.hp = Math.max(1, H2.hp - Math.ceil(H2.hpMax * 0.03)); if (Math.random() < 0.4) fx({ x: H2.x, y: H2.y - 20, face: 1 }, 'fire_burst', 25); }
        if (raged && mv % 2 === 1 && Math.hypot(H2.x - cx, (H2.y - cy) * 1.8) > k2 + 16) H2.hp = Math.max(1, H2.hp - Math.ceil(H2.hpMax * 0.02)); } else { cx = 0; } } catch (x) {} }, 500); })();
  /* ---------- 牛魔王 ---------- */
  const 鐵 = t => say('sz_folk_smith', t);
  (function nmIds() { const ID = G.ID; if (!ID || !ID.CH) return G.WAIT(nmIds, 60); ID.CH.sz_niumo_who = { id: 'sz_niumo_who', n: '牛魔王', bust: 'niumo', names: [] }; ID.CH.sz_satan_who = { id: 'sz_satan_who', n: '撒旦', bust: 'satan', names: [] }; ID.CH.sz_satan_f = { id: 'sz_satan_f', n: '撒旦', bust: 'satan_fallen', names: [] }; })();
  FREE.push({ id: 'sznm0', map: 'SZ22', when: () => done2() && !F().nm_rumor, near: null, cast: [{ k: 'ck', u: U_COOK, name: '伙夫', at: [1150, 620], face: 1 }, { k: 'mx', u: U_MENG, name: '蒙驍', at: [1300, 600], face: -1 }, { k: 'sm', u: 'n_sz_folk_smith', name: '鐵匠', at: [1000, 640], face: 1 }],
    beats: () => [{ say: L(...G.LN('sznm0.1')) }], done: () => flag('nm_rumor') });
  FREE.push({ id: 'sznm1', map: 'SZ22', when: () => F().nm_rumor && !F().nm_token, near: 'sm', r: 200, label: '鐵匠', repeat: 1, walkIn: 1, cast: [{ k: 'sm', u: 'n_sz_folk_smith', name: '鐵匠', at: [1000, 640], face: 1 }],
    beats: () => [{ say: L(() => F().nm_horn && F().nm_leaf && F().nm_pearl ? [...G.LN('sznm1.1'), { do: () => { F().nm_token = 1; G.SAVE.markDirty(); toastItem('平天令'); if (G.SZM_EXITS) G.SZM_EXITS(); } }]
        : [...G.LN('sznm1.2'), 鐵('還差：' + [!F().nm_horn && '荒漠那個大傢伙的牛角', !F().nm_leaf && '醉仙湖底老芭蕉的葉子', !F().nm_pearl && '天池底下那位仙女的不怕火的珠子'].filter(Boolean).join('、') + '。')]) }] });
  FREE.push({ id: 'sznm2', map: 'SZ45', when: () => F().nm_rumor && !F().nm_leaf, near: 'jg', r: 220, label: '鮫人少女', walkIn: 1, cast: [{ k: 'jg', u: 'n_sz_jiao_girl', name: '鮫人少女', at: [1100, 620], face: -1 }],
    beats: () => [{ say: L(...G.LN('sznm2.1')) }], done: () => { flag('nm_leaf'); toastItem('芭蕉扇葉'); } });
  FREE.push({ id: 'sznm3', map: 'SZ51', when: () => !FB.on && F().nm_token && !F().nm_clear, near: null, cast: [],
    beats: (C, m) => [{ fn: () => bStand(m, 'nm', 'b_sz_niumo', 'nm_idle', '牛魔王', 1050, 600, -1, 1.5), wait: 5 }, { until: () => m.C.nm && m.C.nm.u, late: () => 0, wait: 300 },
      { say: L({ do: () => { if (G.SZFX) G.SZFX.cue('fireSplit'); } }, ...G.LN('sznm3.1'), X('好熱……'), P('hayate', '這裡的風，全是燙的。'), ...G.LN('sznm3.2')) },
      { fn: () => { bGone(m, 'nm'); freeBoss('SZ51', 'sz_niumo', [1050, 620], 10, [[0.55, G.LN('sznm3.3')]], () => afterTalk(G.LN('sznm3.4'), () => { flag('nm_clear'); toastItem('混鐵棍、灰燼之羽'); G.UI.banner('稱號「平天」', ''); titleNow(); })); }, wait: 2 }] });
  /* ---------- 撒旦 ---------- */
  const saReady = () => F().nm_clear && F().zy_clear && F().qz_clear;
  FREE.push({ id: 'szsa0', map: 'SZ39', when: () => saReady() && !F().sa_open, near: null, cast: [{ k: 'ly', u: U_LY, name: '黎鳶', from: [1000, 560], at: [760, 620], face: -1 }, LH2([600, 600]), standIn('nw', 'nuwa', '女媧', [520, 620], 1)],
    beats: () => [{ say: L({ do: () => { if (G.SZFX) G.SZFX.cue('crack'); } }, ...G.LN('szsa0.1')) }],
    done: () => { flag('sa_open'); if (G.SZM_EXITS) G.SZM_EXITS(); } });
  FREE.push({ id: 'szsa1', map: 'SZ52', when: () => !FB.on && F().sa_open && !F().sa_clear, near: null, cast: [],
    beats: (C, m) => [{ say: L(...G.LN('szsa1.1'), X('（握著蒼真的袖子）……這些畫，是從上往下刻的。'), X('好像有人在告訴後面來的人：「所有的東西，最後都會沉到這裡。」')) },
      { fn: () => bStand(m, 'st', 'b_sz_satan', 'st_idle', '撒旦', 1050, 600, -1, 1.7), wait: 5 }, { until: () => m.C.st && m.C.st.u, late: () => 0, wait: 300 },
      { say: L(...G.LN('szsa1.2')) },
      { fn: () => { bGone(m, 'st'); freeBoss('SZ52', 'sz_satan', [1050, 620], 14, [[0.55, G.LN('szsa1.3')],
          [0.3, G.LN('szsa1.4')], [0.12, G.LN('szsa1.5')]], () => afterTalk(G.LN('szsa1.6'), () => { flag('sa_back'); goMap('SZ39', [960, 540]); })); }, wait: 2 }] });
  FREE.push({ id: 'szsa2', map: 'SZ39', when: () => F().sa_back && !F().sa_clear, near: null, cast: [{ k: 'ly', u: U_LY, name: '黎鳶', at: [960, 560], face: 1 }, LH2([1100, 580]), standIn('nw', 'nuwa', '女媧', [800, 600], 1)],
    beats: () => [{ say: L(...G.LN('szsa2.1'),
        { do: () => { if (G.SZFX) G.SZFX.cue('seal'); } }, ...G.LN('szsa2.2'), X('（坐在地上，看著上面的天）……天好亮。')) }],
    done: () => { flag('sa_clear'); delete F().sa_open; G.SAVE.markDirty(); if (G.SZM_EXITS) G.SZM_EXITS(); toastItem('墮天大劍'); G.UI.banner('稱號「深淵之底」', ''); titleNow(); } });

  /* ======================= 地圖事件（台詞稿 2026-12-16_0950_SZ_MAPEVENT_SCRIPT_v1 v1.1） =======================
   * 進圖時判定：10%，同一張圖第 8 次保底（觸發後歸零）；一次進圖最多一個。先抽還沒演過的一次性事件，都演過再抽可重複的（同一人不連續、同組變化輪流）。
   * 用站位劇情（FREE）演：女媧、伏羲沒有圖也能用光點。獎勵道具還沒有實體 → 先跳提示（清單記在 ART_PENDING）。 */
  const MV = () => { const s = G.SAVE.data; return s.mev_sz = s.mev_sz || { rep: {}, cnt: {}, last: '' }; };
  const evDone = id => !!F()['mev_sz_' + id], evMark = id => { F()['mev_sz_' + id] = 1; G.SAVE.markDirty(); };
  const repN = (g, n) => { const r = MV().rep; const i = (r[g] || 0) % n; r[g] = i + 1; G.SAVE.markDirty(); return i; };
  const 說 = t => say('sz_folk_storyteller', t);
  const KID = 'n_sz_folk_jiuli_child', TELLER = 'n_sz_folk_storyteller', TOWNS = ['SZ01', 'SZ04', 'SZ14', 'SZ22', 'SZ28', 'SZ34', 'SZ38'];
  const TOWNSEE = { SZ01: '琅琊港的船', SZ04: '城外的市集', SZ14: '神農架的藥田', SZ22: '荒漠的駱駝', SZ28: '醉仙湖的客棧', SZ34: '九黎的吊腳樓', SZ38: '雲上的城' };
  const TOWNFOOD = { SZ01: '海鹽餅', SZ04: '糖葫蘆', SZ14: '藥膳湯', SZ22: '烤羊肉', SZ28: '醉蝦', SZ34: '楓葉糕', SZ38: '酥油茶' };
  const pre = () => !F().sz16_merge, aft = () => done2(), mevFight = (title, waves, cb) => { if (G.MEV && G.MEV.fight) G.MEV.fight(title, waves, cb); else cb(); };
  const reward = n => { G.UI.toast('獲得　' + n); try { SZI.get(n); } catch (x) {} };
  /* who：同一人不連續；once：一次性；maps；cond；cast(map)；beats(C, m, map) 回傳 beats；end：演完要做的事 */
  const EVS = [
    { id: 'A1', who: '洛千機', once: 1, maps: ['SZ03'], cond: () => F().sz2_gate && pre(), cast: () => [{ k: 'lu', u: U_LUO, name: '洛千機', at: [900, 640], face: -1 }, { k: 'k1', u: KID, name: '小孩', at: [1000, 650], face: -1 }],
      lines: () => [...G.LN('A1.1'),
        { choice: [{ label: '小孩吹得好', then: G.LN('A1.2') }, { label: '洛千機吹得好', then: G.LN('A1.3') }] },
        () => F().sz_trust === 1 ? G.LN('A1.4') : null] },
    { id: 'A2', who: '李長歌', once: 1, maps: ['SZ27'], cond: () => F().sz12_tower && !F().sz16_price, cast: () => [LIa([900, 640])],
      lines: () => [...G.LN('A2.1'), X('李長歌大人……會著涼的。')(), ...G.LN('A2.2')], end: () => reward('醉仙酒 ×1') },
    { id: 'A3', who: '昭寧公主', once: 0, perMap: 1, maps: TOWNS, cond: m => F().wr_done && !F()['mev_sz_A3_' + m], cast: () => [{ k: 'zn', u: U_ZN, name: '斗笠少年', at: [900, 630], face: -1 }],
      lines: m => [...G.LN('A3.1'), X('……那個人，是不是昭寧？')(), ...G.LN('A3.2'),
        昭('我想看看' + (TOWNSEE[m] || '這裡') + '長什麼樣子。看完就回去。'), ...G.LN('A3.3')],
      end: m => { F()['mev_sz_A3_' + m] = 1; reward('昭寧的謝禮'); if (TOWNS.every(t => F()['mev_sz_A3_' + t])) { evMark('A3'); G.UI.banner('稱號「公主的護衛」', ''); titleNow(); } } },
    { id: 'A4', who: '屠剛', once: 1, maps: ['SZ03'], cond: () => F().sz7_helian, cast: () => F().sz_tugang === 'spare' ? [{ k: 'tg', u: U_TG, name: '屠剛', at: [900, 640], face: -1 }] : [{ k: 'zn', u: U_ZN, name: '昭寧公主', at: [900, 630], face: -1 }],
      lines: () => F().sz_tugang === 'spare' ? G.LN('A4.1')
        : G.LN('A4.2'),
      fight: () => F().sz_tugang === 'spare' ? ['山賊殘部', [{ t: ['sz_bandit_second'], n: 4 }, { t: ['sz_bandit_second'], n: 5 }], G.LN('A4.3')] : null },
    { id: 'A5', who: '蒙驍', once: 1, maps: ['SZ23'], cond: () => F().sz7_helian, cast: () => [{ k: 'mx', u: U_MENG, name: '蒙驍', at: [900, 640], face: -1 }],
      lines: () => G.LN('A5.1'),
      fight: () => ['沙鬼', [{ t: ['sz_shagui_blade', 'sz_shagui_bow'], n: 5 }, { t: ['sz_shagui_blade'], n: 4, elite: '沙鬼隊長', eliteT: 'sz_shagui_rider', eliteSub: '還在等命令的騎兵' }], G.LN('A5.2')] },
    { id: 'A6', who: '禽小鈴', once: 1, maps: ['SZ06'], cond: () => F().mo_kogong, cast: () => [{ k: 'ql', u: U_QL, name: '禽小鈴', at: [900, 640], face: -1 }],
      lines: () => G.LN('A6.1'), game: () => 'bird',
      post: () => G.LN('A6.2'), end: () => reward('機關零件 ×3') },
    { id: 'A7', who: '女媧', once: 1, maps: ['SZ19'], cond: () => F().sz15_vow && !F().sz16_siege, cast: () => [standIn('nw', 'nuwa', '女媧', [860, 580], -1), standIn('fx', 'fuxi', '伏羲', [960, 590], -1)],
      lines: () => [...G.LN('A7.1'),
        { choice: [{ label: '出聲', then: G.LN('A7.2') }, { label: '悄悄離開', then: G.LN('A7.3') }] }] },
    /* ---------- 通關後一次性 ---------- */
    { id: 'B1', who: '李長歌', once: 1, maps: ['SZ27'], cond: () => aft(), cast: () => [LIa([900, 640])],
      lines: () => { const f = F(), n = ['b1_gourd', 'b1_tassel', 'b1_blade'].filter(k => f[k]).length; if (!f.b1_start) return [...G.LN('B1.1'), { do: () => { F().b1_start = 1; G.SAVE.markDirty(); } }, ...G.LN('B1.2')];
        return [李(n < 3 ? '找到了嗎？……不急。' : '（揮出那一招）……「一劍長歌」。'), ...(n >= 3 ? G.LN('B1.3') : [])]; },
      done: () => ['b1_gourd', 'b1_tassel', 'b1_blade'].every(k => F()[k]), end: () => { if (['b1_gourd', 'b1_tassel', 'b1_blade'].every(k => F()[k])) reward('李長歌的劍穗（飾品）'); } },
    { id: 'B2', who: '姜芷', once: 1, maps: ['SZ15'], cond: () => aft() && F().sz_pill === 'jiang', cast: () => [{ k: 'jz', u: U_JZ, name: '姜芷', at: [900, 640], face: -1 }],
      lines: () => G.LN('B2.1'),
      fight: () => ['守草的大蛇', [{ t: ['sz_huashe'], n: 3, elite: '巴蛇', eliteT: 'sz_bashe', eliteSub: '守著藥草的大蛇' }], G.LN('B2.2')] },
    { id: 'B3', who: '黎鳶', once: 1, maps: ['SZ37'], cond: () => aft(), cast: () => [{ k: 'ly', u: U_LY, name: '黎鳶', at: [900, 620], face: -1 }],
      lines: () => G.LN('B3.1'),
      fight: () => ['深淵之物', [{ t: ['sz_abyss_crawler'], n: 5 }, { t: ['sz_abyss_crawler'], n: 6 }], G.LN('B3.2')] },
    { id: 'B4', who: '凌寒', once: 1, maps: ['SZ12'], cond: () => aft(), cast: () => [LH2([860, 620]), standIn('nw', 'nuwa', '女媧', [940, 600], -1)],
      lines: () => G.LN('B4.1') },
    { id: 'B5', who: '說書人', once: 1, maps: ['SZ05'], cond: () => aft(), cast: () => [{ k: 'st', u: TELLER, name: '說書人', at: [900, 620], face: -1 }],
      lines: () => [...G.LN('B5.1'), X('……蒼真，他講的是我們嗎？')(), ...G.LN('B5.2'),
        { choice: [{ label: '糾正他', then: G.LN('B5.3') }, { label: '讓他講', then: [...G.LN('B5.4'), X('……算了，大家開心就好。')()] }] }], end: () => reward('說書人的話本（收藏品）') },
    { id: 'B6', who: '鮫人少女', once: 1, maps: ['SZ27'], cond: () => aft(), cast: () => [{ k: 'jg', u: 'n_sz_jiao_girl', name: '鮫人少女', at: [900, 620], face: -1 }],
      lines: () => [...G.LN('B6.1'),
        { choice: [{ label: '帶她逛', then: [nar('（她披著' + (xueHere() ? '小雪' : '白丸找來') + '的外衣，逛了一圈。）'), ...G.LN('B6.2'), X('糖葫蘆！')()] }, { label: '幫她買', then: G.LN('B6.3') }] }] },
    { id: 'B7', who: '女媧', once: 1, maps: ['SZ27'], cond: () => aft(), cast: () => [standIn('nw', 'nuwa', '女媧', [900, 600], -1), { k: 'k1', u: KID, name: '小孩', at: [1000, 640], face: -1 }],
      lines: () => G.LN('B7.1'), end: () => reward('泥人・蒼真（收藏品）') },
    { id: 'B8', who: '伏羲', once: 1, maps: ['SZ04'], cond: () => aft(), cast: () => [standIn('fx', 'fuxi', '伏羲', [900, 600], -1), { k: 'k1', u: KID, name: '小孩', at: [1000, 640], face: -1 }],
      lines: () => [...G.LN('B8.1'),
        X('伏羲大人，說好的事情就好……')(), ...G.LN('B8.2')] },
    { id: 'B9', who: '伏羲', once: 1, maps: ['SZ15'], cond: () => aft(), cast: () => [standIn('fx', 'fuxi', '伏羲', [900, 600], -1)],
      lines: () => { const f = F(); if ((f.b9_wood || 0) < 3) return [...G.LN('B9.1'), 羲('神農架有一種桐木，敲起來聲音很好。幫我找 3 塊。（已有 ' + (f.b9_wood || 0) + ' 塊）')];
        return G.LN('B9.2'); }, done: () => (F().b9_wood || 0) >= 3, end: () => { if ((F().b9_wood || 0) >= 3) G.UI.toast('伏羲彈琴的地方，變成了休息點'); } },
    { id: 'B10', who: '女媧', once: 1, maps: ['SZ34'], cond: () => aft(), cast: () => [standIn('nw', 'nuwa', '女媧', [700, 600], 1), { k: 'ly', u: U_LY, name: '黎鳶', at: [1100, 640], face: -1 }, { k: 'su', u: U_SU, name: '黎素心', at: [1200, 630], face: -1 }],
      lines: () => [...G.LN('B10.1'),
        { choice: [{ label: '帶她過去', then: [{ do: () => { F().b10_join = 1; G.SAVE.markDirty(); } }, ...G.LN('B10.2')] }, { label: '陪她看', then: G.LN('B10.3') }] }],
      done: () => !!F().b10_join },
    /* ---------- 可重複 ---------- */
    { id: 'C1', who: '壺公', maps: ['SZ19', 'SZ38', 'SZ40'], cond: () => F().sz15_five, cast: () => [KG([900, 620], -1)],
      lines: () => { const c = F().c1_fix = (F().c1_fix || 0) + 1; return [[...G.LN('C1.1'), say('qin_xiaoling', '（遠遠的聲音）第' + (c + 7) + '次！')], G.LN('C1.2'), G.LN('C1.3'), G.LN('C1.4')][repN('C1', 4)].concat([nar('（拿機關零件替他修好了。壺公修理次數：' + c + '）')]); }, end: () => reward('機關零件 ×1') },
    { id: 'C2', who: '昭寧公主', maps: TOWNS, cond: () => evDone('A3'), cast: () => [{ k: 'zn', u: U_ZN, name: '昭寧公主', at: [900, 630], face: -1 }],
      lines: m => [G.LN('C2.1'), [昭('我想吃這裡的' + (TOWNFOOD[m] || '名產') + '。吃完就走！')], G.LN('C2.2'), G.LN('C2.3')][repN('C2', 4)], end: m => reward((TOWNFOOD[m] || '名產') + ' ×1') },
    { id: 'C3', who: '李長歌', maps: ['SZ28'], cond: () => aft(), cast: () => [LIa([880, 630])],
      lines: () => [G.LN('C3.1'), G.LN('C3.2'), G.LN('C3.3'), G.LN('C3.4'), G.LN('C3.5')][repN('C3', 5)], end: () => reward('醉仙酒 ×1') },
    { id: 'C4', who: '屠剛', maps: ['SZ03'], cond: () => evDone('A4'), cast: () => F().sz_tugang === 'spare' ? [{ k: 'tg', u: U_TG, name: '屠剛', at: [900, 640], face: -1 }] : [{ k: 'so', u: 'n_sz_frontier_soldier', name: '官兵', at: [900, 640], face: -1 }],
      lines: () => F().sz_tugang === 'spare' ? [G.LN('C4.1'), G.LN('C4.2'), G.LN('C4.3')][repN('C4s', 3)]
        : [G.LN('C4.4'), G.LN('C4.5'), G.LN('C4.6')][repN('C4k', 3)], end: () => { F().sz_disc = Date.now() + 600000; G.SAVE.markDirty(); reward('通行商人折扣：神州的店八折（10 分鐘）'); } },
    { id: 'C5', who: '蒙驍', maps: ['SZ23'], cond: () => evDone('A5'), cast: () => [{ k: 'mx', u: U_MENG, name: '蒙驍', at: [900, 640], face: -1 }],
      lines: () => { const i = repN('C5', 3); return [[...G.LN('C5.1'), { do: () => { F().c5_fight = 1; } }], G.LN('C5.2'), G.LN('C5.3')][i]; },
      fight: () => F().c5_fight ? ['探路的沙鬼', [{ t: ['sz_shagui_blade', 'sz_shagui_bow'], n: 4 }], null] : null, end: () => { F().c5_fight = 0; reward('拒馬關軍糧 ×1'); } },
    { id: 'C6', who: '禽小鈴', maps: ['SZ40', 'SZ06'], cond: () => evDone('A6'), cast: () => [{ k: 'ql', u: U_QL, name: '禽小鈴', at: [900, 640], face: -1 }],
      lines: () => { const i = F().c6_i = repN('C6', 4); return [G.LN('C6.1'), G.LN('C6.2'), G.LN('C6.3'), G.LN('C6.4')][i]; },
      game: () => F().c6_i === 1 ? 'bird' : null, post: () => F().c6_i === 1 ? G.LN('C6.5') : null,
      end: () => { if (F().c6_i === 3) mevBuff('atk', 10, '小鈴的機關：攻擊 +10%'); reward('機關零件 ×1'); } },
    { id: 'C7', who: '女媧', maps: ['SZ27', 'SZ34'], cond: () => evDone('B7'), cast: () => [standIn('nw', 'nuwa', '女媧', [900, 600], -1)],
      lines: () => [G.LN('C7.1'), G.LN('C7.2'), G.LN('C7.3')][repN('C7', 3)],
      end: () => { const L2 = ['小雪', '白丸', '葛葉', '茨木', '颯', '汐音', '源賴光', '役小角', '建御雷', '黎鳶', '李長歌', '昭寧']; const i = F().c7_n = (F().c7_n || 0) + 1; if (i <= L2.length) reward('泥人・' + L2[i - 1] + '（收藏品）'); if (i === L2.length) G.UI.banner('稱號「女媧的泥人」', ''); titleNow(); } },
    { id: 'C8', who: '伏羲', maps: ['SZ04', 'SZ05'], cond: () => evDone('B8'), cast: () => [standIn('fx', 'fuxi', '伏羲', [900, 600], -1)],
      lines: () => { const i = F().c8_i = Math.floor(Math.random() * 4); return [...G.LN('C8.1'), G.LN('C8.3')[i], ...G.LN('C8.2')]; },
      end: () => { const i = F().c8_i; if (i === 0) { mevBuff('gold', 30, '大吉：打倒妖怪掉的錢 +30%'); mevBuff('exp', 15, ''); } else if (i === 1) mevBuff('mspd', 15, '吉：移動速度 +15%'); else if (i === 3) mevOmen(); } },
    { id: 'C9', who: '黎鳶', maps: ['SZ37'], cond: () => evDone('B3'), cast: () => [{ k: 'ly', u: U_LY, name: '黎鳶', at: [900, 620], face: -1 }],
      lines: () => { const i = repN('C9', 4); F().c9_fight = i === 0 ? 1 : 0; return [G.LN('C9.1'), G.LN('C9.2'), G.LN('C9.3'), G.LN('C9.4')][i]; },
      fight: () => F().c9_fight ? ['特別大的深淵之物', [{ t: ['sz_abyss_crawler'], n: 3, elite: '特別大的深淵之物', eliteT: 'sz_abyss_crawler', eliteSub: '從門旁邊的地爬出來', eliteK: 6 }], null] : null, end: () => reward('九黎的乾糧 ×1') },
    { id: 'C10', who: '說書人', maps: ['SZ05'], cond: () => evDone('B5'), cast: () => [{ k: 'st', u: TELLER, name: '說書人', at: [900, 620], face: -1 }],
      lines: () => { const T = ['琅琊港', '天京', '山脈', '長白山', '神農架', '崑崙', '荒漠', '九黎', '醉仙湖', '妖界', '高原', '香格里拉', '無盡深淵']; return [說('話說上一回——' + T[repN('C10', T.length)] + '那一段！'), ...G.LN('C10.1')]; }, end: () => reward('銅錢') },
    { id: 'C11', who: '姜芷', maps: ['SZ14', 'SZ15'], cond: () => evDone('B2'), cast: () => [{ k: 'jz', u: U_JZ, name: '姜芷', at: [900, 640], face: -1 }],
      lines: () => [G.LN('C11.1'), G.LN('C11.2'), G.LN('C11.3')][repN('C11', 3)], end: () => reward('回復藥 ×2') },
    { id: 'C12', who: '鮫人少女', maps: ['SZ27'], cond: () => evDone('B6'), cast: () => [{ k: 'jg', u: 'n_sz_jiao_girl', name: '鮫人少女', at: [900, 620], face: -1 }],
      lines: () => [G.LN('C12.1'), G.LN('C12.2'), G.LN('C12.3')][repN('C12', 3)], end: () => reward('鮫人珍珠 ×1') }];
  /* 李長歌的舊物、伏羲的桐木：在對應地圖打怪時撿到（B1、B9 開始後） */
  (function oldItems() { const R = G.RPG; if (!R || !R.onKill) return G.WAIT(oldItems, 100); const k0 = R.onKill; R.onKill = function (e) { const r = k0.apply(this, arguments); try { const f = F(), id = SC.id;
      if (f.b1_start) { const T = { SZ04: ['b1_gourd', '天京茶館的酒葫蘆'], SZ05: ['b1_gourd', '天京茶館的酒葫蘆'], SZ26: ['b1_tassel', '真綠洲的劍穗'], SZ24: ['b1_tassel', '真綠洲的劍穗'], SZ33: ['b1_blade', '涿鹿的斷刀'], SZ35: ['b1_blade', '涿鹿的斷刀'] }[id];
        if (T && !f[T[0]] && Math.random() < 0.08) { f[T[0]] = 1; G.SAVE.markDirty(); toastItem(T[1]); } }
      if (id === 'SZ15' && evDone('B9') === false && f.mev_sz_B9_on && (f.b9_wood || 0) < 3 && Math.random() < 0.12) { f.b9_wood = (f.b9_wood || 0) + 1; G.SAVE.markDirty(); toastItem('桐木（' + f.b9_wood + '／3）'); } } catch (x) {} return r; }; })();
  /* ---------- r3.773.0：地圖事件的效果 ----------
   * mevBuff：10 分鐘增益（G.BUFF，跟茶點一樣每個來源各自計時）；mevOmen：伏羲說「凶」→ 30～90 秒後頭上掉東西（扣一成血，不會死）
   * 商人折扣：神州地圖的店，買東西退兩成（期限 10 分鐘，存在 F().sz_disc）
   * 抓傳信鳥：木頭小鳥（福金的圖染成木色）停在附近，走過去碰到牠就飛走換地方；第三次抓到。8 秒沒碰到也會換地方 */
  const MEVT = 36000;
  const mevBuff = (k, v, msg) => { const f = F(), B2 = f.mev_buf = f.mev_buf || {}; B2[k] = [v, Date.now() + 600000]; G.SAVE.markDirty(); if (G.BUFF) G.BUFF.add(k, v, MEVT, 'mev_' + k); if (msg) G.UI.toast(msg + '（10 分鐘）'); };
  /* 換圖會清空增益（02_scene）→ 進圖後把還沒到期的補回去（照剩下的時間） */
  K.LOCKS.push(() => setTimeout(() => { try { const B2 = F().mev_buf; if (!B2 || !G.BUFF) return; const now = Date.now(); for (const k in B2) { const [v, until] = B2[k], left = until - now; if (left > 0) G.BUFF.add(k, v, Math.round(left / 1000 * 60), 'mev_' + k); else delete B2[k]; } } catch (x) {} }, 50));
  const mevOmen = d => { const t = d || 1800 + Math.floor(Math.random() * 3600); G.STORY.later(t, () => { const H2 = G.H; if (!H2 || H2.hp <= 0 || !/^SZ/.test(SC.id)) return; H2.hp = Math.max(1, H2.hp - Math.round(H2.hpMax * 0.1));
      fx({ x: H2.x, y: H2.y - 80, face: 1 }, 'kick_impact', 30); G.SC.shake = 4; G.UI.toast('頭上掉下一顆大松果！……伏羲說的都是實話。'); }); };
  (function disc() { let g0 = null, sh = null; setInterval(() => { try { const S2 = G.SHOP, d = G.RPG && G.RPG.d && G.RPG.d(); if (!S2 || !d) return; const open = !!(G.MENU && G.MENU.shop) || !!S2.cur;
      const on = open && /^SZ/.test(SC.id) && (F().sz_disc || 0) > Date.now(); if (!on) { g0 = null; return; } if (g0 === null || sh !== S2.cur) { g0 = d.gold; sh = S2.cur; return; }
      if (d.gold < g0) { const back = Math.round((g0 - d.gold) * 0.2); d.gold += back; G.SAVE.markDirty(); G.UI.toast('商人折扣：退回 ' + back + ' 錢'); } g0 = d.gold; } catch (x) {} }, 100); })();
  const BIRD = { on: 0, n: 0, o: null, owner: null, t: 0 };
  (function bw() { const d0 = G.drawNpc; if (!d0) return G.WAIT(bw, 80); G.drawNpc = function (n) { if (!n || !n.szWood) return d0.apply(this, arguments); if (!n.u || !n.clip) return; const c = G.ctx, A = G.ANIM, s2 = SC.depth(n.y);
      n.ms = (n.ms || 0) + 16.7; const sc = 1.4 * G.HERO_H * s2 / (n.u.refH || 200), lf = (n.lift || 0) * s2; if (G.shE) G.shE(c, n.x, n.y, 14 * s2, 5 * s2, null, 0.25);
      c.save(); try { c.filter = 'sepia(0.9) saturate(0.7) brightness(0.95)'; } catch (x) {} try { A.draw(n.u, A.frameAt(n.clip, n.ms), n.x, n.y - lf, sc, n.face < 0, 1); } finally { c.restore(); } }; })();   /* 木頭小鳥：自己畫（要能飛高、不自動轉向主角） */
  const birdSpot = () => { const H2 = G.H; for (let k = 0; k < 40; k++) { const a = Math.random() * 6.283, r = 260 + Math.random() * 220, x = Math.max(160, Math.min(1500, H2.x + Math.cos(a) * r)), y = H2.y + Math.sin(a) * r * 0.35;
      if (SC.walkable(x, y)) return [x, y]; } return [H2.x + 200, H2.y]; };
  const birdClip = c => { const o = BIRD.o; if (o && o.u && o.u.act[c]) { o.clip = o.u.act[c]; o.ms = 0; } };
  function birdFly() { const o = BIRD.o; if (!o) return; const [x, y] = birdSpot(); o.fx0 = o.x; o.fy0 = o.y; o.tx = x; o.ty = y; o.ft = 0; o.face = x < o.x ? -1 : 1; birdClip('fly'); BIRD.st = 'fly'; }
  function birdGame(owner) { const H2 = G.H; BIRD.on = 1; BIRD.n = 0; BIRD.t = 0; BIRD.owner = owner; const o = BIRD.o = { name: '木頭小鳥', x: (owner || H2).x, y: (owner || H2).y, face: 1, noName: 1, szWood: 1 };
    G.NPC.push(o); Promise.resolve(G.ANIM.load('n_sz_fujin')).then(u => { if (u && u.act) { o.u = u; birdFly(); } }); G.UI.toast('抓住木頭小鳥三次'); }
  function birdEnd(auto) { const o = BIRD.o; if (o) G.NPC = G.NPC.filter(q => q !== o); BIRD.o = null; if (BIRD.on && auto) G.UI.toast('木頭小鳥自己飛回小鈴手上了'); BIRD.on = 0; }
  setInterval(() => { try { if (!BIRD.on) return; const o = BIRD.o; if (!o || !o.u) return; if (G.DLG && G.DLG.active()) return; BIRD.t++;
      if (BIRD.st === 'fly') { o.ft++; const q = Math.min(1, o.ft / 24), arc = Math.sin(q * Math.PI) * 90; o.x = o.fx0 + (o.tx - o.fx0) * q; o.y = o.fy0 + (o.ty - o.fy0) * q; o.lift = arc;
        if (q >= 1) { o.lift = 0; BIRD.st = 'perch'; o.pt = 0; birdClip('land'); setTimeout(() => { if (BIRD.o === o && BIRD.st === 'perch') birdClip('perch'); }, 700); } return; }
      o.pt = (o.pt || 0) + 1; if (o.pt % 10 === 1) fx({ x: o.x, y: o.y - 40, face: 1 }, 'holy_glint', 20); const H2 = G.H; if (Math.hypot(H2.x - o.x, (H2.y - o.y) * 1.6) < 70) { BIRD.n++; fx(o, 'wing_gust', 30);
        if (BIRD.n >= 3) { G.UI.toast('抓到了！'); birdEnd(0); return; } G.UI.toast('差一點！牠又飛走了（' + BIRD.n + '／3）'); birdFly(); return; }
      if (o.pt > 80) birdFly(); } catch (x) {} }, 100);
  /* 伏羲彈琴的休息點（B9 做完）：SZ15 伏羲坐在原地彈琴，站在旁邊每秒回 3% 生命 */
  const REST = [900, 600];
  K.LOCKS.push(id => { if (id !== 'SZ15' || !evDone('B9') || (F().b9_wood || 0) < 3) return; G.STORY.later(40, () => { if (SC.id !== 'SZ15') return; if (AMB().list.some(n => n.u === 'n_sz_fuxi' && n._szRest)) return;
      HW().add('n_sz_fuxi', REST[0], REST[1], '伏羲', {}).then(n => { if (!n) return; if (SC.id !== 'SZ15') { AMB().remove(n); return; } n._szRest = 1; n.hold = true; n.face = -1; hold(n, 'tell'); }); }); });
  setInterval(() => { try { if (SC.id !== 'SZ15' || !evDone('B9') || (F().b9_wood || 0) < 3) return; const H2 = G.H; if (!H2 || H2.hp <= 0 || Math.hypot(H2.x - REST[0], (H2.y - REST[1]) * 1.6) > 140) return;
      if (H2.hp < H2.hpMax) { H2.hp = Math.min(H2.hpMax, H2.hp + Math.ceil(H2.hpMax * 0.03)); if (Math.random() < 0.5) fx({ x: H2.x, y: H2.y - 60, face: 1 }, 'holy_glint', 30); } } catch (x) {} }, 1000);
  /* 進圖抽事件 */
  const MEVP = { id: null, map: null };
  K.LOCKS.push(id => { MEVP.id = null; MEVP.map = null; if (!/^SZ/.test(id)) return; const c = MV().cnt; c[id] = (c[id] || 0) + 1;
    const ok = e => e.maps.includes(id) && (!e.once || !evDone(e.id)) && (() => { try { return e.cond(id); } catch (x) { return false; } })();
    const cand = EVS.filter(ok); if (!cand.length) return; if (!(Math.random() < 0.1 || c[id] >= 8 || F().mev_force)) return;
    const once = cand.filter(e => e.once || e.perMap), pool0 = once.length ? once : cand.filter(e => e.who !== MV().last), pool = pool0.length ? pool0 : cand;
    const e = pool[Math.floor(Math.random() * pool.length)]; MEVP.id = e.id; MEVP.map = id; c[id] = 0; G.SAVE.markDirty(); });
  /* cast／near 用 getter：等到真的演的時候才看旗標（載入時存檔還沒讀） */
  for (const e of EVS) for (const map of e.maps) FREE.push({ id: 'mev_' + e.id + '_' + map, map, when: () => MEVP.id === e.id && MEVP.map === SC.id && !FB.on, get near() { return e.cast(map)[0].k; }, r: 220, label: e.who, walkIn: 0,
    get cast() { return e.cast(map); }, beats: (C) => [{ say: L(...e.lines(map)) }, { fn: () => { const fg = e.fight && e.fight(); if (!fg) return; FB.on = 1; mevFight(fg[0], fg[1], () => { FB.on = 0; if (fg[2]) G.DLG.start(L(...fg[2])()); }); }, wait: 2 },
      { fn: () => { const g = e.game && e.game(); if (g === 'bird') birdGame(C[e.cast(map)[0].k]); }, wait: 2 }, { until: () => !BIRD.on, late: () => birdEnd(1), wait: 4200 },   /* r3.773.0：抓傳信鳥（最多 70 秒，超過就自己飛回來） */
      { fn: () => { const P2 = e.post && e.post(); if (P2) G.DLG.start(L(...P2)()); }, wait: 2 }, { until: () => !G.DLG.active(), late: () => 0, wait: 3000 }],
    done: () => { MEVP.id = null; MV().last = e.who; if (e.id === 'B9') F().mev_sz_B9_on = 1; if (e.once && !e.perMap && (!e.done || e.done())) evMark(e.id); try { e.end && e.end(map); } catch (x) {} G.SAVE.markDirty(); } });
}));
