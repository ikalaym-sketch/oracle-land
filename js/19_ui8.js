/* ==========================================================================
 * 神諭之地 重製版 — 19_ui8.js
 * Version : r3.667.0  (2026-12-11)　任務頁重排：頂列類型（全部／主線／支線／委託／可接／已完成）、章節選單（預設本章、可選各章與全部、標未完成數）、指引設定收進選單；左清單（追蹤置頂、類型色標、目標＋進度條、地點）＋前面章節未完成可展開；右詳情（說明、步驟、地點、獎勵、追蹤鍵；主線目標是支線時可跳過去）。左欄「武器」改「技能」、可上下滑動、系統上方加「圖鑑」（妖怪・人物）
 * 舊版    : r3.349.0  (2026-12-01)　減負：友軍傷害數字簡化（不出會心／一閃、最多 8 個）、數字淡出不再逐格合成、連擊光暈拿掉、介面圖示縮圖快取、背景中品質、音效殘響縮短＋聲道 8、自動畫質不再來回切換＋手機開局 1 級＋畫質低中對應、新增效能監看
 * 舊版    : r3.166.0  (2026-11-27)　r3.166.0：選單分組「任務」圖示
 * 舊版    : r3.3.0  (2026-11-12)
 * 變更    : r3.3.0 新增。P8 介面圖示接入：技能／招式圖示（選單按鍵頁＋戰鬥按鍵）、選單分頁圖示、裝備部位圖示、
 *           NPC 新頭像（權爺、阿松、小雪、鐵心）。
 * 說明    : 圖集 a/p/ui_icons.webp（96px 格，369 個）＋ ui_faces.webp（128px，40 個頭像），索引 a/p/ui.json。
 *           開機後背景載入（不擋開場）；未載完前所有呼叫回傳 false → 沿用原本文字／淡框。
 *           G.drawIcon(key, x, y, size, alpha) → 是否畫出。key：圖示名，或 'mv:<招式id>'（依目前武器）。
 * ========================================================================== */
'use strict';
(function () {
  const ctx = G.ctx;
  const U = G.UI8 = { J: null, img: {}, ready: false,
    load() { return fetch('a/p/ui.json?v=' + G.VER).then(r => r.json()).then(j => { U.J = j;
      return Promise.all(['icons', 'faces'].map(k => new Promise(ok => { const im = new Image(); im.onload = () => { U.img[k] = im; ok(); }; im.onerror = ok; im.src = 'a/p/' + j[k].img + '?v=' + G.VER; }))); })
      .then(() => { U.ready = true; U.faces(); }).catch(e => console.warn('ui8', e)); },
    /* NPC 頭像：新圖取代舊圖（同一張 G.IMG 鍵，對話框自動套用） */
    faces() { const F = U.J.faces, im = U.img.faces; if (!im) return;
      const MAP = { face_gen: 'gen', face_matsu: 'matsu', face_xue: 'xue', face_smith: 'smith' };
      for (const k in MAP) { const p = F.i[MAP[k] + '_portrait_neutral']; if (!p) continue; const c = document.createElement('canvas'); c.width = c.height = F.s;
        c.getContext('2d').drawImage(im, p[0], p[1], F.s, F.s, 0, 0, F.s, F.s); G.IMG[k] = c; } }
  };
  /* 選單分頁／子分頁圖示 */
  const ALIAS = { '角色': 'ui_icon_quest_target', '裝備': 'item_armor_windway_body', '武器': 'item_weapon_katana_ferry', '夥伴': 'ui_icon_interact_hand', '地圖': 'ui_icon_map_village', '任務': 'ui_icon_map_village', '角色/結局走向': 'ui_icon_map_village', '系統': 'ui_icon_material_bag',
    '角色/狀態': 'ui_icon_quest_target', '角色/職業': 'item_accessory_yata', '角色/修練': 'item_consumable_clearbreath', '裝備/穿戴': 'item_armor_windway_head', '裝備/背包': 'ui_icon_material_bag',
    '武器/熟練度': 'item_material_tamahagane', '武器/技能': 'item_key_jade_light', '武器/按鍵': 'ui_icon_interact_exclamation', '系統/設定': 'item_accessory_compass', '系統/測試': 'item_accessory_abacus',
    slot_weapon: 'item_weapon_katana_ferry', slot_head: 'item_armor_windway_head', slot_body: 'item_armor_windway_body', slot_hands: 'item_armor_windway_hands', slot_feet: 'item_armor_windway_feet', slot_charm: 'item_accessory_yasakani' };
  const WPN_ICON = { katana: 'item_weapon_katana_ferry', nodachi: 'item_weapon_nodachi_longevening', kanabo: 'item_weapon_kanabo_bellback', ono: 'item_weapon_ono_buildbeam', naginata: 'item_weapon_naginata_turnreed',
    yari: 'item_weapon_yari_crosspile', kusarigama: 'item_weapon_kusarigama_twocrossings', staff: 'item_weapon_staff_walkinglamp', yumi: 'item_weapon_yumi_reedstring', teppo: 'item_weapon_teppo_clearfire' };
  U.resolve = function (key) { if (!key) return null;
    if (key.startsWith('mv:')) return 'skill_soma_' + G.WPN.curId() + '_' + key.slice(3);
    if (key.startsWith('wpn:')) return WPN_ICON[key.slice(4)];
    if (key === '武器' || key === '技能') return WPN_ICON[G.WPN.curId()];   /* r3.667.0：左欄「技能」沿用武器圖示 */
    if (key.startsWith('技能/')) key = '武器/' + key.slice(3);
    return ALIAS[key] || key; };
  G.drawIcon = function (key, x, y, s, alpha) {
    if (!U.ready) return false; const k = U.resolve(key), I = U.J.icons, p = I.i[k]; if (!p || !U.img.icons) return false;
    /* r3.349.0：每個圖示依畫面尺寸先縮成小圖快取，之後直接貼（原本每次從 2016×1728 整張圖集高品質縮小，戰鬥中介面最重的一項） */
    const t = ctx.getTransform(), px = Math.max(8, Math.min(256, Math.round(s * Math.max(Math.abs(t.a), Math.abs(t.d)) / 4) * 4)), ck = k + '@' + px; let cv = ICC.get(ck);
    if (!cv) { if (ICC.size > 300) ICC.clear(); cv = document.createElement('canvas'); cv.width = cv.height = px; const g = cv.getContext('2d'); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(U.img.icons, p[0], p[1], I.s, I.s, 0, 0, px, px); ICC.set(ck, cv); }
    if (alpha !== undefined) { const a0 = ctx.globalAlpha; ctx.globalAlpha = a0 * alpha; ctx.drawImage(cv, x, y, s, s); ctx.globalAlpha = a0; } else ctx.drawImage(cv, x, y, s, s); return true; };
  const ICC = new Map();
  setTimeout(() => U.load(), 50);
})();
