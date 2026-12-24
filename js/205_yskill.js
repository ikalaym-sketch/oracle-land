/* ==========================================================================
 * 檔案    : js/205_yskill.js
 * 版本    : r3.838.0  (2026-12-24)　劇情模式特效全面換新：頭目 98、劍豪對決、龍篇、夥伴 8、一般妖怪改用天下爭霸同一套特效；裝備技 29 招照說明修正效果並換新特效；裝備技頁補說明、圖示、強度
 * 舊版    : r3.833.0  (2026-12-23)　天下爭霸：全武將招式特效、切換武將蒼真留場、蒼真換武器、出征統一、布陣站定、頭目走到前線；特效計數卡死修正；上色改走顯示卡
 * 舊版    : r3.772.0  (2026-12-16)　神州補件第二輪敵人技能 Y163～Y168（俯衝螫刺、閃到背後、呼雨水柱、冰絲、鑽泥、潛水突進）
 * 舊版    : r3.769.1  (2026-12-16)　深淵觸鬚固定在地裂上不走（出場播冒出動作）
 * 舊版    : r3.769.0  (2026-12-16)　神州補件敵人技能 Y157～Y162（衛士肩弩、投石、拳鬥衝撞、重盾反擊、爬行者撲擊、觸鬚地裂；特效用現有 ELFX）
 * 舊版    : r3.763.0  (2026-12-15)　神州・山海經妖怪 43 種的技能（Y114～Y156；鑽地＝blink、沙鬼弓兵箭 sz_arrow；沿用現有招式種類與 ELFX 特效）
 * 說明    : 1. 技能：每種造型一招（企劃表的「技能」），播新圖的 skill／summon 動作，觸發格對齊判定，特效照 animation.json 的事件（位置、方向）。
 *              招式種類：melee 前方範圍（可多段）、spin／nova 自身周圍、beam 正前方直線、charge 衝刺（可留火）、proj 投射物、ground 目標腳下、
 *              blink 化煙瞬移到背後、grab 抱住吸血、summon 召喚、explode 自爆、stone 石化減傷、ward 同伴減傷結界。
 *              參數表 SK（以造型編號為鍵）；要改單一隻用 G.YK.OVR，例 G.YK.OVR.kodama = { sk: { root: 90 } }（只蓋寫到的欄位）。
 *           2. 普攻事件：影巫女擲符、式神紙刃在命中格飛出（純特效）。
 *           3. 特殊動作：鎧鬼正面受擊時播架擋；石狛犬石化時播石化循環；餓鬼抱住時播抱住循環。
 *           4. 小紙人（式神召喚）：最多同時 4 隻、10 秒後自己消散、不掉寶。
 *           ・效能：技能只在出手時建立物件；特效清單、投射物各一份，換圖清空；每隻怪每次只查一次參數表（快取在 e._ysk）。
 * 依賴    : 139_foeai（tryMove 呼叫 tryS；G.FOEAI.U 的 begin／finish／circ／lane／hurt…）、204_yokai（YK）、03_actors（drawOni 的 e.mv.an／e._an、e._sc）、12_anim（ANIM.draw）
 * ========================================================================== */
