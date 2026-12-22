/* ==========================================================================
 * 檔案    : js/213_title.js
 * 版本    : r3.831.0  (2026-12-23)　首頁全新：每個物件分層、WebGL 合成。開場＝赤富士曙光（太陽飛到和紙變朱日）、待機＝風起楓落、進遊戲＝和紙鋪開寫對句；天下爭霸、旅程回憶、從頭開始各有自己的對句與轉場；從頭開始的確認直接寫在和紙上
 * 舊版    : r3.698.0～r3.764.0  標題下方七言對句（依進度 7 組＋暴雨路線 1 組）
 * 舊版    : r3.674.0～r3.680.0  兩段式點擊、首頁天氣依結局走向、陰天／暴雨換枯葉
 * 說明    : 1. 首頁自己一張 WebGL 畫布（#hmcv），放在主畫布下面；主畫布只畫版本號與確認文字。離開首頁就整張拆掉、釋放貼圖。
 *           2. 世界座標 1844×853；橫向一律看到 1760 以上，比較方的螢幕往上補天空（E），和紙那組靠右。
 *           3. 階段 ST.ph：intro 開場、idle 待機、go 進入（ST.k：0 旅程 1 天下爭霸 2 旅程回憶 3 從頭開始）、back 從回憶頁回來。每一格由 base() 給完整狀態，各階段只改自己要動的，render() 統一畫。
 *           4. 天氣 TT.wx()：0 晴、1 陰（被搶 2～3 顆玉或羈絆 -1）、1.5 暴雨結局後的細雨、2 暴雨將至。粒子數量跟「天候效果」與畫質走。
 *           5. 給 09_main：G.HOME.load()、ok()、frame()、menu(L)、go(fn, k)、skip()、leave()、back()、conf(c)。
 * 素材    : a/home2/（場景分層、題字、選單字、角色 6×4 格、粒子 fx.webp、雜訊 noise.png）
 * 依賴    : 00_core（G.ctx、G.LW／LH、G.txt）、09_main（首頁按鈕）、02 存檔與結局走向（G.JW、G.ENDSTATE）
 * ========================================================================== */
