/* ==========================================================================
 * 檔案    : js/351_sz_story2.js
 * 版本    : r3.861.0  (2026-12-29)　新鏡頭用到全部地圖（第 2～12 章、探索、任務、副本、外傳、守護之龍、終章；城鎮用等比例縮小）；橋的前排欄杆會遮住人、不能站在欄杆上；地面斜線不再有鋸齒、地圖兩端不再有對稱花紋；59 張地圖改名
 * 舊版    : r3.851.0  (2026-12-26)　第七批任務 45 件、獵魔人亞瑟與塞拉（主線、支線、同行）、道場每件一條規則、終章夜晚、擊退任務補怪
 * 舊版    : r3.846.0  (2026-12-25)　第四批（劍豪的後來 8 段、道場、陌生人）＋後期難度調整＋介面與文字清理
 * 舊版    : r3.840.0  (2026-12-25)　天下爭霸：日期制（年月日、行軍天數、武將占用天數）、委任與出兵方針、出征可帶兵糧與軍資金、圍城斷糧與送糧、電腦會圍城、家臣交辦、多城合攻與改道、地圖部隊與旗幟新圖、據點大小與大地圖顯示、出征頁精簡、城內房屋與小道、居民走動；劇情：任務提示去括號、追蹤一致、海邊營火
 * 舊版    : r3.827.0  (2026-12-22)　劇情模式水墨介面：對話框、選單、店舖、圖鑑、合戰面板；城內縮放移動修正；百鬼夜行兩隻快妖會停下喘氣
 * 舊版    : r3.805.0  (2026-12-18)　招式耗氣；馬車/渡船搭乘鎖修正；通關後湖岸客棧→水中月；神州補圖接上（結界光牆、巴蛇、山𤢖、蚩尤未持斧、楓林封印坑、漁家阿鳶頭痛）；雜兵/精英血量跟巔峰等級、停用舊難度血攻倍率
 * 說明    : 一、接 350 的站位劇情（G.SZK：fn 站位、bossStep 頭目、luoFight 洛千機協戰、LOCKS 進圖鎖出口）。台詞照各段台詞稿（docs 2026-12-16_06xx～09xx）。
 *           二、代用圖 SI（圖到了一次換，只改這張表）：沒有圖的人物先借相近的圖；anim＝頭目圖集當站位人物（hk＝身高倍率，已換算成約一個人高）。
 *              缺圖清單同步記在 docs/2026-12-16_1255_SZ_ART_PENDING。
 *           三、每段一個任務（sz4…）：after 串前一段；選擇只能一次，選完立刻存檔。
 * 旗標    : 第四段 sz4_hut／sz4_wind／sz4_fairy／sz4_ask／sz_trust（1 信／0 不信）／sz_heart_4；第五段 sz5_duel（不信）／sz5_village／sz5_bed（信）／sz5_forest／sz_heart_5；sz9_door（古木石門，第九段）；第六段 sz6_riddle（0／1）／sz6_gods／sz6_jiuying／sz6_vault／sz6_fall、sz_relic（神器流向）、sz_ayuan_gone／sz_luo_gone（離隊）
 * 依賴    : 350_sz_story（G.SZK）、347_sz_boss（頭目）、348_sz_maps（地圖）、53_quest、87_story2（Q.stand）、157_hubwar
 * ========================================================================== */
'use strict';
(function () {
  const K = G.SZK; if (!K) return;
  const { Q, F, SC, H, HW, AMB, say, nar, L, X, P, flag, fn, bossStep, pose, hold, npcGo, bye, faceTo, settle, luoFight, luoDrop, U_AY, U_LUO, U_ZN, 蒼, 鳶, 雪, 洛, 昭, 裴, 吏 } = K;
  const xueHere = K.xueHere, FREE = K.FREE;
  /* ---------- 代用圖（圖到了一次換） ---------- */
  const SI = {
    /* r3.771.0：女媧、伏羲、凌寒仙子（真身／洛基假扮）的人物圖到了（Chara02）；假扮＝同一套動作換灰綠衣、金綠眼半身像 */
    linghan: { u: 'n_sz_linghan', bust: 'linghan' }, fake: { u: 'n_sz_linghan_fake', bust: 'linghan_fake' }, nuwa: { u: 'n_sz_nuwa', bust: 'nuwa' }, fuxi: { u: 'n_sz_fuxi', bust: 'fuxi' },
    shadow: { anim: 'b_gd_loki', clip: 'lk_idle', hk: 1.0, nat: 1, bust: null }   /* 黑影：洛基現有圖＋全黑剪影（台詞稿指定，不另出圖） */
  };
  (function ids() { const ID = G.ID; if (!ID || !ID.CH) return setTimeout(ids, 60);
    const reg = (id, n, bust, names) => { ID.CH[id] = { id, n, bust, names: names || [n] }; for (const x of names || [n]) ID.NM[x] = ID.NM[x] || id; };
    reg('sz_linghan_fake', '女仙', SI.fake.bust, ['女仙']); reg('sz_linghan', '凌寒仙子', SI.linghan.bust, ['凌寒仙子', '凌寒']);
    reg('sz_nuwa', '女媧', SI.nuwa.bust, ['女媧']); reg('sz_fuxi', '伏羲', SI.fuxi.bust, ['伏羲']); reg('sz_shadow', '黑影', null, ['黑影']); if (!ID.NM['雅典娜']) reg('sz_athena', '雅典娜', 'ol_athena', ['雅典娜']); reg('qin_xiaoling', '禽小鈴', 'qin_xiaoling', ['禽小鈴']); if (G.DLG && G.DLG.BN) G.DLG.BN['禽小鈴'] = 'qin_xiaoling'; })();
  const standIn = (k, key, name, at, face) => Object.assign({ k, name, at, face: face || -1 }, SI[key].u ? { u: SI[key].u } : SI[key].glow ? { glow: SI[key].glow } : { anim: SI[key].anim, clip: SI[key].clip, hk: SI[key].hk, nat: SI[key].nat });
  /* 光：還沒有圖的神祇站的位置，定時冒現有粒子（不另畫圖形） */
  (function gl() { const d0 = G.drawNpc; if (!d0) return setTimeout(gl, 80); G.drawNpc = function (n) { if (n && n.szGlow) { if (n.alpha !== 0 && (G.t + (n.x | 0)) % 26 === 0) { const s = SC.depth(n.y), hh = G.HERO_H * s;
          try { G.YSK.ELFX.go({ x: n.x, y: n.y, face: 1 }, n.szGlow === 'ice' ? 'frost_breath' : 'holy_glint', n.x, n.y - hh * 0.6, { g: 1 }, 40); } catch (e) {} } return; } return d0.apply(this, arguments); }; })();
  /* 黑影：同一張圖畫成全黑剪影（金綠色的眼睛用小光點） */
  (function sh() { const d0 = G.drawNpc; if (!d0) return setTimeout(sh, 80); G.drawNpc = function (n) { if (!n || !n.szShadow) return d0.apply(this, arguments); const c = G.ctx; c.save();
      try { c.filter = 'brightness(0.06) saturate(0)'; } catch (e) {} const r = d0.apply(this, arguments); c.restore();
      const s = SC.depth(n.y), hh = G.HERO_H * s, ex = n.x + (n.face || 1) * hh * 0.05, ey = n.y - hh * 0.88; c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = 'rgba(150,255,120,' + (0.75 + 0.25 * Math.sin(G.t * 0.1)) + ')';
      c.beginPath(); c.arc(ex - hh * 0.025, ey, hh * 0.012, 0, 6.283); c.arc(ex + hh * 0.025, ey, hh * 0.012, 0, 6.283); c.fill(); c.restore(); return r; }; })();
  const SCN = (q, done, run, o) => (G.QSTAGE ? G.QSTAGE.scene(Object.assign({ q, done }, o || {}), run) : done()), OB2 = n => 'a/p/objs/' + n + '.webp', HK9 = y => G.HERO_H * SC.depth(y);
  /* 條件步驟：條件不成立就直接跳過（信／不信洛千機兩條路） */
  const cfn = (cond, map, text, spec) => ({ t: 'fn', map, text, run: (q, done) => { if (!cond()) { done(); return; } K.ST.stage(spec, done); } });
  const cboss = (cond, map, id, text, at) => { const b = bossStep(map, id, text, at), r0 = b.run; b.run = (q, done) => { if (!cond()) { done(); return; } r0(q, done); }; return b; };
  const fx = (o, n, life) => { try { if (o) G.YSK.ELFX.go(o, n, o.x, o.y, { g: 1 }, life || 50); } catch (e) {} };

  /* ======================= 第四段　長白山的女仙（台詞稿 2026-12-16_0600_SZ_CH4_CHANGBAI_SCRIPT_v1） ======================= */
  const 獵 = t => say('sz_folk_hunter', t), 仙 = t => say('sz_linghan_fake', t);
  const FAIRY = (at, face) => standIn('fa', 'fake', '女仙', at, face);
  Q.add({ id: 'sz4', ch: 17, main: true, after: 'sz3', title: '長白山的女仙', desc: '洛千機說，長白山上的女仙知道天下的古事。', reward: { exp: 2800, gold: 1800 },
    steps: [
      /* 第一場　獵戶的小屋 */
      fn('SZ11', '長白山雪原：山坡下的小屋', { near: 'hu', r: 200, label: '獵戶',
        cast: [{ k: 'hu', u: 'n_sz_folk_hunter', name: '獵戶', at: [430, 520], face: 1 }, { k: 'ay', u: U_AY, name: '阿鳶', at: [600, 560], face: -1 }, { k: 'lu', u: U_LUO, name: '洛千機', at: [690, 540], face: -1 }],
        keep: ['ay', 'lu'],
        beats: () => [{ say: L(nar('（一片白。風把雪吹成一條一條的線。山坡下有一間冒煙的小木屋。）'), X('（伸手接雪）……這裡的雪，比神社的大好多。'), 獵('（推門出來，手裡拿著弓）這種天還上山？不要命了？'),
            蒼('我們要去天池，找山上的女仙。'), 獵('女仙？（笑了一聲，又停住）……你們是認真的。'), 獵('小時候我爺爺說過，天池的女仙用冰壓著山底下的火。她在，天池就會結冰；她走了，山就會醒。'),
            獵('（看向山頂）今年冬天……天池沒有結冰。'), 鳶('沒有結冰？'), 獵('湖心冒著白煙，像燒開的水。雪魈、白狼一群一群地往山下跑，連熊都不冬眠了。'), 獵('山在怕什麼東西。'),
            洛('（看著山頂，難得沒有笑）……那就更要去看看了。'), 獵('（嘆氣）進屋喝碗熱湯再走。凍死在我門口，我還要挖坑。')) }],
        done: () => flag('sz4_hut') }),
      /* 第二場　大風 */
      fn('SZ11', '長白山雪原深處：繞圈的風', { near: null, cast: [{ k: 'ay', u: U_AY, name: '阿鳶', at: [900, 620], face: 1 }, { k: 'lu', u: U_LUO, name: '洛千機', at: [1000, 600], face: 1 }],
        beats: (C, m) => [{ say: L(P('hayate', '風不對。不是從山上吹下來的。是在繞圈。'), P('hayate', '……有東西在上面，用翅膀攪。'), { do: () => { if (G.SZFX) G.SZFX.cue('snow'); } }, nar('（雪原上的雪被捲起來。雪魈和白狼從雪霧裡一群一群衝出來。）'),
            洛('先把小的清掉。大的……應該快來了。')) }, luoFight(m)] }),
      { t: 'kill', map: 'SZ11', at: [1000, 640], text: '長白山雪原：擊退雪魈和白狼', n: 7, foes: ['sz_xueguai', 'sz_jueru', 'sz_mengji'] },
      fn('SZ11', '長白山雪原深處：遮住半邊天的鳥', { near: null, cast: [{ k: 'ay', u: U_AY, name: '阿鳶', at: [900, 620], face: 1 }],
        beats: () => [{ fn: () => { SC.shake = 8; }, say: L(nar('（雪原上方的雲裂開。一隻翅膀大得遮住半邊天的巨鳥衝下來，狂風把雪捲成了牆。）'), X('好大的鳥——！'),
            P('kuzuha', '大風……！傳說裡被射下來的六害之一。牠一拍翅膀，就能吹倒整座村子。'), 洛('（把槍往雪地一插，抵住風）那就讓牠沒機會拍第二下！')) }], keep: ['ay'] }),
      bossStep('SZ11', 'sz_dafeng', '長白山雪原：打倒大風', [1250, 600]),
      fn('SZ11', '長白山雪原：大風落在雪地上', { near: null, cast: [{ k: 'ay', u: U_AY, name: '阿鳶', at: [900, 640], face: 1 }, { k: 'lu', u: U_LUO, name: '洛千機', at: [1020, 620], face: -1 }],
        keep: ['ay', 'lu'],
        beats: () => [{ fn: () => luoDrop(), say: L(nar('（大風落在雪地上，羽毛被風吹散，化成一團白霧。）'), 洛('（甩掉槍上的雪）呼……這種東西，不該在這裡的。'), 蒼('什麼意思？'),
            洛('大風這種兇獸，本來被壓在很深的地方。（停了一下）……我是說，傳說裡是這樣講的。'), 鳶('……山在怕的，就是這個嗎？'), 洛('不只吧。（看著山頂）走吧，天池快到了。')) }],
        done: () => flag('sz4_wind') }),
      /* 第三場　天池的女仙 */
      fn('SZ12', '天池冰面：湖心的白煙', { near: 'fa', r: 330, label: '湖心的白煙',
        cast: [{ k: 'ay', u: U_AY, name: '阿鳶', at: [640, 640], face: 1 }, { k: 'lu', u: U_LUO, name: '洛千機', at: [480, 620], face: 1 }, FAIRY([900, 560])],
        keep: ['ay', 'lu'],
        beats: C => [{ say: L(nar('（山頂。圓形的湖被一圈白色的山壁圍著。湖面只結了一半的冰，湖心冒著白煙。）'), X('……好安靜。連風都停了。'),
            nar('（湖心的白煙裡，慢慢走出一個女子。白衣、白髮，赤腳踩在冰上。她每走一步，腳下的冰就化成水。）')) },
          { fn: () => fx(C.fa, 'landing_splash', 40), wait: 30 },
          { say: L(仙('……終於來了。'), 仙('開天之人的孩子。'), 鳶('（愣住）……妳在叫我？'), 仙('妳的墜子，是開天之斧的形。妳的血，是開天之人的血。（微笑）妳一直聽到的聲音，是妳的祖先在叫妳回家。'),
            鳶('家……在哪裡？'), 仙('崑崙。'), 仙('崑崙山上的瑤池，有一座寶庫。那裡藏著妳的祖先留下的東西——只有妳的血能打開。'), 仙('打開它，妳就會知道自己是誰。'),
            蒼('去崑崙要怎麼走？'), 仙('從神農架的古道上去。那是唯一不經過雪山的路。'), X('神農架……就是神女病倒的地方。'), 仙('（看了小雪一眼，笑容停了一瞬間）……巫女，妳的眼睛很亮。'),
            () => xueHere() ? 雪('……') : null, 仙('去吧。時間不多了。（轉身，走回白煙裡）有人也在找她。比你們快。')) },
          { fn: () => { fx(C.fa, 'leaf_smoke', 60); if (C.fa) C.fa.alpha = 0; G.STORY.later(6, () => { if (C.fa) G.NPC = G.NPC.filter(n => n !== C.fa); }); }, wait: 40 },
          { say: L(nar('（白煙散了。湖心什麼都沒有。腳下化開的冰水，慢慢又結回去。）'), 鳶('（握著墜子）……我的家，在崑崙。'), X('（小聲）蒼真……她的眼睛，是金綠色的。'), 蒼('嗯？'),
            X('……沒什麼。仙人的眼睛，大概都很奇怪吧。'), nar('（洛千機站在最後面，看著湖心。他槍上的紅纓，沒有風，輕輕晃了一下。）')) }],
        done: () => flag('sz4_fairy') }),
      /* 第四場　你信我嗎 */
      fn('SZ12', '天池湖邊：洛千機一個人站著', { near: 'lu', r: 170, label: '洛千機',
        cast: [{ k: 'lu', u: U_LUO, name: '洛千機', at: [1240, 520], face: -1 }, { k: 'ay', u: U_AY, name: '阿鳶', at: [520, 640], face: 1 }],
        beats: () => [{ say: L(nar('（下山前。其他人在收拾行李，洛千機一個人站在湖邊。）'), 洛('蒼真。'), 洛('一路走過來，官道、賊寨、深坑……你一次都沒問我是誰。'), 蒼('你說過，你是到處走的槍客。'),
            洛('（笑）那是我說的。……我是問你，你信嗎？'), 洛('去崑崙的路很長。我可以陪你們走到底——前提是，你們要我陪。'), 洛('你信我嗎？'),
            { choice: [
              { label: '信', then: [{ do: () => { F().sz_trust = 1; F().sz4_ask = 1; G.SAVE.markDirty(); G.SAVE.flush && G.SAVE.flush(); } }, 蒼('信。你為了推開阿鳶掉進深坑。這就夠了。'), 洛('（看了他很久）……你這種人，很容易被騙喔。'), 洛('（轉身，聲音很輕）……不過，謝謝。')] },
              { label: '不信', then: [{ do: () => { F().sz_trust = 0; F().sz4_ask = 1; G.SAVE.markDirty(); G.SAVE.flush && G.SAVE.flush(); } }, 蒼('……不知道。你知道的太多，說的太少。'), 洛('（愣了一下，然後大笑）哈哈哈……好！這才像話。'),
                洛('那我換個問法——到了神農架，讓我試試你的本事。打贏我，我就閉嘴跟著走；打輸了……（聳肩）你就得信我。')] }] }) }],
        done: () => flag('sz4_ask') }),
      /* 第五場　夥伴心事「雪與小雪」 */
      fn('SZ11', '獵戶小屋・夜：雪地裡的雪人', { near: null, cast: [{ k: 'hu', u: 'n_sz_folk_hunter', name: '獵戶', at: [430, 520], face: 1 }],
        beats: () => [{ say: L(() => xueHere() ? [nar('（小屋外。雪停了，滿天的星星。小雪蹲在雪地裡，用手堆了一個小小的雪人。）'), 雪('蒼真，你看。（指著雪人）像不像白丸？'), 蒼('……有點。'),
              雪('（笑）在神社，雪下得少，堆不起來。這裡的雪，一抓就是一大把。'), 雪('（安靜下來）……蒼真，你記得「雪」嗎？三百年前，第一個走進寶珠的巫女。'), 蒼('嗯。'),
              雪('她跟我只差一個字。以前我很怕下雪，因為一看到雪就會想到她。'), 雪('（把手放在雪人頭上）可是現在不怕了。她最後說「不要恨任何人」。我想……她應該也很喜歡雪吧。'), 雪('（站起來，拍掉手上的雪）好冷！回去喝湯！')]
              : [nar('（小屋外。雪停了，滿天的星星。）'), say('shiro', '（一個人坐在雪地裡，堆了一個很歪的雪人）……她一定會說這個像我。'), say('shiro', '然後說她以前很怕雪，現在不怕了。……我替她不怕。')],
            P('shiro', '雪地裡的腳印，我的最小。……不准笑。'), P('kuzuha', '狐狸在雪地裡最好看。（轉了一圈）不是嗎？'), P('ibaraki', '這種冷，比打架還難受。……誰把酒藏起來了？'),
            P('hayate', '天池上空的風，是往下吹的。往湖底吹。……那裡面有東西在呼吸。'), P('shion', '湖的水是暖的。山底下的火，離得很近。'), P('yorimitsu', '獵戶說，女仙用冰壓著火。……那今天那位，為什麼走過的地方冰都化了？'),
            P('enno', '前鬼想抱著雪人睡覺。後鬼說他會被凍成冰棍。……今天後鬼說得對。'), P('takemikazuchi', '雪山上的雷，聲音是悶的。這座山，在忍。')) }],
        done: () => flag('sz_heart_4') })] });
  /* ======================= 第五段　神農架（台詞稿 2026-12-16_0610_SZ_CH5_SHENNONG_SCRIPT_v1） ======================= */
  const 采 = t => say('採藥少女', t), 老 = t => say('村老', t), 婆 = t => say('婆婆', t);
  const noTrust = () => F().sz_trust === 0, trust = () => F().sz_trust === 1;
  Q.add({ id: 'sz5', ch: 17, main: true, after: 'sz4', title: '神農架的神女', desc: '女仙說，往崑崙要從神農架的古道上去。', reward: { exp: 3000, gold: 2000 },
    steps: [
      /* 第零場　〔不信〕試試你的本事 */
      cfn(noTrust, 'SZ14', '神農架入口：洛千機停下來', { near: null, cast: [{ k: 'lu', u: U_LUO, name: '洛千機', at: [700, 620], face: -1 }],
        beats: () => [{ say: L(洛('（在山徑口停下，把槍往地上一插）到了。說好的。'), 洛('你不信我，我不怪你。可是去崑崙的路很長，背後站著一個你不信的人——那比山賊還危險。'), 洛('打一場。打完，你就知道我是什麼樣的人。'),
            X('蒼真……'), 蒼('（拔刀）來吧。')) }] }),
      cboss(noTrust, 'SZ14', 'sz_luo_duel', '神農架入口：跟洛千機切磋', [760, 620]),
      cfn(noTrust, 'SZ14', '神農架入口：切磋結束', { near: null, cast: [{ k: 'lu', u: U_LUO, name: '洛千機', at: [760, 620], face: -1 }],
        beats: () => [{ say: L(洛('（往後一跳，收槍，大笑）哈哈！好！你的刀，比你的嘴誠實。'), 蒼('你剛才最後一槍，收力了。'), 洛('（擦掉嘴角的血）……你也是。'),
            洛('那就這樣吧。你不用信我，我也不用你信。我們只要都往崑崙走就好。'), P('ibaraki', '（小聲）……這傢伙，打起來比說話老實多了。')) }],
        done: () => flag('sz5_duel') }),
      /* 第一場　睡著的神女 */
      fn('SZ14', '神農架入口村：曬著藥草的村子', { near: 'hg', r: 200, label: '採藥少女',
        cast: [{ k: 'hg', u: 'n_sz_folk_herbgirl', name: '採藥少女', at: [760, 520], face: -1 }, { k: 'el', u: 'n_sz_village_chief', name: '村老', at: [940, 520], face: -1 },
          { k: 'ba', u: 'n_sz_old_nurse', name: '婆婆', at: [1260, 500], face: -1 }, { k: 'jz', u: 'n_sz_jiang_zhi', name: '姜芷', at: [800, 506], face: 1, act: 'sleep', lift: 24 }, { k: 'ay', u: U_AY, name: '阿鳶', at: [600, 560], face: 1 }, { k: 'lu', u: U_LUO, name: '洛千機', at: [500, 540], face: 1 }],
        keep: ['ay', 'lu'],
        beats: C => [{ say: L(nar('（山谷裡的村子。家家戶戶門口曬著藥草，可是沒有人在翻。空氣裡都是藥味，安靜得像在守喪。）'), 采('（從屋後探出頭）……外地人？你們是來看神女姊姊的嗎？'),
            鳶('神女……就是那個病倒的人？'), 采('（點頭，眼眶紅了）睡了一個多月了。叫不醒。'), 老('（拄著拐杖走過來）姑娘，別跟外地人說太多。……你們從哪裡來？'), 蒼('天京。要從古道上崑崙。'),
            老('（愣了一下）上崑崙？……這年頭，還有人要上崑崙。')) },
          { fn: () => { npcGo(C.ay, 1140, 520, 2.4); npcGo(C.lu, 1380, 470, 2.4); }, wait: 10 },
          { until: () => !C.ay.march && !C.lu.march && (settle(C.ay), settle(C.lu), true), late: () => { C.ay.x = 1140; C.ay.y = 520; C.lu.x = 1380; C.lu.y = 470; C.ay.march = C.lu.march = 0; settle(C.ay); settle(C.lu); }, wait: 360 },
          { fn: () => { faceTo(C.ay, C.ba); faceTo(C.ba, C.ay); }, say: L(nar('（竹屋裡，一個少女躺在草蓆上。臉色白得像紙，呼吸很輕。床邊放著一個空空的木架。）'),
            婆('（坐在床邊，用濕布擦她的額頭）這孩子叫姜芷。是神農氏的後人，村裡的藥，都是她一株一株認出來的。'), 婆('她身上一直帶著一個小小的青銅鼎，從她奶奶的奶奶傳下來的。……放在那個架子上。'),
            鳶('（看著空的木架）……不見了。'), 婆('一個多月前的晚上，起了大霧。霧濃得連自己的手都看不見。'), 婆('霧裡……我好像聽到有人在吹口哨。很好聽的口哨。'), 婆('第二天早上，鼎不見了，這孩子就再也沒醒過來。'),
            X('（伸手輕輕放在姜芷手上）……她的手心，有一個燙痕。鼎的形狀。'), X('鼎不是被偷走的。是被從她身上「拔」走的。……她的魂，有一半跟著鼎走了。'), 婆('（握緊濕布）那……還救得回來嗎？'),
            X('……我不知道。可是只要她還在呼吸，就還有辦法。'), P('hayate', '（小聲）……口哨。'), P('kuzuha', '（小聲）官道上，有人學山賊吹過一模一樣的。'),
            nar('（屋外。洛千機靠在門邊，背對著屋子，看著山。他沒有進來。）'), 鳶('（走出去）你不進去看看她嗎？'), 洛('（沒有回頭）……病人的屋子，人太多不好。'), 洛('讓她好好睡吧。')) }],
        done: () => flag('sz5_village') }),
      /* 第二場　〔信〕床邊 */
      cfn(trust, 'SZ14', '神農架入口村・夜：神女的屋子有燈光', { near: 'lu', r: 160, label: '洛千機', cast: [{ k: 'lu', u: U_LUO, name: '洛千機', at: [1300, 480], face: -1 }, { k: 'jz', u: 'n_sz_jiang_zhi', name: '姜芷', at: [800, 506], face: 1, act: 'sleep', lift: 24 }],
        beats: () => [{ say: L(nar('（夜裡。蒼真經過神女的屋子，看到裡面有一點燈光。）'), nar('（洛千機坐在床邊的地上，背靠著牆，看著睡著的姜芷。手裡拿著一株剛摘的藥草。）'), 洛('（沒回頭）……你走路很輕，可是我聽得到。'),
            蒼('你白天不是不進來嗎？'), 洛('白天人多。（把藥草放在空的木架上）村裡的小姑娘說，這種草，是她最喜歡的。'), 洛('蒼真，你說……一個人做了一件事，結果害到另一個什麼都沒做錯的人。那算不算壞人？'),
            蒼('看他之後怎麼做。'), 洛('（笑了一下，很輕）……你總是有答案。'), 洛('她會醒的。……一定會。'), nar('（他站起來，從蒼真身邊走過去，沒有再說話。）')) }],
        done: () => flag('sz5_bed') }),
      /* 第三場　古道與古木 */
      fn('SZ15', '神農架原始林：林口', { near: null,
        cast: [{ k: 'hg', u: 'n_sz_folk_herbgirl', name: '採藥少女', at: [320, 620], face: 1 }, { k: 'ay', u: U_AY, name: '阿鳶', at: [470, 640], face: -1 }, { k: 'lu', u: U_LUO, name: '洛千機', at: [560, 610], face: -1 }],
        beats: (C, m) => [{ say: L(采('古道從這裡進去，一直往西，就會到崑崙山下。'), 采('林子裡最近很兇。蜂子會說話，蛇會飛……神女姊姊在的時候，牠們都不敢靠近村子。'),
            鳶('我們會小心。……等我們回來，神女說不定就醒了。'), 采('（用力點頭）嗯！')) },
          { fn: () => bye(C.hg, -1), wait: 30 },
          { say: L(nar('（樹高得看不到頂。藤蔓從樹上垂下來，空氣又濕又熱。）'), nar('（一群長著人臉的大蜂從樹洞裡湧出來，嗡嗡聲像很多人在小聲說話。）'), P('kuzuha', '欽原。被牠螫到的鳥獸會死，樹木會枯。……別讓牠碰到。')) }, luoFight(m)], keep: ['ay'] }),
      /* 困在樹上的採藥老伯：點起三堆艾草，用煙把欽原趕走 */
      { t: 'fn', map: 'SZ15', at: [900, 640], text: '神農架原始林：點艾草，把毒蜂趕走', run: (q, done) => SCN(q, done, S => { S.here('洛千機', '採藥老伯'); const 伯 = t => say('herb_picker|採藥老伯', t), TR = [1130, 500], old = S.pet('n_sz_folk_herbalist', TR[0], TR[1], 1, { z: 128, noSh: 1, face: -1 }), P = [[620, 560], [900, 760], [1300, 600]]; let lit = [], L = [], n = 0, over = 0; const H = G.H;
          S.cam(1040, 520); S.later(50, () => S.say([伯('別過來！碰一下就死！……我在樹上兩天了！'), 伯('艾草！地上有艾草！點起來，牠們怕煙！')], () => { S.cam(); G.UI.banner('欽原', '點起三堆艾草，用煙把牠們趕走'); const add = m => S.mob([{ t: 'sz_qinyuan', n: m }], l => { if (over) return l.forEach(e => S.off3(e)); L = L.concat(l); }, { dist: 340 }); add(4);
            S.every(() => { L = L.filter(e => e.st !== 'dead' && e.hp > 0); if (!over && S.t % 360 === 0 && L.length < 3) add(2); for (const [x, y] of lit) { if (S.t % 14 === 0) S.fx('x2_core', 'fx_smoke', { x: x + (Math.random() - 0.5) * 40, y: y - 10 - Math.random() * 60, size: HK9(y) * (1.3 + Math.random()), by: 'w', tpf: 8, a: 0.6, tint: '215,225,205' }); if (S.t % 10 === 0) S.fx('fx_foeorb', 'fire', { x, y: y - 6, size: HK9(y) * 0.5, by: 'h', tpf: 5, add: 1, a: 0.8 });
                /* 煙的範圍裡，蜂待不住 */ for (const e of L) if (Math.hypot(e.x - x, (e.y - y) * 1.4) < HK9(y) * 2.2 && (e._sm = (e._sm || 0) + 1) > 50) S.off3(e); } });
            P.forEach(([x, y], i) => { S.prop(OB2('obj_herb_fever'), x, y, { wk: 0.5 }); S.pt('h' + i, x, y + 8, '艾草堆', () => { S.rm('h' + i); lit.push([x, y]); S.smoke(x, y, 1.6); if (++n < 3) return; over = 1; L.forEach((e, j) => S.later(20 + j * 8, () => S.off3(e))); S.later(80, () => S.say([nar('（煙飄上去，蜂群嗡嗡地退回樹洞裡。）')], () => { const f = S.every(() => { old.z -= 1.3; if (old.z > 0) return; old.z = 0; old.noSh = 0; S.off(f); S.say([伯('（慢慢滑下來）腿……腿還在不在？你幫我看一下。')], () => S.end()); }); })); }, { obj: null, free: 1 }); }); })); }) },
      fn('SZ15', '神農架原始林：沼澤裡抬起頭', { near: null, cast: [{ k: 'ay', u: U_AY, name: '阿鳶', at: [900, 640], face: 1 }], keep: ['ay'],
        beats: () => [{ say: L(P('shion', '那條蛇……有翅膀，還在叫。聲音像人在罵人。'), P('kuzuha', '化蛇。牠一叫，就會淹大水。'), nar('（一條粗得像樹幹的巨蛇從沼澤裡抬起頭。鱗片是黑的，頭是青的。）'),
            P('enno', '巴蛇……傳說能吞下一頭大象，三年才吐出骨頭。'), 洛('那就別讓牠吞到。（槍一轉）三年太久了。')) }] }),
      { t: 'kill', map: 'SZ15', at: [1100, 620], text: '神農架原始林：打倒巴蛇', n: 4, foes: ['sz_huashe'], elite: '巴蛇', eliteT: 'sz_bashe', eliteSub: '能吞下一頭大象' },
      fn('SZ15', '神農架原始林：像山一樣的古樹', { near: null, cast: [{ k: 'ay', u: U_AY, name: '阿鳶', at: [1180, 560], face: 1 }, { k: 'lu', u: U_LUO, name: '洛千機', at: [1040, 580], face: 1 }],
        beats: () => [{ fn: () => luoDrop(), say: L(nar('（林子最深處，一棵大得像山一樣的古樹。樹根盤成一座拱門，拱門裡是一扇被藤蔓封住的石門，門上刻著一個鼎。）'), 鳶('……這扇門，打不開。'),
            X('門上的鼎，跟神女手心的燙痕一模一樣。'), P('hayate', '門後面有風。……很深，很老，帶著藥味。'), 蒼('神農氏的東西。'), 洛('（看了一眼，轉身）……現在打不開的門，就留著吧。我們要趕路。'),
            nar('（阿鳶回頭看著古木，手按住額頭。）'), X('阿鳶？'), 鳶('……沒事。頭有點痛。'), 鳶('越往西走……那個聲音越大。大到有點吵。')) }],
        done: () => flag('sz5_forest') }),
      /* 第四場　夥伴心事「藥與生死」 */
      fn('SZ14', '神農架入口村・夜：村口的藥田', { near: null, cast: [{ k: 'hg', u: 'n_sz_folk_herbgirl', name: '採藥少女', at: [760, 520], face: -1 }],
        beats: () => [{ say: L(() => xueHere() ? [nar('（村口的藥田。月光下，一排一排的藥草在風裡晃。）'), 雪('蒼真，你知道嗎？神社的藥，很多也是從這片大陸傳過去的。'), 雪('以前聽人說過，藥能救人，可是救不了「該走的人」。'),
              雪('我那時候不懂。什麼叫該走？'), 雪('（看著神女的屋子）……現在還是不懂。姜芷什麼都沒做錯，為什麼要被拔走一半的魂？'), 蒼('沒有誰是該走的。'), 雪('（笑了一下）嗯。我也這麼想。……所以我們要把她的另一半找回來。')]
              : [nar('（村口的藥田。月光下，一排一排的藥草在風裡晃。）'), say('shiro', '（坐在藥田邊）……她以前也問過，什麼叫「該走的人」。'), say('shiro', '她最後……是不是覺得自己是該走的那一個？（很久沒說話）……不是。沒有誰是。')],
            P('shiro', '這裡的草藥，好多我都沒聞過。……有一種聞起來像小雪的味道。'), P('kuzuha', '狐族的老人生病的時候，也是喝這種藥。……原來是從這裡來的。'),
            P('ibaraki', '鬼不太吃藥。……不過，那個婆婆擦額頭的手，很慢、很輕。……人類的手，也有這樣的。'), P('hayate', '神女屋子外面的風，一直在繞著她轉。風也在等她醒。'),
            P('shion', '古木的根，一直延伸到很遠的地下水。……那棵樹，活了幾千年。'), P('yorimitsu', '刀能斬鬼，卻斬不斷病。……我第一次覺得手上的東西不夠用。'),
            P('enno', '前鬼偷喝了一碗藥，苦到哭了。後鬼說活該，然後偷偷給他一顆糖。'), P('takemikazuchi', '雷劈過的樹，會變成藥。……這座山的樹，大概都被很老的雷劈過吧。')) }],
        done: () => flag('sz_heart_5') })] });
  /* 古木石門（煉藥遺跡）：第九段才開 */
  K.LOCKS.push((id, f) => { if (id === 'SZ15' && !f.sz9_door) SC.lock.east = '古木的石門被藤蔓封住了。'; });

  /* ======================= 第六段　崑崙（台詞稿 2026-12-16_0620_SZ_CH6_KUNLUN_SCRIPT_v1） ======================= */
  const 開 = t => say('開明獸', t), 媧 = t => say('sz_nuwa', t), 羲 = t => say('sz_fuxi', t), 影 = t => say('sz_shadow', t), 聲 = t => say('sz_voice|聲音', t);
  const ckill = (cond, step) => Object.assign({}, step, { t: 'fn', run: (q, done) => { if (!cond()) { done(); return; } spawnKill(step, done); } });
  /* 條件討伐（開明獸答錯才打）：生一隻精英，打倒就往下 */
  function spawnKill(step, done) { Promise.resolve(G.ASSET.enemies([step.eliteT])).then(() => { if (SC.id !== step.map) return; const p = (SC.snap && SC.snap(step.at[0], step.at[1], 'open', 200)) || step.at;
      const e = G.spawnOni(p[0], p[1], 20, Math.max(SC.def.lv || 1, (G.RPG.d().lv || 1) + 2), step.eliteT); if (!e) { done(); return; } e.name = step.elite; e.ratio = (e.ratio || 1) * (step.eliteR || 1); e.r0 = e.ratio; e.hp = e.hpMax = Math.round(e.hpMax * 6); e.qelite = 1; e.qid = '_ck';
      if (G.UI.banner) G.UI.banner(step.elite, step.eliteSub || ''); const w = () => { if (SC.id !== step.map) return; if (e.st === 'dead' || e.hp <= 0) { G.STORY.later(40, done); return; } G.STORY.later(15, w); }; G.STORY.later(30, w); }); }
  Q.add({ id: 'sz6', ch: 17, main: true, after: 'sz5', title: '崑崙', desc: '阿鳶的頭痛越來越嚴重。崑崙就在前面。', reward: { exp: 3400, gold: 2200 },
    steps: [
      /* 第一場　山門的謎 */
      fn('SZ17', '崑崙山下：雲是金色的', { near: null, cast: [{ k: 'ay', u: U_AY, name: '阿鳶', at: [1300, 640], face: -1 }, { k: 'lu', u: U_LUO, name: '洛千機', at: [1400, 620], face: -1 }], keep: ['ay', 'lu'],
        beats: (C) => [{ fn: () => { pose(C.ay, 'headache'); if (C.ay) C.ay.ms = 0; }, wait: 80 }, { say: L(nar('（雪線上方，雲是金色的。山太高，看不到頂。）'), 鳶('（扶著石頭，臉色發白）……好吵。'), X('阿鳶！'), 鳶('那個聲音……不是一個人了。是好多好多人，一起在叫。叫我上去。'),
            洛('（接過她的布包，扛在自己肩上）走得動嗎？'), 鳶('……走得動。（深吸一口氣）再近一點，就知道了。')) }, { fn: () => { if (C.ay) { C.ay.lock = 0; C.ay.st = 'idle'; } } }] }),   /* r3.804.0：漁家版頭痛→台詞完回待機 */
      fn('SZ17', '崑崙山下：山門前的九頭巨獸', { near: 'km', r: 300, label: '開明獸',
        cast: [{ k: 'km', anim: 'e_sz_kaiming', clip: 'idle', hk: 0.85, nat: 1, name: '開明獸', at: [700, 560], face: 1 }, { k: 'ay', u: U_AY, name: '阿鳶', at: [1000, 640], face: -1 }, { k: 'lu', u: U_LUO, name: '洛千機', at: [1100, 620], face: -1 }],
        keep: ['ay', 'lu'],
        beats: C => [{ say: L(nar('（山門前，一隻身體像老虎、長著九個人頭的巨獸趴在石階上。九雙眼睛同時睜開。）'), 開('崑崙之門，非請勿入。'), 開('答我一題，就讓你們過。答錯，或者不答——（九張嘴一起咧開）就留下來。'),
            開('「沒有腳卻走遍天下，沒有嘴卻說盡古今；人人都跟著它走，卻沒有人追得上。」是什麼？'),
            { choice: [
              { label: '時間', then: [{ do: () => { F().sz6_riddle = 1; G.SAVE.markDirty(); } }, 開('（九顆頭一起點頭）……很好。崑崙認得懂得「時間」的人。'), 開('（看著阿鳶）孩子……妳終於回來了。'), 鳶('……你認得我？'),
                開('我認得妳的血。進去吧。山道上有一條近路，我替你們開。')] },
              { label: '風', then: [{ do: () => { F().sz6_riddle = 0; G.SAVE.markDirty(); } }, 開('……可惜。')] },
              { label: '河', then: [{ do: () => { F().sz6_riddle = 0; G.SAVE.markDirty(); } }, 開('……可惜。')] }] }) },
          { fn: () => { if (F().sz6_riddle === 0 && C.km) { C.km.alpha = 0; G.NPC = G.NPC.filter(n => n !== C.km); } }, wait: 5 }] }),
      ckill(() => F().sz6_riddle === 0, { map: 'SZ17', at: [720, 600], text: '崑崙山下：打倒開明獸', elite: '開明獸', eliteT: 'sz_kaiming', eliteR: 1.1, eliteSub: '崑崙之門，非請勿入' }),
      { t: 'fn', map: 'SZ17', text: '崑崙山下：開明獸讓路', run: (q, done) => { if (F().sz6_riddle !== 0) { done(); return; } G.DLG.start([開('……力氣，也是一種答案。')], done); } },
      /* 第二場　等待的神 */
      fn('SZ19', '崑崙深處：雲上的殿', { near: 'nw', r: 320, label: '殿中央的兩個人',
        cast: [standIn('nw', 'nuwa', '女媧', [900, 540], -1), standIn('fx', 'fuxi', '伏羲', [1060, 530], -1), { k: 'ay', u: U_AY, name: '阿鳶', at: [700, 620], face: 1 }, { k: 'lu', u: U_LUO, name: '洛千機', at: [560, 600], face: 1 }],
        keep: ['ay', 'lu'],
        beats: () => [{ say: L(nar('（雲上的殿。白玉的柱子，地上刻著八卦。殿中央，一男一女浮在半空，下半身是長長的蛇尾，盤在衣襬下。）'), 媧('（睜開眼睛）……來了。'), 羲('（看著阿鳶，很久）……真的是。'),
            鳶('（頭痛突然停了。她呆呆站著）……聲音，停了。'), 媧('因為妳到了。叫妳的那些聲音，是這座山裡留下的記憶。它們認得妳。'), 蒼('她是誰？'), 媧('（飄到阿鳶面前，伸手碰了碰她的墜子）她身上流著盤古的血。'),
            羲('盤古。開天的人。我們的兄長。'), 羲('上古諸神之戰的最後，他用自己的身體撐開天地，再也沒有回來。'), 媧('我們在這裡等他。等了……（笑了一下）久到忘了數。'), 鳶('我……是他的……？'),
            媧('不是他。是他的血，經過很多很多代，流到妳身上。（輕聲）妳的祖先，守著他留下的東西，守了很久。'), 鳶('我的祖先……是誰？'), 媧('（停了一下）……那要妳自己去找。我能說的，是妳的血會在瑤池的寶庫找到答案。'),
            羲('寶庫裡放著盤古留下的斧，還有三件上古的神器。寶庫只有盤古的血打得開——我們兩個也打不開。'), 羲('（轉向洛千機）……你。'), 洛('（舉起手，笑）在下洛千機，一個到處走的槍客。'),
            羲('你身上的味道，不屬於這片天。'), 洛('西涼來的。風沙重，味道是不太一樣。'), nar('（伏羲看著他，沒有說話。）'), 媧('（打斷）瑤池最近不安靜。九個頭的東西占了池子，寶庫的門被牠壓著。'),
            媧('去吧。打開寶庫，看看盤古留給妳什麼。'), X('（小聲）……蒼真，伏羲大人一直在看洛千機。'), 蒼('（小聲）我知道。')) }],
        done: () => flag('sz6_gods') }),
      /* 第三場　九嬰 */
      fn('SZ20', '瑤池：黑色的桃花', { near: null, cast: [{ k: 'ay', u: U_AY, name: '阿鳶', at: [500, 640], face: 1 }, { k: 'lu', u: U_LUO, name: '洛千機', at: [600, 620], face: 1 }],
        beats: (C, m) => [{ say: L(nar('（玉一樣綠的池水。池邊的桃樹開滿了花，可是花瓣是黑的。）'), P('shion', '水在哭。……好多東西死在這個池子裡。'), nar('（池邊的妖怪一隻一隻轉過頭來。）')) }, luoFight(m)], keep: ['ay'] }),
      /* 英招和陸吾本來是守園子的：打到清醒就停手 */
      { t: 'fn', map: 'SZ20', at: [900, 640], text: '瑤池：把守園子的英招和陸吾打醒', run: (q, done) => SCN(q, done, S => { S.here('洛千機', '英招', '陸吾'); const 英 = t => say('英招', t), 陸 = t => say('陸吾', t), D = {}; S.mob([{ t: 'sz_toulou', n: 3 }]);
          S.drive('英招和陸吾', '打到清醒就停手', [{ t: 'sz_yingzhao', n: 1, hp: 3.2 }, { t: 'sz_luwu', n: 1, hp: 3.2 }], null, { each: (p, e, left) => { D[e.type] = p; p.act = 'hit'; S.later(30, () => { p.act = 'idle'; }); S.fx('fx_seal_big', 'mend', { x: p.x, y: p.y - 40, size: HK9(p.y) * 1.7, by: 'w', tpf: 3, add: 1, tint: '255,190,215' }); if (left) return; for (const o of G.E) if (o.type === 'sz_toulou') S.off3(o);
              S.later(60, () => S.say([英('……我掃了三千年的花。怎麼會是黑的。'), 陸('那個九顆頭的來了以後，花就變了。'), 英('你們要去打牠？等一下。')], () => { const y9 = D.sz_yingzhao || p, X0 = y9.x, dir = X0 < 1150 ? 1 : -1; y9.act = 'walk'; y9.face = dir; const PT = [0, 1, 2, 3, 4, 5].map(i => S.prop(OB2('obj_black_talismans'), X0 + dir * (60 + i * 62), 640 + (i % 2) * 16, { wk: 0.4 }));
                S.go(y9, X0 + dir * 420, 640, () => { y9.act = 'idle'; y9.face = -dir; S.later(20, () => S.say([英('……好了。走路不會滑了。')], () => S.end())); }, 2.0); const f = S.every(() => { PT.forEach(n => { if (n._go) { n.y += 1.2; n.a = Math.max(0, (n.a === undefined ? 1 : n.a) - 0.02); } else if (Math.abs(n.x - y9.x) < 40) { n._go = 1; S.fx('x2_core', 'fx_dust', { x: n.x, y: n.y, size: HK9(n.y) * 0.9, by: 'w', tpf: 3, a: 0.6 }); } }); }); S.say([nar('（英招拿起掃把，把池邊的黑花瓣，掃出一條路。）')]); })); } }); }) },
      fn('SZ20', '瑤池：池心的水翻起來', { near: null, cast: [{ k: 'ay', u: U_AY, name: '阿鳶', at: [700, 640], face: 1 }], keep: ['ay'],
        beats: () => [{ fn: () => { SC.shake = 8; }, say: L(nar('（池心的水翻起來。九顆蛇頭一個一個冒出水面，有的吐水，有的吐火。）'), P('kuzuha', '九嬰……！羿射下的六害之一，一半水、一半火，九顆頭要全部打斷才會死。'), 洛('九顆？（轉槍）那就一顆一顆來。')) }] }),
      bossStep('SZ20', 'sz_jiuying', '瑤池：打倒九嬰', [1150, 600]),
      fn('SZ20', '瑤池：池底的石階', { near: null, cast: [{ k: 'ay', u: U_AY, name: '阿鳶', at: [900, 640], face: 1 }, { k: 'lu', u: U_LUO, name: '洛千機', at: [1000, 620], face: -1 }], keep: ['ay', 'lu'],
        beats: () => [{ fn: () => luoDrop(), say: L(nar('（池水平靜下來，黑色的桃花變回粉紅。池底露出一道向下的石階。）'), 鳶('……寶庫。')) }],
        done: () => flag('sz6_jiuying') }),
      /* 第四場　開天的記憶 */
      fn('SZ21', '瑤池寶庫：白玉大門', { near: 'ay', r: 230, label: '白玉大門',
        cast: [{ k: 'ay', u: U_AY, name: '阿鳶', at: [640, 640], face: 1 }, { k: 'lu', u: U_LUO, name: '洛千機', at: [480, 650], face: 1 }],
        beats: (C, m) => [{ say: L(nar('（石階盡頭，一扇白玉大門。門上刻著一個男人用雙手撐開天地。）'), { do: () => { if (G.SZFX) G.SZFX.cue('bloodDoor'); } }, nar('（阿鳶把手按在門上，咬破手指，把血抹在門中央。）'), nar('（血順著刻紋流開。整扇門亮起來，慢慢往內打開。）'),
            nar('（白玉的架子，一層一層。最深處的石台上，放著四樣東西：一面圓鏡、一塊五色的石頭、一張古琴，和一把幾乎跟人一樣高的石斧。）'), X('那把斧……跟阿鳶的墜子，是同一個形狀。')) },
          { fn: () => npcGo(C.ay, 720, 610, 1.8), wait: 10 }, { until: () => !C.ay.march && (settle(C.ay), true), late: () => { C.ay.x = 720; C.ay.y = 610; C.ay.march = 0; settle(C.ay); }, wait: 300 },
          { fn: () => { SC.shake = 4; }, say: L(nar('（阿鳶伸手碰了斧柄。——畫面變白。）'), nar('（很久很久以前。一片什麼都沒有的混沌。一個巨人舉起斧，往下劈。天往上升，地往下沉。）'),
            nar('（然後畫面換了。一個女人抱著一個小女孩，坐在小舟邊，輕輕哼著一首沒有詞的歌。）'), nar('（女人把小女孩放進小舟，推出海。她一直站在岸邊。）'), nar('（——畫面回來。）'),
            鳶('（眼淚掉下來，自己沒有發覺）……那首歌。'), 鳶('那個人……是我……'), 鳶('（轉頭）蒼真，我看到——')) },
          { say: L(nar('（寶庫裡所有的燈一起熄了。）'), 聲('（在黑暗裡，很好聽，在笑）……謝謝你們。'), 聲('一路把她送到這裡。官道、賊寨、雪山、林子……辛苦了。')) },
          { fn: () => { const n = { anim: SI.shadow.anim, hk: SI.shadow.hk, nat: SI.shadow.nat, name: '黑影', x: 800, y: 600, face: -1, szShadow: 1, noName: 1 }; G.NPC.push(n); m.C.sh = n; (m.sts = m.sts || []).push(n);
              Promise.resolve(G.ANIM.load(SI.shadow.anim)).then(u => { if (u && u.act) { n.u = u; n.clip = u.act[SI.shadow.clip]; } }); }, wait: 10 },
          { until: () => m.C.sh && m.C.sh.u, late: () => 0, wait: 300 },
          { fn: () => { const f = F(); f.sz_relic = Object.assign({}, f.sz_relic || {}, { kunlun: 'loki', nuwa: 'loki', fuxi: 'loki', pangu: 'loki' }); G.SAVE.markDirty(); fx(m.C.sh, 'dark_wave', 50); },
            say: L(nar('（燈亮。石台前站著一個黑色的人影——沒有臉，只有一雙金綠色的眼睛。）'), nar('（黑影手一揮。鏡、石、琴、斧一起浮起來，消失在它的影子裡。）'), X('神器——！'),
              影('（一把抓住阿鳶的手腕）還有最重要的這一把鑰匙。'), 鳶('放開我——！（用力掙，卻掙不開）')) },
          { fn: () => { npcGo(C.lu, 760, 640, 3.2); pose(C.lu, 'dash'); }, wait: 20 },
          { say: L(洛('（槍尖直刺過去）放開她！'), nar('（黑影頭也不回，反手一揮。）')) },
          { fn: () => { fx(C.lu, 'dark_wave', 40); pose(C.lu, 'fall'); SC.shake = 10; }, wait: 30 },
          { fn: () => { if (C.lu && !G.SZFX) C.lu.alpha = 0.0001; }, say: L({ do: () => { if (G.SZFX) G.SZFX.cue('luoFly'); else if (C.lu) C.lu.alpha = 0.0001; } }, nar('（洛千機被打飛出去，撞進寶庫邊緣的白霧裡，不見了。只有槍上的紅纓，在霧邊晃了一下。）'), 蒼('洛千機！'),
            影('（看著蒼真，金綠色的眼睛彎起來）我不是說過嗎——這一帶的人，手腳不乾淨。'), nar('（蒼真愣住了。）'), 影('好好睡吧，東邊來的劍士。')) },
          { fn: () => { SC.shake = 16; fx(K.H, 'dark_wave', 40); }, say: L({ do: () => { if (G.SZFX) G.SZFX.cue('heroFly'); } }, nar('（黑影一掌打在蒼真胸口。蒼真往後飛，撞破寶庫崩開的牆——外面是懸崖。）'), X('蒼真——！！'), 鳶('蒼真！！')) },
          { fn: () => { if (C.ay) C.ay.alpha = 0.0001; if (m.C.sh) { const s0 = m.C.sh; G.NPC = G.NPC.filter(n => n !== s0); } }, say: L(nar('（下墜。雲。風。）'), nar('（黑畫面。風聲越來越遠。）'), 蒼('（……阿鳶。）'), 蒼('（那句話……他說過。在官道上，他說過一模一樣的話。）'),
            nar('（很遠很遠的地方，有人在嘆氣。）'), say('sz_nuwa', '（聲音）……真是的。'), say('sz_nuwa', '（聲音）這孩子，掉得還真深。'), say('sz_nuwa', '（聲音）……撈到了。')) }],
        done: () => { flag('sz6_vault'); flag('sz6_fall'); F().sz_ayuan_gone = 1; F().sz_luo_gone = 1; G.SAVE.markDirty(); G.STORY.later(20, () => { if (SC.id === 'SZ21') SC.trans = { t: 0, to: 'SZ19', at: [760, 640] }; }); } })] });
  K.LOCKS.push((id) => { if (id === 'SZ17' && G.ASSET && G.ASSET.enemies) try { G.ASSET.enemies(['sz_kaiming']); } catch (e) {} });

  /* ======================= 轉場「一個月」＋北歐・希臘之行（台詞稿 2026-12-16_0630_SZ_MONTH_SCRIPT_v1） ======================= */
  const 奧 = t => say('gd_odin', t), 芙 = t => say('gd_freyja', t), 兀 = t => say('gd_urd', t), 薇 = t => say('gd_verdandi', t), 詩 = t => say('gd_skuld', t), 阿斯 = t => say('gd_asmund', t);
  const 宙 = t => say('宙斯', t), 雅 = t => say('雅典娜', t), 福 = t => say('福金', t), 巨 = t => say('巨人隊長', t);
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
  (function szT() { const T2 = G.TITLE; if (!T2 || !T2.add) return setTimeout(szT, 300);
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
        beats: () => [{ say: L(nar('（白玉的天花板。有人在旁邊打瞌睡。）'), X('（猛地抬頭）……蒼真？蒼真！'), X('你醒了……你醒了……（把臉埋進袖子裡）'), 蒼('（想坐起來，胸口一陣痛）……阿鳶呢。'), nar('（沒有人回答。）'),
            媧('（從殿外飄進來）被帶走了。神器也是。'), 媧('你掉進雲海的時候，我剛好在。……再晚一點，就撈不到了。'), 蒼('那個黑影……是什麼？'), 羲('我們也在想。'), 羲('崑崙的結界，不讓外面的神進來。完整的神，一步都踏不進來。'),
            羲('可是那個東西進來了。'), 媧('（低聲）……結界只擋得住完整的神。'), 媧('如果有誰，把自己切成兩半——'), 羲('（打斷）沒有證據的事，不要說。'), 媧('……嗯。'), 蒼('它說，阿鳶是「鑰匙」。開什麼的鑰匙？'),
            羲('（沉默很久）……無盡深淵。'), 羲('天下最深的地方。上古諸神之戰的最後，敗的那一邊被關在那裡。門要用上古的神器才打得開——還要盤古的血。'), X('（站起來）……深淵。'),
            X('蒼真，你記得嗎？打完八岐的時候，須佐之男大人說過——「聽到『深淵』兩個字，要告訴我。」'), 蒼('……記得。'), X('我去寫信。神社的八咫烏，一定找得到他。'),
            媧('（看著小雪跑出去，對伏羲小聲）……那孩子，也跟某個人很像。'), 羲('嗯。')) }],
        done: () => { flag('szm_wake'); flag('sz_crow'); } }),
      week(1, '', [X('（端著藥）女媧大人說，你的骨頭斷了三根。……不准下床。'), PX('hayate', '我飛下山看過了。西北的沙漠起了很大的沙暴，沙裡有人在走——一排一排的，像軍隊。'),
        PX('ibaraki', '西北那邊在打仗，可是看不到人。', '茨木說西北那邊在打仗，可是看不到人。'), X('山下的村子說，好多以前只在書上的兇獸，從地底下跑出來了。')]),
      week(2, '', [PX('kuzuha', '狐族的朋友從天京傳話來……城裡有人睡著了，叫不醒。一個、兩個……越來越多。'), X('昭寧公主寫了信來。（念）「天京的大夫都說是怪病。我不信。蒼真，你好了一定要回來。」'),
        PX('enno', '地震的線，我畫在地上了。你看——所有的裂縫，都往同一個方向延伸。西邊。很高的地方。')]),
      week(3, '', [PX('yorimitsu', '南邊的山裡有黑煙。不是燒村子的煙。是從一座寨子裡冒出來的，很黑，很臭。', '賴光大人說，南邊有一座寨子，冒著不好的黑煙。'),
        PX('shion', '湖、河、井……這個月所有的水，都在往西流一點點。很小，可是每一條都是。'), X('（低頭）……阿鳶，不知道現在怎麼樣。'), 蒼('活著。'), X('你怎麼知道？'), 蒼('它說她是鑰匙。鑰匙，要留著。')]),
      week(4, '', [PX('takemikazuchi', '高原上的雷雲，三天沒有散了。雷是往地下打的。'), say('shiro', '（在殿門口嗅了嗅）……有鳥。兩隻。不是這座山的。')]),
      fn('SZ19', '崑崙深處：兩隻鳥', { near: null, cast: GODS().concat([{ k: 'ow', u: 'n_sz_owl_messenger', name: '貓頭鷹', at: [910, 610], face: -1, act: 'perch' }]),   /* r3.772.0：貓頭鷹＝SZV2_03 信鴞；福金＝北歐外傳的渡鴉本人（動物 NPC 會自己飛走 → 用圖集站位） */
        beats: (C, m) => [{ fn: () => { bStand(m, 'fj', 'n_gd_huginn', 'perch_idle', '福金', 980, 600, -1, 1); }, wait: 5 }, { say: L(nar('（一隻黑色的渡鴉，和一隻灰白的貓頭鷹，一前一後落在殿前的白玉欄杆上。兩隻鳥互相看了一眼。）'), X('……福金？'), 福('人間的劍士。找你找了很久。主人說，你不在神社，就在天的另一邊。'),
            福('主人要我傳話——「北方的冬天，不見了。上來，我讓你看。」'), 蒼('冬天……不見了？'), 福('巨人們不再往人間走。全部往下走了。往地底下。'),
            nar('（貓頭鷹歪著頭，張開翅膀。翅膀下綁著一塊發光的白色小石頭——奧林匹斯的神石。）'), 雅('（從石頭裡傳出來）……東方的劍士。聽得到嗎？'), 雅('塔耳塔洛斯的門在震。父親三天沒有說話了。……請你來一趟。'),
            羲('（走過來，看著兩隻鳥）北方的神。西方的神。……都在同一個月，往東邊送信。'), 媧('（嘆氣）底下的東西，醒得比我們想的快。'), 蒼('（站起來，扶著柱子）我要去。'), X('你骨頭還沒——'), 蒼('阿鳶在等。'),
            羲('（看著他，很久）……好。'), 羲('（在地上的八卦中央，舉起手裡的矩尺）崑崙是天柱。天下的神界，原本都從這根柱子分出去。'), 羲('我開一扇「天門」。北方一扇，西方一扇。走完，回到這裡。'),
            媧('（把一顆五色的小石子放進蒼真手裡）拿著。斷掉的骨頭，它會替你撐著。')) }],
        done: () => { flag('szm_birds'); toastItem('女媧的補骨石'); goMap('G11', [1150, 660]); } }),
      /* 北方 */
      fn('G11', '奧丁大廳：消失的冬天', { near: 'od', r: 260, label: '奧丁', cast: [{ k: 'od', who: '奧丁', at: [1380, 580] }, { k: 'fr', who: '芙蕾雅', at: [1250, 600] }],
        beats: () => [{ say: L(nar('（大廳的窗外沒有雪。地上的毛皮是乾的。英靈殿的火盆燒得很旺，卻讓人覺得冷。）'), 奧('（坐在王座上，胸口的繃帶已經拆了，可是站起來的時候，還是扶了一下長槍）……來了。'), 奧('你的臉色比上次差。'),
            蒼('掉下懸崖。'), 奧('（笑了一聲，很短）……那就坐下說。'), 奧('諸神黃昏之後，巨人的殘兵一直在人間作亂——你們也打過不少。下雪、冰塊漂上岸、火從地裡冒出來。'), 奧('一個月前，全部停了。'),
            芙('冰巨人回到北邊的冰原，火巨人回到南邊的火之國。……然後，一隊一隊地往下走。'), 芙('沒有人叫牠們。牠們自己走的。'), 奧('巨人聽得到。'),
            奧('這個世界還沒有的時候，只有一道很深很深的裂縫，叫「金倫加鴻溝」。北邊的冰和南邊的火在裂縫裡碰在一起，第一個巨人就是從那裡長出來的。'), 奧('牠們都是從那裡來的。……所以，那裡在叫的時候，牠們聽得到。'),
            X('那裡……在叫牠們？'), 奧('（看著窗外沒有雪的天）有東西在下面醒來了。比巨人更老的東西。'), 芙('還有一件事。'), 芙('（打開一塊黑布，裡面是半截燒得發黑的巨劍）……蘇爾特的劍。諸神黃昏那天，劍斷成兩截，跟他一起沉進熔岩。'),
            芙('我們只撈回這半截。另外半截——熔岩裡找不到了。'), P('ibaraki', '火巨人的劍，被誰撿走了？'), 奧('不是撿。是有人去熔岩裡「拿」的。……那個人不怕火。'), 蒼('……洛基？'),
            奧('（沉默）洛基被世界樹的根拖進地底。我親眼看著的。'), 奧('世界樹的根，很深。深到哪裡，連我都沒有走到過。'), 奧('去樹根看看吧。三女神在那裡等你。……她們看到的，比我多。')) }],
        done: () => flag('szm_odin') }),
      fn('G12', '世界樹根：被拖過的痕跡', { near: 'ur', r: 260, label: '兀兒德', cast: [{ k: 'ur', who: '兀兒德', at: [520, 600] }],
        beats: () => [{ say: L(nar('（樹根盤成的洞口前。地上有一長條被拖過的痕跡，一直延伸進黑暗裡。）'), 兀('（坐在洞口的石頭上，手裡拿著一卷線）……來了啊，外面的孩子。'), 兀('洛基就是從這裡被拖下去的。（指著洞口）你看。'),
            nar('（洞口裡面是空的。拖痕在洞底分成了兩條，往兩個方向。）'), X('……兩條？'), 兀('先別急。先看牆。'), nar('（樹根的內壁上，刻滿了很古老的刻痕：很多不同模樣的神，站在一起，對著一群巨大的身影。）'),
            兀('這是世界樹記得的事。上古諸神之戰——比諾倫、比奧丁、比九個國度都早。'), 兀('那時候，天下所有的神，北方的、西方的、東方的，站在同一邊。對面，是最早的那些巨人。'),
            P('yorimitsu', '（指著刻痕的一角）……這個，是不是用斧頭在撐天的人？'), 兀('東方的神。我們不認得他的名字。'), 兀('（指著一排刻痕，那裡有幾道很新的刮痕）這裡。有人讀過。……讀得很仔細，邊讀邊刻了記號。'),
            兀('刻記號的那隻手，我認得。他以前在我的線上，也刻過一樣的記號。'), nar('（丘陵另一邊傳來腳步聲。一隊冰巨人和火巨人兵走過來，往洞裡走。）'), 兀('牠們要下去了。……別讓牠們走完。')) }], keep: ['ur'] }),
      /* r3.796.0：真的「攔下」——巨人兵排著隊往樹根的洞口走，打到的會回頭打你，走進洞口就算下去了一隻（後面還有隊伍補上）；全部攔下才算完（356 chase） */
      { t: 'fn', map: 'G12', at: [900, 640], text: '世界樹根：攔下往地底走的巨人', run: (q, done) => { if (!G.QSTAGE) return done();
        G.QSTAGE.chase({ map: 'G12', exit: [470, 600], from: [1250, 630], runners: { foes: ['gd_frost_giant', 'gd_fire_giant'], n: 6 }, runSpd: 0.45, orb: 'dark', orbTint: '150,200,255',
          title: '攔下往地底走的巨人', sub: '別讓牠們走進洞口', barLabel: '攔下巨人', gotText: '攔下一隻', escTitle: '下去了一隻！', doneTitle: '巨人隊伍攔下了',
          lines: { start: ['yorimitsu', '排著隊往下走……像被叫回家的人。'], esc: ['shiro', '下去一隻了。後面還有。'] } }, done); } },
      fn('G12', '世界樹根：泉水旁的三女神', { near: 'ur', r: 260, label: '三女神',
        cast: [{ k: 'ur', who: '兀兒德', at: [760, 600] }, { k: 've', who: '薇兒丹蒂', at: [880, 590] }, { k: 'sk', who: '詩蔻蒂', at: [1000, 600] }],
        beats: () => [{ say: L(巨('（倒下前，低聲）……下面……在叫……「回家」……'), 薇('（從泉水邊站起來）辛苦了。……你此刻，心跳得很亂。'), 蒼('一個朋友被帶走了。'), 薇('嗯。我看得到。此刻，她在一個很高、很冷的地方。……她沒有哭。'),
            兀('說回洛基。（把手上的線攤開）這是他的線。從他被生下來，一直到被拖進樹根的那一天。'), 兀('（指著線的末端）你看這裡。'), nar('（線的末端，分成了兩股。一股是暗的，一股是亮的。）'),
            兀('過去，我改不了。可是我看得到——在那個很深的地方，他把自己的線，剪成了兩條。'), X('……人，可以把自己剪成兩半嗎？'), 兀('人不行。神……如果夠想要，就可以。'), nar('（蒼真想起寶庫的黑影，想起霧邊晃了一下的紅纓。）'),
            詩('（眼上的薄紗輕輕晃）……我看到了。'), 詩('一扇門。很大、很老的門。門前面站著一個女孩，一半的天，在她手上。'), 詩('門後面，有一個坐在黑暗裡、手上拿著鐮刀的老人。……他在數時間。'), 薇('（握住詩蔻蒂的手）別看太久。'), 詩('……嗯。'),
            兀('（站起來，把線收好）我們決定了。'), 兀('洛基剪斷了自己的線，命運就斷了一個口。斷掉的口，要有人去接。'), 兀('我們三個，往東方去。去接那條線——不管它接回來的，是什麼東西。'),
            () => F().gd_asmund_ok !== 0 ? [阿斯('我跟妳們去。'), 詩('（小聲）……我就知道你會這麼說。')] : null,
            兀('（看著蒼真）東方的孩子。我們會在你前面。如果在路上看到一個拿著長槍、笑得很好看的人——'), 兀('別太快相信他。也別太快恨他。'), 薇('打完記得回來，我們給你泡茶。')) }],
        done: () => { flag('szm_root'); flag('szm_norns'); } }),
      fn('G11', '奧丁大廳：換我借你', { near: 'od', r: 260, label: '奧丁', cast: [{ k: 'od', who: '奧丁', at: [1380, 580] }, { k: 'fr', who: '芙蕾雅', at: [1250, 600] }],
        beats: () => [{ say: L(奧('三女神要去東方？……我攔不住。也不想攔。'), 奧('人間的劍士。上一次，我問你借刀。這一次——'), 奧('（把長槍頓在地上）換我借你。底下那個東西要是爬出來，告訴福金。英靈殿的戰士，我親自帶去。'),
            芙('（把半截蘇爾特的劍包好，交給蒼真）帶著。另外半截在誰手上，這半截會發燙。')) }],
        done: () => { flag('szm_north'); toastItem('蘇爾特的斷劍'); goMap('O04', [760, 600]); } }),
      /* 西方 */
      fn('O04', '奧林匹斯神殿：十二座空王座', { near: 'ze', r: 280, label: '宙斯', cast: [{ k: 'ze', who: '宙斯', at: [1028, 470] }, { k: 'at', who: '雅典娜', at: [900, 500] }],
        beats: () => [{ say: L(nar('（雲海上的白色神殿。十二座王座，今天全都是空的——連宙斯也沒有坐在上面。他站在神殿邊緣，看著雲海底下。）'), 雅('（迎上來）你來了。……你受傷了？'), 蒼('快好了。'),
            雅('父親在那邊。他三天沒有說話了。（停了一下）……你去問吧。他對你，比對我們好開口。'), 宙('（沒有回頭）凡人的劍士。'), 宙('你知道我們腳底下是什麼嗎？'), 蒼('雲。'),
            宙('雲下面是海。海下面是大地。大地下面，是冥界。'), 宙('冥界再往下——從天上丟一個青銅的鐵砧，要掉九天九夜才落地的地方。'), 宙('塔耳塔洛斯。'), 宙('（終於轉過身）坐吧。這是我的家務事。……可是現在，好像不只是我的了。'),
            宙('最早的時候，天和地生了很多孩子。最大、最強的那十二個，叫泰坦。'), 宙('最小的那一個，叫克洛諾斯。他推翻了自己的父親，坐上了天下的王座。'), 宙('然後，有人跟他說了一個預言——「你的孩子，有一天也會推翻你。」'),
            宙('（停了很久）……所以他把自己的孩子，一個一個吞進肚子裡。'), X('（摀住嘴）……'), 宙('一個、兩個、三個、四個、五個。我的兄弟姊妹，都在他的肚子裡長大。'),
            宙('我是第六個。母親用布包了一塊石頭，騙他說那是我。他吞了石頭。我活了下來。'), 宙('我長大以後，回去找他。讓他把我的兄弟姊妹吐出來。然後——'), 宙('打了十年。'), 宙('天在燒，海在沸，大地在裂。十年。'),
            宙('最後，我們贏了。我把他和站在他那邊的泰坦，全部丟進塔耳塔洛斯，用青銅的門關起來。請百臂的巨人守門。'), 宙('（看著自己的手）……那是我父親。'), P('takemikazuchi', '（很久沒有說話，然後只說了一句）……雷神，也有父親。'),
            nar('（宙斯看了建御雷一眼，點點頭。）'), 蒼('克洛諾斯……是什麼樣的人？'), 宙('人們常把他跟「時間」搞混。名字聽起來很像。'), 宙('（苦笑）也許那不是誤會。他吞下的，就是我們的時間。……他手上那把鐮刀，割的也是時間。'),
            宙('被他抓到的人，會停下來。不是死，是停下來。永遠停在那一刻。')) },
          { say: L(雅('（攤開一張畫在羊皮上的圖）一個月前，百臂巨人傳話上來。'), 雅('塔耳塔洛斯的青銅門，開始震。一開始一天一次。現在，一個時辰一次。'), 雅('門後面……有人在說話。'), 蒼('說什麼？'),
            雅('（看了宙斯一眼，小聲）……他在叫「兒子」。'), nar('（宙斯背對著他們。）'), 雅('還有。門裡面，不只有泰坦的聲音。百臂巨人說，有一個很年輕、很好聽的聲音，一直在笑。'),
            雅('那個聲音說——「門有很多扇。這一扇打不開，就從別的地方開。」'), P('kuzuha', '（小聲）……一直在笑的聲音。'), P('hayate', '屠剛說過一樣的話。山頂上，給他黑石頭的那個人。'),
            雅('（轉向蒼真）東方，是不是也有一扇門？'), 蒼('……無盡深淵。'), 雅('（閉上眼睛）那就是了。')) }],
        done: () => { flag('szm_zeus1'); flag('szm_athena'); } }),
      fn('O05', '奧林匹斯競技場：看台上的宙斯', { near: 'ze', r: 260, label: '宙斯', cast: [{ k: 'ze', who: '宙斯', at: [830, 560] }],
        beats: () => [{ say: L(nar('（空蕩蕩的競技場。宙斯一個人坐在最高的看台上，看著雷雲。）'), 宙('凡人的劍士。你上次在這裡打贏我的時候，我說「好久沒有這麼痛快了」。'), 宙('那是真的。'),
            宙('……可是我沒說的是，我很久沒有那麼「不怕」了。'), 蒼('你怕什麼？'), 宙('（笑了一下，很難看）我怕的不是父親。父親，我打贏過一次。'),
            宙('我怕的是那個預言。「你的孩子，有一天也會推翻你。」——他聽過，他的父親聽過，我也聽過。'), 宙('我把父親關進門裡的那一天，就知道，總有一天，門會開。'), 宙('然後，我就會變成他。'), 蒼('……你不是他。'),
            宙('你怎麼知道？'), 蒼('他吞下自己的孩子。你剛剛講到兄弟姊妹的時候，手在抖。'), 宙('（看著自己的手，很久）……哈。'), 宙('（站起來，雷雲在頭頂翻了一下）凡人的劍士。那扇門要是開了，我父親走出來的時候——'),
            宙('我必須在場。'), 宙('不是為了奧林匹斯。是因為，那是我的家務事。'), 宙('（伸出手）……到時候，替我擋一下別的東西。他，交給我。')) }],
        done: () => flag('szm_zeus2') }),
      fn('O04', '奧林匹斯神殿：雅典娜在門口等著', { near: 'at', r: 240, label: '雅典娜', cast: [{ k: 'at', who: '雅典娜', at: [900, 500] }],
        beats: () => [{ say: L(雅('父親說話了？'), 蒼('說了。'), 雅('（鬆了一口氣，笑）……謝謝。父親的意思也是「謝謝」。'), 雅('（把一根灰白的羽毛交給他）貓頭鷹的羽毛。需要我們的時候，把它丟向天空。奧林匹斯的大門，永遠為你開著。')) }],
        done: () => { flag('szm_west'); toastItem('貓頭鷹的羽毛'); goMap('SZ19', [760, 640]); } }),
      /* 三個名字 */
      fn('SZ19', '崑崙深處：三個名字', { near: null, cast: GODS(),
        beats: () => [{ say: L(羲('回來了。（看他的臉）……你帶回來的東西，比你帶去的多。'), 蒼('北方的神說，世界的最底下有一道裂縫，叫金倫加鴻溝。巨人都是從那裡來的。'), 蒼('西方的神說，冥界再往下，有一個叫塔耳塔洛斯的地方。關著他的父親。'),
            媧('（輕聲）……我們叫它無盡深淵。'), 羲('上古諸神之戰的時候，天下所有的神站在同一邊。打完了，把敗的那一邊推進最深的地方——'), 羲('北方的神從樹根推下去。西方的神從冥界推下去。我們，從這片大陸推下去。'),
            羲('三個名字。底下，是同一個地方。'), X('……所以，那個黑影要阿鳶，是為了從這邊打開它。'), 羲('北方的門被樹根壓著。西方的門有百臂的巨人守著。只有這邊的門——'), 媧('需要盤古的血。（握緊拳頭）……我們就是為了這個，才一直等他。')) },
          { fn: () => { SC.shake = 14; }, wait: 30 },
          { say: L(nar('（大地一震。比這一個月的任何一次都大。）'), P('takemikazuchi', '……雷，往下打了。'), 羲('（閉上眼睛，聽了一會兒）高原的封印，開了。'), 媧('一個月，到了。'), 媧('（看著蒼真）上古之戰的事，我們在高原上說給你聽。……到那裡，我們兩個會跟你們一起去。'),
            蒼('先去哪裡？'), 羲('先把能找回來的，找回來。（攤開地圖）荒漠、九黎、神農架深處、長白、妖界、醉仙湖。'), 羲('被搶走的神器拿不回來，就把還沒被拿走的找齊。軒轅劍、東皇鐘、昊天塔、煉妖壺……還有盤古斧。'),
            X('盤古斧不是被搶走了嗎？'), 媧('搶走它的人，不一定會自己拿著。……斧，會回到想用它的人手上。')) }],
        done: () => flag('szm_done') }),
      fn('SZ19', '崑崙深處・夜：雲海邊', { near: null, cast: GODS(),
        beats: () => [{ say: L(() => xueHere() ? [nar('（殿外的雲海。月光照在雲上，像一片白色的海。）'), 雪('蒼真。這一個月，我們見了好多神。'), 雪('女媧大人在等她的哥哥。奧丁大人說他把命運綁住，命運就一直在等著掙開。宙斯大人……怕自己變成他爸爸。'),
              雪('我以前覺得，神就是很厲害、什麼都知道、什麼都不怕的人。'), 雪('可是他們每一個，都在怕什麼。都在等什麼。都在後悔什麼。'), 雪('……跟我們一樣。'), 蒼('嗯。'), 雪('（笑了一下）所以，我好像比較不怕了。'), 雪('神也會怕，那我們怕，也沒關係。怕著，也可以往前走。')]
              : [nar('（殿外的雲海。月光照在雲上，像一片白色的海。）'), say('shiro', '（坐在雲海邊）……神也會怕。我第一次知道。'), say('shiro', '她以前常說，神社的神明一定什麼都不怕。……如果她聽到宙斯說的話，一定會說「原來大家都一樣」。')],
            P('shiro', '奧丁的兩隻鳥，跟我說了好多話。……牠們也會累。'), P('kuzuha', '芙蕾雅大人還記得小雪的飯糰。……神也會記得這種小事呢。'), P('ibaraki', '宙斯那老頭……我收回所有說他是普通老頭子的話。他是個普通的兒子。'),
            P('hayate', '北方的風停了，西方的風在繞圈，這裡的風往下吹。……全世界的風，都在往同一個地方去。'), P('shion', '三個名字，同一個地方。……那裡一定很冷。'), P('yorimitsu', '神亦有不能斬之物。……吾等的刀，就替他們斬吧。'),
            P('enno', '前鬼說他要寫信給宙斯，叫他別怕。後鬼說宙斯看不懂前鬼的字。……我幫他寫。'), P('takemikazuchi', '（看著雷雲）他說「那是我的家務事」。……我懂。我們都有不能交給別人的那一戰。')) }],
        done: () => flag('sz_heart_6') })] });

  /* ======================= 第七段　西北荒漠（台詞稿 2026-12-16_0640_SZ_CH7_DESERT_SCRIPT_v1） ======================= */
  /* 代用：蒙驍＝官兵圖、副將＝戍卒、伙夫＝店小二（將軍組圖未交）；赫連漠＝沙鬼刀兵放大的精英（同一支軍隊的甲；頭目圖未交） */
  const U_MENG = 'n_sz_meng_xiao', U_VICE = 'n_sz_vice_general', U_COOK = 'n_sz_cook', U_LI = 'n_sz_li_changge', U_TG = 'n_sz_tu_gang';
  const 蒙 = t => say('蒙驍', t), 副 = t => say('副將', t), 伙 = t => say('伙夫', t), 隊 = t => say('官兵隊長', t), 朱 = t => say('朱厭', t), 蜃 = t => say('蜃', t), 李 = t => say('li_changge', t), 赫 = t => say('赫連漠', t), 相 = t => say('相柳', t);
  const 屠2 = t => say('sz_tu_gang', t), 二2 = t => say('sz_bandit_second', t);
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
        if (e && e.hp <= e.hpMax * 0.5 && e.hp > 0 && !G.DLG.active()) { i = 1; G.DLG.start(L({ do: () => { const S = G.SZFX; if (S) S.clash(S.who('李長歌'), S.need('赫連漠', 'b_sz_helian_mo', 1.33, 260), { a: 'guard', b: 'skill1' }); } }, nar('（李長歌拔出劍，擋下赫連漠的一戟。劍身上的日月星辰，在陽光下閃了一下。）'), 赫('（停住了。眼睛裡的綠霧，散開了一點點）……這把劍。'),
          赫('……陛下的劍？'), 赫('陛下……陛下親自來了嗎？雨……雨停了嗎？蚩尤……'), nar('（李長歌看著他，沒有說話。）'), { do: () => { const S = G.SZFX, b = S && S.need('赫連漠', 'b_sz_helian_mo', 1.33, 260); if (b) { S.burst(b.x, b.y - 40, 'rot_mist', 60); S.burst(b.x, b.y, 'fear_cry', 50); } } }, nar('（綠霧又湧回赫連漠的眼睛裡。他抱著頭，嘶吼。）'), 赫('——守住！！不准退！！'),
          P('kuzuha', '他身上有一股藥味……很好聞的藥味。跟神女手心的味道一樣。'), X('……神農鼎。有人用神農鼎，把他叫醒了。'))()); return; } G.STORY.later(6, w); }; G.STORY.later(60, w); }; return b; })();
  const HELIAN = (at, face, clip) => ({ k: 'hl', u: 'n_sz_helian_mo', name: '赫連漠', at, face, act: clip === 'hurt' ? 'down' : null });   /* r3.771.0：赫連漠站位（正式圖；打完＝單膝跪地停住） */
  const spare = () => F().sz_tugang === 'spare', killed = () => F().sz_tugang === 'kill';
  Q.add({ id: 'sz7', ch: 17, main: true, after: 'szm', title: '西北荒漠', desc: '伏羲說：被搶走的神器拿不回來，就把還沒被拿走的找齊。先去西北的拒馬關。', reward: { exp: 4400, gold: 2600 },
    steps: [
      /* 第一場　關上的火 */
      fn('SZ22', '拒馬關：守關的將軍', { near: 'mx', r: 220, label: '蒙驍',
        cast: [{ k: 'mx', u: U_MENG, name: '蒙驍', at: [1300, 600], face: 1 }, { k: 'vg', u: U_VICE, name: '副將', at: [1420, 580], face: 1 }, { k: 'ck', u: U_COOK, name: '伙夫', at: [1150, 620], face: 1 }],
        beats: () => [{ say: L(nar('（土黃色的城牆，城頭的紅旗被風沙打得破破爛爛。關門前擺滿了拒馬，木頭上插著很多斷掉的箭。）'), 副('（在城頭大喊）什麼人！報上名來！'), 蒼('東邊來的。從崑崙下來。'), 副('崑崙？（跟旁邊的兵說了幾句）……開門！'),
            nar('（關內。傷兵躺了一地，伙夫抱著一大鍋粥一個一個餵。）'), 蒙('（摘下頭盔，臉上一道新的刀痕）我是守關的蒙驍。……你們運氣好，白天來。'), 蒙('晚上，沙裡會有兵走出來。一排一排，不說話，不怕刀。打退了，天一亮就沉回沙裡；第二天晚上，又來。'),
            X('是什麼樣的兵？'), 副('（丟過來一塊生鏽的甲片）這個。從死掉的沙鬼身上剝下來的。'), P('yorimitsu', '（翻看甲片）……這種甲，我只在神社的古畫上看過。很老很老的形制。'), 蒙('老得連天京的書庫都查不到。'),
            蒙('一個月了。我的兵一天比一天少。沙鬼一天比一天多。'), 蒙('沙裡有一個發號施令的。我沒看到他的臉，只聽得到聲音——每天晚上，從沙丘後面喊同一句話：「守住！不准退！」'), 蒙('（苦笑）……喊得跟我一模一樣。'),
            () => killed() ? [隊('（走過來行禮）東邊的劍士！昭寧公主派我們來的。她說，「你們殺了屠剛，那黑虎寨的賬，就由天京來還」。'), 蒙('公主的兵很能守。……可是守，守不出答案。')]
              : [伙('（盛了一碗粥給蒼真）聽說天京那邊的山賊散了？……可惜，散了的山賊不會來守關。（停了一下）……還是說，會？')]) }],
        done: () => flag('sz7_pass') }),
      /* 第二場　出兵 */
      fn('SZ23', '關下山谷：跟著沙鬼走', { near: null, cast: [{ k: 'mx', u: U_MENG, name: '蒙驍', at: [260, 650], face: 1 }],
        beats: () => [{ say: L(蒙('守了一個月，我想清楚了。'), 蒙('沙鬼每天晚上從西邊來，天亮回去。牠們回去的地方，就是那個喊「守住」的人在的地方。'), 蒙('今天天亮，我們跟著牠們走。……你們，願不願意跟我的兵一起？'), 蒼('走。')) }], keep: ['mx'] }),
      { t: 'kill', map: 'SZ23', at: [900, 640], text: '關下山谷：擊退沙鬼兵', n: 12, foes: ['sz_shagui_blade', 'sz_shagui_bow'] },
      fn('SZ23', '關下山谷：谷口岩石上的野獸', { near: null, cast: [{ k: 'zy', anim: 'e_sz_zhuyan', clip: 'idle', hk: 0.9, nat: 1, name: '朱厭', at: [1180, 560], face: -1 }, { k: 'mx', u: U_MENG, name: '蒙驍', at: [940, 640], face: 1 }],
        beats: C => [{ say: L(nar('（谷口的岩石上，一隻白頭紅腳、像猿又像人的野獸坐著，看著官兵的隊伍。）'), P('kuzuha', '朱厭……書上說，牠一出現，天下就會有大兵。'), 朱('（開口，聲音很啞）……又是兵。'),
            朱('我一出現，就有仗。每一次都是。……人說是我帶來的仗。'), 朱('其實，是仗先來，我才出現。我只是聞得到。'), 朱('（看著蒼真）你要殺我嗎？殺了我，仗也不會停。'),
            { choice: [
              { label: '讓牠走', then: [{ do: () => { F().sz7_zhuyan = 1; G.SAVE.markDirty(); } }, 蒼('你走吧。'), 朱('（愣了一下）……第一次有人這麼說。'), 朱('（跳上岩石，回頭）西邊的沙裡，有一個等了很久的人。他身上的仗，比我聞過的都老。')] },
              { label: '打倒牠', then: [{ do: () => { F().sz7_zhuyan = 0; G.SAVE.markDirty(); } }] }] }) },
          { fn: () => { if (C.zy) { C.zy.alpha = 0; G.NPC = G.NPC.filter(n => n !== C.zy); } }, wait: 5 }] }),
      ckill(() => F().sz7_zhuyan === 0, { map: 'SZ23', at: [1150, 600], text: '關下山谷：打倒朱厭', elite: '朱厭', eliteT: 'sz_zhuyan', eliteR: 1.1, eliteSub: '一出現，天下就有大兵' }),
      { t: 'fn', map: 'SZ23', text: '關下山谷：朱厭倒下', run: (q, done) => { if (F().sz7_zhuyan !== 0) { flag('sz7_march'); done(); return; } G.DLG.start([朱('（倒下）……你看。仗還是沒停。')], () => { flag('sz7_march'); done(); }); } },
      /* 第三場　沙丘上的包圍 */
      fn('SZ25', '海市蜃樓綠洲：湖邊的歡呼', { near: null, cast: [{ k: 'mx', u: U_MENG, name: '蒙驍', at: [400, 650], face: 1 }, { k: 'sh', anim: 'e_sz_shen', clip: 'idle', hk: 0.9, nat: 1, name: '蜃', at: [700, 600], face: -1 }],
        keep: ['mx'],
        beats: C => [{ say: L(nar('（黃沙的盡頭，突然出現一片綠洲。湖水、椰棗樹、白色的帳篷。官兵們歡呼起來，往湖邊跑。）'), P('shion', '……不對。那個湖，沒有水的味道。'),
            nar('（官兵跑到湖邊的那一刻，綠洲像玻璃一樣碎掉。四面八方的沙丘上，站滿了沙鬼兵。）'), 蒙('（拔刀）……中計了。圍成圓陣！'), nar('（沙地上浮起一隻像大蛤蜊又像龍的東西，吐出一口白氣，四周又出現了好幾片綠洲。）'),
            蜃('……你們看到的，是真的，還是假的？'), 蜃('我吐出來的東西，我自己也分不清。你分得清嗎？'),
            { choice: [
              { label: '指出真綠洲的方向', then: [{ do: () => { F().sz7_shen = 1; G.SAVE.markDirty(); } }, 蒼('那邊。有鳥在飛。假的綠洲，鳥不會去。'), 蜃('（安靜了很久）……原來，要看鳥。'), 蜃('謝謝。……我吐了幾千年的夢，第一次有人告訴我，哪個是醒的。')] },
              { label: '打倒牠', then: [{ do: () => { F().sz7_shen = 0; G.SAVE.markDirty(); } }] }] }) },
          { fn: () => { if (C.sh) { C.sh.alpha = 0; G.NPC = G.NPC.filter(n => n !== C.sh); } }, wait: 5 }] }),
      ckill(() => F().sz7_shen === 0, { map: 'SZ25', at: [800, 620], text: '海市蜃樓綠洲：打倒蜃', elite: '蜃', eliteT: 'sz_shen', eliteR: 1.1, eliteSub: '吐出來的綠洲分不清真假' }),
      { t: 'kill', map: 'SZ25', at: [800, 640], text: '海市蜃樓綠洲：被沙鬼包圍', n: 10, foes: ['sz_shagui_blade', 'sz_shagui_bow', 'sz_shagui_rider'] },
      { t: 'fn', map: 'SZ25', text: '海市蜃樓綠洲：又一波沙鬼', run: (q, done) => { if (F().sz7_zhuyan === 1) { done(); return; } G.DLG.start([nar('（沙丘後面又湧出一波沙鬼兵。）')], done); } },
      /* r3.796.0：和蒙驍背靠背撐住——沙鬼兵一波一波撲向他，上方「蒙驍」安危條與剩餘秒數（356 ritual 守護） */
      { t: 'fn', map: 'SZ25', at: [800, 640], text: '海市蜃樓綠洲：撐住', run: (q, done) => { if (!G.QSTAGE) return done();
        G.QSTAGE.ritual({ map: 'SZ25', p: [800, 640], npc: { u: U_MENG, name: '蒙驍', face: 1, fight: { q: ['atk1', 'atk2', 'atk3'], sk: 'skill1', fx: 'whirlwind', n: '破陣槍', line: '「拒馬關的槍，只往前！」' } }, guard: 1, dur: 35, hitDmg: 3, foes: ['sz_shagui_blade', 'sz_shagui_bow'], maxN: 6, every: 300, elite: false, dist: 360,
          sigil: false, aura: false, shards: false, inflow: false, marks: [], fin: 'calm', cam: 1.3, sfx: ['x2_core', 'fx_dust', '210,180,130', 1.4],
          title: '撐住', sub: '沙鬼兵從四面湧上來', barLabel: '蒙驍', failTitle: '蒙驍倒下了', doneTitle: '這一波退了', lines: { hit: '……還撐得住！', near: '沙鬼兵衝著蒙驍去了！' } }, done); } },
      fn('SZ25', '海市蜃樓綠洲：撐不住了', { near: null,
        cast: [{ k: 'mx', u: U_MENG, name: '蒙驍', at: [700, 650], face: 1 }, { k: 'tg', u: U_TG, name: '屠剛', at: [1500, 560], face: -1 }, { k: 'li', u: U_LI, name: '李長歌', at: [1100, 470], face: -1 }],
        keep: ['mx'],
        beats: (C, m) => [{ fn: () => { if (!spare() && C.tg) { C.tg.alpha = 0; } if (C.li) C.li.alpha = 0; if (G.SZFX) G.SZFX.foes(['sz_shagui_blade', 'sz_shagui_bow', 'sz_shagui_blade'], 12, { at: [760, 640], r: 330, from: [420, 620] }); }, say: L(蒙('（背靠著背）……撐不住了。'), X('蒼真——西邊的沙丘！又來了！')) },   /* r3.798.0：沙鬼兵真的從西邊湧上來圍住 */
          { fn: () => { if (spare() && C.tg) npcGo(C.tg, 940, 620, 3.2); }, wait: 10 },
          { until: () => !spare() || !C.tg.march, late: () => { if (C.tg) { C.tg.x = 940; C.tg.y = 620; C.tg.march = 0; settle(C.tg); } }, wait: 300 },
          { say: L(() => spare() ? [nar('（東邊的沙丘上，響起一聲口哨——不是好聽的那種，是很粗、很響的山賊口哨。）'), 屠2('（扛著大刀從沙丘上衝下來，後面跟著幾十個山賊）黑虎寨的——不對，以前是黑虎寨的！都給我殺過去！'),
              二2('大哥！我們現在叫什麼？'), 屠2('叫「還債的」！'), 蒙('（愣住）……山賊？'), 屠2('（一刀劈開兩個沙鬼，回頭對蒼真咧嘴笑）東邊的！我說過，這條命記下了！'), 屠2('（看著越來越多的沙鬼）……不過，好像還是不太夠。')] : null) },
          { fn: () => { if (C.li) { C.li.alpha = 1; pose(C.li, 'drink'); if (G.SZFX) for (const e of G.SZFX.L) e.face = C.li.x > e.x ? 1 : -1; } }, say: L(nar('（沙鬼兵一起停了下來。所有的沙鬼，同時轉向同一個方向。）'), nar('（西邊的沙丘頂上，坐著一個男人。白衣、舊藍外袍，腰上掛著一個紅色的酒葫蘆。他正仰頭喝酒。）'),
            李('（喝完最後一口，擦擦嘴）……吵死了。'), nar('（他站起來，從背後的舊劍鞘裡，拔出一把青銅色的劍。劍身上，一面刻著日月星辰，一面刻著山川。）'), 李('仗打了這麼久，你們不累嗎？')) },
          { fn: () => { if (G.SZFX && C.li) { const t1 = G.SZFX.toward(C.li, 320) || [C.li.x + 800, C.li.y + 120]; G.SZFX.wave(C.li, t1[0], t1[1], { steps: 14, band: 1.6 }); G.SZFX.later(34, () => { const t2 = G.SZFX.toward(C.li, 380); if (t2) G.SZFX.wave(C.li, t2[0], t2[1] - 60, { steps: 12, band: 1.2, clip: 'skill2' }); }); } else { pose(C.li, 'skill1'); fx(C.li, 'holy_trail', 50); } }, wait: 95 },   /* r3.798.0：兩道劍氣真的推過去，沙鬼一隻一隻打飛化沙 */
          { fn: () => { if (G.SZFX) for (const e of G.SZFX.L) if (e.st !== 'dead') { e._to = [e.x + (e.y < 640 ? -60 : 60), e.y + (e.y < 640 ? -120 : 120)]; } }, wait: 30 },   /* 剩下的往兩邊退，包圍圈裂開一條路 */
          { say: L(nar('（一道金色的劍氣從沙丘頂上一路推過去。沙鬼兵一排一排化成沙，像被風吹散的沙堆。包圍圈從中間裂開一條路。）'), nar('（安靜。）'), () => spare() ? 屠2('（張著嘴）……') : null, 蒙('……一劍。'),
            X('（小聲）……蒼真，那把劍……'), P('takemikazuchi', '……那不是凡人的劍。')) }, { fn: () => { if (G.SZFX) G.SZFX.clear(); }, wait: 20 }],
        done: () => flag('sz7_siege') }),
      /* 第四場　喝酒的劍客 */
      fn('SZ25', '海市蜃樓綠洲：喝酒的劍客', { near: 'li', r: 220, label: '李長歌',
        cast: [{ k: 'li', u: U_LI, name: '李長歌', at: [900, 600], face: -1 }, { k: 'mx', u: U_MENG, name: '蒙驍', at: [700, 650], face: 1 }, { k: 'tg', u: U_TG, name: '屠剛', at: [1020, 630], face: -1 }],
        beats: C => [{ fn: () => { if (!spare() && C.tg) { C.tg.alpha = 0; G.NPC = G.NPC.filter(n => n !== C.tg); } }, say: L(李('（把劍收回鞘，走下沙丘）喲。東邊來的？刀的形狀不一樣。'), 蒼('……你也這麼說。'), 李('還有誰這麼說過？'), 蒼('一個紅頭髮的槍客。'),
            李('（想了一下）沒見過。（打開葫蘆，又喝了一口）李長歌。到處喝酒的。'), 蒙('（抱拳）閣下救了我的兵。拒馬關，欠你一條命。'), 李('不欠。（揮揮手）我不是來救人的。我是來找人的。'), 蒼('找誰？'),
            李('（看著西邊的沙）喊「守住」的那個。'), 李('這些沙裡的兵，你們打的時候沒發現嗎？他們不搶東西、不殺逃跑的人。只是守。'), 李('他們是打過仗的人。很久很久以前的仗。……還不知道仗已經打完了。'),
            李('所以我每天晚上都來，一排一排地告訴他們。（拍拍劍鞘）用這個說，他們比較聽得懂。'), X('那把劍……是哪裡來的？'), 李('（笑）劍自己找上我的。我喝醉了，醒來就在手邊。甩也甩不掉。'),
            李('（看著蒼真）你們要往西？'), 蒼('要找回一些東西。還有一個人。'), 李('那就一起吧。……一個人喝酒，有點無聊。'),
            () => spare() ? [屠2('（把大刀往沙裡一插）那我們回關上守著。……東邊的，下次見面，請我喝一杯。'), 李('（把葫蘆丟過去）先喝我的。')] : null) }],
        done: () => flag('sz7_li') }),
      /* 第五場　海市蜃樓 */
      fn('SZ24', '西北荒漠：一層一層的假綠洲', { near: null, cast: [{ k: 'li', u: U_LI, name: '李長歌', at: [280, 640], face: 1 }],
        beats: (C, m) => [{ say: L(李('喊「守住」的那個人，在一片真的綠洲裡。可是那片綠洲，被一層一層的假綠洲蓋住了。'), 李('要讓他看到我們，就得把他的兵一排一排打散。……打到他自己出來點名。')) }, allyFight(m, 'li', U_LI, '李長歌')] }),
      { t: 'kill', map: 'SZ24', at: [900, 640], text: '西北荒漠：打散沙鬼', n: 100, foes: ['sz_shagui_blade', 'sz_shagui_bow', 'sz_shagui_rider', 'sz_dayuan'] },
      eliteRun('SZ24', '西北荒漠：打倒沙鬼精英', ['sz_shagui_blade', 'sz_shagui_rider', 'sz_shagui_bow'], 10, i => i === 5 ? [李('（喝了一口酒）快了。我聽到他在數人頭了。')] : null),
      fn('SZ24', '西北荒漠：蜃樓剝落', { near: null, cast: [{ k: 'li', u: U_LI, name: '李長歌', at: [760, 650], face: 1 }],
        beats: () => [{ fn: () => { allyDrop('li'); F().sz_portal = 1; G.SAVE.markDirty(); }, say: L(nar('（風停了。地平線上的海市蜃樓一層一層剝落，露出一片真的綠洲。綠洲前面的沙地上，亮起一個舊舊的、刻著雲紋的石圈。）'),
            () => F().sz7_shen === 1 ? [nar('（一道淡白色的光從天上落在石圈上。）'), 蜃('……醒的那一個，在這裡。')] : null, 李('……出來了。')) }],
        done: () => flag('sz7_portal') }),
      /* 第六場　仗打完了 */
      fn('SZ26', '真綠洲：背對著湖的將軍', { near: 'hl', r: 320, label: '湖邊的將軍', cast: [{ k: 'li', u: U_LI, name: '李長歌', at: [900, 650], face: 1 }, HELIAN([1150, 620], 1)],
        beats: C => [{ fn: () => { if (C.hl) C.hl.face = 1; }, wait: 2 }, { fn: () => { if (C.hl) C.hl.face = -1; }, say: L(nar('（綠洲的湖邊，沙地上插滿了斷掉的戈和破旗。一個披著沙黃色鎧甲的高大將軍，背對著他們站在湖邊。鎧甲的縫隙裡，一直有沙在流。）'), 赫('（沒有回頭）……第幾天了。'), 赫('守住。守住。不准退。'),
            赫('女主人說過，只要守住這片綠洲，雨師的雨就過不來。蚩尤的兵就過不來。'), 赫('（轉身。他的臉是乾裂的，眼睛裡沒有光，只有一層綠色的霧）……你們是蚩尤的人？'), 蒼('不是。仗已經——'), 赫('（拔出長戈）不是我們的人，就是蚩尤的人！')) }, { fn: () => { if (C.hl) G.NPC = G.NPC.filter(n => n !== C.hl); }, wait: 2 }] }),
      helianStep,
      fn('SZ26', '真綠洲：仗，打完了嗎', { near: null, cast: [{ k: 'li', u: U_LI, name: '李長歌', at: [1000, 650], face: 1 }, HELIAN([1130, 640], -1, 'hurt')],
        beats: C => [{ fn: () => { allyDrop('li'); }, say: L(nar('（赫連漠跪倒在湖邊。鎧甲的縫隙裡，沙一直流出來。眼睛裡的綠霧散了。）'), 赫('（看著湖，聲音很輕）……仗，打完了嗎？'), 李('（蹲下來，跟他平視）打完了。'), 李('很久很久以前就打完了。你們贏了。'),
            赫('……贏了。'), 赫('（笑了一下，乾裂的臉上第一次有表情）……那，女主人呢？'), 李('她也休息了。'), 赫('……那就好。'), 赫('（看向身後插滿斷戈的沙地）……兄弟們。'), 赫('可以回家了。'),
            nar('（赫連漠化成沙，被風吹進湖裡。沙地上的斷戈和破旗，一支一支跟著化成沙。）')) },
          { fn: () => { fx(C.hl, 'sand_throw', 50); fx(C.hl, 'drop_dust', 50); if (C.hl) { hold(C.hl); AMB().remove(C.hl); } }, wait: 30 },
          { say: L(李('（站起來，打開葫蘆，把酒倒在沙上）……辛苦了。')) },
          { fn: () => { SC.shake = 10; }, say: L(nar('（湖水開始翻騰，變成墨綠色。一股很重的腥臭味。）'), nar('（九顆人頭的巨蛇，從湖心升起來。每一顆頭都在笑。）'), P('kuzuha', '相柳……！共工的臣子，九個頭，吐出來的東西能讓土地變成毒沼。'),
            相('（九張嘴一起）可惜。可惜。那個守門的老傢伙，終於倒了。'), 相('他守了幾千年，不讓我出這個湖。……現在，這片沙漠是我的了。'), 李('（把劍拔出來，搖搖晃晃地站好）……原來他守的不是綠洲。是你。'), 李('那就換我們來守。')) },
          { fn: () => { const n = C.li; if (n) { allyJoin('li', U_LI, '李長歌', n.x, n.y); AMB().remove(n); delete C.li; } }, wait: 5 }] }),
      bossStep('SZ26', 'sz_xiangliu', '真綠洲：打倒相柳', [1150, 620]),
      fn('SZ26', '真綠洲：湖底的軍旗', { near: null, cast: [{ k: 'li', u: U_LI, name: '李長歌', at: [1000, 650], face: 1 }],
        beats: () => [{ fn: () => allyDrop('li'), say: L(nar('（湖水慢慢變清。湖底，沉著一面破舊的、繡著旱魃紋的軍旗。）'), X('……他真的守住了。一直守到最後。')) }],
        done: () => { flag('sz7_helian'); flag('sz7_xiangliu'); toastItem('旱魃軍旗'); } }),
      /* 第七場　回關 */
      fn('SZ22', '拒馬關：沙鬼沒有再來了', { near: 'mx', r: 220, label: '蒙驍',
        cast: [{ k: 'mx', u: U_MENG, name: '蒙驍', at: [1300, 600], face: 1 }, { k: 'ck', u: U_COOK, name: '伙夫', at: [1150, 620], face: 1 }, { k: 'li', u: U_LI, name: '李長歌', at: [1450, 620], face: -1 }],
        beats: C => [{ say: L(蒙('沙鬼……沒有再來了。'), 蒙('今天晚上，是我守關以來，第一次可以睡覺的晚上。'), 蒙('（看著李長歌）那個喊「守住」的人……是什麼人？'), 李('一個跟你一樣的將軍。'),
            nar('（蒙驍沉默很久，然後把頭盔放在城牆上，朝西邊行了一個軍禮。）'), 伙('（端著一大鍋肉湯）今晚加菜！誰都不准跟我搶第一碗——除了那個喝酒的。'), 李('（舉起葫蘆）配湯正好。')) },
          { fn: () => pose(C.li, 'drink'), say: L(() => xueHere() ? [nar('（城頭。風停了，沙漠上的星星多得像撒出去的鹽。）'), 雪('蒼真。那個將軍……守了幾千年。'), 雪('沒有人告訴他仗打完了。他就一直守。'),
              雪('（抱著膝蓋）……兩岸城被黑水淹的時候，孫六隊長也說「我守」。他守了七天。'), 雪('如果那時候我們沒回去，他會不會也一直守下去？守到變成沙？'), 蒼('我們回去了。'),
              雪('嗯。（笑了一下，眼眶紅紅的）……所以，要記得回去。不管去多遠，都要記得回去告訴守著的人，「打完了」。')]
              : [nar('（城頭。風停了，沙漠上的星星多得像撒出去的鹽。）'), say('shiro', '（趴在城垛上）……她以前說過，守著的人最怕的，不是敵人。是沒有人回來。'), say('shiro', '……我會回去的。替她。')],
            P('shiro', '沙子化掉的時候，我聽到很多人在說「回家」。……好吵，可是很好。'), P('kuzuha', '那個將軍最後笑了。……狐狸也會替別人高興的。'), P('ibaraki', '等了幾千年，只為了聽一句「打完了」。……鬼也做不到。'),
            P('hayate', '沙漠的風，以前一直往東吹。今天晚上，往西吹了。……好像在送人。'), P('shion', '湖底的旗子，我想把它洗乾淨。……可以嗎？'), P('yorimitsu', '武人之死，不在倒下之時，而在無人記得之時。……我會記得他。'),
            P('enno', '前鬼哭了。後鬼說他沒哭，只是沙子跑進眼睛。……後鬼自己也是。'), P('takemikazuchi', '那把劍……揮出去的時候，雷都安靜了。那個喝酒的，不簡單。'), 李('……我？我只是個喝酒的。（看著西邊）……下一個要去哪？')) }],
        done: () => flag('sz_heart_7') })] });

  /* ======================= 第八段　九黎（台詞稿 2026-12-16_0650_SZ_CH8_JIULI_SCRIPT_v1） ======================= */
  /* 代用：長老＝高原老人、巫祝＝九黎織布婦、守封印的戰士／平原醒來的戰士＝九黎獵手、說災星的老人＝村長、聖母黎素心＝貴婦（人物包未交，均無半身像）
   *       蚩尤＝對馬現有圖（不持斧；半身像只有持斧版，先不放）、赫爾＝北歐現有圖半透明 */
  const U_ELD = 'n_sz_jiuli_elder', U_WU = 'n_sz_jiuli_shaman', U_GRD = 'n_sz_jiuli_guard', U_KID = 'n_sz_folk_jiuli_child', U_OLD = 'n_sz_jiuli_oldman', U_SU = 'n_sz_li_suxin';
  const 長 = t => say('長老', t), 巫 = t => say('巫祝', t), 守 = t => say('守封印的戰士', t), 童 = t => say('孩童', t), 叟 = t => say('sz_jiuli_oldman', t), 戰 = t => say('九黎戰士', t), 素 = t => say('黎素心', t), 素魔 = t => say('li_suxin_possessed', t), 蚩 = t => say('sz_chiyou', t), 赫爾 = t => say('赫爾', t);
  /* 〔白〕：暴雨結局時這句換人說（who＝替代的人） */
  const XW = (t, who) => () => xueHere() ? say('xue', t) : say(who, t);
  /* 〔夥〕不指定誰：隊伍裡第一位說 */
  const PA = t => () => { const id = team()[0]; return id ? say(K.PN[id], t) : null; };
  /* 頭目圖集當站位人物（蚩尤、赫爾）：先載圖集再放進場；ghost＝半透明 */
  function bStand(m, k, anim, clip, name, x, y, face, hk, ghost) { const n = { anim, hk: hk || 1, nat: 1, name, x, y, face: face || -1, noName: 1, szGhost: ghost ? 1 : 0 }; G.NPC.push(n); m.C[k] = n; (m.sts = m.sts || []).push(n);
    Promise.resolve(G.ANIM.load(anim)).then(u => { if (u && u.act) { n.u = u; n.clip = u.act[clip]; } }); return n; }
  const bGone = (m, k) => { const n = m.C[k]; if (n) { G.NPC = G.NPC.filter(o => o !== n); delete m.C[k]; } };
  (function gh() { const d0 = G.drawNpc; if (!d0) return setTimeout(gh, 80); G.drawNpc = function (n) { if (!n || !n.szGhost) return d0.apply(this, arguments); const c = G.ctx; c.save(); c.globalAlpha *= 0.55; const r = d0.apply(this, arguments); c.restore(); return r; }; })();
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
        beats: (C, m) => [{ fn: () => pose(C.li, 'drink'), say: L(nar('（一望無際的平原。草是暗紅色的。風吹過去，草浪底下露出生鏽的箭頭和斷戈。）'), 李('（停下來，喝了一口酒）……這片平原，以前打過很大的仗。'), 蒼('你怎麼知道？'),
            李('（看著自己的劍）不知道。走到這裡，劍就變重了。'), nar('（一群臉上畫著紅色花紋的戰士從草裡站起來。眼睛是黑的，沒有瞳孔。）'), P('ibaraki', '人？……不對，被什麼東西套著。'),
            XW('他們臉上的花紋……跟阿鳶墜子上的，好像。', 'shiro')) }, allyFight(m, 'li', U_LI, '李長歌')] }),
      { t: 'kill', map: 'SZ33', at: [1000, 640], text: '涿鹿平原：擋下被附身的九黎戰士', n: 8, foes: ['sz_jiuli', 'sz_tongtou', 'sz_chimei'] },   /* r3.772.0：魑魅正式圖 */
      fn('SZ33', '涿鹿平原：醒過來的戰士', { near: 'jw', r: 260, label: '倒在地上的戰士', cast: [{ k: 'jw', u: U_GRD, name: '九黎戰士', at: [1100, 650], face: -1 }],
        beats: C => [{ fn: () => { allyDrop('li'); fx(C.jw, 'dark_wave', 40); }, say: L(nar('（一個九黎戰士倒在地上，黑氣從他身上散開。他睜開眼睛，眼神清醒了。）'), 戰('……我……在這裡做什麼……'),
            戰('聖母……聖母叫我們來守平原……不讓任何人靠近寨子……'), 戰('（看著蒼真）你們……是外面的人？快走……寨子裡，現在不太對。')) }],
        done: () => flag('sz8_plain') }),
      /* 第二場　搖籃曲 */
      fn('SZ34', '九黎寨：門都關著', { near: null, cast: [{ k: 'kd', u: U_KID, name: '孩童', at: [760, 600], face: 1 }, { k: 'gd', u: U_GRD, name: '守封印的戰士', at: [900, 620], face: -1 }, { k: 'li', u: U_LI, name: '李長歌', at: [560, 650], face: 1 }],
        beats: C => [{ say: L(nar('（吊腳樓沿著山坡蓋起來，屋簷下掛著楓葉和骨鈴。可是沒有人在外面。門都關著。）'), 童('（從門縫探出頭）……你們是誰？'), 守('（擋在前面，手按刀柄）外人不准進寨。聖母說的。')) },
          { wait: 1 }] }),
      fn('SZ34', '九黎寨：巫祝與長老', { near: 'wu', r: 260, label: '巫祝',
        cast: [{ k: 'wu', u: U_WU, name: '巫祝', at: [1000, 600], face: -1 }, { k: 'gd', u: U_GRD, name: '守封印的戰士', at: [900, 620], face: -1 }, { k: 'el', u: U_ELD, name: '長老', at: [1160, 590], face: -1 },
          { k: 'od', u: U_OLD, name: '老人', at: [1260, 640], face: -1 }, { k: 'li', u: U_LI, name: '李長歌', at: [780, 650], face: 1 }],
        beats: C => [{ say: L(巫('（從樓上走下來，臉色很差）……讓他們進來吧。平原上的人，是他們救回來的。'), 巫('（壓低聲音）寨子這一個月……不太對。'),
            巫('聖母不唱歌了。以前每天晚上，她都會在祭壇邊上唱一首歌。……這一個月，一次都沒有。'), 巫('她的眼睛變得很冷。每天晚上，一個人去祭祀地。不准任何人跟。'),
            長('（拄著楓木拐杖，從屋裡出來）巫祝，別跟外人說太多。'), XW('……那首歌，是什麼樣的歌？', 'soma'), 巫('（搖頭）沒有詞。很慢。像是……哄孩子睡覺。'),
            () => xueHere() ? nar('（小雪想了一下，輕輕哼了出來。）') : nar('（蒼真哼得很低、很走調。白丸在旁邊用尾巴拍著拍子。）'), nar('（寨子裡安靜了。關著的門，一扇一扇打開。）'),
            巫('（手在發抖）……' + (xueHere() ? '妳' : '你') + '、' + (xueHere() ? '妳' : '你') + '怎麼會唱？'), 長('（拐杖掉在地上）……那是聖母的搖籃曲。只有她會唱。只唱給一個人聽過。')) },
          { say: L(蒼('我們聽一個女孩唱過。在海的那一邊。'), 蒼('她叫阿鳶。十年前坐著小舟漂到我們那裡。身上帶著一個小小的石斧墜子，上面的花紋——（指著屋簷下的骨鈴）——跟這個一樣。'),
            長('（閉上眼睛，很久）……鳶。'), 長('她叫黎鳶。'), 長('聖母黎素心的女兒。'), nar('（寨子裡有人倒抽了一口氣。）'),
            長('九黎每一代的聖女，身上都流著盤古的血。很淡，可是有。'), 長('我們的祖先——蚩尤——被打敗以後，封在祭祀地底下。封住他的，就是聖女的血。'), 長('每一代聖女守著那個封印，一直守到死。'),
            長('十年前，封印開始鬆。聖母說，她看到一個夢：有一個「一直在笑的人」，會來找盤古的血。'), 長('她怕的不是自己。她怕的是女兒。'),
            長('所以某一天晚上，她抱著六歲的黎鳶，走到東邊的海，把她放上小舟。……唱了那首歌。'), 長('她站在岸邊，一直站到天亮。回來以後，再也沒提過那孩子的名字。'),
            XW('（摀住嘴）……', 'shiro'), 蒼('天京的書庫裡有一張地圖。這個花紋的族名，被刮掉了。'), 長('（苦笑）九黎。打輸的那一邊。……名字被刮掉，也不是第一次了。')) },
          { fn: (C2, m2) => { F().sz_liyuan_name = 1; G.SAVE.markDirty(); liyuan(); const o = G.SZST.cur && G.SZST.cur.C.od; pose(o, 'point'); }, say: L(叟('（在人群後面低聲）……那孩子，是災星。'), 叟('她出生那年，封印就開始鬆。她一走，寨子平靜了十年。……現在說她回來了？'),
            巫('（轉身）閉嘴！'), 叟('我只是說實話！'), 李('（靠在柱子上，喝了一口酒）……一個六歲的孩子，被一個人丟到海上。這叫災星？'), 李('要我說，那是你們這裡運氣最好的一天。……至少她活下來了。'),
            nar('（老人沒有再說話。）'), 長('她現在在哪裡？'), 蒼('被一個黑影帶走了。……說她是開深淵的鑰匙。'), 長('（臉色發白）……夢裡那個「一直在笑的人」。'), 巫('聖母這一個月的樣子……會不會跟那個人有關？')) }],
        done: () => flag('sz8_lullaby') }),
      /* 第三場　夜路 */
      fn('SZ34', '九黎寨：深夜的白衣女人', { near: null, cast: [{ k: 'su', u: U_SU, name: '黎素心', at: [700, 580], face: 1 }, { k: 'li', u: U_LI, name: '李長歌', at: [560, 660], face: 1 }],
        beats: C => [{ say: L(nar('（深夜。寨子裡的燈都熄了。）'), nar('（一個穿白色祭服、披著長髮的女人，從最高的吊腳樓走下來。她走路沒有聲音。經過蒼真他們藏身的屋簷下時，停了一下。）'),
            素魔('（沒有轉頭，聲音很平）……外面的人，回去睡覺。')) },
          { fn: () => npcGo(C.su, 1600, 600), wait: 40 },
          { say: L(nar('（她走進通往祭祀地的山路。）'), XW('（小聲）她的眼睛……', 'shiro'), 李('綠色的。（把葫蘆塞回腰上）跟上。')) },
          { fn: () => bye(C.su), wait: 5 }],
        done: () => { flag('sz8_night'); if (SC.id === 'SZ34') delete SC.lock.east; } }),
      /* 第四場　霧裡的影子 */
      fn('SZ35b', '蚩尤祭祀地：楓林', { near: null, cast: [{ k: 'su', u: U_SU, name: '黎素心', at: [920, 520], face: -1 }, { k: 'li', u: U_LI, name: '李長歌', at: [640, 640], face: 1 }],
        beats: (C, m) => [{ say: L(nar('（一大片血紅的楓林。葉子落在石祭壇上，像一層薄薄的血。）'), P('kuzuha', '（小聲）說書人說，蚩尤的枷鎖丟在山上，長成了楓林……'), P('yorimitsu', '那這一片，全都是枷鎖。'),
            nar('（祭壇中央有一個很深的坑，坑口刻著一圈圈花紋，封著一層暗紅色的光。）'), nar('（黎素心站在坑口，劃破自己的手掌，把血滴進光裡。）'),
            素魔('（聲音不是她自己的，很冷，很慢）……規則就是規則。'), 素魔('用聖女的血封住的，就用聖女的血打開。'), XW('住手——！', 'shiro')) },
          { fn: () => { F().sz8_unseal = 1; G.SAVE.markDirty(); hold(C.su, 'possessed'); fx(C.su, 'dark_wave', 50); fx(C.su, 'stomp_wave', 50); G.SC.shake = 8; }, wait: 30 },
          { say: L(nar('（暗紅色的光碎了。坑底傳來鐵器碰撞的聲音，一下、兩下、八十一下。）'), nar('（一個牛頭、四隻手臂、青銅面具的巨人，從坑裡爬上來。楓葉在他身邊旋轉。）')) },
          { fn: () => { npcGo(C.su, 1180, 540); const n = bStand(m, 'cy', 'b_ts_chiyou', 'cy_fog_appear', '蚩尤', 960, 640, -1, 1.3); fx(n, 'dark_wave', 50); }, wait: 10 },
          { until: () => m.C.cy && m.C.cy.u, late: () => 0, wait: 300 },
          { fn: () => { const n = m.C.cy; if (n && n.u) n.clip = n.u.act.cy_idle; }, say: L(蚩('……哈。'), 蚩('（伸展四隻手臂）幾千年了。地底下，連霧都沒有。'), 蚩('（低頭，看到蒼真，愣了一下，然後大笑）……是你們！'), 蚩('在海那邊，把我打散的那一群劍士！'),
            蒼('你在對馬已經——'), 蚩('那個？（擺擺手）海那邊那個，只是我留在霧裡的影子。一點點執念，被你們吹散了。'), 蚩('真正的我，一直在這裡。在這個坑底，數我的兄弟。'),
            蚩('（看著楓林）……八十一個，只剩我一個。'), 蚩('可是你們打散我的影子，我記得。……那一戰打得很好。'), 蚩('這一次，讓我用真正的身體，再打一次！')) },
          { fn: () => { bGone(m, 'cy'); }, wait: 2 }] }),
      chiyouHalf,
      /* 第五場　黃帝的劍 */
      fn('SZ35b', '蚩尤祭祀地：黃帝的劍', { near: null, cast: [{ k: 'su', u: U_SU, name: '黎素心', at: [1180, 540], face: -1 }, { k: 'li', u: U_LI, name: '李長歌', at: [780, 640], face: 1 }],
        beats: (C, m) => [{ fn: () => bStand(m, 'cy', 'b_ts_chiyou', 'cy_idle', '蚩尤', 1000, 660, -1, 1.3), wait: 5 }, { until: () => m.C.cy && m.C.cy.u, late: () => 0, wait: 300 },
          { fn: () => { const n = m.C.cy; if (n && n.u) n.clip = n.u.act.cy_twin_slash || n.clip; }, say: L(nar('（蚩尤的四把兵器同時往蒼真砸下來。）')) },
          { fn: () => { pose(C.li, 'guard'); fx(C.li, 'holy_glint', 60); fx(m.C.cy, 'kick_impact', 30); const n = m.C.cy; if (n && n.u) n.clip = n.u.act.cy_idle; }, wait: 20 },
          { say: L(nar('（一道金光橫在中間。四把兵器全部被彈開。）'), 李('（擋在蒼真前面，劍身上的日月星辰在發光）……喂。打人別一次用四隻手。'), 蚩('（往後退了一步。看著那把劍，很久）……'), 蚩('……這把劍。'),
            蚩('（聲音在發抖——不是怕，是興奮）黃帝的劍！！'), 蚩('哈哈哈哈！幾千年了，又見到你了！你的主人呢？那個用車子跟我打仗的傢伙呢？！'), 李('不認識。我只是個喝酒的。'),
            蚩('喝酒的？（大笑）拿著那把劍，說自己只是喝酒的！'), 李('（劍尖往前一送）回去。')) },
          { fn: () => { pose(C.li, 'skill1'); fx(C.li, 'holy_glint', 60); const n = m.C.cy; if (n) { fx(n, 'stomp_wave', 50); n.x += 90; if (n.u) n.clip = n.u.act.cy_hurt || n.clip; } G.SC.shake = 6; }, wait: 30 },
          { fn: () => { const n = m.C.cy; if (n && n.u) n.clip = n.u.act.cy_idle; }, say: L({ do: () => { if (G.SZFX) G.SZFX.cue('liWave'); } }, nar('（一道劍氣劈開楓林，把蚩尤推回祭壇邊緣。蚩尤的青銅面具裂開一道縫。）'), 蚩('（摸著面具的裂縫，笑得更大聲）……好！好劍！'), 蚩('可是今天，我手上的東西配不上它。'),
            蚩('（往後退進楓林的霧裡）下次見面，我會拿著一把配得上這把劍的東西。'), 蚩('在這片平原上，再打一次！我們兩個的仗，還沒打完！')) },
          { fn: () => { const n = m.C.cy; if (n && n.u) n.clip = n.u.act.cy_fog_vanish || n.clip; fx(n, 'dark_wave', 50); }, wait: 40 },
          { fn: () => bGone(m, 'cy'), say: L(nar('（蚩尤消失在霧裡。）'), 李('（收劍，劍尖垂下來，手在微微發抖）……'), 蒼('你沒事吧？'), 李('（笑，臉色有點白）沒事。……這把劍，揮一次，好像就會拿走我一點什麼。')) }],
        done: () => flag('sz8_chiyou50') }),
      /* 第六場　赫爾 */
      fn('SZ35b', '蚩尤祭祀地：聖母背上的黑氣', { near: null, cast: [{ k: 'su', u: U_SU, name: '黎素心', at: [1000, 560], face: -1 }, { k: 'li', u: U_LI, name: '李長歌', at: [780, 640], face: 1 }, { k: 'wu', u: U_WU, name: '巫祝', at: [160, 640], face: 1 }],
        beats: (C, m) => [{ say: L(nar('（黎素心還站在坑口。她的手還在滴血。）'), nar('（李長歌的劍還在發光。光照到她身上的時候，她整個人抽了一下。）'), 素('（跪倒，抱著頭）……出……去……')) },
          { fn: () => { hold(C.su, 'collapse'); fx(C.su, 'dark_wave', 60); bStand(m, 'hl', 'b_gd_hel', 'hel_idle', '赫爾', 960, 610, -1, 1.1, 1); }, wait: 10 }, { until: () => m.C.hl && m.C.hl.u, late: () => 0, wait: 300 },
          { say: L(nar('（一團黑氣從她背上撕出來，在半空中聚成一個女人的身影：一半是蒼白的臉，一半是枯骨。）'), XW('……赫爾。北方的冥界女王。', 'shiro'), 赫爾('（俯視著他們）活著的人。又是你們。'),
            赫爾('……規則就是規則。我的父親付了錢，我就辦事。'), 赫爾('把這個女人的血借來，打開這個坑。——辦完了。'), 蒼('妳父親是……洛基。')) },
          { fn: () => { const n = m.C.hl; if (n && n.u) n.clip = n.u.act.hel_talk || n.clip; fx(n, 'dark_wave', 50); const A = G.SZAXE; if (A) { Object.assign(A, { on: 1, x: 920, y: 580, a: 1 }); fx({ x: 920, y: 550, face: 1 }, 'dark_wave', 50); } }, say: L(nar('（她沒有回答。她的手一揮，一把幾乎跟人一樣高的石斧從黑氣裡浮出來。）'), PA('……那把斧！寶庫裡的！'),
            赫爾('還有一件事要辦。這個，要交給坑底的那一位。'), 赫爾('（抱著盤古斧，沉進封印坑的黑暗裡）……走吧，活著的人。趁我還願意遵守規則。')) },
          { fn: () => { const n = m.C.hl; if (n && n.u) n.clip = n.u.act.hel_descend || n.clip; fx(n, 'dark_wave', 60); const A = G.SZAXE; if (A && A.on) { let k = 0; const go = () => { if (!A.on || ++k > 40) return; A.x += (960 - A.x) * 0.12; A.y += (600 - A.y) * 0.12; A.a = 1 - k / 40; G.STORY.later(1, go); }; go(); } }, wait: 40 },
          { fn: () => { bGone(m, 'hl'); if (G.SZAXE) G.SZAXE.on = 0; const f = F(); f.sz_relic = Object.assign({}, f.sz_relic || {}, { pangu: 'chiyou' }); G.SAVE.markDirty(); }, say: L(nar('（赫爾的影子消失了。坑口又慢慢結上一層很薄的暗光。）')) },
          { fn: () => { hold(C.su, 'collapse'); }, say: L(nar('（黎素心倒在地上。' + (xueHere() ? '小雪' : '白丸') + '跑過去扶住她。）'), 素('（睜開眼睛。眼睛是黑色的，很溫柔，很茫然）……這裡……是哪裡……'), 素('你們……是誰？'),
            XW('聖母大人……您的女兒，黎鳶……', 'shiro'), 素('（看著' + (xueHere() ? '她' : '牠') + '，很久）……'), 素('……誰？'), nar(xueHere() ? '（小雪說不出話。）' : '（白丸說不出話。）'),
            素('（想了很久，眼淚卻自己掉下來）……奇怪。我……我不知道為什麼……'), nar('（她昏了過去。）')) },
          { fn: () => npcGo(C.wu, 900, 600), wait: 5 }, { until: () => !C.wu || !C.wu.march, late: () => 0, wait: 300 },
          { fn: () => faceTo(C.wu, C.su), say: L(巫('（從山路跑上來，看到這一幕，跪下來）聖母！聖母——！'), 李('（看著坑口，低聲）……付了錢，就辦事。'), 李('被拿去付錢的，是她的記憶吧。')) }],
        done: () => flag('sz8_hel') }),
      /* 第七場　夥伴心事「母親」 */
      fn('SZ34', '九黎寨：聖母的吊腳樓外', { near: null, cast: [{ k: 'li', u: U_LI, name: '李長歌', at: [1250, 600], face: -1 }],
        beats: C => [{ say: L(() => xueHere() ? [nar('（聖母的吊腳樓外。巫祝在裡面守著。小雪坐在樓梯上，抱著膝蓋。）'), 雪('她不記得了。'), 雪('可是她哭了。……不記得的人，為什麼會哭？'), 蒼('身體記得。'),
              雪('（點頭，很久沒說話）……蒼真，古約上寫，當了「器」的人，會被所有人忘記。'), 雪('我以前最怕的就是那個。被大家忘記，好像自己從來沒有在過。'),
              雪('（看著樓上的燈）可是她……是被自己最重要的人忘記。她媽媽用一輩子的勇氣，把她推出海。'), 雪('現在換她媽媽不記得她了。'),
              雪('（擦掉眼淚，站起來）……所以，我們一定要把黎鳶帶回來。帶回這裡。讓她自己告訴她媽媽，她是誰。')]
              : [nar('（聖母的吊腳樓外。巫祝在裡面守著。白丸趴在樓梯上。）'), say('shiro', '……被忘記的感覺，我知道。三百年前，大家也忘了雪。只有我記得。'), say('shiro', '……所以我替她說：帶黎鳶回來。讓她媽媽重新記得。')],
            P('shiro', '狗不太記得媽媽的臉。可是記得味道。……聖母身上，有黎鳶的味道。'), P('kuzuha', '狐族的母親，會把小狐狸藏在很遠的地方，自己去引開獵人。……原來人也是這樣。'),
            P('ibaraki', '（很久沒說話）……被忘記的那一個，最痛。可是記不起來的那一個，也不好受。'), P('hayate', '那首歌，風會記得。風記得，就不會真的忘掉。'), P('shion', '海送走了她，也送回了她。……海一直都知道。'),
            P('yorimitsu', '母者，以己為盾。……此乃世上最堅之盾。'), P('enno', '前鬼說他想他娘了。後鬼說你沒有娘，你是我撿的。……然後兩個抱在一起哭。'), P('takemikazuchi', '雷神也有母親。……很久沒回去看她了。'),
            李('（坐在屋頂喝酒）……我？我不記得我娘了。'), 李('（停了一下）……奇怪，以前好像記得的。')) }],
        done: () => { flag('sz_heart_8'); G.UI.toast('任務更新：三顆金丹——神農架深處'); } })] });

  /* ======================= 第九段　神農架深處（台詞稿 2026-12-16_0700_SZ_CH9_ELIXIR_SCRIPT_v1） ======================= */
  /* 代用：姜芷＝高原婦人（人物包未交，無半身像；昏迷時不放人，只有旁白）、山𤢖＝梟陽（同為山裡的猿形妖怪，名牌改山𤢖）；欽原沒有圖 → 巢邊改出蠱雕、化蛇 */
  const U_JZ = 'n_sz_jiang_zhi', 姜 = t => say('姜芷', t), 采2 = t => say('採藥少女', t), 婆2 = t => say('婆婆', t);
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
            if (h === '斷腸草') G.DLG.start(L(P('kuzuha', '斷腸草……有毒的。手記上為什麼也有它？'), X('（看著手記）「第四日，誤食斷腸草，幾死。」……神農氏也吃過有毒的。所以它也是順序的一部分。'), 李('嘗過毒，才知道什麼是藥。……這話我愛聽。'))());
            break; } }
        if (Object.keys(HPOS).every(h => got[h])) { fin = 1; G.STORY.later(30, done); return; } G.STORY.later(5, tick); };
      tick(); } };
  /* 七凹槽：照手記的日子放；放錯冒苦煙、全部退回（每格給三個選項，一定有對的那一株） */
  const doorStep = { t: 'fn', map: 'SZ15', text: '古木石門：照手記的順序放進七種藥草', run: (q, done) => { let i = 0, pick = null;
      const opts = () => { const rest = HERBS.slice(i + 1).sort(() => Math.random() - 0.5).slice(0, 2); return [HERBS[i]].concat(rest).sort(() => Math.random() - 0.5); };
      const slot = () => { if (SC.id !== 'SZ15') return; pick = null; G.DLG.start(L(nar('（第' + (i + 1) + '個凹槽。要放哪一株？）'), { choice: opts().map(h => ({ label: h, then: [{ do: () => { pick = h; } }, nar('（放進' + h + '。）')] })) })(), after); };
      const sk = j => { const p2 = G.SZDOOR ? G.SZDOOR.sock(j) : [G.H.x + 80, G.H.y - 40]; return { x: p2[0], y: p2[1], face: 1 }; };   /* r3.775.0：光點落在石門的凹槽上 */
      const after = () => { if (pick === HERBS[i]) { fx(sk(i), 'regrowth', 40); fx(sk(i), 'holy_glint', 30); i++; if (i < 7) { G.STORY.later(10, slot); return; }
          G.DLG.start(L(nar('（第七株放進去。）'), nar('（石門上的鼎形刻紋亮了起來，藤蔓一根一根鬆開。門往內打開，裡面飄出很濃很濃的藥香。）'), P('hayate', '……我說過，門後面有風。很深、很老、帶著藥味。'))(), () => { flag('sz9_door'); delete SC.lock.east; G.STORY.later(10, done); }); return; }
        for (let j = 0; j <= i; j++) fx(sk(j), 'leaf_smoke', 40); i = 0; G.DLG.start(L(nar('（凹槽冒出一陣苦味的煙。藥草全部退了回來。）'), X('……順序不對。手記上，每一株旁邊都寫了日子。'))(), () => G.STORY.later(20, slot)); };
      G.DLG.start(L(nar('（七種藥草齊了。古木的石門上，刻著七個小小的凹槽，排成一圈。）'))(), () => G.STORY.later(10, slot)); } };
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
        if (dur <= 0) { G.E = G.E.filter(o => o !== e); e = null; dur = 100; mark = 4; G.DLG.start(L(nar('（藥爐的火暗了一下，裡面的藥香散掉一半……）'), nar('（爐底的灰裡，畢方又站了起來。）'), X('爐子不能再打到了！把牠引開！'))(), () => { spawn(); G.STORY.later(20, w); }); return; }
        G.STORY.later(5, w); }; G.STORY.later(30, w); }); } };
  /* 神農金丹（第三顆自己留著）：戰鬥中倒下時自動站起來一次、生命全滿 */
  (function pill() { if (!G.heroDown) return setTimeout(pill, 90); const h0 = G.heroDown; G.heroDown = function () { const f = F();
      if (f.sz_pillItem > 0 && !(G.KASSEN && G.KASSEN.on) && !(G.DUEL && G.DUEL.on) && ((G.BOSS && G.BOSS.enc && !G.BOSS.enc.done) || G.E.some(e => e.st !== 'dead' && !e.ally && Math.hypot(e.x - G.H.x, e.y - G.H.y) < 500))) {
        f.sz_pillItem--; G.SAVE.markDirty(); G.H.hp = G.H.hpMax; G.H.inv = Math.max(G.H.inv || 0, 150); fx(G.H, 'holy_burst', 50); G.UI.banner('神農金丹', '金光把你拉了回來——金丹用掉了'); return true; }
      return h0.apply(this, arguments); }; })();
  Q.add({ id: 'sz9', ch: 17, main: true, after: 'sz8', title: '神農架深處', desc: '巫祝說，神農架最深的古木裡，有一座能把魂叫回來的藥爐。', reward: { exp: 5000, gold: 3000 },
    steps: [
      /* 第一場　叫魂的藥 */
      fn('SZ34', '九黎寨：聖母床邊的巫祝', { near: 'wu', r: 240, label: '巫祝', cast: [{ k: 'wu', u: U_WU, name: '巫祝', at: [1100, 600], face: -1 }, { k: 'li', u: U_LI, name: '李長歌', at: [860, 640], face: 1 }],
        beats: () => [{ say: L(巫('（坐在聖母床邊，一整夜沒睡）……她的呼吸很穩。可是魂，不在身體裡。'), X('神農架的神女也是這樣。手心有燙痕，魂被拔走了一半。'), 巫('（抬頭）神農架？'),
            巫('九黎的老歌裡唱過——神農架最深的古木裡，有一座神農氏留下的藥爐。藥爐裡煉著「叫魂的藥」。'), 巫('可是那扇門，幾百年都沒人打開過。歌裡只說，「要用藥草說話」。'),
            李('（靠在門邊）藥草說話？……這我就不懂了。我只懂酒。'), 蒼('神農架的村子裡，有人懂。')) }],
        done: () => flag('sz9_hint') }),
      /* 第二場　神女的手記 */
      fn('SZ14', '神農架入口村：神女的手記', { near: 'hg', r: 220, label: '採藥少女',
        cast: [{ k: 'hg', u: 'n_sz_folk_herbgirl', name: '採藥少女', at: [760, 560], face: -1 }, { k: 'ba', u: 'n_sz_old_nurse', name: '婆婆', at: [960, 540], face: -1 }, { k: 'jz', u: 'n_sz_jiang_zhi', name: '姜芷', at: [800, 506], face: 1, act: 'sleep', lift: 24 }, { k: 'li', u: U_LI, name: '李長歌', at: [560, 620], face: 1 }],
        beats: C => [{ say: L(采2('（看到他們，跑過來）你們回來了！……神女姊姊還沒醒。'), 蒼('古木的那扇門，我們想打開。'), 采2('（愣了一下，然後跑回屋裡，抱出一本用竹片串起來的小冊子）這個！神女姊姊的手記！'),
            采2('她說過，等她找齊七種藥草，就帶我們進古木裡面。……可是她還沒找齊，就倒下了。'), X('（翻開手記）……「神農嘗百草，一日遇七十毒」……'),
            X('她畫了七種草，每一種旁邊都寫了日子。——第一天、第二天……是順序。'), nar('（手記：第一日甘草、第二日靈芝、第三日黃精、第四日斷腸草、第五日紫芝、第六日仙鶴草、第七日還魂草。）'),
            婆2('那孩子從小就說，總有一天要進去看看祖先的藥爐。'), 婆2('（握著蒼真的手）……替她看。')) }],
        done: () => { flag('sz9_note'); G.UI.toast('任務：在原始林找齊七種藥草'); } }),
      /* 第三場　用藥草說話 */
      herbStep,
      fn('SZ15', '神農架原始林：抱著草的山𤢖', { near: 'sx', r: 260, label: '山𤢖', cast: [{ k: 'sx', anim: 'e_sz_shansao', clip: 'idle', hk: 1.0, nat: 1, name: '山𤢖', at: [1000, 620], face: -1 }],
        beats: (C, m) => [{ say: L(nar('（一隻山𤢖抱著還魂草不放，對著他們齜牙。）'), P('shiro', '牠不是要打。牠是在保護那株草。'),
            { choice: [
              { label: '拿肉乾跟牠換', then: [{ do: () => { F().sz9_ape = 'trade'; G.SAVE.markDirty(); } }, nar('（山𤢖聞了聞肉乾，把還魂草放在地上，叼著肉乾跑了。）')] },
              { label: '打倒牠', then: [{ do: () => { F().sz9_ape = 'fight'; G.SAVE.markDirty(); } }, { do: () => { if (G.SZFX) G.SZFX.cue('shanxiao'); } }, nar('（山𤢖把還魂草往身後一藏，撲了過來。）')] }] }) },
          { fn: () => { if (F().sz9_ape === 'trade') { const n = C.sx; if (n) { npcGo(n, 1700, 600); } } else { AMB().remove(C.sx); delete m.C.sx; } }, wait: 30 }] }),
      ckill(() => F().sz9_ape === 'fight', { map: 'SZ15', at: [1000, 620], text: '神農架原始林：打倒山𤢖', n: 1, foes: ['sz_shansao'], elite: '山𤢖', eliteT: 'sz_shansao', eliteR: 1.2, eliteSub: '抱著還魂草的山中猿妖' }),
      { t: 'fn', map: 'SZ15', text: '神農架原始林：還魂草', run: (q, done) => { const f = F(); (f.sz9_herbs = f.sz9_herbs || {}).還魂草 = 1; G.SAVE.markDirty(); G.UI.toast('取得　還魂草（手記：第七日）　7／7'); G.STORY.later(30, done); } },
      doorStep,
      /* 第四場　藥爐 */
      fn('SZ16', '煉藥遺跡：樹壁上的刻畫', { near: null, cast: [{ k: 'li', u: U_LI, name: '李長歌', at: [600, 640], face: 1 }],
        beats: (C, m) => [{ fn: () => { F().sz_dan = 1; G.SAVE.markDirty(); }, say: L(nar('（古木的內部是空的，大得像一座殿。樹壁上長著發光的菇，照著一整面的刻畫：一個披著樹葉的人，一株一株地嘗草，有時候笑、有時候倒在地上。）'),
            X('……神農氏。'), P('yorimitsu', '這個人，一天嘗七十種毒。……這比上戰場還需要勇氣。'), 李('（摸著刻畫上那個倒在地上的人）每一種藥，都是有人先替你倒下一次。'),
            nar('（遺跡最深處，一座三足的青銅藥爐。爐子底下的火還在燒——幾千年都沒熄過。）'), nar('（火裡站起一隻只有一條腿的鶴。羽毛是青的，嘴是白的，翅膀一張開，火就跟著往上竄。）'),
            P('kuzuha', '畢方！牠出現的地方，就會起火。'), P('shion', '牠在守火。……火熄了，爐裡的藥就廢了。'), 李('那就別打熄。（拔劍）打牠，別打爐。')) }, allyFight(m, 'li', U_LI, '李長歌')] }),
      bifangStep,
      fn('SZ16', '煉藥遺跡：三顆金丹', { near: null, cast: [{ k: 'li', u: U_LI, name: '李長歌', at: [700, 640], face: 1 }],
        beats: () => [{ fn: () => allyDrop('li'), say: L(nar('（畢方收起翅膀，跳回火裡，變成一團安靜的青色火焰，繼續燒著爐底。）'), P('shiro', '……牠沒有死。只是回去守火了。'),
            nar('（藥爐的蓋子慢慢打開。裡面放著三顆金色的丹藥，旁邊壓著一片很老很老的竹簡。）'), X('（念）「丹三枚。」'), X('「一枚喚魂。一枚融冰。一枚，留給最需要的人。」'), 蒼('喚魂……聖母。'), X('融冰……'),
            李('長白山上有一個用冰壓著火的人吧？（喝了一口酒）……你們上次見到的那位，腳下的冰是會化的。'), 蒼('（停了一下）……你怎麼知道？'), 李('喝酒的人，到處都聽得到閒話。'), X('那第三顆……')) }],
        done: () => { flag('sz9_bifang'); toastItem('喚魂金丹、融冰金丹、第三顆金丹'); } }),
      /* 第五場　最需要的人 */
      fn('SZ14', '神農架入口村：神女的屋子', { near: 'ba', r: 220, label: '婆婆',
        cast: [{ k: 'ba', u: 'n_sz_old_nurse', name: '婆婆', at: [960, 540], face: -1 }, { k: 'jz', u: 'n_sz_jiang_zhi', name: '姜芷', at: [800, 506], face: 1, act: 'sleep', lift: 24 }, { k: 'hg', u: 'n_sz_folk_herbgirl', name: '採藥少女', at: [1120, 560], face: -1 }, { k: 'li', u: U_LI, name: '李長歌', at: [600, 620], face: 1 }],
        beats: (C, m) => [{ say: L(nar('（神女的屋子。姜芷還睡著。婆婆坐在床邊，看著蒼真手裡的金丹。）'), 婆2('……我不會開口要的。'), 婆2('你們要救的人很多。這一顆，該給誰，你們自己決定。'), 采2('（站在門邊，咬著嘴唇，不敢說話）'),
            { choice: [
              { label: '給姜芷', then: [{ do: () => { const f = F(); f.sz_pill = 'jiang'; f.sz9_choice = 1; G.SAVE.markDirty(); G.SAVE.flush && G.SAVE.flush(); } }, nar('（蒼真把金丹放進姜芷的手心——那個鼎形的燙痕上。）'), nar('（燙痕亮起金光。姜芷的手指動了一下。）')] },
              { label: '自己留著', then: [{ do: () => { const f = F(); f.sz_pill = 'keep'; f.sz9_choice = 1; f.sz_pillItem = (f.sz_pillItem || 0) + 1; G.SAVE.markDirty(); G.SAVE.flush && G.SAVE.flush(); } },
                蒼('（把金丹收起來）……前面的路還很長。這一顆，我們要留著。'), 婆2('（點頭，很慢）……嗯。先救能救的。'), 婆2('這孩子的魂只走了一半。剩下那一半，我會替她守著。等你們把她的鼎拿回來，她自己會醒。'),
                采2('（低下頭，眼淚掉下來，卻沒有哭出聲）'), 婆2('（摸摸她的頭）別哭。哭了，神女姊姊會笑妳。')] }] }) },
          { fn: () => { if (F().sz_pill === 'keep') { toastItem('神農金丹（戰鬥中倒下時自動站起來一次）'); return; } const n = m.C.jz; if (n) { hold(n, 'wake'); fx(n, 'holy_glint', 50); } }, wait: 10 },   /* r3.771.0：床上的姜芷醒來坐起（wake 停在坐姿） */
          { until: () => F().sz_pill !== 'jiang' || (m.C.jz && m.C.jz.alpha !== 0), late: () => 0, wait: 200 }, { fn: () => { if (m.C.jz) m.C.jz.alpha = 1; }, wait: 2 },
          { fn: () => { if (F().sz_pill === 'jiang') G.DLG.start(L(姜('（睜開眼睛，聲音很啞）……婆婆？'), 婆2('（握住她的手，說不出話）'), 采2('（衝過來）神女姊姊！！'), 姜('（看著蒼真）……你們是……把我叫回來的人？'),
              姜('我在一個很暗的地方……一直聞到藥爐的味道。原來是你們去了。'), 蒼('那天晚上，妳看到了什麼？'), 姜('（閉上眼睛）……霧。很濃的霧。有人在吹口哨，很好聽。'), 姜('然後……一雙眼睛。金綠色的。在霧裡笑。'),
              姜('他伸手，把鼎從我身上拿走。……很痛。不是手痛。是這裡。（按著胸口）'), X('（小聲）……金綠色。'), nar('（李長歌沒有說話，只是看著窗外。）'), 姜('（坐起來，搖搖晃晃）你們要去打那個人，對嗎？'),
              姜('那我也去。……我的鼎在他手上。藥，我會。你們倒下了，我把你們叫回來。'))()); }, wait: 5 }, { until: () => !G.DLG.active(), late: () => 0, wait: 6000 },
          { fn: () => { const n = m.C.jz; if (n && F().sz_pill === 'jiang') hold(n, 'stand_up'); }, wait: 80 }, { fn: () => { const n = m.C.jz; if (n && F().sz_pill === 'jiang') { hold(n); n._szLift = 0; n.y = 540; } }, wait: 20 }],   /* r3.772.0：說完下床站起來（stand_up 接待機） */
        done: () => flag('sz9_choice') }),
      /* 第六場　我應該記得的人 */
      fn('SZ34', '九黎寨：聖母醒了', { near: 'wu', r: 260, label: '巫祝',
        cast: [{ k: 'wu', u: U_WU, name: '巫祝', at: [1100, 600], face: -1 }, { k: 'el', u: U_ELD, name: '長老', at: [1240, 590], face: -1 }, { k: 'su', u: U_SU, name: '黎素心', at: [1000, 580], face: -1 }, { k: 'li', u: U_LI, name: '李長歌', at: [760, 640], face: 1 }],
        beats: () => [{ say: L(nar('（聖母的屋子。巫祝把喚魂金丹化在水裡，一點一點餵進去。）'), nar('（黎素心的睫毛動了一下。她睜開眼睛——黑色的，很清醒。）'), 素('……巫祝。'), 巫('（哭著笑）聖母……您醒了……'),
            素('我睡了很久嗎？（看著自己手掌上的傷）……我做了一個很長的夢。夢裡，我一直在做我不想做的事。'), 長('那不是夢。'), 素('（沉默很久）……我知道。'), 素('（看向蒼真）是你們把我叫回來的。謝謝。'),
            X('聖母大人……您記得黎鳶嗎？'), 素('（想了很久，搖頭）……對不起。那個名字……我不認得。'), 素('可是每次聽到它，這裡（按著胸口）就會空一下。好像有一個很重要的位置，被拿走了。'),
            () => xueHere() ? nar('（小雪輕輕哼起搖籃曲。）') : nar('（白丸輕輕哼起搖籃曲——哼得比蒼真還走調。）'), 素('（愣住）……'), 素('（不知不覺跟著哼。哼了兩句，停下來）……我會唱這首歌。'), 素('……可是我不知道，我是唱給誰聽的。'),
            nar('（屋子裡很安靜。）'), 素('（看著蒼真，很慢地說）你們要去找一個人。對嗎？'), 蒼('對。'), 素('……如果你們找到一個……我應該記得的人。'), 素('帶她回來。'), 素('我想親口問她，我是唱給誰聽的。'), 蒼('……我答應妳。')) }],
        done: () => { flag('sz9_mother'); G.UI.toast('任務更新：融冰——長白山天池'); } })] });

  /* ======================= 第十段　長白・真女仙（台詞稿 2026-12-16_0710_SZ_CH10_LINGHAN_SCRIPT_v1） ======================= */
  /* 凌寒仙子（真）：岩漿洞的封印冰柱（SZO7）裡就畫著她，站位只放冰光（不另放人）；冰蠶沒有圖 → 并封、雪怪代替 */
  const 獵2 = t => say('sz_folk_hunter', t), 凌 = t => say('凌寒仙子', t), ICEW = [870, 470];
  /* 修蛇：冰牆有耐久，牠在冰牆附近撞（出招）就扣；冰牆破了 → 修蛇回滿血重來 */
  const xiusheStep = { t: 'fn', map: 'SZ13', text: '天池岩漿洞：打倒撞冰牆的修蛇', run: (q, done) => { const B = G.BOSS; if (!B || !B.DEF.sz_xiushe) { done(); return; }
      Promise.resolve(B.load('sz_xiushe')).then(() => { if (SC.id !== 'SZ13') return; let dur = 100, mark = 4, fin = 0;
        B.start('sz_xiushe', { x: 1000, y: 650, lv: lvUp(2), onWin: () => { fin = 1; G.STORY.later(30, done); } }); G.UI.toast('修蛇在冰牆旁邊出招，冰牆就會裂——把牠引離冰牆');
        const w = () => { const enc = B.enc; if (fin || SC.id !== 'SZ13' || !enc || enc.id !== 'sz_xiushe' || enc.done) return; const e = enc.units[0];
          if (e && !G.DLG.active() && e.mv && Math.abs(e.x - ICEW[0]) < 300 && e.y < ICEW[1] + 220) { dur -= 0.6; if (G.t % 20 === 0) fx({ x: ICEW[0], y: ICEW[1] - 60, face: 1 }, 'stone_crack', 30);
            const k = Math.ceil(Math.max(0, dur) / 25); if (k < mark) { mark = k; G.UI.toast('冰牆裂開了！耐久 ' + Math.max(0, Math.round(dur)) + '%'); } }
          if (dur <= 0) { dur = 100; mark = 4; if (e) e.hp = e.hpMax; G.SC.shake = 10; fx({ x: ICEW[0], y: ICEW[1] - 60, face: 1 }, 'eruption', 50);
            G.DLG.start(L(nar('（冰牆裂開一大塊，熔岩的光從縫裡噴出來——又被冰慢慢壓了回去。）'), nar('（修蛇像是吃飽了熱氣，傷口全都合起來了。）'), X('牠一靠近冰牆就撞！把牠引開！'))()); }
          G.STORY.later(5, w); }; G.STORY.later(30, w); }); } };
  Q.add({ id: 'sz10', ch: 17, main: true, after: 'sz9', title: '長白・真女仙', desc: '帶著融冰金丹回長白山。那位女仙腳下的冰，是會化的。', reward: { exp: 5200, gold: 3100 },
    steps: [
      /* 第一場　化掉的冰 */
      fn('SZ12', '天池：湖心冒著熱氣', { near: null, cast: [{ k: 'hu', u: 'n_sz_folk_hunter', name: '獵戶', at: [500, 640], face: 1 }, { k: 'li', u: U_LI, name: '李長歌', at: [760, 660], face: -1 }],
        beats: C => [{ say: L(nar('（天池。湖面幾乎已經沒有冰了，湖心冒出來的不是白煙，是帶著硫磺味的熱氣。）'), 獵2('（從山坡上追上來）你們又來了？……別再往前！這一個月，山一直在抖。湖心的水是燙的。'),
            獵2('我爺爺說的那個女仙——要是她還在，湖不會變成這樣。'), X('上次我們在這裡，見到她了。'), 獵2('見到了？（愣住）那她……'), 李('（蹲在湖邊，用手指碰了碰水，馬上縮回來）……燙。'),
            李('用冰壓著火的人，走過的地方，冰會化嗎？'), P('yorimitsu', '……上次我就說過了。那位走過的地方，冰都化了。'), P('shion', '湖的水是暖的。真正壓著火的人在，水不該是暖的。'),
            P('hayate', '天池上空的風，是往湖底吹的。往下。……真正在呼吸的，在下面。'), X('她的眼睛是金綠色的。……跟寶庫裡那個黑影一樣。'), nar('（蒼真想起湖邊，洛千機槍上的紅纓，沒有風也在動。）'),
            蒼('……那位不是女仙。'), 李('那真的在哪？'), 蒼('下面。')) }],
        done: () => { flag('sz10_lake'); if (G.SZM_EXITS) G.SZM_EXITS(); } }),
      /* 第二場　冰與火之間 */
      fn('SZ13', '湖心裂縫：冰與火之間', { near: null, cast: [{ k: 'li', u: U_LI, name: '李長歌', at: [300, 660], face: 1 }],
        beats: (C, m) => [{ say: L(nar('（湖心，冰層裂開一道很深的縫。往下看，一半是藍白色的冰壁，一半是暗紅色的光。）'), P('kuzuha', '冷的和熱的……在打架。'), P('shiro', '下面有人的味道。很淡，很冷。……像雪。'),
            { do: () => { if (G.SZFX) G.SZFX.cue('steam'); } }, nar('（沿著冰壁往下。冰裡鑽出一群渾身冒著蒸氣的妖怪，發了瘋一樣撲過來。）')) }, allyFight(m, 'li', U_LI, '李長歌')] }),
      { t: 'kill', map: 'SZ13', at: [700, 660], text: '天池岩漿洞：擊退被熱氣逼瘋的妖怪', n: 7, foes: ['sz_bingcan', 'sz_xueguai'] },   /* r3.772.0：冰蠶正式圖 */
      /* 第三場　撞牆的蛇 */
      fn('SZ13', '天池岩漿洞：撞冰牆的黑蛇', { near: null, cast: [{ k: 'lh', glow: 'ice', name: '凌寒仙子', at: ICEW, face: 1 }],
        beats: () => [{ say: L(李('（擦掉臉上的汗，又被冰凍得發抖）一邊熱一邊冷……這種地方，酒都會壞。'), nar('（巨大的洞窟。洞的一邊是一面很厚的冰牆，像瀑布一樣從洞頂垂下來；另一邊是翻滾的熔岩。）'), nar('（冰牆的正中央，封著一個人影。）'),
            { do: () => { if (G.SZFX) G.SZFX.cue('icewall'); } }, nar('（熔岩裡，一條巨大的黑蛇一次一次地撞向冰牆。每撞一次，冰牆就裂開一道縫，又慢慢合起來。）'), P('kuzuha', '修蛇……！羿斬的六害之一。牠能一口吞下一頭象。'), X('牠在撞冰牆——要把裡面的人撞出來！'),
            李('（拔劍）不，是要把裡面的火放出來。冰牆破了，這座山就醒了。')) }] }),
      xiusheStep,
      /* 第四場　冰柱裡的人 */
      fn('SZ13', '天池岩漿洞：冰柱裡的人', { near: null, cast: [{ k: 'lh', glow: 'ice', name: '凌寒仙子', at: ICEW, face: 1 }, { k: 'li', u: U_LI, name: '李長歌', at: [700, 640], face: 1 }],
        beats: C => [{ fn: () => allyDrop('li'), say: L(nar('（修蛇沉回熔岩，熔岩翻了幾下，安靜下來。）'), P('takemikazuchi', '……山的心跳，慢下來了。'),
            nar('（冰牆前。冰裡封著一個白衣白髮的女子，雙手往下壓，像是在用手掌按住什麼。她的眼睛半閉著——是冰藍色的。）'), X('（把手貼在冰上）……冰裡面，有顏色。'), X('紅的、黃的、青的、白的、黑的……五種。'),
            nar('（蒼真拿出融冰金丹。）'), 李('竹簡上寫「融冰」。……可是她在冰裡，是她自己封的。'), 李('融了冰，她還壓得住火嗎？'), X('……不是融掉整面牆。（看著女子的嘴唇）只要讓她能說話就好。'),
            nar('（蒼真把金丹放在冰牆上、女子嘴唇的位置。金丹慢慢沉進冰裡。冰從那一點開始，化開一個很小的洞。）')) },
          { fn: () => fx(C.lh, 'holy_glint', 60), wait: 30 },
          { say: L(凌('（吸了一口氣，聲音很輕、很冷，像雪落在雪上）……好久……沒有呼吸了。'), 凌('（眼睛慢慢睜開）……人。'), 凌('你們……從上面下來的？上面的湖，怎麼樣了？'), 蒼('沒有冰。湖心在冒熱氣。'),
            凌('（閉了一下眼睛）……我知道。我感覺得到。我的力氣，一天比一天少。'), X('您是……長白山的女仙？'), 凌('山下的人這樣叫我。（停了很久）……我在這裡很久了，久到忘了自己原本是什麼。'),
            凌('只記得一件事——山底下有火。我不壓著，它就會醒。')) },
          { say: L(蒼('一個多月前，我們在上面的湖見到「妳」。'), 凌('……我一步都沒有離開這裡。'), 凌('可是我知道。有人在上面，用我的樣子走來走去。'), 凌('他每走一步，冰就化一點。他是故意的。……他要我分心，壓不住火。'),
            李('他長什麼樣子？'), 凌('冰映出來的，只有影子。（停了一下）……眼睛是金綠色的。'), 凌('他在笑。一直在笑。'), X('……寶庫裡的黑影。'), 凌('他對你們說了什麼？'), 蒼('說一個女孩的家在崑崙。要我們帶她去。'),
            凌('（眼睛裡的藍色暗了一下）……他用我的嘴，騙了你們。'), 凌('對不起。'), 蒼('不是妳的錯。')) },
          { say: L(凌('我出不去。……可是我感覺得到一些東西。'), 凌('（看著冰牆外，很遠很遠的地方）上古的神器，彼此聽得到彼此。有五件被拿走了，往西邊、很高很冷的地方去。'), 凌('還有幾件沒有被拿走的。'),
            凌('其中一件……很大，很重，聲音像鐘。'), 凌('東皇鐘。它在妖界。'), 蒼('妖界在哪？'), 凌('天京山脈的地下，有一座很老的宮殿。宮殿最深處，有一個陣。'), 凌('陣的另一邊，就是妖界。'),
            凌('（聲音越來越輕）妖界裡，有一個很老、很老的……考官。他會考你們。……考過了，鐘才會跟你們走。'), X('考官？'), 凌('（冰重新慢慢合上她的嘴唇）……去吧。我要……繼續壓著了。'),
            凌('替我……看一眼湖。結冰的時候……很漂亮。'), nar('（冰合上了。她的眼睛重新半閉。）')) }],
        done: () => { flag('sz10_linghan'); flag('sz11_open'); G.UI.toast('任務更新：妖界的考官——天京山脈・地下宮殿陣法廳'); } }),
      /* 第五場　結冰的湖 */
      fn('SZ12', '天池：結冰的湖', { near: null, cast: [{ k: 'hu', u: 'n_sz_folk_hunter', name: '獵戶', at: [700, 620], face: 1 }, { k: 'li', u: U_LI, name: '李長歌', at: [980, 660], face: -1 }],
        beats: C => [{ say: L(nar('（回到湖面。湖心的熱氣變小了。從湖邊開始，一圈一圈的白色慢慢往湖心長過去。）'), 獵2('（站在湖邊，張著嘴）……結冰了。'), 獵2('一個月了，第一次結冰。'),
            X('（看著冰面）……真的很漂亮。'), X('她說，替她看一眼。……我看到了。'), 李('（坐在湖邊，打開葫蘆，倒了一點在冰上）……辛苦了。'),
            獵2('（摘下帽子，朝湖心鞠了一個躬）我爺爺說的是真的。……她一直都在。'), P('hayate', '風停了。不往下吹了。'), P('shion', '水，變冷了。……變回乾淨的冷。')) }],
        done: () => flag('sz10_ice') })] });

  /* ======================= 第十一段　妖界（台詞稿 2026-12-16_0720_SZ_CH11_YAOJIE_SCRIPT_v1） ======================= */
  /* 代用：壺公＝拄杖的村長圖（壺公本人沒有圖；「壺公寄身」機關身是第十三段之後的樣子、煉妖壺化身是器冢頭目，都不能借）；他的大青銅壺用壺心背景裡的壺
   *       第二考「打」：壺公沒有頭目圖 → 改成「壺口吐出的妖」一波一波打，打掉一半他就收手（台詞照稿） */
  const U_HUG = 'n_sz_hugong', U_QL = 'n_sz_qin_xiaoling', 壺 = t => say('壺公', t), 鈴 = t => say('禽小鈴', t), 帝 = t => say('帝江', t), 吳 = t => say('天吳', t);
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
    beats: (C, m) => [{ say: L(nar('（白霧瀰漫的山谷。谷底有一條很寬的河，河水往上流。）'), nar('（河中央浮出一個八個頭、八條尾巴、虎身人面的巨獸。）'), 吳('……又有人來奪水。'), 吳('這條河，是這個世界唯一的水。你們要什麼？'),
        蒼('不要水。我們要往中間走。'), 吳('那就回答我。這條河的水，從哪裡來？'),
        { choice: [
          { label: '從天上下的雨。', then: [{ do: () => { F().sz11_tianwu = 0; G.SAVE.markDirty(); } }, 吳('……不對。')] },
          { label: '從中間流出來，又流回中間。', then: [{ do: () => { F().sz11_tianwu = 1; G.SAVE.markDirty(); } }, 吳('（八個頭一起安靜下來）……你們看得懂這個世界。'),
            吳('這裡沒有天上，沒有雨。這裡的水，從裝著它的東西裡來，又回到那個東西裡去。'), 吳('過去吧。'), nar('（河水分開一條路，通往壺心。）')] },
          { label: '不知道。', then: [{ do: () => { F().sz11_tianwu = 0; G.SAVE.markDirty(); } }, 吳('……不對。')] }] }) },
      { fn: () => { const n = m.C.tw; if (!n) return; if (F().sz11_tianwu === 1) { fx(n, 'waterspout', 50); G.NPC = G.NPC.filter(o => o !== n); delete m.C.tw; return; }
          G.NPC = G.NPC.filter(o => o !== n); delete m.C.tw; const e = G.spawnOni(n.x, n.y, 20, lvUp(2), 'sz_tianwu'); if (e) { e.name = '天吳'; e.ratio = (e.ratio || 1) * 1.4; e.r0 = e.ratio; e.hp = e.hpMax = Math.round(e.hpMax * 6); G.UI.banner('天吳', '守著妖界唯一的河'); } }, wait: 5 }],
    done: () => { G.SAVE.markDirty(); } });
  Q.add({ id: 'sz11', ch: 17, main: true, after: 'sz10', title: '妖界', desc: '凌寒仙子說，東皇鐘在妖界。入口在天京山脈地下宮殿的陣法廳。', reward: { exp: 5400, gold: 3200 },
    steps: [
      /* 第一場　陣法廳的小姑娘 */
      fn('SZ10', '陣法廳：活的陣', { near: null, cast: [{ k: 'li', u: U_LI, name: '李長歌', at: [520, 660], face: 1 }],
        beats: (C, m) => [{ say: L({ do: () => { if (G.SZFX) G.SZFX.cue('circle'); } }, nar('（地下宮殿塌了一半。往深處走，大廳地上刻著一個巨大的圓陣，陣的中央一圈一圈地亮著暗綠色的光。）'), P('enno', '……這個陣，是活的。另一邊有東西在呼吸。'),
            nar('（喀啦、喀啦。一具青銅人偶從柱子後面搖搖晃晃地走出來，手臂上的戟對著他們。）'), X('是那天地震的時候，睜開眼睛的人偶！')) }, allyFight(m, 'li', U_LI, '李長歌')] }),
      { t: 'kill', map: 'SZ10', at: [1000, 640], text: '陣法廳：擋下失控的青銅機關衛士', n: 3, foes: ['sz_jiguan_guard'] },
      fn('SZ10', '陣法廳：抱住人偶的小女孩', { near: null, cast: [{ k: 'ql', u: U_QL, name: '禽小鈴', from: [1450, 600], at: [1060, 640], face: -1 }, { k: 'li', u: U_LI, name: '李長歌', at: [760, 660], face: 1 }],
        beats: C => [{ fn: () => allyDrop('li'), say: L(nar('（最後一具衛士倒下之前，柱子後面跑出來一個滿臉黑灰的小女孩，抱住它的腿。）'), 鈴('等等等等等——別打了別打了！牠已經倒了！'),
            鈴('（蹲下來，從腰上的工具袋裡拿出小錘子，敲敲衛士的膝蓋）……膝蓋的齒輪崩了三個。還好、還好，核心沒碎。'), 蒼('……妳是誰？'), 鈴('我？禽小鈴！墨家的機關師！（想了一下）……見習的。'),
            鈴('地震那天，我們谷裡的人偶全醒了，一個一個往山外走！我追這一具追了三天了！'), 李('三天？就妳一個人？'), 鈴('鉅子爺爺不准我追。他說機關失控了就該拆掉。（嘟嘴）可是拆掉多可惜！牠們只是迷路了！'),
            鈴('（抬頭看著蒼真他們）……你們好強喔。打機關不打核心，很少人懂。'), 鈴('你們要去陣的另一邊嗎？那裡好可怕，我不敢去。'), 鈴('等你們回來，來墨家的谷找我！我請你們吃——呃，我們谷裡只有饅頭。')) },
          { fn: () => npcGo(C.ql, 1450, 620), wait: 40 },
          { fn: () => faceTo(C.ql, G.H), say: L(nar('（她把衛士的一隻手臂扛在肩上，拖著它往外走。走了兩步，回頭。）'), 鈴('對了！谷在天京山脈更深的地方，往有水車聲的方向走就會到！')) },
          { fn: () => { bye(C.ql); flag('sz11_xiaoling'); if (G.SZM_EXITS) G.SZM_EXITS(); }, say: L(nar('（陣中央的光越來越亮。光裡傳來一陣很遠很遠的笑聲——不是好聽的那種，是老人咳嗽一樣的笑。）'), X('……蒼真。'), 蒼('走。')) },
          { fn: () => goMap('SZ30', [855, 780]), wait: 5 }],
        done: () => flag('sz11_xiaoling') }),
      /* 第二場　彎的天 */
      fn('SZ30', '妖界・外圍：彎的天', { near: null, cast: [{ k: 'li', u: U_LI, name: '李長歌', at: [700, 700], face: 1 }],
        beats: (C, m) => [{ say: L(nar('（紫色的草原。天空不是平的——是彎的，像一個倒扣的碗。碗的內側，隱約刻著很大很大的青銅花紋：一張饕餮的臉。）'), P('hayate', '……風在繞圈。這裡沒有邊。往哪裡吹，最後都會回到這裡。'),
            P('shion', '水也是。每一條小溪，都往中間流。'), P('kuzuha', '天上那張臉……我在哪裡看過。鼎上？還是壺上？'), 李('（抬頭看了很久，喝了一口酒）……我們好像在什麼東西的「裡面」。'),
            { do: () => { if (G.SZFX) G.SZFX.cue('jiufeng'); } }, nar('（一隻有九個人頭的大鳥從天上俯衝下來。）')) }, allyFight(m, 'li', U_LI, '李長歌')] }),
      { t: 'kill', map: 'SZ30', at: [1000, 640], text: '妖界・外圍：打倒九鳳', n: 3, foes: ['sz_jiufeng'], elite: '九鳳', eliteT: 'sz_jiufeng_elite', eliteR: 1.3, eliteSub: '九個人頭的大鳥' },
      fn('SZ30', '妖界・外圍：沒有臉的舞者', { near: 'dj', r: 280, label: '跳舞的影子', cast: [{ k: 'dj', anim: 'e_sz_dijiang', clip: 'idle', hk: 0.9, nat: 1, name: '帝江', at: [1150, 620], face: -1 }],
        beats: (C, m) => [{ fn: () => allyDrop('li'), say: L(nar('（草原中央，一團黃色的、像布袋一樣的東西在跳舞。牠有六隻腳、四片翅膀，沒有臉。）'), nar('（牠停下來，轉向他們——雖然沒有臉，卻像是在看。）'),
            帝('……你們，看得到我的臉嗎？'), 帝('我的臉，長什麼樣子？'),
            { choice: [
              { label: '「你跳得很好。」', then: [{ do: () => { F().sz11_dijiang = 1; G.SAVE.markDirty(); } }, 帝('（愣了很久，然後高興得原地轉了三圈）……跳得很好！'), 帝('從來沒有人看我跳舞。大家都在找我的臉，找不到就跑了。'),
                帝('你們要去壺……去中間的話，往有鐘聲的地方走。'), nar('（牠又開始跳舞。）')] },
              { label: '「你沒有臉。」', then: [{ do: () => { F().sz11_dijiang = 0; G.SAVE.markDirty(); } }, 帝('（不動了）……嗯。我知道。'), nar('（牠慢慢跳走了。）')] },
              { label: '打倒牠', then: [{ do: () => { F().sz11_dijiang = -1; G.SAVE.markDirty(); } }, { do: () => { if (G.SZFX) G.SZFX.cue('dijiang'); } }, nar('（帝江鼓起翅膀，撲了過來。）')] }] }) },
          { fn: () => { const n = m.C.dj; if (!n) return; if (F().sz11_dijiang === 0) npcGo(n, 1700, 600); else if (F().sz11_dijiang === -1) { G.NPC = G.NPC.filter(o => o !== n); delete m.C.dj; } }, wait: 30 }] }),
      ckill(() => F().sz11_dijiang === -1, { map: 'SZ30', at: [1150, 620], text: '妖界・外圍：打倒帝江', n: 1, foes: ['sz_dijiang'], elite: '帝江', eliteT: 'sz_dijiang', eliteR: 1.2, eliteSub: '沒有臉的舞者' }),
      { t: 'fn', map: 'SZ30', text: '妖界・外圍：往有鐘聲的地方走', run: (q, done) => { flag('sz11_outer'); G.UI.toast(F().sz11_dijiang === 1 ? '往有鐘聲的地方走——東邊是壺心；西邊的迷霧谷，河往上流' : '東邊是壺心；西邊的迷霧谷，河往上流'); G.STORY.later(20, done); } },
      /* 第四場　看壺的 */
      fn('SZ31', '壺心：看壺的老人', { near: 'hg', r: 260, label: '鐘下的老人', cast: [{ k: 'hg', u: U_HUG, name: '壺公', at: [990, 540], face: -1 }, { k: 'li', u: U_LI, name: '李長歌', at: [700, 660], face: 1 }],
        beats: () => [{ say: L(nar('（草原的正中央。地面往下凹成一個圓。圓的中央，懸著一口很大很大的青銅鐘，一動也不動。）'), nar('（鐘的下面，坐著一個穿著破舊道袍的老人。他身邊放著一個跟他一樣高的青銅大壺，壺口飄著一絲白霧。老人正在用拐杖敲自己的膝蓋。）'),
            壺('哎喲……哎喲……這腿……'), 壺('（抬頭，瞇著眼）……喔？活人？'), 壺('好久沒見到活人了。上一個……上一個是什麼時候來著？（敲敲腦袋）想不起來了。'), X('您是……這裡的主人？'),
            壺('主人？（大笑，笑到咳嗽）不不不，我是看壺的。（拍拍身邊的大壺）看這個壺，看了很久很久。'), 壺('你們來找那個吧？（用拐杖指指頭頂上的鐘）'), 蒼('東皇鐘。'),
            壺('嗯。東皇鐘。天界的門，十件神器裡力氣最大的那一個。'), 壺('它掛在這裡，這個地方才不會塌。拿走它……（聳肩）嗯，會擠一點。'), 壺('想拿，可以。考過我。'), 李('考什麼？'), 壺('兩樣。先用嘴，再用手。')) },
          { say: L(壺('第一題。（拐杖點地）你們要鐘，做什麼？'),
            { choice: [
              { label: '去救一個人。', then: [壺('救完了呢？鐘還給誰？')] }, { label: '去打一個人。', then: [壺('打完了呢？鐘還給誰？')] }, { label: '去關一扇門。', then: [壺('關完了呢？鐘還給誰？')] }] },
            蒼('……還給該還的地方。'), 壺('（點頭）嗯。記得要還。很多人都忘了。'), 壺('第二題。這個地方的妖，你們打了多少？'),
            () => F().sz11_dijiang === 1 ? 壺('（看著他們，不等回答）……那個沒有臉的，說你們誇牠跳舞跳得好。牠高興得在外面轉了一整天。') : 壺('（看著他們，不等回答）……沒關係。打妖不是錯。只是有的妖，不用打。'),
            壺('第三題。（停了很久）……你們身邊，有沒有一個人，是你們不太相信的？'), nar('（李長歌喝酒的手停了一下。）'), 蒼('……以前有一個。'), 壺('現在呢？'), 蒼('不見了。'),
            壺('（看著蒼真，眼睛突然變得很清楚）……他會回來的。那種人，總是會回來。'), 壺('到時候，你要想好——你是要信他，還是要信你自己。'), 壺('（又變回瞇瞇眼）好啦！嘴考完了！')) }],
        done: () => flag('sz11_ask') }),
      /* 第五場　第二考「打」 */
      fn('SZ31', '壺心：用手考', { near: null, cast: [{ k: 'hg', u: U_HUG, name: '壺公', at: [990, 540], face: -1 }, { k: 'li', u: U_LI, name: '李長歌', at: [700, 660], face: 1 }],
        beats: (C, m) => [{ say: L(壺('（扶著拐杖站起來，膝蓋喀啦一聲）哎喲……'), 壺('用手考，我老人家要認真一點了。'), nar('（他拍了一下身邊的大壺。壺口的白霧突然變成黑色，往外湧。）'),
            壺('別怕。壺裡面裝的，都是很多年前被收進來的妖。牠們很久沒出來透氣了。')) }, { fn: () => fx(C.hg, 'dark_wave', 60), wait: 10 }, allyFight(m, 'li', U_LI, '李長歌')] }),
      potFight,
      fn('SZ31', '壺心：考過了', { near: null, cast: [{ k: 'hg', u: U_HUG, name: '壺公', at: [990, 540], face: -1 }, { k: 'li', u: U_LI, name: '李長歌', at: [760, 660], face: 1 }],
        beats: C => [{ fn: () => { allyDrop('li'); pose(C.hg, 'test_pass'); }, say: L(nar('（壺公突然收手，坐在壺上，大笑——笑到從壺上滾下來。）'), 壺('哈哈哈哈！好！好！不打了不打了！'), 李('……就這樣？'),
            壺('再打下去，我這把老骨頭要散了。（揉著腰）再說了——'), 壺('（看著蒼真）你們剛才打的時候，沒有一個人去打我的壺。'), 壺('打壺比打我容易多了。壺破了，我就輸了。'),
            蒼('壺裡有東西。打破了，它們會跑出來。'), 壺('（愣了一下，然後笑得很輕）……嗯。'), 壺('考過了。')) }],
        done: () => flag('sz11_fight') }),
      /* 第六場　還的鐘 */
      fn('SZ31', '壺心：還的鐘', { near: null, cast: [{ k: 'hg', u: U_HUG, name: '壺公', at: [990, 540], face: -1 }, { k: 'li', u: U_LI, name: '李長歌', at: [760, 660], face: 1 }],
        beats: C => [{ fn: () => { fx({ x: 990, y: 470, face: 1 }, 'holy_burst', 60); G.SC.shake = 4; }, say: L(nar('（壺公用拐杖往上一指。頭頂的東皇鐘輕輕響了一聲——整個妖界的草，都跟著彎了一下。）'), nar('（鐘慢慢降下來，縮小，變成一個可以捧在手上的青銅小鐘。）'),
            壺('拿去吧。'), 壺('（看著蒼真接過鐘）……鐘很重。'), 壺('不是拿起來重。是「用」的時候重。上古的神器，每一件都要拿東西換。'), 壺('拿走的人，總有一天要還。……記住你說的話。'), 蒼('……我記得。')) },
          { fn: () => { const f = F(); f.sz_relic = Object.assign({}, f.sz_relic || {}, { donghuang: 'hero' }); G.SAVE.markDirty(); toastItem('東皇鐘'); G.SC.shake = 8; }, wait: 20 },
          { say: L(nar('（大地——不，是整個妖界——輕輕縮了一下。天上的饕餮紋，好像離地面近了一點。）'), X('天……變低了？'), 壺('（揮揮手）擠一點而已。我說過了。'),
            壺('（坐回壺邊，嘆了一口氣）唉……你們要走了吧。'), 壺('我在這裡看壺，看了好幾千年。外面變成什麼樣子，我都不知道了。'), 壺('（小聲）……其實我也想出去走走。'), 李('那就一起走啊。'),
            壺('（拍拍自己的腿）走？我這兩條腿，早就不是走路用的了。'), 壺('要是有人能幫我做一雙好腿……'), 蒼('陣法廳那邊，有一個墨家的小姑娘。她會修機關人偶。'), 壺('（眼睛一下子亮了）……機關？'), 壺('會走的那種？'),
            X('會走。還會拿戟。'), 壺('（站起來，膝蓋又喀啦一聲，可是他沒管）……好！好！你們先走！我……我想一想！'), 壺('（揮著拐杖，把他們往外趕）走走走！去救你們的人！')) },
          { fn: () => goMap('SZ10', [855, 580]), wait: 5 }],
        done: () => flag('sz11_bell') }),
      fn('SZ10', '陣法廳：回頭看陣', { near: null, cast: [{ k: 'li', u: U_LI, name: '李長歌', at: [700, 660], face: 1 }],
        beats: () => [{ say: L(nar('（一行人從陣法廳的陣中央走出來。）'), PX('kuzuha', '（回頭看著陣）……那個壺，我想起來在哪裡看過那張臉了。'), PX('kuzuha', '……就是天上那張。')) }],
        done: () => G.UI.toast('任務更新：醉仙湖') })] });

  /* ======================= 第十二段　醉仙湖（台詞稿 2026-12-16_0730_SZ_CH12_LAKE_SCRIPT_v1） ======================= */
  /* 柳三娘＝湖岸客棧本來就在的老闆娘（進客棧時名牌改成柳三娘，劇情直接借她站）；湖心亭＝湖岸的棋桌（涼亭 SZQ21 待出圖）
   * 水虎沒有圖 → 旋龜、鮫人代替；蛟＝蛟放大的精英頭目 */
  const U_INN = 'n_sz_folk_innkeeper', U_SAGE = 'n_sz_lake_sage', 三 = t => say('柳三娘', t), 仙2 = t => say('湖心亭的仙人', t), 漁 = t => say('sz_folk_fisher', t), 鮫 = t => say('鮫人', t), 族 = t => say('鮫人族長', t), 少2 = t => say('鮫人少女', t);
  (function ids2() { const ID = G.ID; if (!ID || !ID.CH) return setTimeout(ids2, 60); const BN = G.DLG && G.DLG.BN;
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
        beats: C => [{ say: L(nar('（一大片平靜的湖，遠處有一座小小的亭子立在湖心。湖邊的蘆葦上，結著一層薄霜。）'), 漁('（收著網）這個季節，湖不該結霜的。……怪事。'),
            漁('湖心那個亭子？有仙人在那裡喝酒。我親眼看過。白鬍子，跟一個年輕人在下棋。'), nar('（李長歌看著湖心亭，表情有點奇怪。）'), X('李長歌？'), 李('沒事。……這個湖，我好像來過。')) }] }),
      fn('SZ28', '湖岸客棧：算盤拍在桌上', { near: null, cast: [{ k: 'li', u: U_LI, name: '李長歌', at: [700, 640], face: 1 }],
        beats: (C, m) => [grabInn(m, [900, 600]), { until: () => m.C.ls && !m.C.ls.march, late: () => 0, wait: 240 },
          { say: L(nar('（湖邊的客棧。門一推開，櫃檯後面的女人抬起頭——然後把算盤重重地拍在桌上。）'), 三('李——長——歌！'), 李('（愣住）……我們認識？'),
            三('認識？！你在我這裡喝了三年的酒，欠了我四十二兩銀子！一年前說要出去「辦點事」，一走就不見人影！'), 李('（摸摸鼻子）……四十二兩？'),
            三('還裝！（從櫃檯底下抽出一本賬簿，翻開，一整頁都寫著「李長歌，兩碗」）'), X('（湊過去看）……每一天都是兩碗。'), 三('他每次都點兩碗。說一碗是給朋友的。'),
            三('（聲音小了一點）……三年。那個朋友，一次都沒來過。'), 李('（看著賬簿，很久）……我不記得了。'), 李('我只記得……每次喝醉，醒來都在湖心的亭子裡。'),
            三('（看了他很久，嘆氣）……算了。先把這一頓吃了。酒錢，我再記。'), 三('（轉身去拿酒，又回頭）兩碗？'), 李('（停了一下）……兩碗。')) }],
        done: () => flag('sz12_inn') }),
      /* 第二場　這一局 */
      fn('SZ27', '湖心亭：下到一半的棋', { near: 'sg', r: 260, label: '下棋的老人',
        cast: [{ k: 'sg', u: U_SAGE, name: '湖心亭的仙人', at: [1130, 560], face: 1 }, { k: 'li', u: U_LI, name: '李長歌', at: [900, 640], face: 1 }],
        beats: C => [{ fn: () => pose(C.sg, 'sit_play'), say: L(nar('（小船划到湖心亭。亭子裡一張石桌，一盤下到一半的棋。一個白鬍子拖到腰上的老人坐在桌邊，手裡捏著一顆白子。）'), 仙2('（沒有抬頭）……又來了。')) },
          { fn: () => npcGo(C.li, 1240, 560), wait: 5 }, { until: () => !C.li.march, late: () => 0, wait: 240 },
          { fn: () => { C.li.face = -1; pose(C.li, 'drink'); }, say: L(李('（自己走過去，坐在老人對面，熟門熟路地倒了一杯酒）……老頭，我們以前見過？'), 仙2('（下了一子）你說呢。'),
            李('（看著棋盤，伸手拿了一顆黑子）……這盤棋，好像是我下到一半的。'), 仙2('下了三年了。'), nar('（李長歌下了一子。喝了一杯。又下一子。又喝了一杯。）')) },
          { fn: () => pose(C.li, 'down'), say: L(nar('（很快，他趴在棋盤上睡著了。）'), 蒼('老人家——'), 仙2('（擺擺手，盯著棋盤）別吵。我在想。'), 蒼('我們要找一座塔。'), nar('（老人又下了一子。）'),
            P('ibaraki', '這老頭，根本不理人。'), nar('（湖上的風吹進亭子，很冷。李長歌趴著，打了一個哆嗦。）'),
            () => xueHere() ? nar('（小雪把自己的外衣脫下來，輕輕蓋在李長歌背上。）') : nar('（白丸叼來一件外衣，輕輕蓋在李長歌背上。）'), X('……會著涼的。'), nar('（老人捏著棋子的手，停住了。）'),
            仙2('（看著' + (xueHere() ? '小雪' : '白丸') + '，看了很久）……'), 仙2('三年了。他每次醉倒在這裡，我只會看著。'), 仙2('從來沒有人，替他蓋過衣服。'), 仙2('（把白子放回棋盒）這一局，算你們贏。')) },
          { fn: () => pose(C.sg, 'talk'), say: L(仙2('要找昊天塔吧。'), 蒼('你知道？'), 仙2('我就是看著它的人。崑崙派我來的。……看了很久了。'),
            仙2('昊天塔睡在「水中月」——這個湖的月亮倒影裡。只有滿月的晚上，湖面平得像鏡子，倒影才會打開。'), 仙2('可是現在湖在結冰。冰面照不出月亮。'),
            仙2('湖底下的鮫人，有一顆讓湖水不凍的珠子。湖會結冰，是那顆珠子出事了。'), 仙2('去問問他們吧。（又拿起一顆棋子，看著睡著的李長歌）……這傢伙，我來看著。'), 蒼('……你認識他，對嗎？'), 仙2('（下了一子）我認識很多喝醉的人。')) },
          { fn: () => pose(C.sg, 'sit_play'), wait: 2 }],
        done: () => { flag('sz12_pavilion'); if (G.SZM_EXITS) G.SZM_EXITS(); G.UI.toast('湖心亭的仙人給了每人一顆避水的貝殼——從湖岸的棧橋潛下去'); } }),
      /* 第三場　湖底的村子 */
      fn('SZ45', '鮫人村：哭著擋路的鮫人', { near: 'jr', r: 260, label: '拿珊瑚矛的鮫人', cast: [{ k: 'jr', anim: 'e_sz_jiaoren', clip: 'idle', hk: 1.0, nat: 1, name: '鮫人', at: [600, 620], face: -1 }],
        beats: (C, m) => [{ say: L(nar('（湖底。白沙、巨大的貝殼屋、水草輕輕搖晃。上面很遠很遠的地方，透下來一點點光。）'),
            nar('（村子的入口，一個鮫人拿著珊瑚矛擋在路上。他看到他們，突然哭了起來。眼淚一掉出來，就變成一顆一顆的珍珠，落在沙上。）'), 鮫('……又是陸上的人。'), 鮫('你們是來搶珍珠的吧。每一個陸上的人，都是來看我們哭的。'),
            { choice: [
              { label: '「我們不要珍珠。」（撿起珍珠還給他）', then: [{ do: () => { F().sz12_jiao = 1; G.SAVE.markDirty(); } }, 鮫('（愣住，看著手裡的珍珠）……還給我？'), 鮫('（擦掉眼淚，這次沒有變成珍珠）……進去吧。族長在等。')] },
              { label: '打倒他', then: [{ do: () => { F().sz12_jiao = 0; G.SAVE.markDirty(); } }, { do: () => { if (G.SZFX) G.SZFX.cue('jiaoren'); } }, nar('（鮫人握緊珊瑚矛，衝了過來。）')] }] }) },
          { fn: () => { const n = m.C.jr; if (!n) return; if (F().sz12_jiao === 1) npcGo(n, 200, 640); else { G.NPC = G.NPC.filter(o => o !== n); delete m.C.jr; } }, wait: 30 }] }),
      ckill(() => F().sz12_jiao === 0, { map: 'SZ45', at: [600, 620], text: '鮫人村：打倒擋路的鮫人', n: 1, foes: ['sz_jiaoren'], elite: '鮫人', eliteT: 'sz_jiaoren', eliteR: 1.1, eliteSub: '拿珊瑚矛的守衛' }),
      fn('SZ45', '鮫人村：族長的貝殼屋', { near: 'jc', r: 260, label: '鮫人族長', cast: [{ k: 'jc', u: 'n_sz_jiao_chief', name: '鮫人族長', at: [1060, 600], face: -1 }, { k: 'jg', u: 'n_sz_jiao_girl', name: '鮫人少女', at: [1180, 610], face: -1 }],
        beats: () => [{ say: L(族('（坐在最大的貝殼裡，白珊瑚杖插在身邊）陸上的人，下到湖底，是為了什麼？'), 蒼('湖在結冰。湖心亭的老人說，跟你們的珠子有關。'), 族('（嘆氣）……那個老傢伙還在下棋啊。'),
            族('我們鮫人有一顆珠子，叫「暖潮珠」。放在湖心的珊瑚台上，湖水就不會結冰。'), 族('一個月前，湖心來了一條蛟。牠佔了珊瑚台，把我們趕了出來。'), 少2('（躲在族長後面，小聲）……牠一直盯著那顆珠子。牠想吃掉它。'),
            族('我們打不過牠。'), 族('（看著蒼真）……你們能嗎？'), 蒼('能。')) }],
        done: () => flag('sz12_village') }),
      /* 第四場　蛟 */
      fn('SZ45', '湖心珊瑚台：盤在台上的蛟', { near: null, cast: [{ k: 'jo', anim: 'e_sz_jiao', clip: 'idle', hk: 1.0, nat: 1, name: '蛟', at: [900, 640], face: -1 }, { k: 'li', u: U_LI, name: '李長歌', from: [100, 620], at: [500, 650], face: 1 }],
        beats: (C, m) => [{ say: L(nar('（湖心的湖底，一座白珊瑚堆成的高台。台上放著一顆發著暖光的大珍珠。）'), nar('（一條像蛇又像龍的巨大生物盤在台上，鱗片是青黑色的，頭上有一對還沒長完的角。）'),
            李('（從上面游下來，頭髮還亂的）……睡了一覺，你們就跑到湖底來了。'), P('kuzuha', '蛟……還沒化成龍的蛟。牠想吃那顆珠子，化成龍。'), { do: () => { if (G.SZFX) G.SZFX.cue('jiaoBreath'); } }, nar('（蛟張開嘴，一道冰冷的水流衝過來。）')) },
          { fn: () => { const n = m.C.jo; if (n) { G.NPC = G.NPC.filter(o => o !== n); delete m.C.jo; } fx({ x: 900, y: 600, face: -1 }, 'water_jet', 40); }, wait: 5 }] }),
      eliteBoss('SZ45', 'sz_jiao', '蛟', '想吞下暖潮珠化龍的蛟', [900, 640], 14, 1.6, 1),
      fn('SZ45', '湖心珊瑚台：吞下去的珠子', { near: null, cast: [{ k: 'jc', u: 'n_sz_jiao_chief', name: '鮫人族長', from: [1500, 600], at: [1060, 610], face: -1 }, { k: 'jg', u: 'n_sz_jiao_girl', name: '鮫人少女', from: [1550, 620], at: [1180, 620], face: -1 }],
        beats: () => [{ fn: () => { allyDrop('li'); F().sz_pearl = 1; G.SAVE.markDirty(); }, say: L({ do: () => { if (G.SZFX) G.SZFX.cue('jiaoHit'); } }, nar('（蛟被打得撞在珊瑚台上。牠回過頭，一口把台上的暖潮珠吞了下去。）'), X('珠子——！'),
            nar('（蛟發出最後一聲長嘯，身體一軟，沉進湖底最深的黑暗裡。）'), nar('（湖水一下子變冷了。頭頂上，傳來喀啦、喀啦的聲音——湖面在結冰。）'),
            族('（游過來，臉色發白）……沉到「水中月」那一帶去了。'), 族('那裡太深了。只有滿月的晚上，月光照得到那裡。'), 少2('（抓著族長的手）……湖會凍住嗎？我們……會被關在冰下面嗎？'),
            蒼('滿月是什麼時候？'), 族('……三天後。'), 蒼('三天後，我們去拿回來。')) }],
        done: () => flag('sz12_jiao_boss') }),
      /* 第五場　滿月前夜 */
      fn('SZ28', '湖岸客棧・夜：對面那一碗', { near: null, cast: [{ k: 'li', u: U_LI, name: '李長歌', at: [760, 640], face: 1 }],
        beats: (C, m) => [grabInn(m, [880, 620]), { until: () => m.C.ls && !m.C.ls.march, late: () => 0, wait: 240 },
          { fn: () => pose(C.li, 'drink'), say: L(nar('（客棧的窗外，湖面一片白。月亮還差一點點才圓。）'), 三('（端來兩碗酒，放在李長歌面前，另一碗放在他對面的空位上）……老規矩。'),
            李('（看著對面那碗酒）……三娘，我以前，有跟妳說過那個朋友是誰嗎？'), 三('沒有。我問過。你只說「他會來的」。'), 李('（笑了一下）……那我等的人，還真不守信用。'),
            三('（轉身走開，背對著他）……也許，是你自己忘了他已經來過了。')) },
          { say: L(() => xueHere() ? [nar('（湖邊。冰面上映著不太圓的月亮。）'), 雪('蒼真。這一路上，好多人都忘了東西。'), 雪('黎鳶忘了她小時候的事。聖母忘了黎鳶。凌寒仙子忘了自己原本是什麼。李長歌……忘了他在等誰。'),
              雪('我以前最怕被忘記。（停了一下）……可是今天看到三娘，我想，忘記的那個人，也很可憐。'), 雪('他每天點兩碗酒，卻不知道為什麼。'), 雪('……被忘記的人，至少知道自己在等。忘記的人，連自己在等都不知道。'),
              蒼('所以要有人記得。'), 雪('（看著他，笑了）嗯。……我們記得。')]
              : [nar('（湖邊。冰面上映著不太圓的月亮。白丸坐在冰面上。）'), say('shiro', '……我記得她。我每天都記得。'), say('shiro', '忘記的人比較可憐嗎？……我不知道。我只知道，記得的人，比較累。')],
            P('shiro', '三娘每天多擺一碗。……她記得那個碗是給誰的嗎？我覺得她記得。'), P('kuzuha', '狐族說，被人忘記的神，會慢慢消失。……那被忘記的人呢？'), P('ibaraki', '我記性很好。誰欠我的、我欠誰的，都記得。……這樣比較好嗎？'),
            P('hayate', '冰面下的風，在找出口。……三天就好。'), P('shion', '鮫人的眼淚會變成珍珠。……人的眼淚，什麼都不會變成。'), P('yorimitsu', '忘卻，有時是一種慈悲。……可我不願被如此對待。'),
            P('enno', '前鬼說他永遠不會忘記後鬼欠他的饅頭。後鬼說那是前鬼欠他的。……兩個都記錯了。'), P('takemikazuchi', '月亮快圓了。雷雲也退了。……那個喝酒的，今晚沒有喝醉。'),
            李('（坐在湖邊喝第二碗）……我在等誰呢。'), 李('（把碗舉向月亮）……算了。來了就知道。')) }],
        done: () => flag('sz_heart_12') }),
      /* 第六場　水中月 */
      fn('SZ27', '醉仙湖・滿月：冰面上的月亮', { near: 'sg', r: 300, label: '冰面上的仙人', cast: [{ k: 'sg', u: U_SAGE, name: '湖心亭的仙人', at: [1000, 600], face: -1 }, { k: 'li', u: U_LI, name: '李長歌', at: [760, 650], face: 1 }],
        beats: C => [{ say: L(nar('（第三天晚上。滿月掛在天上。結冰的湖面上，月亮的倒影正好落在湖心。）'), 仙2('（站在冰面上，拐杖一點）……時候到了。')) },
          { fn: () => fx(C.sg, 'holy_burst', 60), say: L(nar('（拐杖點下去的地方，冰面上的月亮倒影亮了起來。冰化開一個圓圓的洞，洞裡的水，亮得像月光做的。）'), 仙2('下去吧。那就是「水中月」。')) },
          { fn: () => goMap('SZ29', [300, 640]), wait: 5 }] }),
      fn('SZ29', '水中月：倒過來的水', { near: null, cast: [{ k: 'li', u: U_LI, name: '李長歌', at: [460, 660], face: 1 }],
        beats: (C, m) => [{ say: L(nar('（往下潛。四周是銀白色的光，上下左右都是月亮。分不清哪裡是水、哪裡是天。）'), P('shion', '……這裡的水，是倒過來的。往上流，往月亮流。'),
            { do: () => { if (G.SZFX) G.SZFX.cue('moonFoes'); } }, nar('（月光裡鑽出一群妖怪，身上的鱗片反射著月光。）')) }, allyFight(m, 'li', U_LI, '李長歌')] }),
      { t: 'kill', map: 'SZ29', at: [900, 660], text: '水中月：擊退月光裡的妖怪', n: 8, foes: ['sz_shuihu', 'sz_jiaoren'] },   /* r3.772.0：水虎正式圖 */
      fn('SZ29', '水中月：蛟的骨頭與昊天塔', { near: null, cast: [{ k: 'li', u: U_LI, name: '李長歌', at: [760, 660], face: 1 }, { k: 'sg', glow: 'holy', name: '湖心亭的仙人', at: [1000, 500], face: -1 }],
        beats: C => [{ fn: () => allyDrop('li'), say: L(nar('（最深處。蛟的骨頭沉在月光的底部，已經只剩一副空殼。骨頭中間，一顆暖光的珍珠靜靜地浮著。）')) },
          { fn: () => npcGo(C.li, 1200, 500), wait: 5 },   /* r3.775.0：走到蛟骨旁（348 物件 Q24 在 (1250,470)） */
          { until: () => !C.li.march, late: () => 0, wait: 240 },
          { fn: () => fx(C.li, 'holy_glint', 40), say: L(李('（游過去，把珠子撈起來）……找到了。'), nar('（珠子一離開蛟的骨頭，四周的月光開始旋轉。）'),
            nar('（月光的正中央，慢慢浮出一座塔的影子——一層一層，屋簷疊著屋簷，最上面一層掛著七顆像星星一樣的鈴。）'), X('……塔。'),
            仙2('（聲音從上面傳下來）昊天塔。很久以前，它叫「封印塔」。'), 仙2('它封過很大很大的東西。……現在，它在等下一個要封的東西。')) },
          { fn: () => { fx({ x: G.H.x, y: G.H.y - 40, face: 1 }, 'holy_burst', 60); const f = F(); f.sz_relic = Object.assign({}, f.sz_relic || {}, { haotian: 'hero' }); G.SAVE.markDirty(); toastItem('昊天塔'); },
            say: L(nar('（塔的影子越縮越小，最後變成一座可以捧在手心的小青銅塔，落進蒼真手裡。）'), 仙2('拿去吧。崑崙交代的事，我辦完了。')) }] }),
      fn('SZ45', '鮫人村：暖潮珠回到珊瑚台', { near: null, cast: [{ k: 'jc', u: 'n_sz_jiao_chief', name: '鮫人族長', at: [900, 620], face: -1 }, { k: 'jg', u: 'n_sz_jiao_girl', name: '鮫人少女', at: [1040, 630], face: -1 }],
        beats: C => [{ fn: () => { delete F().sz_pearl; G.SAVE.markDirty(); fx({ x: 774, y: 600, face: 1 }, 'holy_burst', 60); }, say: L(nar('（鮫人族長接過暖潮珠，放回湖心的珊瑚台上。）'), nar('（暖光一圈一圈往外擴散。湖面的冰，從湖心開始，一點一點融化。）')) },
          { fn: () => npcGo(C.jg, G.H.x + 90, G.H.y), wait: 5 }, { until: () => !C.jg.march, late: () => 0, wait: 200 },
          { fn: () => { faceTo(C.jg, G.H); pose(C.jg, 'cry'); }, say: L(少2('（游到蒼真面前，臉紅紅的）……謝謝你們。'), 少2('（掉了一滴眼淚，變成一顆小小的珍珠，放在他手心）……這個給你們。不是被搶的。是我自己給的。'), 族('湖底的路，以後永遠為你們開著。')) },
          { fn: () => toastItem('鮫人珠'), wait: 5 }] }),
      fn('SZ27', '湖心亭・天亮前：留著的棋', { near: 'sg', r: 260, label: '湖心亭的仙人', cast: [{ k: 'sg', u: U_SAGE, name: '湖心亭的仙人', at: [1130, 560], face: 1 }, { k: 'li', u: U_LI, name: '李長歌', at: [1240, 560], face: -1 }],
        beats: C => [{ fn: () => pose(C.sg, 'sit_play'), say: L(李('（坐在他對面）……老頭。那盤棋，下完再走吧。'), 仙2('（看著他，很久）……不了。'), 仙2('這盤棋，留著。等你哪天想起來，再回來下完。'), 李('……想起什麼？'),
            nar('（老人只是笑了一下，把棋盤上的棋子，一顆都沒動。）')) }],
        done: () => { flag('sz12_tower'); F().sz_jiaopearl = 1; G.SAVE.markDirty(); G.UI.toast('任務更新：回長白天池岩漿洞，向凌寒仙子報告'); } })] });

  /* ======================= 第十三段　女仙解謎（台詞稿 2026-12-16_0740_SZ_CH13_RIDDLE_SCRIPT_v1） ======================= */
  const LH = () => ({ k: 'lh', glow: 'ice', name: '凌寒仙子', at: ICEW, face: 1 });
  Q.add({ id: 'sz13', ch: 17, main: true, after: 'sz12', title: '女仙解謎', desc: '回長白天池岩漿洞，向凌寒仙子報告。', reward: { exp: 3000, gold: 1800 },
    steps: [
      fn('SZ13', '天池岩漿洞：聽得到彼此', { near: 'lh', r: 320, label: '冰牆', cast: [LH(), { k: 'li', u: U_LI, name: '李長歌', at: [700, 640], face: 1 }],
        beats: () => [{ say: L(nar('（冰牆。凌寒仙子的嘴唇邊，那個小小的洞還在。她的眼睛比上次睜得更開一點。）'), 凌('……湖，結冰了嗎？'), X('結了。很漂亮。……我替妳看了。'), 凌('（眼睛彎了一下）……謝謝。'),
            凌('（停住，冰藍色的眼睛轉向蒼真）……你們身上，多了東西。'), 凌('一個很重、聲音像鐘的。一個一層一層、像在等什麼的。'), 凌('（看向李長歌腰上的劍）……還有那一把。它一直都在。'),
            蒼('東皇鐘、昊天塔。（停了一下）……東皇鐘，是在妖界一個老人那裡拿的。他說他是「看壺的」。'), nar('（凌寒仙子沉默了很久。）'), 凌('……你們，在妖界看到天上的花紋了嗎？'), X('一張臉。饕餮的臉。'),
            凌('風繞圈，水往中間流，天是彎的。'), 凌('……因為你們在一個壺的裡面。'), 凌('妖界，就是煉妖壺本身。'), 凌('那個看壺的老人——他就是壺。')) }],
        done: () => flag('sz13_truth') }),
      fn('SZ13', '天池岩漿洞：起疑', { near: null, cast: [LH(), { k: 'li', u: U_LI, name: '李長歌', at: [700, 640], face: 1 }],
        beats: C => [{ say: L(P('kuzuha', '……我就知道。天上那張臉，跟壺上的一樣。'), P('ibaraki', '等一下。（往前一步）煉妖壺——煉「妖」的壺？'), 凌('把妖收進去，煉化。煉成別的東西。……很久以前，它就是做這個用的。'),
            P('ibaraki', '那我們在裡面走了一整圈，是在牠的肚子裡？'), P('ibaraki', '（轉向蒼真）牠為什麼要放我們出來？為什麼要把鐘給我們？那個老頭子笑得那麼開心——'), P('ibaraki', '說不定牠只是想讓我們把鐘帶出來，替牠做什麼事！'),
            P('kuzuha', '可是他考我們的時候，問的都是……要怎麼還、要怎麼對待妖。'), P('kuzuha', '想騙人的，不會問這種問題。'), P('ibaraki', '會笑著騙人的，我見多了！'), P('yorimitsu', '……兩邊都有道理。'),
            P('shiro', '他問了一個問題，我一直記得。「身邊有沒有你們不太相信的人。」'), P('shiro', '……他自己，是不是也在問「你們相不相信我」？'), nar('（安靜。）')) },
          { fn: () => pose(C.li, 'drink'), say: L(李('（靠在冰牆邊，喝了一口酒）他打的時候，我們沒有一個人去打他的壺。'), 李('他說「打壺比打我容易」。……那是在告訴我們他的弱點。'), 李('會把自己的弱點說出來的傢伙，大概不是想害人。'),
            P('ibaraki', '（哼了一聲）……要是你說錯了呢？'), 李('那我請你喝酒。'), P('ibaraki', '……（扭頭）兩壺。'), X('凌寒仙子，您覺得呢？'), 凌('（想了很久）……壺不會說謊。'), 凌('它只是，不會把話說完。'),
            凌('它說「拿走的人，總有一天要還」——那不是騙你們。那是它知道的事。'), 凌('上古的神器，一起用的時候，要拿一段很重要的東西去換。……它沒有說完的，是這個。'), 蒼('……換什麼？'),
            凌('（閉上眼睛）我不知道。我只知道……我也曾經被拿去換過什麼。'), 凌('換完了，我就在這裡了。忘了自己原本是什麼。')) }],
        done: () => flag('sz13_doubt') }),
      fn('SZ13', '天池岩漿洞：還差兩樣', { near: null, cast: [LH(), { k: 'li', u: U_LI, name: '李長歌', at: [700, 640], face: 1 }],
        beats: () => [{ say: L(凌('那個黑影拿走了五件。往西，很高很冷的地方。'), 凌('你們手上，有鐘、有塔，還有那把劍。'), 凌('（看著李長歌）……要擋住那五件，你們這邊也要五件。'), 凌('還差兩樣。'),
            凌('壺——（輕輕笑了一下，冰上起了一點霧）它會自己來找你們的。它想出去很久了。'), X('可是他說他沒有腿……'), 蒼('墨家的小姑娘。'),
            李('會修會走的機關人偶的那個？（笑）……那老頭要是穿上一個青銅身體，走路一定很好笑。'), 凌('另一樣，是斧。'), 凌('開天的斧。現在……在一個很老、很生氣的人手上。他在等。'), 蒼('蚩尤。'),
            李('（手按在劍柄上）……他說過。「下次見面，在那片平原上，再打一次。」'), 李('（看著自己的劍，聲音很輕）……那一仗，好像本來就是要打的。'), 凌('（看著他）……你身上那把劍，揮一次，就拿走你一點東西。'), 凌('你知道嗎？'),
            李('（笑）知道啊。'), 李('所以我才喝酒。喝醉了，就不知道少了什麼。'), 凌('……'), 凌('去吧。（冰慢慢合上）……下次來的時候，帶那個壺來給我看看。'), 凌('我想知道……它穿上身體，是什麼樣子。'),
            () => F().mo_kogong ? null : X('那個墨家的小姑娘……我們是不是該去找她？')()) }],
        done: () => { flag('sz13_done'); G.UI.toast('任務更新：開天的斧——涿鹿・蚩尤祭祀地' + (F().mo_kogong ? '' : '（墨家機關谷：天京山脈深處，有水車聲的地方）')); } })] });

  /* ======================= 墨家支線（台詞稿 2026-12-16_0750_SZ_MOHIST_SCRIPT_v1） ======================= */
  /* 第十一段見過禽小鈴後開放；第十五段崑崙會合前要完成（壺公要穿機關身體回崑崙）。謎題用選項做（陣盤方位、踏板），錯了出衛士 */
  const 守2 = t => say('墨守', t), QL_O = { cl: { walk: 'walk', hurt: 'idle' }, q: ['atk1', 'skill1'] };
  (function ids3() { const ID = G.ID; if (!ID || !ID.CH) return setTimeout(ids3, 60); if (!ID.NM['墨守']) { ID.CH.sz_moshou = { id: 'sz_moshou', n: '墨守', bust: 'moshou', names: ['墨守'] }; ID.NM['墨守'] = 'sz_moshou'; if (G.DLG && G.DLG.BN) G.DLG.BN['墨守'] = 'moshou'; } })();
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
            G.DLG.start(L(nar('（首的四隻手臂慢了下來，胸口的爐柵裡，火一下大、一下小。）'), say('禽小鈴', '別打核心！打手臂、打腳！讓它停下來就好！'),
              { choice: [{ label: '打四肢，讓它跪下', then: [{ do: () => { F().mo_chief = 'calm'; G.SAVE.markDirty(); } }, nar('（打手臂、打腳——讓它停下來。）')] }, { label: '打碎胸口的爐柵', then: [{ do: () => { F().mo_chief = 'break'; G.SAVE.markDirty(); } }, nar('（瞄準胸口的爐柵。）')] }] })(), () => {
              if (F().mo_chief === 'calm') { enc.done = true; enc.winT = 43; try { if (enc.D.finish) enc.D.finish(enc); } catch (x) {} e.st = 'walk'; try { B.api.play(e, 'kneel'); } catch (x) {} return; }   /* r3.772.0：跪下（SZV2_02_D） */
              e.inv = 0; e.hp = 1; G.STORY.later(15, w); }); return; }
          G.STORY.later(4, w); }; G.STORY.later(30, w); }); } };
  Q.add({ id: 'mo', ch: 17, main: false, after: 'sz11', title: '墨家機關谷', desc: '禽小鈴說，谷在天京山脈更深的地方，往有水車聲的方向走。', reward: { exp: 3600, gold: 2400 },
    steps: [
      fn('SZ40', '墨家機關谷：水車聲', { near: null, cast: [{ k: 'ql', u: U_QL, name: '禽小鈴', from: [1100, 560], at: [860, 620], face: -1 }, { k: 'ms', u: 'n_sz_moshou', name: '墨守', at: [1180, 600], face: -1 }, { k: 'li', u: U_LI, name: '李長歌', at: [560, 650], face: 1 }],
        beats: C => [{ fn: () => pose(C.ql, 'cheer'), say: L(nar('（天京山脈更深的地方。一條很窄的綠色山谷，谷裡有一座很大的木水車，嘎吱嘎吱地轉著，帶動一根很粗的木槌，咚、咚地敲。）'),
            鈴('（從一座工坊裡衝出來，臉上又多了兩條黑灰）你們來了！真的來了！'), 鈴('（拉著蒼真的袖子）快來快來，我給你們看我修好的那一具——'), 守2('（從水車後面走出來，拄著木杖，聲音很硬）小鈴。'), 鈴('（縮了一下）……鉅子爺爺。'),
            守2('（上下打量蒼真他們）外面的人？……谷裡不接待外人。請回吧。'), 鈴('爺爺！他們幫我打倒了跑掉的那一具！而且——而且他們不打核心！'), nar('（墨守看了蒼真一眼，沒有說話。）')) },
          { fn: () => pose(C.ms, 'inspect'), say: L(守2('……既然來了，喝碗水再走。'), nar('（工坊。牆上掛滿了木齒輪、青銅零件、還有很多很多張畫著機關人偶的圖。）'), 守2('那些人偶，叫青銅機關衛士。是我們墨家的先人，很久很久以前造的。'),
            守2('造它們，只為了一件事——守天京山脈地底下的那方印。崆峒印。'), 蒼('……崆峒印被偷了。地震那天。'), 守2('（閉上眼睛）我知道。'), 守2('印一不見，衛士們就醒了。它們不知道該守什麼，就到處走、到處找。……見到人，就當成偷印的賊。'),
            守2('山裡已經有三個樵夫被它們打傷了。'), 守2('（把木杖往地上一頓）所以我要把它們全部拆了。'), 鈴('爺爺！'), 守2('墨家的規矩，第一條是什麼？'), 鈴('（小聲）……「非攻」。'), 守2('機關，不該拿來傷人。傷了人的機關，就該拆。'),
            鈴('可是它們不是故意的！它們只是不知道該做什麼！'), 鈴('（指著工坊外面）機關城裡有一個「首」，所有的衛士都聽它的。只要讓「首」停下來，大家就都會停下來了！不用拆！'), 守2('機關城封了幾百年。裡面的機關，連我都不知道還有多少會動。'),
            鈴('（轉向蒼真，眼睛很亮）……可是他們很強！'), 李('（喝了一口水，皺眉——不是酒）……老先生。讓我們去看看吧。看完了，要拆要修，再說。'), 守2('（看著李長歌，又看著小鈴，很久）……小鈴跟著去。'), 守2('她要是受了一點傷，我拆的就是你們。')) }],
        done: () => flag('mo_valley') }),
      fn('SZ41', '機關城・外工坊：會動的城', { near: null, cast: [{ k: 'ql', u: U_QL, name: '禽小鈴', at: [600, 640], face: 1 }, { k: 'li', u: U_LI, name: '李長歌', at: [460, 660], face: 1 }],
        beats: (C, m) => [{ say: L(nar('（山壁裡挖出來的巨大工坊。牆上一格一格站著沒有動的衛士。大大小小的木齒輪嵌在岩石裡，有的還在慢慢轉。）'), 鈴('（張大嘴）……哇。哇哇哇。這就是祖師爺們的工坊……'), P('enno', '每一個齒輪都在動。……這座城，是活的。')) },
          { fn: () => { const n = m.C.ql; if (n) { allyJoin('ql', U_QL, '禽小鈴', n.x, n.y, QL_O); AMB().remove(n); delete m.C.ql; } }, wait: 5 }, allyFight(m, 'li', U_LI, '李長歌')] }),
      riddle('SZ41', '外工坊：照牆上的字轉陣盤', [nar('（一面青銅圓盤嵌在地上，刻著八個方位。前面的閘門關著。）'), 鈴('陣盤！要轉到對的方位，閘門才會開。……祖師爺都把答案刻在牆上——你們看，那邊！'), nar('（牆上刻著「乾南坤北」。）')],
        '（要把「乾」轉到哪一個方位？）', ['乾對東', '乾對南', '乾對西', '乾對北'], '乾對南', [nar('（陣盤喀一聲卡住。牆格裡兩具衛士醒了過來！）')], 2,
        [nar('（陣盤喀啦喀啦轉到底。遠處的閘門，慢慢往上升。）')], () => { const f = F(); f.mo_dial = 1; f.sz_mgate = 1; G.SAVE.markDirty(); }),
      fn('SZ41', '外工坊：缺兩個齒輪的升降台', { near: null, cast: [],
        beats: () => [{ say: L(nar('（一座升降台停在半空。旁邊的齒輪組缺了兩個齒輪。）'), say('禽小鈴', '（從工具袋裡掏出一個青銅小齒輪）我只有一個……另一個要找。'), nar('（另一個齒輪，卡在一具衛士的胸口裡。）')) }] }),
      { t: 'kill', map: 'SZ41', at: [900, 640], text: '外工坊：打倒胸口卡著齒輪的衛士', n: 1, foes: ['sz_jiguan_guard'], elite: '卡著齒輪的衛士', eliteT: 'sz_jiguan_guard_elite', eliteR: 1.15, eliteSub: '胸口卡著一個青銅齒輪' },
      fn('SZ41', '外工坊：齒輪接上', { near: null, cast: [],
        beats: () => [{ fn: () => { F().mo_gear = 1; G.SAVE.markDirty(); }, say: L(say('禽小鈴', '（裝上齒輪，用小錘敲兩下）……好了！'), nar('（升降台嘎吱嘎吱地降下來。）')) }] }),
      riddle('SZ41', '外工坊：踩踏板讓衛士停下', [nar('（一條長廊，兩邊各站一排衛士。地上有一排踏板。）'), say('禽小鈴', '踩錯踏板，兩邊都會醒……踩對的話，它們會讓路。'), say('禽小鈴', '（蹲下來看踏板）……踏板上的花紋，是印。方的。'), X('只踩有方印的。')],
        '（要踩哪一種踏板？）', ['刻著圓輪的', '刻著方印的', '刻著劍的'], '刻著方印的', [nar('（踏板一沉——兩邊的衛士一起轉過頭來！）')], 2, [nar('（兩邊的衛士一具一具往後退，讓出一條路。）')]),
      fn('SZ41', '外工坊：一輩子都不動的機關', { near: null, cast: [{ k: 'ql', u: U_QL, name: '禽小鈴', at: [1200, 640], face: -1 }, { k: 'li', u: U_LI, name: '李長歌', at: [1080, 650], face: 1 }],
        beats: () => [{ fn: () => { allyDrop('ql'); allyDrop('li'); }, say: L(nar('（走廊盡頭。小鈴坐在地上，抱著膝蓋，看著兩邊的衛士。）'), 鈴('……我從小就在谷裡修東西。爺爺說，機關最好一輩子都不要動。不動，就不會傷人。'),
            鈴('可是一輩子都不動的機關，好可憐喔。'), 鈴('它們被造出來，就是想做點什麼吧。'), 李('（坐在她旁邊）……被造出來，就想做點什麼。'), 李('（看著自己的劍）這話，我好像也聽人說過。')) }],
        done: () => { flag('mo_outer'); if (G.SZM_EXITS) G.SZM_EXITS(); } }),
      fn('SZ42', '機關城・核心：首', { near: null, cast: [{ k: 'ql', u: U_QL, name: '禽小鈴', at: [560, 650], face: 1 }],
        beats: () => [{ say: L({ do: () => { const S = G.SZFX; if (S) S.need('機關衛士・首', 'b_sz_jiguan_chief', 3.0, 360); } }, nar('（圓形的大廳。中央一根巨大的齒輪柱，一直往上延伸到看不見的黑暗裡。柱子前面，蹲著一具比其他衛士大好幾倍的青銅巨人。四隻手臂，胸口的爐柵裡透出紅光。）'), 鈴('……「首」。'),
            { do: () => { const S = G.SZFX; if (!S) return; const b = S.need('機關衛士・首', 'b_sz_jiguan_chief', 3.0, 360); S.arrive(b ? b.x : H.x + 300, b ? b.y : H.y, { fx: 'eruption', shake: 10, h: 3.0, top: 'holy_glint', top2: 'fire_burst' }); } }, nar('（首的眼睛亮了。它站起來，四隻手臂一起舉起。爐柵裡的火猛地竄高。）'), 鈴('它也在找！它也不知道要守什麼！'), 鈴('別打核心！打手臂、打腳！讓它停下來就好！')) }] }),
      chiefStep,
      fn('SZ42', '機關城・核心：守印。印失，守人。', { near: null, cast: [{ k: 'ql', u: U_QL, name: '禽小鈴', at: [700, 640], face: 1 }],
        beats: (C, m) => [{ fn: () => { allyDrop('ql'); if (F().mo_chief === 'calm') bStand(m, 'jc', 'b_sz_jiguan_chief', 'jc_kneel_idle', '機關衛士・首', 900, 600, -1, 0.9); }, say: L(() => F().mo_chief === 'break' ? [{ do: () => { const S = G.SZFX; if (!S) return; const b = S.need('機關衛士・首', 'b_sz_jiguan_chief', 3.0, 360), x = b ? b.x : H.x + 300, y = b ? b.y : H.y; S.burst(x, y - 140, 'blast', 50); S.later(10, () => { S.burst(x, y, 'bone_crush', 60); S.burst(x, y, 'press_dust', 50); G.SC.shake = 12; }); if (b) S.fall(b, { delay: 12, how: 'parts' }); } }, nar('（首的爐柵碎開，火熄了。巨大的身體慢慢倒下，散成一地零件。）'), 鈴('（跪在零件中間，撿起一塊銅板，念出上面的字）……「守印。印失，守人。」'),
              鈴('……它本來，是要去守人的。'), 鈴('（擦掉眼淚）……沒關係。它的命令板還在。我可以把這塊板子，裝到別的衛士身上。'), nar('（城裡的衛士一具一具停下來——命令斷了，它們只是站著，不動了。）')]
            : [nar('（首的四隻手臂垂下，膝蓋跪地。胸口的火變小了，可是還亮著。）'), 鈴('（衝上去，爬到它胸口的位置，用小錘撬開一塊銅板）……找到了！命令板！'), nar('（小鈴看著銅板上的字，愣住了。）'), X('寫著什麼？')(),
              鈴('（小聲念）「守印。」'), 鈴('「印失——守人。」'), 鈴('……祖師爺早就寫好了。印不見了，就去守人。'), 鈴('可是這一行字，被震歪了。它讀不到後半句。'), 鈴('（用小錘一下一下把銅板敲平）……好了。'),
              nar('（首的眼睛閃了一下，變成溫和的黃色。它慢慢低下頭。）'), nar('（城裡，四面八方的衛士，一具一具停下來，單膝跪地。）'), 鈴('（坐在首的肩膀上，眼淚掉下來，又笑）……它們知道該做什麼了。')]) }],
        done: () => flag('mo_core') }),
      fn('SZ40', '墨家機關谷：非攻', { near: 'ms', r: 260, label: '墨守', cast: [{ k: 'ms', u: 'n_sz_moshou', name: '墨守', at: [1000, 600], face: -1 }, { k: 'ql', u: U_QL, name: '禽小鈴', at: [860, 620], face: 1 }, { k: 'li', u: U_LI, name: '李長歌', at: [640, 650], face: 1 }],
        beats: C => [{ say: L(nar(F().mo_chief === 'break' ? '（回到谷裡。谷口只站著小鈴修好的幾具衛士，面向山外。）' : '（回到谷裡。谷口站著一排青銅衛士，一動也不動，面向山外。）'), 守2('（站在衛士前面，看了很久）……它們回來了。'),
            鈴('（遞出那塊命令板）爺爺。祖師爺寫的。'), 守2('（看著板子上的字，手在發抖）……「印失，守人」。'), 守2('……我以為，非攻就是什麼都不做。不讓機關動，就不會傷人。'), 守2('祖師爺說的不是這個。'),
            守2('非攻，是不去打別人。……不是不去守人。'), 守2('（轉向蒼真）你們要去打的那一仗——在哪裡？'), 蒼('在很高的地方。一扇門前面。門後面的東西，要是出來了，天下的人都會被吞掉。'), nar('（墨守沉默很久。）'),
            守2('那一天到了，告訴小鈴。'), 守2('墨家的衛士，會去守在你們身後。'), 守2('這一次——（把木杖輕輕放在衛士的腳邊）是守。')) },
          { fn: () => { npcGo(C.ql, C.ms.x - 40, C.ms.y + 4); }, wait: 5 }, { until: () => !C.ql.march, late: () => 0, wait: 200 },
          { fn: () => pose(C.ql, 'cheer'), say: L(鈴('（跳起來抱住墨守）爺爺！！'), 守2('（被抱得站不穩，臉卻有點紅）……放手。老骨頭。')) }],
        done: () => flag('mo_vow') }),
      fn('SZ10', '陣法廳：壺公的身體', { near: null, cast: [{ k: 'ql', u: U_QL, name: '禽小鈴', from: [200, 640], at: [700, 640], face: 1 }, { k: 'gd', anim: 'e_sz_jiguan_guard', clip: 'idle', hk: 0.7, nat: 1, name: '壞掉的衛士', at: [855, 600], face: -1 }, { k: 'li', u: U_LI, name: '李長歌', at: [520, 660], face: 1 }],
        beats: (C, m) => [{ say: L(nar('（陣法廳。小鈴拖著一具衛士進來——左手臂壞了，用麻繩綁著；頭頂開了一個圓圓的口。）'), 鈴('（擦汗）最好的那幾具都去守谷口了……這一具是我自己修的。手臂還沒好，頭上的口是我故意開的——'),
            鈴('（小聲）……你們說的那個老爺爺，真的要住進來嗎？'), 蒼('（對著陣中央）壺公。'), nar('（陣中央的光閃了一下。那個老人咳嗽一樣的笑聲，從很遠的地方傳過來。）'), 壺('（聲音）……喔？是你們。'), 壺('（聲音）真的帶腿來了？'),
            鈴('（把衛士推到陣中央）老爺爺！腿來了！還有身體！手臂……手臂之後再修！'), nar('（陣中央的光往上一捲。一縷白霧從光裡飄出來，繞著衛士轉了兩圈，從頭頂的圓口鑽了進去。）')) },
          { fn: () => { const g = m.C.gd; fx(g, 'holy_glint', 50); fx(g, 'leaf_smoke', 40); if (g) { G.NPC = G.NPC.filter(o => o !== g); delete m.C.gd; }
              Promise.resolve(G.ASSET.enemies(['sz_jiguan_kogong'])).then(() => { if (SC.id !== 'SZ10') return; const o = Q.stand({ anim: 'e_sz_jiguan_kogong', hk: 0.7, nat: 1, name: '壺公', clip: 'sit' }, 855, 600, m); if (o) { o.face = -1; m.C.kg = o; } }); }, wait: 10 },
          { until: () => m.C.kg && m.C.kg.u, late: () => 0, wait: 300 },
          { say: L(nar('（衛士胸口的爐柵裡，亮起一點溫溫的光。）'), nar('（衛士的手指動了一下。膝蓋動了一下。然後——它站起來了。）')) },
          { fn: () => { const o = m.C.kg; if (o && o.u) o.clip = o.u.act.wobble || o.clip; }, say: L(nar('（歪了。）'), nar('（又站起來。）'), 壺('（從衛士的頭頂探出一縷白鬍子）……哎喲。'), 壺('哎喲哎喲……這腿……比我原本那雙還難用……'), 鈴('（緊張）不、不好走嗎？')) },
          { fn: () => { const o = m.C.kg; if (o) { if (o.u) o.clip = o.u.act.walk || o.clip; npcGo(o, 980, 610); } }, wait: 40 },
          { fn: () => { const o = m.C.kg; if (o && o.u) o.clip = o.u.act.wobble || o.u.act.idle; G.SC.shake = 3; }, say: L(壺('（搖搖晃晃走了兩步，差點撞到柱子）……好！好得很！'), 壺('幾千年了，第一次自己走路！（又撞到柱子）'),
            () => xueHere() ? nar('（小雪摀著嘴，努力不笑。）') : nar('（白丸摀著嘴，努力不笑。）'), P('ibaraki', '（抱著手臂）……還沒走到崑崙，不算。'), 李('（笑）兩壺，記得喔。')) },
          { fn: () => { const o = m.C.kg; if (o && o.u) o.clip = o.u.act.idle; }, say: L(壺('（站穩，用那隻好的手拍拍胸口——爐柵裡，隱約看得到一個小小的青銅壺）'), 壺('妖界，我收在這裡了。擠是擠了點，裡面那些傢伙會抱怨。'), 壺('你們先走吧。'), 壺('我想自己走去崑崙。'),
            壺('（看著陣法廳外面的路，聲音小了一點）……走慢一點。順便看看，外面變成什麼樣子了。'), 鈴('（把一小包工具塞進衛士的手裡）路上要是哪裡壞了，這樣敲、這樣轉……'), 壺('（低頭看著她，很久）……小姑娘。謝謝。'), 壺('這雙腿，我會好好用的。')) },
          { fn: () => { const o = m.C.kg; if (o) { if (o.u) o.clip = o.u.act.walk; npcGo(o, 60, 640); } }, wait: 60 }],
        done: () => { flag('mo_kogong'); const f = F(); f.sz_relic = Object.assign({}, f.sz_relic || {}, { lianyao: 'walking' }); G.SAVE.markDirty(); } })] });

  /* ======================= 第十四段　涿鹿決戰（台詞稿 2026-12-16_0800_SZ_CH14_ZHUOLU_SCRIPT_v1） ======================= */
  /* 蚩尤（盤古斧版）有頭目圖與半身像：台詞用 sz_chiyou_axe（只在本段用，第八段的未持斧蚩尤不放半身像） */
  (function ids3b() { const ID = G.ID; if (!ID || !ID.CH) return setTimeout(ids3b, 60); ID.CH.sz_chiyou = { id: 'sz_chiyou', n: '蚩尤', bust: 'chiyou', names: [] }; })();   /* r3.804.0：第八段未持斧半身像 */
  (function ids4() { const ID = G.ID; if (!ID || !ID.CH) return setTimeout(ids4, 60); ID.CH.sz_chiyou_axe = { id: 'sz_chiyou_axe', n: '蚩尤', bust: 'chiyou_axe', names: [] }; })();
  const 蚩2 = t => say('sz_chiyou_axe', t);
  /* 頭目戰中途台詞：血量到門檻時停下來講一句（頭目戰在對話時會暫停） */
  const bossLines = (map, id, text, at, marks) => { const b = bossStep(map, id, text, at), r0 = b.run; b.run = (q, done) => { r0(q, done); const B = G.BOSS; let i = 0;
      const w = () => { const enc = B && B.enc; if (SC.id !== map) return; if (!enc || enc.id !== id) { G.STORY.later(20, w); return; } if (enc.done || i >= marks.length) return; const e = enc.units[0];
        if (e && e.hp <= e.hpMax * marks[i][0] && !G.DLG.active()) { G.DLG.start(L(...marks[i][1])()); i++; } G.STORY.later(6, w); }; G.STORY.later(60, w); }; return b; };
  Q.add({ id: 'sz14', ch: 17, main: true, after: 'sz13', title: '涿鹿決戰', desc: '開天的斧在蚩尤手上。他在涿鹿的平原上等著。', reward: { exp: 6400, gold: 3800 },
    steps: [
      fn('SZ33', '涿鹿平原：楓葉的霧', { near: null, cast: [{ k: 'wu', u: U_WU, name: '巫祝', from: [200, 620], at: [700, 620], face: 1 }, { k: 'su', u: U_SU, name: '黎素心', from: [150, 650], at: [580, 650], face: 1 },
          { k: 'w1', u: U_GRD, name: '九黎戰士', at: [1050, 600], face: -1 }, { k: 'w2', u: U_GRD, name: '九黎戰士', at: [1150, 640], face: -1 }, { k: 'li', u: U_LI, name: '李長歌', at: [880, 660], face: -1 }],
        beats: C => [{ say: L(nar('（平原上起了霧。霧是紅色的——仔細看，是無數片楓葉在空中慢慢轉。）'), 巫('（追上來）蒼真！聖母……聖母說她也要去。'), nar('（黎素心站在巫祝身後，穿著白色祭服，臉色還很蒼白。）'),
            蒼('妳的身體——'), 素('我不記得很多事。可是我記得一件——祭祀地底下的那個人，是我們的祖先。'), 素('是我放他出來的。……不管是不是我自己想做的。'), 素('我要看著。'),
            戰('（一個一個從霧裡走出來，臉上已經沒有黑氣）我們也去。聖母去哪，我們就去哪。'), 李('（看著楓葉霧，把葫蘆裡的酒一口氣喝完）……走吧。他在等。')) }],
        done: () => { flag('sz14_plain'); F().sz_altar = 1; G.SAVE.markDirty(); if (G.SZM_EXITS) G.SZM_EXITS(); } }),
      fn('SZ35', '蚩尤祭祀地：兩把神器', { near: null, cast: [{ k: 'li', u: U_LI, name: '李長歌', at: [720, 640], face: 1 }, { k: 'su', u: U_SU, name: '黎素心', at: [560, 610], face: 1 }, { k: 'w1', u: U_GRD, name: '九黎戰士', at: [500, 660], face: 1 }],
        beats: (C, m) => [{ fn: () => bStand(m, 'cy', 'b_sz_chiyou_axe', 'ca_idle', '蚩尤', 990, 630, -1, 1.25), wait: 5 }, { until: () => m.C.cy && m.C.cy.u, late: () => 0, wait: 300 },
          { say: L(nar('（祭壇。封印坑已經完全碎開。坑邊，蚩尤坐在一塊大石頭上，肩上扛著一把跟人一樣高的石斧。斧刃上，一道星光一樣的細縫。）'), 蚩2('……來了。'),
            蚩2('（站起來，四隻手臂裡兩隻握著斧柄）有人把這個送到坑底給我。說拿著它，就沒有人打得贏我。'), 蚩2('（看著斧，大笑）哈！說得對！這把斧，連天都劈得開！'), 蚩2('（看向李長歌）……可是我不要「沒有人打得贏」。'),
            蚩2('我要的，是跟拿著那把劍的人，再打一次。'), 李('（往前走了一步）……那就打吧。'), X('李長歌！'), 李('（沒有回頭）這一仗，好像本來就是我的。')) },
          { fn: () => { npcGo(C.li, 900, 630); }, wait: 30 },
          { fn: () => { pose(C.li, 'skill1'); fx(C.li, 'holy_glint', 50); const n = m.C.cy; if (n && n.u) n.clip = n.u.act.ca_roar; fx(n, 'dark_wave', 40); }, say: L(nar('（李長歌拔劍。劍身上的日月星辰亮了起來。）'), nar('（蚩尤舉斧。斧刃上的星光，也亮了起來。）'), nar('（兩人同時衝出去。）')) },
          { fn: () => { pose(C.li, 'atk1'); const n = m.C.cy; if (n && n.u) n.clip = n.u.act.ca_attack1; fx(C.li, 'holy_trail', 40); fx(n, 'kick_impact', 30); G.SC.shake = 6; }, wait: 25 },
          { fn: () => pose(C.li, 'idle'), say: L({ do: () => { if (G.SZFX) G.SZFX.cue('clashLi'); } }, nar('（第一擊。劍氣和斧光撞在一起，整片楓林往外彎了一下。）'), 李('（後退兩步，甩甩頭）……奇怪。'), 李('剛才那家客棧的酒……是什麼味道來著？')) },
          { fn: () => { pose(C.li, 'atk2'); const n = m.C.cy; if (n && n.u) n.clip = n.u.act.ca_attack2; fx(n, 'stone_crack', 40); G.SC.shake = 8; }, wait: 25 },
          { fn: () => pose(C.li, 'idle'), say: L(nar('（第二擊。地面裂開一道縫。）'), 蚩2('好劍！好劍！幾千年了！'), 李('（喘氣）……那個老闆娘……叫什麼名字……'), X('（摀住嘴）……三娘。柳三娘！'), 李('（笑）……對。三娘。'), nar('（李長歌又揮出第三劍。）')) },
          { fn: () => { pose(C.li, 'skill2'); const n = m.C.cy; if (n && n.u) n.clip = n.u.act.ca_skill1; fx(n, 'stomp_wave', 50); fx(C.li, 'kick_impact', 30); G.SC.shake = 12; }, wait: 20 },
          { fn: () => { pose(C.li, 'down'); C.li.x -= 160; const n = m.C.cy; if (n && n.u) n.clip = n.u.act.ca_idle; }, say: L(nar('（第三擊。蚩尤一斧往下劈——斧刃落地的地方，天和地好像真的分開了一瞬間。）'), nar('（劍氣被劈散。李長歌被斧風掃飛出去，摔在楓葉堆裡。）'), 蒼('李長歌！')) },
          { fn: () => pose(C.li, 'lost'), say: L(李('（撐著劍坐起來，嘴角在流血，卻在笑）……輸了。'), 李('（看著自己的手，很久）……蒼真，我剛剛……忘了什麼？'), 蒼('……沒有。你什麼都沒忘。'), 李('（看著他，沒有拆穿）……嗯。'),
            蚩2('（扛著斧，低頭看著李長歌）……你變弱了。'), 蚩2('上一次拿那把劍的人，每揮一劍，都比上一劍更狠。你每揮一劍，都在掉東西。'), 蚩2('（轉向蒼真）……換你。'), 蚩2('海那邊的劍士。打散我影子的那一個。'),
            蚩2('讓我看看，沒有車子、沒有旱鬼，你還打不打得贏我！'), 蚩2('八十一個兄弟！今天只剩我一個！可是今天，我一個就夠了！')) },
          { fn: () => bGone(m, 'cy'), wait: 2 }],
        done: () => flag('sz14_duel') }),
      bossLines('SZ35', 'sz_chiyou_axe', '蚩尤祭祀地：打倒蚩尤', [1000, 620], [
        [0.7, [蚩2('（斧插進地中央，雙手往兩邊推）——天在上！地在下！'), X('往上跳！快！')]],
        [0.4, [{ do: () => { const S = G.SZFX; if (!S) return; const b = S.need('蚩尤', 'b_sz_chiyou_axe', 2.2, 320), x = b ? b.x : H.x + 300, y = b ? b.y : H.y; for (let i = 0; i < 6; i++) S.later(i * 6, () => S.burst(x + (i - 2.5) * 120, y - 30 + (i % 2) * 40, 'grudge_fire', 60)); S.later(30, () => S.burst(x, y - 120, 'bone_crush', 50)); } }, nar('（楓林全部燒成暗紅色。蚩尤的青銅面具整片裂開，露出底下的臉——一張很老、很累，卻在笑的臉。）'), 蚩2('哈哈哈哈！好！好！就是這樣！再來！'), 蚩2('上一次，我輸給一輛車！這一次——')]],
        [0.15, [蚩2('（消失在楓葉裡）……你看得到我嗎？')]]]),
      fn('SZ35', '蚩尤祭祀地：一群人', { near: null, cast: [{ k: 'li', u: U_LI, name: '李長歌', at: [560, 650], face: 1 }, { k: 'su', u: U_SU, name: '黎素心', at: [420, 620], face: 1 }, { k: 'w1', u: U_GRD, name: '九黎戰士', at: [320, 660], face: 1 }, { k: 'w2', u: U_GRD, name: '九黎戰士', at: [260, 610], face: 1 }],
        beats: (C, m) => [{ fn: () => bStand(m, 'cy', 'b_sz_chiyou_axe', 'ca_down', '蚩尤', 1000, 620, -1, 1.25), wait: 5 }, { until: () => m.C.cy && m.C.cy.u, late: () => 0, wait: 300 },
          { say: L(nar('（蚩尤單膝跪地。盤古斧從他手上滑下來，插在祭壇上。）'), 蚩2('（仰頭大笑，笑到咳嗽）……哈……哈哈……又輸了。'), 蚩2('輸給一輛車、一個旱鬼、一把劍……'), 蚩2('還有你這個，從海那邊來的。'),
            蚩2('（看著蒼真）……你沒有車子，沒有旱鬼。你身後有什麼？'), nar('（蒼真回頭看。' + (xueHere() ? '小雪' : '白丸') + '、夥伴們、李長歌、九黎的戰士、聖母，全都站在後面。）'), 蚩2('（也看見了）……哈。'), 蚩2('一群人啊。'), 蚩2('……我當年，也有一群人。')) },
          { fn: () => flag('sz14_chiyou'), say: L(蚩2('（看著插在地上的斧）把這個送到坑底的，是一個冷冰冰的女人。半張臉是骨頭。'), 蚩2('她說，她的父親要我拿著斧，擋住你們。等你們打不過我，斧就還給她父親。'), 蚩2('她父親要拿這把斧，做什麼？'),
            蒼('開一扇門。無盡深淵的門。'), 蒼('還要一把「鑰匙」。……一個女孩。九黎的聖女。聖母的女兒。'), nar('（蚩尤臉上的笑，一點一點消失了。）'), 蚩2('……九黎的孩子？'), nar('（他慢慢轉頭，看著黎素心。黎素心看著他，眼睛裡什麼都沒有，卻在掉眼淚。）'),
            蚩2('拿我的子孫，去當開門的鑰匙？')) },
          { fn: () => { const n = m.C.cy; if (n && n.u) n.clip = n.u.act.ca_roar; fx(n, 'stomp_wave', 50); G.SC.shake = 12; }, say: L(蚩2('（一拳砸在地上，整個祭壇都在震）——混帳！！'), 蚩2('（大吼，聲音在楓林裡迴盪）開天的斧，是用來把天和地分開的！讓人能站在中間！'), 蚩2('不是用來開那種門的！！')) },
          { fn: () => { const n = m.C.cy; if (n && n.u) n.clip = n.u.act.ca_idle; fx({ x: G.H.x + 90, y: G.H.y, face: 1 }, 'stone_crack', 40); G.SC.shake = 6; },
            say: L(nar('（他抓起盤古斧，往蒼真面前一插。斧刃深深地陷進石頭裡。）'), 蚩2('拿去。'), 蚩2('拿這把斧，去把那扇門關上。把那個孩子帶回來。'), 蒼('……我答應你。'), nar('（蚩尤喘著氣，身體開始變淡——一片一片，化成楓葉。）'),
            蚩2('（轉向黎素心）……聖女。'), 素('……'), 蚩2('妳封了我一輩子。我不恨妳。那是妳的事。'), 蚩2('可是妳忘了很重要的東西。……我從妳的眼睛裡，看得出來。'), 蚩2('去拿回來。'), nar('（黎素心的嘴唇動了一下，說不出話。）'),
            蚩2('（最後看了李長歌一眼）……拿劍的。下次——不，沒有下次了。'), 蚩2('（笑）幾千年的仗，終於打完了。')) },
          { fn: () => { const n = m.C.cy; fx(n, 'leaf_smoke', 60); fx(n, 'blood_burst', 30); bGone(m, 'cy'); const f = F(); f.sz_relic = Object.assign({}, f.sz_relic || {}, { pangu: 'hero' }); G.SAVE.markDirty(); toastItem('盤古斧'); }, wait: 20 },
          { say: L(nar('（蚩尤化成滿天的楓葉。楓葉在空中轉了一圈，落在祭壇上、落在九黎戰士的肩上、落在聖母的頭髮上。）'), nar('（九黎的戰士們，一個接一個，單膝跪下。）'),
            李('（靠著劍站著，看著滿天的楓葉）……仗打完了啊。'), 李('（低聲）……我是不是，也該把什麼東西，還給誰了。')) }],
        done: () => flag('sz14_axe') }),
      fn('SZ35', '蚩尤祭祀地：五件', { near: null, cast: [{ k: 'li', u: U_LI, name: '李長歌', at: [700, 650], face: 1 }],
        beats: C => [{ fn: () => pose(C.li, 'lost'), say: L(X('（數著）軒轅劍、東皇鐘、昊天塔、盤古斧……'), X('還差一樣。'), P('ibaraki', '那個壺老頭……真的走得到崑崙嗎？'), 李('（坐在楓葉堆裡，打開葫蘆——空的）……走得到吧。'),
            李('（看著空葫蘆，很久）……三娘的酒，是什麼味道來著。'), X('（蹲下來，在他旁邊）……甜的。最後有一點辣。你說過，像醉仙湖的風。'), 李('（愣了一下，笑了）……對。像湖上的風。')) },
          { fn: () => pose(C.li, 'idle'), say: L(李('（站起來，把空葫蘆掛回腰上）走吧。去崑崙。'), 李('……趁我還記得路。')) }],
        done: () => { flag('sz14_done'); G.UI.toast('任務更新：崑崙會合' + (F().mo_kogong ? '' : '（壺公還沒有腿——先去墨家機關谷）')); } })] });

  /* ======================= 第十五段　崑崙會合（台詞稿 2026-12-16_0810_SZ_CH15_REUNION_SCRIPT_v1） ======================= */
  /* 壺公＝機關身體（壺公寄身圖）；女媧、伏羲＝光點；五件神器放進八卦用粒子（神器沒有站位圖） */
  const KG = (at, face) => ({ k: 'kg', anim: 'e_sz_jiguan_kogong', clip: 'idle', hk: 0.7, nat: 1, name: '壺公', at, face: face || -1 });
  const kgClip = (m, c) => { const o = m.C.kg; if (o && o.u && o.u.act[c]) o.clip = o.u.act[c]; };
  Q.add({ id: 'sz15', ch: 17, main: true, after: 'sz14', title: '崑崙會合', desc: '五件神器差一件——壺公正自己走去崑崙。', reward: { exp: 4200, gold: 2600 },
    steps: [
      { t: 'fn', map: 'SZ18', text: '崑崙山道：等壺公', run: (q, done) => { if (F().mo_kogong) { G.STORY.later(10, done); return; } G.UI.toast('壺公還沒有腿——先去天京山脈深處的墨家機關谷'); } },
      fn('SZ18', '崑崙山道：爬不上去的壺', { near: 'kg', r: 300, label: '卡在石階上的衛士', cast: [KG([1050, 560], -1), { k: 'li', u: U_LI, name: '李長歌', at: [760, 650], face: 1 }],
        beats: (C, m) => [{ fn: () => kgClip(m, 'wobble'), say: L(nar('（崑崙山道。很長很長的白石階。石階的第三十二階上，一具青銅衛士抬著一隻腳，卡在那裡，一動也不動。）'), 壺('（從衛士頭頂探出白鬍子）……哎喲。'),
            壺('這階梯……誰蓋的……這麼高……'), X('壺公！'), 壺('（慢慢轉頭——整個身體跟著一起轉）喔？是你們！來得正好！'), 壺('（壓低聲音）……幫我推一下。後面。')) },
          { fn: () => { const o = m.C.kg; if (o) { npcGo(o, o.x + 60, o.y - 30); } fx(o, 'drop_dust', 30); }, say: L(nar('（蒼真和李長歌一人一邊，把衛士往上推。衛士的腳終於落在第三十三階上。）'), 壺('好！好！（往前走一步——又卡住）……再推一下。'), nar('（推了十七次。）')) },
          { fn: () => { kgClip(m, 'idle'); }, say: L(壺('（終於站在石階頂上，喘氣——雖然機關身體不用喘氣）……到了。走到了。'), 壺('自己走到的。'), 李('（擦汗）……你確定是自己走的？'), 壺('（理直氣壯）腳是我的，你們只是幫忙推。')) },
          { say: L(() => team().includes('ibaraki') ? [nar('（茨木抱著手臂，看著壺公。）'), 李('（伸出兩根手指）兩壺。'), say(K.PN.ibaraki, '（扭過頭）……我輸了。'), say(K.PN.ibaraki, '（小聲）……壺老頭。之前說你想害人，是我說錯了。'),
              壺('（愣了一下，然後大笑，笑到機關身體的膝蓋喀啦喀啦響）哈哈哈！說錯的人敢認錯，比沒說錯的人難得！'), 壺('（拍拍胸口的爐柵）你欠他的那兩壺，我替你出一壺。我壺裡多的是。'), say(K.PN.ibaraki, '……你壺裡裝的是妖。'), 壺('也有酒。很多年前收進來的。（眨眼）')]
            : [李('（伸出兩根手指）兩壺。'), say('shiro', '茨木那傢伙不在……算他欠著。')]) }],
        done: () => flag('sz15_pot') }),
      fn('SZ19', '崑崙深處：老相識', { near: null, cast: GODS().concat([KG([700, 600], 1), { k: 'li', u: U_LI, name: '李長歌', at: [560, 650], face: 1 }]),
        beats: (C, m) => [{ fn: () => kgClip(m, 'walk'), say: L(羲('（看著搖搖晃晃走進殿裡的青銅衛士，愣住）……'), 羲('……這是什麼？'), 壺('（從頭頂探出白鬍子）伏羲。你老了。'), 羲('（沉默很久）……壺。'), 羲('你怎麼……穿著這個？')) },
          { fn: () => { kgClip(m, 'wobble'); G.SC.shake = 3; }, say: L(壺('好看吧？墨家的小姑娘做的。（轉了一圈，撞到柱子）……還在習慣。'), nar('（女媧摀住嘴，肩膀在抖——在笑。）'), 媧('……你一點都沒變。'), 壺('妳也是。還是那麼愛笑。'),
            壺('（看著女媧，聲音小了一點）……兩個都還在。好。好。')) },
          { fn: () => kgClip(m, 'idle'), say: L(羲('（在殿中央的八卦上，畫出五個點）放上來吧。'), nar('（蒼真把東皇鐘、昊天塔、盤古斧放在三個點上。李長歌把軒轅劍橫放在第四個點。壺公打開胸口的爐柵，捧出一個小小的青銅壺，放在第五個點。）')) },
          { fn: () => { const c = [840, 640]; for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; fx({ x: c[0] + Math.cos(a) * 110, y: c[1] + Math.sin(a) * 40, face: 1 }, 'holy_glint', 60); } fx({ x: c[0], y: c[1], face: 1 }, 'holy_burst', 60); }, wait: 30 },
          { say: L(nar('（五件神器同時亮了起來。鐘響了一聲，塔上的七顆鈴跟著響，劍身的日月星辰在轉，斧刃的星光細縫一閃一閃，壺口吐出一縷白霧。）'), P('hayate', '……殿裡的風，變了。五道風，繞著同一個點轉。'), X('它們……在說話。'),
            羲('上古的神器，彼此聽得到彼此。很久沒有五件聚在一起了。'), nar('（女媧飄到盤古斧前面。她伸出手，很慢地，碰了一下斧柄。）'), 媧('……'), 媧('（聲音很輕）哥哥。'), nar('（殿裡安靜了。）'),
            媧('上古諸神之戰的最後，他拿著這把斧，把天撐上去，把地壓下來。'), 媧('然後他的身體，變成了山、變成了河、變成了風和雲。'), 媧('我們在這裡等。等他的血，再回來一次。'), 媧('（看著斧刃上的星光）……它還記得你。'),
            nar('（伏羲站在她身後，沒有說話，只是把手放在她肩上。）')) }],
        done: () => { flag('sz15_five'); const f = F(); f.sz_relic = Object.assign({}, f.sz_relic || {}, { xuanyuan: 'hero', donghuang: 'hero', haotian: 'hero', pangu: 'hero', lianyao: 'hero' }); G.SAVE.markDirty(); } }),
      fn('SZ19', '崑崙深處：原來妳還在', { near: null, cast: GODS().concat([{ k: 'li', u: U_LI, name: '李長歌', at: [560, 650], face: 1 }]),
        beats: () => [{ say: L(蒼('長白山的天池底下，有一個女仙。用冰壓著山底下的火。'), 蒼('她說她在那裡很久了，久到忘了自己原本是什麼。'), X('她被封在冰裡。我碰到冰的時候……冰裡面有顏色。紅的、黃的、青的、白的、黑的。'),
            nar('（女媧轉過身，愣住了。）'), 媧('……五種顏色？'), X('嗯。'), nar('（女媧往後退了一步，扶住柱子。）'), 羲('女媧？'), 媧('（聲音在發抖）……天裂開的那一年，我煉了五色石去補。'), 媧('補完了，剩下一塊。最後一塊。'),
            媧('我捨不得丟。就把它放在北邊最高的那座山頂上，想說……讓它看看天，看看我們補好的天。'), 媧('（摀住臉）然後我就忘了。幾千年，我一次都沒有回去看過它。'), 媧('它就一直在那裡。替我看著天。替我壓著山底下的火。'), 媧('……原來妳還在。'),
            X('她說……她曾經被拿去換過什麼，換完了，就在那裡了。'), 媧('（點頭，眼淚掉下來）……是我。是我把她換成一塊石頭的。'), 媧('她什麼都不記得了，還是替我守著。'), 蒼('她說，下次來的時候，想看看壺穿上身體是什麼樣子。'),
            媧('（擦掉眼淚，笑了一下）……那我也想去看。'), 媧('等這一切結束。我要親自去長白山。告訴她，她原本是什麼。')) }],
        done: () => flag('sz15_linghan') }),
      fn('SZ19', '崑崙深處：兩個陣', { near: null, cast: GODS().concat([KG([700, 600], 1), { k: 'li', u: U_LI, name: '李長歌', at: [560, 650], face: 1 }]),
        beats: (C, m) => [{ fn: () => kgClip(m, 'sit'), say: L(羲('（看著八卦上的五件神器）那個黑影拿走了五件：鼎、印、鏡、石、琴。'), 羲('古書上，這五件擺在一起，叫「失卻之陣」。'), 羲('它能讓時間倒回去。倒回到——'), 媧('倒回到門還沒關上的時候。'),
            羲('……嗯。上古諸神之戰的最後，我們用另外五件，把那扇門關上了。'), 羲('（指著八卦上的五件）劍、鐘、塔、斧、壺。這五件，叫「虛空之陣」。'), 羲('它能通往天上。也能把天上的東西，壓回地底下。'),
            壺('（坐在一邊，敲著機關膝蓋）……說簡單點。'), 壺('他那五件，開門。我們這五件，關門。'), X('……那個黑影，帶著黎鳶去了哪裡？'), 羲('高原。一個月前，高原上的封印被打開了。'), 羲('無盡深淵的門，就在那片高原的底下。'),
            媧('（站起來）我們跟你們去。'), 媧('上古那一戰，有很多事情，我們沒有說完。……到了高原，我會全部說給你們聽。'), 媧('（看著五件神器，聲音低下來）包括，用這五件的人，要付出什麼。'),
            壺('（低聲，只有蒼真聽得到）……我跟你說過的。拿走的人，總有一天要還。'), nar('（李長歌靠在柱子上，看著橫放在八卦上的軒轅劍，很久沒有說話。）')) }],
        done: () => { flag('sz15_vow'); G.UI.toast('任務更新：高原'); } }),
      fn('SZ19', '崑崙深處・夜：劍在拿走什麼', { near: null, cast: [standIn('fx', 'fuxi', '伏羲', [1000, 560], -1), { k: 'li', u: U_LI, name: '李長歌', at: [880, 580], face: 1 }],
        beats: C => [{ fn: () => pose(C.li, 'drink'), say: L(nar('（殿外的雲海。月亮很亮。李長歌坐在欄杆上，手裡拿著空的葫蘆。蒼真在遠處，聽得到他們說話。）'), 羲('（走到他身邊）……軒轅的劍，在你手上多久了？'), 李('不記得了。（笑）很多事都不記得了。'),
            羲('你知道它在拿走你什麼嗎？'), 李('……記憶吧。'), 李('揮一次，就少一點。一開始是昨天吃了什麼。後來是客棧老闆娘的名字。今天……（停了一下）今天我想不起來，我為什麼開始喝酒。'),
            羲('那把劍，原本的主人，每揮一劍，都比上一劍更狠。因為他心裡有一個非贏不可的人。'), 羲('你呢？你揮劍的時候，心裡有誰？'), 李('（看著雲海，很久）……有一個人。'), 李('我每天點兩碗酒，一碗給他。……可是我已經想不起來，他是誰了。'),
            羲('……'), 羲('到了高原，五件神器要一起用。一起用的時候，劍要的，不是一點點了。'), 李('（把空葫蘆掛回腰上，站起來）……那就讓它拿吧。'), 李('反正我都快忘光了。……剩下的，就當作酒錢。')) }],
        done: () => flag('sz15_li') })] });

  /* ======================= 萬人大陣（台詞稿 2026-12-16_0820_SZ_WANREN_SCRIPT_v1） ======================= */
  /* 「一個月」之後開放，第十七段香格里拉前要完成。魍魎沒有圖 → 地下宮殿的夔、敖因代替；昭寧提燈照混沌的機制先不做（照平常的頭目戰） */
  const 門2 = t => say('sz_gate_officer', t), U_PEI = 'n_sz_pei_wenzheng';
  /* 陣眼：石柱被打時陣紋召出妖怪；打完一波，柱子碎 */
  const eyeStep = (k, x, text, n) => ({ t: 'fn', map: 'SZ43', text, run: (q, done) => { Promise.resolve(G.ASSET.enemies(['sz_wangliang', 'sz_aoyin'])).then(() => { if (SC.id !== 'SZ43') return; const es = [];
      for (let i = 0; i < n; i++) { const e = G.spawnOni(x + (i - (n - 1) / 2) * 120, 640, 20, lvUp(1), i % 2 ? 'sz_aoyin' : 'sz_wangliang');   /* r3.772.0：魍魎正式圖 */ if (e) { e.qid = '_ck'; es.push(e); fx(e, 'dark_wave', 30); } }
      const w = () => { if (SC.id !== 'SZ43') return; if (es.every(e => e.st === 'dead' || e.hp <= 0)) { F()[k] = 1; G.SAVE.markDirty(); G.STORY.later(50, () => { G.E = G.E.filter(o => !es.includes(o)); }); fx({ x, y: 520, face: 1 }, 'stone_crack', 50); G.SC.shake = 6; G.STORY.later(40, done); return; } G.STORY.later(15, w); }; G.STORY.later(30, w); }); } });
  Q.add({ id: 'wr', ch: 17, main: false, after: 'szm', title: '萬人大陣', desc: '昭寧公主寫了三封信：天京的人睡著了，叫不醒。', reward: { exp: 4600, gold: 3000 },
    steps: [
      fn('SZ44', '天京・夜：醒著的人', { near: null, cast: [{ k: 'go', u: 'n_sz_gate_officer', name: '守門官', at: [600, 600], face: 1 }, { k: 'zn', u: U_ZN, name: '昭寧公主', from: [1200, 600], at: [860, 620], face: -1 }, { k: 'li', u: U_LI, name: '李長歌', at: [460, 660], face: 1 }],
        beats: C => [{ say: L(nar('（天京。深夜。街上沒有人。燈籠熄了一半。屋簷上，飄著一層很淡很淡的紫色薄霧。）'), nar('（城門下，守門官站著——眼睛閉著，呼吸很慢。站著睡著了。）'), X('（伸手在他眼前晃了晃）……叫不醒。'),
            P('hayate', '風……往下吹。往地面下面吹。'), nar('（城門裡面，一盞燈慢慢靠近。提燈的人穿著灰色斗篷，手裡握著一把出鞘的短劍。）'), 昭('……誰？'), 昭('（燈舉高，看清楚）……蒼真！'),
            昭('（短劍噹的一聲掉在地上，她衝過來抓住蒼真的袖子）你們終於來了！我、我寫了三封信——'), 昭('（深吸一口氣，站直，努力恢復公主的樣子）……失禮了。'),
            昭('（聲音還是在抖）一個月前，城裡開始有人睡著，叫不醒。一開始是老人和小孩。後來是官兵、大夫、宮裡的人。'), 昭('七天前，老師也睡著了。'), 昭('三天前……整座城，只剩我一個醒著。'), 李('妳一個人守了三天？'),
            昭('（點頭）每天晚上，把城門關好。去看老師、看宮裡的人有沒有呼吸。……白天睡一點點，在城門口睡。'), X('妳為什麼沒有睡著？'), 昭('（從衣領裡拉出一塊青綠色的玉，上面刻著一條小小的龍）……我想，是因為這個。'),
            昭('皇家的傳家玉。老師說，很久以前，是從地下宮殿那方印的底座上切下來的。'), 昭('那方印，是龍族的寶物。印……被偷走以後，這塊玉，就一直在發燙。')) }],
        done: () => flag('wr_night') }),
      fn('SZ44', '天京・夜：往下流的氣', { near: null, cast: [{ k: 'zn', u: U_ZN, name: '昭寧公主', at: [860, 620], face: -1 }, { k: 'od', u: 'n_sz_folk_villageelder', name: '睡著的老人', at: [980, 640], face: -1 }, { k: 'li', u: U_LI, name: '李長歌', at: [600, 660], face: 1 }],
        beats: C => [{ say: L(昭('我一個人查了三天。'), 昭('你們看——（蹲在一個睡著的老人旁邊，把燈放低）'), nar('（老人呼出來的氣，是淡紫色的。氣慢慢往下飄，飄進路邊的排水溝裡。）'), 昭('每一個人都是這樣。整座城的氣，都往地底下流。'),
            昭('（攤開一張很舊的地圖）書庫裡找到的。天京地底下的水道。建城的時候就挖了，後來沒人下去過。'), 昭('（指著地圖上三個圈）我在這三個地方，聞到很重的味道。……可是我一個人，不敢下去。'),
            P('hayate', '（看著地圖）……第一次來天京的時候，我就說過。有人在這座城底下畫了什麼東西。'), 蒼('下去吧。'), 昭('（拿起燈）我跟你們去。'), X('公主——'), 昭('地圖我最熟。路我帶。（握緊短劍）……打架的事，交給你們。')) }],
        done: () => { flag('wr_clue'); delete SC.lock.east; } }),
      fn('SZ43', '天京地底：第一處陣眼', { near: null, cast: [{ k: 'zn', u: U_ZN, name: '昭寧公主', at: [200, 640], face: 1 }, { k: 'li', u: U_LI, name: '李長歌', at: [150, 680], face: 1 }],
        beats: (C, m) => [{ say: L(nar('（磚砌的拱頂，一層一層往下。地上淌著淺淺的水，水面上漂著紫色的光。）'), 昭('（看著地圖）往左……第二個岔路再往右。'),
            nar('（一個圓形的空間。地上刻著一圈一圈的紫色陣紋，中央一根石柱，柱上刻滿了看不懂的符。整座城流下來的紫氣，從四面八方的水道匯進來，被石柱吸進去。）'),
            P('enno', '……好大的陣。這不是一個人一個晚上畫得出來的。'), X('是一個月前……地震那天晚上。')) }, allyFight(m, 'li', U_LI, '李長歌')] }),
      eyeStep('sz_eye1', 352, '天京地底：打碎第一根陣眼石柱', 4),
      fn('SZ43', '天京地底：笑著的嘴', { near: null, cast: [{ k: 'zn', u: U_ZN, name: '昭寧公主', at: [560, 640], face: 1 }],
        beats: () => [{ say: L(nar('（石柱碎開。紫色的光暗了三分之一。）'), 昭('（看著上面）……我聽到了！上面有人在咳嗽！'), nar('（第二處陣眼。同樣的陣。石柱上，多了一個刻痕——一個笑著的嘴的形狀。）'),
            李('（看著那個刻痕）……畫這個陣的人，心情很好啊。'), P('kuzuha', '屠剛說的那個人。一直在笑的那個。')) }] }),
      eyeStep('sz_eye2', 844, '天京地底：打碎第二根陣眼石柱', 5),
      fn('SZ43', '天京地底：最深處的陣', { near: null, cast: [{ k: 'zn', u: U_ZN, name: '昭寧公主', at: [1000, 640], face: 1 }],
        beats: C => [{ say: L(nar('（最深處。最大的陣。石柱前蹲著一團東西——像一隻沒有頭、沒有臉的大狗，身上有六隻腳、四片翅膀，整團都是模糊的。）'), P('kuzuha', '混沌……！四凶之一。沒有臉、沒有七竅。牠不分好人壞人——只會撞向最靠近的東西。'),
            nar('（昭寧往後退了一步，燈在抖。）'), 蒼('躲在柱子後面。'), 昭('（搖頭，把燈舉得更高）……你們看不清楚的話，我替你們照。')) }] }),
      bossStep('SZ43', 'sz_hundun', '天京地底：打倒混沌', [1331, 640]),
      fn('SZ43', '天京地底：紫光熄了', { near: null, cast: [{ k: 'zn', u: U_ZN, name: '昭寧公主', at: [1100, 640], face: 1 }],
        beats: () => [{ fn: () => { allyDrop('li'); F().sz_eye3 = 1; G.SAVE.markDirty(); fx({ x: 1331, y: 520, face: 1 }, 'stone_crack', 50); }, say: L(nar('（混沌散成一團灰霧，被吸回陣裡——然後石柱碎了。）'), nar('（所有的紫光，一起熄滅。）')) }],
        done: () => { flag('wr_eyes'); flag('wr_dawn'); if (G.SZM_EXITS) G.SZM_EXITS(); goMap('SZ05', [700, 640]); } }),
      fn('SZ05', '天京城內・清晨：天亮', { near: null, cast: [{ k: 'zn', u: U_ZN, name: '昭寧公主', at: [760, 630], face: 1 }, { k: 'go', u: 'n_sz_gate_officer', name: '守門官', at: [520, 600], face: 1 }, { k: 'cl', u: 'n_sz_clerk', name: '書吏', at: [1000, 620], face: -1 },
          { k: 'pw', u: U_PEI, name: '裴文正', from: [1500, 600], at: [880, 630], face: -1 }, { k: 'li', u: U_LI, name: '李長歌', at: [620, 660], face: 1 }],
        beats: C => [{ say: L(nar('（從地底爬上來，天已經亮了。）'), nar('（城裡，一扇窗戶打開。然後是第二扇、第三扇。街上有人打了一個大大的哈欠。）'), 門2('（揉眼睛）……我怎麼站著睡著了？……公、公主？！'),
            吏('（從城門的台階上跳起來，竹簡掉了一地）小、小姐！您又一個人跑出——'), 吏('……咦？天亮了？我睡了多久？'), 裴('（從宮門的方向跑過來，衣服都沒穿好）公主！'), 裴('（停在昭寧面前，喘氣）……我睡著之前，最後看到的是您在我床邊。'),
            裴('（看著她眼睛下面的黑眼圈，看著她握著短劍的手）……公主。您……沒睡？'), nar('（昭寧張嘴，想說什麼——身體一歪，靠在蒼真身上，睡著了。）'), nar('（裴文正愣住，然後慢慢地，對著睡著的公主，深深行了一個禮。）'),
            李('（把自己的外袍蓋在她身上）……三天沒睡。讓她睡吧。')) }] }),
      ...[true, false].map(withFx => cfn(() => !!F().sz15_vow === withFx, 'SZ05', '天京宮中：門縫', { near: null,
        cast: [{ k: 'pw', u: U_PEI, name: '裴文正', at: [880, 620], face: -1 }, { k: 'li', u: U_LI, name: '李長歌', at: [620, 650], face: 1 }].concat(withFx ? [standIn('fx', 'fuxi', '伏羲', [1020, 560], -1)] : []),
        beats: () => { const S = withFx ? 羲 : (t => X(t)()); return [{ say: L(裴('那個陣……是做什麼的？'), () => [S('吸氣。一整座城的人的氣。'), S('一個人的氣很少。一萬個人、十萬個人的氣，加起來，就能把一扇很重的門，撐開一條縫。'), X('……無盡深淵的門。')(),
            S('崆峒印被偷的那一晚，畫陣的人順手做了這件事。一邊拿印，一邊在這座城底下畫陣。'), S('一個月，就把高原上的封印撐開了。'), 李('現在陣破了呢？'), S('門縫撐不了那麼大了。……門後面的東西，要出來，會比他想的慢。')],
            裴('（握緊拳頭）天京……被拿去當成撬門的木棍。'), 裴('（轉向蒼真，深深一拜）……謝謝你們。替這座城，替公主。')) }]; },
        done: () => flag('wr_truth') })),
      fn('SZ05', '天京宮中・午後：昭寧', { near: null, cast: [{ k: 'zn', u: U_ZN, name: '昭寧公主', at: [760, 630], face: 1 }, { k: 'pw', u: U_PEI, name: '裴文正', at: [900, 620], face: -1 }, { k: 'li', u: U_LI, name: '李長歌', at: [600, 650], face: 1 }],
        beats: () => [{ say: L(昭('（醒來，頭髮亂的，披著李長歌的外袍）……我睡了多久？'), 裴('一天一夜。'), 昭('（臉紅）……丟臉。'),
            () => F().sz_tugang === 'kill' ? [昭('我派去拒馬關的官兵寫信回來了。說你們在荒漠打贏了。……我很高興，天京的兵，幫得上忙。')]
              : [昭('我去黑虎寨看過屠剛了。在大陣之前。'), 昭('我問他，為什麼要把人關進籠子。他說，他不記得了，可是他記得那些人的臉。'), 昭('他說要用一輩子去還。……我不知道該不該原諒他。可是，我相信他會去還。')],
            昭('蒼真。你們要去打的那一仗——在哪裡？'), 蒼('高原。然後……更遠的地方。'), 昭('（站起來，把外袍還給李長歌，挺直背）那一天到了，告訴我。'), 昭('天京的兵，會去。我也會去。'), 裴('公主——'),
            昭('老師。這座城差點全部睡著，是一群從海那邊來的人把它叫醒的。'), 昭('天京不能只會在城裡開會。'), 裴('（看著她，很久，嘆氣，然後笑了）……是。那臣陪您去。'),
            昭('還有一件事。（攤開一張宮裡的圖）皇城北邊，有一座很老的塔。叫「鎮妖塔」。'), 昭('裡面關著很久很久以前被降伏的妖物。'), 昭('大陣吸氣的時候，塔的封印……裂了。'),
            裴('守塔的人說，塔裡每天晚上都有聲音。不是原本關在裡面的東西——是你們打倒過的那些。'), 裴('山賊頭、守護巨獸、九個頭的蛇……它們的「影子」，在塔裡醒過來了。'), 昭('我想請你們，把它們一層一層壓回去。'),
            昭('（小聲）……塔裡的影子，好像會越來越多。你們打倒一個，就會多一層。'), 李('（笑）那以後還有得忙了。')) }],
        done: () => { flag('wr_done'); flag('sz_princess'); if (SC.id === 'SZ05') delete SC.lock.east; G.UI.toast('鎮妖塔開放：天京城內往東'); } })] });

  /* ======================= 第十六段　青藏高原（台詞稿 2026-12-16_0830_SZ_CH16_PLATEAU_SCRIPT_v1） ======================= */
  /* 洛基＝深淵終局版（b_sz_ab_loki：merge 合體動作、半身像 gd_loki_abyss）；黎鳶從這段起用黎鳶的正式圖（n_sz_liyuan：被鎖、醒來、頭痛動作） */
  (function ids5() { const ID = G.ID; if (!ID || !ID.CH) return setTimeout(ids5, 60); ID.CH.sz_loki_abyss = { id: 'sz_loki_abyss', n: '洛基', bust: 'gd_loki_abyss', names: [] }; ID.CH.sz_fenrir_abyss = { id: 'sz_fenrir_abyss', n: '芬里爾', bust: 'gd_fenrir_abyss', names: [] }; })();
  const 基 = t => say('sz_loki_abyss', t), 黎 = t => say('黎鳶', t), 芬 = t => say('sz_fenrir_abyss', t), U_LY = 'n_sz_liyuan', trustLuo = () => F().sz_trust === 1;
  const NORNS = (x) => [{ k: 'ur', who: '兀兒德', at: [x, 600] }, { k: 've', who: '薇兒丹蒂', at: [x + 120, 580] }, { k: 'sk', who: '詩蔻蒂', at: [x + 240, 600] }, { k: 'as', who: '阿斯蒙德', at: [x - 140, 630] }];
  const LIa = at => ({ k: 'li', u: U_LI, name: '李長歌', at, face: 1 });
  Q.add({ id: 'sz16', ch: 17, main: true, after: 'sz15', title: '青藏高原', desc: '那個黑影帶著黎鳶，往西邊很高很冷的地方去了。', reward: { exp: 7000, gold: 4200 },
    steps: [
      fn('SZ36', '青藏高原：圍攻', { near: null, cast: NORNS(1060).concat([{ k: 'lu', u: U_LUO, name: '洛千機', at: [1180, 660], face: -1 }, LIa([620, 660]), standIn('nw', 'nuwa', '女媧', [480, 600], 1), standIn('fx', 'fuxi', '伏羲', [400, 620], 1)]),
        beats: C => [{ fn: () => pose(C.lu, 'down'), say: L(nar('（高原。天很近，雲很低。風裡有雪，也有雷。）'), nar('（遠處，金光和槍光撞在一起。）'),
            nar('（三個女神圍成一個三角。中間，一個紅頭髮的槍客單膝跪在雪地裡，槍撐著地，喘著氣。一個穿紅鎧甲的戰士擋在三女神前面，劍指著他。）'), X('……洛千機？！'),
            洛('（抬頭，嘴角在流血，看到蒼真——笑了）……喲。好久不見。'), 洛('你們來得正好……幫個忙。'), 洛('這三個姊姊，從昨天追我到現在。'), 阿斯('（劍沒有放下）蒼真。不要過來。'), 蒼('阿斯蒙德……？'),
            洛('我在寶庫被打進霧裡以後，一路追著那個黑影。追到這裡——黎鳶就在前面的封印地。'), 洛('（咳嗽）我差一點就救出她了。結果這三個姊姊一來，不分青紅皂白就打。'), nar('（李長歌手按在劍柄上，看看洛千機，又看看三女神。）'),
            薇('（看著蒼真）……你此刻，在猶豫。'), 薇('很好。猶豫，代表你還記得我們說過的話。'), nar('（蒼真想起世界樹下兀兒德的話：「如果在路上看到一個拿著長槍、笑得很好看的人——別太快相信他。也別太快恨他。」）'),
            兀('（往前一步，手上捧著一卷線）東方的孩子。讓我給你看一樣東西。看完了，你再決定要幫誰。')) }],
        done: () => flag('sz16_siege') }),
      fn('SZ36', '青藏高原：兩半', { near: null, cast: NORNS(1060).concat([{ k: 'lu', u: U_LUO, name: '洛千機', at: [1180, 660], face: -1 }, LIa([620, 660])]),
        beats: (C, m) => [{ fn: () => pose(C.lu, 'idle'), say: L(nar('（兀兒德把線攤開。線的末端，分成一暗一亮兩股——世界樹下看過的那一條。）'), 兀('這是洛基的線。暗的那一股，一直在動，往很深的地方去。'),
            兀('（指著亮的那一股）這一股……一路跟著你們。官道、山寨、雪山、林子、崑崙。'), 兀('（抬頭看著洛千機）……停在這裡。'), 洛('（笑容沒有變）……姊姊，妳在說什麼？'), 詩('（眼上的薄紗輕輕晃）……你的影子。')) },
          { fn: () => { const n = { anim: SI.shadow.anim, hk: SI.shadow.hk, nat: SI.shadow.nat, name: '黑影', x: C.lu.x + 70, y: C.lu.y - 4, face: -1, szShadow: 1, noName: 1 }; G.NPC.push(n); m.C.sh = n; (m.sts = m.sts || []).push(n);
              Promise.resolve(G.ANIM.load(SI.shadow.anim)).then(u => { if (u && u.act) { n.u = u; n.clip = u.act[SI.shadow.clip]; } }); fx(n, 'dark_wave', 40); }, wait: 10 }, { until: () => m.C.sh && m.C.sh.u, late: () => 0, wait: 300 },
          { say: L(nar('（所有人低頭。洛千機腳下的影子，在雪地上——慢慢站了起來。黑色的人影。沒有臉。一雙金綠色的眼睛。）'), X('……寶庫的黑影！'), 影('（站在洛千機背後，彎下腰，在他耳邊說話。聲音跟洛千機一模一樣）……玩夠了吧？'),
            nar('（洛千機的笑容停住了。）'), 影('該回來了。'), 洛('（閉上眼睛，很久）……嗯。'), 蒼('洛千機——！')) },
          { fn: () => { const s = m.C.sh; if (s) { npcGo(s, C.lu.x + 6, C.lu.y); } pose(C.lu, 'unmask'); }, wait: 30 },
          { fn: () => { bGone(m, 'sh'); fx(C.lu, 'dark_wave', 50); }, say: L(nar('（黑影往前一步，走進洛千機的身體裡。）'), nar('（紅色的頭髮，從髮根開始，一點一點變成紅金色。笑容還在，可是眼睛裡的溫度，一點一點冷掉。）'),
            () => trustLuo() ? [洛('（最後一刻，眼睛還有一半是原本的顏色，看著蒼真）……蒼真。'), 洛('你信我的那一部分……'), 洛('不是假的。'), nar('（然後那一半，也冷了。）')]
              : [洛('（最後一刻，看著蒼真，笑了一下）……你一直都沒信過我。'), 洛('……這樣比較好。'), nar('（然後那一半，也冷了。）')]) },
          { fn: () => { const lu = C.lu; const x = lu.x, y = lu.y; AMB().remove(lu); delete m.C.lu; bStand(m, 'lk', 'b_sz_ab_loki', 'al_merge', '洛基', x, y, -1, 1.0); fx({ x, y, face: -1 }, 'fire_burst', 40); }, wait: 10 },
          { until: () => m.C.lk && m.C.lk.u, late: () => 0, wait: 300 }, { wait: 50 },
          { fn: () => { const n = m.C.lk; if (n && n.u) n.clip = n.u.act.al_idle; }, say: L(nar('（站在雪地裡的，已經不是洛千機。）'), 基('（伸了一個很長的懶腰，脖子喀啦響了一聲）……啊。好久沒有完整了。'),
            基('（看著自己的手，又看著蒼真）嗨。又見面了，人間的劍士。'), 基('你上次在世界樹頂，把我打進樹根的時候——想過會在這裡見到我嗎？'), P('ibaraki', '……混帳。'), P('kuzuha', '（摀著嘴，說不出話）'),
            李('（劍已經拔出來了，聲音很平）……一路上，你是在演戲？'), 基('（歪頭想了一下）……一半一半吧。'), 基('切下來的那一半，是真的覺得你們很有趣。真的會替那個小姑娘扛布包，真的會為了她掉進坑裡。'),
            基('（笑）可惜，那一半做的事，最後都是在替這一半鋪路。')) }],
        done: () => flag('sz16_merge') }),
      fn('SZ36', '青藏高原：結局由我來寫', { near: null, cast: NORNS(1060).concat([LIa([620, 660]), standIn('nw', 'nuwa', '女媧', [480, 600], 1), standIn('fx', 'fuxi', '伏羲', [400, 620], 1)]),
        beats: (C, m) => [{ fn: () => bStand(m, 'lk', 'b_sz_ab_loki', 'al_idle', '洛基', 1180, 660, -1, 1.0), wait: 5 }, { until: () => m.C.lk && m.C.lk.u, late: () => 0, wait: 300 },
          { say: L(X('你為什麼要做這些……拿走神器、抓走黎鳶、讓整座天京睡著——'), 基('為什麼？（張開雙手）報仇啊。'), 基('眾神綁住我的孩子。把我綁在石頭上，讓毒蛇的毒液滴在我臉上。諸神黃昏之後，又用樹根把我拖進地底。'),
            基('我在地底下，讀到了一件有趣的事——很久以前，你們這些神，一起打過一場仗。把一群更老的東西，關進了最深的地方。'), 基('（看著女媧伏羲）……你們很清楚吧？'), 基('把門打開，讓那些老東西出來。讓所有的神，再死一次。'), 基('很公平吧？')) },
          { say: L(詩('（往前一步，摘下眼上的薄紗。淡金色的眼睛，直直看著他）……說謊。'), nar('（洛基的笑容僵了一下。）'), 詩('我看得到。你在說「報仇」的時候，你的線一點都沒有動。'), 詩('讓你的線動起來的，是別的東西。'), 基('……'), 詩('說出來。'),
            nar('（洛基很久沒有說話。風把他的頭髮吹亂。）'), 基('……妳們。'), 基('妳們三個，在泉水邊織線。每一個人的結局，都在妳們手上。'), 基('我的那一條——（聲音低下來）我偷看過。'),
            基('結局是，我永遠被綁在地底。一次、兩次、一百次。不管我怎麼逃，最後都會被綁回去。'), 基('那是妳們織好的。'), 兀('……是過去織好的。'), 基('那就把過去燒掉。'),
            基('（抬頭，眼睛裡第一次沒有笑）把織布機燒掉。把線燒掉。把妳們三個也燒掉。'), 基('門後面那些老東西出來，九個國度、神州、奧林匹斯，全部重來一次。重來的世界裡，沒有人織我的線。'), 基('（輕聲）……這一次，結局由我來寫。'),
            薇('（閉上眼睛）……此刻，你很害怕。'), 基('（大笑）怕？我嗎？'), 基('（笑聲停住）……隨便妳們怎麼說吧。')) },
          { fn: () => { G.SC.shake = 10; const n = m.C.lk; for (let i = 0; i < 5; i++) fx({ x: n.x + Math.cos(i * 1.256) * 70, y: n.y - 60 + Math.sin(i * 1.256) * 30, face: 1 }, 'dark_wave', 50); }, say: L(nar('（洛基打了一個響指。地面裂開，高原封印地的方向傳來一聲狼嚎。）'),
            基('我的孩子在等你們。牠很想你們。'), nar('（他轉身，影子裡浮出五件神器——鼎、印、鏡、石、琴——繞著他轉。）'), 基('門前見。')) },
          { fn: () => { fx(m.C.lk, 'leaf_smoke', 50); bGone(m, 'lk'); }, say: L(nar('（洛基消失在雪裡。）')) }],
        done: () => flag('sz16_loki') }),
      fn('SZ37', '高原封印地：被鎖住的女孩', { near: null, cast: NORNS(1100).concat([{ k: 'ly', u: U_LY, name: '黎鳶', at: [836, 520], face: 1 }, LIa([560, 660])]),
        beats: (C, m) => [{ fn: () => pose(C.ly, 'captured'), say: L(nar('（高原的最高處。一圈巨大的石柱，中間一塊黑色的封印石。封印石上裂開一道很深的縫，縫裡冒出紫黑色的光。）'), nar('（封印石上，用黑色的鎖鏈鎖著一個女孩。手腕上有很多道細細的傷口。）'),
            X('黎鳶——！'), 黎('（抬起頭，臉色白得像紙，看到他們，眼淚一下子掉出來）……蒼真……小雪……'), 黎('你們……真的來了……')) },
          { fn: () => bStand(m, 'fr', 'b_sz_ab_fenrir', 'af_idle', '芬里爾', 1000, 600, -1, 1.6), wait: 5 }, { until: () => m.C.fr && m.C.fr.u, late: () => 0, wait: 300 },
          { say: L(nar('（封印石後面，一頭比山還大的黑狼站起來。身上的毛裡，有紫黑色的裂縫在發光。斷掉的魔繩，掛在牠的脖子上。）'), 芬('（低頭，看著蒼真）……又是你。'), 芬('拿繩子的騙子沒有來。來的是你。'), 芬('父親說，咬碎你們，我就永遠不用再被綁。'),
            阿斯('（拔劍，站到蒼真旁邊）上一次，我在世界樹頂沒趕上。'), 詩('（握住阿斯蒙德的手，然後放開）……這一次，我們都在。'), 媧('（雙手捧光）伏羲。'), 羲('嗯。（舉起矩尺）')) },
          { fn: () => bGone(m, 'fr'), wait: 2 }, allyFight(m, 'li', U_LI, '李長歌')] }),
      bossStep('SZ37', 'sz_ab_fenrir', '高原封印地：打倒強化芬里爾', [1000, 620]),
      fn('SZ37', '高原封印地：狼也知道', { near: null, cast: NORNS(1100).concat([{ k: 'ly', u: U_LY, name: '黎鳶', at: [836, 520], face: 1 }, LIa([620, 660]), standIn('nw', 'nuwa', '女媧', [700, 600], 1), standIn('fx', 'fuxi', '伏羲', [600, 590], 1)]),
        beats: (C, m) => [{ fn: () => { allyDrop('li'); pose(C.ly, 'captured'); bStand(m, 'fr', 'b_sz_ab_fenrir', 'af_idle', '芬里爾', 1000, 620, -1, 1.6); }, wait: 5 }, { until: () => m.C.fr && m.C.fr.u, late: () => 0, wait: 300 },
          { fn: () => { const n = m.C.fr; if (n && n.u) n.clip = n.u.act.af_idle_r || n.clip; }, say: L(nar('（芬里爾倒在封印石前。紫黑色的裂縫從牠身上褪去。）'), 芬('（喘氣，看著天空）……父親說……咬碎你們……就不用再被綁……'), 芬('……可是……他自己……也一直被綁著啊……')) },
          { fn: () => { fx(m.C.fr, 'dark_wave', 60); bGone(m, 'fr'); }, say: L(nar('（芬里爾閉上眼睛，化成一團黑霧，被風吹回裂縫裡。）'), 詩('（看著裂縫，很輕地說）……狼也知道。')) },
          { fn: () => { fx(C.ly, 'stone_crack', 40); fx(C.ly, 'holy_glint', 40); pose(C.ly, 'awaken'); }, say: L(nar('（蒼真用盤古斧劈開鎖鏈。黎鳶倒下來，' + (xueHere() ? '小雪' : '白丸') + '接住她。）'),
            黎('（抓著' + (xueHere() ? '小雪' : '白丸') + '，發抖）……他每天……都會來拿一點我的血。'), 黎('他說……「再一點就好，再一點就好」。'), 黎('最後一天，他說……（看向封印石的裂縫）「夠了。」'), 羲('（臉色一沉）……血，他已經拿夠了。'),
            媧('（握住黎鳶的手）……沒事了。孩子。沒事了。'), nar('（黎鳶看著女媧，看著自己被握住的手，終於哭出聲來。）')) }],
        done: () => { flag('sz16_fenrir'); F().sz_seal = 1; G.SAVE.markDirty(); } }),
      fn('SZ37', '高原封印地：代價', { near: null, cast: NORNS(1100).concat([{ k: 'ly', u: U_LY, name: '黎鳶', at: [760, 600], face: 1 }, LIa([620, 660]), standIn('nw', 'nuwa', '女媧', [900, 580], -1), standIn('fx', 'fuxi', '伏羲', [980, 600], -1)]),
        beats: C => [{ say: L(羲('（坐在封印石旁邊的一塊石頭上）……該說了。'), 羲('很久很久以前，天地剛分開沒多久。世界的最底下，還住著一群很老、很大的東西。'), 羲('北方的神叫它們巨人。西方的神叫它們泰坦。我們……不叫它們的名字。'),
            羲('它們想把天地，重新攪回一團混沌。'), 媧('所以天下所有的神，第一次，也是最後一次，站在同一邊。'), 媧('打了很久。天裂開了，我去補。地陷下去了，盤古哥哥去撐。'), 羲('最後，我們把它們推進最深的地方。北方從樹根推，西方從冥界推，我們從這片高原推。'),
            羲('然後用十件神器裡的五件——劍、鐘、塔、斧、壺——把門關上。'), 媧('（看著盤古斧）……撐住那扇門最後一下的，是哥哥。')) },
          { say: L(媧('上古的神器，不是人造的。每一件，都是用某個神的一部分做的。'), 媧('所以，五件一起用的時候，用的人，要拿自己的一部分去換。'), 羲('不是血，不是命。'), 羲('是你這一生，最重要的那一段過去。'), X('（臉色發白）……最重要的那一段……'),
            媧('（看著黎鳶）……洛基用了五件，打開封印。他沒有自己付。'), 媧('他讓另一個人替他付了。'), 黎('（愣住）……誰？'), 蒼('……妳的母親。'), 黎('……'), 蒼('九黎的聖母。黎素心。……她忘了妳。'),
            黎('（站不穩）……媽媽？'), 黎('我……我有媽媽？她……她忘了我？'), X('（抱住她）……她忘了。可是她還會唱那首歌。'), X('她跟我們說，「如果你們找到一個我應該記得的人，帶她回來。」'), nar('（黎鳶把臉埋在' + (xueHere() ? '小雪' : '白丸') + '身上，哭得說不出話。）')) },
          { say: L(羲('（站起來）洛基帶著失卻之陣，往門那邊去了。門前面，是地淵。'), 羲('要把門重新關上，我們的虛空之陣，要先醒過來。'), 羲('（看著站在這裡的每一個人）要醒，就要有人付。'), nar('（安靜。）'), 蒼('（往前一步）……我來。'),
            X('蒼真！不行——！'), 蒼('我是拿著斧的人。'), 李('（一隻手按在蒼真的肩膀上，把他往後拉）……你不行。'), 李('你身後那一群人，每一個都在等你回去。你忘了誰，誰就要難過一輩子。'), 李('（笑）我呢？'),
            李('我已經快忘光了。昨天吃了什麼、酒是什麼味道、老闆娘叫什麼、我為什麼開始喝酒、我每天在等誰……'), 李('剩下的，也沒多少了。')) },
          { fn: () => npcGo(C.li, 836, 560), wait: 5 }, { until: () => !C.li.march, late: () => 0, wait: 240 },
          { say: L(李('（把手放在軒轅劍上）……剩下的，就當作酒錢。'), 媧('（看著他，很久）……你確定嗎？'), 李('不確定。（笑）可是喝醉的人，做事從來不確定。'), 羲('（閉上眼睛）……好。')) },
          { fn: () => { for (let i = 0; i < 5; i++) fx({ x: 836 + Math.cos(i * 1.256) * 110, y: 560 + Math.sin(i * 1.256) * 40, face: 1 }, 'holy_glint', 60); fx(C.li, 'holy_burst', 60); G.SC.shake = 8; F().sz16_price = 1; G.SAVE.markDirty(); }, wait: 40 },
          { fn: () => faceTo(C.li, G.H), say: L(nar('（五件神器同時亮了起來。光從八卦裡往上衝，衝進高原的雲裡。）'), nar('（李長歌的身體晃了一下。他扶著劍，慢慢站直。他看著四周。看著蒼真、' + (xueHere() ? '小雪' : '白丸') + '、黎鳶、女媧、伏羲、三女神。）'),
            李('（眼神很乾淨，像一個剛醒來的人）……'), 李('……你們是？'), X('（摀住嘴）'), 蒼('……我們是跟你一起走過來的人。'), nar('（李長歌低頭看著手上的劍。劍身上的日月星辰，還在發光。）'), 李('……我不記得你們。'),
            李('（停了很久）可是這把劍，說它要跟你們走。'), 李('（抬頭，笑了——跟以前一模一樣的笑）……那我就跟著走吧。'), 李('（摸摸腰上的空葫蘆）……奇怪。這個葫蘆，是做什麼用的？')) }],
        done: () => flag('sz16_price') }),
      fn('SZ37', '高原封印地・夜：代價', { near: null, cast: [{ k: 'ly', u: U_LY, name: '黎鳶', at: [860, 580], face: -1 }, LIa([1200, 560])],
        beats: C => [{ say: L(nar('（夜裡。高原的星星多得嚇人。黎鳶坐在封印石旁邊，手裡握著石斧墜子。）'), 黎('蒼真。'), 黎('我的名字……是「黎鳶」嗎？'), 蒼('嗯。妳是九黎聖母的女兒。'), 黎('黎鳶。（念了好幾次）……黎鳶。'),
            黎('在寶庫碰到斧的時候，我看到一個女人抱著我，坐在小舟邊，唱那首歌。'), 黎('……那是媽媽嗎？'), 蒼('是。'), 黎('（把墜子貼在胸口）……我想見她。'), 黎('就算她不記得我。……我記得她就好了。')) },
          { say: L(() => xueHere() ? [雪('蒼真。'), 雪('剛剛你往前走的時候……我好怕。'), 雪('我一直以為，最可怕的是被大家忘記。'), 雪('可是剛剛我發現，更可怕的，是你忘了我們。'), 雪('（握住他的袖子）……不要再這樣了。不要一個人往前走。'), 蒼('……嗯。'),
              雪('李長歌他……（看向遠處，坐在石頭上看星星的李長歌）……他忘了我們。可是他說，劍要跟我們走。'), 雪('……我們要替他記得。全部都記得。')]
              : [say('shiro', '（坐在蒼真旁邊）……她要是在，剛剛一定會比你先衝出去。'), say('shiro', '然後被那個喝酒的拉回來。……幸好她不在。'), say('shiro', '（停了很久）……不。我說錯了。')],
            P('shiro', '那個喝酒的，身上的味道沒有變。……忘了，味道也不會變。'), P('kuzuha', '洛千機……他替黎鳶扛布包的時候，是真的在笑。我看得出來。……所以更難過。'), P('ibaraki', '（一拳打在石頭上）……我收回之前說的。最會騙人的，不是笑的人。是真心笑的人。'),
            P('hayate', '高原的風，在哭。……不，是我在哭。風只是吹過去而已。'), P('shion', '最重要的那一段過去……我的，是娘唱歌的聲音。我不要忘。'), P('yorimitsu', '自願付出的代價，最重。……此人，真乃俠也。'),
            P('enno', '前鬼說他要把李長歌忘掉的事，全部寫下來。後鬼說他不會寫字。……我教他。'), P('takemikazuchi', '雷雲散了。……可是更遠的地方，有東西在醒。'),
            李('（坐在石頭上，看著星星）……你們一直在看我。'), 李('我以前，是什麼樣的人？'), nar('（蒼真把一路上的事，說給他聽。）'), 李('……聽起來，是個不太正經的傢伙。（笑）……不壞。')) }],
        done: () => { flag('sz_heart_16'); G.UI.toast('任務更新：香格里拉' + (F().wr_done ? '' : '（天京那邊還有事——昭寧公主的信）')); } })] });

  /* ======================= 第十七段　香格里拉（台詞稿 2026-12-16_0840_SZ_CH17_SHANGRILA_SCRIPT_v1） ======================= */
  /* 各國的神用既有人物站位（who）；守堡的神兵沒有圖 → 光點；前夜「一個一個去說話」先做成一段連續的城中漫步 */
  const 神兵 = t => say('守堡的神兵', t), 須 = t => say('susanoo', t), 伊 = t => say('izanami', t), 姜2 = t => say('姜芷', t), 婆3 = t => say('婆婆', t);
  const GODS2 = () => [standIn('nw', 'nuwa', '女媧', [820, 580], -1), standIn('fx', 'fuxi', '伏羲', [940, 570], -1)];
  Q.add({ id: 'sz17', ch: 17, main: true, after: 'sz16', title: '香格里拉', desc: '高原的盡頭，雲海裡有一座白色的城。各地的人和神，都會往那裡去。', reward: { exp: 4800, gold: 3000 },
    steps: [
      { t: 'fn', map: 'SZ38', text: '香格里拉：先替天京解決大陣', run: (q, done) => { if (F().wr_done) { G.STORY.later(10, done); return; } G.UI.toast('天京那邊還有事——先去天京，看看昭寧公主的信'); } },
      fn('SZ38', '香格里拉：雲上的城', { near: null, cast: GODS2().concat([{ k: 'gd', u: 'n_sz_divine_guard', name: '守堡的神兵', at: [1100, 560], face: -1 }, { k: 'ly', u: U_LY, name: '黎鳶', at: [640, 640], face: 1 }, KG([520, 620], 1), LIa([720, 660])]),
        beats: (C, m) => [{ say: L({ do: () => { if (G.SZFX) G.SZFX.cue('cloudCity'); } }, nar('（高原的盡頭，雲海裡浮出一座白色的城。城牆是石頭砌的，城門上掛著很舊的旗，旗上畫著很多不同的神紋——有北方的符文、西方的月桂、東方的雲雷。）'), 黎('（抬頭看著城）……好漂亮。'),
            神兵('（在城門口行禮，聲音像石頭在說話）女媧大人。伏羲大人。……又見面了。'), 媧('（摸著城門上的舊旗）……還在。'), 媧('上古諸神之戰的時候，這裡是眾神的營地。北方的神、西方的神、我們，一起住在這座城裡。'),
            羲('那扇門，就在城門口的正下方。我們守著門，打了最後一仗。'), 羲('（看著城門外的雲海）……現在，又要在這裡打一次了。'), P('hayate', '……城門外面，風是往下吹的。很深很深的下面。')) },
          { fn: () => { kgClip(m, 'walk'); npcGo(m.C.kg, 900, 600); }, wait: 30 }, { fn: () => { kgClip(m, 'wobble'); G.SC.shake = 3; }, say: L(壺('（機關身體搖搖晃晃走進城門，撞到門柱）……哎喲。幾千年了，門檻還是這麼高。')) }],
        done: () => flag('sz17_arrive') }),
      fn('SZ38', '香格里拉城頭：灰色的羽毛', { near: null, cast: [{ k: 'at', who: '雅典娜', from: [1500, 560], at: [1000, 600], face: -1 }],
        beats: () => [{ fn: () => fx({ x: G.H.x, y: G.H.y - 60, face: 1 }, 'wing_gust', 40), say: L(nar('（蒼真拿出雅典娜給的那根灰白羽毛，丟向天空。）'), nar('（羽毛在風裡轉了三圈，化成一隻貓頭鷹，往西邊飛去。）'),
            { do: () => { if (G.SZFX) G.SZFX.cue('goldCloud'); } }, nar('（過了一會兒，西邊的雲裂開一道金色的縫。一排銅盾、銅槍的戰士，從縫裡一個接一個走出來。最前面，一個穿著戰裝的女神放下頭盔的護頰。）'), 雅('東方的劍士。……我說過，奧林匹斯的大門永遠為你開著。'),
            雅('（看著香格里拉的城牆）……原來是這裡。父親說過，很久以前，他跟著一群東方的神，在一座雲上的城裡打過一仗。'), 雅('父親晚一點到。他說他要「先跟一個人打招呼」。'), X('……一個人？'), 雅('（嘴角一動）……北方的那一位。')) }],
        done: () => flag('sz17_athena') }),
      fn('SZ38', '香格里拉城門：兩個眾神之父', { near: null, cast: [{ k: 'od', who: '奧丁', from: [200, 600], at: [760, 600], face: 1 }, { k: 'fr', who: '芙蕾雅', from: [150, 630], at: [660, 630], face: 1 }, { k: 'at', who: '雅典娜', at: [1150, 610], face: -1 }],
        beats: (C, m) => [{ say: L(nar('（北邊的天空，兩隻渡鴉先飛進來。接著，一隊披著狼皮的英靈戰士，踩著一條從雪裡長出來的路走上城門。最後是一個戴寬簷帽、獨眼的老人，拄著長槍。）'), 奧('（看著蒼真）……我說過。底下那個東西要是爬出來，英靈殿的戰士，我親自帶來。'),
            芙('（跟在後面，對' + (xueHere() ? '小雪' : '白丸') + '微笑）' + (xueHere() ? '小雪' : '白丸') + '，好久不見。……這次也有飯糰嗎？'), X('（臉紅）……有、有！')) },
          { fn: () => { fx({ x: 1000, y: 600, face: -1 }, 'lightning_strike', 50); G.SC.shake = 10; }, wait: 20 },
          { fn: () => { const o = Q.stand({ who: '宙斯' }, 1000, 600, m); if (o) { o.face = -1; m.C.zs = o; } }, wait: 20 },
          { say: L(nar('（同一時間，西邊的天上炸開一道雷。雷光落在城門前，一個白鬍子的高大男人從光裡站起來。）'), 宙('（拍掉肩膀上的雷光）……到了。'), nar('（奧丁和宙斯，在城門口面對面站著。安靜。）'),
            宙('……你就是北方的眾神之父？'), 奧('你就是西方的眾神之父？'), 宙('（上下打量他）……一隻眼睛？'), 奧('拿去換智慧了。（看著宙斯的雷）……你那個很吵。'), 宙('（哼了一聲）……'),
            P('takemikazuchi', '（小聲）……雷神之間，不需要多說。可是眾神之父之間，好像需要。'), 雅('（走過來，對奧丁行禮）父親的意思是「久仰」。'), 芙('（對宙斯行禮）我們的意思也是。'), 奧('（停了一下）……你的父親，在門後面。'),
            宙('（沉默）……我的家務事。'), 奧('（點頭）我也有我的家務事。洛基那傢伙，從前是我的結拜兄弟。'), 宙('（看著他，很久）……那我們兩個，都是來收拾自己家的爛攤子的。'), 奧('（嘴角動了一下）……差不多。'), nar('（兩個人同時伸出手。握了一下。）')) }],
        done: () => flag('sz17_fathers') }),
      fn('SZ38', '香格里拉城頭・黃昏：沒忘記的約定', { near: null, cast: [{ k: 'ly', u: U_LY, name: '黎鳶', at: [640, 640], face: 1 }],
        beats: (C, m) => [{ say: L(nar('（黃昏。一隻三隻腳的黑烏鴉，落在城頭的旗桿上。）'), X('……八咫烏！'), nar('（城頭上起了一陣大風。風裡，一個披著長髮、手握長劍的男人走出來。他身後，一個穿著白色長衣、臉色蒼白的女人慢慢跟上。）')) },
          { fn: () => { fx({ x: 960, y: 600, face: -1 }, 'whirlwind', 50); const a = Q.stand({ who: '須佐之男' }, 960, 600, m), b = Q.stand({ who: '伊邪那美' }, 1100, 590, m); if (a) { a.face = -1; m.C.su2 = a; } if (b) { b.face = -1; m.C.iz = b; } }, wait: 25 },
          { say: L(須('（看著蒼真，又看著' + (xueHere() ? '小雪' : '白丸') + '）……信，收到了。'), 須('「聽到『深淵』兩個字，要告訴我。」——打完八岐的時候，我說的。'), 須('（笑，像以前在天空祭壇一樣）……你們沒忘記約定。'), X('怎麼會忘。'),
            須('一千年前，我來過這片大陸。崑崙山上，女媧大人跟我說，八岐是從深淵爬上來的。門封在一個沒人知道的地方。'), 須('（看著城門外的雲海）……原來在這裡。'), 伊('（走到城牆邊，往下看）……好深。'), 伊('我管著黃泉。黃泉已經很深了。'),
            伊('（輕聲）比黃泉更深的地方……我也是第一次來。'), 須('母親。'), 伊('（回頭，看著他）……嗯？'), 須('這次，站我後面。'), 伊('（愣了一下，笑了）……你長大了。'), P('shiro', '（小聲）……黃泉的女王，在笑。'),
            黎('（看著伊邪那美，又看著遠處的女媧）……好多神。'), 黎('（握著墜子）……全部都是為了那扇門來的。')) }],
        done: () => flag('sz17_susanoo') }),
      fn('SZ38', '香格里拉城門前：人間的人', { near: null, cast: [{ k: 'zn', u: U_ZN, name: '昭寧公主', from: [100, 640], at: [700, 630], face: 1 }, { k: 'pw', u: U_PEI, name: '裴文正', from: [60, 660], at: [560, 650], face: 1 },
          { k: 'ql', u: U_QL, name: '禽小鈴', from: [1600, 620], at: [1100, 620], face: -1 }, { k: 'ms', u: 'n_sz_moshou', name: '墨守', from: [1650, 650], at: [1220, 640], face: -1 }, { k: 'ly', u: U_LY, name: '黎鳶', at: [880, 600], face: 1 }],
        beats: (C, m) => [{ say: L(nar('（城門外，一隊穿著紅衣、拿著戟的官兵，在雲海邊的山路上排成一條長龍。最前面，一個披著灰斗篷的少女騎在馬上。）'), 昭('（跳下馬，跑過來，差點摔倒）……蒼真！我說過，那一天到了，天京的兵會來！'),
            裴('（在後面追，喘氣）公主……您騎太快了……'), 昭('（看著城裡的眾神，張大嘴）……那、那些都是……'), X('神。很多國家的神。'), 昭('（深吸一口氣，挺直背，對著城裡的眾神一個一個行禮）……天京的昭寧。帶了三千官兵。'),
            宙('（看著她，很久）……凡人的公主。'), 宙('（點頭）來得好。')) },
          { say: L(nar(F().mo_chief === 'break' ? '（喀啦、喀啦。山路另一邊，二十多具青銅衛士走上來。）' : '（喀啦、喀啦。山路另一邊，一排青銅衛士走上來——一長排，看不到尾巴。）'), 鈴('（坐在最前面那具的肩膀上，揮手）我們來啦——！'), 守2('（拄著木杖，走在衛士旁邊）……說好的。'), 守2('這一次，是守。'),
            壺('（搖搖晃晃走過去，看著那一排衛士）……兄弟們。'), 鈴('老爺爺！你的手臂我帶零件來了！'), nar('（壺公高興得原地轉了一圈，撞到墨守。）'), 守2('……'), 壺('……抱歉。')) },
          { fn: () => { if (F().sz_pill === 'jiang') HW().add(U_JZ, 200, 640, '姜芷', {}).then(o => { if (!o) return; o.sz = 1; m.C.jz = o; m.ns.push(o); npcGo(o, 780, 640); });
              if (F().sz_tugang === 'spare') HW().add(U_TG, 150, 600, '屠剛', {}).then(o => { if (!o) return; o.sz = 1; m.C.tg = o; m.ns.push(o); npcGo(o, 640, 600); }); }, wait: 60 },
          { say: L(() => F().sz_pill !== 'jiang' ? null : [姜2('（背著一大籃藥草，從山路走上來，臉色還有點白）……我說過。藥，我會。'), 姜2('你們倒下了，我把你們叫回來。'), 姜2('（看到黎鳶，愣住）……妳就是……那個被帶走的孩子？'), nar('（黎鳶點頭。）'),
              姜2('（握住她的手）我們兩個，都被同一個人拿走了東西。'), 姜2('……那就一起拿回來。')],
            () => F().sz_tugang !== 'spare' ? null : [屠2('（扛著大刀，帶著一群灰頭土臉的山賊爬上山路）……喂！東邊的！'), 屠2('公主說這裡要打大仗。還債的機會，不能少了我們！'), 昭('（看著他，很久）……你來了。'), 屠2('（低頭）……說要用一輩子還。一輩子還沒過完。'),
              李('（看著屠剛，困惑）……你是誰？我好像欠你一壺酒？'), 屠2('（愣住，看看蒼真）……他怎麼了？'), 蒼('……他付了很重的酒錢。')],
            X('（念）「拒馬關的兵走不開，要守住西北的門。可是每一個兵都在城牆上，往東邊行了一個軍禮。——蒙驍」'), () => F().sz_tugang === 'kill' ? X('「另外，公主派來的官兵，我讓他們一起去了。守，就要守在最前面。」')() : null) }],
        done: () => flag('sz17_allies') }),
      fn('SZ38', '香格里拉：軍議', { near: null, cast: GODS2().concat([{ k: 'od', who: '奧丁', at: [620, 600], face: 1 }, { k: 'at', who: '雅典娜', at: [1080, 600], face: -1 }, { k: 'zn', u: U_ZN, name: '昭寧公主', at: [700, 650], face: 1 }, { k: 'ms', u: 'n_sz_moshou', name: '墨守', at: [1180, 640], face: -1 }]),
        beats: () => [{ say: L(羲('（在城中央的石桌上，攤開一張用光畫成的地圖）城門外面，雲海底下，就是地淵。'), 羲('洛基帶著失卻之陣，在門前。門已經開了一條縫——天京的大陣被破了，所以縫沒有他想的大。'), 羲('可是縫裡，會一直有東西爬上來。巨人、泰坦的眷屬、深淵裡的東西。'),
            媧('我和伏羲，會在城門外張開一道結界，從北邊的谷緣拉到南邊的亂石坡。結界撐住，香格里拉就不會被吞掉。'), 媧('結界破了……（停了一下）就什麼都沒有了。'),
            羲('牠們不會一次全上來。會一批一批試，試到結界哪裡最薄。……帶頭的，遲早會親自下來。'), 羲('（手指在光的地圖上劃了三道）從深谷爬上來，只有三條路。北邊的谷緣、大門正前面、南邊的亂石坡。'),
            奧('北邊的谷緣，交給英靈殿的戰士。……阿斯蒙德，你帶他們。'), 阿斯('……是。'), 奧('我站在城牆上。哪一條路撐不住，我看得到。'),
            須('大門正前面，我來。……最多東西爬上來的地方，就是我要站的地方。'), 雅('正面，我和須佐一起。父親在城牆上看著門。'), 伊('我在城牆上看著。……須佐，不要逞強。'),
            李('（舉起劍）南邊的坡，我去。……雖然我不記得為什麼，可是我知道，我該站在那裡。'), () => F().sz_tugang === 'spare' ? 屠2('南邊算我一個。……欠的債，總要找地方還。') : null,
            昭('天京的兵，跟著長歌大俠守南邊！剩下的，跟我站在結界前面！'), () => F().mo_vow ? 守2('墨家的衛士，排在結界前面。爬過三條路的東西，一隻都不准碰到光。') : null,
            () => F().mo_vow ? 鈴('我站在衛士肩膀上射！高的地方看得比較清楚！') : 鈴('我在結界前面射！木鳶飛得比較遠！'), 詩('我們三個，站在三條路的後面。……誰被圍住了，線就往誰那裡去。'),
            () => F().sz_pill === 'jiang' ? 姜2('我在結界裡面。撐不住的人，就退回來。我會把你們叫回來。') : null, 芙('我陪著結界裡的人。……受了傷的，不准硬撐，聽到沒有？'),
            宙('（站在最後面）……洛基不急。他一直都不急。……他在等什麼。'), 宙('（看著蒼真）不管他在等什麼——真的從門裡走出來的那一個，交給我。'), 蒼('……我們一起。')) }] }),
      /* 城裡自由走動，想找誰就找誰；不想說話，直接走上城頭 */
      { t: 'fn', map: 'SZ38', text: '香格里拉・前夜：在城裡走走，或走上城頭', run: (q, done) => SCN(q, done, S => { let n = 0; F().sz17_alone = 0; S.sky({ night: 1, k: 0.7 }); const W = [
            ['奧丁', 300, 560, () => S.pet('n_gd_odin', 300, 560, 1.1, { face: 1 }), [奧('（看著雲海）……我把命運綁住，命運就一直在等著掙開。這次，換它掙開我們。')]],
            ['芙蕾雅', 380, 580, () => S.pet('n_gd_freyja', 380, 580, 1.05, { face: -1 }), [芙('小雪的飯糰，我吃了三個。……打完了，再做給我吃。')]],
            ['兀兒德', 200, 700, () => S.star('兀兒德', 200, 700, { face: 1 }), [兀('過去，我會替你擋著。')]],
            ['薇兒丹蒂', 280, 720, () => S.star('薇兒丹蒂', 280, 720, { face: 1 }), [薇('此刻……你心跳得很穩。比上次穩。')]],
            ['詩蔻蒂', 360, 706, () => S.star('詩蔻蒂', 360, 706, { face: -1 }), [詩('未來……（摘下薄紗）我不看了。我們一起去看。')]],
            ['阿斯蒙德', 480, 640, () => S.pet('n_gd_asmund_ein', 480, 640, 1.05, { face: 1 }), [阿斯('我上一次站在這種戰場上，是死了以後。這次，我想活著走下來。')]],
            ['宙斯', 1500, 560, () => S.star('宙斯', 1500, 560, { face: -1 }), [宙('（一個人坐在城垛上）……凡人的劍士。你上次說，我講到兄弟姊妹的時候，手在抖。……現在不抖了。')]],
            ['雅典娜', 1420, 580, () => S.star('雅典娜', 1420, 580, { face: -1 }), [雅('父親今晚話很少。……那代表他很認真。')]],
            ['須佐之男', 700, 560, () => S.star('須佐之男', 700, 560, { face: 1 }), [須('八岐那一仗，你砍得很好。這次，我來看看你長多高了。')]],
            ['伊邪那美', 790, 570, () => S.star('伊邪那美', 790, 570, { face: -1 }), [伊('……黃泉的門，我管了很久。門這種東西，關起來比打開難。')]],
            ['女媧', 960, 780, () => S.pet('n_sz_nuwa', 960, 780, 1, { face: 1 }), [媧('（坐在城門口，摸著盤古斧）……哥哥。又要在這裡打一次了。')]],
            ['伏羲', 1040, 790, () => S.pet('n_sz_fuxi', 1040, 790, 1, { face: -1 }), [羲('結界我算過一百次。……一百次都撐得住。第一百零一次，看你們的。')]],
            ['壺公', 1180, 640, () => S.pet('n_sz_hugong', 1180, 640, 0.95, { face: 1 }), [壺('（讓禽小鈴修手臂）……這手臂，比原本那隻還好用。')]],
            ['禽小鈴', 1240, 646, () => S.pet('n_sz_qin_xiaoling', 1240, 646, 0.92, { face: -1 }), [鈴('老爺爺的手臂修好了！明天我要站在最前面那一具的肩膀上！（被墨守瞪）……第二具。')]],
            ['昭寧公主', 600, 780, () => S.pet('n_sz_zhaoning', 600, 780, 0.95, { face: 1 }), [昭('（抱著膝蓋坐在城牆邊）我第一次離開天京這麼遠。……好可怕。可是我不想回去。')]],
            ['李長歌', 760, 700, () => S.pet('n_sz_li_changge', 760, 700, 1, { face: -1 }), [李('（看著自己的空葫蘆）……我好像，很喜歡喝酒。可是我想不起來，酒是什麼味道。')]]];
          for (const [nm] of W) S.here(nm); S.prop(OB2('camp_no_pyre'), 420, 660, { wk: 0.8 }); S.prop(OB2('obj_stone_lantern_on'), 1330, 600, { wk: 1.1 }); S.prop(OB2('obj_lantern_pole_on'), 860, 610, { wk: 0.4 }); S.prop(OB2('obj_lantern_pole_on'), 1100, 600, { wk: 0.4 }); for (const [x, y, r] of [[420, 620, 3.4], [860, 500, 2.8], [1100, 490, 2.8], [1330, 560, 2.4]]) S.lamp([x, y], r, 0.6);
          S.every(() => { if (S.t % 9 === 0) S.fx('fx_foeorb', 'fire', { x: 420, y: 640, size: HK9(660) * 0.9, by: 'h', tpf: 5, add: 1, a: 0.8 }); });
          S.say([nar('（夜裡的香格里拉。城牆上點著很多不同的火：北方的火盆、西方的銅燈、東方的燈籠。）')], () => { W.forEach(([nm, x, y, mk, L], i) => { mk(); S.pt('p' + i, x, y + 8, nm, () => S.say(L, () => { S.rm('p' + i); n++; }), { obj: null, free: 1, kind: 'talk' }); }); S.pt('up', 900, 500, '走上城頭', () => { S.rm('up'); F().sz17_alone = n ? 0 : 1; S.sky({}); S.end(); }, { obj: null, free: 1 }); }); }) },
      fn('SZ38', '香格里拉城頭：明天見', { near: null, cast: [{ k: 'ly', u: U_LY, name: '黎鳶', at: [900, 580], face: -1 }],
        beats: C => [{ fn: () => { if (G.MAPFX && G.MAPFX.night) { G.MAPFX.night(1); G.MAPFX.nk = 0.7; } }, say: L(nar('（最後。城頭的最高處，黎鳶一個人坐著，看著雲海底下的黑暗。蒼真走上去，坐在她旁邊。）'), () => F().sz17_alone ? 黎('……你也睡不著？') : null, 黎('……蒼真。'), 黎('那個聲音，現在聽得很清楚了。'), 黎('溫柔的那一個……是媽媽。急的那一個……是門後面的東西。'),
            黎('（握著墜子）晴明大人說，開天的斧要有人拿得動。'), 黎('……是我嗎？'), 蒼('……不知道。'), 黎('（笑了一下）你都說不知道。'), nar('（黎鳶看著雲海，輕輕哼起那首搖籃曲。）'),
            nar('（城裡的火，一盞一盞，安靜下來。北方的戰士、西方的戰士、東方的神、天京的兵、墨家的衛士——每一個人，都抬頭聽。）'), nar('（伊邪那美閉上眼睛。女媧把手放在胸口。昭寧靠在城牆邊睡著了。）'), nar('（歌哼完了。）'), 黎('……明天見。')) }],
        done: () => { flag('sz17_done'); G.UI.toast('任務更新：地淵戰場'); } })] });

  /* ======================= 第十八段　地淵戰場（台詞稿 2026-12-16_0850_SZ_CH18_ABYSSFIELD_SCRIPT_v1） ======================= */
  /* 守結界 30 波：用兩岸城攻防的波次導演（HW.startFight2，結界＝守護目標、有耐久）。每 2～3 波一段（打完立刻存檔，比稿上的每 10 波更細，失敗只重來這一段）。
   * 第 10／20／30 波的頭目照稿上的順序一個一個打（頭目戰一次只能一隻：洛基＋蘇爾特改成先後上場）；分身槍客沒有敵人圖 → 洛千機的站位圖，打倒洛基時一起化成紅霧 */
  (function ids6() { const ID = G.ID; if (!ID || !ID.CH) return setTimeout(ids6, 60); ID.CH.sz_surtr_abyss = { id: 'sz_surtr_abyss', n: '蘇爾特', bust: 'gd_surtr_abyss', names: [] }; })();
  const 蘇 = t => say('sz_surtr_abyss', t), 赫2 = t => say('赫爾', t), 分 = t => say('分身槍客', t);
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
          onFail: () => G.DLG.start(L({ do: () => { if (G.SZFX) G.SZFX.cue('shieldHole'); } }, nar('（結界被撞出一個大洞——女媧和伏羲咬著牙，把光一點一點補回去。）'), 羲('……再來一次。這一段，重新守。'))(), () => G.STORY.later(40, go)) }); sup(); if (G.SZDEF) G.SZDEF.begin(HWo.fight, CI[a] || 1); };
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
    (function dk() { const d0 = G.drawFx; if (!d0) return setTimeout(dk, 80); G.drawFx = function () { const r = d0.apply(this, arguments); try { const enc = G.BOSS && G.BOSS.enc; if (!HD.on || !enc || enc.done || enc.id !== 'sz_hundun') return r;
        const c = G.ctx, H2 = G.H, k2 = G.HERO_H * SC.depth(H2.y), R0 = k2 * (HD.big > 0 ? 3.4 : 1.6), R1 = R0 * 1.6, g = c.createRadialGradient(H2.x, H2.y - k2 * 0.5, R0, H2.x, H2.y - k2 * 0.5, R1);
        g.addColorStop(0, 'rgba(6,4,10,0)'); g.addColorStop(1, 'rgba(6,4,10,0.86)'); c.save(); c.fillStyle = g; c.fillRect(-400, -400, 2600, 1800); c.restore(); } catch (x) {} return r; }; })();
    G.SZMECH = { KR, SR, HD }; })();
  Q.add({ id: 'sz18', ch: 17, main: true, after: 'sz17', title: '地淵戰場', desc: '城門外的雲海底下，是地淵。守住女媧伏羲的結界，三十波。', reward: { exp: 12000, gold: 8000 },
    steps: [
      fn('SZ39', '地淵戰場：結界張開', { near: null, cast: [standIn('nw', 'nuwa', '女媧', [260, 640], 1), standIn('fx', 'fuxi', '伏羲', [180, 660], 1), { k: 'od', who: '奧丁', at: [520, 620] }, { k: 'zn', u: U_ZN, name: '昭寧公主', at: [380, 700], face: 1 }],
        beats: (C, m) => [{ say: L(nar('（香格里拉的城門外。雲海退開，露出底下一片很大很大的黑色平原。平原的盡頭，是一道往下裂開的深谷——谷底，一扇比山還高的青銅大門，門縫裡透出紫黑色的光。）'),
            nar('（女媧和伏羲站在城門外，同時舉起手。）'), { do: () => { if (G.SZFX) G.SZFX.cue('barrierUp'); } }, nar('（一道光牆，從北邊的谷緣，一路亮到南邊的亂石坡。）'), 媧('結界——張開了。')) },
          { fn: () => { bStand(m, 'lk', 'b_sz_ab_loki', 'al_idle', '洛基', 1080, 540, -1, 1.0); }, wait: 10 }, { until: () => m.C.lk && m.C.lk.u, late: () => 0, wait: 300 },
          { say: L(nar('（深谷邊的懸崖上，一個紅金色頭髮的男人坐著，晃著腳。他身邊，鼎、印、鏡、石、琴，繞著他慢慢轉。）'), 基('哇——（拍手）好多人。好多神。'), 基('北方的、西方的、東方的……還有一群凡人。（看著昭寧的官兵）連公主都來了？'),
            基('上古那一次，也是這樣吧？大家站在同一邊，守著同一扇門。'), 奧('（拄著長槍，往前一步）……洛基。'), 基('嗨，老哥。（笑）好久不見。你的眼睛還是只有一隻。'), 奧('你還記得我們流過血、立過誓。'),
            基('記得啊。（站起來）所以我才特地，讓你站在城牆上，好好看著。'), nar('（洛基打了一個響指。深谷裡，冰巨人、火巨人兵、泰坦眷屬，一排一排爬上來。）'), 基('慢慢來。我的兵很多，時間……也很多。'), 基('撐不住——（笑）……就一起重來吧。'), 羲('（低聲）……來了。'),
            昭('天京的兵！守住結界！一步都不准退！'), () => F().mo_vow ? 守2('衛士，往前。……守。') : null) }, { fn: () => bGone(m, 'lk'), wait: 2 }],
        done: () => flag('sz18_start') }),
      waveChunk(1, 3, () => [奧('（城牆上）北邊撐住了。……阿斯蒙德，往前一步，別讓他們貼上谷緣。'), pill2() ? 姜2('倒下的，往後退！我在這裡！') : null]),
      waveChunk(4, 5, () => [{ do: () => { if (G.SZFX) G.SZFX.cue('barrierCrack'); } }, 媧('（咬牙）……沒事。'), 羲('我算過的。撐得住。')]),
      waveChunk(6, 7, () => [雅('城牆上看得很清楚，三條路都還在。……父親一直看著那扇門，一下都沒有動。'), 須('（甩掉劍上的黑血）……比八岐多。可是比八岐好砍。')]),
      waveChunk(8, 9, () => [P('hayate', '……風停了。接下來的，不一樣。'), X('蒼真——門那邊！')]),
      fn('SZ39', '地淵戰場・火之劍', { near: null, cast: [{ k: 'fy', who: '芙蕾雅', at: [560, 640] }, { k: 'od', who: '奧丁', at: [460, 620] }],
        beats: (C, m) => [{ fn: () => { fx({ x: 975, y: 560, face: -1 }, 'fire_burst', 60); G.SC.shake = 10; bStand(m, 'sr', 'b_sz_ab_surtr', 'as_idle', '蘇爾特', 1000, 600, -1, 1.7); bStand(m, 'lk', 'b_sz_ab_loki', 'al_idle', '洛基', 1150, 620, -1, 1.0); }, wait: 10 },
          { until: () => m.C.sr && m.C.sr.u && m.C.lk && m.C.lk.u, late: () => 0, wait: 300 },
          { say: L(nar('（深谷裡升起一道火柱。火柱裡，一個黑色岩石的巨人站起來。他手上的劍——上半截是新的，燒著紫色的火；下半截是舊的，燒著橘紅的火。）'), 蘇('……九個國度。還沒燒乾淨。'), 芙('（蒼真腰上的「蘇爾特的斷劍」突然發燙）……那是另外半截。'),
            芙('熔岩裡找不到的那半截——在他手上。用深淵的火，接回去了。'), 基('（站在蘇爾特的肩膀上）我去熔岩裡撿的。（笑）他睡得很熟，我只好替他把劍修好。'), 蘇('（低頭看著香格里拉）……火不會滅。只是睡。'), 蘇('現在，醒了。'),
            奧('蘇爾特。上一次，你的劍斷在樹頂。'), 蘇('上一次……我燒的是九個國度。'), 蘇('這一次——（舉劍，紫色的火燒到雲裡）燒的是全部。'), 基('（從他肩膀上跳下來，影子裡浮出兩把短刀）好啦好啦，先熱身。'), 基('人間的劍士。（看著蒼真）……我們之間，好像還欠一場正經的。')) },
          { fn: () => { bGone(m, 'sr'); bGone(m, 'lk'); }, wait: 2 }] }),
      bossStep('SZ39', 'sz_ab_surtr', '地淵戰場・打倒蘇爾特', [1000, 620]),
      bossStep('SZ39', 'sz_ab_loki', '地淵戰場・打倒洛基', [1000, 620]),
      fn('SZ39', '地淵戰場・還有兩次', { near: null, cast: [],
        beats: (C, m) => [{ fn: () => { bStand(m, 'sr', 'b_sz_ab_surtr', 'as_idle', '蘇爾特', 1000, 600, -1, 1.7); bStand(m, 'lk', 'b_sz_ab_loki', 'al_idle', '洛基', 1150, 620, -1, 1.0); }, wait: 5 }, { until: () => m.C.sr && m.C.sr.u, late: () => 0, wait: 300 },
          { say: L(蘇('（單膝跪地，劍插在地上）……還沒……'), 基('（擦掉嘴角的血，笑）……嗯，比我想的痛。'), 基('第一次，算你們的。（拉著蘇爾特沉回深谷）……還有兩次。')) },
          { fn: () => { fx(m.C.sr, 'fire_burst', 40); bGone(m, 'sr'); bGone(m, 'lk'); }, wait: 10 }],
        done: () => flag('sz18_w10') }),
      waveChunk(11, 13, () => [宙('（站在城牆最高處，一直看著門）……門縫，大了一點。'), 守2('（看著衛士一具一具擋在結界前）……祖師爺。您看見了嗎。這叫守。'), 鈴('（坐在衛士肩膀上丟齒輪）爺爺！第三具的腳快掉了！')]),
      waveChunk(14, 15, () => [{ do: () => { if (G.SZFX) G.SZFX.cue('shieldRock'); } }, 羲('女媧！'), 媧('（撐著站起來）……哥哥那時候，撐的比這個重。'),
        pill2() ? 姜2('（跑到女媧身後，雙手按在她背上）——回來！') : X('（跪在結界邊，雙手合十）……拜託，撐住。')()]),
      waveChunk(16, 17, () => [F().sz_tugang === 'spare' ? 屠2('（大刀砍翻一個冰巨人）……還債的！往前！') : null, 昭('（臉上都是灰）……天京的兵，沒有一個退！')]),
      waveChunk(18, 19, () => [黎('（站在結界裡，抓著墜子）……他要來了。'), 黎('他身上……有洛千機的味道。')]),
      fn('SZ39', '地淵戰場・空的笑', { near: null, cast: [{ k: 'c1', u: U_LUO, name: '分身槍客', at: [900, 620], face: -1 }, { k: 'c2', u: U_LUO, name: '分身槍客', at: [1000, 600], face: -1 }, { k: 'c3', u: U_LUO, name: '分身槍客', at: [1100, 640], face: -1 },
          { k: 'ly', u: U_LY, name: '黎鳶', at: [700, 640], face: 1 }, LIa([620, 660])],
        beats: (C, m) => [{ say: L(nar('（深谷邊，走上來三個紅頭髮的槍客。一模一樣的臉，一模一樣的龍頭長槍，槍上一模一樣的紅纓。）'), 分('（三個一起，笑）……喲。好久不見。'), 分('你們要去天京？我也是。一起走？'), X('（摀住嘴）……洛千機……'),
            分('小姑娘，那個墜子很少見。收好，這一帶的人手腳不乾淨。'), 分('你信我嗎？'), 黎('（往前一步，聲音在抖，可是很清楚）……不是他。'), 黎('他說這些話的時候……眼睛在笑。'), 黎('你們的眼睛，是空的。')) },
          { fn: () => bStand(m, 'lk', 'b_sz_ab_loki', 'al_idle', '洛基', 1200, 600, -1, 1.0), wait: 5 }, { until: () => m.C.lk && m.C.lk.u, late: () => 0, wait: 300 },
          { say: L(基('（站在三個分身後面，拍手）哎呀，被看穿了。'), 基('那一半的「樣子」，我還留著。很好用吧？看到他，你們的刀就會慢半拍。'), 李('（看著三個分身，困惑）……他們是誰？'), 蒼('……一個朋友的樣子。'),
            李('（拔劍）那就不該被拿來這樣用。'), 基('（笑容淡了一點）……喝酒的，你什麼都不記得了，還拿著那把劍？'), 李('劍記得。'), 蘇('（從深谷裡再次站起來，劍上的紫火比剛才更旺）……第二次。')) },
          { fn: () => bGone(m, 'lk'), wait: 2 }] }),
      bossStep('SZ39', 'sz_ab_surtr', '地淵戰場・打倒蘇爾特', [1000, 620]),
      bossStep('SZ39', 'sz_ab_loki', '地淵戰場・打倒洛基', [1000, 620]),
      fn('SZ39', '地淵戰場・三束紅纓', { near: null, cast: [{ k: 'c1', u: U_LUO, name: '分身槍客', at: [900, 620], face: -1 }, { k: 'c2', u: U_LUO, name: '分身槍客', at: [1000, 600], face: -1 }, { k: 'c3', u: U_LUO, name: '分身槍客', at: [1100, 640], face: -1 }],
        beats: (C, m) => [{ fn: () => { for (const k of ['c1', 'c2', 'c3']) { const n = C[k]; if (n) { fx(n, 'blood_burst', 40); fx(n, 'leaf_smoke', 40); AMB().remove(n); delete m.C[k]; } } bStand(m, 'lk', 'b_sz_ab_loki', 'al_idle', '洛基', 1150, 620, -1, 1.0); }, wait: 20 },
          { until: () => m.C.lk && m.C.lk.u, late: () => 0, wait: 300 },
          { say: L(nar('（分身被打散，化成紅色的霧。地上落了三束紅纓。）'), nar('（洛基看著地上的紅纓，很久沒有說話。）'), 基('……嘖。'), 基('（轉身，拉著蘇爾特沉回深谷）……最後一次。')) }, { fn: () => { fx(m.C.lk, 'dark_wave', 40); bGone(m, 'lk'); }, wait: 5 }],
        done: () => flag('sz18_w20') }),
      waveChunk(21, 23, () => [薇('此刻……他在動搖。地上的紅纓，他看了很久。'), 伊('（站在城牆上，看著深谷）……門後面的東西，在敲門。'), 須('（回頭）母親，下去。城牆上太近了。'), 伊('……我是黃泉的女王。這種敲門聲，我聽得習慣。')]),
      waveChunk(24, 25, () => [{ do: () => { if (G.SZFX) G.SZFX.cue('shieldDark'); } }, 羲('（嘴角流血）……第一百零一次了。'), 媧('（握住伏羲的手）……一起。'),
        壺('（機關身體擋在結界的破口前，胸口的爐柵大開）……喂！壺裡的傢伙們！出來幫個忙！'), { do: () => { if (G.SZFX) G.SZFX.cue('potYokai'); } }, 壺('（笑）……收了你們幾千年，總算用上了。')]),
      waveChunk(26, 27, () => [阿斯('（甩掉劍上的灰，回頭看詩蔻蒂）……還活著。我說過的。'), 詩('……嗯。')]),
      waveChunk(28, 29, () => [nar('（深谷裡，傳來狼嚎。）'), 奧('（握緊長槍）……那孩子，又來了。')]),
      fn('SZ39', '地淵戰場・芬里爾', { near: null, cast: [{ k: 'od', who: '奧丁', at: [620, 620] }],
        beats: (C, m) => [{ fn: () => bStand(m, 'fr', 'b_sz_ab_fenrir', 'af_idle', '芬里爾', 1000, 620, -1, 1.6), wait: 5 }, { until: () => m.C.fr && m.C.fr.u, late: () => 0, wait: 300 },
          { say: L(nar('（黑色的巨狼從深谷裡爬上來。脖子上的斷魔繩還在。牠的眼睛，比在高原時更暗。）'), 芬('……父親叫我。'), 芬('父親說，最後一次。咬碎你們，就永遠不用再被綁。'), 奧('（往前一步）……狼。'), 芬('老頭。'),
            奧('你在高原上說，「他自己也一直被綁著」。'), 芬('（低吼）……閉嘴。'), 奧('你知道，對吧。咬碎我們，綁著他的東西也不會斷。'), 芬('（停住。很久）……我知道。'), 芬('……可是他是我父親。')) }, { fn: () => bGone(m, 'fr'), wait: 2 }] }),
      bossStep('SZ39', 'sz_ab_fenrir', '地淵戰場・打倒芬里爾', [1000, 620]),
      fn('SZ39', '地淵戰場・赫爾', { near: null, cast: [{ k: 'od', who: '奧丁', at: [620, 620] }, { k: 'ly', u: U_LY, name: '黎鳶', at: [760, 640], face: 1 }, { k: 'iz', who: '伊邪那美', at: [860, 600] }],
        beats: (C, m) => [{ say: L(芬('（倒下，看著深谷）……父親……我盡力了……'), 奧('（蹲下，第一次把手放在巨狼的頭上）……我知道。'), nar('（芬里爾化成黑霧，沉回深谷。）')) },
          { fn: () => bStand(m, 'hl', 'b_gd_hel', 'hel_idle', '赫爾', 1050, 600, -1, 1.1), wait: 5 }, { until: () => m.C.hl && m.C.hl.u, late: () => 0, wait: 300 },
          { say: L(nar('（深谷的霧裡，走上來一個女人。半張臉是蒼白的，半張臉是枯骨。）'), 赫2('……活著的人。又是你們。'), 赫2('規則就是規則。父親付了錢，我就辦事。'), 黎('（往前一步）……是妳。'), 黎('是妳借了我媽媽的身體。'),
            赫2('（看著她，沒有表情）……九黎的聖女。妳母親的血很乾淨。用起來很順。'), nar('（黎鳶握緊拳頭，發抖。）'), 伊('（從城牆上走下來，站在黎鳶旁邊）……冥界的女王。'), 赫2('（第一次，表情動了一下）……黃泉的女王。'),
            伊('我們管的，都是死人。'), 伊('死人有死人的規則。可是活人——（看著黎鳶）……活人的母親，不是給妳拿去辦事的。'), 赫2('（沉默）……規則裡，沒有寫這一條。'), 伊('那就由我來寫。')) }, { fn: () => bGone(m, 'hl'), wait: 2 }] }),
      /* 赫爾：北歐外傳的頭目戰綁著冥界王座的階段（只在她的地圖能走完）→ 這裡改成她召出的冥界亡者一波，赫爾站在霧裡看 */
      { t: 'fn', map: 'SZ39', text: '地淵戰場・擋下赫爾召出的冥界亡者', run: (q, done) => { const HWo = G.HW; if (!HWo || !HWo.startFight2) { done(); return; } const m = { C: {}, sts: [] };
          bStand(m, 'hl', 'b_gd_hel', 'hel_throne_cast', '赫爾', 1150, 560, -1, 1.1);
          const Z = G.SZDEF ? G.SZDEF.ZONES : null, go = () => { HWo.startFight2({ map: 'SZ39', title: '赫爾的冥界', label: '第', from: FROM, guard: Object.assign({}, GUARD), waves: [{ t: ['sz_abyss_crawler', 'gd_frost_giant'], n: 18, lv: 5, zones: Z ? [Z.A, Z.D] : null, batch: 2, gap: 200 }, { t: ['sz_abyss_crawler', 'gd_frost_giant'], n: 22, lv: 5, zones: Z ? [Z.A, Z.C, Z.D] : null, batch: 3, gap: 200, elite: '冥界的守門犬', eliteT: 'gd_frost_giant', eliteSub: '赫爾的僕從', eliteK: 6 }],   /* r3.801.0：亡者從大門和地裂一起湧上來 */
            onWin: () => { bGone(m, 'hl'); G.STORY.later(20, done); }, onFail: () => G.DLG.start(L({ do: () => { if (G.SZFX) G.SZFX.cue('shieldHole'); } }, nar('（結界被撞出一個大洞——女媧和伏羲咬著牙，把光一點一點補回去。）'))(), () => G.STORY.later(40, go)) }); if (G.SZDEF) G.SZDEF.begin(HWo.fight, 13); helMech(HWo.fight); };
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
          { say: L(赫2('（跪在霧裡，看著伊邪那美）……妳寫的規則，我記住了。'), 赫2('（看著黎鳶）……妳母親最後，一直在喊一個名字。我借著她的身體，聽了一個月。'), 赫2('……是妳的名字。')) },
          { fn: () => { fx(m.C.hl, 'dark_wave', 50); bGone(m, 'hl'); }, say: L(nar('（赫爾化成霧散去。）'), 黎('（跪下來，哭出聲）')) },
          { fn: () => { fx({ x: 975, y: 560, face: -1 }, 'eruption', 60); G.SC.shake = 12; bStand(m, 'sr', 'b_sz_ab_surtr', 'as_idle', '蘇爾特', 1000, 600, -1, 1.9); }, wait: 10 }, { until: () => m.C.sr && m.C.sr.u, late: () => 0, wait: 300 },
          { say: L(nar('（整個深谷燒了起來。蘇爾特從火裡站起來——比前兩次都大。他的劍，上下兩截的火，合成了同一種顏色。）'), 蘇('……第三次。'), 蘇('九個國度……神州……奧林匹斯……全部燒乾淨。'), 蘇('舊的燒乾淨了……新的世界，才長得出來。'),
            蘇('這是我被生下來的意義。……最後的那一把火。'), 芙('（握著蒼真腰上那半截斷劍，斷劍燙得發紅）……蘇爾特。'), 芙('你的劍，上一次斷在樹頂。你說「火不會滅，只是睡」。'), 芙('可是世界還沒有走到最後。……這裡的人，還想活下去。'), 芙('那就繼續睡吧。'),
            { do: () => { const S = G.SZFX; if (!S) return; const b = S.need('蘇爾特', 'b_sz_ab_surtr', 2.6, 340); S.burst(H.x, H.y - 60, 'fire_burst', 50); if (b) { S.burst(b.x, b.y - 80, 'heat_wave', 60); S.later(10, () => S.burst((H.x + b.x) / 2, H.y - 80, 'fire_wave', 50)); } } }, nar('（蒼真拔出「蘇爾特的斷劍」，劍上的舊火跟蘇爾特手上的火互相拉扯。）'), 蘇('……這半截……')) }, { fn: () => bGone(m, 'sr'), wait: 2 }] }),
      bossStep('SZ39', 'sz_ab_surtr', '地淵戰場・打倒蘇爾特', [1000, 620]),
      fn('SZ39', '地淵戰場・洛基', { near: null, cast: [{ k: 'fy', who: '芙蕾雅', at: [620, 620] }, { k: 'od', who: '奧丁', at: [740, 600] }].concat(NORNS(860).slice(0, 3)),
        beats: (C, m) => [{ say: L(nar('（蘇爾特的劍，從中間再斷一次。兩截劍落進深谷。）'), 蘇('（沉進火裡）……又……睡了……'), 芙('（接過蒼真手上的斷劍，把它丟進深谷，跟另外兩截一起）……睡吧。'), nar('（火熄了。深谷安靜下來。）')) },
          { fn: () => bStand(m, 'lk', 'b_sz_ab_loki', 'al_idle', '洛基', 1220, 600, -1, 1.0), wait: 5 }, { until: () => m.C.lk && m.C.lk.u, late: () => 0, wait: 300 },
          { say: L(nar('（懸崖上，洛基一個人站著。他身邊的五件神器轉得越來越快。）'), 基('……狼、女兒、火巨人。（數著手指）全部都被你們打回去了。'), 基('真是的。……我家的人，都很怕生。'), 兀('（往前一步，捧著那卷線）洛基。你的線，在發抖。'),
            基('（笑）冷而已。深淵吹上來的風，很冷。'), 詩('（摘下薄紗）……不是冷。'), 詩('你在怕。怕打贏，也怕打輸。'), 基('……'), 奧('洛基。我們流過血、立過誓。'), 奧('（放下長槍）你要燒的織布機，我也被綁在上面。'), 奧('我知道那種滋味。……所以，回來吧。'),
            nar('（洛基看著奧丁，很久。笑容，第一次，完全消失了。）'), 基('……老哥。'), 基('你一直都是這樣。綁住別人的時候，說是為了命運。'), 基('叫別人回來的時候，也說是為了命運。')) },
          { fn: () => { const n = m.C.lk; for (let i = 0; i < 5; i++) fx({ x: n.x + Math.cos(i * 1.256) * 80, y: n.y - 60 + Math.sin(i * 1.256) * 30, face: 1 }, 'holy_burst', 40); G.SC.shake = 10; }, say: L(基('（五件神器在他身邊爆出光）——我不要你的命運了！！')) },
          { fn: () => bGone(m, 'lk'), wait: 2 }] }),
      bossLines('SZ39', 'sz_ab_loki', '地淵戰場・打倒洛基', [1000, 620], [[0.5, [() => trustLuo() ? [nar('（洛基被打中的瞬間，他的影子裡，一半變成紅頭髮的槍客身影，短暫分離。）'), say('洛千機的影子', '（看著蒼真，嘴型）……快一點。'),
          nar('（影子又合回去。）'), 基('（按著胸口，臉色很難看）……那一半……還在吵……')] : [基('（按著胸口）……還沒完。')]]]]),
      fn('SZ39', '地淵戰場：我只要撐到這一刻', { near: null, cast: [standIn('nw', 'nuwa', '女媧', [780, 640], 1), standIn('fx', 'fuxi', '伏羲', [700, 660], 1)],
        beats: (C, m) => [{ fn: () => bStand(m, 'lk', 'b_sz_ab_loki', 'al_down', '洛基', 1000, 560, -1, 1.0), wait: 5 }, { until: () => m.C.lk && m.C.lk.u, late: () => 0, wait: 300 },
          { say: L(nar('（洛基跪在懸崖邊。身邊的五件神器，光一件一件暗下去。）'), nar('（他喘氣，然後——笑了。笑得很大聲。）'), 基('哈……哈哈哈哈……'), 蒼('……你輸了。'), 基('輸了。對，我輸了。'),
            基('（抬頭）可是你們撐了這麼久。一批，又一批。……我也撐了這麼久。'), 基('我要的，從來不是打贏你們。'), 基('我只要撐到這一刻——撐到失卻之陣，把門最後一道鎖，倒回去。')) },
          { fn: () => { F().sz_abyss = 1; G.SAVE.markDirty(); G.SC.shake = 16; for (let i = 0; i < 4; i++) fx({ x: 975, y: 520 - i * 40, face: 1 }, 'dark_wave', 70); fx({ x: 260, y: 620, face: 1 }, 'stone_crack', 60); }, wait: 30 },
          { say: L(nar('（深谷底下，那扇青銅大門——喀。）'), nar('（門縫，裂開了。）'), { do: () => { if (G.SZFX) G.SZFX.cue('barrierShatter'); } }, nar('（紫黑色的光，從門縫裡噴出來，衝上天空。香格里拉的結界，整片碎掉。）'), 媧('（被衝擊打倒在地）——！'), 羲('……門……全開了。'),
            基('（被光吞沒之前，回頭看了蒼真一眼）'), 基('……接下來，就不是我的故事了。')) },
          { fn: () => { fx(m.C.lk, 'dark_wave', 60); bGone(m, 'lk'); }, say: L(nar('（洛基跌進深谷，消失在紫黑色的光裡。）')) }],
        done: () => { flag('sz18_done'); G.UI.toast('任務更新：無盡深淵・大門'); } })] });

  /* ======================= 第十九段　無盡深淵・大門（台詞稿 2026-12-16_0900_SZ_CH19_ABYSS_SCRIPT_v1 v1.1） ======================= */
  /* 雙泰坦：頭目戰一次一隻 → 許珀里翁、伊阿珀托斯先後上場；克洛諾斯血鎖在 5% 接第五場演出 */
  (function ids7() { const ID = G.ID; if (!ID || !ID.CH) return setTimeout(ids7, 60); for (const [id, n] of [['sz_kronos', '克洛諾斯'], ['sz_hyperion', '許珀里翁'], ['sz_iapetus', '伊阿珀托斯']]) ID.CH[id] = { id, n, bust: id.slice(3), names: [] }; ID.CH.sz_odin_w = { id: 'sz_odin_w', n: '奧丁', bust: 'gd_odin_wounded', names: [] }; })();
  const 克 = t => say('sz_kronos', t), 許 = t => say('sz_hyperion', t), 伊阿 = t => say('sz_iapetus', t), 奧2 = t => say('sz_odin_w', t), 聲2 = t => say('聲音', t);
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
        beats: (C, m) => [{ fn: () => { F().sz_abyss = 1; G.SAVE.markDirty(); }, say: L(nar('（香格里拉的結界碎成光點，像雪一樣往下落。）'), nar('（深谷底下，青銅大門整扇敞開。門裡面不是黑暗——是一片很老很老的灰色，像是時間還沒開始以前的顏色。）')) },
          { fn: () => TITAN(m, 'ia', 'b_sz_iapetus', 'ia_idle', '伊阿珀托斯', 1050, 580, 1.4), wait: 5 }, { until: () => m.C.ia && m.C.ia.u, late: () => 0, wait: 300 },
          { say: L(nar('（門裡，走出第一個。下半身跟岩石長在一起的巨人，石盔遮住半張臉，手上一根倒鉤長槍。）'), 媧('（撐著站起來）……伊阿珀托斯。')) },
          { fn: () => TITAN(m, 'hy', 'b_sz_hyperion', 'hp_idle', '許珀里翁', 1220, 620, 1.4), wait: 5 }, { until: () => m.C.hy && m.C.hy.u, late: () => 0, wait: 300 },
          { say: L({ do: () => { const S = G.SZFX; if (!S) return; const b = S.need('許珀里翁', 'b_sz_hyperion', 3.0, 320); S.arrive(b ? b.x : H.x + 320, b ? b.y : H.y - 40, { fx: 'holy_burst', h: 3.0, top: 'holy_glint', top2: 'holy_burst' }); } }, nar('（第二個。全身像曬白的大理石，背後一圈裂開的銅日輪，長髮像凝固的金子。）'), 羲('許珀里翁……'), 雅('（握緊長槍）父親——'), 宙('（往前一步，擋在雅典娜前面）……我知道。'),
            nar('（門裡，傳來一個很低、很慢的聲音。每一個字之間，都隔著很長很長的時間。）'), 聲2('…………兒…………子…………'), nar('（宙斯全身僵住。）'), 奧('（拄著長槍，站到宙斯旁邊）……我陪你。'), 宙('（看了奧丁一眼）……你的家務事呢？'),
            奧('掉進門裡了。（握緊長槍）先處理你的。'), 宙('（深吸一口氣，雷光從腳底往上爬）……凡人的劍士。'), 宙('結界破了。你們先退到城門後面。'), 蒼('一起——'), 宙('（回頭，眼睛裡全是雷）這是我的家務事。'), 宙('……讓我先試一次。')) }],
        done: () => flag('sz19_open') }),
      fn('SZ39', '無盡深淵：苦戰', { near: null, cast: [{ k: 'zs', who: '宙斯', at: [820, 620] }, { k: 'od', who: '奧丁', at: [760, 600] }, { k: 'fy', who: '芙蕾雅', at: [520, 620] }, { k: 'at', who: '雅典娜', at: [460, 600] }],
        beats: (C, m) => [{ fn: () => { TITAN(m, 'ia', 'b_sz_iapetus', 'ia_idle', '伊阿珀托斯', 1050, 580, 1.4); TITAN(m, 'hy', 'b_sz_hyperion', 'hp_idle', '許珀里翁', 1220, 620, 1.4); }, wait: 5 }, { until: () => m.C.ia && m.C.ia.u && m.C.hy && m.C.hy.u, late: () => 0, wait: 300 },
          { fn: () => { const n = m.C.ia; n.clip = n.u.act.ia_skill1; fx({ x: 900, y: 600, face: -1 }, 'bamboo_spikes', 50); G.SC.shake = 8; }, say: L({ do: () => { if (G.SZFX) G.SZFX.cue('iapRock'); } }, nar('（伊阿珀托斯往前走一步，大地就裂一道。他把倒鉤長槍往地上一插——一整排岩刺從地底竄出來，往城門直衝過去。）'), 奧('（長槍在地上一頓）——英靈殿！'),
            nar('（英靈戰士們舉起圓盾，排成一道牆，擋住岩刺。盾牆被撞得往後滑了十幾步。）'), 奧('（獨自走出盾牆，長槍斜指著伊阿珀托斯）……刺穿者。'), nar('（石盔底下，只看得到一張緊閉的嘴。）'), 奧('我的槍，不會刺偏。')) },
          { fn: () => { const n = m.C.ia; n.clip = n.u.act.ia_hurt; fx(n, 'holy_trail', 40); fx(n, 'stone_crack', 40); }, say: L(nar('（奧丁擲槍。長槍在空中拉出一道金光，正中伊阿珀托斯的石盔——石盔碎開，槍尖從後腦穿出去。英靈戰士歡呼。）'), nar('（伊阿珀托斯沒有倒。）'),
            nar('（他伸手，把插在頭上的長槍慢慢拔出來。石頭的臉上，裂縫裡透出紫光。他把槍反手一擲——）')) },
          { fn: () => { const n = m.C.ia; n.clip = n.u.act.ia_idle; C.od.x -= 120; fx(C.od, 'drop_dust', 40); G.SC.shake = 8; }, say: L(nar('（奧丁接住自己的槍，被槍上的力氣推得往後滑，一路滑進岩地裡，半個身體被埋進碎石。）'), 芙('奧丁！'), 奧2('（從碎石裡撐起來，嘴角流血）……不錯。很久沒有被自己的槍打到了。')) },
          { fn: () => { const n = m.C.hy; n.clip = n.u.act.hp_skill1; for (let i = 0; i < 4; i++) fx({ x: 500 + i * 120, y: 560, face: -1 }, 'holy_strike', 40); }, say: L({ do: () => { if (G.SZFX) G.SZFX.cue('hypLance'); } }, nar('（許珀里翁抬起手。背後的日輪轉起來，射出一道一道白色的光矛，往城門落下。）'), 宙('（往上一跳，雷光在空中炸開）——奧林匹斯！'),
            nar('（奧林匹斯戰士們舉起銅盾，光矛打在盾上，銅盾一面一面熔掉。）'), 宙('（落在許珀里翁面前）……叔叔。'), 許('（第一次開口，聲音像正午的太陽一樣刺眼）……宙斯。你長大了。'), 許('你把我們推進黑暗的那一天，我發過誓。我要讓你也嘗嘗，看不見光的滋味。'),
            宙('（舉手，雷霆在掌心凝成一根長矛）……那你應該先看清楚，我手上拿的是什麼。')) },
          { fn: () => { const n = m.C.hy; fx(n, 'lightning_strike', 50); n.clip = n.u.act.hp_hurt; G.SC.shake = 10; }, say: L({ do: () => { if (G.SZFX) G.SZFX.cue('zeusBolt'); } }, nar('（宙斯擲出雷矛。雷劈在許珀里翁背後的日輪上——日輪從中間裂成兩半。）'), 雅('（握拳）父親！')) },
          { fn: () => { const n = m.C.hy; n.clip = n.u.act.hp_skill2; fx(C.zs, 'fire_burst', 60); }, say: L(nar('（裂成兩半的日輪，沒有掉下來。兩半同時燒起白色的火，從左右兩邊夾向宙斯。）'), nar('（宙斯被白火吞沒。火散開的時候，他半邊身體焦黑，單膝跪在地上。）'), 雅('——父親！！'),
            宙('（撐著站起來）……沒事。（咳出一口煙）……叔叔，你的火，還是那麼燙。')) },
          { fn: () => { const n = m.C.hy; n.clip = n.u.act.hp_idle; TITAN(m, 'kr', 'b_sz_kronos', 'kr_walk', '克洛諾斯', 1100, 520, 1.6); fx({ x: 975, y: 520, face: -1 }, 'dark_wave', 60); }, wait: 10 }, { until: () => m.C.kr && m.C.kr.u, late: () => 0, wait: 300 },
          { fn: () => { const n = m.C.kr; n.clip = n.u.act.kr_idle; }, say: L({ do: () => { const S = G.SZFX; if (!S) return; const b = S.need('克洛諾斯', 'b_sz_kronos', 3.6, 380); S.arrive(b ? b.x : H.x + 320, b ? b.y : H.y - 60, { roar: 1, shake: 14, h: 3.6, top: 'dark_wave', top2: 'holy_burst' }); } }, nar('（大門裡，灰色的光往外推了一步。一個比山還高的老人，慢慢走出來。灰色的鬍子和頭髮，末端像煙一樣散開。全身是龜裂的大理石和青銅，裂縫裡全是紫光。手腕上掛著斷掉的鐐銬，手上握著一把跟他一樣高的彎鐮刀。胸前，嵌著一個裂開的青銅日晷，正在慢慢轉。）'),
            nar('（他每走一步，四周的聲音就慢一拍。）'), 克('……兒……子。'), 宙('（站直，焦黑的那半邊身體在發抖）……父親。'), 克('你……把我……關進……黑暗。'), 克('我在……黑暗裡……數時間。……一……二……三……'), 克('數到……忘了……為什麼要數。'),
            克('（低頭，看著宙斯）……預言……還記得嗎……'), 克('「你的孩子……會推翻你。」'), 克('我……沒有吞下你。……所以……我輸了。'), 克('這一次……（鐮刀慢慢舉起來）……我不會……再漏掉。'), 宙('（雷光從全身炸開）——奧丁！'), 奧2('（從碎石裡衝出來，長槍對準日晷）——在！')) },
          { fn: () => { const n = m.C.kr; fx(n, 'lightning_strike', 50); fx(n, 'holy_trail', 40); n.clip = n.u.act.kr_hurt; G.SC.shake = 12; }, say: L(nar('（雷霆和長槍，同時打在克洛諾斯胸前的日晷上。日晷上，裂開第二道縫。）'), 克('（低頭看著胸口的裂縫，很久）……好……'), 克('……很好……')) },
          { fn: () => { const n = m.C.kr; n.clip = n.u.act.kr_skill3 || n.clip; fx(n, 'holy_burst', 60); }, say: L(nar('（日晷亮了。——所有的聲音都消失了。）'), { do: () => { if (G.SZFX) G.SZFX.cue('timeStop'); } }, nar('（風停在半空。英靈戰士舉到一半的盾停住。雅典娜往前衝的腳步停住。從天上落下的光點停住。宙斯停住。奧丁停住。）'),
            nar('（只有克洛諾斯在動。他慢慢地，慢慢地，彎下腰，伸出手，抓住宙斯。他張開嘴。）'), nar('（停住的世界裡，只有一個人的眼睛還在動——奧丁唯一的那隻眼睛。）'), 奧2('（用盡全身的力氣，手指動了一下）……'),
            nar('（長槍從奧丁手上飛出去——慢得像在水裡——刺進克洛諾斯抓著宙斯的那隻手腕。時間，重新開始流。克洛諾斯的手一鬆。宙斯掉下來。）'), 克('（看著手腕上的長槍，又看著奧丁）……你……也有……一隻眼睛……在數時間……')) },
          { fn: () => { const n = m.C.kr; n.clip = n.u.act.kr_attack1; G.SC.shake = 14; fx(C.zs, 'kick_impact', 40); fx(C.od, 'kick_impact', 40); C.zs.x = 240; C.od.x = 180; }, wait: 30 },
          { fn: () => { const n = m.C.kr; n.clip = n.u.act.kr_idle; }, say: L({ do: () => { if (G.SZFX) G.SZFX.cue('scythe'); } }, nar('（鐮刀一揮。奧丁和宙斯，一起被打飛——飛過深谷、飛過結界的廢墟，重重摔在香格里拉的城門前。）'), nar('（芙蕾雅衝過去抱住奧丁。雅典娜跪在宙斯旁邊。）'), 雅('父親……父親！'),
            宙('（躺在地上，看著天空，喘氣）……哈。'), 宙('……還是……打不過。'), 奧2('（咳出血，笑了一下）……我們兩個加起來……也只打裂他一道縫。'), 奧2('（轉頭，看著蒼真）……人間的劍士。'), 奧2('……換你了。')) },
          { fn: () => { bGone(m, 'ia'); bGone(m, 'hy'); bGone(m, 'kr'); }, wait: 2 }],
        done: () => flag('sz19_gods') }),
      fn('SZ39', '無盡深淵：雙泰坦', { near: null, cast: NORNS(700).concat([LIa([560, 660])]),
        beats: (C, m) => [{ fn: () => { TITAN(m, 'ia', 'b_sz_iapetus', 'ia_idle', '伊阿珀托斯', 1000, 600, 1.4); TITAN(m, 'hy', 'b_sz_hyperion', 'hp_idle', '許珀里翁', 1180, 620, 1.4); }, wait: 5 }, { until: () => m.C.ia && m.C.ia.u, late: () => 0, wait: 300 },
          { say: L(nar('（克洛諾斯沒有追。他站在門前，閉上眼睛，像在等什麼。許珀里翁和伊阿珀托斯，一左一右，往城門走過來。）'), 兀('（站到蒼真左邊）過去，我替你擋著。'), 薇('（站到右邊）此刻，我跟你站在一起。'), 詩('（站在他身後）……未來，我們一起去看。'),
            李('（拔劍，看著兩個巨人）……我不記得以前有沒有打過這麼大的。'), 李('（笑）應該沒有。不然我會記得。'), X('……蒼真。我在這裡。'), 許('（看著蒼真，日輪的兩半在背後燒）……凡人。'), 許('眾神之父都倒下了。你又是什麼？'), 蒼('……神社的劍士。'),
            伊阿('（石臉上的嘴，第一次動了）……凡人……會死。'), 伊阿('我是……「會死」的那個泰坦。……我知道……你們有多脆弱。'), 李('脆弱的東西，才知道要怎麼活下去吧。')) },
          { fn: () => { bGone(m, 'ia'); bGone(m, 'hy'); }, wait: 2 }, allyFight(m, 'li', U_LI, '李長歌')] }),
      bossStep('SZ39', 'sz_hyperion', '無盡深淵：打倒許珀里翁', [1100, 620]),
      fn('SZ39', '無盡深淵：日輪熄滅', { near: null, cast: [], beats: () => [{ say: L(許('（日輪熄滅）……又……看不見光了……')) }] }),
      bossStep('SZ39', 'sz_iapetus', '無盡深淵：打倒伊阿珀托斯', [1000, 620]),
      fn('SZ39', '無盡深淵：時間之王', { near: null, cast: NORNS(700).concat([{ k: 'ly', u: U_LY, name: '黎鳶', at: [820, 660], face: 1 }]),
        beats: (C, m) => [{ fn: () => TITAN(m, 'kr', 'b_sz_kronos', 'kr_idle', '克洛諾斯', 1100, 560, 1.6), wait: 5 }, { until: () => m.C.kr && m.C.kr.u, late: () => 0, wait: 300 },
          { say: L(伊阿('（跪下，石盔滾落）……刺穿……我的……是凡人……'), { do: () => { const S = G.SZFX; if (S) S.need('克洛諾斯', 'b_sz_kronos', 3.6, 380); } }, nar('（兩個泰坦倒在門前，身體一點一點變回石頭。）'), 克('（睜開眼睛）……終於……'), 克('……輪到……我了。'),
            nar('（克洛諾斯往前走。每走一步，地上的草就枯掉、又長出來、又枯掉。）'), 克('……凡人。'), 克('我在……黑暗裡……數了……很久……'), 克('一個……東方的女孩……一直在叫……「媽媽」……（看向黎鳶）……是妳。'), nar('（黎鳶愣住了。）'),
            克('妳的血……開了門。……謝謝。'), 黎('（握緊墜子，發抖，然後往前一步）……那我就用這個血，把門關回去。'), 克('（第一次，笑了。笑聲很慢、很老）……很多人……說過……一樣的話。'),
            兀('（往前一步）……時間之王。'), 兀('我是「過去」。'), 薇('我是「現在」。'), 詩('（摘下薄紗）……我是「未來」。'), 兀('你的鐮刀割的是時間。'), 兀('那就看看——割不割得斷，我們三個織的線。')) }, { fn: () => bGone(m, 'kr'), wait: 2 }] }),
      lockBoss('SZ39', 'sz_kronos', '無盡深淵：擋住克洛諾斯', [1100, 600], 0.05, [
        [0.7, [nar('（日晷亮了。世界停住——）'), 兀('（雙手抓住一根看不見的線）……過去，留住！'), 薇('此刻……不准停！'), 詩('未來——繼續走！'), nar('（三女神手上的線一起發光。停住的世界裡，蒼真和他身邊的人，還能動。）')]],
        [0.4, [{ do: () => { const S = G.SZFX; if (!S) return; const b = S.need('克洛諾斯', 'b_sz_kronos', 3.6, 380), x = b ? b.x : H.x + 260, y = b ? b.y : H.y; S.dash(H, x - 90, y, { trail: 'holy_trail', end: 'bone_crush', how: 'light' }); S.later(14, () => { S.burst(x, y - 150, 'cross_cut', 40); S.burst(x, y - 150, 'holy_burst', 50); }); } }, nar('（蒼真的刀砍在日晷的第二道縫上。日晷整個碎開。）'), 克('（低頭看著碎掉的日晷）……時間……'), 克('（抬頭，裂縫全亮，聲音第一次變快）——我不要再數了！！')]],
        [0.15, [克('……我吞下……五個孩子……'), 克('……再吞……幾個……也一樣……')]]]),
      fn('SZ39', '無盡深淵：最後一擊', { near: null, cast: [{ k: 'ly', u: U_LY, name: '黎鳶', at: [940, 560], face: 1 }, LIa([700, 640])],
        beats: (C, m) => [{ fn: () => { allyDrop('li'); flag('sz19_kronos_fight'); TITAN(m, 'kr', 'b_sz_kronos', 'kr_down', '克洛諾斯', 1150, 600, 1.6); }, wait: 5 }, { until: () => m.C.kr && m.C.kr.u, late: () => 0, wait: 300 },
          { say: L({ do: () => { const S = G.SZFX; if (!S) return; const k = S.need('克洛諾斯', 'b_sz_kronos', 3.6, 380); S.pose && 0; if (k) S.kneel(k); } }, nar('（克洛諾斯跪下一隻膝蓋。他看著門前的黎鳶——她已經站在門口，雙手按在青銅門上，想把門推回去。）'), 克('……鑰匙……'), 克('（舉起鐮刀，用最後的力氣，往黎鳶揮下去）——'), 蒼('黎鳶——！！'), nar('（太遠了。來不及。）')) },
          { fn: () => { const n = m.C.kr; if (n.u) n.clip = n.u.act.kr_attack2; if (trustLuo()) { fx({ x: 975, y: 500, face: 1 }, 'blood_trail', 50); HW().add(U_LUO, 1000, 570, '洛千機', {}).then(o => { if (!o) return; o.sz = 1; o.szGhost = 1; m.C.lu = o; m.ns.push(o); o.face = 1; }); }
              else { npcGo(C.li, 1000, 570); } }, wait: 30 },
          { say: L(() => trustLuo() ? [{ do: () => { const S = G.SZFX; if (!S) return; const b = S.need('克洛諾斯', 'b_sz_kronos', 3.6, 380), x = b ? b.x : H.x + 300; S.burst(x + 200, H.y - 60, 'blood_trail', 50); S.later(8, () => S.burst(x, H.y - 80, 'fire_burst', 40)); } }, nar('（門裡的灰色深處——洛基跌下去的那個方向——突然衝出一道紅色的光。）'), nar('（光落在黎鳶前面，變成一個紅頭髮的身影——洛千機。半透明的，像隨時會散掉。）'), nar('（洛千機抓起掉在地上的一根鐵鍊，擋在黎鳶前面。）'),
              { do: () => { const S = G.SZFX; if (!S) return; const n = S.who('洛千機') || S.who('黎鳶'), x = n ? n.x : H.x + 200, y = n ? n.y : H.y; S.burst(x, y - 120, 'cross_cut', 40); S.later(6, () => { S.burst(x, y - 100, 'holy_burst', 60); G.hitstop = 10; G.SC.shake = 10; }); } }, nar('（鐮刀砍在鐵鍊上。鐵鍊斷了。洛千機的身影，從肩膀到腰，裂開一道光。）'), 洛('（回頭，對黎鳶笑——跟官道上第一次見面一模一樣）……喲。'), 洛('沒事吧，小姑娘？'), 黎('（哭出聲）……洛千機……'), 洛('（看向蒼真）……我說過的吧。'),
              洛('你信我的那一部分……不是假的。'), 洛('（身影慢慢散開，還在笑）……以前替妳扛布包。這次……換我扛這個。')]
            : [nar('（李長歌衝了出去。他什麼都不記得，可是他的腳，比他的腦子快。）'), nar('（軒轅劍擋在鐮刀前面。劍身上的日月星辰，裂開一道縫。）'), 李('（被鐮刀的力氣壓得膝蓋陷進地裡，回頭看黎鳶）……我不知道妳是誰。'), 李('可是劍說，要護著妳。'), 黎('（哭著用力推門）……謝謝……')]) },
          { fn: () => { if (trustLuo()) { const o = m.C.lu; if (o) { fx(o, 'blood_burst', 40); fx(o, 'holy_glint', 50); AMB().remove(o); delete m.C.lu; } flag('sz19_luo'); } else flag('sz19_li'); }, say: L(() => trustLuo() ? [nar('（洛千機散成紅色的光點。光點往門裡的深處飛回去，越飛越遠。）'), nar('（很深很深的地方，傳來一聲很輕的笑。）'), say('sz_loki_abyss', '（聲音）……那一半……真吵啊。')] : null) },
          { fn: () => { const o = Q.stand({ who: '宙斯' }, 1240, 610, m); if (o) { o.face = -1; m.C.zs = o; } }, wait: 15 },
          { say: L(nar('（克洛諾斯的鐮刀，停在半空。一隻焦黑的手，從後面抓住了鐮刀柄。）'), 宙('（半邊身體焦黑，站在克洛諾斯背後，每一步都在晃）……父親。'), 克('（慢慢轉頭）……兒……子……'),
            宙('（握著鐮刀柄，雷光一點一點從手掌爬上去）……你說，你數到忘了為什麼要數。'), 宙('我告訴你為什麼。'), 宙('因為你怕。'), 宙('（聲音在抖）……你怕預言。我也怕。我怕了幾千年，怕自己有一天變成你。'),
            宙('（雷光爬滿整把鐮刀）可是有一個凡人跟我說——我講到兄弟姊妹的時候，手在抖。'), 宙('（抬頭，看著父親的臉）……你吞下我們的時候，手有沒有抖？'), nar('（克洛諾斯沉默。很久很久。）'), 克('…………有。'), 宙('（閉上眼睛）……那就夠了。'), 宙('父親。'), 宙('回去吧。'),
            奧2('（從另一邊走過來，撿起插在克洛諾斯手腕上的長槍，站到宙斯旁邊）……一起。')) },
          { fn: () => { fx(m.C.kr, 'lightning_strike', 50); fx(m.C.kr, 'holy_trail', 40); G.SC.shake = 10; }, say: L(nar('（雷霆和長槍，同時把鐮刀從克洛諾斯手上打落。鐮刀落進門裡。）')) }],
        done: () => flag('sz19_zeus') }),
      fn('SZ39', '無盡深淵：關門', { near: null, cast: [{ k: 'ly', u: U_LY, name: '黎鳶', at: [940, 560], face: 1 }, standIn('nw', 'nuwa', '女媧', [880, 520], 1), standIn('fx', 'fuxi', '伏羲', [1010, 520], -1), LIa([700, 640]), KG([600, 620], 1), { k: 'zs', who: '宙斯', at: [1240, 610] }, { k: 'at', who: '雅典娜', at: [1160, 640] }],
        beats: (C, m) => [{ fn: () => TITAN(m, 'kr', 'b_sz_kronos', 'kr_idle', '克洛諾斯', 1100, 520, 1.6), wait: 5 }, { until: () => m.C.kr && m.C.kr.u, late: () => 0, wait: 300 },
          { say: L(媧('（飛到黎鳶身後，手放在她背上）孩子。'), 羲('（飛到另一邊）……五件。'), nar('（蒼真把東皇鐘、昊天塔、盤古斧放在門前。李長歌把軒轅劍插在地上。壺公打開胸口，捧出煉妖壺。）')) },
          { fn: () => { for (let i = 0; i < 5; i++) fx({ x: 940 + Math.cos(i * 1.256) * 120, y: 580 + Math.sin(i * 1.256) * 40, face: 1 }, 'holy_glint', 60); fx(C.ly, 'holy_burst', 60); pose(C.ly, 'lift'); }, say: L(nar('（五件神器同時亮起來。光聚在黎鳶手上。）'),
            黎('（手按在門上，閉上眼睛）……'), 黎('（聲音不是她自己的，又是她自己的——很老，又很年輕）……天在上。'), 黎('……地在下。'), nar('（黎鳶的髮辮飄起來。墜子上的小石斧，跟門前的盤古斧，一起發出一樣的光。）'),
            媧('（眼淚掉下來）……哥哥。'), 羲('（握住女媧的手）……他回來了。在她身上。'), 黎('（往前推）——人，站在中間！'), nar('（青銅大門，開始往回闔。）')) },
          { say: L(nar('（克洛諾斯站在門裡，沒有抵抗。他看著宙斯。）'), 克('……兒子。'), 宙('……父親。'), 克('預言……說……你的孩子……也會……推翻你。'), 宙('……我知道。'), 克('（看著宙斯身邊的雅典娜）……那就……讓她推吧。'), 克('……不要……吞下去。'),
            nar('（宙斯說不出話，只是點頭。）'), nar('（克洛諾斯轉身，往門裡的灰色深處走回去。很慢。很慢。）')) },
          { fn: () => { bGone(m, 'kr'); F().sz_abyss = 0; delete F().sz_abyss; G.SAVE.markDirty(); G.SC.shake = 16; fx({ x: 975, y: 500, face: 1 }, 'holy_burst', 70); }, say: L(nar('（門關上了。）'), nar('（喀。）')) },
          { fn: () => pose(C.ly, 'idle'), say: L(nar('（安靜。很久很久的安靜。）'), nar('（然後——香格里拉的城牆上，有人歡呼了一聲。是昭寧的聲音。然後是天京的兵、墨家的小鈴、英靈戰士、奧林匹斯的戰士……整座城都在喊。）'),
            黎('（膝蓋一軟，坐在地上。髮辮落下來。她看著自己的手）……關上了。'), X('（衝過去抱住她）……關上了……關上了……！'), 李('（拔起軒轅劍，看著劍身' + (trustLuo() ? '' : '上的裂痕') + '）……結束了？'), 蒼('……嗯。'), 李('（笑）那就好。……我好像，很想喝一杯。')) },
          { fn: () => { const o = Q.stand({ who: '奧丁' }, 760, 600, m); if (o) m.C.od = o; for (const [k, w, x] of [['ur', '兀兒德', 840]]) { const s = Q.stand({ who: w }, x, 620, m); if (s) m.C[k] = s; } }, wait: 15 },
          { say: L(奧('（走到深谷邊，往下看。很久）……洛基呢？'), nar('（深谷底下，只有關上的青銅大門。門前的岩地上，什麼都沒有。）'), 雅('他跌下去的時候，門還開著。……他被關進去了嗎？'), 兀('（攤開洛基的線，臉色變了）……沒有。'),
            兀('線還在動。不在門裡面——在門外面。很深的地底，往東北走。'), 羲('（閉上眼睛，聽了一會兒）……深淵有三個名字，底下是同一個地方。北方的樹根、西方的冥界、我們的高原……'), 羲('還有那些通著地底的火山。'), 媧('（猛地抬頭）……長白山。'),
            媧('天池底下的火，也通到這裡。他要是從地底爬，最近的出口——'), X('……凌寒仙子壓著的那個火口！'), 奧('（握緊長槍）我去追。'), 媧('（搖頭）來不及了。從這裡到長白山，就算是你的渡鴉也要飛一天一夜。'),
            媧('（看著東北的天空，聲音很輕）……而且，那條路上，已經有人守著了。'), 媧('守了幾千年。一步都沒有離開過。'), 羲('（看著女媧）……妳要去？'), 媧('嗯。（看著蒼真）跟我來。'), 媧('……我要去接我的石頭。順便，把那個愛笑的傢伙帶回來。')) }],
        done: () => { flag('sz19_done'); flag('sz_loki_lost'); G.UI.toast('任務更新：長白山天池'); } })] });

  /* ======================= 尾聲（台詞稿 2026-12-16_0910_SZ_EPILOGUE_SCRIPT_v1 v1.1） ======================= */
  const 伊莎 = t => say('伊莎貝拉', t), 獵3 = t => say('九黎獵手', t), 太2 = t => say('takichi', t), 孫 = t => say('magoroku', t), 文 = t => say('fumiya', t), 梅 = t => say('umeno', t), 雪2 = t => say('yuki', t), 道 = t => say('doman', t);
  const LH2 = at => ({ k: 'lh', u: SI.linghan.u, name: '凌寒仙子', at, face: -1 }), split = () => F().sz_trust === 1, gdTrue = () => !!F().gd_true;
  const iceLoki = (m, x, y) => { const n = bStand(m, 'lk', 'b_sz_ab_loki', 'al_idle', '洛基', x, y, -1, 1.0); n.szIce = 1; return n; };
  (function ice() { const d0 = G.drawNpc; if (!d0) return setTimeout(ice, 80); G.drawNpc = function (n) { if (!n || !n.szIce) return d0.apply(this, arguments); const r = d0.apply(this, arguments);
      if ((G.t + (n.x | 0)) % 20 === 0) try { G.YSK.ELFX.go({ x: n.x, y: n.y, face: 1 }, 'ice_spires', n.x, n.y - 10, { g: 1 }, 30); } catch (e) {} return r; }; })();   /* 冰封的洛基：用現有冰柱粒子罩著 */
  Q.add({ id: 'szep', ch: 17, main: true, after: 'sz19', title: '尾聲', desc: '女媧說：去長白山，接她的石頭——順便把那個愛笑的傢伙帶回來。', reward: { exp: 8000, gold: 6000 },
    steps: [
      fn('SZ13', '長白山・天池岩漿洞：冰裡的火', { near: null, cast: [LH2([760, 600]), standIn('nw', 'nuwa', '女媧', [520, 600], 1), { k: 'ly', u: U_LY, name: '黎鳶', at: [440, 650], face: 1 }],
        beats: (C, m) => [{ fn: () => iceLoki(m, 980, 560), wait: 5 }, { until: () => m.C.lk && m.C.lk.u, late: () => 0, wait: 300 },
          { say: L(nar('（岩漿洞。熔岩已經不翻了，安安靜靜地發著暗紅的光。）'), nar('（冰牆前，凌寒仙子站著——她從冰裡走出來了。白髮、白衣、冰藍色的眼睛。腳下的冰，一步一步，結得很穩。）'), nar('（她身後，一根新的冰柱。冰柱裡封著一個紅金色頭髮的男人，眼睛閉著，嘴角還掛著笑。）'),
            凌('（看到他們，眼睛彎了一下）……你們來了。'), 凌('山底下的火，昨天晚上突然安靜了。我想，是門關上了。'), 凌('然後，火口裡爬出一個人。（看著冰柱）……一邊爬，一邊在笑。'), 凌('我認得他的眼睛。他用我的樣子，騙過你們。'), 凌('所以，我就把他凍住了。'),
            X('凌寒仙子……您可以走出冰牆了？'), 凌('火睡了。我就醒了。……好久沒有用腳走路，有點不習慣。')) },
          { fn: () => npcGo(C.nw, 680, 600), wait: 30 },
          { say: L(nar('（女媧從蒼真身後飄出來。她停在凌寒面前。）'), 凌('（看著女媧，很久）……我……好像見過妳。'), 媧('（眼淚掉下來）……嗯。'), 媧('很久很久以前。天裂開的那一年。我用五色的石頭補天。'),
            媧('補完了，剩下一塊。我捨不得丟，把它放在北邊最高的山頂上，讓它看看我們補好的天。'), 媧('然後……我就忘了它。幾千年。'), nar('（凌寒低頭，看著自己的手——手心裡，有五種顏色的光在流。）'), 凌('……那塊石頭，是我。'), nar('（女媧點頭，說不出話。）'),
            凌('（很久沒說話，然後輕輕笑了）……原來我原本，是天的一部分。'), 凌('妳把我放在山頂上，是想讓我看天。'), 凌('我看了。……很漂亮。謝謝妳。'), 媧('（抱住她）……對不起。對不起……'), 凌('（愣了一下，然後慢慢把手放在女媧背上）……不用道歉。'), 凌('我在這裡，一直都很好。')) },
          { say: L(() => split() ? [nar('（冰柱裡，洛基的眼睛睜開了。）'), 基('（隔著冰，聲音悶悶的）……好冷。'), 基('（看著凌寒）我用妳的臉騙人的時候，沒想到妳會親手把我抓起來。'), 蒼('（走到冰柱前）……洛千機。'),
              基('（笑）洛千機已經不在了。他本來就是我的一部分，現在合回來了。'), 蒼('門前，有一道紅色的光，替黎鳶擋下了鐮刀。'), 蒼('他說，「以前替妳扛布包，這次換我扛這個」。'), 基('（笑容停了一下）……那傢伙，最後還是自己跑出來亂來。'),
              蒼('你在高原上說——「你信我的那一部分，不是假的」。'), 蒼('我信過的那個人，現在也還在。'), 蒼('在官道上跟我們比誰先打完山賊的、替黎鳶扛布包的、在屋頂上問我信不信命的……'), 蒼('那個人，不是你的「鋪路」。那就是他。'),
              nar('（冰柱裡，洛基沒有說話。他的影子——在冰柱裡——慢慢分成了兩個。一個是紅金色的頭髮，眼睛冷冷的。一個是紅色的頭髮，眼睛在發抖。）'), 凌('（往後退了一步）……他在裂開。'), 媧('（看著冰柱，輕聲）……不是裂開。是有一半，自己想走出來。'),
              基('（咬著牙）……給我回來！你是從我身上分出去的，離開我，你撐不了多久！'), say('洛千機的聲音', '（很輕）……我知道。'), say('洛千機的聲音', '可是，被信過一次……就不想再回去了。')]
            : [基('（冰柱裡，眼睛睜開）……好冷。'), 基('（看著蒼真）劍士，你從頭到尾都沒信過我。……你是對的。'), 基('別擺那種臉。我不會求饒。要送我回深淵，就快點。')]) },
          { fn: () => { if (!split()) return; fx(m.C.lk, 'stone_crack', 40); HW().add(U_LUO, 900, 600, '洛千機', {}).then(o => { if (!o) return; o.sz = 1; o.szGhost = 1; m.C.lu = o; m.ns.push(o); o.face = -1; fx(o, 'blood_trail', 40); }); }, wait: 20 },
          { say: L(() => split() ? [nar('（冰柱上，裂開一道縫。一道紅色的光，從縫裡慢慢流出來，在冰牆前，變成一個半透明的紅髮槍客。）'), 洛('（看著蒼真，笑——那個笑，跟官道上一模一樣）……喲。'), 洛('……又見面了。'),
              黎('（衝上去，又停住，不知道能不能碰他）……洛千機……'), 洛('（伸手，輕輕拍了一下她的頭——手穿過去了，可是她感覺到了）……小姑娘。妳的墜子，收好了嗎？'), nar('（黎鳶點頭，哭出來。）'),
              基('（冰柱裡，冷冷地看著他）……好啊。你就去當他們的好人吧。'), 基('我不會變。不會道歉，也不會後悔。')] : null) }],
        done: () => { F().ep_split = split() ? 1 : 0; flag('ep_changbai'); G.SAVE.markDirty(); } }),
      fn('SZ39', '香格里拉・大門：送回去', { near: null, cast: [LH2([900, 560]), { k: 'od', who: '奧丁', at: [640, 620] }, { k: 'zs', who: '宙斯', at: [560, 640] }, standIn('fx', 'fuxi', '伏羲', [760, 580], -1)],
        beats: (C, m) => [{ fn: () => iceLoki(m, 1020, 560), wait: 5 }, { until: () => m.C.lk && m.C.lk.u, late: () => 0, wait: 300 },
          { fn: () => { fx(C.lh, 'holy_burst', 60); F().sz_abyss = 1; G.SAVE.markDirty(); }, say: L(nar('（香格里拉。深谷底下的青銅大門，緊緊地關著。凌寒仙子站在門前，把手按在門上。五種顏色的光，從她手心流進門裡。）'), 羲('……門認得她。女媧的石頭，是補天的。關門的時候，用的也是天的力量。'),
            nar('（門，開了一條很細很細的縫。縫裡，是灰色的、很老的光。）'), 凌('（推著冰柱，往縫的方向走）……該回去了。'), 基('（冰柱裡，看著眾神。看著奧丁、宙斯、三女神、雅典娜、須佐之男）'), 基('……全都來了。為了送我一個，來了這麼多神。'),
            基('（看著奧丁）老哥。這次又是你贏了。'), 奧('我沒有贏。……我只是又失去了一個兄弟。'), nar('（洛基的笑容僵了一下，然後轉開頭。）'), 基('（看著蒼真）劍士。這次算你們贏。'), 基('可是我會在深淵底下等。等你們哪天守不住這扇門，我就再爬上來。'),
            蒼('……那我們就一直守著。'), 基('（笑）……那就試試看吧。')) },
          { fn: () => { npcGo(m.C.lk, 975, 470); fx(m.C.lk, 'dark_wave', 50); }, wait: 30 },
          { fn: () => { bGone(m, 'lk'); delete F().sz_abyss; G.SAVE.markDirty(); for (let i = 0; i < 5; i++) fx({ x: 860 + i * 60, y: 560, face: 1 }, 'holy_glint', 60); }, say: L(nar('（冰柱滑進縫裡。縫關上了。）'), nar('（門關上的那一刻，門前的地上，浮起五道很淡的光：鼎、印、鏡、石、琴的形狀。）'), X('……神器？'),
            凌('（看著那五道光）……它們被用掉了。開門的時候。'), 凌('可是器魂還在。'), nar('（五道光慢慢往下沉，沉進地裡，消失了。）'), 凌('……它們去了一個我們到不了的地方。'), 凌('如果有一天，有人把它們留下的紋路全部找齊——（看著蒼真）……我就替那個人打開那個地方的門。'),
            () => F().sz_pill === 'jiang' ? 姜2('（按著手心的燙痕）……燙痕，涼了。鼎……睡了。') : nar('（門關上的同時，很遠很遠的神農架，一個睡了很久的少女，手指動了一下。）')) }],
        done: () => flag('ep_seal') }),
      fn('SZ38', '香格里拉：眾神', { near: null, cast: [{ k: 'od', who: '奧丁', at: [700, 600] }, { k: 'fy', who: '芙蕾雅', at: [600, 620] }, { k: 'zs', who: '宙斯', at: [1000, 600] }, { k: 'at', who: '雅典娜', at: [1100, 620] }, standIn('nw', 'nuwa', '女媧', [860, 560], -1), standIn('fx', 'fuxi', '伏羲', [940, 570], -1), KG([480, 640], 1), { k: 'ql', u: U_QL, name: '禽小鈴', at: [400, 650], face: 1 }],
        beats: (C, m) => [{ fn: () => { if (split()) HW().add(U_LUO, 780, 640, '洛千機', {}).then(o => { if (!o) return; o.sz = 1; o.szGhost = 1; m.C.lu = o; m.ns.push(o); }); }, wait: 15 },
          { say: L(() => split() ? [nar('（洛千機半透明地站在城門口，不知道該站在哪裡。）'), 奧('（拄著長槍走過來，獨眼看著他很久）……你。'), 洛('……老哥。（停了一下）……我是說，奧丁大人。'), 奧('（哼了一聲）叫老哥就好。我們流過血、立過誓。……你也有份。'),
              奧('洛基做的事，你也做了一半。'), 洛('（低頭）……嗯。'), 奧('跟我回去。'), 奧('世界樹的根，被巨人踩壞了很多。三女神的泉水，被深淵的風弄髒了。英靈殿的屋頂，漏了三百年沒人修。'), 奧('……你去做。一件一件做。做到我覺得夠了為止。'),
              洛('（抬頭）……那要做多久？'), 奧('（轉身）我也不知道。……可能很久。'), 兀('（走過來，攤開那卷線——洛千機的那一股，亮亮的，正在一點一點變長）……他的命運，又開始往前走了。'), 薇('此刻，他很害怕。可是……他在笑。'),
              詩('（摘下薄紗，看了他一眼，又戴回去）……未來，我不看。讓他自己走。'), 洛('（看著蒼真，看著黎鳶，看著' + (xueHere() ? '小雪' : '白丸') + '）……那我走囉。'), 洛('（舉起手——槍不在了，他只是揮了揮）……下次見面，請我喝一杯。')] : null) },
          { fn: () => { if (m.C.lu) { npcGo(m.C.lu, 200, 600); } }, wait: 10 },
          { say: L(奧('（對蒼真）……上一次，我向你借刀。這一次，是你們替我們守住了這扇門。'), 奧('諸神黃昏沒有消失，只是又往後延了。……這一次，延得很久很久。'), 芙('小雪，下次來北方，帶飯糰。……很多很多。'),
            兀('過去，我替你記著。'), 薇('此刻，你心跳得很穩。……打完記得回來，我們給你泡茶。'), 詩('（握著阿斯蒙德的手）我們活著走下來了。'), 阿斯('（笑）嗯。活著。'),
            宙('（半邊身體還纏著繃帶，站在城牆邊，看著深谷）……父親最後說，「不要吞下去」。'), 宙('（轉向雅典娜，很久）……雅典娜。'), 雅('是，父親。'), 宙('……以後，妳想推，就推吧。'), 雅('（愣住，然後笑了）……父親的意思是？'), 宙('（扭頭）……沒有什麼意思。'),
            雅('（對蒼真小聲）父親的意思是，「我不怕了」。'), 宙('（對蒼真）凡人的劍士。奧林匹斯的競技場，隨時歡迎你回來。……下次來，我不會手下留情。'),
            媧('（摸著盤古斧）……哥哥的血，回來了一次。在那個孩子身上。'), 羲('（看著黎鳶）我們會回崑崙。繼續等。'), 媧('……不。這次不是等。'), 媧('（笑）這次，是去看。去看她。去看長白山的石頭。去看這片大陸，被你們走過的地方。'),
            壺('（機關身體坐在城門口，讓禽小鈴修膝蓋）我？我跟小鈴回墨家的谷。'), 壺('看了幾千年的壺，換人看看我吧。'), 鈴('老爺爺的膝蓋又壞了！這次是第七次！'), 守2('（站在旁邊）……壞了就修。修好了，就守。')) }],
        done: () => { if (split()) flag('ep_luo_north'); flag('ep_gods'); } }),
      fn('SZ28', '醉仙湖・客棧：兩碗酒', { near: null, cast: [LIa([760, 640]), { k: 'ly', u: U_LY, name: '黎鳶', at: [600, 660], face: 1 }],
        beats: (C, m) => [grabInn(m, [880, 620]), { until: () => m.C.ls && !m.C.ls.march, late: () => 0, wait: 240 },
          { say: L(nar('（醉仙湖。湖面很平。客棧裡，李長歌坐在老位置。）'), nar('（柳三娘端來兩碗酒。一碗放在他面前，一碗放在對面的空位上。）'), 李('（看著對面那碗）……我叫了兩碗嗎？'), 三('（背對著他）……你每次都叫兩碗。'), 李('給誰的？'), 三('（停了很久）……你沒說過。'),
            李('（看著那碗酒，很久）……那就放著吧。'), 李('說不定哪天，那個人會來。'), 三('（轉過身，眼睛有點紅，卻笑著）……嗯。我每天都會多擺一個碗。'), 三('……他來了，就有得喝。')) },
          { say: L(nar('（李長歌把軒轅劍從腰上解下來，放在桌上，推到蒼真面前。）'), 李('這把劍……好像很重要。'), 李('可是我想不起來為什麼。'), 李('（看著蒼真）……你比我更記得它。'), 李('拿去吧。'),
            () => split() ? null : [nar('（劍身上，那道擋下鐮刀時留下的裂痕，在燈下閃了一下。）'), 李('上面有一道傷。……我也不記得是怎麼來的。可是摸著它，好像不壞。')],
            nar('（蒼真拿起劍，很久，然後從懷裡拿出一個神社的護身符，放在李長歌手心。）'), 蒼('這個，給你。'), 李('……這是什麼？'), 蒼('我們那邊的護身符。……交換的。'), 李('（看著護身符，笑了）交換？那以後，我要拿著這個，去找你換回來囉。'), 蒼('……隨時。'),
            X('（小聲）……我們會一直記得你。全部都記得。'), 李('（愣了一下，然後舉起碗）……那就好。我記不住的，你們替我記。'), 李('（喝了一口，皺眉，又笑）……甜的。最後有一點辣。'), 李('……像湖上的風。')) },
          { fn: () => { const f = F(); f.sz_relic = Object.assign({}, f.sz_relic || {}, { xuanyuan: 'hero' }); G.SAVE.markDirty(); toastItem('軒轅劍' + (split() ? '' : '（帶著一道裂痕）')); }, wait: 10 }] }),
      fn('SZ27', '醉仙湖・湖心亭：一顆都沒動', { near: 'sg', r: 300, label: '湖心亭的仙人', cast: [{ k: 'sg', u: U_SAGE, name: '湖心亭的仙人', at: [1130, 560], face: 1 }, LIa([1240, 560])],
        beats: C => [{ fn: () => { pose(C.sg, 'sit_play'); C.li.face = -1; }, say: L(nar('（湖心亭。棋盤上的棋子，一顆都沒動。）'), 仙2('（坐在棋盤前，看著小船上的李長歌）……又來了。'), 李('（坐下，看著棋盤）……這盤棋，是誰下的？'), 仙2('一個喝醉的人。'),
            李('（拿起一顆黑子，看了很久，放回去）……那我等他回來，再下。'), 仙2('（笑）……嗯。我陪你等。')) }],
        done: () => flag('ep_lake') }),
      fn('SZ34', '九黎寨：唱給誰聽', { near: null, cast: [{ k: 'ly', u: U_LY, name: '黎鳶', at: [640, 640], face: 1 }, { k: 'h1', u: 'n_sz_folk_jiuli_hunter', name: '九黎獵手', at: [820, 600], face: -1 }, { k: 'h2', u: 'n_sz_folk_jiuli_hunter', name: '九黎獵手', at: [820, 680], face: -1 },
          { k: 'el', u: U_ELD, name: '長老', from: [1300, 600], at: [1000, 620], face: -1 }, { k: 'od', u: U_OLD, name: '老人', at: [1140, 650], face: -1 }],
        beats: C => [{ say: L(nar('（九黎寨。吊腳樓的屋簷下，掛滿了新的楓葉。）'), nar('（寨口，九黎的獵手們站成兩排。黎鳶走進寨子的時候，最前面的那個獵手——第一個——單膝跪下。）'), 獵3('……聖女。'), nar('（第二個、第三個……兩排獵手，一個接一個跪下。）'),
            黎('（停住，手足無措）……我、我不是……'), 長('（拄著楓木拐杖走過來）妳是。'), 長('在涿鹿，在高原，在那扇門前面。整個九黎的人都聽說了。'), 長('……妳擋在了所有人前面。'),
            叟('（在人群後面，很久沒說話，然後低著頭走出來）……說妳是災星的，是我。'), 叟('……我錯了。'), 黎('（搖頭，眼睛紅紅的）……我被送走的那一天，是我運氣最好的一天。'), 黎('一個喝酒的人這樣說過。')) }] }),
      fn('SZ34', '九黎寨・聖母的吊腳樓：媽媽', { near: null, cast: [{ k: 'su', u: U_SU, name: '黎素心', at: [1000, 600], face: -1 }, { k: 'ly', u: U_LY, name: '黎鳶', at: [760, 620], face: 1 }, { k: 'wu', u: U_WU, name: '巫祝', at: [1100, 620], face: -1 },
          { k: 'el', u: U_ELD, name: '長老', at: [1180, 600], face: -1 }, { k: 'gd', u: U_GRD, name: '守封印的戰士', at: [1240, 640], face: -1 }, { k: 'kd', u: U_KID, name: '孩童', at: [1060, 650], face: -1 }],
        beats: C => [{ say: L(nar('（聖母的吊腳樓。黎素心坐在窗邊，看著外面。她轉過頭，看到黎鳶，愣住了。）'), 素('……妳是？'), nar('（黎鳶站在門口，不敢走進去。）'), 巫('（走到聖母身邊，握住她的手）聖母。我們想跟您說一個故事。'),
            巫('十六年前，您生了一個女兒。她出生那天，寨子後面的楓樹全部紅了。您說，就叫她「鳶」吧，讓她像鳥一樣，飛得很遠。'), 長('她六歲那年，您夢到一個一直在笑的人，要來找盤古的血。'), 守('您抱著她，走了三天三夜，走到東邊的海。'),
            童('（拉著聖母的袖子）您在海邊，把她放進一艘小小的船裡。'), 巫('您給了她一個小小的石斧墜子。您說，「拿著這個，海會保護妳」。'), nar('（黎素心的手在發抖。）')) },
          { fn: () => npcGo(C.ly, 940, 610), wait: 5 }, { until: () => !C.ly.march, late: () => 0, wait: 240 },
          { say: L(nar('（黎鳶拿出墜子，走過去，放在聖母手心。）'), 素('（看著墜子，很久很久）……我……'), nar('（黎鳶跪在她面前，輕輕哼起那首搖籃曲。）'), nar('（黎素心的嘴唇，跟著動了。一句、兩句……她跟著哼。哼到一半，停住了。）'),
            素('……我是唱給誰聽的？'), 黎('（抬頭，眼淚掉下來，卻笑著）……是唱給我聽的。'), 黎('媽媽。'), nar('（黎素心看著她。看著她的眼睛、她的髮辮、她手上的繭。）'), 素('（眼淚一下子湧出來）……鳶。'), 素('……鳶！'),
            nar('（她抱住黎鳶。抱得很緊很緊，像怕她又被海帶走一樣。）'), 素('對不起……對不起……媽媽把妳忘了……'), 黎('（在她懷裡搖頭）……我記得妳就好了。我一直都記得那首歌。'), nar(xueHere() ? '（小雪站在門外，摀著嘴，哭得說不出話。）' : '（白丸趴在門外，把臉埋進前腳裡。）')) },
          { say: L(nar('（夜裡。寨子的篝火邊。）'), 黎('蒼真。……我要留在這裡。'), 黎('媽媽在這裡。九黎在這裡。那扇門……也在這片大陸的底下。'), 黎('女媧大人說，盤古的血，回來了一次。在我身上。'), 黎('那我就替他守著。'), 蒼('……嗯。'),
            黎('（把一封信交給蒼真）這個……給太吉叔。我說過，找到了要回去說一聲。'), 黎('我回不去。……所以，拜託你。'), 黎('（笑）還有——蒼真、小雪。謝謝你們，那天在漁港，停下來看我抬車。')) }],
        done: () => { flag('ep_jiuli'); toastItem('黎鳶的信'); } }),
      fn('SZ05', '天京：公主', { near: null, cast: [{ k: 'zn', u: U_ZN, name: '昭寧公主', at: [860, 620], face: -1 }, { k: 'pw', u: U_PEI, name: '裴文正', at: [1000, 610], face: -1 }],
        beats: () => [{ say: L(nar('（天京。街上很熱鬧。城門的守門官看到蒼真，遠遠地就行了一個禮。）'), 昭('（在城門口等著，這次沒有穿灰斗篷，穿的是正式的深紅宮服）……你們要走了？'), 蒼('回海的那一邊。'), 昭('（努力保持公主的樣子，聲音卻在抖）……嗯。我知道。'),
            昭('（遞出一個小錦盒）天京的謝禮。……是我自己挑的，不是宮裡挑的。'), nar('（錦盒裡，是一塊小小的龍紋玉——跟她脖子上那塊，同一塊石頭切下來的。）'), 昭('你們從琅琊港上岸的時候，連路引都沒有。……以後，拿著這個，天京的門隨時為你們開。'),
            裴('（在後面小聲）公主，那是傳家玉……'), 昭('（不回頭）我知道。'),
            () => F().sz_tugang === 'kill' ? [昭('拒馬關的官兵都回來了。蒙驍將軍說，他們守得很好。'), 昭('……黑虎寨的事，我會一直記得。我想做一個，不需要有人被逼上山當賊的天京。')]
              : [昭('屠剛帶著他的人，回黑虎寨了。……他們把寨子改成了驛站。替過路的商隊帶路。'), 昭('他說，這樣還債，比較快。')],
            X('昭寧。……我想邀請妳來我們那邊的祭典。'), X('兩岸城的夏祭。小小的，可是很熱鬧。有燈籠、有煙火、有很好吃的糰子。'), 昭('（眼睛一下子亮了）……祭典？'), 昭('（看向裴文正）老師——'), 裴('（嘆氣）……臣會想辦法。'),
            昭('（轉回來，終於忍不住，笑著掉眼淚）……一定喔！一定要等我！'), 昭('我要親眼看看，你們守住的那座城！')) }],
        done: () => { flag('ep_tianjing'); toastItem('昭寧的龍紋玉'); } }),
      fn('SZ01', '琅琊港・碼頭：孕育大蛇的混沌', { near: null, cast: [{ k: 'su2', who: '須佐之男', at: [1000, 600] }, { k: 'iz', who: '伊邪那美', at: [1100, 610] }, { k: 'is', u: 'n_ep_isabella', name: '伊莎貝拉', at: [1250, 630], face: -1 }],
        beats: () => [{ say: L(nar('（琅琊港。伊莎貝拉的船停在碼頭。船邊，站著兩個人——一個長髮握劍的男人，一個穿白衣的女人。）'), 伊莎('（對蒼真聳肩）……他們從早上就站在這裡。說要等你們。我的船，不載神。'), 須('（笑）不用載。我們走海底的路。……只是想在回去之前，跟你們說一些話。'),
            須('一千年前，我在這片大陸上，崑崙山上，女媧大人跟我說——八岐，是從深淵爬上來的。'), 須('我一直不懂。一條蛇，怎麼會從那麼深的地方來？'), 伊('……因為深淵的底下，是混沌。'), 伊('天地分開以前，所有的東西都攪在一起。天地分開了，攪不開的那一點點，沉到了最底下。'),
            伊('那就是混沌。泰坦、巨人……都是從那裡來的。'), 伊('混沌偶爾會漏出來一點。漏到我們那邊，就變成了八個頭、八條尾巴的東西。'), 須('（看著海）……我斬了牠一次。可是混沌還在，牠就只是睡著。'), 伊('這一次，那扇門關上了。關得比上古那一次還深——因為那個孩子身上，有開天的血。'),
            伊('（輕聲）孕育大蛇的混沌，被封住了。'), 須('……這次，牠不會那麼快睡醒了。'), X('（鬆了一口氣）……那太好了。')) },
          { say: L(P('shion', '伊邪那美大人……那我們那邊的事呢？風玉、水玉、雷獸、九尾、酒吞……那些也是從深淵來的嗎？'), 伊('（搖頭）不是。'), 伊('鎌鼬、河童、九尾、雷獸、溫羅、長壁姬、酒吞、土蜘蛛、綿津見……那些孩子，都是你們那片土地自己的妖、自己的神。'),
            伊('牠們會亂，是因為寶珠的玉被動到了。玉是各地安定的根——根被拔了，當然會亂。'), 伊('那是你們自己的事。你們也自己守住了。'), 須('八岐不一樣。牠是混沌漏出來的。……所以牠吐出約玉的時候，帶著深淵的味道。'), 伊('還有一個。'), 伊('（看著' + (xueHere() ? '小雪' : '白丸') + '）……大禍津日。'),
            伊('伊邪那岐從我的黃泉逃回去以後，在河邊洗掉身上的污穢。禍津日，就是從那些污穢裡生出來的。'), 伊('黃泉，是蓋在深淵上面的一層蓋子。黃泉的污穢，有一部分，是從更深的地方滲上來的。'), 伊('所以禍津日每隔幾百年就會醒一次，撞寶珠、撞封印。……因為牠的力氣，有一部分是跟混沌借來的。'),
            () => F().ng2_done ? 伊('……不過，你們已經把牠徹底消滅了。這次門關上，牠就連借力氣的地方都沒有了。') : 伊('……這次門關上，牠能借的力氣，少了很多。下一次醒來，會比你們想的晚很多。'),
            X('（看著海，很久）……三百年前，雪走進寶珠。原來我們一直在擋的東西，根比我們想的還深。'), 伊('（看著' + (xueHere() ? '她' : '牠') + '，第一次溫柔地笑了）……可是你們擋住了。每一次。'), 伊('黃泉的女王說的。……你們做得很好。')) },
          { say: L(須('（拍拍蒼真的肩膀）你長高了。……刀也是。'), 須('下次來天空神殿，陪我喝一杯。'), 伊('（轉身，走向海）……回去吧。神社的人，在等你們。'), 伊('（停下來，沒有回頭）……替我跟那座城說一聲。'), 伊('……「辛苦了」。'),
            nar('（兩人走進海裡，消失在浪花之間。）'), 伊莎('（吹了一聲口哨）……神真會挑出場方式。'), 伊莎('上船吧。這次，東邊的風不等人。'), nar('（夜裡的海。甲板上，' + (xueHere() ? '小雪' : '白丸') + '靠著船舷。）'), 伊莎('（站在舵旁）……那個小姑娘呢？'), 蒼('留在那邊了。找到她媽媽了。'),
            伊莎('（停了很久）……那個在岸邊站到天亮的女人？'), 蒼('嗯。'), 伊莎('（笑了一下，看著西邊的黑暗）……那就好。'), 伊莎('我這輩子看過很多人在岸邊送船。……很少看到送出去的，又找回來的。')) },
          { fn: () => goMap('hub_city'), wait: 5 }],
        done: () => flag('ep_susanoo') }),
      fn('hub_city', '兩岸城的漁港：太吉', { near: null, cast: [{ k: 'ta', u: 'n_t_human_carrier', name: '挑夫太吉', at: [1030, 650], face: -1 }],
        beats: () => [{ say: L(nar('（兩岸城的漁港。漁船一艘一艘停在岸邊，市場很熱鬧。）'), 太2('（推著一車魚箱，看到蒼真，愣住）……蒼真？你們回來了？'), 太2('阿鳶呢？阿鳶沒跟你們回來？'), 蒼('（拿出黎鳶的信）……她讓我帶這個給你。'),
            nar('（太吉擦擦手，打開信，嘴唇動著，一個字一個字地念。）'), 太2('「太吉叔：我找到家了。我的名字叫黎鳶。我有媽媽，她會唱那首歌。我要留在這裡守著一扇門。對不起不能回去搬貨了。左邊的石頭記得繞過去。——鳶」'), 太2('（看著信，很久很久）……這丫頭。'),
            太2('（把信折好，放進胸口的衣服裡）……找到了就好。'), 太2('（轉身，推著車走了兩步，又回頭，大聲說）……左邊的石頭，我修好了啦！'), P('shion', '（看著海的西邊）……海送走了她，又把她送回家了。')) }],
        done: () => flag('ep_harbor') }),
      fn('hub_shrine', '神社：回家', { near: null, cast: [{ k: 'mg', who: '孫六', at: [900, 560] }, { k: 'fm', who: '文也', at: [1000, 580] }, { k: 'um', who: '梅乃婆婆', at: [800, 590] }],
        beats: () => [{ say: L(nar('（神社的石階。鳥居。拜殿。一切都跟出發前一樣。）'), 孫('（在石階頂上，看到他們，大喊）……蒼真大人！蒼真大人回來了！'), 文('（從社務所跑出來，眼鏡差點掉）回、回來了！我、我每天都在寫日記，等你們回來給我講——'),
            梅('（拿著飯糰走過來）……先吃。神明不會因為你們餓著肚子就比較靈。'), X('（接過飯糰，笑著掉眼淚）……我們回家了。'),
            nar('（拜殿旁的劍架。蒼真把軒轅劍放上去。青銅的劍身，在燈下發著溫溫的光。）'), 文('……這、這是什麼劍？好古老……'), 蒼('一個朋友的。'), 蒼('他忘了它。我替他記得。'),
            () => split() ? null : [文('劍身上有一道傷……'), 蒼('……嗯。那道傷，是替一個女孩擋下來的。')]) },
          { say: L(P('shiro', '（趴在拜殿前）……那個喝酒的，最後喝的酒，是甜的。我聞到了。……下次我們去看他，要帶神社的酒。'), P('kuzuha', '狐族的老人說，狐狸的祖先是從那片大陸過海來的。……我這次，好像替祖先回去看了一眼家。'),
            P('ibaraki', '（坐在鳥居上）……那個壺老頭請的那一壺酒，我還沒喝。（停了一下）……留著。下次跟那個喝酒的一起喝。'), P('hayate', '全世界的風，都安靜了。……不對，是我第一次聽清楚，風原本的聲音。'),
            P('shion', '伊邪那美大人說，混沌被封住了。……河、海、湖，所有的水，這次都好好地流回自己的地方了。'), P('yorimitsu', '異國之神、異國之劍、異國之戰。……吾等之刀，原來能走這麼遠。'),
            P('enno', '前鬼說他要去九黎寨當守門的。後鬼說九黎寨不收鬼。……我說，問黎鳶。'), P('takemikazuchi', '宙斯說，下次不會手下留情。……正好。我也想跟他認真打一場。'),
            () => gdTrue() ? [雪2('（坐在後山的石頭上）……你們說，那個女孩的媽媽，把她送上船，站在岸邊看到天亮？'), 雪2('……我好像，有點懂那種心情。'), 道('（在旁邊磨墨，頭也不抬）……那種心情，我也懂。'), 道('等的人，回來了。……就不用再站在岸邊了。')] : null) }],
        done: () => flag('ep_home') }),
      fn('hub_shrine', '神社・夜：回憶', { near: null, cast: [],
        beats: () => [{ say: L(nar('（夜裡。拜殿前的石階。' + (xueHere() ? '小雪坐在蒼真旁邊。' : '白丸趴在蒼真旁邊。') + '神社的燈，一盞一盞亮著。）'),
            () => xueHere() ? [雪('蒼真。我們這一趟……走了好遠。'), 雪('（閉上眼睛）……我想再想一遍。全部。')] : null,
            nar('（兩岸城漁港。一個女孩一個人抬起整輛翻倒的貨車。）'), nar('（琅琊港的望海石。一個字：「鳶」。）'), nar('（官道。一個紅頭髮的槍客，從坡上跳下來，學山賊吹口哨。）'), nar('（天京城門。一個披著灰斗篷的少女說：「讓他們進去。」）'),
            nar('（天池的冰面。一個金綠色眼睛的「女仙」，腳下的冰在化。）'), nar('（崑崙的寶庫。一個黑影說：「謝謝你們，一路把她送到這裡。」）'), nar('（真綠洲。一個將軍化成沙：「……仗，打完了嗎？」）'), nar('（楓林。蚩尤化成滿天的楓葉：「幾千年的仗，終於打完了。」）'),
            nar('（高原。一個喝酒的劍客：「剩下的，就當作酒錢。」）'), nar('（無盡深淵。一個女孩推著門：「天在上，地在下——人，站在中間！」）'),
            () => xueHere() ? [雪('（睜開眼睛）……好多人。'), 雪('好多人，忘了很重要的東西。也有好多人，被找回來了。'), 雪('（看著蒼真）……我以前最怕的，是被大家忘記。'), 雪('現在不怕了。'), 雪('因為我知道，就算有人忘了——一定會有別人，替他記得。'),
              雪('（笑）就像我們替李長歌記得一樣。'), 蒼('……嗯。'), 雪('（靠在他的肩膀上）……歡迎回來，蒼真。')]
              : [say('shiro', '……她要是在，一定會說「歡迎回來」。'), say('shiro', '……那我替她說。（停了很久）……歡迎回來。我們回家了。')],
            nar('（神社的夜空。很遠很遠的西邊——）'), nar('（九黎寨的篝火邊，一對母女在哼同一首歌。）'), nar('（醉仙湖的客棧裡，桌上擺著兩碗酒。）'), () => split() ? nar('（世界樹的根下，一個紅頭髮的人，拿著木槌在修樹根，一邊修一邊被兀兒德罵。）') : null,
            nar('（天京的城門口，一個少女在看兩岸城的地圖。）'), nar('（長白山的天池，結著一層很漂亮的冰。冰上，一個白衣女子和一個下半身是蛇尾的女神，並肩看著天。）')) },
          { fn: () => G.UI.banner('終章　神州大陸　完', ''), wait: 120 }],
        done: () => { flag('sz_end'); G.SAVE.markDirty(); G.SAVE.flush && G.SAVE.flush(); } })] });

  /* ======================= 通關後（台詞稿 2026-12-16_0930_SZ_POSTGAME_SCRIPT_v1）：器紋、器冢、鎮妖塔、牛魔王、撒旦 ======================= */
  const done2 = () => !!F().sz_end;
  /* 頭目戰（不在任務裡）：開打、中途台詞、打贏回呼 */
  const watchLines = (id, marks) => { const B = G.BOSS; let i = 0; const w = () => { const enc = B && B.enc; if (!enc || enc.id !== id || enc.done || i >= marks.length) return; const e = enc.units[0];
      if (e && e.hp <= e.hpMax * marks[i][0] && !G.DLG.active()) { G.DLG.start(L(...marks[i][1])()); i++; } G.STORY.later(6, w); }; G.STORY.later(60, w); };
  /* FB.on：通關後的頭目戰打完到台詞演完之前，別讓同一個地圖事件又開一次 */
  const FB = G.SZFB = { on: 0 }; K.LOCKS.push(() => { FB.on = 0; });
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
  (function mk() { const R = G.RPG; if (!R || !R.onKill) return setTimeout(mk, 90); const k0 = R.onKill; R.onKill = function (e) { const r = k0.apply(this, arguments); try { if (!done2() || !e || e.ally) return r; const elite = !!(e.elite || e.qid === '_ck');   /* r3.827.0：牛角碎片那段也要用（原本宣告在器紋的區塊裡，走到牛角碎片就出錯、永遠不掉） */
        const k = told() ? regionOf(SC.id) : null; if (k && !marks()[k]) { const c = F().qz_cnt = F().qz_cnt || {}; c[k] = (c[k] || 0) + 1; const boss = !!(G.BOSS && G.BOSS.enc && G.BOSS.enc.units.includes(e));
          const p = boss ? 0.25 : elite ? 0.03 : 0.005; if (c[k] >= 150 || Math.random() < p) { marks()[k] = 1; G.SAVE.markDirty(); G.UI.banner('取得　' + MK[k][0], '器紋 ' + markN() + '／10'); fx({ x: e.x, y: e.y - 30, face: 1 }, 'holy_glint', 50);
            if (markN() === 1) G.STORY.later(40, () => afterTalk([X('蒼真，這個……上面的花紋，跟崆峒印一模一樣。')(), 蒼('……凌寒說過，有人把紋路全部找齊，她就開門。'), X('那我們就去找吧！十個地方，十枚。')()])); } }
        if (SC.id === 'SZ24' && F().nm_rumor && !F().nm_horn && (elite || (F().nm_hc = (F().nm_hc || 0) + 1) >= 40 || Math.random() < (elite ? 0.05 : 0.01))) { F().nm_horn = 1; G.SAVE.markDirty(); toastItem('牛角碎片');
          G.STORY.later(30, () => afterTalk([X('（撿起一塊黑色的角）……好重。這頭牛，到底有多大？')()])); }   /* 牛角碎片：荒漠精英 5%（一般怪也會掉、第 40 隻保底） */
      } catch (x) {} return r; }; })();
  /* 凌寒仙子（通關後常駐天池岩漿洞）：器紋、避火珠 */
  FREE.push({ id: 'szlh', map: 'SZ13', when: () => done2(), near: 'lh', r: 260, label: '凌寒仙子', repeat: 1, walkIn: 1, cast: [LH2([900, 600])],
    beats: () => [{ say: L(() => {
        const pre = F().nm_rumor && !F().nm_pearl ? [凌('要去火焰山？'), 凌('（從冰裡取出一顆透明的珠子）這是我在這裡守了幾千年，結出來的。'), 凌('拿著它，火就燒不到你們身邊一小圈。……只有一小圈，不要跑出去。'), { do: () => { F().nm_pearl = 1; G.SAVE.markDirty(); toastItem('避火珠'); } }] : [];
        return pre.concat((() => {
        const n = markN(); if (F().qz_open) return [凌('門開著。打不贏，就回來。')].concat((F().qz_floor || 0) > 0 ? [凌('打過的那些器魂，我也可以替你們再叫醒一次。'), { choice: [{ label: '再戰器魂', then: [{ do: () => G.STORY.later(2, qzPanel) }] }, { label: '不用', then: [] }] }] : []);
        if (n >= 10) return [nar('（十枚器紋在她手心排成一圈，一枚一枚亮起來。）'), 凌('……齊了。'), 凌('我先說清楚。下面那些，不是神器本身，是神器留下的「魂」。'), 凌('它們記得上古那一場仗。記得那時候拿著它們的人的樣子。'), 凌('所以，它們會變成那個樣子，來試你們。'),
          凌('……它們不會手下留情。打不贏，就回來。我會一直開著門。'), { do: () => { if (G.SZFX) G.SZFX.cue('iceStair'); } }, nar('（天池底下的冰，裂開一道往下的階梯。）'), { do: () => { F().qz_open = 1; G.SAVE.markDirty(); if (G.SZM_EXITS) G.SZM_EXITS(); } }];
        if (!n) return [凌('門關上以後，有五道光沉進了地底。……它們留下的紋路，散在這片大陸上。'), 凌('找齊了，就拿來給我看。'), { do: () => { if (!F().qz_told) { F().qz_told = 1; G.SAVE.markDirty(); G.UI.toast('器紋開始出現了——打倒各地的妖怪，有機會撿到'); } } }];
        const miss = MKORD.filter(k => !marks()[k]).map(k => MKAREA[k]); return [凌('（看著你手上的器紋）……還差' + miss.length + '枚。'), 凌(miss.slice(0, 3).join('、') + (miss.length > 3 ? '……' : '') + '那邊的，還沒找到。那些地方的妖怪身上，常沾著神器的味道。'), 凌('不用急。它們在下面，等了幾千年了，不差這幾天。')]; })()); }) }] });
  /* ---------- 器冢：十層，器冢・中層（SZ47）每進一次打下一層；第十層在最深處（SZ48） ---------- */
  const AVS = [
    ['kongtong', [nar('（一個年輕的龍角仙人坐在白玉台上，掌心浮著一方白玉大印。）'), say('印龍君', '……有人來了。好久沒有人來了。'), say('印龍君', '我是崆峒印。龍族把我當寶貝，因為我守著「長壽」。'), say('印龍君', '被那個笑嘻嘻的傢伙拿去開門，用掉了。……也好，我終於可以休息了。'),
      say('印龍君', '可是你們既然拿著我的紋來，就讓我看看，你們有沒有資格拿走我剩下的力量。'), say('印龍君', '（站起來，大印往上一拋）站穩了。')], [say('印龍君', '（五塊山岳印石落下）這是五嶽。只要我站在印裡，我就不會倒。')],
      [say('印龍君', '（坐回台上，笑）……打碎五嶽的人，上一次是黃帝。你們不錯。'), say('印龍君', '拿去吧。我的力量，放在你們的崆峒印紋上了。')]],
    ['shennong', [nar('（花草長滿整層。一個髮間開花的女仙，身後浮著三足青銅鼎。）'), say('百草仙姑', '你們身上，有神農架的味道。'), say('百草仙姑', '那個睡著的孩子——姜芷——她還好嗎？'),
      () => F().sz_pill === 'jiang' ? [蒼('她醒了。'), say('百草仙姑', '（眼睛彎起來）……那就好。她替我睡了很久。')] : [蒼('……還在睡。'), nar('（百草仙姑安靜了一下。）'), say('百草仙姑', '……會醒的。鼎睡了，她就快醒了。')],
      say('百草仙姑', '我是治病的鼎，可是藥跟毒，只差一點點。'), say('百草仙姑', '今天，我煮的是毒。……你們搶得到解藥嗎？')], [say('百草仙姑', '場上的藥草，我要收回鼎裡了。慢一步，就沒有了。')], [say('百草仙姑', '……很好。會搶藥的人，才救得了人。')]],
    ['fuxi', [nar('（一個眼蒙白紗的男樂師，琴橫在身前，袖子垂下的是琴弦。）'), say('忘弦樂君', '……我認得你們的腳步聲。'), say('忘弦樂君', '九黎的聖母，就是被我拿走了記憶。開門的代價，是從我這裡付的。'), say('忘弦樂君', '（手指停在弦上）……她想起來了嗎？'),
      蒼('想起來了。她女兒唱歌給她聽。'), say('忘弦樂君', '（很久沒說話）……歌比琴厲害。這我不知道。'), say('忘弦樂君', '我的琴，可以讓人忘記東西，也可以讓人的手腳不聽話。'), say('忘弦樂君', '你們要是在我面前，忘了自己怎麼打，就輸了。')],
      [say('忘弦樂君', '聽好了。這首曲子響的時候，左邊就是右邊。')], [say('忘弦樂君', '（摘下白紗，第一次睜開眼睛）……原來你們長這樣。謝謝。')]],
    ['nuwa', [nar('（五塊彩石環繞著一個安靜的神女。她不說話，只是看著你們。）'), X('……她跟凌寒仙子，有點像。'), say('補天神女', '（終於開口）……我是補天時用掉的石頭。凌寒，是剩下的那一塊。'), say('補天神女', '她在上面過得好嗎？'), 蒼('她說，她一直都很好。'),
      say('補天神女', '（點頭）那就好。……我們補的天，還好好的。'), say('補天神女', '五種顏色，五種力量。打錯了顏色，我就把天補回來。')], [say('補天神女', '……天破了，就補。這是我們唯一會做的事。')], [say('補天神女', '替我跟她說——妹妹，辛苦了。')]],
    ['kunlun', [nar('（整層都是鏡子。一個銀髮男仙人站在中間，一隻眼睛是鏡面。）'), say('鏡中人', '你們終於走到這裡了。'), say('鏡中人', '我是崑崙鏡。我可以讓時間倒回去。'), say('鏡中人', '那個笑嘻嘻的傢伙，最想要的就是我。他想倒回去，回到他被綁起來之前。'),
      say('鏡中人', '……可是時間倒回去，該發生的事，還是會發生。他不懂。'), say('鏡中人', '你們呢？如果可以倒回去，你們想回到哪裡？'), X('……我不想回去。我想往前走。'), say('鏡中人', '（笑）……好答案。那就讓我看看，你們打不打得贏五秒前的自己。')],
      [say('鏡中人', '我受的傷，我可以倒回去。你們的，不行。')],
      [nar('（鏡子一面一面碎掉。前四層的化身，一個一個出現在鏡中人身後：印龍君、百草仙姑、忘弦樂君、補天神女。）'), say('鏡中人', '我們五個，叫做「失卻之陣」。合在一起，可以回到過去。'), say('印龍君', '那傢伙用我們開了門。'), say('百草仙姑', '可是你們把門關上了。'),
        say('忘弦樂君', '所以，我們想把剩下的力量，交給關門的人。'), say('補天神女', '往下走吧。下面五個，脾氣比較差。'), say('鏡中人', '（輕聲）……祝你們好運。')]],
    ['lianyao', [nar('（霧裡，一個和氣的瘦高老仙捧著青銅壺。腰以下全是霧。）'), say('化妖仙翁', '呵呵。我知道你們在想什麼——「又是壺公？」'), say('化妖仙翁', '不是。壺公是住在壺裡的那個老頭。我是壺本身。'), P('ibaraki', '……你們那個壺公，欠我一壺酒。'),
      say('化妖仙翁', '（笑）那個老頭啊，他把我當家住了幾千年。現在搬去機關身體裡了，壺空了，有點冷清。'), say('化妖仙翁', '我專門把妖怪煉在一起，變成更大的妖怪。'), say('化妖仙翁', '你們動作要快。慢了，小的就會變成大的。')],
      [say('化妖仙翁', '進來壺裡坐坐吧。……裡面的東西，可沒有那個老頭那麼好客。')], [say('化妖仙翁', '呵呵呵……下次幫我跟老頭說，有空回來住。')]],
    ['haotian', [nar('（一個年輕的重甲神將，背後浮著七顆星珠，頭上托著一座小樓閣。）'), say('七曜神將', '站住。'), say('七曜神將', '我是昊天塔。原本是拿來關東西的塔。上古的時候，七曜使者用我關住了很可怕的東西。'), say('七曜神將', '你們在醉仙湖，滿月那天把我從水裡撈起來。……謝謝。水裡很冷。'),
      say('七曜神將', '可是，謝歸謝。打歸打。'), say('七曜神將', '七顆星都亮起來的時候，我就把你們關進塔裡。在那之前，打掉它們。')], [say('七曜神將', '日、月、金、木、水、火、土……亮了。')], [say('七曜神將', '（單膝跪下）……我關過很多東西。從來沒被人從裡面打出來過。')]],
    ['pangu', [nar('（一個巨大的戰神，半邊身體是混沌的霧，雙手拿著開天巨斧。）'), say('開天戰神', '……盤古的血。'), say('開天戰神', '（看著你們）不在你們身上。在那個留在九黎的女孩身上。'), say('開天戰神', '我被蚩尤拿過，被赫爾拿過，被那個笑嘻嘻的傢伙拿過。'),
      say('開天戰神', '最後，是你們把我送回女孩的手上，推上了那扇門。'), say('開天戰神', '……我只會一件事。把東西劈成兩半。'), say('開天戰神', '天跟地，是我劈開的。今天，我把這塊地也劈開。')], [say('開天戰神', '一邊會塌，另一邊站得住。……選對邊。')], [say('開天戰神', '（把斧頭插在地上）……替我跟那個女孩說，她推門的時候，手很穩。')]],
    ['donghuang', [nar('（一口青銅大鐘像光環一樣浮在她身後。她坐在高台上，神情很冷。）'), say('東皇神女', '你們在妖界，從煉妖壺的考驗裡把我拿走。'), say('東皇神女', '我是十件神器裡最強的。天上的門，就是我。'), say('東皇神女', '我可以把整片天吸進鐘裡，也可以讓時間停下來。'),
      say('東皇神女', '……下面那一層，是軒轅劍。他是最後一關。'), say('東皇神女', '可是在見他之前，你們要先過我這一關。我不會讓弱的人去見他。')], [say('東皇神女', '鐘響的時候，時間會停。紅圈裡的人，就不會動了。')], [say('東皇神女', '（站起來，第一次走下高台）……可以了。去吧。他在等你們。')]],
    ['xuanyuan', [nar('（空蕩蕩的大殿。一個穿金色青銅甲的劍客站在中間，頭盔遮住了臉。）'), say('軒轅劍君', '……你身上，有我的味道。'), 蒼('神社的劍架上，放著你。'), say('軒轅劍君', '我知道。那個醉醺醺的傢伙，把我交給了你。'), say('軒轅劍君', '（停了一下）……他還好嗎？'),
      蒼('每天都多叫一碗酒。'), say('軒轅劍君', '（低聲笑）……那就是還好。'), () => F().sz19_li ? say('軒轅劍君', '我身上這道傷，是替一個女孩擋下來的。我不後悔。') : null, say('軒轅劍君', '我被轉世過兩次，被兩個人拿過。所以，我也會變成兩個人。'), say('軒轅劍君', '拔劍吧。這是最後一層。')],
      [say('軒轅劍君', '（分成兩個身影，一個拿日劍，一個拿月劍）一個攻，一個守。先打哪個，你自己想。')],
      [nar('（大殿亮起來。第六～九層的化身，一個一個出現在軒轅劍君身後：化妖仙翁、七曜神將、開天戰神、東皇神女。）'), say('軒轅劍君', '我們五個，叫做「虛空之陣」。合在一起，可以通到天上。'), say('東皇神女', '你們用我們關上了那扇門。'), say('開天戰神', '不是打開，是關上。'),
        say('化妖仙翁', '呵呵，這倒是第一次。'), say('七曜神將', '從今以後，我們的力量，跟著你們。'), say('軒轅劍君', '（摘下頭盔——頭盔底下，是一張很平凡的臉，跟李長歌有一點像）……替我跟他說，酒少喝一點。')]]];
  (function avIds() { const ID = G.ID; if (!ID || !ID.CH) return setTimeout(avIds, 60); const nm = { kongtong: '印龍君', shennong: '百草仙姑', fuxi: '忘弦樂君', nuwa: '補天神女', kunlun: '鏡中人', lianyao: '化妖仙翁', haotian: '七曜神將', donghuang: '東皇神女', pangu: '開天戰神', xuanyuan: '軒轅劍君' };
    for (const k in nm) { const id = 'sz_av_' + k; ID.CH[id] = { id, n: nm[k], bust: 'av_' + k, names: [nm[k]] }; ID.NM[nm[k]] = id; } })();
  const qzFloor = () => F().qz_floor || 0;
  const qzScene = (map, test) => ({ id: 'szqz_' + map, map, when: () => !FB.on && F().qz_open && F().qz_rp == null && test(qzFloor()), near: null, cast: [],
    beats: () => { const f = qzFloor(), A = AVS[f]; return [{ say: L(...A[1]) }, { fn: () => freeBoss(map, 'sz_av_' + A[0], [1000, 620], 6 + f, [[0.5, A[2]]], () => afterTalk(A[3], () => {
        const g = F(); g.qz_floor = f + 1; if (f === 4) g.qz_lost = 1; if (f === 9) { g.qz_void = 1; g.qz_clear = 1; G.UI.banner('器冢全破', '稱號「十器之主」'); titleNow(); } G.SAVE.markDirty(); if (G.SZM_EXITS) G.SZM_EXITS();
        if (f < 8) { G.UI.toast('第 ' + (f + 2) + ' 層的門開了'); goMap('SZ47'); } else if (f === 8) G.UI.toast('往東——器冢最深處'); })), wait: 2 }]; } });
  FREE.push(qzScene('SZ47', f => f < 9), qzScene('SZ48', f => f === 9));
  K.LOCKS.push((id, f) => { if (id === 'SZ47' && (f.qz_floor || 0) < 9) SC.lock.east = '下一層的門還關著——先打倒這一層的化身。'; if (id === 'SZ46' && f.qz_open && !f.qz_floor) G.STORY.later(40, () => G.UI.toast('器冢：往東，第一層')); });
  /* ---------- 鎮妖塔：每打倒一個終章頭目多一層；塔層（SZ50）每進一次打下一層 ---------- */
  const ZY = [['sz_tu_gang', 'sz3', [say('屠剛的影子', '黑虎寨的地盤，誰敢踩？')]], ['sz_kui_king', 'sz2', [{ do: () => { if (G.SZFX) G.SZFX.cue('roar'); } }, nar('（一聲巨吼，地面震動。）')]], ['sz_dafeng', 'sz4', [nar('（大風的影子張開翅膀，整層的燈一起熄滅。）')]],
    ['sz_jiuying', 'sz6', [nar('（九個頭同時尖叫。）')]], ['sz_xiangliu', 'sz7', [nar('（九個頭吐毒，水池冒泡。）')]], ['sz_xiushe', 'sz10', [{ do: () => { if (G.SZFX) G.SZFX.cue('icewall'); } }, nar('（黑蛇的影子一次一次撞著塔壁。）')]], ['sz_hundun', 'wr_eyes', [{ do: () => { if (G.SZFX) G.SZFX.cue('shadowHit'); } }, nar('（一團沒有臉的影子，撞向最靠近的東西。）')]],
    ['sz_jiguan_chief', 'mo_core', [nar('（青銅巨人的影子舉起四隻手臂。）')]], ['sz_chiyou_axe', 'sz14_axe', [say('蚩尤的影子', '九黎的戰士，不會跪。')]], ['sz_ab_fenrir', 'sz16_fenrir', [nar('（巨狼的影子對天嚎叫。）')]],
    ['sz_ab_surtr', 'sz18_w10', [say('蘇爾特的影子', '舊的燒乾淨了，新的才長得出來。')]],
    ['sz_ab_loki', 'sz18_done', [nar('（塔層裡，一個紅金色頭髮的影子坐在欄杆上，晃著腳。）'), say('洛基的影子', '哎呀。又見面了。'), say('洛基的影子', '別緊張，我只是影子。真正的我，在深淵底下。'), say('洛基的影子', '（笑）……他應該很想念你們吧。'),
      () => F().sz_trust === 1 ? say('洛基的影子', '至於另一半——聽說在北邊修樹根？真丟臉。') : null, say('洛基的影子', '來吧。我們再打一次。這次，沒有人會從我身上跑出來救你們。')], [say('洛基的影子', '（散開之前）……下面那個人，在等你們喔。')]],
    ['sz_hyperion', 'zy_top', [say('許珀里翁的影子', '……又看不見光了。')]], ['sz_iapetus', 'zy_top', [say('伊阿珀托斯的影子', '凡人……會死。')]],
    ['sz_kronos', 'zy_top', [nar('（塔頂。天花板沒有了，上面是灰色的天。一個巨大的影子背對著你們，坐在王座上。）'), say('克洛諾斯的影子', '……又是你們。'), say('克洛諾斯的影子', '我只是影子。真正的我，已經回到深淵裡睡了。'),
      say('克洛諾斯的影子', '（轉過頭）可是在睡著之前，我看見了。深淵最底下，還有一個比我更老的東西。'), say('克洛諾斯的影子', '它醒著。……一直都醒著。'), say('克洛諾斯的影子', '想知道它是誰，就先贏過我。')],
      [say('克洛諾斯的影子', '（散開，留下一把黑色的鑰匙）……拿著。這是往最底下的鑰匙。'), say('克洛諾斯的影子', '……下去以後，不要回頭看。')]]];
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
      if (replay) { afterTalk([say('守塔老兵', sh ? '（聲音從底下傳上來）……影子散了。代幣收好。' : nb ? '（聲音從底下傳上來）……刻上去了！' : '（聲音從底下傳上來）……打完了。下來吧。')], () => { delete F().zy_replay; G.SAVE.markDirty(); goMap('SZ49'); }); return; }
      afterTalk((z[3] || []).concat([say('守塔老兵', '（聲音從底下傳上來）……又壓回去一層！')]), () => {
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
  const zyPage = (items, p) => { p = p || 0; const L = items.slice(p * 5, p * 5 + 5); if (items.length > (p + 1) * 5) L.push({ label: '下一頁', then: [{ choice: zyPage(items, p + 1) }] }); return L.concat([{ label: '再想想', then: [] }]); };
  const zyShop = () => { const RL = G.SZRELIC, tok = F().zy_tok || 0, out = [say('守塔老兵', '代幣帶來了？（鎮妖塔代幣 ' + tok + ' 枚）')], ch = [];
    if (RL) { const open = RL.IDS.filter(k => RL.unlocked(k)), nm = k => RL.D[k][0];
      const buyL = open.filter(k => !RL.find(k)).map(k => ({ label: nm(k) + '（' + RL.PRICE + ' 枚）', then: [{ do: () => { if (RL.find(k) || !RL.unlocked(k)) return; if (zyPay(RL.PRICE) && !RL.buy(k)) zyRefund(RL.PRICE); } }] }));
      const upL = open.filter(k => { const g = RL.find(k); return g && g.t < RL.tMax(); }).map(k => { const g = RL.find(k), c = RL.upCost(g.t);
        return { label: nm(k) + '　' + g.t + '→' + (g.t + 1) + ' 階（' + c + ' 枚）', then: [{ do: () => { const g2 = RL.find(k); if (!g2 || g2.t >= RL.tMax()) return; const c2 = RL.upCost(g2.t); if (zyPay(c2) && !RL.up(k)) zyRefund(c2); } }] }; });
      if (buyL.length) ch.push({ label: '器魂勾玉・換一顆', then: [say('守塔老兵', '器冢裡的化身打倒以後，它們的魂會飄到塔裡來。……我替你們收著。'), { choice: zyPage(buyL) }] });
      if (upL.length) ch.push({ label: '器魂勾玉・升一階', then: [say('守塔老兵', '代幣越多，魂醒得越深。' + (F().qz_clear ? '' : '……器冢還沒走到底，最多只能醒到第五階。')), { choice: zyPage(upL) }] });
      if (!open.length) out.push(say('守塔老兵', '器冢裡的那些神器的魂……等你們打倒化身，它們才會到我這裡來。')); }
    ch.push({ label: '限時道具（6 枚）', then: [{ choice: zyPage(ZYS.map(([n, id]) => ({ label: n, then: [{ do: () => { if (zyPay(6) && G.ITEMS) { G.ITEMS.add(id, 3); G.UI.toast('換到了 ' + n); } } }] }))) }] });
    return out.concat([{ choice: ch.concat([{ label: '不換了', then: [] }]) }]); };
  /* r3.776.0：影子挑戰（刷代幣）：鎮妖塔重打 2、器冢化身 2、牛魔王／撒旦 5；每天第一次打贏加倍；五分鐘內打倒才給 */
  const zySh = key => { if (key === 'nm') return F().nm_clear ? { boss: 'sz_niumo', lv: 10, tok: 5, title: '牛魔王的影子', lines: [nar('（塔層冒出火光。一頭巨牛的影子扛著鐵棍站起來。）')] } : null;
    if (key === 'sa') return F().sa_clear ? { boss: 'sz_satan', lv: 14, tok: 5, title: '撒旦的影子', lines: [nar('（塔層一下子暗下來。六隻黑翅膀的影子，從天花板慢慢落下。）')] } : null;
    const f = +String(key).slice(1); const A = AVS[f]; return A && (F().qz_floor || 0) > f ? { boss: 'sz_av_' + A[0], lv: 6 + f, tok: 2, title: zyName('sz_av_' + A[0]) + '的影子', lines: [nar('（塔層亮起青銅色的光。器冢的化身，以影子的樣子站在那裡。）')] } : null; };
  const zyChal = () => { const L = [];
    if (zyFloor() >= zyOpen().length && zyFloor() > 0) { const n2 = zyOpen().length, i = (F().zy_rp || 0) % n2; L.push({ label: '鎮妖塔　第 ' + (i + 1) + ' 層（2 枚）', then: [{ do: () => { const f = F(); f.zy_rp = i + 1; f.zy_replay = i; G.SAVE.markDirty(); } }, say('守塔老兵', '好。我把那一層的門打開。'), { do: () => goMap('SZ50') }] }); }
    for (let f = 0; f < Math.min(10, F().qz_floor || 0); f++) { const sh = zySh('q' + f); if (sh) L.push({ label: sh.title + '（2 枚）', then: [{ do: () => { F().zy_replay = 'q' + f; G.SAVE.markDirty(); } }, say('守塔老兵', '那些化身的影子，塔也記得。'), { do: () => goMap('SZ50') }] }); }
    for (const k of ['nm', 'sa']) { const sh = zySh(k); if (sh) L.push({ label: sh.title + '（5 枚）', then: [{ do: () => { F().zy_replay = k; G.SAVE.markDirty(); } }, say('守塔老兵', '……那一個的影子，比本人還兇。小心。'), { do: () => goMap('SZ50') }] }); }
    return L; };
  const zyWall = () => { const best = F().zy_best || {}, o = zyOpen(); const rows = o.slice(0, zyFloor()).map((z, i) => (i + 1) + '　' + zyName(z[0]) + '　' + (best[i] ? zyT(best[i]) : '—'));
    const out = [nar('（牆上刻著每一層最快的時間。）')]; for (let k = 0; k < rows.length; k += 5) out.push(nar(rows.slice(k, k + 5).join('\n'))); return out; };
  FREE.push({ id: 'szzyh', map: 'SZ49', when: () => F().wr_done, near: 'vt', r: 200, label: '守塔老兵', repeat: 1, walkIn: 1, cast: [{ k: 'vt', u: 'n_sz_folk_soldier', name: '守塔老兵', at: [900, 600], face: -1 }],
    beats: () => [{ say: L(() => F().sz_end && !F().zy_top ? [{ do: () => { F().zy_top = 1; G.SAVE.markDirty(); } }, 昭('（站在塔底，換回灰斗篷）……塔的最上面，又開了幾層。'), 昭('守塔的人說，晚上能聽到很重的腳步聲。……像是很大很大的東西。'), 裴('是在深淵大門前打過的那些。泰坦，還有——'),
          昭('（看著蒼真）你們打倒的，最可怕的那一個。'), 昭('我知道你們剛回家沒多久……可是，拜託了。')]
        : [say('守塔老兵', '今天要上去幾層？'), say('守塔老兵', '塔裡的影子，跟你們以前打的一樣，只是更兇。每次開門，它們身上的「怪毛病」都不一樣。'),
          say('守塔老兵', '特別耐打的、下手特別重的、傷會自己好的、會叫幫手的、越打越兇的……上去才知道。'),
          say('守塔老兵', '已經壓回去 ' + zyFloor() + ' 層，還有 ' + Math.max(0, zyOpen().length - zyFloor()) + ' 層。五分鐘內打倒的，我才刻上牆。'),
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
    beats: () => { const r = F().qz_rp, A = r && AVS[r.f]; if (!A) { delete F().qz_rp; return []; } RPB = 1; return [{ say: L(nar('（器冢的光，又照出了那一道器魂。）'), ...A[1].slice(-1)) }, { fn: () => { if (RPS) return; RPS = 1; gdSet(r.d);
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
    beats: () => [{ say: L(() => { const any = HB.some(q => q[6]()); return [say('伏羲', any ? '（撥了一下琴弦）打過的那些大傢伙，我可以替你們把牠們的影子叫回來。' : '（撥了一下琴弦）……火焰山、深淵底下，還有很兇的東西。'), say('女媧', any ? '打完就回來。我們在這裡等。' : '先去看看吧。打得過，再回來找我們。')]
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
  /* 北歐世界樹丘陵：修樹根的洛千機（尾聲〔信〕之後常駐；G12 不是神州地圖，用路人 NPC 放） */
  { const en0 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function (id) { en0(id); try { if (id !== 'G12' || !F().ep_luo_north || !G.AMB) return;
      G.STORY.later(40, () => { if (SC.id !== 'G12') return; const luoTalk = n => { G.DLG.start(L(...rnd2([[say('洛千機', '（一槌敲歪了，樹根抖了一下）……哎呀。'), say('洛千機', '（小聲）……第三次了。'), say('洛千機', '樹根自己動的。真的。')],
          [say('洛千機', '你們來看我？（擦汗，笑）還活著。每天都在修。'), say('洛千機', '修一根，就想起一件以前做過的事。……想起來的，都不太好。'), say('洛千機', '不過，能想起來，比較好。')],
          [say('洛千機', '樹上那幾位說我修得很慢。'), say('洛千機', '（摸摸鼻子）……可是，我沒有偷懶喔。'), say('洛千機', '你們要走了？路上小心。')]]))()); }; G.AMB.add(U_LUO, 1120, 640, { name: '洛千機', hold: 1, onTalk: luoTalk }).then(n => { if (n) { n.onTalk = luoTalk; n.face = -1; G.AMB.bubble(n, '（叩、叩、叩）', 160); } }); }); } catch (_) {} }; }
  const rnd2 = a => a[Math.floor(Math.random() * a.length)];
  /* 天京城內：昭寧常駐（尾聲之後），兇獸懸賞 */
  FREE.push({ id: 'szzn', map: 'SZ05', when: () => !!F().ep_tianjing, near: 'zn', r: 220, label: '昭寧公主', repeat: 1, walkIn: 1, cast: [{ k: 'zn', u: U_ZN, name: '昭寧公主', at: [1120, 620], face: -1 }],
    beats: () => [{ say: L(() => { const n = G.SZWEV && G.SZWEV.BT ? G.SZWEV.BT().claim.length : 0;
        return [昭(n ? '（看見你們，眼睛一亮）回來啦！兇獸的懸賞，我替你們留著。' : rnd2(['（翻著一疊公文）……又溜出來了。別跟裴大人說。', '外面的兇獸，我都記在這裡。打倒了，就來找我領賞。', '天京這幾天很安靜。……是你們的功勞。'])),
          { choice: [{ label: '兇獸懸賞', then: [{ do: () => G.STORY.later(2, () => G.SZWEV && G.SZWEV.bountyPanel()) }] }, { label: '沒事', then: [] }] }]; }) }] });
  /* 器紋：給 354 用（世界頭目 5% 掉落）——通關後、跟凌寒說過話、還沒開器冢時，掉這一區還缺的那一枚 */
  G.SZMK = { give: () => { if (!told() || F().qz_open) return false; const k = regionOf(SC.id); if (!k || marks()[k]) return false; marks()[k] = 1; G.SAVE.markDirty(); G.UI.banner('取得　' + MK[k][0], '器紋 ' + markN() + '／10'); return true; } };
  /* r3.773.0：器紋提示——通關後、和凌寒說過話（r3.775.0）、還沒交給凌寒前，走進還缺器紋的區域時，背包裡已有的器紋會發出微光（一張圖一次） */
  K.LOCKS.push(id => { const f = F(); if (!told() || f.qz_open) return; const mk = f.qz_marks || {}; if (!Object.keys(mk).length) return;
    for (const k in MK) if (MK[k][1].includes(id) && !mk[k]) { G.STORY.later(60, () => { if (SC.id !== id) return; fx({ x: G.H.x, y: G.H.y - 70, face: 1 }, 'holy_glint', 40); G.UI.toast('背包裡的器紋微微發光——這一帶還有一枚「' + MK[k][0] + '」'); }); return; } });
  /* r3.773.0：牛魔王　6 分鐘狂暴（前 30 秒喊話）；大白牛時，避火珠的冷光圈是唯一安全的地方（圈外每秒燒 3% 生命；冷光每 8 秒換位置） */
  (function nmWatch() { let t0 = 0, warned = 0, raged = 0, cx = 0, cy = 0, mv = 0; G.SZNM = { skip: sec => { t0 -= sec * 60; } };   /* 測試用 */
    setInterval(() => { try { const B = G.BOSS, enc = B && B.enc; if (SC.id !== 'SZ51' || !enc || enc.done || !/^sz_niumo/.test(enc.id || '')) { t0 = 0; warned = raged = 0; return; }
      if (G.DLG && G.DLG.active()) return; const e = enc.units[0], H2 = G.H; if (!e || e.st === 'dead') return; if (!t0) t0 = G.t; const sec = (G.t - t0) / 60;
      if (!warned && sec >= 330) { warned = 1; G.DLG.start(L(牛('山要整個燒起來了！再打不倒我，你們就一起燒成灰！'))()); }
      if (!raged && sec >= 360) { raged = 1; e.atk = Math.round(e.atk * 1.6); G.SC.shake = 10; G.UI.banner('火焰山　全面燃燒', '牛魔王的攻擊大幅提升'); }
      if (enc.id === 'sz_niumo_bull') { const k2 = G.HERO_H * SC.depth(H2.y) * 1.1;
        if (!cx || ++mv >= 16) { mv = 0; const pts = [[700, 640], [1050, 600], [1350, 660], [900, 720], [1200, 720]]; const q = pts[Math.floor(Math.random() * pts.length)]; cx = q[0]; cy = q[1]; }
        if (B.api && B.api.circle && mv % 2 === 0) B.api.circle(cx, cy, k2, 62, '120,200,255'); if (mv % 4 === 0) fx({ x: cx, y: cy, face: 1 }, 'frost_breath', 40);
        if (H2.hp > 0 && !(H2.inv > 0) && Math.hypot(H2.x - cx, (H2.y - cy) * 1.8) > k2 + 16 && mv % 2 === 1) { H2.hp = Math.max(1, H2.hp - Math.ceil(H2.hpMax * 0.03)); if (Math.random() < 0.4) fx({ x: H2.x, y: H2.y - 20, face: 1 }, 'fire_burst', 25); }
        if (raged && mv % 2 === 1 && Math.hypot(H2.x - cx, (H2.y - cy) * 1.8) > k2 + 16) H2.hp = Math.max(1, H2.hp - Math.ceil(H2.hpMax * 0.02)); } else { cx = 0; } } catch (x) {} }, 500); })();
  /* ---------- 牛魔王 ---------- */
  const 伙2 = t => say('伙夫', t), 蒙2 = t => say('蒙驍', t), 鐵 = t => say('sz_folk_smith', t), 牛 = t => say('sz_niumo_who', t);
  (function nmIds() { const ID = G.ID; if (!ID || !ID.CH) return setTimeout(nmIds, 60); ID.CH.sz_niumo_who = { id: 'sz_niumo_who', n: '牛魔王', bust: 'niumo', names: [] }; ID.CH.sz_satan_who = { id: 'sz_satan_who', n: '撒旦', bust: 'satan', names: [] }; ID.CH.sz_satan_f = { id: 'sz_satan_f', n: '撒旦', bust: 'satan_fallen', names: [] }; })();
  FREE.push({ id: 'sznm0', map: 'SZ22', when: () => done2() && !F().nm_rumor, near: null, cast: [{ k: 'ck', u: U_COOK, name: '伙夫', at: [1150, 620], face: 1 }, { k: 'mx', u: U_MENG, name: '蒙驍', at: [1300, 600], face: -1 }, { k: 'sm', u: 'n_sz_folk_smith', name: '鐵匠', at: [1000, 640], face: 1 }],
    beats: () => [{ say: L(伙2('（一邊切菜一邊說）你們聽說了沒？西邊那座一直在燒的山。'), 伙2('燒了好幾百年了。最近晚上，風從那邊吹過來的時候……會聽到牛在叫。'), 伙2('很大很大的牛。叫一聲，關上的旗子都會抖。'), 蒙2('（在旁邊）我派人去看過。山腳下的路，被一道火牆擋住了，人過不去。'),
        蒙2('鐵匠說，古書上寫，那座山的主人有一面令牌，叫「平天令」。拿著令牌，火牆才會讓路。'), 鐵('做令牌要三樣東西：牛角、芭蕉扇的葉子、還有一顆不怕火的珠子。'), 鐵('你們要是找得到，我就打給你們。')) }], done: () => flag('nm_rumor') });
  FREE.push({ id: 'sznm1', map: 'SZ22', when: () => F().nm_rumor && !F().nm_token, near: 'sm', r: 200, label: '鐵匠', repeat: 1, walkIn: 1, cast: [{ k: 'sm', u: 'n_sz_folk_smith', name: '鐵匠', at: [1000, 640], face: 1 }],
    beats: () => [{ say: L(() => F().nm_horn && F().nm_leaf && F().nm_pearl ? [鐵('（把三樣東西丟進爐子，打了一整夜）……好了。'), 鐵('（遞出一面黑鐵令牌，上面刻著兩個字：平天）拿著。我打了一輩子鐵，第一次打這種東西。'), { do: () => { F().nm_token = 1; G.SAVE.markDirty(); toastItem('平天令'); if (G.SZM_EXITS) G.SZM_EXITS(); } }]
        : [鐵('牛角、芭蕉扇的葉子、不怕火的珠子。'), 鐵('還差：' + [!F().nm_horn && '荒漠那個大傢伙的牛角', !F().nm_leaf && '醉仙湖底老芭蕉的葉子', !F().nm_pearl && '天池底下那位仙女的不怕火的珠子'].filter(Boolean).join('、') + '。')]) }] });
  FREE.push({ id: 'sznm2', map: 'SZ45', when: () => F().nm_rumor && !F().nm_leaf, near: 'jg', r: 220, label: '鮫人少女', walkIn: 1, cast: [{ k: 'jg', u: 'n_sz_jiao_girl', name: '鮫人少女', at: [1100, 620], face: -1 }],
    beats: () => [{ say: L(少2('芭蕉扇的葉子？我們村子的湖底，長著一棵很老的芭蕉。'), 少2('聽奶奶說，那是很久以前，鐵扇公主路過時種下的。'), 少2('（摘下一片葉子）上次你們沒有搶我們的珍珠。這個，送你們。')) }], done: () => { flag('nm_leaf'); toastItem('芭蕉扇葉'); } });
  FREE.push({ id: 'sznm3', map: 'SZ51', when: () => !FB.on && F().nm_token && !F().nm_clear, near: null, cast: [],
    beats: (C, m) => [{ fn: () => bStand(m, 'nm', 'b_sz_niumo', 'nm_idle', '牛魔王', 1050, 600, -1, 1.5), wait: 5 }, { until: () => m.C.nm && m.C.nm.u, late: () => 0, wait: 300 },
      { say: L({ do: () => { if (G.SZFX) G.SZFX.cue('fireSplit'); } }, nar('（整座山都是火。火牆前，平天令發出黑色的光，火往兩邊分開。）'), X('好熱……'), P('hayate', '這裡的風，全是燙的。'), nar('（山頂。一個牛頭人身的巨大魔王，坐在黑鐵王座上，手邊靠著一根混鐵棍。頭上戴著黑鐵冠。）'), 牛('……平天令。'),
        牛('幾百年了，還有人敢拿著我的令牌，走上我的山。'), 牛('（站起來，比你們高三倍）你們是誰？'), 蒼('從海的那一邊來的。'), 牛('（大笑）海的那一邊？哈！我還以為是那隻猴子又回來了！'),
        牛('這座山的火，是當年那隻猴子大鬧天宮，踢翻了太上老君的煉丹爐，爐磚掉下來燒成的。'), 牛('我老婆的芭蕉扇，扇一下就能滅火。……可是最近，山腳下裂開一道縫，冒出一根燒著的灰羽毛。'), 牛('扇子扇不熄它。老君爐的火燒不掉它。我只好坐在這裡壓著。'),
        牛('（舉起混鐵棍）可是我也好幾百年，沒有好好打一場了！'), 牛('來吧！讓我看看，海那邊的人，骨頭有多硬！')) },
      { fn: () => { bGone(m, 'nm'); freeBoss('SZ51', 'sz_niumo', [1050, 620], 10, [[0.55, [牛('（摔下鐵冠，掛在角上）哈哈哈……好！好久沒這麼痛快了！'), 牛('讓你們看看我真正的樣子！'), say('凌寒的聲音', '（避火珠發出冷光）……站在光裡。')]]], () => afterTalk([
          牛('（變回人形，單膝跪在地上，喘氣）……哈。哈哈。'), 牛('輸了。輸得很痛快。'), 牛('（從王座底下，拿出一根黑灰色的羽毛。羽毛還在冒煙）……這就是那根羽毛。'), 牛('連老君爐的火都燒不掉它。這不是天上的東西，也不是人間的東西。'),
          牛('我聽說，你們把一扇大門關上了。門後面，是很深很深的地方。'), 牛('門關上那天，這道縫就裂開了。……這根羽毛，應該就是從那裡來的。'), 牛('拿去。我壓不住它了，也不想再壓了。'), 牛('你們要是想知道它是誰的——就往最深的地方去。'),
          牛('（站起來，拿起棍子）以後要打架，再來找我。我的山，隨時讓路。')], () => { flag('nm_clear'); toastItem('混鐵棍、灰燼之羽'); G.UI.banner('稱號「平天」', ''); titleNow(); })); }, wait: 2 }] });
  /* ---------- 撒旦 ---------- */
  const 撒 = t => say('sz_satan_who', t), 撒2 = t => say('sz_satan_f', t), saReady = () => F().nm_clear && F().zy_clear && F().qz_clear;
  FREE.push({ id: 'szsa0', map: 'SZ39', when: () => saReady() && !F().sa_open, near: null, cast: [{ k: 'ly', u: U_LY, name: '黎鳶', from: [1000, 560], at: [760, 620], face: -1 }, LH2([600, 600]), standIn('nw', 'nuwa', '女媧', [520, 620], 1)],
    beats: () => [{ say: L({ do: () => { if (G.SZFX) G.SZFX.cue('crack'); } }, nar('（香格里拉。深谷底下的青銅大門。門前的地上，裂開一道細細的縫。縫裡，冒出灰色的煙。）'), 黎('（守在門前，看到你們，跑過來）蒼真！小雪！'), 黎('這道縫，三天前出現的。不是門——是門旁邊的地。'),
        黎('我每天都守著，可是……我不敢下去。下面，好像有東西在看我。'), nar('（灰燼之羽、深淵之鑰，在蒼真身上一起發熱。）'), 凌('（從後面走來）……羽毛、鑰匙、十件神器的力量。三樣都在你們身上。'), 凌('這道縫，是為你們開的。'),
        媧('（出現在蒼真身後，臉色很難看）……下面比泰坦睡的地方還深。'), 媧('我跟伏羲，從來沒有去過那麼深的地方。'), 媧('……要回來。一定要回來。'), 黎('我在上面守著。你們上來的時候，我第一個拉你們。')) }],
    done: () => { flag('sa_open'); if (G.SZM_EXITS) G.SZM_EXITS(); } });
  FREE.push({ id: 'szsa1', map: 'SZ52', when: () => !FB.on && F().sa_open && !F().sa_clear, near: null, cast: [],
    beats: (C, m) => [{ say: L(nar('（很長很長的黑暗。往下走的路，兩邊的石壁上刻著很老的圖：巨人、泰坦、八個頭的蛇……全部都在往下沉。）'), X('（握著蒼真的袖子）……這些畫，是從上往下刻的。'), X('好像有人在告訴後面來的人：「所有的東西，最後都會沉到這裡。」')) },
      { fn: () => bStand(m, 'st', 'b_sz_satan', 'st_idle', '撒旦', 1050, 600, -1, 1.7), wait: 5 }, { until: () => m.C.st && m.C.st.u, late: () => 0, wait: 300 },
      { say: L(nar('（深淵最底。沒有地，只有灰色的霧。霧中央，一個巨大的身影跪著，背對著你們。六隻翅膀垂在地上：兩隻灰白的羽翼，兩隻黑色的羽翼，兩隻只剩骨頭。）'), 撒('……羽毛，回來了。'), 撒('（慢慢站起來，轉過頭。臉像裂開的黑色大理石，眼睛是冷冷的金色）'),
        撒('我在這裡很久了。比泰坦久，比巨人久。'), 撒('我原本住在很高很高的地方。後來，我掉下來了。一直掉，一直掉，掉到所有東西都不會再往下的地方。'), 撒('從那天起，我就坐在這裡。看著上面的東西，一個一個掉下來。'), 撒('泰坦掉下來，巨人掉下來，那條八個頭的蛇也是從這裡爬上去的。'),
        撒('……前幾天，又掉下來一個。紅頭髮，一直在笑。'), 撒('他跟我說，上面有一群人，關門關得很緊。他說，他要在這裡等，等你們守不住。'), 撒('（看著蒼真）我跟他說——不用等。他們會自己下來。'), 撒('你看，你們真的來了。'),
        撒('（拔出黑色大劍）……我想看看，能把門關上的人，是什麼樣子。'), 撒('讓我看看，你們是不是也會掉下來。'), 撒('這些羽毛，曾經是白的。')) },
      { fn: () => { bGone(m, 'st'); freeBoss('SZ52', 'sz_satan', [1050, 620], 14, [[0.55, [撒2('（白羽一根一根燒成黑羽）……現在不是了。'), 撒2('（舉手，身後浮現一扇門）你們打倒過的，全部都掉到我這裡來了。……再打一次吧。')]],
          [0.3, [撒2('（把劍插進地裡，地上裂開十字的縫）時間到了。站在哪裡，由你們自己選。')]], [0.12, [撒2('快到底了。……掉下去的東西，不會再上來。')]]], () => afterTalk([
          nar('（撒旦跪下。六隻翅膀，一隻一隻散成灰。）'), 撒2('……你們沒有掉下來。'), 撒2('（看著上面，很遠很遠的地方——那裡，有一點很小的光）'), 撒2('……那一點光，是那扇門的縫。'), 撒2('我在這裡看了很久。從來沒有想過，要往上走。'),
          撒2('（笑了一下，很淡）……也許，我也只是忘了怎麼往上走。'), 撒2('走吧。趁我的翅膀還沒散完，路還亮著。'), nar('（散成灰的羽毛，往上飄，變成一條發亮的路。）'), nar('（霧的很遠處，傳來一聲笑。紅頭髮的影子，坐在黑暗裡，沒有追上來。）')], () => { flag('sa_back'); goMap('SZ39', [960, 540]); })); }, wait: 2 }] });
  FREE.push({ id: 'szsa2', map: 'SZ39', when: () => F().sa_back && !F().sa_clear, near: null, cast: [{ k: 'ly', u: U_LY, name: '黎鳶', at: [960, 560], face: 1 }, LH2([1100, 580]), standIn('nw', 'nuwa', '女媧', [800, 600], 1)],
    beats: () => [{ say: L(nar('（裂縫口。黎鳶趴在地上，手伸得長長的。）'), 黎('（抓住蒼真的手，用力一拉）……上來了！'), 黎('（哭著笑）我就說，我第一個拉你們！'), 媧('（鬆了一口氣，閉上眼睛）……回來了。'),
        { do: () => { if (G.SZFX) G.SZFX.cue('seal'); } }, nar('（凌寒把手按在裂縫上，五色的光流進去。裂縫慢慢合起來。）'), 凌('……這次，連縫都沒有了。'), X('（坐在地上，看著上面的天）……天好亮。')) }],
    done: () => { flag('sa_clear'); delete F().sa_open; G.SAVE.markDirty(); if (G.SZM_EXITS) G.SZM_EXITS(); toastItem('墮天大劍'); G.UI.banner('稱號「深淵之底」', ''); titleNow(); } });

  /* ======================= 地圖事件（台詞稿 2026-12-16_0950_SZ_MAPEVENT_SCRIPT_v1 v1.1） =======================
   * 進圖時判定：10%，同一張圖第 8 次保底（觸發後歸零）；一次進圖最多一個。先抽還沒演過的一次性事件，都演過再抽可重複的（同一人不連續、同組變化輪流）。
   * 用站位劇情（FREE）演：女媧、伏羲沒有圖也能用光點。獎勵道具還沒有實體 → 先跳提示（清單記在 ART_PENDING）。 */
  const MV = () => { const s = G.SAVE.data; return s.mev_sz = s.mev_sz || { rep: {}, cnt: {}, last: '' }; };
  const evDone = id => !!F()['mev_sz_' + id], evMark = id => { F()['mev_sz_' + id] = 1; G.SAVE.markDirty(); };
  const repN = (g, n) => { const r = MV().rep; const i = (r[g] || 0) % n; r[g] = i + 1; G.SAVE.markDirty(); return i; };
  const 孩 = t => say('小孩', t), 官 = t => say('官兵', t), 說 = t => say('sz_folk_storyteller', t), 大人 = t => say('大人', t);
  const KID = 'n_sz_folk_jiuli_child', TELLER = 'n_sz_folk_storyteller', TOWNS = ['SZ01', 'SZ04', 'SZ14', 'SZ22', 'SZ28', 'SZ34', 'SZ38'];
  const TOWNSEE = { SZ01: '琅琊港的船', SZ04: '城外的市集', SZ14: '神農架的藥田', SZ22: '荒漠的駱駝', SZ28: '醉仙湖的客棧', SZ34: '九黎的吊腳樓', SZ38: '雲上的城' };
  const TOWNFOOD = { SZ01: '海鹽餅', SZ04: '糖葫蘆', SZ14: '藥膳湯', SZ22: '烤羊肉', SZ28: '醉蝦', SZ34: '楓葉糕', SZ38: '酥油茶' };
  const pre = () => !F().sz16_merge, aft = () => done2(), mevFight = (title, waves, cb) => { if (G.MEV && G.MEV.fight) G.MEV.fight(title, waves, cb); else cb(); };
  const reward = n => { G.UI.toast('獲得　' + n); try { SZI.get(n); } catch (x) {} };
  /* who：同一人不連續；once：一次性；maps；cond；cast(map)；beats(C, m, map) 回傳 beats；end：演完要做的事 */
  const EVS = [
    { id: 'A1', who: '洛千機', once: 1, maps: ['SZ03'], cond: () => F().sz2_gate && pre(), cast: () => [{ k: 'lu', u: U_LUO, name: '洛千機', at: [900, 640], face: -1 }, { k: 'k1', u: KID, name: '小孩', at: [1000, 650], face: -1 }],
      lines: () => [nar('（路邊，洛千機蹲著，跟三個小孩比吹口哨。）'), 洛('喲！來得正好。你當裁判。'), 孩('大哥哥吹得好難聽！'), 洛('哪裡難聽？這是故鄉的吹法！'),
        { choice: [{ label: '小孩吹得好', then: [洛('……好吧，我認輸。'), nar('（洛千機給了小孩一顆糖。）')] }, { label: '洛千機吹得好', then: [孩('裁判偏心！'), 洛('（大笑）裁判說的算！')] }] },
        () => F().sz_trust === 1 ? [洛('（小孩跑走後，小聲）……我故鄉的人，從來不跟我比這種東西。'), 洛('（笑）好啦，走吧。')] : null] },
    { id: 'A2', who: '李長歌', once: 1, maps: ['SZ27'], cond: () => F().sz12_tower && !F().sz16_price, cast: () => [LIa([900, 640])],
      lines: () => [nar('（湖邊的柳樹下，李長歌抱著酒罈睡著了。）'), X('李長歌大人……會著涼的。')(), 李('（睜開一隻眼）……嗯？是你們啊。扶我一下。……腳不聽話了。'), nar('（扶回客棧。）'),
        三('（嘆氣）又是你們送回來的。（擺了兩個碗）坐吧，我請。'), 李('（趴在桌上，小聲）……三娘的酒，最好喝。'), 三('（背過身）……喝醉的人說的話，不算數。')], end: () => reward('醉仙酒 ×1') },
    { id: 'A3', who: '昭寧公主', once: 0, perMap: 1, maps: TOWNS, cond: m => F().wr_done && !F()['mev_sz_A3_' + m], cast: () => [{ k: 'zn', u: U_ZN, name: '斗笠少年', at: [900, 630], face: -1 }],
      lines: m => [nar('（據點裡，一個戴斗笠的「少年」在攤子前看東看西。）'), X('……那個人，是不是昭寧？')(), 昭('（嚇一跳，壓低斗笠）認、認錯人了！'), 昭('（被看了三秒）……好啦，是我。不要跟老師說。'),
        昭('我想看看' + (TOWNSEE[m] || '這裡') + '長什麼樣子。看完就回去。'), nar('（逛完，護送回天京。）'), 裴('（在城門口，滿頭大汗）公主！您又——！'), 昭('（躲到蒼真後面）是他們帶我去的！'), 蒼('……不是。')],
      end: m => { F()['mev_sz_A3_' + m] = 1; reward('昭寧的謝禮'); if (TOWNS.every(t => F()['mev_sz_A3_' + t])) { evMark('A3'); G.UI.banner('稱號「公主的護衛」', ''); titleNow(); } } },
    { id: 'A4', who: '屠剛', once: 1, maps: ['SZ03'], cond: () => F().sz7_helian, cast: () => F().sz_tugang === 'spare' ? [{ k: 'tg', u: U_TG, name: '屠剛', at: [900, 640], face: -1 }] : [{ k: 'zn', u: U_ZN, name: '昭寧公主', at: [900, 630], face: -1 }],
      lines: () => F().sz_tugang === 'spare' ? [nar('（商隊被山賊殘部堵在路中間。前面一個大漢掄著大刀擋著。）'), 屠2('（回頭）……是你們。'), 屠2('這些是以前跟著我的人，不肯改行。我來帶他們回去。'), 屠2('（對山賊）要打就打我。商隊的東西，一根草都不准碰！')]
        : [nar('（黑虎寨舊址。一塊新的石碑。昭寧公主站在碑前。）'), 昭('碑上寫的，是被山賊害死的商人，也有被逼上山的農民。'), 昭('……兩邊的名字，我都刻上去了。'), 昭('我想記住，這種事不要再發生。')],
      fight: () => F().sz_tugang === 'spare' ? ['山賊殘部', [{ t: ['sz_bandit_second'], n: 4 }, { t: ['sz_bandit_second'], n: 5 }], [屠2('（喘氣）……以前，我也是站在他們那邊的。'), 屠2('謝了。下次經過驛站，酒錢我出。')]] : null },
    { id: 'A5', who: '蒙驍', once: 1, maps: ['SZ23'], cond: () => F().sz7_helian, cast: () => [{ k: 'mx', u: U_MENG, name: '蒙驍', at: [900, 640], face: -1 }],
      lines: () => [nar('（山谷裡，蒙驍帶著幾個官兵被沙鬼圍住。）'), say('蒙驍', '來得好！左邊交給你們！')],
      fight: () => ['沙鬼', [{ t: ['sz_shagui_blade', 'sz_shagui_bow'], n: 5 }, { t: ['sz_shagui_blade'], n: 4, elite: '沙鬼隊長', eliteT: 'sz_shagui_rider', eliteSub: '還在等命令的騎兵' }], [say('蒙驍', '哈！痛快。拒馬關欠你們一頓飯。')]] },
    { id: 'A6', who: '禽小鈴', once: 1, maps: ['SZ06'], cond: () => F().mo_kogong, cast: () => [{ k: 'ql', u: U_QL, name: '禽小鈴', at: [900, 640], face: -1 }],
      lines: () => [鈴('（追著一隻木頭小鳥跑）站住——！那是我做的傳信鳥，牠不聽話！'), 鈴('幫我抓住牠！不要打壞！')], game: () => 'bird',
      post: () => [nar('（追了三次，終於從樹枝上把木頭小鳥抓下來。）'), 鈴('抓到了！……奇怪，我明明只教牠飛直線。')], end: () => reward('機關零件 ×3') },
    { id: 'A7', who: '女媧', once: 1, maps: ['SZ19'], cond: () => F().sz15_vow && !F().sz16_siege, cast: () => [standIn('nw', 'nuwa', '女媧', [860, 580], -1), standIn('fx', 'fuxi', '伏羲', [960, 590], -1)],
      lines: () => [nar('（夜裡。殿外的石階上，女媧和伏羲並肩坐著。）'), 媧('……哥哥，會不會已經不記得我們了？'), 羲('他把自己變成了天和地。天和地，不需要記得誰。'), 媧('可是我記得他。'), 羲('……嗯。所以我們在等。'),
        { choice: [{ label: '出聲', then: [媧('（回頭，笑）……被聽到了。'), 羲('坐吧。崑崙的星星，很少有人陪著看。')] }, { label: '悄悄離開', then: [nar('（兩人繼續看著天，沒有再說話。）')] }] }] },
    /* ---------- 通關後一次性 ---------- */
    { id: 'B1', who: '李長歌', once: 1, maps: ['SZ27'], cond: () => aft(), cast: () => [LIa([900, 640])],
      lines: () => { const f = F(), n = ['b1_gourd', 'b1_tassel', 'b1_blade'].filter(k => f[k]).length; if (!f.b1_start) return [nar('（湖邊，李長歌拿著一根樹枝在練劍。練到一半停住。）'), 李('……這一招，叫什麼來著？'), 李('手記得，名字忘了。'), { do: () => { F().b1_start = 1; G.SAVE.markDirty(); } }, nar('（找回他的舊物：天京茶館的酒葫蘆、真綠洲的劍穗、涿鹿的斷刀。）')];
        return [李(n < 3 ? '找到了嗎？……不急。' : '（揮出那一招）……「一劍長歌」。'), ...(n >= 3 ? [李('……想起一個名字，就夠了。剩下的，你們替我記著。')] : [])]; },
      done: () => ['b1_gourd', 'b1_tassel', 'b1_blade'].every(k => F()[k]), end: () => { if (['b1_gourd', 'b1_tassel', 'b1_blade'].every(k => F()[k])) reward('李長歌的劍穗（飾品）'); } },
    { id: 'B2', who: '姜芷', once: 1, maps: ['SZ15'], cond: () => aft() && F().sz_pill === 'jiang', cast: () => [{ k: 'jz', u: U_JZ, name: '姜芷', at: [900, 640], face: -1 }],
      lines: () => [姜2('（背著藥簍）你們！……我睡了好久，好多藥草都不認得了。'), 姜2('山裡有一條大蛇守著我要的草。幫我擋一下就好。')],
      fight: () => ['守草的大蛇', [{ t: ['sz_huashe'], n: 3, elite: '巴蛇', eliteT: 'sz_bashe', eliteSub: '守著藥草的大蛇' }], [姜2('採到了！（遞出一包藥）這是謝禮。……我醒來第一個想謝的，就是你們。')]] },
    { id: 'B3', who: '黎鳶', once: 1, maps: ['SZ37'], cond: () => aft(), cast: () => [{ k: 'ly', u: U_LY, name: '黎鳶', at: [900, 620], face: -1 }],
      lines: () => [黎('（拿著石斧站在門前）你們來得正好！'), 黎('門很安靜，可是門旁邊的地，偶爾會爬出東西來。')],
      fight: () => ['深淵之物', [{ t: ['sz_abyss_crawler'], n: 5 }, { t: ['sz_abyss_crawler'], n: 6 }], [黎('（擦汗）……每天都這樣，我已經習慣了。'), 黎('媽媽說，守門的人要吃飽。走，回寨子吃飯！')]] },
    { id: 'B4', who: '凌寒', once: 1, maps: ['SZ12'], cond: () => aft(), cast: () => [LH2([860, 620]), standIn('nw', 'nuwa', '女媧', [940, 600], -1)],
      lines: () => [nar('（冰面上，凌寒一步一步慢慢走。女媧飄在她旁邊，手伸著，隨時準備扶。）'), 凌('……我可以自己走。'), 媧('我知道。（手還是伸著）'), 凌('（停下來，看著蒼真）陪我走一圈吧。她太緊張了。'), nar('（走完一圈。）'),
        凌('……用腳走路，比用冰壓著火，難多了。'), 媧('（小聲）妳走得很好。')] },
    { id: 'B5', who: '說書人', once: 1, maps: ['SZ05'], cond: () => aft(), cast: () => [{ k: 'st', u: TELLER, name: '說書人', at: [900, 620], face: -1 }],
      lines: () => [說('（拍醒木）話說那一日，東海來了一位神仙，一劍劈開了天門——'), X('……蒼真，他講的是我們嗎？')(), 說('——那神仙身高八尺，三頭六臂！'),
        { choice: [{ label: '糾正他', then: [說('……啊？那、那請問真正是怎麼樣的？'), nar('（蒼真說了金丹、紅髮槍客、山賊頭目後來的事。）'), 說('好！明天起，照這個版本講！')] }, { label: '讓他講', then: [nar('（台下的人聽得很高興，大家拍手。）'), X('……算了，大家開心就好。')()] }] }], end: () => reward('說書人的話本（收藏品）') },
    { id: 'B6', who: '鮫人少女', once: 1, maps: ['SZ27'], cond: () => aft(), cast: () => [{ k: 'jg', u: 'n_sz_jiao_girl', name: '鮫人少女', at: [900, 620], face: -1 }],
      lines: () => [少2('（躲在碼頭邊，只露出眼睛）……人類的市集，好熱鬧。'), 少2('可是我上岸的話，大家會不會嚇到？'),
        { choice: [{ label: '帶她逛', then: [nar('（她披著' + (xueHere() ? '小雪' : '白丸找來') + '的外衣，逛了一圈。）'), 少2('那個甜甜的，叫什麼？'), X('糖葫蘆！')()] }, { label: '幫她買', then: [nar('（買了糖葫蘆給她。）'), 少2('……下次，我要自己上來買。')] }] }] },
    { id: 'B7', who: '女媧', once: 1, maps: ['SZ27'], cond: () => aft(), cast: () => [standIn('nw', 'nuwa', '女媧', [900, 600], -1), { k: 'k1', u: KID, name: '小孩', at: [1000, 640], face: -1 }],
      lines: () => [nar('（河邊，幾個小孩圍著一個長頭髮的女人，看她用泥巴捏小人。）'), 孩('姊姊捏得好像！這個是我！'), 孩('妳是誰？'), 媧('（笑）很久很久以前，我也這樣捏過。捏了很多很多。'), 媧('（看著蒼真）……你們也來一個？')], end: () => reward('泥人・蒼真（收藏品）') },
    { id: 'B8', who: '伏羲', once: 1, maps: ['SZ04'], cond: () => aft(), cast: () => [standIn('fx', 'fuxi', '伏羲', [900, 600], -1), { k: 'k1', u: KID, name: '小孩', at: [1000, 640], face: -1 }],
      lines: () => [nar('（路邊，伏羲在地上畫八卦，幾個小孩排隊。）'), 羲('你明天會掉進水溝。'), 孩('真的假的？'), nar('（大人們圍過來，臉色很難看。）'), 大人('你這個人，怎麼亂嚇小孩！'), 蒼('……他是我們的朋友。'), 羲('（小聲）我只是說實話。'),
        X('伏羲大人，說好的事情就好……')(), 羲('（想了想，對小孩）……你明天會撿到一枚銅錢。在水溝旁邊。'), 孩('（開心）好耶！')] },
    { id: 'B9', who: '伏羲', once: 1, maps: ['SZ15'], cond: () => aft(), cast: () => [standIn('fx', 'fuxi', '伏羲', [900, 600], -1)],
      lines: () => { const f = F(); if ((f.b9_wood || 0) < 3) return [羲('伏羲琴，開門的時候用掉了。'), 羲('我想再做一把。……普通的就好，不用有力量。'), 羲('神農架有一種桐木，敲起來聲音很好。幫我找 3 塊。（已有 ' + (f.b9_wood || 0) + ' 塊）')];
        return [羲('（彈了一下）……聲音不錯。'), 羲('這把琴，只能讓人聽了開心。……這樣就夠了。')]; }, done: () => (F().b9_wood || 0) >= 3, end: () => { if ((F().b9_wood || 0) >= 3) G.UI.toast('伏羲彈琴的地方，變成了休息點'); } },
    { id: 'B10', who: '女媧', once: 1, maps: ['SZ34'], cond: () => aft(), cast: () => [standIn('nw', 'nuwa', '女媧', [700, 600], 1), { k: 'ly', u: U_LY, name: '黎鳶', at: [1100, 640], face: -1 }, { k: 'su', u: U_SU, name: '黎素心', at: [1200, 630], face: -1 }],
      lines: () => [nar('（寨子外的樹後面，女媧偷偷看著篝火邊的黎鳶和聖母。）'), 媧('（發現蒼真）噓……'), 媧('我只是想看看她。她有哥哥的血。'), 媧('……可是她現在有媽媽了。我不想打擾。'),
        { choice: [{ label: '帶她過去', then: [{ do: () => { F().b10_join = 1; G.SAVE.markDirty(); } }, 黎('女媧大人！要不要一起吃飯？'), 媧('（愣住，然後笑）……好。')] }, { label: '陪她看', then: [nar('（兩人在樹後看了很久。）'), 媧('……這樣就好。')] }] }],
      done: () => !!F().b10_join },
    /* ---------- 可重複 ---------- */
    { id: 'C1', who: '壺公', maps: ['SZ19', 'SZ38', 'SZ40'], cond: () => F().sz15_five, cast: () => [KG([900, 620], -1)],
      lines: () => { const c = F().c1_fix = (F().c1_fix || 0) + 1; return [[壺('膝蓋又不動了。……這是第幾次了？'), say('禽小鈴', '（遠遠的聲音）第' + (c + 7) + '次！')], [壺('這次是手肘。我想抓癢，結果手卡在背後了。')], [壺('我跟小鈴說，我想要一個會轉的頭。她說不行。')], [壺('……其實沒有壞。我只是想找人說話。')]][repN('C1', 4)].concat([nar('（拿機關零件替他修好了。壺公修理次數：' + c + '）')]); }, end: () => reward('機關零件 ×1') },
    { id: 'C2', who: '昭寧公主', maps: TOWNS, cond: () => evDone('A3'), cast: () => [{ k: 'zn', u: U_ZN, name: '昭寧公主', at: [900, 630], face: -1 }],
      lines: m => [[昭('這次我有跟老師說！……說我去書房。')], [昭('我想吃這裡的' + (TOWNFOOD[m] || '名產') + '。吃完就走！')], [昭('你們看，我學會騎馬了！……下來的方法還沒學。')], [昭('老師最近都不罵我了。……我有點擔心他。')]][repN('C2', 4)], end: m => reward((TOWNFOOD[m] || '名產') + ' ×1') },
    { id: 'C3', who: '李長歌', maps: ['SZ28'], cond: () => aft(), cast: () => [LIa([880, 630])],
      lines: () => [[李('三娘說我每天都點兩碗。……那就兩碗吧。')], [李('這個護身符，上面寫的字我看不懂。可是我每天都帶著。')], [李('湖心亭那個老頭，每天都問我要不要下棋。我說，等人來。')], [李('我好像，以前很會喝酒。'), 三('你現在也很會。')], [李('你們回來了啊。……我是說，歡迎。')]][repN('C3', 5)], end: () => reward('醉仙酒 ×1') },
    { id: 'C4', who: '屠剛', maps: ['SZ03'], cond: () => evDone('A4'), cast: () => F().sz_tugang === 'spare' ? [{ k: 'tg', u: U_TG, name: '屠剛', at: [900, 640], face: -1 }] : [{ k: 'so', u: 'n_sz_frontier_soldier', name: '官兵', at: [900, 640], face: -1 }],
      lines: () => F().sz_tugang === 'spare' ? [[屠2('今天的商隊，要過荒漠。順路的話，一起走？')], [屠2('以前的兄弟，又回來兩個。')], [屠2('驛站的帳，我算不清。……你們會算數嗎？')]][repN('C4s', 3)]
        : [[官('昭寧公主的命令：這條路，每天要巡三次。')], [官('最近路上安全多了。商人都說要謝謝你們。')], [官('黑虎寨那塊碑，常常有人去放花。')]][repN('C4k', 3)], end: () => { F().sz_disc = Date.now() + 600000; G.SAVE.markDirty(); reward('通行商人折扣：神州的店八折（10 分鐘）'); } },
    { id: 'C5', who: '蒙驍', maps: ['SZ23'], cond: () => evDone('A5'), cast: () => [{ k: 'mx', u: U_MENG, name: '蒙驍', at: [900, 640], face: -1 }],
      lines: () => { const i = repN('C5', 3); return [[say('蒙驍', '沙鬼又來探路了。一起趕走！'), { do: () => { F().c5_fight = 1; } }], [say('蒙驍', '伙夫說，你們上次吃了三碗飯。')], [say('蒙驍', '我在想，要不要把拒馬關的牆再加高一點。……你們覺得呢？')]][i]; },
      fight: () => F().c5_fight ? ['探路的沙鬼', [{ t: ['sz_shagui_blade', 'sz_shagui_bow'], n: 4 }], null] : null, end: () => { F().c5_fight = 0; reward('拒馬關軍糧 ×1'); } },
    { id: 'C6', who: '禽小鈴', maps: ['SZ40', 'SZ06'], cond: () => evDone('A6'), cast: () => [{ k: 'ql', u: U_QL, name: '禽小鈴', at: [900, 640], face: -1 }],
      lines: () => { const i = F().c6_i = repN('C6', 4); return [[鈴('這是會自己掃地的機關！……牠把門也掃掉了。')], [鈴('傳信鳥又跑了！幫我抓回來！')], [鈴('鉅子爺爺說我太吵。我做了一個會幫我說話的機關，結果它更吵。')], [鈴('幫我試試這個！'), nar('（身上暖暖的，力氣好像大了一點。）')]][i]; },
      game: () => F().c6_i === 1 ? 'bird' : null, post: () => F().c6_i === 1 ? [nar('（又幫她把木頭小鳥抓了回來。）'), 鈴('下次我要給牠綁一條繩子。')] : null,
      end: () => { if (F().c6_i === 3) mevBuff('atk', 10, '小鈴的機關：攻擊 +10%'); reward('機關零件 ×1'); } },
    { id: 'C7', who: '女媧', maps: ['SZ27', 'SZ34'], cond: () => evDone('B7'), cast: () => [standIn('nw', 'nuwa', '女媧', [900, 600], -1)],
      lines: () => [[媧('這次捏誰好呢？')], [媧('這個鼻子……捏歪了。算了，很可愛。')], [媧('小孩說，要捏一個會飛的。我捏了一隻鳥。')]][repN('C7', 3)],
      end: () => { const L2 = ['小雪', '白丸', '葛葉', '茨木', '颯', '汐音', '源賴光', '役小角', '建御雷', '黎鳶', '李長歌', '昭寧']; const i = F().c7_n = (F().c7_n || 0) + 1; if (i <= L2.length) reward('泥人・' + L2[i - 1] + '（收藏品）'); if (i === L2.length) G.UI.banner('稱號「女媧的泥人」', ''); titleNow(); } },
    { id: 'C8', who: '伏羲', maps: ['SZ04', 'SZ05'], cond: () => evDone('B8'), cast: () => [standIn('fx', 'fuxi', '伏羲', [900, 600], -1)],
      lines: () => { const i = F().c8_i = Math.floor(Math.random() * 4); return [nar('（伏羲在地上畫八卦，替蒼真算了一次。）'), [羲('大吉。今天你撿到的東西會比較多。'), 羲('吉。今天你的腳步很輕。'), 羲('平。今天……很普通。普通也很好。'), 羲('凶。今天小心頭上。')][i], nar('（伏羲說的都是實話。）')]; },
      end: () => { const i = F().c8_i; if (i === 0) { mevBuff('gold', 30, '大吉：打倒妖怪掉的錢 +30%'); mevBuff('exp', 15, ''); } else if (i === 1) mevBuff('mspd', 15, '吉：移動速度 +15%'); else if (i === 3) mevOmen(); } },
    { id: 'C9', who: '黎鳶', maps: ['SZ37'], cond: () => evDone('B3'), cast: () => [{ k: 'ly', u: U_LY, name: '黎鳶', at: [900, 620], face: -1 }],
      lines: () => { const i = repN('C9', 4); F().c9_fight = i === 0 ? 1 : 0; return [[黎('今天有一隻特別大的！')], [黎('媽媽做了飯糰，說是跟小雪學的。')], [黎('我寫了一封信給太吉叔。……可是不知道怎麼寄。')], [黎('今天很安靜。……安靜的時候，我會哼那首歌。')]][i]; },
      fight: () => F().c9_fight ? ['特別大的深淵之物', [{ t: ['sz_abyss_crawler'], n: 3, elite: '特別大的深淵之物', eliteT: 'sz_abyss_crawler', eliteSub: '從門旁邊的地爬出來', eliteK: 6 }], null] : null, end: () => reward('九黎的乾糧 ×1') },
    { id: 'C10', who: '說書人', maps: ['SZ05'], cond: () => evDone('B5'), cast: () => [{ k: 'st', u: TELLER, name: '說書人', at: [900, 620], face: -1 }],
      lines: () => { const T = ['琅琊港', '天京', '山脈', '長白山', '神農架', '崑崙', '荒漠', '九黎', '醉仙湖', '妖界', '高原', '香格里拉', '無盡深淵']; return [說('話說上一回——' + T[repN('C10', T.length)] + '那一段！'), nar('（講了一段，台下拍手。）'), 孩('然後呢？然後呢？'), 說('欲知後事如何，且聽下回分解！')]; }, end: () => reward('銅錢') },
    { id: 'C11', who: '姜芷', maps: ['SZ14', 'SZ15'], cond: () => evDone('B2'), cast: () => [{ k: 'jz', u: U_JZ, name: '姜芷', at: [900, 640], face: -1 }],
      lines: () => [[姜2('我認回三種草了！')], [姜2('婆婆說我睡著的時候，你們來看過我。……謝謝。')], [姜2('這個草，聞起來像下雨天。給你們。')]][repN('C11', 3)], end: () => reward('回復藥 ×2') },
    { id: 'C12', who: '鮫人少女', maps: ['SZ27'], cond: () => evDone('B6'), cast: () => [{ k: 'jg', u: 'n_sz_jiao_girl', name: '鮫人少女', at: [900, 620], face: -1 }],
      lines: () => [[少2('我自己買到糖葫蘆了！')], [少2('人類的布好軟。族長說不准買。')], [少2('我教村裡的小孩說『謝謝』了。')]][repN('C12', 3)], end: () => reward('鮫人珍珠 ×1') }];
  /* 李長歌的舊物、伏羲的桐木：在對應地圖打怪時撿到（B1、B9 開始後） */
  (function oldItems() { const R = G.RPG; if (!R || !R.onKill) return setTimeout(oldItems, 100); const k0 = R.onKill; R.onKill = function (e) { const r = k0.apply(this, arguments); try { const f = F(), id = SC.id;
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
  G.SZMEV = { BIRD, MEVP: () => MEVP, omen: d => mevOmen(d) };   /* 測試用 */
  (function bw() { const d0 = G.drawNpc; if (!d0) return setTimeout(bw, 80); G.drawNpc = function (n) { if (!n || !n.szWood) return d0.apply(this, arguments); if (!n.u || !n.clip) return; const c = G.ctx, A = G.ANIM, s2 = SC.depth(n.y);
      n.ms = (n.ms || 0) + 16.7; const sc = 1.4 * G.HERO_H * s2 / (n.u.refH || 200), lf = (n.lift || 0) * s2; c.save(); c.globalAlpha = 0.25; c.fillStyle = '#000'; c.beginPath(); c.ellipse(n.x, n.y, 14 * s2, 5 * s2, 0, 0, 6.283); c.fill(); c.restore();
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

})();