(function () {
  'use strict';
  const SC = G.SC, A = G.ANIM, TK = 1000 / 60, HH = () => G.HERO_H, S = y => SC.depth(y), rnd = (a, b) => a + Math.random() * (b - a);
  const U = () => G.FOEAI && G.FOEAI.U, YK = () => G.YK;
  /* 招式參數（距離、半徑以「主角身高」為單位；m＝攻擊倍率；cd＝冷卻格數；W＝起手格數；rng＝出招距離） */
  const SK = {
    Y001: { k: 'melee', W: 40, r: 0.8, m: 0.8, kb: 0.35, cd: 420, rng: [0, 1.6] },
    Y002: { k: 'charge', W: 42, L: 1.8, m: 1.2, kb: 0.9, stn: 24, cd: 480, rng: [0.8, 3] },
    Y003: { k: 'proj', W: 36, m: 0.6, sp: 0.06, cd: 420, rng: [1.2, 6] },
    Y004: { k: 'charge', W: 36, L: 3, m: 0.9, kb: 0.5, cd: 420, rng: [1.2, 4.5] },
    Y005: { k: 'ground', W: 54, r: 0.6, m: 0.7, root: 75, cd: 540, rng: [1, 6] },
    Y006: { k: 'grab', W: 30, r: 0.5, m: 0.3, n: 3, heal: 0.6, hold: 72, cd: 540, rng: [0, 1.4] },
    Y007: { k: 'beam', W: 40, L: 2.8, m: 1.1, kb: 1, cd: 450, rng: [0.8, 3] },
    Y008: { k: 'blink', W: 34, r: 0.6, m: 1.1, cd: 480, rng: [1, 4] },
    Y009: { k: 'spin', W: 40, r: 0.95, m: 1.2, kb: 0.4, cd: 450, rng: [0, 1.5] },
    Y010: { k: 'nova', W: 48, r: 1.7, m: 0.5, stn: 54, cd: 600, rng: [0, 2.2] },
    Y011: { k: 'proj', W: 34, m: 0.75, sp: 0.07, cd: 420, rng: [1.2, 6] },
    Y012: { k: 'proj', W: 36, m: 0.6, sp: 0.075, cd: 480, rng: [1.2, 6] },
    Y013: { k: 'summon', W: 40, n: 2, max: 4, cd: 720, rng: [1, 7] },
    Y014: { k: 'explode', W: 50, r: 1.0, m: 1.8, cd: 600, rng: [0, 1.2] },
    Y015: { k: 'stone', W: 30, dur: 180, dr: 0.7, cd: 720, rng: [0, 3] },
    Y016: { k: 'charge', W: 44, L: 4, m: 1.1, kb: 0.6, trail: 1, cd: 540, rng: [1.5, 5] },
    Y017: { k: 'ground', W: 50, r: 0.55, m: 1.4, cd: 480, rng: [1.2, 6] },
    Y018: { k: 'ward', W: 40, r: 3, dr: 0.4, dur: 300, cd: 720, rng: [0, 8] },
    Y019: { k: 'nova', W: 50, r: 1.7, m: 1.2, kb: 0.7, cd: 540, rng: [0, 2] },
    Y020: { k: 'ground', W: 48, r: 0.75, m: 1.4, cd: 480, rng: [1, 6] },
    /* r3.318.0：第 2 批 */
    Y021: { k: 'charge', W: 40, L: 4, m: 1.2, kb: 0.6, cd: 480, rng: [1.5, 5] },
    Y022: { k: 'beam', W: 44, L: 1.6, w: 0.9, m: 0.4, stn: 60, cd: 600, rng: [0, 1.8] },
    Y023: { k: 'beam', W: 46, L: 2.4, w: 0.6, m: 0.8, stn: 60, cd: 540, rng: [1, 2.6] },
    Y024: { k: 'charge', W: 38, L: 4.2, m: 1.3, kb: 0.5, cd: 480, rng: [1.5, 5] },
    Y025: { k: 'melee', W: 54, r: 1.25, cx: 1.1, m: 1.6, kb: 0.8, cd: 600, rng: [0, 2.2] },
    Y026: { k: 'proj', W: 44, m: 0.5, sp: 0.06, root: 75, cd: 600, rng: [1.5, 7] },
    Y027: { k: 'proj', W: 34, m: 0.6, sp: 0.07, cd: 420, rng: [1.2, 5] },
    Y028: { k: 'proj', W: 36, m: 0.55, sp: 0.08, cd: 450, rng: [1.5, 7] },
    Y029: { k: 'grab', W: 40, r: 0.7, cx: 1.2, m: 0.3, n: 3, heal: 0.6, hold: 72, cd: 600, rng: [0.8, 2.2] },
    Y030: { k: 'leap', W: 40, r: 0.9, m: 1.2, kb: 0.6, cd: 480, rng: [1.5, 5] },
    Y031: { k: 'nova', W: 50, r: 1.5, m: 1.1, kb: 0.8, cd: 540, rng: [0, 2] },
    Y032: { k: 'beam', W: 50, L: 3.2, w: 0.9, m: 1.0, kb: 1.3, cd: 540, rng: [0.5, 3.2] },
    Y033: { k: 'grab', W: 34, r: 0.55, m: 0.45, n: 2, heal: 0, hold: 50, cd: 540, rng: [0, 1.4] },
    Y034: { k: 'charge', W: 36, L: 4, m: 1.2, kb: 0.7, cd: 450, rng: [1.5, 5] },
    Y035: { k: 'collapse', W: 1, dur: 180, hp: 0.4 },
    Y036: { k: 'counter', W: 40, r: 0.9, m: 1.3, kb: 0.6, cd: 420, rng: [0, 1.8] },
    Y037: { k: 'beam', W: 44, L: 2.6, w: 0.8, m: 0.7, kb: 1.6, cd: 480, rng: [0.8, 3] },
    Y038: { k: 'leap', W: 42, r: 0.7, m: 1.2, kb: 0.5, cd: 480, rng: [1.5, 5.5] },
    Y039: { k: 'leap', W: 44, r: 0.6, m: 1.4, kb: 0.6, cd: 480, rng: [1.8, 6] },
    Y040: { k: 'nova', W: 46, r: 1.3, m: 1.0, stn: 36, cd: 540, rng: [0, 1.8] },
    Y101: { k: 'leap', W: 46, r: 0.9, m: 1.3, kb: 0.7, wave: 3, cd: 540, rng: [1.2, 4.5] },
    /* r3.745.0：百鬼夜行・龍篇（Y102～Y113）。特效：有交接圖的照動畫事件播（rope_whip、sound_wave、三首火、quake_ring、shard_spray、harpoon_rope、spark_burst、dust_trail），
     * 沒有的用 ELFX 零件（efx：腐化人形紫色刀光／劈砍、妖虎爪痕、狂豬撞擊塵土、一本踏鞴落地裂地）；alt＝第二招（妖虎咆哮）；col＝第一次倒下先碎裂再重組（瀬戸大將） */
    Y102: { k: 'rope', W: 44, L: 2.6, w: 0.45, m: 0.7, stn: 30, cd: 540, rng: [1.1, 2.7] },
    Y103: { k: 'beam', W: 46, L: 2.6, w: 0.9, m: 0.8, stn: 40, cd: 540, rng: [0.8, 2.8] },
    Y104: { k: 'nova', W: 48, r: 1.35, m: 1.1, cd: 540, rng: [0, 1.6] },
    Y105: { k: 'leap', W: 44, r: 1.1, m: 1.5, kb: 0.9, cd: 540, rng: [1.5, 5], efx: 'stomp' },
    Y106: { k: 'beam', W: 44, L: 2.2, w: 0.8, m: 1.0, kb: 0.6, cd: 480, rng: [0.6, 2.4], col: 1, colA: 'shatter', colB: 'reform', dur: 110, hp: 0.5 },
    Y107: { k: 'leap', W: 40, r: 0.9, m: 1.4, kb: 0.8, cd: 480, rng: [1.6, 5.5], efx: 'tiger_claw', alt: { k: 'nova', an: 'roar', W: 36, r: 2.0, m: 0.35, stn: 45, p: 0.35, rng: [0, 2.2], efx: 'bear_roar', efxAt: 'hit' } },
    Y108: { k: 'charge', W: 40, L: 4.6, m: 1.3, kb: 0.9, stn: 20, cd: 480, rng: [1.5, 5.5], efx: 'cart_crash' },
    Y109: { k: 'beam', W: 40, L: 2.3, w: 0.5, m: 1.1, kb: 0.5, cd: 420, rng: [0.6, 2.3], efx: 'fk_thrust' },
    Y110: { k: 'melee', W: 46, r: 1.0, cx: 0.85, m: 1.2, kb: 0.6, cd: 480, rng: [0, 1.9], efx: 'fk_sweep' },
    Y111: { k: 'rope', W: 42, L: 3.0, w: 0.4, m: 0.6, stn: 24, cd: 540, rng: [1.3, 3.1] },
    Y112: { k: 'melee', W: 52, r: 0.95, cx: 0.9, m: 1.6, kb: 0.9, cd: 540, rng: [0, 1.8], efx: 'fk_chop' },
    Y113: { k: 'melee', W: 44, r: 0.8, cx: 0.8, m: 1.3, kb: 0.5, cd: 450, rng: [0, 1.6], efx: 'fk_hammer' },
    /* r3.763.0：神州・山海經（Y114～Y133）。特效全部用現有 ELFX；命中格照交接 animation.json */
    Y114: { k: 'nova', W: 50, r: 1.7, m: 0.9, stn: 30, cd: 600, rng: [0, 2.2], efx: 'inward_vortex' },
    Y115: { k: 'charge', W: 40, L: 4.6, m: 1.2, kb: 0.6, cd: 480, rng: [1.5, 5.5], efx: 'gd_dive', efxAt: 'start' },
    Y116: { k: 'melee', W: 42, r: 1.3, cx: 0.6, m: 0.45, kb: 0.3, cd: 480, rng: [0, 2.0], efx: 'tiger_claw' },
    Y117: { k: 'charge', W: 46, L: 3.6, m: 1.3, kb: 0.8, stn: 20, cd: 540, rng: [1.2, 4.5], efx: 'stomp_wave' },
    Y118: { k: 'nova', W: 50, r: 1.8, m: 1.0, stn: 40, cd: 600, rng: [0, 2.2], efx: 'thunder_call' },
    Y119: { k: 'charge', W: 44, L: 4.8, m: 1.4, kb: 1.0, cd: 540, rng: [1.5, 5.5], efx: 'rush_dust' },
    Y120: { k: 'ground', W: 52, r: 0.95, m: 0.6, cd: 540, rng: [1, 6], efx: 'poison_pool' },
    Y121: { k: 'beam', W: 44, L: 3.0, w: 0.6, m: 1.0, cd: 480, rng: [0.8, 3.2], efx: 'firebreath', efxAt: 'start' },
    Y122: { k: 'leap', W: 44, r: 1.0, m: 1.4, kb: 0.8, cd: 540, rng: [1.5, 5], efx: 'stomp' },
    Y123: { k: 'charge', W: 48, L: 5.6, m: 1.5, kb: 1.1, stn: 20, cd: 600, rng: [2, 6], efx: 'charge', efxAt: 'start' },
    Y124: { k: 'beam', W: 40, L: 2.6, w: 0.5, m: 1.3, kb: 0.6, cd: 450, rng: [0.6, 2.8], efx: 'rush_dust' },
    Y125: { k: 'leap', W: 42, r: 0.9, m: 1.3, kb: 0.6, cd: 480, rng: [1.5, 5], efx: 'tiger_claw' },
    Y126: { k: 'beam', W: 46, L: 3.2, w: 0.7, m: 0.8, stn: 30, cd: 540, rng: [0.8, 3.4], efx: 'wail', efxAt: 'start' },
    Y127: { k: 'ground', W: 52, r: 1.1, m: 0.7, cd: 540, rng: [1, 6], efx: 'drought' },
    Y128: { k: 'melee', W: 44, r: 0.95, cx: 0.8, m: 0.55, kb: 0.4, cd: 450, rng: [0, 1.8], efx: 'club_sweep' },
    Y129: { k: 'spin', W: 46, r: 1.3, m: 1.2, kb: 0.8, cd: 540, rng: [0, 1.8], efx: 'stomp' },
    Y130: { k: 'ground', W: 50, r: 0.8, m: 1.2, cd: 540, rng: [1.5, 6], efx: 'ice_spires' },
    Y131: { k: 'grab', W: 40, r: 0.6, cx: 0.7, m: 0.5, n: 2, heal: 0, hold: 45, cd: 540, rng: [0, 1.6] },
    Y132: { k: 'blink', W: 36, r: 0.7, m: 1.3, cd: 480, rng: [1.5, 5], efx: 'tiger_claw' },
    Y133: { k: 'ground', W: 50, r: 1.0, m: 0.7, cd: 540, rng: [1, 6], efx: 'waterspout' },
    Y134: { k: 'grab', W: 40, r: 0.7, cx: 0.8, m: 0.5, n: 2, heal: 0, hold: 50, cd: 600, rng: [0, 1.8] },
    Y135: { k: 'ground', W: 50, r: 1.0, m: 0.8, kb: 0.5, cd: 540, rng: [1, 6], efx: 'dark_wave' },
    Y136: { k: 'grab', W: 40, r: 0.75, cx: 0.9, m: 0.45, n: 3, heal: 0, hold: 60, cd: 600, rng: [0, 2.0], efx: 'coil_pressure' },
    Y137: { k: 'melee', W: 44, r: 1.2, cx: 0.8, m: 0.7, kb: 0.6, cd: 480, rng: [0, 2.0], efx: 'cart_crash' },
    Y138: { k: 'nova', W: 50, r: 2.0, m: 1.0, stn: 40, cd: 600, rng: [0, 2.4], efx: 'bear_roar', efxAt: 'start' },
    Y139: { k: 'spin', W: 44, r: 1.5, m: 0.3, kb: 0.3, cd: 540, rng: [0, 2.0], efx: 'tail_dust' },
    Y140: { k: 'beam', W: 46, L: 2.8, w: 1.0, m: 0.9, kb: 1.4, cd: 540, rng: [0.6, 3.0], efx: 'wing_gust' },
    Y141: { k: 'melee', W: 40, r: 1.0, cx: 0.9, m: 0.5, kb: 0.4, cd: 450, rng: [0, 1.9], efx: 'shoulder_impact' },
    Y142: { k: 'blink', W: 30, r: 0.7, m: 1.2, cd: 540, rng: [1.5, 5], efx: 'burrow_dust' },
    Y143: { k: 'proj', W: 34, m: 0.5, sp: 0.09, cd: 480, rng: [1.5, 7] },
    Y144: { k: 'blink', W: 30, r: 0.9, m: 1.3, kb: 0.6, cd: 600, rng: [1.5, 6], efx: 'burrow_dust' },
    Y145: { k: 'blink', W: 30, r: 1.0, m: 1.5, kb: 0.8, cd: 660, rng: [1.5, 7], efx: 'mandible_soil' },
    Y146: { k: 'beam', W: 50, L: 3.2, w: 0.9, m: 0.6, stn: 45, cd: 600, rng: [0.8, 3.4], efx: 'rot_mist', efxAt: 'start' },
    Y147: { k: 'leap', W: 40, r: 0.7, m: 1.2, kb: 0.5, cd: 480, rng: [1.5, 4.5], efx: 'cross_cut' },
    Y148: { k: 'charge', W: 44, L: 4.2, m: 1.4, kb: 1.0, cd: 540, rng: [1.5, 5], efx: 'rush_dust' },
    Y149: { k: 'nova', W: 46, r: 1.9, m: 0.6, kb: 2.2, cd: 600, rng: [0, 2.4], efx: 'whirlwind' },
    Y150: { k: 'proj', W: 34, m: 0.7, sp: 0.09, cd: 480, rng: [1.5, 7] },
    Y151: { k: 'beam', W: 46, L: 3.6, w: 1.0, m: 0.9, kb: 1.0, cd: 540, rng: [0.8, 3.8], efx: 'dark_wave', efxAt: 'start' },
    Y152: { k: 'spin', W: 46, r: 1.4, m: 0.9, kb: 0.8, cd: 540, rng: [0, 2.0], efx: 'spin_gust' },
    Y153: { k: 'nova', W: 50, r: 2.0, m: 0.8, stn: 40, cd: 600, rng: [0, 2.4], efx: 'fear_cry', efxAt: 'start' },
    Y154: { k: 'ground', W: 50, r: 1.3, m: 0.9, kb: 0.6, cd: 540, rng: [1, 6], efx: 'waterspout' },
    Y155: { k: 'nova', W: 44, r: 1.8, m: 0.7, stn: 50, cd: 600, rng: [0, 2.2], efx: 'holy_burst' },
    Y156: { k: 'blink', W: 30, r: 0.9, m: 0.8, cd: 540, rng: [1.5, 5], efx: 'chaos_swap' },
    /* r3.769.0：神州補件（Y157～Y162）。衛士肩弩三連發＝sz_arrow（肩部發射 5／7／9 格）；投石＝boulder（第 8 格甩出）；其餘用 ELFX 零件 */
    Y157: { k: 'proj', W: 36, m: 0.45, sp: 0.1, cd: 480, rng: [1.6, 7] },
    Y158: { k: 'charge', W: 40, L: 3.6, m: 1.3, kb: 0.9, cd: 480, rng: [1.2, 4.5], efx: 'kick_impact' },
    Y159: { k: 'proj', W: 40, m: 0.9, sp: 0.08, cd: 540, rng: [2, 7.5] },
    Y160: { k: 'counter', W: 40, r: 1.1, m: 1.3, kb: 0.9, cd: 480, rng: [0, 2.0], efx: 'shield_rush' },
    Y161: { k: 'leap', W: 40, r: 0.9, m: 1.1, kb: 0.5, cd: 420, rng: [1.2, 4.5], efx: 'dark_wave' },
    Y162: { k: 'ground', W: 44, r: 1.1, m: 1.0, kb: 0.6, cd: 420, rng: [0, 6], efx: 'stone_crack' },
    /* r3.772.0：神州補件第二輪（Y163～Y168）：欽原俯衝螫刺（毒）、魑魅閃到背後抓、雨師妾呼雨水柱、冰蠶吐冰絲（緩）、魍魎鑽泥從腳下冒、水虎潛水突進 */
    Y163: { k: 'charge', W: 40, L: 3.6, m: 1.1, kb: 0.4, cd: 480, rng: [1.2, 4.5], efx: 'poison_pool' },
    Y164: { k: 'blink', W: 36, r: 0.9, m: 1.1, cd: 480, rng: [1.5, 5], efx: 'dark_wave' },
    Y165: { k: 'ground', W: 46, r: 1.0, m: 0.7, cd: 540, rng: [1, 6], efx: 'waterspout' },
    Y166: { k: 'beam', W: 44, L: 3.0, w: 0.6, m: 0.9, stn: 30, cd: 540, rng: [0.8, 3.2], efx: 'frost_breath', efxAt: 'start' },
    Y167: { k: 'blink', W: 30, r: 0.8, m: 0.8, cd: 480, rng: [1.2, 5], efx: 'burrow_dust' },
    Y168: { k: 'charge', W: 40, L: 4.0, m: 1.2, kb: 0.6, cd: 480, rng: [1.2, 4.5], efx: 'waterspout', efxAt: 'start' } };
  /* r3.574.0：北歐小怪（外傳 gd_）原本只有通用揮打，補每隻一招；efx＝命中瞬間播的特效（ELFX 表），沒有動畫事件 */
  const GD = {
    gd_frost_giant: { k: 'beam', W: 48, L: 2.6, w: 0.8, m: 0.9, stn: 24, cd: 480, rng: [0.8, 3], efx: 'frost_breath', efxAt: 'start' },
    gd_fire_giant: { k: 'ground', W: 50, r: 0.9, m: 0.9, cd: 540, rng: [1, 5], efx: 'fire_wave' },
    gd_dark_elf: { k: 'ground', W: 50, r: 0.55, m: 0.6, root: 75, cd: 540, rng: [1, 6], efx: 'gd_shadow_bind' },
    gd_volva: { k: 'ground', W: 60, r: 0.7, m: 1.1, cd: 540, rng: [1.5, 6], efx: 'reverse_curse', efxAt: 'start' },
    gd_rune_golem: { k: 'nova', W: 50, r: 1.1, m: 0.8, stn: 30, cd: 600, rng: [0, 1.8], efx: 'gd_rune' },
    gd_sea_wyrmling: { k: 'ground', W: 46, r: 0.7, m: 0.7, cd: 480, rng: [1, 5], efx: 'poison_pool' },
    gd_valkyrie: { k: 'charge', W: 40, L: 4, m: 1.1, kb: 0.6, cd: 480, rng: [1.5, 5], efx: 'gd_dive', efxAt: 'start' },
    gd_einherjar_axe: { k: 'ground', W: 40, r: 0.5, m: 1.0, cd: 420, rng: [1.5, 6], efx: 'gd_axe' },
    gd_muspell: { k: 'ground', W: 70, r: 1.0, m: 1.3, cd: 600, rng: [1, 6], efx: 'eruption', pre: 'gd_warn' } };
  const conf = e => { if (e._ysk !== undefined) return e._ysk; const Y = YK(); let c = null;
    const gb = String(e.type || '').replace(/^rg_/, 'gd_'); if (GD[gb]) return (e._ysk = Object.assign({ gd: 1 }, GD[gb]));   /* rg_＝諸神黃昏換色版 */
    if (Y && Y.isNew(e.type)) { const i = Y.of(e.type), b = i && !i.summon && SK[i.d.code]; if (b) c = Object.assign({}, b, Y.skill(e.type) || {}); }
    return (e._ysk = c); };
  /* ---------- 特效（新圖自帶，畫在同一張圖集裡） ---------- */
  const FXL = [], PRJ = [], ZN = [];
  const unitOf = e => G.enemyUnit && G.enemyUnit(e.type);
  const fxK = (e, u) => (e._sc || HH() * (e.ratio || 1) * S(e.y) / (u.vm || 140)) * (u.ps || 0.5) / 0.5;   /* 特效像素＝角色畫布像素（特效圖縮 0.5 存） */
  const sock = (e, d) => { const s = e._sc || 0.5; return [e.x + e.face * d[0] * s, e.y - d[1] * s]; };
  function fx(e, name, x, y, o) { const u = unitOf(e); if (!u || !u.fx || !u.fx[name]) return null; o = o || {}; const r = u.fx[name];
    if (ELFX.on && ELFX.R[name] && ELFX.go(e, name, x, y, o, o.life || Math.ceil(A.dur(r) / TK))) return null;   /* r3.569.0：法術系改零件組合 */
    const it = { e, u, r, x, y, t: 0, sc: fxK(e, u) * (o.k || 1), flip: o.flip !== undefined ? o.flip : e.face < 0, at: o.at, body: o.body, life: o.life || Math.ceil(A.dur(r) / TK), loop: o.loop, a: o.a === undefined ? 1 : o.a };
    FXL.push(it); return it; }
  function drawFx(it) { const fr = it.loop ? A.frameAt({ f: it.r.f, loop: true }, it.t * TK) : A.frameAt(it.r, it.t * TK), p = it.at ? it.at() : [it.x, it.y]; if (!p) return;
    const a = it.a * Math.min(1, (it.life - it.t) / 6); A.draw(it.u, fr, p[0], p[1], it.sc, it.flip, a); }
  /* ---------- r3.569.0：法術系特效＝零件組合（同野太刀地上火：單張零件上色、加亮混合、範圍內陸續冒出大小不一的零件） ----------
   * 零件來自 304 的元件圖（nd_*／ng_*／tp_*／ym_*／el_atlas）；顏色依屬性；R 表＝招式名 → { k 組法, p 屬性, r 半徑（身高）}
   * 效能：畫面零件超過 CAP 就少冒、離主角太遠不畫；每次只排一個 KF 計時器。 */
  const ELFX = (function () {
    const PAL = { fire: ['#ff5a18', '#fff0c8', '#3a2418'], ghost: ['#35b4ff', '#e4f8ff', '#14303e'], curse: ['#a24bff', '#f3dcff', '#24143a'], poison: ['#62d23c', '#ecffcc', '#22361a'],
      thunder: ['#9a68ff', '#f6eeff', '#262040'], water: ['#3f9be0', '#e2f5ff', '#1b384a'], ice: ['#8fd8ff', '#ffffff', '#2a4454'], holy: ['#ffd468', '#fffbe6', '#46381a'], wind: ['#a8e6c4', '#ffffff', '#36463c'],
      blood: ['#ff2f3c', '#ffd8d8', '#3a0c10'], steel: ['#c9d3e4', '#ffffff', '#1a1a22'], claw: ['#ff6a4a', '#fff1e6', '#2a0e0a'], earth: ['#d2b48a', '#fff4dc', '#3a2a18'], dark: ['#7a58c8', '#e8dcff', '#120c1e'] };
    /* 招式名 → 組法。stamp＝單格圖（im 依序播，dt 格距）；g＝貼地；fx＝往前偏移（命中半徑倍數）；w＝寬度（命中半徑倍數）；pt＝附加粒子 */
    const R = {
      /* 物理（單格圖＋程式動畫＋現有粒子） */
      club_sweep: { k: 'stamp', p: 'steel', im: ['SL2'], w: 2.4, fx: 0.6, pt: 'dust' }, cross_cut: { k: 'stamp', p: 'steel', im: ['SL3', 'SL9'], w: 2, fx: 0.6, dt: 5 },
      blade_dance: { k: 'stamp', p: 'blood', im: ['SL5', 'SL3', 'SL5'], w: 2.2, dt: 7 }, nail_cut: { k: 'stamp', p: 'claw', im: ['CL5'], w: 2, fx: 0.6 },
      kick_impact: { k: 'stamp', p: 'earth', im: ['IM1'], w: 2, fx: 0.5, g: 1, pt: 'dust' }, shoulder_impact: { k: 'stamp', p: 'steel', im: ['TH4'], w: 2, fx: 0.6, pt: 'dust' },
      bone_crush: { k: 'stamp', p: 'earth', im: ['DV4', 'IM5'], w: 2.2, fx: 0.6, dt: 4, pt: 'chips' }, cart_crash: { k: 'stamp', p: 'earth', im: ['IM1', 'IM7'], w: 2.2, fx: 0.5, g: 1, dt: 4, pt: 'dust' },
      stomp: { k: 'stamp', p: 'earth', im: ['IM2', 'IM3', 'IM4', 'IM5'], w: 2.2, g: 1, sy: 0.6, dt: 5, pt: 'dust' }, stomp_wave: { k: 'stamp', p: 'earth', im: ['IM2', 'IM3', 'IM4'], w: 2.4, g: 1, sy: 0.6, dt: 5, pt: 'dust' },
      wall_impact: { k: 'stamp', p: 'earth', im: ['IM7', 'IM5'], w: 2.4, g: 1, dt: 3, pt: 'dust' }, press_dust: { k: 'stamp', p: 'earth', im: ['DV5', 'IM7'], w: 2.2, g: 1, dt: 3, pt: 'dust' },
      drop_dust: { k: 'stamp', p: 'earth', im: ['IM7'], w: 2.2, g: 1, pt: 'dust' }, tail_dust: { k: 'stamp', p: 'earth', im: ['TH9'], w: 2.4, g: 1, pt: 'dust' },
      rush_dust: { k: 'stamp', p: 'earth', im: ['TH3'], w: 2, g: 1, fx: -0.4 }, charge: { k: 'stamp', p: 'steel', im: ['TH3'], w: 2.4, g: 1, fx: -0.4 },
      shield_contact: { k: 'stamp', p: 'earth', im: ['TH8'], w: 1.4, fx: 0.6 }, shield_rush: { k: 'stamp', p: 'earth', im: ['CN7'], w: 1.8, fx: 0.4 },
      cloth_bind: { k: 'stamp', p: 'steel', im: ['BD3'], w: 2.4, fx: 0.7 }, hair_snare: { k: 'stamp', p: 'dark', im: ['BD4'], w: 1.8, g: 1, lift: 0.4 }, coil_pressure: { k: 'stamp', p: 'dark', im: ['BD6'], w: 1.6 },
      bamboo_spikes: { k: 'stamp', p: 'earth', im: ['EA3'], w: 1.8, g: 1, lift: 0.5, pt: 'leaf' }, burrow_dust: { k: 'stamp', p: 'earth', im: ['EA7'], w: 2, g: 1, pt: 'dust' }, mandible_soil: { k: 'stamp', p: 'earth', im: ['EA7', 'CL6'], w: 2, g: 1, dt: 5, pt: 'dust' },
      sand_throw: { k: 'stamp', p: 'earth', im: ['P4_6'], w: 2.4, fx: 0.7 }, sand_blind: { k: 'stamp', p: 'earth', im: ['EA5'], w: 2.4, fx: 0.7 },
      stone_skin: { k: 'stamp', p: 'earth', im: ['EA8'], w: 1.4 }, stone_crack: { k: 'stamp', p: 'earth', im: ['EX9'], w: 1.6, pt: 'chips' }, hide_harden: { k: 'stamp', p: 'steel', im: ['CN3'], w: 1.3 },
      howl: { k: 'stamp', p: 'steel', im: ['MA5'], w: 1.3, sy: 0.7, a: 0.6 }, bear_roar: { k: 'stamp', p: 'steel', im: ['MA5'], w: 1.3, sy: 0.7, a: 0.6 },
      gaze: { k: 'stamp', p: 'earth', im: ['WM2'], w: 2.6, fx: 0.9 }, petrify: { k: 'stamp', p: 'earth', im: ['WM2'], w: 2.6, fx: 0.9 }, cyclops_gaze: { k: 'stamp', p: 'holy', im: ['IL5'], w: 2.4, fx: 0.9 },
      hundred_gaze: { k: 'stamp', p: 'curse', im: ['MA7'], w: 2.4 }, inward_vortex: { k: 'stamp', p: 'dark', im: ['DV1', 'DV6'], w: 2, fx: 0.6, dt: 14, spin: -0.01 },
      drain: { k: 'stamp', p: 'blood', im: ['DV2'], w: 2, fx: 0.6 }, hair_drain: { k: 'stamp', p: 'blood', im: ['DV2'], w: 2, fx: 0.6 }, dream_drain: { k: 'stamp', p: 'curse', im: ['DV3'], w: 2, fx: 0.6 },
      chaos_swap: { k: 'stamp', p: 'curse', im: ['MA9'], w: 1.6 }, reveal: { k: 'stamp', p: 'ghost', im: ['IL1'], w: 1.6 }, leaf_smoke: { k: 'stamp', p: 'earth', im: ['IL2'], w: 1.6, pt: 'leaf' },
      fox_split: { k: 'stamp', p: 'ghost', im: ['IL1'], w: 1.8 }, bat_swarm: { k: 'stamp', p: 'dark', im: ['IL8'], w: 2.2 }, rat_call: { k: 'stamp', p: 'curse', im: ['MA3'], w: 2, g: 1, sy: 0.6 },
      weight: { k: 'stamp', p: 'earth', im: ['DV5'], w: 1.8, g: 1, pt: 'dust' }, eruption: { k: 'stamp', p: 'fire', im: ['EX7', 'EX8'], w: 1.8, g: 1, lift: 0.4, dt: 10, pt: 'ember' },
      blast: { k: 'stamp', p: 'fire', im: ['EX2', 'EX3', 'EX4'], w: 1.8, dt: 5, pt: 'ember' }, landing_splash: { k: 'stamp', p: 'water', im: ['P3_4'], w: 2, g: 1, lift: 0.3, pt: 'drop' },
      dark_wave: { k: 'stamp', p: 'curse', im: ['P3_6'], w: 2.4, fx: 0.8, g: 1, lift: 0.4, pt: 'drop' }, gel: { k: 'stamp', p: 'poison', im: ['WA9'], w: 1.6, g: 1, lift: 0.2 },
      wing_gust: { k: 'stamp', p: 'wind', im: ['WI4'], w: 2.4, fx: 0.6, pt: 'leaf' }, lightning_dash: { k: 'stamp', p: 'thunder', im: ['TD5'], w: 2.6, fx: -0.3 },
      /* 法術（零件陸續冒出） */
      fire_burst: { k: 'nova', p: 'fire', r: 1.0 }, grudge_fire: { k: 'nova', p: 'curse', r: 0.9, fl: 1 }, fire_wave: { k: 'field', p: 'fire', r: 1.1 }, wheel_trail: { k: 'field', p: 'fire', r: 0.45, life: 150 },
      firebreath: { k: 'breath', p: 'fire', r: 2.2 }, heat_wave: { k: 'breath', p: 'fire', r: 2.0, thin: 1 }, drought: { k: 'pool', p: 'fire', r: 1.4 }, lantern_fire: { k: 'breath', p: 'ghost', r: 1.8, soul: 1 },
      fear_cry: { k: 'cry', p: 'ghost', r: 1.4 }, wail: { k: 'cry', p: 'ghost', r: 1.8 }, silence_cry: { k: 'cry', p: 'curse', r: 1.4 }, shriek: { k: 'cry', p: 'poison', r: 1.3 },
      possession: { k: 'sigil', p: 'curse', r: 0.7 }, reverse_curse: { k: 'sigil', p: 'curse', r: 0.8 },
      poison_pool: { k: 'pool', p: 'poison', r: 0.9 }, rot_mist: { k: 'breath', p: 'poison', r: 1.8, mist: 1 }, toad_venom: { k: 'breath', p: 'poison', r: 1.8, mist: 1 }, ox_poison: { k: 'breath', p: 'poison', r: 2.0, mist: 1 },
      thunder_call: { k: 'strike', p: 'thunder', r: 0.7 }, lightning_strike: { k: 'strike', p: 'thunder', r: 0.6 }, thunderbolt: { k: 'strike', p: 'thunder', r: 0.8 }, stormcloud: { k: 'cloud', p: 'thunder', r: 1.0 },
      water_jet: { k: 'breath', p: 'water', r: 2.0, drops: 1 }, waterspout: { k: 'spout', p: 'water', r: 0.8 }, frost_breath: { k: 'breath', p: 'ice', r: 2.0, snow: 1 }, ice_spires: { k: 'pool', p: 'ice', r: 1.1, shard: 1 },
      gd_shadow_bind: { k: 'stamp', p: 'curse', im: ['BD8', 'P2_6'], w: 1.5, g: 1, lift: 0.45, dt: 6, a: 1.3, life: 600 }, gd_rune: { k: 'stamp', p: 'holy', im: ['MA4', 'MA5'], w: 1.6, dt: 6 },
      gd_dive: { k: 'stamp', p: 'wind', im: ['WI5', 'TH6'], w: 2.6, fx: -0.2, dt: 10, a: 1.2 }, gd_axe: { k: 'stamp', p: 'steel', im: ['PR4', 'IM1'], w: 1.2, g: 1, lift: 0.3, dt: 8, pt: 'chips' },
      gd_warn: { k: 'stamp', p: 'fire', im: ['EX7'], w: 1.4, g: 1, lift: 0.2, life: 900, a: 0.8 },
      shrine_heal: { k: 'heal', p: 'holy', r: 1.2 }, protective_ward: { k: 'heal', p: 'holy', r: 1.0, dome: 1 }, regrowth: { k: 'heal', p: 'poison', r: 0.7 },
      whirlwind: { k: 'spout', p: 'wind', r: 0.9 }, spin_gust: { k: 'spout', p: 'wind', r: 0.8 },
      /* r3.745.0：龍篇（腐化＝紫） */
      fk_thrust: { k: 'stamp', p: 'curse', im: ['TH1', 'SL9'], w: 2.2, fx: 0.8, dt: 4 }, fk_sweep: { k: 'stamp', p: 'curse', im: ['SL1'], w: 2.6, fx: 0.55, pt: 'dust' },
      fk_chop: { k: 'stamp', p: 'curse', im: ['SL7', 'IM5'], w: 2.2, fx: 0.6, g: 1, dt: 4, pt: 'chips' }, fk_hammer: { k: 'stamp', p: 'curse', im: ['IM1', 'IM6'], w: 2, fx: 0.6, g: 1, dt: 4, pt: 'chips' },
      tiger_claw: { k: 'stamp', p: 'claw', im: ['CL2', 'CL1'], w: 2.4, fx: 0.45, dt: 5, pt: 'dust' },
      /* r3.747.0：龍篇第三批——寬帶吐息（腐化巨龍＝紫魂火；巨龍吐息＝金光，越遠越寬）、光劍陣（閃光、拖尾、命中、光柱） */
      dr_band_curse: { k: 'band', p: 'curse', soul: 1 }, dr_band_holy: { k: 'band', p: 'holy' },
      holy_burst: { k: 'nova', p: 'holy', r: 0.6 }, holy_strike: { k: 'strike', p: 'holy', r: 0.5 }, holy_glint: { k: 'glint', p: 'holy', r: 0.5 }, holy_trail: { k: 'trail', p: 'holy', r: 0.3 },
      blood_trail: { k: 'trail', p: 'blood', r: 0.32 }, blood_burst: { k: 'nova', p: 'blood', r: 0.45 } };   /* r3.748.0：赤糸威大鎧的反彈（紅光回擊） */   /* 樹根（root_snare／roots）：舊圖的根圈比零件組合清楚，維持舊圖 */
    /* 體型級距（只放大特效，不改判定）：一般／菁英／頭目 */
    const TIER = { n: 1, e: 1.15, b: 1.4 }, tierOf = e => e.boss ? 'b' : e.elite ? 'e' : 'n';
    /* r3.599.0：特效與招式範圍倍率＝畫面上的實際身高 ÷ 主角身高（1.1）。原本用受擊體型 e.ratio、又鎖 2 倍 → 獨眼巨人畫面 2.8 身高、特效只有 1.6 倍。
     * 超大型另設上限（太大會蓋滿整個畫面）：塔羅斯 4.0、克里特公牛 2.6、蘇爾特／獨眼巨人 2.5、穆斯貝爾 2.4、拉米亞／戈爾貢三姊妹 2.2 */
    const RKT = { ol_talos: 4.0, ol_cretan_bull: 2.6, gd_surtr: 2.5, ol_cyclops: 2.5, gd_muspell: 2.4, ol_lamia: 2.2, ol_gorgon_sisters: 2.2 }, VHC = {};
    const vh0 = ty => { if (ty in VHC) return VHC[ty]; const u = G.enemyUnit && G.enemyUnit(ty); if (!u || !u.act) return 0; const r = u.act.idle || u.act.walk || Object.values(u.act)[0]; if (!r) return 0; const hs = r.f.map(f => f[5] * (f[8] || 1)).sort((a, b) => a - b); return (VHC[ty] = hs[hs.length >> 1] / (u.vm || u.refE || 140)); };
    const RK = G.FOERK = e => { if (!e || e.bb || e.boss || !e.type) return 1; const v = vh0(e.type); const vis = v ? v * (e.ratio || 1) * (G.EDK ? G.EDK(e) : 1) / 1.1 : (e.ratio || 1); const r0 = e.r0 || e.ratio || 1, cap = RKT[e.type] ? RKT[e.type] * (e.ratio || 1) / r0 : 2.2; return Math.max(1, Math.min(cap, vis)); };
    const SF = () => G.SLASHFX, KF = () => G.KF, rnd2 = rnd, TAU = Math.PI * 2;
    const ok = () => { const F = SF(); return F && F.ready && F.ready() && F.RS && F.addIm && KF() && KF().add; };
    const busy = () => { const n = SF().n; return n.imp + n.pt; }, CAP = 260;
    /* 零件圖：a/p/ep/*.webp，用到才載入（開機 4 秒後先載表上有的） */
    const EP = {}, EPI = {}; function ep(n) { if (EP[n] === 2) return true; if (EP[n]) return false; EP[n] = 1; const im = new Image(); im.onload = () => { const F = SF(); if (F && F.addIm) { F.addIm('ep_' + n, im); EPI[n] = im; EP[n] = 2; } else EP[n] = 0; }; im.onerror = () => { EP[n] = 3; }; im.src = 'a/p/ep/' + n + '.webp'; return false; }
    const PRE = ['P1_1', 'P1_2', 'P1_3', 'P1_5', 'P1_6', 'P1_9', 'P2_1', 'P2_3', 'P2_4', 'P2_5', 'P2_7', 'P3_1', 'P3_2', 'P3_3', 'P3_9', 'P4_3', 'P4_7', 'P4_8', 'P4_9', 'MA1', 'MA2', 'WA4', 'WI2', 'IC3', 'IC7', 'CL1', 'CL2', 'CL5', 'CL8', 'SL1', 'SL2', 'SL4', 'SL9', 'TH1', 'TH2', 'IM1', 'IM5'];   /* 後 12 個＝普攻用 */
    setTimeout(function pre() { if (!SF() || !SF().addIm) return setTimeout(pre, 500); const s = new Set(PRE); for (const k in R) if (R[k].im) R[k].im.forEach(n => s.add(n)); for (const n of s) ep(n); }, 4000);
    const sc = (img, px, y) => px / Math.max(1, SF().imW(img) * SF().uAt(y));
    function rs(img, x, y, px, o) { if (busy() > CAP + (o && o.pri ? 420 : 80)) return;   /* pri＝操作中武將的招：場面再亂也要看得到 */ SF().RS(img, x, y, Object.assign({ s: sc(img, px, y), ink: 0 }, o)); }
    function part(n, x, y, px, o) { if (!ep(n)) return false; rs('ep_' + n, x, y, px, o); return true; }
    const hOf = (n, px) => SF().imH('ep_' + n) / Math.max(1, SF().imW('ep_' + n)) * px;
    function later(n, fn) { if (n <= 0) return fn(); let done = 0; KF().add(n + 2, 'o', (ctx, u) => { if (!done && u >= n) { done = 1; fn(); } }); }
    /* 零件 */
    function flame(x, y, w, P, life, t0, ink) { const h = SF().imH('nd_flame') * sc('nd_flame', w, y) * SF().uAt(y), fl = Math.random() < 0.5; life = life || rnd2(420, 620);
      rs('nd_flame', x, y - h * 0.42, w, { life, t: t0 || 0, col: P[0], mode: 'lighter', a: 0.95, ink: ink === undefined ? 0.2 : ink, rise: 10, grow: 0.15, fl, fi: 0.15 });
      rs('nd_flame', x, y - h * 0.3, w * 0.62, { life: life * 0.8, t: (t0 || 0) - 40, col: P[1], mode: 'lighter', a: 0.85, rise: 14, grow: 0.1, fl: !fl, fi: 0.2 }); }
    function wisp(x, y, w, P, life, rise) { rs('nd_wisp', x, y - w * 0.4, w, { life: life || rnd2(420, 620), col: P[0], mode: 'lighter', a: 0.85, rise: rise === undefined ? 26 : rise, grow: 0.3, fl: Math.random() < 0.5, fi: 0.2 }); }
    /* 魂火：P2-1，沒載到用 wisp */
    function soul(x, y, w, P, life, rise) { const h = hOf('P2_1', w); if (!part('P2_1', x, y - h * 0.45, w, { life: life || rnd2(450, 650), col: P[0], mode: 'lighter', a: 0.95, rise: rise === undefined ? 30 : rise, grow: 0.12, fl: Math.random() < 0.5, fi: 0.18 })) return wisp(x, y, w, P, life, rise);
      part('P2_1', x, y - h * 0.38, w * 0.55, { life: (life || 520) * 0.8, t: -30, col: P[1], mode: 'lighter', a: 0.8, rise: (rise === undefined ? 30 : rise) + 6, fi: 0.2 }); }
    function smoke(x, y, k, s, P) { rs('nd_smoke', x, y - 0.5 * k * s, 1.6 * k * s, { life: 1000, t: -100, col: P[2], mode: 'source-over', a: 0.38, rise: 30, grow: 0.45, fl: Math.random() < 0.5, fi: 0.25 }); }
    function mist(x, y, k, s, P) { if (part('P3_9', x, y - 0.35 * k * s, 1.2 * k * s, { life: rnd2(700, 1000), col: P[0], mode: 'lighter', a: 0.35, rise: 14, grow: 0.5, fl: Math.random() < 0.5, fi: 0.3 })) return;
      rs(Math.random() < 0.5 ? 'tp_A2' : 'tp_E1', x, y - 0.35 * k * s, 1.3 * k * s, { life: rnd2(700, 1000), col: P[0], mode: 'lighter', a: 0.32, rise: 14, grow: 0.5, fl: Math.random() < 0.5, fi: 0.3 }); }
    function scorch(x, y, k, s, P, life, glow) { rs('nd_scorch', x, y - 0.05 * k, 1.8 * k * s, { sy: 0.45, life: life || 1600, col: glow ? P[0] : P[2], mode: glow ? 'lighter' : 'source-over', a: glow ? 0.6 : 0.5, fi: 0.08, fp: 3 }); }
    function ring(x, y, k, R, P, life, t0, img) { img = img || 'ym_E1'; rs(img, x, y, 2 * R * k * 0.55, { sy: 0.4, life: life || 420, t: t0 || 0, col: P[0], mode: 'lighter', a: 0.9, grow: 0.9, fi: 0.1, fp: 2 }); }
    function star(x, y, w, P, life) { rs('tp_B1', x, y, w, { life: life || 200, col: P[1], mode: 'lighter', a: 1, grow: 0.6, rot: rnd2(-0.3, 0.3), fi: 0.05 }); }
    function pt(key, x, y, k, n, o) { if (busy() > CAP) return; for (let j = 0; j < n; j++) { const a = -Math.PI / 2 + rnd2(-1.1, 1.1), v = rnd2(1.5, (o && o.sp) || 4) * k / 100; SF().sprP(key, x + rnd2(-0.3, 0.3) * k * ((o && o.rx) || 1), y - rnd2(0, 0.3) * k, Math.cos(a) * v, Math.sin(a) * v, Object.assign({ big: rnd2(0.7, 1.3) }, o && o.po)); } }
    const sparkKey = p => p === 'fire' ? 'fire_ember' : p === 'thunder' ? 'thunder_spark' : p === 'water' ? 'water_drop' : p === 'ice' ? 'ice_snow' : p === 'wind' ? 'wind_leaf' : null;
    const PTK = { dust: 'wind_dust', leaf: 'wind_leaf', ember: 'fire_ember', drop: 'water_drop', spark: 'thunder_spark' };
    /* r3.572.0：物理招式／普攻配色：有屬性照屬性，沒屬性照攻擊類型；中心色＝主色混白（不用純白）；底下墊深色墨底 */
    const ELP = { fire: 'fire', ice: 'ice', water: 'water', thunder: 'thunder', wind: 'wind', holy: 'holy', dark: 'curse' };
    const CLP = { claw: ['#c0322a', '#ffb8a0', '#2a0806'], cut: ['#6f8fbe', '#d6e2f4', '#121826'], arc: ['#6f8fbe', '#d6e2f4', '#121826'], blunt: ['#c49a5a', '#f0d9ad', '#2e2010'], thrust: ['#7f93ad', '#cdd8e6', '#161b22'] };
    const MIXC = new Map(); function mix(a, b, t) { const key = a + b + t; let r = MIXC.get(key); if (r) return r; const h = c => [1, 3, 5].map(i => parseInt(c.substr(i, 2), 16)), A1 = h(a), B1 = h(b); r = '#' + A1.map((v, i) => Math.round(v + (B1[i] - v) * t).toString(16).padStart(2, '0')).join(''); MIXC.set(key, r); return r; }
    function palOf(e, cls, P0) { const el = G.FOES && G.FOES.EL && G.FOES.EL[e.type], p = (el && PAL[ELP[el]]) || CLP[cls] || P0; return [p[0], mix(p[0], '#ffffff', 0.5), p[2]]; }
    const PCLS = { steel: 'cut', claw: 'claw', earth: 'blunt' };
    /* 三層：墨底（實色、略大）→ 主色光暈 → 淡色核心 */
    function inked(n, x, y, w, o, P, A) { part(n, x, y, w * 1.1, Object.assign({}, o, { col: P[2], mode: 'source-over', a: 0.42 * A, grow: 0.12 })); part(n, x, y, w * 1.05, Object.assign({}, o, { col: P[0], a: 0.8 * A, grow: 0.22 })); part(n, x, y, w, Object.assign({}, o, { col: P[1], a: 0.9 * A, grow: 0.1, sx0: 0.7, sx1: 1.05 })); }
    function loop(T, n0, n1, f) { let nx = 0; KF().add(T + 2, 'g', (ctx, u) => { if (u >= nx && u < T - 8) { nx = u + rnd2(n0, n1); if (busy() < CAP) f(u); } }); }
    function inEl(x, y, R, k) { const a = rnd2(0, TAU), r = Math.sqrt(Math.random()) * R * k; return [x + Math.cos(a) * r, y + Math.sin(a) * r * 0.35]; }
    /* 組法（x,y：放的位置；gy：地面；k：身高像素×級距；R：命中半徑（身高）） */
    const KIND = {
      stamp(e, c, P, x, y, k, life, gy, R) { const f = e.face || 1, w = (c.w || 2) * R * k, px = x + (c.fx || 0) * f * R * k;
        P = PCLS[c.p] ? palOf(e, PCLS[c.p], P) : [P[0], mix(P[0], '#ffffff', 0.45), P[2]];   /* 物理招式照敵人屬性／類型上色；法術用自己色系，中心都不用純白 */
        c.im.forEach((n, i) => later(i * (c.dt || 6), () => { const h = hOf(n, w), py = c.g ? gy - (c.lift || 0) * h : y, o = { f, life: c.life || 300, mode: 'lighter', fi: 0.06, fp: 2, sy: c.sy || 1, spin: c.spin || 0 };
          inked(n, px, py, w, o, P, c.a || 1); }));
        if (c.pt === 'chips') { if (G.VX && G.VX.debris2) G.VX.debris2({ x: px, y: gy, n: 6, spd: 1.1, up: 1.4 }); }
        else if (PTK[c.pt]) pt(PTK[c.pt], px, gy, k, c.pt === 'dust' ? 5 : 7, { sp: 5, rx: R }); },
      field(e, c, P, x, y, k, life, gy, R) { scorch(x, y, k, Math.min(1.6, 0.5 + R * 0.5), P, (life + 40) * TK);
        loop(life, 5, 9, () => { const [px, py] = inEl(x, y, R * 0.85, k); flame(px, py, k * rnd2(0.45, 0.85) * Math.min(1.3, 0.6 + R * 0.35), P); if (Math.random() < 0.5) pt('fire_ember', px, py, k, 2, { sp: 3 }); });
        loop(life, 24, 30, () => smoke(x + rnd2(-0.5, 0.5) * R * k, y, k, 0.6 + R * 0.2, P)); },
      nova(e, c, P, x, y, k, life, gy, R) { const F = !c.fl && P === PAL.fire; ring(x, y, k, R * 1.2, P, 420); star(x, y - 0.5 * k, 1.2 * k, P); scorch(x, y, k, R, P, 1400);
        if (F) { flame(x, y, 1.4 * k * R, P, 560); flame(x + rnd2(-0.3, 0.3) * k, y + 0.05 * k, 1.0 * k * R, P, 480, -70); } else soul(x, y, 1.2 * k * R, P, 600, 20);
        rs('nd_spark', x, y - 0.6 * k, 1.3 * k * R, { life: 600, t: -60, col: P[1], mode: 'lighter', a: 1, rise: 26, grow: 0.4 });
        for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, px = x + Math.cos(a) * R * 0.8 * k, py = y + Math.sin(a) * R * 0.3 * k; F ? flame(px, py, k * rnd2(0.55, 0.9), P, rnd2(380, 560), -i * 18) : soul(px, py, k * rnd2(0.4, 0.6), P, rnd2(450, 650), 30); }
        if (sparkKey(c.p)) pt(sparkKey(c.p), x, y, k, 8, { sp: 6, rx: R }); smoke(x, y, k, 0.8, P); },
      breath(e, c, P, x, y, k, life, gy, R) { const f = e.face || 1, L = R; loop(Math.max(45, life), 2, 4, () => { for (let n = 0; n < 2; n++) { const q = Math.random(), d = (0.15 + q * 0.85) * L * k, px = x + f * d, py = y + rnd2(-0.12, 0.12) * k * (0.4 + q), w = k * (0.35 + q * (c.thin ? 0.4 : 0.75));
          if (c.mist) { mist(px, gy, k, 0.4 + q * 0.6, P); if (Math.random() < 0.4) part(Math.random() < 0.5 ? 'P3_1' : 'P3_2', px, py + 0.2 * k, w * 0.35, { life: 420, col: P[0], mode: 'lighter', a: 0.8, rise: 18, fi: 0.2 }); }
          else if (c.soul) soul(px, py + w * 0.35, w * 0.7, P, rnd2(260, 380), 6);
          else if (c.p === 'fire') flame(px, py + w * 0.35, w, P, rnd2(260, 380), 0, 0);
          else wisp(px, py + w * 0.3, w, P, rnd2(260, 380), 4);
          if (c.drops) SF().sprP('water_drop', px, py, f * rnd2(2, 5) * k / 100, rnd2(-2, 0) * k / 100, { big: rnd2(0.6, 1.1) });
          if (c.snow) SF().sprP('ice_snow', px, py, f * rnd2(1, 3) * k / 100, rnd2(-1, 1) * k / 100, { big: rnd2(0.5, 1) }); } });
        if (c.drops) part('P3_5', x + f * 0.5 * L * k, y, L * k, { f, life: Math.max(300, life * TK), col: P[0], mode: 'lighter', a: 0.8, grow: 0.15, sx0: 0.4, sx1: 1, fi: 0.1, ax: 0.5 }); },
      cry(e, c, P, x, y, k, life, gy, R) { const f = e.face || 1;
        for (let i = 0; i < 3; i++) for (const d of [1, -1]) if (!part('P2_7', x + d * (0.3 + i * 0.25) * R * k, y, R * k * (0.35 + i * 0.12), { f: d, life: 480, t: -i * 110, col: i ? P[0] : P[1], mode: 'lighter', a: 0.9, grow: 0.6, fi: 0.08, fp: 2 }))
          rs('tp_A3', x, y, R * k * (0.7 + i * 0.25), { life: 460, t: -i * 110, col: i ? P[0] : P[1], mode: 'lighter', a: 0.85, grow: 1.2, sy: 0.9, fi: 0.08, fp: 2 });
        for (let i = 0; i < 6; i++) { const a = rnd2(0, TAU); soul(x + Math.cos(a) * 0.6 * k, y + Math.sin(a) * 0.3 * k + 0.3 * k, k * rnd2(0.25, 0.4), P, rnd2(500, 750), 40); } },
      sigil(e, c, P, x, y, k, life, gy, R) { const L = Math.max(60, life), w = 2.2 * R * k;
        if (!part('P2_4', x, y, w, { sy: 0.42, life: L * TK, col: P[0], mode: 'lighter', a: 0.95, spin: 0.002, grow: 0.08, fi: 0.12 })) ring(x, y, k, R, P, L * TK, 0, 'ng_B2');
        part('P2_5', x, y - 0.9 * k, 0.7 * k, { life: L * TK, col: P[1], mode: 'lighter', a: 0.9, rise: 20, fi: 0.15 });
        for (let i = 0; i < 3; i++) later(6 + i * 8, () => { const [px, py] = inEl(x, y, R * 0.6, k); part('P2_3', px, py - 0.35 * k, 0.7 * k, { life: 520, col: P[0], mode: 'lighter', a: 0.85, rise: 24, sx0: 0.6, sx1: 1, fi: 0.15 }); });
        loop(L, 5, 9, () => { const [px, py] = inEl(x, y, R * 0.8, k); soul(px, py, k * rnd2(0.25, 0.4), P, rnd2(450, 650), 40); }); },
      pool(e, c, P, x, y, k, life, gy, R) { const L = Math.max(60, life);
        if (c.p === 'ice') { part('IC7', x, y, 2.3 * R * k, { sy: 0.5, life: (L + 40) * TK, col: P[0], mode: 'lighter', a: 0.8, fi: 0.08 }); if (c.shard) later(2, () => { const w = 2 * R * k; part('IC3', x, y - hOf('IC3', w) * 0.35, w, { life: 900, col: P[1], mode: 'lighter', a: 1, sx0: 0.85, sx1: 1, grow: 0.05, fi: 0.06 }); }); }
        else if (!part('P3_3', x, y, 2.2 * R * k, { sy: 0.55, life: (L + 40) * TK, col: P[0], mode: 'lighter', a: 0.7, grow: 0.1, fi: 0.1 })) scorch(x, y, k, R * 1.1, P, (L + 40) * TK, 1);
        scorch(x, y, k, R * 1.2, P, (L + 40) * TK);
        loop(L, 5, 9, () => { const [px, py] = inEl(x, y, R * 0.85, k); if (c.p === 'fire') flame(px, py, k * rnd2(0.3, 0.55), P); else if (c.p === 'ice') SF().sprP('ice_snow', px, py - 0.2 * k, 0, -0.5 * k / 100, { big: rnd2(0.5, 1) });
          else if (!part(Math.random() < 0.6 ? 'P3_1' : 'P3_2', px, py - 0.1 * k, k * rnd2(0.12, 0.25), { life: rnd2(450, 650), col: P[1], mode: 'lighter', a: 0.85, rise: 24, grow: 0.25, fi: 0.2 })) wisp(px, py, k * rnd2(0.35, 0.55), P, rnd2(450, 650), 26); });
        loop(L, 30, 40, () => mist(x + rnd2(-0.4, 0.4) * R * k, y, k, 0.5 + R * 0.3, P)); },
      strike(e, c, P, x, y, k, life, gy, R) { const H = 3.4 * k;
        const bolt = (n, dx, a, lf) => { const w = H * SF().imW('ep_' + n) / Math.max(1, SF().imH('ep_' + n)); part(n, x + dx, y - H / 2, w, { life: lf, col: P[0], mode: 'lighter', a: a * 0.8, fi: 0.02, fp: 2, sy: 1, fl: Math.random() < 0.5 }); part(n, x + dx, y - H / 2, w * 0.7, { life: lf * 0.8, col: P[1], mode: 'lighter', a, fi: 0.02, fp: 2 }); };
        if (!ep('P1_1')) return false;
        ring(x, y, k, R, P, 300); bolt('P1_1', 0, 1, 260); rs('fx_soft', x, y - 0.9 * k, 1.2 * k, { sy: 1.6, life: 380, col: P[0], mode: 'lighter', a: 0.45, fi: 0.03 });
        part('P1_3', x, y - 0.1 * k, 2.2 * R * k + 0.6 * k, { sy: 0.7, life: 360, col: P[1], mode: 'lighter', a: 1, grow: 0.3, fi: 0.04 });
        later(4, () => bolt('P1_2', rnd2(-0.25, 0.25) * k, 0.9, 200)); later(9, () => bolt('P1_1', rnd2(-0.12, 0.12) * k, 0.8, 180));
        part('P1_9', x, y, 2.4 * R * k, { sy: 0.5, life: 900, col: P[0], mode: 'lighter', a: 0.8, fi: 0.05, fp: 2 }); scorch(x, y, k, R * 1.2, P, 1200);
        pt('thunder_spark', x, y, k, 10, { sp: 8, rx: R }); return true; },
      cloud(e, c, P, x, y, k, life, gy, R) { const w = 2.4 * R * k; part('P1_6', x, y - 2.6 * k, w, { life: Math.max(900, life * TK), col: P[2] === '#262040' ? '#8a80b0' : P[0], mode: 'lighter', a: 0.7, grow: 0.15, fi: 0.15 });
        loop(Math.max(40, life), 8, 14, () => part('P1_5', x + rnd2(-0.6, 0.6) * w * 0.5, y - 2.6 * k + rnd2(-0.2, 0.2) * k, 0.5 * k, { life: 200, col: P[1], mode: 'lighter', a: 1, fi: 0.05 })); },
      spout(e, c, P, x, y, k, life, gy, R) { const L = Math.max(30, life), n = c.p === 'water' ? 'WA4' : 'WI2', w = 1.6 * R * k;
        if (!part(n, x, y - hOf(n, w) * 0.45, w, { life: L * TK, col: P[0], mode: 'lighter', a: 0.85, grow: 0.15, sx0: 0.6, sx1: 1, fi: 0.15 })) rs('ng_B3', x, y - 0.5 * k, w, { life: L * TK, col: P[0], mode: 'lighter', a: 0.75, spin: 0.012, sy: 0.6, grow: 0.3, fi: 0.15 });
        loop(L, 4, 7, () => { const a = rnd2(0, TAU); SF().sprP(c.p === 'water' ? 'water_drop' : 'wind_leaf', x + Math.cos(a) * R * 0.6 * k, y - rnd2(0.1, 1) * k, -Math.sin(a) * 3 * k / 100, -rnd2(1, 3) * k / 100, { big: rnd2(0.6, 1.2) }); });
        if (c.p === 'wind') loop(L, 10, 16, () => SF().sprP('wind_dust', x + rnd2(-0.5, 0.5) * R * k, y, rnd2(-1, 1) * k / 100, -0.5 * k / 100, {})); },
      heal(e, c, P, x, y, k, life, gy, R) { const L = Math.max(50, life); ring(x, y, k, R, P, 600);
        if (c.dome) part('MA1', x, y - 0.55 * R * k, 2.1 * R * k, { life: Math.max(800, L * TK), col: P[0], mode: 'lighter', a: 0.55, grow: 0.06, sx0: 0.8, sx1: 1, fi: 0.15 });
        else part('P4_7', x, y - 1.1 * k, Math.min(1.2, 0.6 * R) * k, { sy: 1.5, life: Math.max(700, L * TK), col: P[0], mode: 'lighter', a: 0.5, grow: 0.1, fi: 0.15 });
        loop(L, 3, 6, () => { const [px, py] = inEl(x, y, R * 0.8, k); if (!part('P4_8', px, py - 0.3 * k, k * rnd2(0.18, 0.3), { life: rnd2(550, 750), col: Math.random() < 0.5 ? P[0] : P[1], mode: 'lighter', a: 0.95, rise: 70, fi: 0.2 }))
          rs('nd_spark', px, py - 0.3 * k, k * rnd2(0.4, 0.6), { life: rnd2(550, 750), col: P[0], mode: 'lighter', a: 0.95, rise: 70, grow: 0.2, fi: 0.2 }); }); },
      /* 寬帶吐息：o.f 方向、o.L 長度、o.W0→o.W1 起點→末端寬度（身高）、o.my 嘴的高度（前 1/4 段從嘴往帶子中線彎過去）、o.adv 噴到最遠要幾格 */
      band(e, c, P, x, y, k, life, gy, R, o) { o = o || {}; const f = o.f || e.face || 1, L = (o.L || 8) * k, W0 = (o.W0 || 2) * k, W1 = (o.W1 || o.W0 || 2) * k, my = o.my === undefined ? y : o.my, adv = o.adv || 14, T = Math.max(30, life);
        const at = q => { const d = q * L, bend = Math.min(1, q * 4), half = 0.5 * (W0 + (W1 - W0) * q) * (0.35 + 0.65 * bend); return [x + f * d, my + (y - my) * bend, half]; };
        loop(T, 1, 1, u => { const front = Math.min(1, (u + 1) / adv), rq = () => Math.max(Math.random(), Math.random() * 0.6) * front;   /* 前段密、尾段疏 */
          for (let n = 0; n < 2; n++) { const q = rq(), [px, cy, half] = at(q); rs('fx_soft', px, cy + rnd2(-0.6, 0.6) * half, k * rnd2(1.6, 2.4) * (0.8 + q * 0.6), { sy: 0.55, life: rnd2(380, 520), col: P[0], mode: 'lighter', a: 0.5, grow: 0.35, fi: 0.2 }); }
          for (let n = 0; n < 3; n++) { const q = rq(), [px, cy, half] = at(q), py = cy + rnd2(-1, 1) * half * 0.85, w = k * rnd2(0.7, 1.2) * (0.8 + q * 0.6);
            if (c.soul) soul(px, py, w * 0.8, P, rnd2(340, 480), 12); else wisp(px, py, w, P, rnd2(320, 460), 10);
            if (Math.random() < 0.35) rs('nd_spark', px, py - 0.25 * k, w * 0.9, { life: 380, col: P[1], mode: 'lighter', a: 0.95, rise: 22, grow: 0.3, fi: 0.2 }); }
          if (u % 3 === 0) { const [px, cy, half] = at(rq()); mist(px, cy + rnd2(-0.5, 0.5) * half, k, 1.3, P); }
          if (u % 6 === 0) { const [px, cy, half] = at(0.2 + Math.random() * 0.8 * front); scorch(px, cy + rnd2(-0.4, 0.4) * half, k, 1.3, P, 1600, c.p === 'holy'); }
          if (u % 3 === 0) pt(c.p === 'holy' ? 'fire_ember' : 'thunder_spark', at(front)[0], at(front)[1], k, 3, { sp: 5, rx: 1.5 }); }); },
      glint(e, c, P, x, y, k, life, gy, R) { star(x, y, R * k, P, 220); rs('nd_spark', x, y, R * k * 1.2, { life: 300, col: P[1], mode: 'lighter', a: 1, grow: 0.5, fi: 0.1 }); },
      trail(e, c, P, x, y, k, life, gy, R) { wisp(x, y + R * k * 0.3, R * k, P, rnd2(170, 240), 0); if (Math.random() < 0.4) rs('nd_spark', x, y, R * k * 0.8, { life: 220, col: P[1], mode: 'lighter', a: 0.9, grow: 0.2, fi: 0.15 }); },
      roots(e, c, P, x, y, k, life, gy, R) { scorch(x, y, k, R * 1.3, P, 1400); for (let i = 0; i < 7; i++) later(i * 3, () => { const a = i / 7 * TAU + rnd2(-0.3, 0.3), px = x + Math.cos(a) * R * 0.9 * k, py = y + Math.sin(a) * R * 0.35 * k, n = i % 2 ? 'P4_3' : 'EA1', w = k * rnd2(0.8, 1.15);   /* 樹根：用實色（不加亮），淺色地面才看得到 */
          part(n, px, py - hOf(n, w) * 0.4, w, { life: 900, col: '#5a3d22', mode: 'source-over', a: 0.95, sx0: 0.4, sx1: 1, fi: 0.06, fp: 3, fl: Math.cos(a) < 0 }); part(n, px, py - hOf(n, w) * 0.4, w, { life: 700, col: '#8fd46a', mode: 'lighter', a: 0.35, sx0: 0.4, sx1: 1, fi: 0.06 }); });
        pt('wind_leaf', x, y, k, 5, { sp: 4, rx: R }); } };
    /* 新特效庫（431 G.MFX＋436 BX）：頭目與一般妖怪的招先走這裡；圖還沒載好才畫下面的舊零件 */
    const PN = P => { for (const k in PAL) if (PAL[k] === P) return k; return ''; }, MZ = (kd, e, c, P, x, y, k, life, gy, R, o) => { const B = G.BOSS; if (!B || !B.mz) return false; c = c || {}; const pn = c.p || PN(P), f = (o && o.f) || (e && e.face) || 1, W = R * 2 * k; gy = gy === undefined ? y : gy;
      switch (kd) { case 'stamp': return c.im ? B.mz('stamp', e, { c, k, R, f, x, y, gy }, P, pn) : false; case 'breath': return B.mz('breath', e, { x, y, w: R * k * 1.1, f, life: Math.max(45, life), gy }, P, pn); case 'cry': return B.mz('cry', e, { x, y, w: Math.max(1.4, R * 1.4) * k, f }, P, pn); case 'glint': return B.mz('glint', e, { x, y, w: R * k * 1.6 }, P, pn); case 'trail': return B.mz('trail', e, { x, y }, P, pn); case 'cloud': return B.mz('cloud', e, { x, y: gy, w: W, life }, P, pn);
        case 'field': case 'pool': case 'sigil': case 'heal': case 'nova': case 'roots': case 'strike': case 'spout': return B.mz(kd, e, { x, y: gy, w: W, life: Math.max(30, life || 40), gy }, P, pn); } return false; };
    for (const kd in KIND) { const f0 = KIND[kd]; KIND[kd] = (e, c, P, x, y, k, life, gy, R, o) => MZ(kd, e, c, P, x, y, k, life, gy, R, o) ? true : f0(e, c, P, x, y, k, life, gy, R, o); }
    function go(e, name, x, y, o, life) { if (!ok()) return false; const c0 = R[name], P = PAL[c0.p]; if (!c0 || !P) return false;
      if (c0.k === 'stamp' && !c0.im.every(n => ep(n))) return false;   /* 圖還沒到：這次先播舊圖 */
      if (Math.abs(x - G.H.x) > 1400) return true;
      const p = o.at ? o.at() : [x, y]; if (!p) return true; const cf = conf(e) || {}, m = e.mv || {};
      const gy = o.g ? y : e.y, T = TIER[tierOf(e)] || 1, k = HH() * S(gy) * T * RK(e),   /* r3.596.0：招式特效也依體型放大 */ L = c0.life || Math.max(30, life || 40);
      let Rr = c0.k === 'breath' ? (cf.L || c0.r) : (cf.r || c0.r || 0.8); const c = c0; if (!e.mv && c.k === 'stamp') Rr = Math.min(Rr, 0.5);   /* 普攻動畫帶的事件（沒有 e.mv）：用普攻大小，不用技能半徑 */
      const ground = /^(field|pool|sigil|strike|heal|spout|nova|roots|cloud)$/.test(c.k);
      let X = p[0], Y = c.k === 'cry' || c.k === 'stamp' || c.k === 'breath' ? p[1] : ground ? gy : p[1];
      if (c.k === 'stamp' && m.cx !== undefined && !o.g && c.fx === undefined) X = m.cx;
      try { if (KIND[c.k](e, c, P, X, Y, k, L, gy, Rr, o) === false) return false; } catch (er) { console.warn('ELFX', name, er); return false; }
      return true; }
    /* r3.571.0：普攻（139 meleeFx 呼叫）：依攻擊類型配單格圖；畫質 2 級起一般小怪只出命中星，3 級（合戰）一般小怪退回舊圖 */
    const MEL = { claw: [['CL1'], ['CL2'], ['CL5']], cut: [['SL1'], ['SL2']], thrust: [['TH1']], blunt: [['IM1']], arc: [['SL2'], ['SL1']] }, MELB = { claw: ['CL8', 'CL1'], cut: ['SL4'], thrust: ['TH2'], blunt: ['IM1', 'IM5'], arc: ['SL4'] };
    function melee(e, big, px, py, ang, fl, cls) { if (!ELFX.on || !ok()) return false; const lv = G.AQ ? G.AQ.lv : 0, t = tierOf(e), strong = t !== 'n' || big;
      if (lv >= 3 && !strong) return false; const ims = lv >= 2 && !strong ? ['SL9'] : big ? (MELB[cls] || MELB.arc) : (MEL[cls] || MEL.arc)[Math.random() * (MEL[cls] || MEL.arc).length | 0];
      if (!ims.every(n => ep(n))) return false; if (Math.abs(px - G.H.x) > 1400) return true;
      const P = palOf(e, cls), f = fl ? -1 : 1, k = HH() * S(e.y) * RK(e) * (TIER[t] || 1), w = k * (ims[0] === 'SL9' ? 0.6 : big ? 1.9 : cls === 'thrust' ? 0.95 : 1.15), life = (big ? 280 : 210) * (ELFX.lifeK || 1); if (G.BOSS && G.BOSS.mz && G.BOSS.mz('mel', e, { x: px, y: py, w: k * (big ? 1.9 : 1.25), f, rot: ang * f, big: strong || big, cls }, P, PN(P) || 'steel')) return true;
      ims.forEach((n, i) => later(i * 4, () => { const g = n === 'IM1' || n === 'IM5', yy = g ? py + 0.5 * k - hOf(n, w) * 0.3 : py, o = { f, rot: g ? 0 : ang, life, mode: 'lighter', fi: 0.05, fp: 2 };
        inked(n, px, yy, g ? w * 0.85 : w, o, P, strong ? 1 : 0.8); }));
      if (cls === 'blunt') pt('wind_dust', px, py + 0.5 * k, k, strong ? 5 : 3, { sp: 4 });   /* 鈍器：腳下改土色揚塵（原本是白色爆光） */
      return true; }
    /* r3.572.0：投射物改單格圖（弓箭類不在表上，維持舊圖）：[圖, 色系, 寬(身高倍), 順著飛行方向轉, 自轉] */
    /* 第 6 欄 solid＝實體物件（石頭、鍋、符紙、炸彈、蛛網）：用實色畫（不加亮），亮地面才看得到 */
    const PJ = { sz_arrow: ['PR5', 'steel', 0.6, 1, 0, 1], ofuda: ['PR1', 'holy', 0.55, 1, 0, 1], paper_blade: ['PR2', 'holy', 0.6, 1, 0, 1], feather: ['PR3', 'wind', 0.65, 1], feathers: ['PR3', 'wind', 0.65, 1], fan_blade: ['WI1', 'wind', 0.75, 1],
      bomb: ['EX5', 'fire', 0.34, 0, 1, 1], boulder: ['IM9', 'earth', 0.65, 0, 1, 1], iron_pot: ['PR8', 'poison', 0.5, 0, 1, 1], venom: ['WA6', 'poison', 0.7, 1], fireball: ['FI1', 'fire', 0.95, 1], twin_tail_flame: ['FI1', 'fire', 0.85, 1],
      ghost_flame: ['P2_1', 'ghost', 0.38, 0], silver_foxfire: ['P2_1', 'ghost', 0.38, 0], water_bullet: ['WA2', 'water', 0.7, 1], snowball: ['IC5', 'ice', 0.55, 1, 0, 1], spider_net: ['BD1', 'silk', 0.65, 1, 0, 1],
      /* r3.601.0：夥伴投射物（第 7 欄＝自訂色盤；亮度比敵人低一級） */
      p_shion: ['WA2', 'water', 0.85, 1, 0, 0, ['#3fb0d0', '#c8f0ff', '#0a2630']], p_enno: ['P2_1', 'ghost', 0.5, 0, 0, 0, ['#6cc850', '#d8f8c8', '#12260a']], p_enno_s: ['P2_1', 'ghost', 0.32, 0, 0, 0, ['#6cc850', '#d8f8c8', '#12260a']], p_enno_aka: ['P2_1', 'ghost', 0.5, 0, 0, 0, ['#e05a3a', '#ffd8c0', '#2a0a04']],
      /* r3.603.0：屬性玉 6 顆水的湧浪（小／中／大） */
      e6_wave: ['WA3', 'water', 1.3, 1], e6_wave2: ['WA3', 'water', 1.6, 1], e6_wave3: ['WA3', 'water', 1.9, 1] };
    const SILK = ['#cfc8e0', '#f2eefa', '#1c1826'];
    const PJT = { fire: 'fire_ember', water: 'water_drop', ice: 'ice_snow', wind: 'wind_leaf', earth: 'wind_dust' };
    for (const k in PJ) PRE.push(PJ[k][0]);
    const TC2 = new Map(); function tint2(n, col) { const key = n + col; let c = TC2.get(key); if (c) return c; const im = EPI[n]; c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, c.width, c.height); TC2.set(key, c); return c; }
    function prj(p) { return drawPJ(PJ[p.n], p, p.x, p.y - p.z, p.y, p.vx, p.vy, p.t, p.life, p.e); }
    /* 外傳投射物（236／248／250 的 draw 呼叫）：名稱 → 同一套畫法；h＝存拖尾計數的物件 */
    function prjAt(name, h, x, sy, gy, vx, vy, t, life, e) { return drawPJ(PJ[name], h, x, sy, gy, vx, vy, t, life, e); }
    function drawPJ(d, p, x0, y0, gy, vx, vy, t, life, e) { if (!ELFX.on || !d || !EPI[d[0]]) { if (d) ep(d[0]); return false; }
      const ctx = G.ctx, im = EPI[d[0]], P0 = d[6] ? d[6] : d[1] === 'earth' ? ['#8a7458', '#c8b494', '#241a10'] : d[1] === 'silk' ? SILK : PALX(d[1]), P = [P0[0], mix(P0[0], '#ffffff', d[5] ? 0.25 : 0.35), P0[2]], k = HH() * S(gy) * (e ? TIER[tierOf(e)] || 1 : 1), w = d[2] * k, h = w * im.height / im.width, a = Math.max(0, Math.min(1, (life - t) / 8, t / 3));
      const f = vx < 0 ? -1 : 1, x = x0, y = y0 - (d[3] ? 0 : h * 0.2), vl = Math.hypot(vx, vy) || 1, ux = vx / vl, uy = vy / vl;
      ctx.save(); ctx.translate(x, y); ctx.scale(f, 1); if (d[3]) ctx.rotate(Math.atan2(vy, Math.abs(vx))); if (d[4]) ctx.rotate(t * 0.22); if (!d[3] && !d[4]) ctx.scale(1 + Math.sin(t * 0.5) * 0.06, 1);
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 0.45 * a; ctx.drawImage(tint2(d[0], P[2]), -w * 0.55, -h * 0.55, w * 1.1, h * 1.1);
      if (d[5]) { ctx.globalAlpha = 0.95 * a; ctx.drawImage(tint2(d[0], P[1]), -w / 2, -h / 2, w, h); }   /* 實體：實色本體 */
      else { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.8 * a; ctx.drawImage(tint2(d[0], P[0]), -w * 0.53, -h * 0.53, w * 1.06, h * 1.06); ctx.globalAlpha = 0.95 * a; ctx.drawImage(tint2(d[0], P[1]), -w / 2, -h / 2, w, h); }
      ctx.restore();
      if (p._tr !== t && t % 3 === 0 && busy() < CAP) { p._tr = t; const tx = x - ux * w * 0.4, ty = y - uy * w * 0.4;   /* 拖尾：依色系 */
        if (PJT[d[1]]) SF().sprP(PJT[d[1]], tx, ty, -ux * 2 * k / 100, -uy * 2 * k / 100 - 0.3 * k / 100, { big: rnd2(0.5, 0.9) });
        else if (d[1] === 'ghost' || d[1] === 'holy') rs('nd_spark', tx, ty, k * 0.25, { life: 300, col: P[0], mode: 'lighter', a: 0.7, rise: 10, fi: 0.1 });
        else if (d[1] === 'poison' || d[1] === 'curse') part('P3_1', tx, ty, k * 0.1, { life: 360, col: P[0], mode: 'lighter', a: 0.7, rise: 8, fi: 0.1 }); }
      return true; }
    Object.assign(PJ, { fx_feather_blade: ['PR3', 'wind', 0.65, 1], fx_bronze_feather: ['PR3', 'bronze', 0.6, 1], fx_boulder: ['IM9', 'earth', 0.75, 0, 1, 1], fx_blood_petal: ['P4_1', 'blood', 0.3, 1], fx_ceramic_bomb: ['EX1', 'earth', 0.4, 0, 1, 1] });
    for (const k of ['PR3', 'IM9', 'P4_1', 'EX1']) PRE.push(k);
    /* ---------- r3.573.0：外傳怪（對馬 236／吸血鬼 248／奧林帕斯 250）招式特效：fx() 先問這張表 ---------- */
    const XP = { charm: ['#ff5fa2', '#ffd0e4', '#2a0c18'], bronze: ['#c08a4a', '#f0d2a8', '#2a1a0a'], gorgon: ['#6fd06a', '#e0ffd8', '#14280e'], earth: CLP.blunt, steel: CLP.cut, song: ['#5fc8e8', '#e0f6ff', '#0e2a34'] };
    const PALX = n => XP[n] || PAL[n] || PAL.steel;
    const EXT = {
      fx_bomb_burst: { im: ['EX2', 'EX3', 'EX4'], p: 'fire', w: 1.7, g: 1, dt: 5, pt: 'ember' },
      fx_blood_arc: { im: ['WM8'], p: 'blood', w: 1.7 }, fx_stone_slam: { im: ['WM9', 'IM5'], p: 'earth', w: 1.6, g: 1, dt: 4, pt: 'chips' },
      fx_charm_mist: { im: ['IL6'], p: 'charm', w: 1.7, a: 0.85 }, fx_mist_clone: { im: ['IL1'], p: 'curse', w: 1.4 },
      fx_moon_frenzy: { im: ['DV9'], p: 'blood', w: 1.1, loop: 40, dy: 1.3, a: 0.8 }, fx_shriek: { im: ['P2_7'], p: 'ghost', w: 0.9, both: 1, loop: 12, a: 0.9 },
      fx_howl_ring: { im: ['MA5'], p: 'steel', w: 4.2, g: 1, sy: 0.5, lift: 0, a: 0.8 },   /* 狼人長嚎：判定半徑 2.2 身高 */
      fx_song_ripple: { im: ['IL3'], p: 'song', w: 1.6, both: 1, loop: 22, a: 1.2 }, fx_pipe_tune: { im: ['IL4'], p: 'holy', w: 1.4, loop: 24, a: 1.2 },
      fx_illusion_shimmer: { im: ['IL7'], p: 'curse', w: 1.4 }, fx_stomp_ring: { im: ['IM2', 'IM3', 'IM4', 'IM5'], p: 'earth', w: 2.2, g: 1, sy: 0.6, lift: 0, dt: 5, pt: 'dust' },
      fx_charge_dust: { im: ['TH3'], p: 'earth', w: 1.8, g: 1, pt: 'dust' }, fx_gaze_cone: { im: ['IL5'], p: 'gorgon', w: 2.2, ax: 1 }, fx_stone_crust: { im: ['EA8'], p: 'earth', w: 1.1, g: 1, pt: 'chips' },
      fx_gorgon_gust: { im: ['WI6'], p: 'gorgon', w: 2.2 }, fx_nostril_flame: { im: ['FI7'], p: 'fire', w: 1.4 }, fx_boulder_impact: { im: ['IM6', 'IM7'], p: 'earth', w: 1.8, g: 1, dt: 3, pt: 'chips' } };
    for (const k in EXT) EXT[k].im.forEach(n => PRE.push(n));
    function ext(name, x, y, o) { const c = EXT[name]; if (!ELFX.on || !c || !ok()) return false; if (!c.loop && !c.both && Math.abs(x - G.H.x) < 1400) { const k9 = HH() * S(y) * ((o && o.sc) || 1), f9 = o && o.flip ? -1 : 1; if (MZ('stamp', { x, y, face: f9, name: '', size: 1 }, { im: c.im, w: c.w, g: c.g, dt: c.dt, fx: 0, p: c.p, a: c.a }, PALX(c.p), x, y, k9, 30, y, 1, { f: f9 })) return true; } if (!c.im.every(n => ep(n))) return false; if (Math.abs(x - G.H.x) > 1400) return true; o = o || {};
      const P0 = PALX(c.p), P = [P0[0], mix(P0[0], '#ffffff', 0.45), P0[2]], f = o.flip ? -1 : 1, k = HH() * S(y) * (o.sc || 1), w = c.w * k;   /* r3.599.0：o.sc＝體型倍率 */
      const one = (px, py, ff) => c.im.forEach((n, i) => later(i * (c.dt || 5), () => { const h = hOf(n, w), yy = c.g ? py - (c.lift === undefined ? 0.3 : c.lift) * h : py;
        inked(n, px + (c.ax ? ff * w * 0.45 : 0), yy, w, { f: ff, life: c.life || 340, mode: 'lighter', fi: 0.06, fp: 2, sy: c.sy || 1 }, P, c.a || 1); }));
      const at = () => { const fo = o.follow; return fo ? [fo.x, fo.y - (c.dy || 0) * k] : [x, y]; };
      const fire = () => { const q = at(); if (c.both) { one(q[0] - 0.35 * k, q[1], -1); one(q[0] + 0.35 * k, q[1], 1); } else one(q[0], q[1], f); };
      if (c.loop) loop(o.life || 120, c.loop, c.loop + 4, () => { if (!o.follow || (o.follow.hp > 0 && o.follow.st !== 'dead')) fire(); }); else fire();
      if (c.pt === 'chips') { if (G.VX && G.VX.debris2) G.VX.debris2({ x, y, n: 6, spd: 1.1, up: 1.4 }); } else if (PTK[c.pt]) pt(PTK[c.pt], x, y, k, 6, { sp: 5 });
      return true; }
    /* r3.575.0：給夥伴特效（120_pfx2）共用的零件工具 */
    const T = { part: (n, x, y, px, o) => (G.BOSS && G.BOSS.mpart && G.BOSS.mpart(n, x, y, px, o)) || part(n, x, y, px, o), inked: (n, x, y, w, o, P, A) => (G.BOSS && G.BOSS.mpart && G.BOSS.mpart(n, x, y, w, o, P)) || inked(n, x, y, w, o, P, A), later: (n, fn, ...a) => { const B = G.BOSS, b = B && B.vcur && B.vcur(); return later(n, b ? () => B.vrun(b, fn) : fn, ...a); }, loop, star, ring, pt, hOf, mix, scorch, ep, busy, rs, soul, flame, smoke, PAL, CAP };
    const ELFX = { on: true, R, PAL, TIER, go, KIND, ep, melee, prj, prjAt, ext, T }; return ELFX; })();
  /* 事件：fx 放在施放者身上（caster）、腳下（caster_ground）、目標腳下（target_ground） */
  function evFx(e, ev, tx, ty) { if (ev.t !== 'fx') return; const u = unitOf(e); if (!u || !u.fx || !u.fx[ev.fx]) return;
    const sp = ev.sp || 'caster', r = u.fx[ev.fx];
    if (r.sp === 'projectile') return shoot(e, ev, tx, ty, 0);
    if (sp === 'target_ground') return fx(e, ev.fx, tx, ty, { g: 1 });
    if (sp === 'above_target' || sp === 'target_body') { const k = HH() * S(ty); return fx(e, ev.fx, tx, ty - k * (sp === 'above_target' ? 1.6 : 0.5)); }   /* r3.321.0 */
    if (sp === 'impact_ground') return fx(e, ev.fx, ev.ix !== undefined ? ev.ix : tx, ev.iy !== undefined ? ev.iy : ty, { g: 1 });
    let [x, y] = sp === 'caster_ground' ? [e.x, e.y] : sock(e, ev.d || [0, 0]); if (ev.wo) { x += e.face * ev.wo[0] * (e._sc || 0.5); y -= ev.wo[1] * (e._sc || 0.5); }
    if (ev.lock || sp === 'caster_ground') return fx(e, ev.fx, x, y, sp === 'caster_ground' ? { g: 1, k: ev.k } : { k: ev.k });   /* r3.745.0：k＝同一特效不同事件的倍率（腐化鍛冶火花） */
    return fx(e, ev.fx, x, y, { body: 1, k: ev.k, at: () => e.st === 'dead' ? null : sock(e, ev.d || [0, 0]) }); }
  /* 投射物：從插槽飛出，鎖定出手當下的方向，打中目標 m 倍攻擊（m＝0：純特效，飛 1.6 個身高就淡出） */
  function shoot(e, ev, tx, ty, m) { const u = unitOf(e); if (!u) return; const r = u.fx[ev.fx], [x, y0] = sock(e, ev.d || [0, 0]), z = Math.max(0, e.y - y0), k = HH() * S(e.y), a = Math.atan2((ty - e.y), (tx - e.x)) + (ev.ang || 0) * Math.PI / 180 * (tx < e.x ? -1 : 1);
    PRJ.push({ e, u, r, n: ev.fx, x, y: e.y, z, vx: Math.cos(a), vy: Math.sin(a) * 0.6, sp: k * (m ? (conf(e) || {}).sp || 0.065 : 0.09), t: 0, life: m ? 150 : Math.round(1.6 / 0.09), m, root: m ? (conf(e) || {}).root || 0 : 0, sc: fxK(e, u) }); }
  function prjStep() { for (let i = PRJ.length - 1; i >= 0; i--) { const p = PRJ[i]; p.t++; p.x += p.vx * p.sp; p.y += p.vy * p.sp; const k = HH() * S(p.y);
      if (p.m) { const T = G.H; if (T.hp > 0 && Math.abs(T.x - p.x) < k * 0.3 && Math.abs(T.y - p.y) < 22) { const h0 = T.hp; G.hurtHero(p.e.atk * p.m, p.x); if (p.root && T.hp < h0) T._stn = Math.max(T._stn || 0, p.root); PRJ.splice(i, 1); continue; }
        const P = G.PARTY && G.PARTY.list; if (P) for (const q of P) if (q.hp > 0 && q.st !== 'down' && Math.abs(q.x - p.x) < k * 0.3 && Math.abs(q.y - p.y) < 22) { G.PARTY.hurt(q, p.e.atk * p.m, p.x, p.e); p.t = p.life; break; } }
      if (p.t >= p.life || !SC.walkable(p.x, p.y)) PRJ.splice(i, 1); } }
  function prjDraw() { for (const p of PRJ) { if (ELFX.prj(p)) continue; const fr = A.frameAt({ f: p.r.f, loop: true }, p.t * TK), a = Math.min(1, (p.life - p.t) / 8); A.draw(p.u, fr, p.x, p.y - p.z, p.sc, p.vx < 0, a); } }
  /* 火焰地帶（火車衝刺留下）：每 0.5 秒判一次 */
  function znStep() { for (let i = ZN.length - 1; i >= 0; i--) { const z = ZN[i]; z.t++; if (z.t % 30 === 15 && Math.hypot(G.H.x - z.x, (G.H.y - z.y) / 0.42) < z.rr) G.hurtHero(z.e.atk * z.m, z.x);   /* r3.321.0：半徑改 rr（原本跟特效 r 撞名，火焰地帶畫不出來） */ if (z.t >= z.life) ZN.splice(i, 1); } }
  function znDraw() { for (const z of ZN) { const fr = z.r.f[Math.floor(z.t / 5) % z.r.f.length], a = Math.min(1, z.t / 6, (z.life - z.t) / 20) * 0.9; A.draw(z.u, fr, z.x, z.y, z.sc, z.flip, a); } }
  /* ---------- 招式 ---------- */
  const k0 = e => HH() * S(e.y) * (G.FOERK ? G.FOERK(e) : 1);   /* r3.596.0：招式判定、預警跟特效一起依體型放大 */
  function startMv(e, c, k, an, o) { const F = U(); if (!F) return false; if (c.an) an = c.an; const u = unitOf(e), rec = u && u.act[an]; if (!rec) return false;   /* r3.745.0：c.an＝第二招用別段動作（妖虎 roar） */
    const Wf = F.wk(e, c.W || 40), trg = rec.trgMs || (rec.hitMs && rec.hitMs[0]) || A.dur(rec) * 0.5, ak = trg / Math.max(1, Wf * TK);
    F.begin(e, 'ys_' + k, Wf, o); const m = e.mv; m.an = an; m.ak = ak; m.c = c; m.rec = rec; m.end = Wf + Math.ceil((A.dur(rec) - trg) / TK / ak) + 4; m.tx = F.tgt().x; m.ty = F.tgt().y; m.evi = 0; m.hi = 0; return true; }
  /* 這一格要觸發的事件／命中段（換算成招式時間） */
  function ticks(e, m) { const at = ms => Math.round(ms / TK / m.ak), R = m.rec, out = { ev: [], hit: 0 };
    const EV = R.ev || []; while (m.evi < EV.length && m.t >= at(EV[m.evi].ms)) out.ev.push(EV[m.evi++]);
    const HM = R.hitMs || [R.trgMs || (m.c && m.c.gd ? A.dur(R) * 0.5 : 0)]; while (m.hi < HM.length && m.t >= at(HM[m.hi])) { out.hit++; m.hi++; }
    const c = m.c; if (c && c.efx && !m.efd && (c.efxAt === 'start' ? m.t >= Math.max(1, m.W - 6) : out.hit)) { m.efd = 1; try { efxFire(e, m, c); } catch (x) {} }   /* r3.574.0 */
    if (c && c.pre && !m.efp && m.t === 2) { m.efp = 1; try { ELFX.go(e, c.pre, m.tx, m.ty, { g: 1 }, m.W); } catch (x) {} }
    return out; }
  function efxFire(e, m, c) { const kd = c.k, gnd = kd === 'ground', x = gnd ? m.tx : kd === 'charge' ? e.x : e.x, y = gnd ? m.ty : e.y;
    const sk = sock(e, [40, 110]); ELFX.go(e, c.efx, gnd || kd === 'nova' ? x : sk[0], gnd || kd === 'nova' ? y : sk[1], gnd || kd === 'nova' ? { g: 1 } : { at: () => e.st === 'dead' ? null : sock(e, [40, 110]) }, kd === 'charge' ? 40 : 60); }
  const tgt = () => U().tgt(), inC = (x, y, r) => { const T = tgt(); return Math.hypot(T.x - x, (T.y - y) / 0.42) < r; };
  const hurt = (e, c, mul) => U().hurt(e, (c.m || 1) * (mul || 1), c.kb || 0);
  const stunH = n => { const T = tgt(); if (T === G.H && n) G.H._stn = Math.max(G.H._stn || 0, n); };
  const KIND = {
    melee: { start(e, c) { if (!startMv(e, c, 'melee', 'skill')) return false; const k = k0(e), m = e.mv; m.cx = e.x + e.face * k * (c.cx || 0.75); U().circ(e, m.cx, e.y, k * c.r, m.W); return true; },
      step(e, m) { const T = ticks(e, m); for (const v of T.ev) evFx(e, v, m.tx, m.ty); for (let i = 0; i < T.hit; i++) if (inC(m.cx, e.y, k0(e) * m.c.r)) hurt(e, m.c); return m.t > m.end; } },
    spin: { start(e, c) { if (!startMv(e, c, 'spin', 'skill')) return false; U().circ(e, e.x, e.y, k0(e) * c.r, e.mv.W); return true; },
      step(e, m) { const T = ticks(e, m); for (const v of T.ev) evFx(e, v, m.tx, m.ty); for (let i = 0; i < T.hit; i++) if (inC(e.x, e.y, k0(e) * m.c.r)) hurt(e, m.c); return m.t > m.end; } },
    nova: { start(e, c) { if (!startMv(e, c, 'nova', 'skill')) return false; U().circ(e, e.x, e.y, k0(e) * c.r, e.mv.W); return true; },
      step(e, m) { const T = ticks(e, m); for (const v of T.ev) evFx(e, v, m.tx, m.ty); for (let i = 0; i < T.hit; i++) if (inC(e.x, e.y, k0(e) * m.c.r)) { hurt(e, m.c); stunH(m.c.stn); } if (T.hit) SC.shake = Math.max(SC.shake || 0, 4); return m.t > m.end; } },
    beam: { start(e, c) { if (!startMv(e, c, 'beam', 'skill')) return false; const k = k0(e), m = e.mv; m.x1 = e.x + e.face * k * c.L; U().lane(e, e.x, e.y, m.x1, e.y, k * (c.w || 0.6), m.W); return true; },
      step(e, m) { const T = ticks(e, m); for (const v of T.ev) evFx(e, v, m.tx, m.ty); for (let i = 0; i < T.hit; i++) if (U().inLane(e.x, e.y, m.x1, e.y, k0(e) * (m.c.w || 0.6))) { hurt(e, m.c); stunH(m.c.stn); } return m.t > m.end; } },
    charge: { start(e, c) { const F = U(), T = F.tgt(), k = k0(e), a = Math.atan2(T.y - e.y, T.x - e.x), L = Math.min(k * c.L, Math.hypot(T.x - e.x, T.y - e.y) + k * 0.6);
        if (!startMv(e, c, 'charge', 'skill', { sx: e.x, sy: e.y })) return false; const m = e.mv; m.x1 = e.x + Math.cos(a) * L; m.y1 = e.y + Math.sin(a) * L * 0.6; m.L = L; m.n = F.NF(L, e.y, 1.1); F.lane(e, e.x, e.y, m.x1, m.y1, k * 0.6, m.W); return true; },
      step(e, m) { const T = ticks(e, m); for (const v of T.ev) evFx(e, v, m.x1, m.y1); if (m.t < m.W) return false; const F = U(), q = Math.min(1, (m.t - m.W) / m.n), k = k0(e);
        if (q < 1) { F.glide(e, m, m.sx + (m.x1 - m.sx) * q, m.sy + (m.y1 - m.sy) * q, m.L, m.n); if (m.c.trail && m.t % 7 === 0) { const u = unitOf(e), r = u && u.fx && u.fx.wheel_trail; if (r) ZN.push({ e, u, r, x: e.x, y: e.y, t: 0, life: 120, rr: k * 0.45, m: 0.25, sc: fxK(e, u) * 0.7, flip: e.face < 0 }); } }
        if (!m.hit && inC(e.x + e.face * k * 0.3, e.y, k * 0.55)) { m.hit = 1; hurt(e, m.c); stunH(m.c.stn); }
        return q >= 1 && m.t > Math.max(m.end, m.W + m.n + 10); } },
    proj: { start(e, c) { return startMv(e, c, 'proj', 'skill'); },
      step(e, m) { const T = ticks(e, m), tg = tgt(); let sh = 0; for (const v of T.ev) { const u = unitOf(e), r = u && u.fx[v.fx]; if (r && r.sp === 'projectile') { shoot(e, v, tg.x, tg.y, m.c.m); sh = 1; } else evFx(e, v, tg.x, tg.y); }
        return m.t > m.end; } },
    ground: { start(e, c) { if (!startMv(e, c, 'ground', 'skill')) return false; const m = e.mv; U().circ(e, m.tx, m.ty, HH() * S(m.ty) * c.r, m.W); return true; },
      step(e, m) { const T = ticks(e, m); for (const v of T.ev) evFx(e, v, m.tx, m.ty); for (let i = 0; i < T.hit; i++) if (inC(m.tx, m.ty, HH() * S(m.ty) * m.c.r)) { hurt(e, m.c); stunH(m.c.root); } return m.t > m.end; } },
    blink: { start(e, c) { return startMv(e, c, 'blink', 'skill'); },
      step(e, m) { const T = ticks(e, m); for (const v of T.ev) evFx(e, Object.assign({}, v, { lock: 1 }), m.tx, m.ty);
        if (T.hit && !m.tp) { m.tp = 1; const tg = tgt(), k = k0(e), x = tg.x - (tg.face || 1) * k * 0.8; if (SC.walkable(x, tg.y)) { e.x = x; e.y = tg.y; } e.face = Math.sign(tg.x - e.x) || e.face; m.ht = m.t + 10; }
        if (m.ht && m.t >= m.ht && !m.hit) { m.hit = 1; if (inC(e.x + e.face * k0(e) * 0.5, e.y, k0(e) * m.c.r)) hurt(e, m.c); if (G.FOEAI.meleeFx) G.FOEAI.meleeFx(e); }
        return m.t > Math.max(m.end, (m.ht || 0) + 16); } },
    grab: { start(e, c) { if (!startMv(e, c, 'grab', 'skill')) return false; U().circ(e, e.x + e.face * k0(e) * (c.cx || 0.5), e.y, k0(e) * c.r, e.mv.W); return true; },
      step(e, m) { const T = ticks(e, m), k = k0(e);
        if (T.hit && !m.hold && inC(e.x + e.face * k * (m.c.cx || 0.5), e.y, k * m.c.r) && tgt() === G.H && G.H.hp > 0) { m.hold = m.t; const ug = unitOf(e); if (ug && ug.act.grab) { m.an = 'grab'; m.ak = 1; } stunH(m.c.hold); if (tgt() === G.H) G.HDEB && G.HDEB.set('bind', m.c.hold); for (const v of T.ev) evFx(e, v, m.tx, m.ty); }
        if (m.hold) { const dt = m.t - m.hold; if (dt % 22 === 10 && dt < m.c.hold) { const hp0 = G.H.hp; G.H.inv = 0; G.hurtHero(e.atk * m.c.m, e.x); e.hp = Math.min(e.hpMax, e.hp + Math.max(0, hp0 - G.H.hp) * m.c.heal); fx(e, 'drain', e.x + e.face * k * 0.45, e.y - k * 0.45); } return dt >= m.c.hold; }
        return m.t > m.end; } },
    summon: { start(e, c) { const sid = e.type + '_doll'; if (!G.enemyUnit(sid)) { if (G.ASSET && G.ASSET.enemies) G.ASSET.enemies([sid]); return false; }
        if (G.E.filter(o => o.ysm === e && o.st !== 'dead').length >= c.max) return false; return startMv(e, c, 'summon', 'summon'); },
      step(e, m) { const T = ticks(e, m); for (const v of T.ev) { if (v.t === 'spawn') { const k = k0(e); for (let i = 0; i < (v.n || m.c.n); i++) { const x = e.x + e.face * k * (0.8 + i * 0.3), y = e.y + (i ? 26 : -26), o = G.spawnOni(SC.walkable(x, y) ? x : e.x, SC.walkable(x, y) ? y : e.y, 4, e.lv, e.type + '_doll');
          if (o) { o.ysm = e; o.die = G.t + 600; o.hp = o.hpMax = Math.round(o.hpMax * 0.35); o.atk = Math.round(o.atk * 0.5); o._seenT = G.t; o.noLoot = 1; } } } else evFx(e, v, m.tx, m.ty); }
        return m.t > m.end; } },
    explode: { start(e, c) { if (!startMv(e, c, 'explode', 'skill')) return false; U().circ(e, e.x, e.y, k0(e) * c.r, e.mv.W); e._ua = 1; return true; },
      step(e, m) { const T = ticks(e, m); for (const v of T.ev) evFx(e, Object.assign({}, v, { lock: 1 }), m.tx, m.ty);
        if (T.hit && !m.boom) { m.boom = 1; if (inC(e.x, e.y, k0(e) * m.c.r)) hurt(e, m.c); SC.shake = Math.max(SC.shake || 0, 5); e.noLoot = 1; e.hp = 0; e.st = 'dead'; e.t = 0; e._ua = 0; } return m.boom || m.t > m.end; } },
    stone: { start(e, c) { if (!startMv(e, c, 'stone', 'skill')) return false; e._ua = 1; return true; },
      step(e, m) { const T = ticks(e, m); for (const v of T.ev) evFx(e, v, m.tx, m.ty);
        if (T.hit && !m.st0) { m.st0 = m.t; m.an = 'petrify'; m.ak = 1; e._dr = m.c.dr; e._drT = G.t + m.c.dur; }
        if (m.st0 && m.t - m.st0 >= m.c.dur) { e._ua = 0; return true; } return !m.st0 && m.t > m.end; } },
    /* 跳撲：起手時鎖定落點，出手前飛過去，落地打一圈（輪入道落地再往前推一道火浪） */
    leap: { start(e, c) { const T = tgt(), k = k0(e), dx = T.x - e.x, dy = T.y - e.y, L = Math.hypot(dx, dy), q = Math.max(0, L - k * 0.5) / (L || 1);
        const x1 = e.x + dx * q, y1 = e.y + dy * q; if (!SC.walkable(x1, y1)) return false; if (!startMv(e, c, 'leap', 'skill', { sx: e.x, sy: e.y })) return false; const m = e.mv; m.x1 = x1; m.y1 = y1; U().circ(e, x1, y1, HH() * S(y1) * c.r, m.W); return true; },
      step(e, m) { const T = ticks(e, m), w0 = Math.round(m.W * 0.45); if (m.t >= w0 && m.t <= m.W) { const q = (m.t - w0) / Math.max(1, m.W - w0); e.x = m.sx + (m.x1 - m.sx) * q; e.y = m.sy + (m.y1 - m.sy) * q; }
        for (const v of T.ev) evFx(e, Object.assign({}, v, { lock: 1 }), m.tx, m.ty);
        if (T.hit && !m.hit) { m.hit = 1; const k = k0(e); if (inC(e.x, e.y, k * m.c.r)) hurt(e, m.c); SC.shake = Math.max(SC.shake || 0, 4); if (m.c.wave) { m.wx = e.x + e.face * k * m.c.wave; U().lane(e, e.x, e.y, m.wx, e.y, k * 0.7, 10); m.wt = m.t + 10; } }
        if (m.wt && m.t === m.wt && U().inLane(e.x, e.y, m.wx, e.y, k0(e) * 0.7)) hurt(e, m.c, 0.8);
        return m.t > Math.max(m.end, (m.wt || 0) + 4); } },
    /* r3.745.0 甩繩拉近（狂骨的井繩、腐化漁夫的魚叉繩）：前方一條細長範圍，出手格打中 → 主角被拉到身前、短暫定身 */
    rope: { start(e, c) { if (!startMv(e, c, 'rope', 'skill')) return false; const k = k0(e), m = e.mv; m.x1 = e.x + e.face * k * c.L; U().lane(e, e.x, e.y, m.x1, e.y, k * (c.w || 0.45), m.W); return true; },
      step(e, m) { const T = ticks(e, m), k = k0(e), H = G.H; for (const v of T.ev) evFx(e, v, m.tx, m.ty);
        if (T.hit && !m.pl && tgt() === H && H.hp > 0 && U().inLane(e.x, e.y, m.x1, e.y, k * (m.c.w || 0.45))) { hurt(e, m.c); stunH(m.c.stn); m.pl = { t: m.t, x0: H.x, y0: H.y, x1: e.x + e.face * k * 0.6, y1: e.y }; if (G.HDEB) G.HDEB.set('bind', m.c.stn); }
        if (m.pl) { const q = Math.min(1, (m.t - m.pl.t) / 14), x = m.pl.x0 + (m.pl.x1 - m.pl.x0) * q, y = m.pl.y0 + (m.pl.y1 - m.pl.y0) * q; if (SC.walkable(x, y)) { H.x = x; H.y = y; } }
        return m.t > m.end; } },
    /* 舉盾反擊：架擋窗內幾乎不受傷，被打到就強化反擊 */
    counter: { start(e, c) { if (!startMv(e, c, 'counter', 'skill')) return false; const m = e.mv, R = m.rec, gw = R.gw || [2, 5], at = i => Math.round(((R.f.slice(0, i).reduce((a, f) => a + f[6], 0)) / TK) / m.ak); m.g0 = at(gw[0]); m.g1 = at(gw[1] + 1); U().circ(e, e.x + e.face * k0(e) * 0.7, e.y, k0(e) * c.r, m.W); e._ua = 1; return true; },
      step(e, m) { const T = ticks(e, m); for (const v of T.ev) evFx(e, v, m.tx, m.ty); if (m.t === m.g0) { e._dr = 0.9; e._drT = G.t + (m.g1 - m.g0); e._par = 0; }
        if (T.hit && !m.hit) { m.hit = 1; if (inC(e.x + e.face * k0(e) * 0.7, e.y, k0(e) * m.c.r)) hurt(e, m.c, e._par ? 1.5 : 1); }
        if (m.t > m.end) { e._ua = 0; return true; } return false; } },
    /* 散成骨堆（被動）：第一次被打倒時改成倒散，3 秒後重組、回 40% 血；每隻一次 */
    collapse: { start() { return false; },
      step(e, m) { const a0 = m.c.colA || 'skill', a1 = m.c.colB || 'reassemble'; if (!m.c0) { m.c0 = 1; m.an = a0; m.ak = 1; }   /* r3.745.0：瀬戸大將用 shatter／reform */
        const u = unitOf(e), R = u.act[a0], tr = Math.ceil((R.trgMs || 0) / TK), hold = tr + m.c.dur;
        if (m.t >= hold && !m.ra) { m.ra = m.t; m.an = a1; m.ak = 1; m.ta = m.t; }
        if (m.ra) { const ms = (m.t - m.ra) * TK; if (u.act[a1] && ms < A.dur(u.act[a1])) { m.an = a1; m.ta = m.ra; } else { e.hp = Math.max(e.hp, Math.round(e.hpMax * m.c.hp)); e._ivT = 0; e._ua = 0; return true; } }
        return false; } },
    ward: { start(e, c) { return startMv(e, c, 'ward', 'skill'); },
      step(e, m) { const T = ticks(e, m); for (const v of T.ev) evFx(e, v, m.tx, m.ty);
        if (T.hit && !m.w) { m.w = 1; const k = k0(e); for (const o of G.E) if (o.st !== 'dead' && !o.bb && Math.hypot(o.x - e.x, (o.y - e.y) * 1.6) < k * m.c.r) { o._dr = Math.max(o._drT > G.t ? o._dr || 0 : 0, m.c.dr); o._drT = G.t + m.c.dur; } } return m.t > m.end; } } };
  /* 招式 → 139 的招式表（139 每格呼叫 MV[k].step） */
  /* 招式結束後接續動作（塗壁倒下後起身：起身期間不動） */
  const NOAUTO = { burrow: 1, erupt: 1, grow: 1, idle: 1, crawl: 1, despawn: 1, skill: 1, split: 1, transform: 1, petrify: 1 };   /* r3.325.0：212 自己接 */   /* 這些接續由 210 自己處理 */
  const nextAct = (e, m) => { const R = m.rec, u = unitOf(e); if (!R || !R.next || NOAUTO[R.next] || !u || !u.act[R.next] || m.nx) return; m.nx = 1; const n = Math.ceil(A.dur(u.act[R.next]) / TK); e._an = { n: R.next, t0: G.t, u: G.t + n }; e.stun = Math.max(e.stun || 0, n); };
  (function reg() { const F = G.FOEAI; if (!F || !F.MV || !F.U) return setTimeout(reg, 50); for (const k in KIND) { const st = KIND[k].step; F.MV['ys_' + k] = { step(e, m) { const r = st(e, m); if (r) nextAct(e, m); return r; } }; } })();
  let lastS = 0;
  const YSK = G.YSK = { SK, KIND, FXL, PRJ, ZN, fx, ELFX, I: { startMv, ticks, evFx, inC, hurt, stunH, k0, unitOf, fxK, conf, shoot, sock, nextAct, tgt },   /* r3.321.0：給 210 用 */
    tryS(e, d) { if (e.mv || e.st !== 'walk' || e.delay > 0 || e.stun > 0) return false; const c = conf(e); if (!c || !KIND[c.k]) return false;
      if (e._ys === undefined) { e._ys = G.t + rnd(150, 330); return false; } if (G.t < e._ys || G.t - lastS < 20) return false;
      if (c.alt && d >= c.alt.rng[0] && d <= c.alt.rng[1] && Math.random() < (c.alt.p || 0.35)) { let ok2 = false; const c2 = Object.assign({}, c, c.alt, { alt: null }); try { ok2 = KIND[c2.k].start(e, c2); } catch (x) {} if (ok2) { lastS = G.t; e._ys = G.t + c.cd * (e.elite ? 0.6 : 1) + rnd(0, 120); return true; } }   /* r3.745.0：第二招 */
      if (!c.rng || d < c.rng[0] || d > c.rng[1]) return false; let ok = false;   /* r3.383.0：骨堆重組（Y035）沒有出招距離，原本這裡會丟錯 */ try { ok = KIND[c.k].start(e, c); } catch (x) { console.warn('yskill', e.type, x); }
      if (ok) { lastS = G.t; e._ys = G.t + c.cd * (e.elite ? 0.6 : 1) + rnd(0, 120); } else e._ys = G.t + 30; return ok; } };
  /* ---------- 每格：特效計時、投射物、火焰地帶；小紙人消散 ---------- */
  (function hkH() { if (!G.heroStep) return setTimeout(hkH, 50); const hs0 = G.heroStep; G.heroStep = function () {
      for (let i = FXL.length - 1; i >= 0; i--) { const it = FXL[i]; if (++it.t >= it.life) FXL.splice(i, 1); }
      if (PRJ.length) prjStep(); if (ZN.length) znStep(); return hs0.apply(this, arguments); }; })();
  (function hkE() { if (!G.STORY || !G.STORY.onEnter) return setTimeout(hkE, 60); const en0 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function () { FXL.length = 0; PRJ.length = 0; ZN.length = 0; return en0.apply(this, arguments); }; })();
  /* 畫：地面／投射物在角色底下（跟 139 的預警同一層）；身上的特效跟著施放者畫在他前面 */
  (function hkD() { if (!G.drawLoot || !G.drawOni) return setTimeout(hkD, 50); const d0 = G.drawLoot; G.drawLoot = function () { const r = d0.apply(this, arguments);
      try { if (ZN.length) znDraw(); for (const it of FXL) if (!it.body) drawFx(it); if (PRJ.length) prjDraw(); } catch (x) {} return r; };
    const dw = G.drawOni; G.drawOni = function (e) { const r = dw.apply(this, arguments); if (FXL.length) try { for (const it of FXL) if (it.body && it.e === e) drawFx(it); } catch (x) {} return r; }; })();
  /* ---------- 受傷：石化／結界減傷、不被打斷；鎧鬼正面架擋 ---------- */
  (function hkDm() { if (!G.damageOni || !G.FOES) return setTimeout(hkDm, 50); const d0 = G.damageOni; G.damageOni = function (e, mult, big, fc, opt) {
      if (!e || e.st === 'dead') return d0.apply(this, arguments);
      if (e._ivT > G.t) return;   /* 骨堆中：打不到 */
      if (e._ua && e.mv && e.mv.k === 'ys_counter' && e._drT > G.t) e._par = 1;   /* 黃泉兵架擋窗內被打 → 反擊加強 */
      const cc = !e._ra && !e.bb && !e.boss && conf(e), u0 = cc && (cc.k === 'collapse' || cc.col) ? unitOf(e) : null, col = !!(u0 && u0.act && u0.act[cc.colA || 'skill'] && U()); if (col) e.hp += 1e9;   /* r3.509.2：沒有倒散動作的圖不走骨堆（原本會卡在 1 血、打不到） */
      if (col) { let r; try { r = d0.call(this, e, mult, big, fc, opt); } finally { e.hp -= 1e9; }
        if (e.hp <= 0) { e._ra = 1; e._clT = G.t; e.hp = 1; e._ivT = G.t + 9999; e.flash = 0; const F = U(), u = unitOf(e), a0 = cc.colA || 'skill'; if (F && u && u.act[a0]) { e.mv = null; F.begin(e, 'ys_collapse', 1); const m = e.mv; m.c = cc; m.rec = u.act[a0]; m.an = a0; m.ak = 1; e._ua = 1; } }
        return r; }
      const dr = e._drT > G.t ? e._dr || 0 : 0, keep = e._ua && e.mv ? [e.st, e.t, e.mv] : null; const r = d0.call(this, e, mult * (1 - dr), big, fc, opt);
      if (keep && e.hp > 0) { e.st = keep[0]; e.t = keep[1]; e.mv = keep[2]; e.kb = 0; }
      else if (e.hp > 0 && !e.mv && e._fc === 'armor') { const u = unitOf(e), src = (opt && opt.party) || G.H; if (u && u.act.guard && Math.sign(src.x - e.x) === e.face && !(e._an && e._an.u > G.t)) e._an = { n: 'guard', t0: G.t, u: G.t + Math.ceil(A.dur(u.act.guard) / TK) }; }
      return r; }; })();
  /* r3.509.2：骨堆保險——倒散途中被別的動作打斷（被定身、被換招、被推擠清掉 mv），或超過 8 秒還沒重組完、或 1.5 秒都沒開始播（訓練場的怪不一定走招式步進）→ 直接重組；計時欄位用 _clT（_raT 是 210 狂暴用的），不再永遠打不到 */
  (function hkSt() { if (!G.fxStep) return setTimeout(hkSt, 50); const s0 = G.fxStep; G.fxStep = function () { const r = s0.apply(this, arguments); for (const e of G.E || []) {   /* 掛在每格都會跑的 fxStep（訓練場等地方怪的步進不一定走 oniStep） */
      if (e && e._ra === 1 && e._ivT > G.t && e.st !== 'dead' && (!(e.mv && e.mv.k === 'ys_collapse') || G.t - (e._clT || G.t) > 480 || (!(e.mv.t > 0) && G.t - (e._clT || G.t) > 90))) { e._ra = 2; e._ivT = 0; e._ua = 0; if (e.mv && e.mv.k === 'ys_collapse') e.mv = null; const c = conf(e); e.hp = Math.max(1, Math.min(e.hpMax, Math.max(e.hp, Math.round(e.hpMax * ((c && c.hp) || 0.4))))); } }
      return r; }; })();
  /* ---------- 普攻事件（擲符、紙刃）、小紙人壽命、不掉寶 ---------- */
  (function hkO() { if (!G.oniStep) return setTimeout(hkO, 50); const os0 = G.oniStep; G.oniStep = function (e) {
      if (e && e.ysm && e.st !== 'dead' && G.t > e.die) { e.hp = 0; e.st = 'dead'; e.t = 0; }
      const r = os0.apply(this, arguments);
      if (e && e.st === 'atk' && !e.mv && e.atkHit && !e._aev) { e._aev = 1; const u = unitOf(e), R = u && u.v2 && u.y2 && u.act.attack; if (R && R.ev) { const T = U() ? U().tgt() : G.H; for (const v of R.ev) evFx(e, v, T.x, T.y); } }
      else if (e && e.st !== 'atk') e._aev = 0; return r; }; })();
  (function hkK() { const R = G.RPG; if (!R || !R.onKill) return setTimeout(hkK, 80); const k0 = R.onKill.bind(R); R.onKill = function (e) { if (e && e.noLoot) return; return k0(e); }; })();
  /* r3.769.1：深淵觸鬚固定在冒出來的地裂上不走（交接：不接 walk）：出場先播 emerge、這段時間不出手；之後每格拉回原位（擊退也不動） */
  (function hkT() { if (!G.oniStep || !G.enemyUnit) return setTimeout(hkT, 80); const s0 = G.oniStep;
    G.oniStep = function (e) { if (!e || e.type !== 'sz_abyss_tendril') return s0.apply(this, arguments);
      if (e.hx === undefined) { e.hx = e.x; e.hy = e.y; const u = G.enemyUnit(e.type), r = u && u.act.emerge; if (r) { const n = Math.ceil(A.dur(r) / TK); e._an = { n: 'emerge', t0: G.t + (e.delay || 0), u: G.t + (e.delay || 0) + n }; e.stun = Math.max(e.stun || 0, n); } }
      const r = s0.apply(this, arguments); if (e.st !== 'dead') { e.x = e.hx; e.y = e.hy; e.kb = 0; } return r; }; })();
})();