(function () {
  'use strict';
  const ctx = G.ctx, cv0 = G.cv, H = 853;
  /* L 物件位置、A 角色格、S 粒子圖集、C 雲層（透明、左右、上下、相位、倍速） */
  const D = {"L":{"fuji":[0,0,1844,853],"cirrus":[-124,-13,1500,163],"horizon":[-294,16,2259,211],"rays":[18,0,714,230],"haze":[-45,179,641,94],"far":[-64,116,1030,451],"saddle":[392,285,689,132],"silk":[165,264,871,74],"middle":[-64,342,1066,378],"roll":[220,340,837,227],"near":[-64,121,1972,764],"washi":[736,0,1108,853],"ink_base":[876,597,968,256],"ink_side":[1604,475,240,308],"drift":[571,465,631,126],"wisp":[714,635,620,88],"steps":[0,574,1349,279],"torii":[214,174,384,433],"shrine":[0,226,346,384],"foot":[778,737,586,76],"maple":[0,0,395,220],"sun":[1405.2,48.9,248.6,234.6],"01_shen":[1408,26,354,252],"02_yu":[1491,239,231,174],"03_zhi":[1525,400,210,122],"04_di":[1461,519,344,214],"gold_spray":[1387,7,435,740],"seal":[1693,705,53,53],"brush":[1099.0,339.4,368.4,63.5],"cursor":[1036,359,54,45],"continue":[1140,355,230,55],"conquest":[1143,451,222,51],"journey":[1140,540,226,48],"restart":[1140,627,225,49],"land":[0,100,1844,753]},"A":{"soma":{"w":162,"h":266,"ax":105.5,"ay":262.5},"xue_turn":{"w":142,"h":252,"ax":95.5,"ay":248,"seq":[0,0,0,0,0,0,1,1,2,2,3,3,4,4,5,5,6,6,7,8,8,9,9,9,9,10,10,10,11,11,12,12,12,12,12,13,13,13,13,13,13,13,13,14,14,15,15,16,16,17,17,18,18,19,19,20,20,21,21,22,22,22,23,23,23,23,23,23,23,23,23,23]},"xue_pray":{"w":160,"h":252,"ax":101,"ay":248},"kuzuha_fan":{"w":158,"h":201,"ax":58.5,"ay":197},"kuzuha_fire":{"w":170,"h":256,"ax":90,"ay":252},"shiro_sit":{"w":180,"h":184,"ax":81,"ay":182}},"S":{"burst_c":[2,2,334,195],"burst_a":[342,2,230,209],"brush_a":[578,2,334,66],"slash":[2,217,353,90],"brush_b":[361,217,297,84],"brush_c":[664,217,334,39],"smoke_d":[2,313,179,69],"smoke_r":[187,313,104,179],"p00":[297,313,13,10],"p01":[316,313,23,18],"p02":[345,313,37,33],"p03":[388,313,63,57],"p10":[457,313,61,21],"p11":[524,313,50,47],"p12":[580,313,53,48],"p13":[639,313,22,65],"maple1":[667,313,105,98],"maple2":[778,313,106,96],"maple3":[890,313,106,80],"maple4":[2,498,106,85],"glow1":[114,498,103,106],"glow2":[223,498,105,90],"glow3":[334,498,106,104],"glow4":[446,498,105,96],"soft":[557,498,128,128],"star":[691,498,160,160],"rain":[857,498,8,64]},"C":{"A":{"cirrus":[0.108,9,2,12,1],"horizon":[0.126,6,1,34,1],"haze":[0.099,16,4,300,1],"far":[0.126,7,2,356,1],"saddle":[0.065,12,3,338,1],"silk":[0.013,31,5,18,1],"middle":[0.119,11,3,22,1],"roll":[0.011,18,7,292,1],"near":[0.056,16,3,56,1],"drift":[0.038,22,6,10,1],"wisp":[0.023,16,5,78,1],"foot":[0.068,22,4,29,1]},"B":{"cirrus":[0.237,31,2,12,1],"horizon":[0.291,19,2,34,1],"haze":[0.304,53,5,300,2],"far":[0.291,23,2,356,1],"saddle":[0.205,39,3,338,1],"silk":[0.074,102,6,18,2],"middle":[0.307,36,3,22,1],"roll":[0.045,58,8,292,1],"near":[0.294,52,4,56,1],"drift":[0.157,71,7,10,2],"wisp":[0.064,52,6,78,1],"foot":[0.176,73,5,29,2]},"C":{"cirrus":[0.461,16,8,12,1],"horizon":[0.48,10,5,45,1],"haze":[0.47,28,15,322,1],"far":[0.48,12,8,389,1],"saddle":[0.437,21,10,382,1],"silk":[0.101,54,18,73,1],"middle":[0.48,19,10,88,1],"roll":[0.331,31,25,369,1],"near":[0.468,28,13,144,1],"drift":[0.379,38,23,109,1],"wisp":[0.187,28,18,188,1],"foot":[0.422,39,15,150,1]}}};
  D.L.start = [1140, 627, 226, 49];
  const TT = G.HOME = { goT: 0 }, now = () => performance.now() / 1000;
  const amb = () => { const S = G.SAVE && G.SAVE.data, v = S && S.amb !== undefined ? S.amb : 2; return ([0, .5, 1, 1.5][v] || 0) * (G.FXK || 1); };

  /* ---------- 圖：先下載解碼好，進首頁才上傳到顯示卡 ---------- */
  const PIC = {}, pic = n => PIC[n] || (PIC[n] = new Promise((ok, no) => { const i = new Image(); i.onload = () => { const f = () => ok(i); i.decode ? i.decode().then(f, f) : f(); }; i.onerror = () => { delete PIC[n]; no(new Error('首頁圖讀不到：' + n)); }; i.src = 'a/home2/' + n + (n === 'noise' ? '.png' : '.webp') + '?v=' + G.VER; }));
  const BASE = Object.keys(D.L).concat(['fx', 'paper', 'noise', 'c_soma']);

  /* ---------- 對句 ---------- */
  const TAG = [[0, '雪落空山三百載', '無人再喚舊時名'], [1, '一河燈火分兩岸', '半是人家半是妖'], [3, '狐燈千盞送新嫁', '雷野長風覓斷翎'], [5, '薪火分人方得暖', '古約認錯始成盟'],
    [7, '紙上江山無淚痕', '卻無一筆記人名'], [10, '潮退始見黃泉路', '門後故人等未休'], [99, '雪霽空山春又至', '人間終記那人名']], STORM = [0, '黑雲壓嶺珠沉影', '雨未臨門燈已昏'],
    WAR = [0, '神妖人鬼同爭鹿', '一面軍旗定四方'], MEMO = [0, '墨痕猶記來時路', '翻到從頭盡故人'];
  TT.tag = function () { const S = G.SAVE, has = S && S.has && S.has(), Q = has ? S.data || {} : {}, f = Q.flags || {}; if (!has) return TAG[0]; if (TT.wx() === 2) return STORM;
    if (f.end || f.ending || f.gameClear) return TAG[6]; let c = 1; try { c = G.HUB && G.HUB.cur ? G.HUB.cur() : 1; } catch (x) {} if (c > 12) return TAG[6]; let r = TAG[1]; for (const T of TAG) if (T[0] >= 1 && T[0] < 99 && c >= T[0]) r = T; return r; };
  const poem = k => { const T = k === 1 ? WAR : k === 2 ? MEMO : k === 3 ? TAG[0] : TT.tag(); return T[1] + T[2]; };
  /* 毛筆字型：只抓對句用到的字。字型裡沒有的字換成異體字，再沒有就用兩個偏旁拼 */
  const FONT = { ok: false, css: '400 104px "Yuji Boku","Noto Serif TC","Songti TC",serif', V: { 淚: '涙', 黃: '黄', 黑: '黒', 沉: '沈', 翎: '令羽' }, M: {},
    alt(h) { const v = FONT.V[h]; if (!v || !FONT.ok) return h; if (FONT.M[h] === undefined) { const w = q => { const c = document.createElement('canvas'); c.width = c.height = 48; const g = c.getContext('2d', { willReadFrequently: true }); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '400 40px ' + q; g.fillText(h, 24, 24); return g.getImageData(0, 0, 48, 48).data.join(); }; FONT.M[h] = w('"Yuji Boku",serif') === w('serif') ? v : h; } return FONT.M[h]; },
    load() { if (FONT.p) return FONT.p; const T = [...TAG, STORM, WAR, MEMO].map(t => t[1] + t[2]).join('') + Object.values(FONT.V).join('') + '從頭開始？保留進度覆寫並', s = [...new Set(T)].join(''); const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'https://fonts.googleapis.com/css2?family=Yuji+Boku&display=swap&text=' + encodeURIComponent(s);
      return (FONT.p = new Promise(r => { l.onload = () => document.fonts.load('400 40px "Yuji Boku"', s).then(L => { FONT.ok = L.length > 0; r(); }, r); l.onerror = () => r(); document.head.appendChild(l); })); } };
  const TXC = new Map();   /* 寫好的對句圖（最多 8 張） */

  /* ---------- 天氣：依結局走向／道摩搶走的玉 ---------- */
  const WX = { v: 0, t: -9 };
  TT.wx = function () { const t = now(); if (t - WX.t < 2) return WX.v; WX.t = t; let v = 0; try { if (TT.wxK !== undefined) v = TT.wxK; else if (G.SAVE && G.SAVE.has && G.SAVE.has()) { const f = G.SAVE.data.flags || {}, clr = f.end || f.ending || f.gameClear;
        if (clr) v = f.ending === 'storm' || (f.endSeen_storm && !f.endSeen_true) ? 1.5 : 0; else { const z = G.JW && G.JW.count ? G.JW.count() : { stolen: 0 }, E = G.ENDSTATE ? G.ENDSTATE() : { end: '', bond: 0 };
          v = E.end === 'storm' || z.stolen >= 4 ? 2 : z.stolen >= 2 || E.bond <= -1 ? 1 : 0; } } } catch (x) { v = 0; } WX.v = v; return v; };

  /* ---------- 同伴：小雪一開始就有；遇過白丸、葛葉才會輪到；不連續兩次同一組 ---------- */
  let MT = null;
  function pickMate() { const PY = G.PARTY, j = id => !!(PY && PY.joined && (() => { try { return PY.joined(id); } catch (x) { return false; } })()), L = ['xue_pray', 'xue_turn']; if (j('shiro')) L.push('shiro_sit'); if (j('kuzuha')) L.push('kuzuha_fan', 'kuzuha_fire');
    let last = null; try { last = localStorage.getItem('home_mate'); } catch (x) {} const C = L.filter(k => k !== last); MT = TT.mateK || C[(Math.random() * C.length) | 0] || L[0]; try { localStorage.setItem('home_mate', MT); } catch (x) {} return MT; }

  /* ---------- 版面：手機＝原圖比例；平板、電腦＝往上補天空，和紙那組靠右 ---------- */
  const Z = { W: 1844, E: 0, gs: 1, bg: 0, fit(cw, ch) { const asp = Math.max(1.05, Math.min(2.45, cw / ch)); let W = Math.max(1760, H * asp), E = W / asp - H; if (E > 440) { E = 440; W = (H + E) * asp; } Z.W = W; Z.E = E; Z.gs = W >= 1844 ? 1 : Math.min(1.12, Math.max(.7, (W - 950) / 810)); Z.bg = W < 1844 ? -(1844 - W) * .5 : 0; },
    gx: x => Z.W - (1844 - x) * Z.gs, gy: y => (H - Z.E) / 2 + (y - H / 2 + 8) * Z.gs,
    /* 世界座標 → 主畫布座標（含鏡頭 1.02 倍） */
    X: x => ((x - Z.W * .46) * 1.02 + Z.W * .46) / Z.W * G.LW, Y: y => { const c = (H - Z.E) / 2 + 20; return ((y - c) * 1.02 + c + Z.E) / (H + Z.E) * G.LH; }, k: () => 1.02 * G.LW / Z.W };
  /* 選單每一列的高度（一到四列都以同一個中心排開） */
  const ROWS = n => Array.from({ length: n }, (_, i) => CONF ? [560, 668][i] : 518 + (i - (n - 1) / 2) * 91);
  let CONF = null, FX = null, cv = null, Q = 1, slow = 0, last = 0, tries = 0, seen = 0;

  /* ==================== 引擎：WebGL 分層合成。每個物件一張圖，共用一個著色器（墨暈顯現、調色、雲霧流動、掃光）；粒子另外一次畫完 ==================== */
  function engine(cv) {
    const gl = cv.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'high-performance' }); if (!gl) return null;
    const FX = { H, gl, t: 0, par: { x: 0, y: 0, tx: 0, ty: 0 }, get W() { return Z.W; }, get E() { return Z.E; }, get gs() { return Z.gs; }, get bg() { return Z.bg; }, gx: Z.gx, gy: Z.gy };
    const VS = `attribute vec2 p;uniform vec4 R,C,U;uniform vec2 O,Z,S,E;varying vec2 v,w;
    void main(){vec2 q=R.xy+p*R.zw;w=q;v=p;vec2 d=(q-O)*Z;d=vec2(d.x*S.x-d.y*S.y,d.x*S.y+d.y*S.x);q=O+d+U.xy;
    q=(q-C.xy)*C.z+C.xy;gl_Position=vec4(q.x/C.w*2.-1.,1.-(q.y+E.x)/(E.x+853.)*2.,0.,1.);}`;
    const FS = `precision highp float;varying vec2 v,w;uniform sampler2D t,n;uniform float a,T,sol,ad;uniform vec4 uv,rm,rv,gr,tn,cr;uniform vec3 wp;uniform vec2 sw,sz;uniform vec4 xt;
    float nz(vec2 q){return texture2D(n,q/1300.).r*.62+texture2D(n,q/460.).g*.31+texture2D(n,q/170.).b*.07;}
    void main(){vec2 u=v*(1.+xt.xy+xt.zw)-xt.xy;
      if(wp.x>0.){vec2 q=w*wp.y,f=smoothstep(vec2(0.),vec2(.05),u)*smoothstep(vec2(0.),vec2(.05),1.-u);vec2 o=vec2(texture2D(n,q+vec2(T*wp.z,0.)).r,texture2D(n,q*1.3+vec2(.37,T*wp.z*.7)).r)-.5;u+=o*wp.x/sz*f.x*f.y;}
      vec2 b=step(-xt.xy-.0001,u)*step(u,1.+xt.zw+.0001);vec4 c=sol>.5?vec4(1.):texture2D(t,uv.xy+clamp(u,0.,1.)*uv.zw)*b.x*b.y;
      vec3 k=c.a>.002?c.rgb/c.a:vec3(0.);float L=dot(k,vec3(.3,.59,.11)),N=rm.x>0.||gr.w>0.?nz(w):.5;
      if(sol<-.5)k=tn.rgb;else if(sol>.5){k=tn.rgb+(texture2D(n,w/150.).b-.5)*.035*sol*step(sol,1.5);}
      else{float ik=gr.w;if(ik>0.){float m=length(w-cr.yz)/cr.w+(N-.5)*.42;ik*=1.-smoothstep(m-.03,m+.14,cr.x*1.5-.2);
        vec3 ic=mix(vec3(.12,.11,.105),vec3(.982,.91,.846),pow(smoothstep(.10,.80,L),.8));k=mix(k,ic,ik);}
        k=mix(vec3(dot(k,vec3(.3,.59,.11))),k,gr.x);k=(k-.5)*gr.z+.5;k*=gr.y;k=mix(k,k*tn.rgb*1.35,tn.a);}
      if(sw.y>0.){float d=(w.x+w.y*.4-sw.x)/60.;k+=sw.y*exp(-d*d)*vec3(1.,.80,.42);}
      float A=c.a*a;
      if(rm.x>0.){float m=rm.x<1.5?w.x*rm.y+w.y*rm.z+rm.w:rm.x<2.5?length(w-rm.yz)/rm.w:rm.x<3.5?fract(atan(w.y-rm.z,w.x-rm.y)/6.2832+rm.w):abs(w.x*rm.y+w.y*rm.z+rm.w);
        m+=(N-.5)*rv.w;float r=rv.x*(1.+rv.y+rv.w)-rv.w*.5,s=clamp((r-m)/rv.y,0.,1.);s=s*s*(3.-2.*s);float e=s*(1.-s)*4.*rv.z;
        k=mix(k,vec3(.09,.08,.075),e*smoothstep(.0,.5,s));A*=s;}
      gl_FragColor=vec4(k*A,A*(1.-ad));}`;
    const PV = `attribute vec4 p;attribute vec4 c;attribute float m;uniform vec4 C;uniform vec2 E;varying vec2 v;varying vec4 k;varying float g;
    void main(){v=p.zw;k=c;g=m;vec2 q=(p.xy-C.xy)*C.z+C.xy;gl_Position=vec4(q.x/C.w*2.-1.,1.-(q.y+E.x)/(E.x+853.)*2.,0.,1.);}`;
    const PF = `precision mediump float;uniform sampler2D t;varying vec2 v;varying vec4 k;varying float g;
    void main(){vec4 c=texture2D(t,v);float ad=step(1.5,g),i=clamp(g>1.5?1.:g,0.,1.);vec3 q=c.a>.002?c.rgb/c.a:vec3(0.);
    q=mix(q*k.rgb,k.rgb,i);float A=c.a*k.a;gl_FragColor=vec4(q*A,A*(1.-ad));}`;
    const prog = (a, b) => { const p = gl.createProgram(); for (const [k, s] of [[gl.VERTEX_SHADER, a], [gl.FRAGMENT_SHADER, b]]) { const o = gl.createShader(k); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); gl.attachShader(p, o); } gl.linkProgram(p);
      const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const q = gl.getActiveUniform(p, i).name; u[q] = gl.getUniformLocation(p, q); } return { p, u, a: k => gl.getAttribLocation(p, k) }; };
    const M = prog(VS, FS), Q = prog(PV, PF);
    const quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
    const pbuf = gl.createBuffer(), PM = 1500, parr = new Float32Array(PM * 6 * 9);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);

    /* ---------- 圖 ---------- */
    const TX = {}; function up(im, rep) { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, rep ? gl.REPEAT : gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); return t; }
    FX.up = up; FX.TX = TX;
    FX.load = n => TX[n] ? Promise.resolve() : pic(n).then(im => { if (FX.dead || TX[n]) return; TX[n] = up(im, n === 'noise'); if (n === 'noise') FX.noiseImg = im; });
    const white = (() => { const c = document.createElement('canvas'); c.width = c.height = 2; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 2, 2); return up(c); })();

    const BG = new Set(['fuji', 'land', 'cirrus', 'horizon', 'rays', 'haze', 'far', 'saddle', 'silk', 'middle', 'roll', 'near']), PAPER = new Set(['washi', 'ink_base', 'ink_side']), LEFT = new Set(['steps', 'torii', 'shrine', 'maple', 'foot']);
    FX.rect = function (n) { const r = D.L[n], g = FX.gs; if (n === 'fuji') return [FX.bg, -480, 1844, 1333]; if (n === 'maple') return [r[0], r[1] - FX.E, r[2], r[3]]; if (n === 'washi') return [FX.gx(r[0]), -FX.E, r[2] * g, H + FX.E]; if (BG.has(n)) return [r[0] + FX.bg, r[1], r[2], r[3]]; if (LEFT.has(n)) return r; if (PAPER.has(n)) return [FX.gx(r[0]), r[1], r[2] * g, r[3]]; if (n === 'drift' || n === 'wisp') return [FX.gx(r[0]), r[1], r[2] * g, r[3]]; return [FX.gx(r[0]), FX.gy(r[1]), r[2] * g, r[3] * g]; };
    /* 和紙左緣（畫面座標） */
    const PE = [[0, 1290], [150, 1250], [330, 1130], [450, 1000], [560, 930], [700, 985], [853, 1060]]; FX.edge = function (y) { y = (y + FX.E) / (H + FX.E) * H; let i = 1; while (i < PE.length - 1 && PE[i][0] < y) i++; const a = PE[i - 1], b = PE[i], k = Math.max(0, Math.min(1, (y - a[0]) / (b[0] - a[0]))); return FX.gx(a[1] + (b[1] - a[1]) * k); };

    /* ---------- 畫一層 ---------- */
    const cam = FX.cam = { x: 922, y: H / 2, z: 1, sx: 0, sy: 0 }; let cur = 0;
    const useM = () => { if (cur === 1) return; cur = 1; gl.useProgram(M.p); gl.bindBuffer(gl.ARRAY_BUFFER, quad); const a = M.a('p'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0); for (const k of [1, 2, 3]) if (k !== a) gl.disableVertexAttribArray(k); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, TX.noise); gl.uniform1i(M.u.n, 1); gl.uniform1i(M.u.t, 0); gl.activeTexture(gl.TEXTURE0); gl.uniform4f(M.u.C, cam.x, cam.y, cam.z, FX.W); gl.uniform1f(M.u.T, FX.t); gl.uniform2f(M.u.E, FX.E, 0); };
    const Z4 = [0, 0, 0, 0], EXT = { fuji: [1, 1, 1, 1], land: [1, 0, 1, 1], shrine: [1, 0, 0, 0], steps: [1, 0, 0, 1], maple: [1, 1, 0, 0], washi: [0, 1, 1, 1], ink_base: [0, 0, 1, 1], ink_side: [0, 0, 1, 0] };   /* 邊緣往外延伸（左上右下），視差移動時不露底 */
    FX.draw = function (n, o) { o = o || {}; const a = o.a === undefined ? 1 : o.a; if (a <= .002 || !(o.solid || TX[n])) return; useM(); const u = M.u, r = o.r || FX.rect(n), dp = o.dp || 0;
      gl.bindTexture(gl.TEXTURE_2D, o.solid ? white : TX[n]); { const x = EXT[n], P0 = 48; if (x) { gl.uniform4f(u.R, r[0] - x[0] * P0, r[1] - x[1] * P0, r[2] + (x[0] + x[2]) * P0, r[3] + (x[1] + x[3]) * P0); gl.uniform4f(u.xt, x[0] * P0 / r[2], x[1] * P0 / r[3], x[2] * P0 / r[2], x[3] * P0 / r[3]); } else { gl.uniform4f(u.R, r[0], r[1], r[2], r[3]); gl.uniform4f(u.xt, 0, 0, 0, 0); } } gl.uniform2f(u.O, o.ox === undefined ? r[0] + r[2] / 2 : o.ox, o.oy === undefined ? r[1] + r[3] / 2 : o.oy); gl.uniform2f(u.Z, (o.s || 1) * (o.zx === undefined ? 1 : o.zx), (o.s || 1) * (o.zy === undefined ? 1 : o.zy)); const an = o.rot || 0; gl.uniform2f(u.S, Math.cos(an), Math.sin(an));
      gl.uniform4f(u.U, (o.dx || 0) + FX.par.x * dp + cam.sx, (o.dy || 0) + FX.par.y * dp * .5 + cam.sy, 0, 0); gl.uniform1f(u.a, a); gl.uniform1f(u.sol, o.flat ? -1 : o.solid || 0); gl.uniform1f(u.ad, o.add ? 1 : 0); gl.uniform2f(u.sz, r[2], r[3]);
      gl.uniform4fv(u.uv, o.uv || [0, 0, 1, 1]); const v = o.rev; gl.uniform4fv(u.rm, v && v.r < 1 ? v.m : Z4); if (v) gl.uniform4f(u.rv, v.r, v.soft || .12, v.edge || 0, v.n === undefined ? .4 : v.n);
      const g = o.gr || {}; gl.uniform4f(u.gr, g.sat === undefined ? 1 : g.sat, g.bri === undefined ? 1 : g.bri, g.con || 1, g.ink || 0); if (o.flat) gl.uniform4f(u.tn, o.flat[0], o.flat[1], o.flat[2], 0); else gl.uniform4fv(u.tn, o.tn || g.tn || Z4); gl.uniform4fv(u.cr, g.cr || [0, 0, 0, 1]); gl.uniform3fv(u.wp, o.wp || [0, 0, 0]); gl.uniform2fv(u.sw, o.sw || [0, 0]); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };
    FX.lin = (r, ax, ay, bx, by, soft, edge, n) => { const dx = bx - ax, dy = by - ay, q = dx * dx + dy * dy; return { r, soft, edge, n, m: [1, dx / q, dy / q, -(ax * dx + ay * dy) / q] }; };
    FX.rad = (r, x, y, R, soft, edge, n) => ({ r, soft, edge, n, m: [2, x, y, R] }); FX.ang = (r, x, y, st, soft, edge, n) => ({ r, soft, edge, n, m: [3, x, y, st] });

    /* 以 (x,y) 為中心、角度 an 的斜線，往兩邊 R 的距離裂開 */
    FX.split = (r, x, y, an, R, soft, n) => { const nx = -Math.sin(an) / R, ny = Math.cos(an) / R; return { r, soft, n, m: [4, nx, ny, -(x * nx + y * ny)] }; };
    /* 人物 */
    FX.actor = function (k, x, y, t, o) { const A = D.A[k]; if (!A || !TX['c_' + k]) return; o = o || {}; const f = A.seq ? A.seq[Math.floor(t * 24) % A.seq.length] : Math.floor(t * 24) % 24, c = f % 6, w = (f / 6) | 0, e = .5 / 1500; FX.draw('c_' + k, Object.assign({ r: [x - A.ax, y - A.ay, A.w, A.h], ox: x, oy: y, uv: [c / 6 + e, w / 4 + e, 1 / 6 - 2 * e, 1 / 4 - 2 * e] }, o)); };

    /* ---------- 粒子 ---------- */
    let nP = 0; const FS2 = D.S; let fxw = 1024, fxh = 662;
    /* x,y,寬,高,角度,色,透明,模式（0 原色、0～1 漸變成墨、2 發光疊加） */
    FX.sp = function (k, x, y, w, h, rot, r, g, b, a, m) { if (nP >= PM || a <= .003) return; const s = FS2[k]; if (!s) return; const u0 = s[0] / fxw, v0 = s[1] / fxh, u1 = (s[0] + s[2]) / fxw, v1 = (s[1] + s[3]) / fxh, c = Math.cos(rot) / 2, q = Math.sin(rot) / 2, ax = w * c, ay = w * q, bx = -h * q, by = h * c; let i = nP++ * 54; x += cam.sx; y += cam.sy;
      const P = [[x - ax - bx, y - ay - by, u0, v0], [x + ax - bx, y + ay - by, u1, v0], [x - ax + bx, y - ay + by, u0, v1], [x + ax - bx, y + ay - by, u1, v0], [x - ax + bx, y - ay + by, u0, v1], [x + ax + bx, y + ay + by, u1, v1]]; for (const p of P) { parr[i++] = p[0]; parr[i++] = p[1]; parr[i++] = p[2]; parr[i++] = p[3]; parr[i++] = r; parr[i++] = g; parr[i++] = b; parr[i++] = a; parr[i++] = m; } };
    FX.asp = k => FS2[k][3] / FS2[k][2];
    FX.flush = function () { if (!nP || !TX.fx) { nP = 0; return; } cur = 2; gl.useProgram(Q.p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, TX.fx); gl.uniform1i(Q.u.t, 0); gl.uniform4f(Q.u.C, cam.x, cam.y, cam.z, FX.W); gl.uniform2f(Q.u.E, FX.E, 0); gl.bindBuffer(gl.ARRAY_BUFFER, pbuf); gl.bufferData(gl.ARRAY_BUFFER, parr.subarray(0, nP * 54), gl.DYNAMIC_DRAW);
      for (const [k, n, o] of [['p', 4, 0], ['c', 4, 16], ['m', 1, 32]]) { const a = Q.a(k); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, n, gl.FLOAT, false, 36, o); } gl.drawArrays(gl.TRIANGLES, 0, nP * 6); nP = 0; };

    FX.begin = function () { cur = 0; gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(.984, .910, .846, 1); gl.clear(gl.COLOR_BUFFER_BIT); };
    /* 直書對句：每個字一格（192px）。字型筆畫加粗 → 邊緣刷毛 → 飛白，做出毛筆的力道 */
    const CS = 160, hash = i => { const v = Math.sin(i * 91.7 + 3.1) * 43758.5; return v - Math.floor(v); }; let ND = null;
    FX.text = function (s, font, k, slot) { slot = 'txt' + (slot || 0); const key = s + font + (FONT.ok ? 1 : 0); if (TXC.has(key)) { if (TX[slot]) gl.deleteTexture(TX[slot]); TX[slot] = up(TXC.get(key)); return; } k = Object.assign({ bold: .045, rough: 5, dry: .7 }, k); const W = CS * 8, Hh = CS * 2, c = document.createElement('canvas'); c.width = W; c.height = Hh; const g = c.getContext('2d', { willReadFrequently: true }); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = g.strokeStyle = '#fff'; g.lineJoin = g.lineCap = 'round';
      [...s].forEach((h, i) => { g.save(); g.translate((i % 8 + .5) * CS, (((i / 8) | 0) + .5) * CS + 4); g.font = font.replace(/\d+px/, Math.round(CS * .76) + 'px'); g.lineWidth = CS * k.bold * (.75 + .6 * hash(i)); g.transform(1, -.045, -.05, 1.03, 0, 0); const put = q => { g.fillText(q, 0, 0); if (k.bold) g.strokeText(q, 0, 0); }, c2 = FONT.alt(h); if (c2.length === 1) put(c2); else [...c2].forEach((q, n) => { g.save(); g.translate((n ? .235 : -.235) * CS * .76, 0); g.scale(.56, 1); put(q); g.restore(); }); g.restore(); });
      if (FX.noiseImg && (k.rough || k.dry)) { if (!ND) { const q = document.createElement('canvas'); q.width = q.height = 256; const z = q.getContext('2d'); z.drawImage(FX.noiseImg, 0, 0); ND = z.getImageData(0, 0, 256, 256).data; } const N = (x, y, h) => ND[(((y & 255) << 8) + (x & 255)) * 4 + h] / 255, im = g.getImageData(0, 0, W, Hh), src = new Uint8ClampedArray(im.data), d = im.data;
        for (let y = 0; y < Hh; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 4, dx = Math.round((N(x * .5, y * .5, 1) - .5) * k.rough * 1.6 + (N(x * 1.3, y * 1.3, 1) - .5) * k.rough * .4), dy = Math.round((N(x * .5 + 90, y * .5 + 40, 1) - .5) * k.rough * 1.6), X = Math.max(0, Math.min(W - 1, x + dx)), Y = Math.max(0, Math.min(Hh - 1, y + dy)); let a = src[(Y * W + X) * 4 + 3] / 255;
          if (a > .02 && k.dry) { const cx = (x % CS) / CS, cy = (y % CS) / CS, id = ((y / CS) | 0) * 8 + ((x / CS) | 0), st = N(x * .16 + id * 37, (y + x * .22) * 2.3, 2) * .75 + N(x * .22, (y + x * .22) * 3.7 + id * 11, 2) * .25, w = Math.max(0, Math.min(1, (cx * .55 + cy * .75 - .52 + (hash(id + 5) - .5) * .5) * 1.9)) * k.dry, t = Math.max(0, Math.min(1, (st - (1.0 - w * .42)) / .16)); a *= 1 - t * .85; }
          if (k.dry) a *= .86 + .14 * Math.min(1, N(x * .4 + 11, y * .4, 0) * 1.6); d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = a * 255; } g.putImageData(im, 0, 0); }
      if (TXC.size > 7) TXC.delete(TXC.keys().next().value); TXC.set(key, c); if (TX[slot]) gl.deleteTexture(TX[slot]); TX[slot] = up(c); };
    FX.glyph = (i, x, y, s, o) => FX.draw('txt' + (FX.slot || 0), Object.assign({ r: [x - s / 2, y - s / 2, s, s], uv: [i % 8 / 8, ((i / 8) | 0) / 2, 1 / 8, 1 / 2] }, o)); FX.hash = hash;
    return FX;
  }

  /* ==================== 舞台 ==================== */
  function stage(F) { const FX = F;
    const cl = (v, a, b) => v < a ? a : v > b ? b : v, mix = (a, b, k) => a + (b - a) * k, R = (a, b) => a + Math.random() * (b - a), TAU = 6.2832;
    const E = { io: k => k * k * (3 - 2 * k), out: k => 1 - Math.pow(1 - k, 3), in: k => k * k * k, back: k => { const c = 1.9, q = k - 1; return 1 + (c + 1) * q * q * q + c * q * q; }, lin: k => k };
    const seg = (t, a, b, e) => (e || E.io)(cl((t - a) / (b - a), 0, 1));
    const INK = [.10, .09, .085], RED = [.72, .13, .09], GOLD = [1, .80, .42], PAPER = [.983, .910, .846];

    /* ---------- 物件清單 ---------- */
    const CH = ['01_shen', '02_yu', '03_zhi', '04_di'], ROW = i => ROWS(ST.items.length)[i];
    const MATE = { xue_turn: [430, 633, '小雪・回首'], xue_pray: [432, 632, '小雪・祈禱'], kuzuha_fan: [396, 635, '葛葉・搧扇'], kuzuha_fire: [436, 642, '葛葉・狐火'], shiro_sit: [420, 634, '白丸'] };
    const ST = FX.ST = { items: [], mT: 9, sp: 0, spT: 0, rn: 0, k: 0, ph: 'intro', t: 0, sel: 0, selT: 9, prev: 0, wx: 0, mate: 'xue_turn', gust: 0, gT: 2, lt: -9, speed: 1 };

    /* ---------- 粒子 ---------- */
    const P = []; const add = o => { if ((o.k === 'leaf' && !o.to || o.k === 'mote' || o.k === 'smoke' || o.k === 'snow') && Math.random() > amb()) return o; if (P.length < 1100) P.push(Object.assign({ t: 0, rot: 0, vr: 0, vx: 0, vy: 0, a: 1, g: 0, dr: 1 }, o)); return o; };
    const leaf = (x, y, z, o) => add(Object.assign({ k: 'leaf', i: 1 + (Math.random() * 4 | 0), x, y, z, s: R(20, 34) * z, vx: R(60, 130) * z, vy: R(26, 60) * z, rot: R(0, TAU), vr: R(-1.6, 1.6), fl: R(0, TAU), vf: R(2, 5), life: 14, ink: 0 }, o));
    const mote = (o) => add(Object.assign({ k: 'mote', i: 1 + (Math.random() * 4 | 0), x: R(0, F.W), y: R(200, 880), s: R(5, 13), vx: R(4, 16), vy: R(-26, -8), life: R(5, 10), tw: R(1.5, 4), ph: R(0, TAU) }, o));
    const snow = o => add(Object.assign({ k: 'snow', x: R(-60, F.W + 200), y: -F.E - 30, z: R(.55, 1.3), s: R(7, 17), vx: R(-80, -20), vy: R(90, 200), life: 12, tw: R(1, 2.4), ph: R(0, TAU) }, o));
    const splat = (x, y, n, sp, col, sz) => { for (let i = 0; i < n; i++) { const an = R(0, TAU), v = R(.15, 1) * sp; add({ k: 'dot', i: 'p0' + (Math.random() * 4 | 0), x, y, tx: x + Math.cos(an) * v, ty: y + Math.sin(an) * v * .8, s: R(5, 18) * (sz || 1) * (1.15 - v / sp * .6), rot: R(0, TAU), life: R(1.4, 3.2), col: col || INK, a: R(.5, .95) }); } };
    const spark = (x, y, n, sp, col) => { for (let i = 0; i < n; i++) { const an = R(0, TAU), v = R(.3, 1) * sp; add({ k: 'spark', x, y, vx: Math.cos(an) * v, vy: Math.sin(an) * v - 30, g: 150, dr: .965, s: R(4, 11), life: R(.5, 1.3), col: col || GOLD }); } };
    const smoke = (x, y, o) => add(Object.assign({ k: 'smoke', i: Math.random() < .6 ? 'smoke_d' : 'smoke_r', x, y, s: R(140, 260), vx: R(-14, -4), vy: R(-6, 4), rot: R(-.3, .3), life: R(5, 9), col: PAPER, a: .5, gr: .12 }, o));
    function step(dt) { const W = F.W, wind = ST.gust;
      for (let i = P.length - 1; i >= 0; i--) { const p = P[i]; p.t += dt; if (p.t > p.life || p.x > W + 260 || p.y > 1000) { P[i] = P[P.length - 1]; P.pop(); continue; }
        if (p.k === 'leaf') { p.fl += p.vf * dt; p.rot += p.vr * dt; const w = p.free ? 0 : wind; if (p.to) { const q = E.io(cl((p.t - p.d0) / p.dur, 0, 1)); if (p.t > p.d0) { const u = 1 - q; p.x = u * u * p.x0 + 2 * u * q * p.cx + q * q * p.to[0]; p.y = u * u * p.y0 + 2 * u * q * p.cy + q * q * p.to[1]; } p.ink = cl((q - .8) * 5, 0, 1); if (q >= 1) p.life = Math.min(p.life, p.t + .25), p.end = 1; }
          else { p.x += (p.vx * (1 + w * 2.2) + Math.sin(p.fl * .7) * 26) * dt; p.y += (p.vy + Math.cos(p.fl) * 20 - w * 26) * dt; if (p.turn) { const e = F.edge(p.y); p.ink = cl((p.x - e - 40) / 170, 0, 1); if (p.ink >= 1 && p.land === undefined) p.land = p.t + R(.3, 2.2); if (p.land !== undefined && p.t > p.land) { add({ k: 'print', i: p.i, x: p.x, y: p.y, s: p.s, rot: p.rot, fl: p.fl, life: R(2.2, 3.8), a: .7 }); p.life = 0; } } } }
        else if (p.k === 'dot') { const q = E.out(cl(p.t / .16, 0, 1)); p.x = mix(p.x, p.tx, q); p.y = mix(p.y, p.ty, q); }
        else { p.vy += p.g * dt; const d = Math.pow(p.dr, dt * 60); p.vx *= d; p.vy *= d; p.x += p.vx * dt * (p.k === 'mote' ? 1 + wind * 4 : 1); p.y += p.vy * dt; p.rot += p.vr * dt; if (p.gr) p.s *= 1 + p.gr * dt; } } }
    function drawP(z0, z1) { const par = F.par; for (const p of P) { const z = p.z || (p.k === 'smoke' ? .4 : .9); if (z < z0 || z >= z1) continue; const px = p.x + par.x * z * 26, py = p.y + par.y * z * 12, q = p.t / p.life, fd = Math.min(1, p.t * 4, (p.life - p.t) * (p.k === 'leaf' ? 4 : 1.6));
        if (p.k === 'leaf') { const c = Math.cos(p.fl), n = 'maple' + p.i, sh = .82 + .3 * Math.abs(c); const dry = ST.wx ? .62 : 0, q0 = [mix(sh, .36, dry), mix(sh, .25, dry), mix(sh, .15, dry)]; F.sp(n, px, py, p.s * (Math.abs(c) * .8 + .2), p.s, p.rot, mix(q0[0], INK[0], p.ink), mix(q0[1], INK[1], p.ink), mix(q0[2], INK[2], p.ink), fd * p.a, Math.max(p.ink * .98, dry * .8)); }
        else if (p.k === 'mote') { const pk = cl((F.edge(p.y) + 40 - px) / 110, 0, 1); if (pk > 0) F.sp('glow' + p.i, px, py, p.s * 2, p.s * 2, 0, 1, .84, .52, pk * fd * (.35 + .5 * Math.abs(Math.sin(p.t * p.tw + p.ph))), 2); }
        else if (p.k === 'snow') F.sp('soft', px + Math.sin(p.t * p.tw + p.ph) * 14, py, p.s * z * 1.5, p.s * z * 1.5, 0, 1, 1, 1, Math.min(1, p.t * 3) * .92, 1);
        else if (p.k === 'spark') F.sp('soft', px, py, p.s * 1.6, p.s * 1.6, 0, p.col[0], p.col[1], p.col[2], fd, p.col === RED ? 1 : 2);
        else if (p.k === 'print') F.sp('maple' + p.i, px, py, p.s * (Math.abs(Math.cos(p.fl)) * .7 + .3), p.s, p.rot, INK[0], INK[1], INK[2], Math.min(1, (p.life - p.t) / 1.6) * p.a * .75, .98);
        else if (p.k === 'smoke') F.sp(p.i, px, py, p.s, p.s * F.asp(p.i), p.rot, p.col[0], p.col[1], p.col[2], Math.sin(Math.PI * cl(q, 0, 1)) * p.a, 1);
        else if (p.k === 'dot') F.sp(p.i, px, py, p.s, p.s * F.asp(p.i), p.rot, p.col[0], p.col[1], p.col[2], fd * p.a, 1);
        else if (p.k === 'bloom') F.sp(p.i, px, py, p.s * (.6 + .5 * E.out(q)), p.s * F.asp(p.i) * (.6 + .5 * E.out(q)), p.rot, p.col[0], p.col[1], p.col[2], Math.sin(Math.PI * Math.pow(q, .6)) * p.a, 1);
        else if (p.k === 'ring') { const s = p.s * E.out(q); F.sp('soft', px, py, s, s, 0, p.col[0], p.col[1], p.col[2], (1 - q) * p.a, 2); } } }

    /* 對句每個字的位置：[x, y, 大小, 角度]——大小錯落、行氣左右擺，第一個字最大 */
    const cpos = (i, S) => { const g = F.gs, col = i < 7 ? 0 : 1, n = i % 7, h = F.hash(i + 1), sz = (n === 0 ? 108 : 82 + h * 15) * g; let y = 124 + col * 34; for (let q = 0; q < n; q++) y += q === 0 ? 99 : 90 + F.hash(col * 7 + q + 1) * 8; return [F.gx(1318) - col * 128 * g + (h - .5) * 16 * g + (S.cx || 0), F.gy(y), sz, (F.hash(i + 9) - .5) * .085]; };
    /* ---------- 每一格的預設狀態（＝最後定格的樣子） ---------- */
    function base() { const sx = F.gx(1529), sy = F.gy(166); return { sc: { ink: 0, cr: [0, sx, sy, 1700], sat: 1, bri: 1, con: 1, tn: [1, 1, 1, 0], rev: null, a: 1 }, cloud: { st: 'A', k: 1, wp: 26, v: 1 }, ray: 0, dawn: null, paper: { dx: 0, wp: 20, full: 0, sh: 0, a: 1 }, sun: { a: 1, s: 1, glow: 0 }, ui: { dx: 0, a: 1 },
      ch: CH.map(() => ({ a: 1, s: 1 })), gold: { a: 1 }, sweep: -1, swk: 0, seal: { a: 1, s: 1 }, mn: ST.items.map(() => ({ a: seg(ST.mT, 0, .3), dx: 0 })), br: { r: 1, a: 1, zy: 1 }, cu: null, act: { a: 1 }, cam: [1, 0, 0], shake: 0, sway: 1, post: null, coup: null }; }

    /* ---------- 畫 ---------- */
    const cloudOrder = ['cirrus', 'horizon', 'haze', 'far', 'saddle', 'silk', 'middle', 'roll', 'near'];
    function render(S) { const t = F.t, W = F.W, sc = S.sc, wx = ST.wx, g = F.gs; F.cam.z = S.cam[0] * 1.02; F.cam.x = W * .46 + S.cam[1]; F.cam.y = (853 - F.E) / 2 + 20 + S.cam[2]; const q = S.shake; F.cam.sx = q ? R(-q, q) : 0; F.cam.sy = q ? R(-q, q) : 0;
      let sat = sc.sat, bri = sc.bri, tn = sc.tn; if (wx) { sat *= wx === 2 ? .38 : .55; bri *= wx === 2 ? .66 : .86; if (!tn[3]) tn = [.62, .72, .88, wx === 2 ? .6 : .4]; } const fl = wx === 2 ? Math.max(0, 1 - (t - ST.lt) * 3) * (Math.sin((t - ST.lt) * 60) > -.3 ? 1 : .2) : 0; bri += fl * .7;
      const gr = { sat, bri, con: sc.con, ink: sc.ink, cr: sc.cr, tn }; F.begin();
      const L = (n, o) => F.draw(n, Object.assign({ gr, rev: sc.rev, a: sc.a }, o));
      L('fuji', { dp: 3 });
      const disc = () => { const d = S.dawn; if (d.behind) { F.sp('soft', d.x, 250, 2300, 760, 0, 1, .42, .20, .55 * d.k, 2); F.sp('soft', d.x, d.y + 20, 980, 620, 0, 1, .55, .30, .55 * d.k, 2); } F.sp('soft', d.x, d.y, d.R * 4.4, d.R * 4.4, 0, d.c[0], d.c[1], d.c[2], .7 * d.k, 2); F.flush(); F.draw('sun', { r: [d.x - d.R * 1.06, d.y - d.R, d.R * 2.12, d.R * 2], gr: { sat: .9, bri: 1 + d.hot, con: 1 }, a: d.a }); };
      if (S.dawn && wx) { S.dawn.k *= .35; S.dawn.star = 0; S.dawn.hot = 0; }   /* 陰天、暴雨：日出收斂 */
      if (S.dawn && S.dawn.behind) { disc(); L('land', { dp: 3 }); }
      ST.ct = (ST.ct || 0) + ST.dt * S.cloud.v; const cs = D.C[wx ? 'B' : S.cloud.st], cf = S.cloud.from && !wx ? D.C[S.cloud.from] : null, cm = S.cloud.mix || 0; for (const n of cloudOrder) { let c = cs[n]; if (!c) continue; if (cf && cf[n]) c = c.map((v, i) => i === 4 ? v : mix(v, cf[n][i], cm)); const th = TAU * ST.ct / 13 + c[3] / 57.3; L(n, { a: Math.min(1, c[0] * S.cloud.k * (wx ? 1.6 : 1)), dx: c[1] * 1.5 * Math.sin(th), dy: c[2] * Math.cos(2 * th), wp: [S.cloud.wp, 1 / 420, .022], dp: n === 'near' || n === 'roll' ? 12 : 7 }); }
      if (S.ray > 0 && !wx) for (let i = 0; i < 2; i++) L('rays', { a: S.ray * (.55 + .3 * Math.sin(t * .5 + i * 2.4)), add: 1, dx: -40 + i * 210 + Math.sin(t * .13 + i) * 22, dy: -F.E - 24, s: (1.15 + i * .5) * (1 + F.E / 700), oy: 0, ox: 18 });   /* 光從畫面最上緣照下來，不會露出圖的平切邊 */
      if (S.dawn && S.dawn.star > 0) { const d = S.dawn, s = 780 * d.star; const yy0 = Math.min(d.y - 4, 121); F.sp('star', d.x, yy0, s, s, t * .06, 1, .86, .6, Math.min(1, d.star * 1.2), 2); F.sp('star', d.x, yy0, s * .55, s * .55, -t * .09 + .4, 1, .95, .8, Math.min(1, d.star * 1.2), 2); F.flush(); }
      drawP(0, .3); F.flush();
      /* 和紙 */
      const p = S.paper; if (p.sh > 0) for (const s of [38, 20]) F.draw('washi', { a: p.sh * .22, dx: p.dx - s, dy: s * .35, flat: [.05, .04, .06], wp: [p.wp, 1 / 300, .03] });
      if (p.a > 0) { F.draw('washi', { a: p.a, dx: p.dx, wp: [p.wp * (1 + ST.gust), 1 / 300, .03], dp: -5, rev: p.rev }); if (p.dx < -1) { const h = 893 + F.E; F.draw('paper', { a: p.a, r: [W + p.dx - 210, -F.E - 20, Math.max(1840, 290 - p.dx), h], uv: [0, 0, 1, Math.min(1, h / 1300)], dp: -5, rev: p.rev }); } const pk = p.ik ? p.a : p.a * (1 - cl(-p.dx / 160, 0, 1)), idx = p.ik ? 0 : p.dx; F.draw('ink_base', { a: pk, dx: idx, dp: -5, rev: p.rev, wp: [10, 1 / 260, .02] }); F.draw('ink_side', { a: pk, dx: idx, dp: -5, rev: p.rev }); }
      if (S.dawn && !S.dawn.behind) disc();
      drawP(.3, .5); F.flush();
      /* 近景：石階、鳥居、神社、人物、楓枝 */
      const cs2 = D.C[S.cloud.st], near = (n, o) => { if (S.nrev) o.rev = S.nrev; L(n, o); };
      near('steps', { dp: 13 }); near('torii', { dp: 15 }); near('shrine', { dp: 17 });
      for (const n of ['foot', 'drift', 'wisp']) { const c = cs2[n], th = TAU * t / 11 + c[3] / 57.3; L(n, { a: Math.min(.8, c[0] * S.cloud.k) * (S.nrev ? S.nrev.r : 1), dx: c[1] * Math.sin(th), dy: c[2] * Math.cos(2 * th), wp: [18, 1 / 300, .03], dp: 14 }); }
      { const m = MATE[ST.mate], A = S.act, ax = F.par.x * 16, ay = F.par.y * 8; if (A.a > .01) { const sh = (S.nrev ? S.nrev.r : 1) * .34 * A.a * (sc.rev ? cl(sc.rev.r * 2 - .5, 0, 1) : 1); for (const [x, y, w] of [[m[0], m[1], 120], [596, 645, 128]]) F.sp('soft', x + ax, y + ay - 2, w, 20, 0, .06, .05, .05, sh, 1); F.flush();
          const one = (k, x, y, T0) => F.actor(k, x, y, T0, { dp: 16, gr, rev: S.nrev || sc.rev, a: A.a });
          one(ST.mate, m[0], m[1], t); one('soma', 596, 645, t); } }
      { const a = (Math.sin(t * 1.1) * .010 + Math.sin(t * 2.7) * .004 * (1 + ST.gust * 3) + ST.gust * .02) * S.sway; near('maple', { dp: 17, rot: a, ox: -20, oy: -20 - F.E, wp: [5 + ST.gust * 9, 1 / 120, .12] }); }
      drawP(.5, .85); F.flush();
      /* 朱日、題字、花印 */
      const u = S.ui, sx = F.gx(1529) + u.dx, sy = F.gy(166); if (S.sun.glow > 0) { F.sp('soft', sx, sy, 620 * g, 620 * g, 0, 1, .42, .22, S.sun.glow, 2); F.flush(); }
      if (S.sun.a > 0) F.draw('sun', { a: S.sun.a * u.a, s: S.sun.s, rev: S.sun.rev, dx: u.dx, dp: 9 });
      const sw = S.swk > 0 ? [F.gx(1300) + (F.gx(1980) - F.gx(1300)) * S.sweep, S.swk] : null;
      S.ch.forEach((c, i) => { if (c.a > 0) F.draw(CH[i], { a: c.a * u.a, s: c.s, rev: c.rev, dx: u.dx + (c.dx || 0), dy: c.dy || 0, dp: 12, sw }); });
      if (S.gold.a > 0) F.draw('gold_spray', { a: S.gold.a * u.a, rev: S.gold.rev, dx: u.dx, dp: 14, sw });
      if (S.seal.a > 0) F.draw('seal', { a: S.seal.a * u.a, s: S.seal.s, rot: S.seal.rot || 0, dx: u.dx, dp: 12 });
      /* 選單 */
      const yy = i => F.gy(ROW(i) || 518), b = S.br, k = cl(ST.selT / .34, 0, 1), rb = F.rect('brush'), by = yy(ST.sel) - rb[3] / 2, bx0 = rb[0], bx1 = rb[0] + rb[2];
      if (b.a > 0 && ST.selT < .2 && b.r >= 1) F.draw('brush', { r: [rb[0], yy(ST.prev) - rb[3] / 2, rb[2], rb[3]], a: b.a, dx: u.dx, dp: 12, rev: F.lin(1 - ST.selT / .2, bx1, 0, bx0, 0, .2, 0, .3) });
      if (b.a > 0) F.draw('brush', { r: [rb[0], by, rb[2], rb[3]], a: b.a, dx: u.dx, dp: 12, zy: b.zy, rev: F.lin(Math.min(b.r, E.out(k)), bx0, 0, bx1, 0, .16, 0, .3), sw });
      ST.items.forEach((it, i) => { const m = S.mn[i], n = it.im; if (!m || m.a <= 0 || !n) return; const on = i === ST.sel ? cl(k * 1.4, 0, 1) * Math.min(1, b.r * 1.3) * b.a : 0;
        F.draw(n, { r: itemR(i), a: m.a, dx: u.dx + m.dx, dy: m.dy || 0, dp: 12, s: 1 + on * .035, zy: m.zy, rev: m.rev, flat: [mix(.09, 1, on), mix(.085, .95, on), mix(.08, .84, on)] }); });
      { const c = S.cu || { a: b.a * Math.min(1, b.r * 2) }, r = F.rect('cursor'), y = mix(yy(ST.prev), yy(ST.sel), E.out(k)), hop = Math.sin(Math.PI * k) * 46; const cx = c.x === undefined ? r[0] + r[2] / 2 - hop + Math.sin(t * 1.7) * 3 : c.x, cy = c.y === undefined ? y + Math.sin(t * 2.1) * 2 : c.y; if (c.a > 0) F.draw('cursor', { r: [cx - r[2] / 2, cy - r[3] / 2, r[2], r[3]], a: c.a, dx: u.dx, dp: 13, s: c.s || 1, rot: (c.rot || 0) + Math.sin(t * 1.3) * .12 + k * TAU * (k < 1 ? 1 : 0), zx: k < 1 ? Math.cos(k * TAU) : 1 }); }
      /* 對句 */
      if (S.coup) S.coup.forEach((c, i) => { if (c.r <= 0) return; const p = cpos(i, S), k = c.r, hit = E.out(Math.min(1, k * 1.8)); F.glyph(i, p[0], p[1], p[2] * (1.34 - .34 * hit), { a: Math.min(1, k * 3), rot: p[3], flat: S.cc || [.075, .068, .062], rev: F.lin(Math.min(1, k * 1.25), p[0] - p[2] * .42, p[1] - p[2] * .5, p[0] + p[2] * .3, p[1] + p[2] * .5, .16, 0, .5) }); if (k > .42 && !ST.fl['w' + i]) { ST.fl['w' + i] = 1; const big = F.hash(i + 2), sf = ST.k >= 2 ? .35 : S.hard ? 1.6 : 1; splat(p[0] + (big - .5) * 40, p[1] + 26, (3 + big * 5) * sf | 0, (40 + big * 70) * Math.max(.6, sf), INK, .45 + big * .45); } });
      drawP(.85, 9); if (ST.rn) rain(); F.flush();
      if (fl > 0) F.draw('', { solid: 2, r: [0, -F.E, W, 853 + F.E], a: fl * .22, tn: [.8, .86, 1, 0] });
      if (S.slash > 0) { const k = S.slash, w = Math.hypot(W, 853 + F.E) * 1.25; F.sp('soft', W * .5, (853 - F.E) * .5, w, 15 * k, S.san, 1, .97, .9, k, 1); F.sp('soft', W * .5, (853 - F.E) * .5, w * .8, 46 * k, S.san, 1, .8, .55, k * .8, 2); F.sp('soft', W * .5, (853 - F.E) * .5, w * 1.1, 130 * k, S.san, 1, .30, .14, k * .55, 2); F.flush(); }
      for (const o of [].concat(S.post || [])) if (o) F.draw('', { solid: o.pap ? 1 : 2, r: [-40, -40 - F.E, W + 80, 933 + F.E], a: o.a === undefined ? 1 : o.a, tn: [...o.c, 0], rev: o.rev }); }
    const RN = []; function rain() { while (RN.length < ST.rn) RN.push([R(0, 2100), R(-F.E, 853), R(.5, 1.2)]); RN.length = ST.rn; for (const r of RN) { r[1] += 1150 * r[2] * ST.dt; r[0] -= 190 * r[2] * ST.dt; if (r[1] > 860) { r[1] = -40 - F.E; r[0] = R(0, F.W + 260); } const e = F.edge(r[1]), k = cl((e + 60 - r[0]) / 120, 0, 1); if (k > 0) F.sp('rain', r[0], r[1], 3.6 * r[2], 74 * r[2], .165, .9, .94, 1, .62 * r[2] * k, 1); } }

    /* ---------- 共用零件 ---------- */
    const itemR = i => { const n = ST.items[i].im, r = D.L[n] || D.L.restart, w = r[2] * F.gs, h = r[3] * F.gs; return [F.gx(r[0]), F.gy(ROW(i)) - h / 2, w, h]; };
    const chars = (S, t, t0, gap, dur, edge) => S.ch.forEach((c, i) => { const k = seg(t, t0 + gap * i, t0 + gap * i + dur, E.lin), r = F.rect(CH[i]); if (k < 1) { c.rev = F.lin(E.io(k), r[0] + r[2] * .1, r[1] - 10, r[0] + r[2] * .55, r[1] + r[3], .22, edge || 0, .5); c.s = 1.07 - .07 * E.out(k); c.a = k > 0 ? 1 : 0; } });
    const once = (S, key, t, at, f) => { if (t >= at && !ST.fl[key]) { ST.fl[key] = 1; f(); } };
    const mid = n => { const r = F.rect(n); return [r[0] + r[2] / 2, r[1] + r[3] / 2]; };
    const stamp = (S, t, at) => { const k = seg(t, at, at + .15, E.in); S.seal.a = k > 0 ? Math.min(1, k * 1.5) : 0; S.seal.s = 2.1 - 1.1 * k; S.shake = t > at + .14 && t < at + .34 ? 3.2 * (1 - (t - at - .14) / .2) : 0; once(S, 'seal', t, at + .14, () => { const c = mid('seal'); c[0] += S.ui.dx; spark(c[0], c[1], 16, 170, RED); splat(c[0], c[1], 7, 46, RED, .6); }); };
    const menuIn = (S, t, at) => { S.br.r = seg(t, at, at + .5, E.out); S.mn.forEach((m, i) => { const k = seg(t, at + .1 + i * .12, at + .6 + i * .12, E.lin), r = itemR(i); m.a = k > 0 ? 1 : 0; m.rev = F.lin(k, r[0], 0, r[0] + r[2], r[3], .3, 0, .4); }); const k = seg(t, at - .1, at + .7, E.lin), c = mid('cursor'), q = E.io(k), u = 1 - q; if (k < 1) S.cu = { a: k > 0 ? 1 : 0, x: u * u * 520 + 2 * u * q * 900 + q * q * c[0], y: u * u * 60 + 2 * u * q * 560 + q * q * F.gy(ROW(ST.sel) || 518), rot: u * 9, s: 1 + u * .5 }; };
    const couplet = (S, t, at, gap, dur) => { S.coup = Array.from({ length: 14 }, (_, i) => ({ r: seg(t, at + gap * i + (i > 6 ? .18 : 0), at + gap * i + (i > 6 ? .18 : 0) + dur, E.lin) })); };
    const menuOut = (S, t, a, b) => { const k = 1 - seg(t, a, b, E.lin); S.br.a = k; S.mn.forEach((m, i) => { const r = itemR(i); m.rev = F.lin(k, r[0] + r[2], 0, r[0], r[3], .3, 0, .4); m.a = k > 0 ? 1 : 0; }); S.cu = { a: k }; };
    const spread = (S, t) => { S.paper.ik = 1; S.paper.dx = -230 * Math.max(ST.sp, seg(t, 0, .9, E.out)); };   /* 寫對句時和紙往左鋪開，把字托住 */
    const every = (key, s, f) => { ST.ev[key] = (ST.ev[key] || 0) + ST.dt; if (ST.ev[key] > s) { ST.ev[key] = 0; f(); } };
    const mistEdge = (n, a) => every('mist', n, () => { const y = R(120 - F.E, 800); smoke(F.edge(y) + R(20, 110), y, { a, s: R(160, 320), vx: R(-22, -8) }); });

    /* ==================== 開場：赤富士曙光——太陽從山頂升起，飛到和紙上變成朱日，題字、蓋印、選單 ==================== */
    function intro(S, t) { const l = seg(t, .9, 4.0), pk = 862 + F.bg; S.sc.bri = mix(.26, 1, l); S.sc.sat = mix(.6, 1, l); S.sc.tn = [mix(.42, 1, l), mix(.55, 1, l), 1, .85 * (1 - l)]; S.sc.con = 1; S.cam = [mix(1.2, 1, seg(t, 0, 4.4)), 0, mix(-110, 0, seg(t, 0, 4.4))]; S.cloud = { st: 'C', k: mix(1.7, 1, l), wp: 34, v: 1.6 }; S.ray = .42 * seg(t, 2.2, 3.6);
        S.paper.dx = mix(1150, 0, seg(t, 3.0, 4.4, E.out)); S.ui.dx = 0;
        const up = seg(t, .6, 2.9, E.io), fly = seg(t, 3.05, 4.3), y0 = mix(236, 78, up), x0 = pk + 6, sx = F.gx(1529), sy = F.gy(166), u = 1 - fly, x = u * u * x0 + 2 * u * fly * (x0 + 330) + fly * fly * sx, y = u * u * y0 + 2 * u * fly * 20 + fly * fly * sy, Rr = mix(46, 121 * F.gs, fly);
        if (t < 4.34) S.dawn = { x, y, R: Rr, k: seg(t, .5, 1.5) * (1 - fly * .8), c: [1, mix(.35, .72, up), mix(.16, .42, up)], hot: mix(.42, 0, fly), a: seg(t, .5, .8), behind: fly < .06, star: Math.sin(Math.PI * cl((t - 1.7) / 1.4, 0, 1)) }; else once(S, 'land', t, 4.34, () => { spark(sx, sy, 46, 520, GOLD); add({ k: 'ring', x: sx, y: sy, s: 900, life: .8, col: [1, .55, .3], a: .7 }); }); S.sun.a = t >= 4.34 ? 1 : 0; S.sun.glow = t >= 4.34 ? .35 * (1 - seg(t, 4.34, 5.4)) + .1 : 0;
        chars(S, t, 4.45, .2, .5, 0); S.swk = .9 * Math.sin(Math.PI * cl((t - 5.1) / 1.0, 0, 1)); S.sweep = seg(t, 5.1, 6.1, E.lin); S.gold.a = seg(t, 5.0, 5.5); stamp(S, t, 5.35); menuIn(S, t, 5.4); every('m', .06, () => { if (t > 1.8) mote({ x: R(0, F.W * .62) }); }); }
    /* ==================== 待機：風起楓落——陣風、楓葉飛過紙邊變成墨印；剛開場完，斜光和雲海慢慢退掉 ==================== */
    function breeze(S, t) { S.cloud = { st: 'B', k: .9, wp: 30, v: 1.2 }; ST.gT -= ST.dt; if (ST.gT < 0) { ST.gT = 6.5; ST.gA = 2.6; } if (ST.gA > 0) { ST.gA -= ST.dt; ST.gust = Math.sin(Math.PI * cl(1 - ST.gA / 2.6, 0, 1)) * 1.5; } else ST.gust *= .97; const g = ST.gust; every('lf', g > .3 ? .07 : .42, () => { leaf(R(-40, 380), R(-30, 190) - F.E, R(.6, 1.15), { turn: 1 }); if (g > .3) leaf(R(-160, 0), R(-F.E, 800), Math.random() < .12 ? R(2, 3) : R(.8, 1.6), { turn: 1, vx: R(160, 300) }); }); every('m', .7, () => mote()); mistEdge(1.2, .4); }
    function idle(S, t) { breeze(S, t); const k = ST.warm ? 1 - seg(t, 0, 3.2) : 0; if (k > 0) { S.cloud.from = 'C'; S.cloud.mix = k; S.ray = .42 * k; S.sun.glow = .12 * k; } S.paper.ik = 1; if (ST.sp > .002) S.paper.dx = -230 * ST.sp; }
    function pick(x, y) { for (let i = 0; i < 9; i++) leaf(x - 170 * F.gs + R(-20, 20), y + R(-14, 14), R(.6, 1), { vx: R(60, 260), vy: R(-120, 60), turn: 1, life: 5 }); }
    /* ==================== 四個入口的轉場 ==================== */
    /* 天下爭霸：字一個一個重重落下、畫面跟著震，天色轉成戰火紅，最後一刀劈開畫面 */
    const X1 = { goT: 3.9, go(S, t) { idle(S, t); const an = -.30, k = seg(t, .1, 1.8); spread(S, t); menuOut(S, t, 0, .22); S.sc.tn = [1, mix(1, .56, k), mix(1, .44, k), .92 * k]; S.sc.bri = 1 - .16 * k; S.sun.glow = .15 + .5 * k; ST.gust = Math.max(ST.gust, 1.6 * k); couplet(S, t, .32, .115, .2); S.hard = 1;
        let q = 9; for (let i = 0; i < 14; i++) { const at = .32 + .115 * i + (i > 6 ? .18 : 0) + .07; if (t > at) q = t - at; } S.shake = q < .12 ? 5.5 * (1 - q / .12) : 0; every('em', .05, () => { if (t < 2.7) add({ k: 'spark', x: R(0, F.W * .7), y: R(500, 880), vx: R(20, 120), vy: R(-210, -90), g: -20, dr: .995, s: R(4, 9), life: R(.8, 1.8), col: [1, .45, .16] }); });
        S.san = an; const c = seg(t, 2.62, 2.74, E.lin); S.slash = t > 2.62 ? c * (1 - seg(t, 2.86, 3.15)) : 0; if (t > 2.62 && t < 2.8) S.shake = 9; once(S, 'cut', t, 2.66, () => { for (let i = 0; i < 40; i++) { const u = R(-900, 900); spark(F.W * .5 + Math.cos(an) * u, (853 - F.E) * .5 + Math.sin(an) * u, 1, 420, [1, .6, .3]); } });
        if (t > 2.84) S.post = [{ c: [.035, .022, .022], rev: F.split(seg(t, 2.84, 3.5, E.in), F.W * .5, (853 - F.E) * .5, an, 900 + F.E, .05, .05) }]; } };
    /* 旅程回憶：和紙整張鋪開，像翻開一本書；結束在紙上，直接接回憶頁的和紙底 */
    const X2 = { goT: 4.3, go(S, t) { idle(S, t); menuOut(S, t, 0, .3); const s = seg(t, .15, 1.45), full = -(F.gx(1290) + 260); S.paper.dx = mix(0, full, s); S.paper.sh = 1 - seg(t, 1.2, 1.5); S.paper.ik = 0; S.ui.dx = mix(0, F.W * .335 - F.gx(1600) + 120, s); S.nrev = F.lin(1 - s, -160, 0, F.W * .78, 0, .16, 0, .1); S.ray *= 1 - s; couplet(S, t, 1.35, .13, .42); S.cx = F.W * .69 - F.gx(1270); S.post = [{ c: PAPER, pap: 1, a: seg(t, 3.75, 4.3) }]; } };
    /* 從頭開始：下雪，顏色慢慢退掉，最後一片白 */
    const X3 = { goT: 4.75, go(S, t) { idle(S, t); const k = seg(t, .1, 2.2); spread(S, t); menuOut(S, t, 0, .3); S.sc.sat = mix(1, .16, k); S.sc.bri = mix(1, 1.06, k); S.sc.tn = [mix(1, .84, k), mix(1, .93, k), 1, .7 * k]; S.ray *= 1 - k; ST.gust *= .9; once(S, 'sn0', t, .05, () => { for (let i = 0; i < 190; i++) snow({ x: R(-60, F.W + 120), y: R(-F.E - 40, 760), t: 0 }); }); every('sn', .012, () => { snow(); snow(); if (Math.random() < .4) snow({ s: R(16, 30), z: 1.5 }); }); couplet(S, t, .5, .15, .4); S.sun.a = 1 - .35 * k; S.post = [{ c: [.955, .965, .975], a: seg(t, 3.1, 4.05) }, { c: [.05, .045, .045], a: seg(t, 4.25, 4.75) }]; } };

    /* 繼續旅程：和紙鋪開，題字移到左邊、寫出對句，淡黑進遊戲 */
    const X0 = { goT: 4.5, go(S, t) { X2.go(S, t); S.post = [{ c: [.05, .045, .04], a: seg(t, 3.8, 4.5) }]; } };
    /* 從回憶頁回來：和紙往右收回去，山景露出來 */
    function back(S, t) { idle(S, 9); const s = 1 - seg(t, .1, 1.3), full = -(F.gx(1290) + 260); S.paper.dx = mix(0, full, s); S.paper.ik = 0; S.ui.dx = mix(0, F.W * .335 - F.gx(1600) + 120, s); S.nrev = F.lin(1 - s, -160, 0, F.W * .78, 0, .16, 0, .1); if (s <= 0) S.nrev = null; menuIn(S, t, 1.0); S.post = t < .5 ? [{ c: PAPER, pap: 1, a: 1 - seg(t, 0, .5) }] : null; }
    const XS = [X0, X1, X2, X3], INTRO = 6.85, BACK = 1.95;
    ST.play = (ph, t0) => { ST.ph = ph; ST.t = t0 || 0; ST.fl = {}; ST.ev = {}; if (ph === 'intro') { P.length = 0; ST.selT = 9; ST.gust = 0; ST.gT = 1.5; ST.gA = 0; F.par.tx = F.par.ty = F.par.x = F.par.y = 0; } };
    ST.pick = i => { ST.prev = ST.sel; ST.sel = i; ST.selT = 0; const r = F.rect('brush'); pick(r[0] + r[2] / 2, F.gy(ROW(i))); };
    ST.go = k => { ST.k = k; F.slot = k; ST.play('go'); };
    ST.goT = () => XS[ST.k].goT; ST.done = () => ST.ph === 'go' && ST.t >= XS[ST.k].goT; ST.skip = () => { ST.t = Math.max(ST.t, XS[ST.k].goT - (ST.k === 1 ? 1.06 : .72)); };
    ST.tick = dt => { dt = Math.min(.05, dt) * (ST.ph === 'go' ? ST.speed : 1); ST.dt = dt; F.t += dt; ST.t += dt; ST.selT += dt; ST.mT += dt; ST.sp += (ST.spT - ST.sp) * Math.min(1, dt * 7); if (Math.abs(ST.spT - ST.sp) < .002) ST.sp = ST.spT; const S = base();
      F.par.tx = Math.sin(F.t * .21) * .5; F.par.ty = Math.sin(F.t * .17) * .4; F.par.x += (F.par.tx - F.par.x) * Math.min(1, dt * 4); F.par.y += (F.par.ty - F.par.y) * Math.min(1, dt * 4);
      if (ST.wx === 2 && F.t - ST.lt > 5 + Math.random() * 400) ST.lt = F.t; if (ST.ph === 'intro' && ST.t >= INTRO) { ST.warm = 1; ST.play('idle'); } if (ST.ph === 'back' && ST.t >= BACK) { ST.warm = 0; ST.play('idle'); }
      if (ST.ph === 'intro') intro(S, ST.t); else if (ST.ph === 'go') XS[ST.k].go(S, Math.min(ST.t, XS[ST.k].goT)); else if (ST.ph === 'back') back(S, ST.t); else idle(S, ST.t); step(dt); render(S); };
    ST.play('intro');
  }

  /* ==================== 掛上、每格、拆掉 ==================== */
  const KEY = { 繼續旅程: 'continue', 開始旅程: 'start', 天下爭霸: 'conquest', 旅程回憶: 'journey', 從頭開始: 'restart' };
  let ITEMS = [], SEL = 0;
  function size() { const w = innerWidth, h = innerHeight, k = Math.min(G.DPR || 1, 1844 / w, 2.5) * Q, a = Math.round(w * k), b = Math.round(h * k); if (cv.width !== a || cv.height !== b) { cv.width = a; cv.height = b; } Z.fit(w, h); }
  const write = k => { if (FX) FX.text(poem(k), FONT.css, { bold: FONT.ok ? .05 : .03 }, k); };
  function mount() { if (FX || tries > 3) return; cv = document.createElement('canvas'); cv.id = 'hmcv'; cv.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;display:block;pointer-events:none;background:#FBE8D8'; cv0.parentNode.insertBefore(cv, cv0); cv0.style.background = 'transparent';
    try { FX = engine(cv); } catch (e) { console.warn('home', e); FX = null; } if (!FX) { TT.bad = 1; cv.remove(); cv = null; cv0.style.background = ''; return; }
    const me = FX; stage(me); cv.addEventListener('webglcontextlost', e => { e.preventDefault(); if (FX === me) { TT.leave(); tries++; } }); size(); me.ST.items = ITEMS; me.ST.sel = me.ST.prev = SEL; me.ST.mate = pickMate();
    Promise.all(BASE.concat('c_' + MT).map(n => me.load(n))).then(() => { if (me.dead) return; [0, 1, 2, 3].forEach(write); if (!FONT.ok) FONT.load().then(() => { if (!me.dead && me.ST.ph !== 'go' && FONT.ok) [0, 1, 2, 3].forEach(write); }); me.ready = 1; last = 0; me.ST.play('intro', seen ? 2.9 : 0); seen = 1; }, e => { console.warn(e); TT.bad = 1; TT.leave(); }); }
  TT.leave = function () { TT.goT = 0; TT.goFn = null; CONF = null; if (!FX) return; const me = FX; FX = null; me.dead = 1; try { const x = me.gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); } catch (e) {} cv.width = cv.height = 1; cv.remove(); cv = null; const g = document.getElementById('glcv'); cv0.style.background = g && g.style.visibility === 'visible' ? 'transparent' : ''; };
  TT.live = () => !!FX; TT.ok = () => !TT.bad; TT.st = () => FX && FX.ST;
  /* 開機時先下載（跟其他素材一起等；字型另外等，不擋） */
  TT.load = () => { FONT.load(); return Promise.all(BASE.map(pic)).catch(e => { console.warn(e); TT.bad = 1; }); };
  TT.frame = function (still) { if (TT.bad) return false; mount(); if (!FX) return false; cv0.style.background = 'transparent'; ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv0.width, cv0.height); ctx.restore(); if (!FX.ready) { last = 0; return true; }
    const S = FX.ST, t = now(), dt = last ? t - last : .016; last = t; if (still) return true; size(); const w = TT.wx(); S.wx = w >= 2 ? 2 : w ? 1 : 0; S.rn = w >= 2 ? 170 : w === 1.5 ? 50 : 0; S.spT = CONF ? 1 : 0;
    try { S.tick(dt); } catch (e) { console.warn('home', e); TT.bad = 1; TT.leave(); return false; }
    /* 跑不動就降解析度（最低 0.55 倍） */
    slow = dt > .2 ? slow : slow * .97 + (dt > .027 ? .03 : 0); if (slow > .6 && Q > .55) { Q *= .82; slow = 0; }
    if (TT.goFn && S.done()) { const f = TT.goFn; TT.goT = 0; TT.goFn = null; f(); } return true; };
  /* 選單：給 09 的按鈕清單，回傳每顆的範圍；換選項時筆刷跟過去 */
  TT.menu = function (L) { Z.fit(innerWidth, innerHeight); const it = L.map(b => ({ n: b.n, im: KEY[b.n] || null })), same = it.length === ITEMS.length && it.every((q, i) => q.n === ITEMS[i].n), i = Math.max(0, L.findIndex(b => b.sel)), S = FX && FX.ST;
    if (!same) { ITEMS = it; if (S) { S.items = it; S.mT = 0; S.prev = S.sel = i; S.selT = 9; } } else if (S && i !== S.sel) { if (S.ph === 'idle') S.pick(i); else { S.prev = S.sel = i; S.selT = 9; } } SEL = i;
    const Y = ROWS(L.length), r = D.L.brush, w = r[2] * Z.gs * Z.k(), h = 86 * Z.gs * Z.k(), x = Z.X(Z.gx(r[0])); return L.map((b, n) => Object.assign({}, b, { x, y: Z.Y(Z.gy(Y[n])) - h / 2, w, h })); };
  TT.conf = c => { CONF = c || null; };
  /* 確認框的字：直接寫在和紙上 */
  TT.confText = function (c, B) { const S = FX && FX.ST; if (!S) return; const k = Z.k() / .48, a = Math.max(0, Math.min(1, (S.sp - .25) / .6)); if (S.ph !== 'idle' || a <= 0) return; const F = '"Yuji Boku",' + G.FONT_S, cx = B[0].x + B[0].w / 2, y = v => Z.Y(Z.gy(v)); ctx.save(); ctx.globalAlpha = a;
    G.txt('從頭開始？', cx, y(236), 25 * k, '#231c18', 'center', F, FONT.ok ? 400 : 900); G.txt('目前：' + (c.c > 12 ? '全章完成' : '第 ' + c.c + ' 章') + '・Lv ' + c.lv + (c.pk ? '・巔峰 ' + c.pk : ''), cx, y(322), 14 * k, '#9a2a1a', 'center', G.FONT_S, 900);
    G.txt('舊進度會先備份一份，', cx, y(392), 12.5 * k, '#54453a', 'center', G.FONT_S, 700); G.txt('但新旅程會覆寫目前存檔。', cx, y(440), 12.5 * k, '#54453a', 'center', G.FONT_S, 700);
    B.forEach((b, i) => { const on = i === S.sel ? Math.min(1, S.selT / .24) : 0, m = (p, q) => Math.round(p + (q - p) * on); G.txt(b.n, cx, b.y + b.h / 2, 18 * k, `rgb(${m(35, 255)},${m(28, 243)},${m(24, 214)})`, 'center', F, FONT.ok ? 400 : 900); }); ctx.restore(); };
  /* 進入：k 0 旅程、1 天下爭霸、2 旅程回憶、3 從頭開始。同一組對句看過之後播快一點 */
  TT.go = function (fn, k) { if (TT.goT) return; if (!FX || !FX.ready) { fn(); return; } k = k || 0; const key = poem(k); let L = []; try { L = (localStorage.getItem('ol_tag_seen') || '').split('|'); } catch (x) {} FX.ST.speed = L.includes(key) ? 1.35 : 1; if (!L.includes(key)) try { localStorage.setItem('ol_tag_seen', L.filter(q => q.length === 14).concat(key).join('|')); } catch (x) {}
    write(k); TT.goT = now(); TT.goFn = fn; FX.ST.go(k); };
  TT.skip = function () { const S = FX && FX.ST; if (!S) return; if (S.ph === 'go') S.skip(); else if (S.ph === 'intro') { S.warm = 1; S.play('idle'); } else if (S.ph === 'back') { S.warm = 0; S.play('idle'); } };
  TT.busy = () => !!FX && (!FX.ready || FX.ST.ph !== 'idle');   /* 開場、轉場中：點一下＝跳過 */
  TT.back = () => { if (FX && FX.ready) FX.ST.play('back'); };
})();
