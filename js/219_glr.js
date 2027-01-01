/* ==========================================================================
 * 神諭之地 — 219_glr.js
 * 版本    : r3.889.0  (2027-01-02)　對話、閒聊、站在地圖上的人、物件圖全部用編號對應（半身像不再用名字找）；補人物與物件編號，發佈前檢查漏編號；妖怪與夥伴音效加大、音效大小改在最後輸出調；馬牛不能穿過；宙斯影子；妖怪村樹根；石像之庭三人與碎石；同行的人在場時任務說不到話修好
 * 舊版    : r3.886.0  (2027-01-01)　四種結局與終章結局改成到各地實際演出、夥伴信物八件與晚上的小劇情、介面省電、第一章光柱拿掉、白丸休息一定在神社
 * 舊版    : r3.881.0  (2027-01-01)　圖集改用顯示卡直接讀的壓縮圖（記憶體約一半以下、手機不必解圖），修正換地圖後顯示卡記憶體沒放掉；縮小備份真的縮小畫時才做；弓、鎚追蹤；人物光；任務三波、妖怪依章節；人物不走進牆後、NPC 站位
 * 舊版    : r3.880.0  (2027-01-01)　選單人物圖補去背、離地的影子不跟著翻
 * 舊版    : r3.879.0  (2026-12-31)　章節開場、回報、走近的劇情改成點了才說；說話的人到齊才開口；人物光不再自己消失
 * 舊版    : r3.878.0  (2026-12-31)　武士空手跑步換新圖；天候效果照選的數量走；畫質、立體模型感、天候效果移到效能頁
 * 說明    : 顯示卡繪圖與效能：雙層畫布、受擊邊緣光、量測、減量
 * 內容    : 每一段的執行先後看順位號碼，跟在檔案裡的位置無關
 *           2000　218_perfmon
 *           2010　219_glr
 *           2020　220_glfx
 *           2540　272_war_lite
 *           2580　276_hitfx_cap
 * ========================================================================== */

/* ■ 218_perfmon
 * 說明    : 量的是 JS 下指令的時間（不含顯示卡實際畫的時間）；「整格」＝兩次畫面更新的間隔，顯示卡慢會反映在這裡。
 *           欄位：fps／整格 ms（最差）、邏輯（G.step）、場景（drawWorld，含角色、特效、數字）、數字（DNUM.draw）、介面（UI.draw）、
 *           數字個數、敵人數、音效聲道數、自動畫質等級。每 0.5 秒更新一次平均值。
 * 存檔    : SAVE.data.perf（1＝開）。
 * 依賴    : 00_core（G.render／G.step）、03_actors（G.drawWorld）、04_ui（G.UI.draw）、208_dmgnum（G.DNUM）、216_sfx（G.SFX）、217_mapfx（G.AQ）、16_growth（G.SET_EXTRA）
 */
G.MOD(2000, '218_perfmon', (function () {
  'use strict';
  const on = () => !!(G.SAVE && G.SAVE.data && G.SAVE.data.perf);
  const now = () => performance.now();
  const A = { step: 0, world: 0, num: 0, ui: 0, up: 0 }, S = { fps: 0, fr: 0, worst: 0, step: 0, world: 0, num: 0, ui: 0, ups: 0, tx: 0, half: 0 };
  let n = 0, t0 = now(), lastF = 0, worst = 0, sumF = 0;
  const wrap = (obj, key, slot) => { const f0 = obj[key]; if (typeof f0 !== 'function' || f0._pm) return false; const f = function () { if (!on()) return f0.apply(this, arguments); const a = now(); try { return f0.apply(this, arguments); } finally { A[slot] += now() - a; } }; f._pm = 1; obj[key] = f; return true; };
  (function hk() {
    if (!G.render || !G.step || !G.drawWorld || !G.UI || !G.UI.draw) return G.WAIT(hk, 200);
    /* 等其他模組都掛完再包在最外層 */
    setTimeout(() => {
      wrap(G, 'step', 'step'); wrap(G, 'drawWorld', 'world'); wrap(G.UI, 'draw', 'ui'); if (G.INK && G.INK.late) wrap(G.INK, 'late', 'num'); else if (G.DNUM) wrap(G.DNUM, 'draw', 'num');
      const r0 = G.render; G.render = function () { const r = r0.apply(this, arguments); if (on()) { try { tick(); draw(); } catch (e) {} } return r; };
    }, 1500);
  })();
  function tick() { const t = now(); if (lastF) { const d = t - lastF; sumF += d; worst = Math.max(worst, d); } lastF = t; n++; 
    if (t - t0 >= 500) { const k = 1 / n; S.fps = Math.round(n * 1000 / (t - t0)); S.fr = sumF * k; S.worst = worst; S.step = A.step * k; S.world = A.world * k; S.num = A.num * k; S.ui = A.ui * k;
      const ui = (G.GLR && G.GLR.upI) || 0; S.ups = Math.round((ui - (S._ui || 0)) * 1000 / (t - t0) * 10) / 10; S._ui = ui; S.tx = 0; S.half = 0; if (G.GLR && G.GLR._TX) for (const [im, e] of G.GLR._TX) if (e.live) { S.tx++; if (im.__hs) S.half++; }   /* r3.642.0：每秒上傳張數、貼圖張數（半尺寸幾張） */
      A.step = A.world = A.num = A.ui = A.up = 0; n = 0; sumF = 0; worst = 0; t0 = t; } }
  function draw() { const c = G.ctx, f = v => v.toFixed(1);
    const l1 = S.fps + ' fps　整格 ' + f(S.fr) + '（最差 ' + Math.round(S.worst) + '）ms', l2 = '邏輯 ' + f(S.step) + '　場景 ' + f(S.world) + '（數字 ' + f(S.num) + '）　介面 ' + f(S.ui),
      l3 = '數字 ' + G.NUMS.length + '　敵 ' + G.E.length + '　音 ' + ((G.SFX && G.SFX.voices.length) || 0) + '　畫質 ' + (G.AQ ? G.AQ.lv : '-') + '　DPR ' + (G.DPR || 1) + '　GL ' + (G.GLR && G.GLR.on ? G.GLR.n + '張／' + G.GLR.calls + '批' : '關');
    /* r3.642.0：記憶體行：手機記憶體、顯示卡圖片 用量／上限（超上限橘、超 1.5 倍紅）、張數（半尺寸）、每秒上傳、JS 記憶體（只有 Chrome 讀得到） */
    const R = G.GLR, mem = R ? R.mem / 1e6 : 0, bud = R ? R.BUD / 1e6 : 0, pm = performance.memory, dm = navigator.deviceMemory;
    const l4 = '記憶體 ' + (dm ? dm + 'GB' : '讀不到') + '　圖片 ' + Math.round(mem) + '／' + Math.round(bud) + 'MB　' + S.tx + '張（半 ' + S.half + '）　載圖 ' + S.ups + '/秒' + (pm ? '　JS ' + Math.round(pm.usedJSHeapSize / 1e6) + 'MB' : '');
    c.save(); c.setTransform(G.cv.width / G.LW, 0, 0, G.cv.height / G.LH, 0, 0); c.globalAlpha = 1; c.font = '700 10px sans-serif'; c.textAlign = 'left'; c.textBaseline = 'top';
    const w = Math.max(c.measureText(l1).width, c.measureText(l2).width, c.measureText(l3).width, c.measureText(l4).width) + 12, x = (G.LW - w) / 2, y = 4;
    c.fillStyle = 'rgba(0,0,0,.62)'; c.fillRect(x, y, w, 52); c.fillStyle = S.fps < 40 ? '#ff8a6a' : '#9ff09a'; c.fillText(l1, x + 6, y + 3); c.fillStyle = '#f3e8d2'; c.fillText(l2, x + 6, y + 15); c.fillText(l3, x + 6, y + 27);
    c.fillStyle = !R ? '#f3e8d2' : mem > bud * 1.5 ? '#ff6a5a' : mem > bud ? '#ffb05a' : '#9ff09a'; c.fillText(l4, x + 6, y + 39); c.restore(); }
  (G.SET_EXTRA = G.SET_EXTRA || []).push(() => ['效能監看', on() ? '開' : '關', () => { G.SAVE.data.perf = on() ? 0 : 1; G.SAVE.markDirty(); }]);
  G.PERFMON = { S };
}));

/* ■ 219_glr
 * 說明    : 雙層畫布——
 *           下層 #glcv（WebGL）：畫場景期間（G.drawWorld 內）所有「從圖片貼圖」的 drawImage，依呼叫順序批次畫；同一張圖只上傳一次貼圖。
 *           上層 #cv（原本的 2D）：線條、文字、漸層、程式做的小畫布（傷害數字、白閃剪影、色調層）、介面全部照舊，背景改透明。
 *           走 2D 的情況（維持原畫法）：來源是畫布、正在裁切（clip）、有濾鏡（filter）、有陰影模糊、混色不是一般／疊加（lighter）、圖太大。
 *           ・畫面底色：G.render 與 SC.begin 的全螢幕底色（#0d0b10）在 WebGL 模式改成清空上層，底色由下層畫。
 *           ・貼圖回收：15 秒沒用到的貼圖釋放（之後要畫再上傳）；圖片已被 57_mem 釋放的也一起刪。
 *           ・WebGL2 有縮圖鏈（mipmap，縮小不閃爍），沒有就用 WebGL1 線性插值。顯示卡內容遺失時自動退回 2D。
 *           ・開關：設定→遊戲「WebGL 繪圖」（SAVE.data.glr：0＝關，預設開）；G.GLR.on 看目前是否生效。
 * 依賴    : 00_core（G.cv／G.ctx／G.render／G.LW／G.LH）、03_actors（G.drawWorld）、02_scene（SC.begin 底色）、16_growth（G.SET_EXTRA）
 */
G.MOD(2010, '219_glr', (function () {
  'use strict';
  const cv = G.cv, ctx = G.ctx; if (!cv || !ctx) return;
  const want = () => !(G.SAVE && G.SAVE.data && G.SAVE.data.glr === 0);
  /* r3.353.0：角色影子改貼小圖（WebGL 層裡跟角色同一批、前後順序正確；2D 時也比路徑填色省）；col＝'r,g,b'、a＝透明度 */
  /* r3.358.0：影子改柔邊（中心深、邊緣自然淡出，比實心橢圓貼地） */
  const SHC = {}; G.shE = function (c2, x, y, rx, ry, col, a) { const k = col || '30,20,10'; let im = SHC[k];
    if (!im) { im = SHC[k] = document.createElement('canvas'); im.width = 64; im.height = 24; const g = im.getContext('2d'); g.scale(1, 24 / 64); const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      gr.addColorStop(0, 'rgba(' + k + ',1)'); gr.addColorStop(0.5, 'rgba(' + k + ',.9)'); gr.addColorStop(0.8, 'rgba(' + k + ',.4)'); gr.addColorStop(1, 'rgba(' + k + ',0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); }
    const a0 = c2.globalAlpha; c2.globalAlpha = a0 * (a === undefined ? 0.32 : a) * (c2 === ctx && GLR.hd && GLR.hd.on ? 0.75 : 1.15);   /* 立體模型感開著：腳邊的圓影淡一點，影子以順著光的那一道為主 */ const z0 = ZF; if (c2 === ctx && ZF > 0.24) ZF = (Math.round(ZF * 270) % 64) / 270;   /* 圓影算地面，不算人：晚上才不會被當成預警圈染紅 */ c2.drawImage(im, x - rx * 1.2, y - ry * 1.25, rx * 2.4, ry * 2.5); ZF = z0; c2.globalAlpha = a0; };
  const GLR = G.GLR = { on: false, ok: false, pass: 0, n: 0, tex: 0, calls: 0, fb: 0 };
  /* ---------- 下層畫布 ---------- */
  const gc = document.createElement('canvas'); gc.id = 'glcv';
  gc.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;display:block;visibility:hidden;pointer-events:none';
  cv.parentNode.insertBefore(gc, cv);
  const opt = { alpha: false, antialias: false, premultipliedAlpha: true, preserveDrawingBuffer: false, powerPreference: 'high-performance' };
  let gl = null, GL2 = false;
  try { gl = gc.getContext('webgl2', opt); GL2 = !!gl; if (!gl) gl = gc.getContext('webgl', opt) || gc.getContext('experimental-webgl', opt); } catch (e) { gl = null; }
  if (!gl) return;
  const MAXT = gl.getParameter(gl.MAX_TEXTURE_SIZE) || 2048;
  /* r3.353.0：一批最多 8 張貼圖（每個頂點帶貼圖編號）＋色彩矩陣（濾鏡 grayscale／sepia／saturate／hue-rotate／brightness／contrast） */
  const NT = Math.max(1, Math.min(8, gl.getParameter(gl.MAX_TEXTURE_IMAGE_UNITS) || 8));
  const VS = 'attribute vec2 p;attribute vec2 u;attribute float a;attribute float i;attribute vec4 k;uniform vec2 r;varying vec2 vu;varying float va;varying float vi;varying float vd;varying vec4 vk;void main(){vu=u;va=a;vd=step(15.5,i);vi=i-16.0*vd;vk=k;gl_Position=vec4(p.x/r.x*2.0-1.0,1.0-p.y/r.y*2.0,0.0,1.0);}';
  let FS = 'precision mediump float;'; for (let k = 0; k < NT; k++) FS += 'uniform sampler2D t' + k + ';';
  FS += 'uniform mat3 cm;uniform vec3 co;uniform float uf;uniform vec2 ts[' + NT + '];varying vec2 vu;varying float va;varying float vi;varying float vd;varying vec4 vk;vec4 tx(vec2 q){';
  for (let k = 0; k < NT - 1; k++) FS += (k ? 'else ' : '') + 'if(vi<' + k + '.5)return texture2D(t' + k + ',q);'; FS += 'return texture2D(t' + (NT - 1) + ',q);}';
  FS += 'vec2 tsz(){'; for (let k = 0; k < NT - 1; k++) FS += (k ? 'else ' : '') + 'if(vi<' + k + '.5)return ts[' + k + '];'; FS += 'return ts[' + (NT - 1) + '];}';
  FS += 'void main(){vec4 c=tx(vu);if(uf>0.5&&c.a>0.001){vec3 q=cm*(c.rgb/c.a)+co;c.rgb=clamp(q,0.0,1.0)*c.a;}' +
    /* r3.355.0 受擊邊緣光：內緣（周圍有透明的不透明像素）加亮＋整體淡淡染色 */
    'if(vk.w>0.001&&c.a>0.02){vec2 d=tsz()*2.5;float m=min(min(tx(vu+vec2(d.x,0.0)).a,tx(vu-vec2(d.x,0.0)).a),min(tx(vu+vec2(0.0,d.y)).a,tx(vu-vec2(0.0,d.y)).a));float e=clamp((c.a-m)*1.6,0.0,1.0);c.rgb+=vk.rgb*(e*0.95+0.08)*c.a*vk.w;}if(vk.w<-0.5&&vk.w>-3.5)c.rgb=vk.rgb*c.a;else if(vk.w<0.0&&vk.w>-0.5)c.rgb*=(1.0+vk.w)*(1.0+vk.rgb);gl_FragColor=vec4(c.rgb*va,c.a*va*(1.0-vd));}';   /* r3.835.0：vd＝1（加亮）時輸出不透明度 0，配合「1，1−來源不透明度」混色就等於相加 → 一般貼圖和加亮貼圖可以同一批畫，不用一直切換混色分批；結果與先後順序都不變 */
    /* vk.w＝−1：整張換成單色（特效上色），不用另外做彩色小畫布再上傳；−0.5～0：整張暗一點（對話時沒在說話的人） */
  let prog, aP, aU, aA, aI, aK, uR, uCM, uCO, uF, uTS, buf;
  function init() {
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
    prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
    gl.useProgram(prog); aP = gl.getAttribLocation(prog, 'p'); aU = gl.getAttribLocation(prog, 'u'); aA = gl.getAttribLocation(prog, 'a'); aI = gl.getAttribLocation(prog, 'i'); aK = gl.getAttribLocation(prog, 'k'); uTS = gl.getUniformLocation(prog, 'ts'); uR = gl.getUniformLocation(prog, 'r'); uCM = gl.getUniformLocation(prog, 'cm'); uCO = gl.getUniformLocation(prog, 'co'); uF = gl.getUniformLocation(prog, 'uf');
    buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, VB.byteLength, gl.DYNAMIC_DRAW);
    attribs(); gl.enable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.activeTexture(gl.TEXTURE0);
    for (let k = 0; k < NT; k++) gl.uniform1i(gl.getUniformLocation(prog, 't' + k), k); gl.uniform1f(uF, 0); TX.clear(); SRCM.clear(); BJ.clear(); GLR.mem = 0; azInit(); initPost(); U0 = uni(prog); initHD(); useP(U0); GLR.ok = true; }
  /* ---------- r3.353.0 後製：熱浪扭曲（主要粒子是火星的地圖；自動畫質 0 級、天候效果開） ---------- */
  let pp = null, fbo = null, ftex = null, fW = 0, fH = 0, pB = null, pS, pT, pA, pR;
  function initPost() { fbo = null; ftex = null; fW = fH = 0;
    const sh = (t, src) => { const o = gl.createShader(t); gl.shaderSource(o, src); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
    pp = gl.createProgram(); gl.attachShader(pp, sh(gl.VERTEX_SHADER, 'attribute vec2 q;varying vec2 v;void main(){v=q*0.5+0.5;gl_Position=vec4(q,0.0,1.0);}'));
    /* 熱浪（a）＋衝擊波（sw：螢幕像素 x、y（上為 0）、半徑、強度）＋黑白（mo：只留紅） */
    gl.attachShader(pp, sh(gl.FRAGMENT_SHADER, 'precision mediump float;uniform sampler2D s;uniform float t;uniform float a;uniform float mo;uniform vec2 r;uniform vec4 sw[4];uniform vec4 lt[8];uniform vec3 lc[8];uniform float ln;varying vec2 v;void main(){float m=(1.0-smoothstep(0.2,0.8,v.y))*a;' +
      'vec2 off=vec2((sin(v.y*r.y*0.042+t*2.3)+0.6*sin(v.y*r.y*0.11-t*3.1+v.x*9.0))*m,sin(v.x*r.x*0.03+t*1.7)*m*0.5);vec2 px=vec2(v.x*r.x,(1.0-v.y)*r.y);' +
      'for(int k=0;k<4;k++){vec4 w=sw[k];if(w.w>0.0){vec2 d=px-w.xy;float L=length(d);float b=(L-w.z)/(14.0+w.z*0.12);float g=exp(-b*b)*w.w;if(L>0.5)off+=vec2(d.x,-d.y)/L*g;}}' +
      'vec4 c=texture2D(s,v+off/r);if(mo>0.0){float y=dot(c.rgb,vec3(0.299,0.587,0.114));y=clamp((y-0.5)*1.25+0.5,0.0,1.0);float red=smoothstep(0.1,0.3,c.r-max(c.g,c.b));c.rgb=mix(c.rgb,mix(vec3(y),c.rgb,red),mo);}' +
      /* r3.358.0 點光源：火、爆炸、重擊——照亮周圍（乘上原色為主、少量加色），近火變暖 */
      'for(int k=0;k<8;k++){if(float(k)>=ln)break;vec4 L=lt[k];float q=length(px-L.xy)/L.z;float f=max(0.0,1.0-q*q);f*=f*L.w;c.rgb+=c.rgb*lc[k]*f*0.5+lc[k]*f*0.07;}gl_FragColor=c;}'));
    gl.linkProgram(pp); pS = gl.getUniformLocation(pp, 's'); pT = gl.getUniformLocation(pp, 't'); pA = gl.getUniformLocation(pp, 'a'); pR = gl.getUniformLocation(pp, 'r'); pA.q = gl.getAttribLocation(pp, 'q'); pA.mo = gl.getUniformLocation(pp, 'mo'); pA.sw = gl.getUniformLocation(pp, 'sw'); pA.lt = gl.getUniformLocation(pp, 'lt'); pA.lc = gl.getUniformLocation(pp, 'lc'); pA.ln = gl.getUniformLocation(pp, 'ln');
    pB = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, pB); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW); }
  const heatOn = () => { const M = G.MAPFX, c = M && M.cur, D = G.SAVE && G.SAVE.data; return !!(c && M.sid === G.SC.id && c.parts[0] === 'ember' && (!G.AQ || G.AQ.lv === 0) && !(D && D.amb === 0)); };
  /* r3.355.0：衝擊波（最多 4 圈）、黑白（一閃、奧義） */
  const FXS = GLR.fxs = { mono: 0, monoT: 0, rings: [] }, SW = new Float32Array(16); let heat = false;
  GLR.ring = function (x, y, R, amp, life) { if (!GLR.on) return; const q = G.cv.width / G.LW; FXS.rings.push({ x: x * q, y: y * q, R: R * q, amp: amp * q, t: 0, life: life || 22 }); if (FXS.rings.length > 4) FXS.rings.shift(); };
  /* r3.358.0：點光源——light＝本格（持續的火）、flash＝會自己淡掉（爆炸、重擊）；世界座標、R＝半徑（世界單位）、col＝[r,g,b] 0～1 */
  const LTS = [], FLS = [], LT = new Float32Array(32), LC = new Float32Array(24); let lPrev = 0;
  GLR.light = function (x, y, R, col, I) { if (GLR.on && LTS.length < 24) LTS.push([x, y, R, col, I]); };
  GLR.flash = function (x, y, R, col, I, life) { if (!GLR.on) return; FLS.push({ x, y, R, col, I, t: 0, life: life || 10 }); if (FLS.length > 12) FLS.shift(); };
  function flStep() { for (let i = FLS.length - 1; i >= 0; i--) { const f = FLS[i]; if (++f.t > f.life) { FLS.splice(i, 1); continue; } const u = f.t / f.life; LTS.push([f.x, f.y, f.R, f.col, f.I * (1 - u) * (1 - u)]); } }
  function lightsFill() { if (GLR.hdl) { lPrev = 0; return 0; } flStep();   /* hdl＝這格的光已經在立體模型感那邊畫了 */
    LTS.sort((a, b) => b[4] - a[4]); const n = Math.min(8, LTS.length), q = gc.width / G.LW, Z = G.SC.view ? G.SC.view().Z : 1; LT.fill(0);
    for (let k = 0; k < n; k++) { const L = LTS[k], p = G.SC.toScreen(L[0], L[1]); LT[k * 4] = p.x * q; LT[k * 4 + 1] = p.y * q; LT[k * 4 + 2] = L[2] * Z * q; LT[k * 4 + 3] = L[4]; LC[k * 3] = L[3][0]; LC[k * 3 + 1] = L[3][1]; LC[k * 3 + 2] = L[3][2]; }
    lPrev = n; LTS.length = 0; return n; }
  GLR.mono = function (n) { if (GLR.on) FXS.monoT = Math.max(FXS.monoT, n || 24); };
  /* postNeed＝這格要不要熱浪、衝擊波、黑白、點光源；postBuf＝準備那一步用的暫存圖 */
  function postNeed() { heat = heatOn(); for (let i = FXS.rings.length - 1; i >= 0; i--) if (++FXS.rings[i].t > FXS.rings[i].life) FXS.rings.splice(i, 1);
    if (FXS.monoT > 0) { FXS.monoT--; FXS.mono = Math.min(1, FXS.mono + 0.35); } else FXS.mono = Math.max(0, FXS.mono - 0.08);
    const hadL = !GLR.hdp && (LTS.length > 0 || lPrev > 0); LTS.length = 0; lPrev = 0; if (!heat && !FXS.rings.length && FXS.mono <= 0.01 && !hadL && (GLR.hdp || !FLS.length)) return false; return true; }
  function postBegin() { return postNeed() && postBuf(); }
  function postBuf() { const W = gc.width, H = gc.height;
    if (!fbo || fW !== W || fH !== H) { if (ftex) gl.deleteTexture(ftex); if (!fbo) fbo = gl.createFramebuffer(); ftex = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, ftex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, ftex, 0); fW = W; fH = H;
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) { gl.bindFramebuffer(gl.FRAMEBUFFER, null); fbo = null; return false; } }
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); return true; }
  function postEnd() { gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.useProgram(pp); gl.disable(gl.BLEND); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, ftex); gl.uniform1i(pS, 0);
    gl.uniform1f(pT, (G.t || 0) / 60); gl.uniform1f(pA, heat ? 1.6 * (G.DPR || 1) : 0); gl.uniform2f(pR, fW, fH); gl.uniform1f(pA.mo, FXS.mono * 0.92);
    SW.fill(0); FXS.rings.forEach((g, k) => { const u = g.t / g.life; SW[k * 4] = g.x; SW[k * 4 + 1] = g.y; SW[k * 4 + 2] = g.R * (0.15 + 0.85 * (1 - Math.pow(1 - u, 2))); SW[k * 4 + 3] = g.amp * (1 - u) * (1 - u); }); gl.uniform4fv(pA.sw, SW); const ln = lightsFill(); gl.uniform1f(pA.ln, ln); if (ln) { gl.uniform4fv(pA.lt, LT); gl.uniform3fv(pA.lc, LC); }
    for (const a of [aI, aU, aA, aK]) gl.disableVertexAttribArray(a); gl.bindBuffer(gl.ARRAY_BUFFER, pB); gl.enableVertexAttribArray(pA.q); gl.vertexAttribPointer(pA.q, 2, gl.FLOAT, false, 8, 0); gl.drawArrays(gl.TRIANGLES, 0, 6);
    /* 還原批次用的狀態 */ gl.disableVertexAttribArray(pA.q); gl.useProgram(prog); gl.enable(gl.BLEND); gl.bindBuffer(gl.ARRAY_BUFFER, buf); attribs(); }
  function attribs() { gl.bindBuffer(gl.ARRAY_BUFFER, buf); for (const a of [aP, aU, aA, aI, aK]) gl.enableVertexAttribArray(a);
    gl.vertexAttribPointer(aP, 2, gl.FLOAT, false, 40, 0); gl.vertexAttribPointer(aU, 2, gl.FLOAT, false, 40, 8); gl.vertexAttribPointer(aA, 1, gl.FLOAT, false, 40, 16); gl.vertexAttribPointer(aI, 1, gl.FLOAT, false, 40, 20); gl.vertexAttribPointer(aK, 4, gl.FLOAT, false, 40, 24); }

  /* ---------- 立體模型感（HD-2D）：景深、斜陽或燈火、影子、光暈、四角壓暗 ----------
     開關：設定 › 效能 › 立體模型感；SAVE.data.hd2＝0 關、1 像模型（糊得明顯）、2 淡一點。要 WebGL2。
     ・場景畫的時候同時寫第二張圖：紅＝離主角那一排多遠（0.5＝同一排，小＝遠、大＝近）、綠＝1 表示人物／敵人／招式（保持清楚）、藍＝影子（招式和發光的東西綠、藍寫一樣多：綠減藍＝人 0.5／地上的圈 0.18／其他 0，藍減綠＝影子）。
       是誰畫的由外面報：GLR.zset(世界 y, 清不清楚)；沒報的（雨、霧、整片染色、地上的圈）不寫，跟著底下的東西一起糊。
     ・名牌、泡泡、介面在上層 2D 畫布，本來就不受影響。 */
  const HD = GLR.hd = { on: 0, k: 1, pre: null, ls: [], nl: 0, ntk: 0, eb: null }; let ZF = 0, progH = null, UH = null, U0 = null, hf = null, htx = {}, HP = null, hdBad = 0;
  const HDK = [null, { far: 6.2, near: 9, f0: 0.045, f1: 0.255, n0: 0.036, n1: 0.13, tilt: 2.4 }, { far: 2.6, near: 4.6, f0: 0.07, f1: 0.3, n0: 0.05, n1: 0.16, tilt: 1 }, { far: 0, near: 0, f0: 1, f1: 1, n0: 1, n1: 1, tilt: 0 }];   /* 3＝只要光、不糊（立體模型感關著、但現在是晚上） */
  /* 光：am＝陰影處、su＝照到的地方；gl＝燈火往外照多強（夜晚、洞裡） */
  const HDL = { day: { am: [0.36, 0.42, 0.55], su: [0.84, 0.71, 0.48], sh: 0.9, gl: 0, bl: 0.17 }, cool: { am: [0.42, 0.5, 0.63], su: [0.7, 0.67, 0.54], sh: 0.55, gl: 0, bl: 0.14 }, night: { am: [0.56, 0.6, 0.8], su: [0, 0, 0], sh: 0.7, gl: 1, bl: 0.95 }, dark: { am: [0.9, 0.93, 1.02], su: [0, 0, 0], sh: 0, gl: 0.8, bl: 0.8 }, moon: { am: [0.2, 0.285, 0.56], su: [0, 0, 0], sh: 0.8, gl: 0, bl: 0.015, nt: 1 } };   /* moon＝白天的圖轉成晚上（217 MF.dn） */   /* dark＝洞裡、黃泉、劇情夜晚：畫面本來就壓暗過，不再壓 */
  function hdPre() { const M = G.MAPFX, id = G.SC.id; const c = M && M.sid === id ? M.cur : null, tn = (c && c.tone) || 'day';
    return /story|yakou|night2|cave|under|violet|interior/.test(tn) ? 'dark' : /night|_n$/i.test(id) || tn === 'night' || (id === 'hub_city' && G.HUBV && G.HUBV.cur === 'night') || (id === 'hub_mountain' && G.HILLN && G.HILLN.cur) ? 'night' : /overcast|rainy|storm|cool|snow/.test(tn) ? 'cool' : 'day'; }
  GLR.hdSet = () => { const D = G.SAVE && G.SAVE.data; return !D || D.hd2 === undefined ? 1 : D.hd2 | 0; };   /* 沒設定過＝像模型 */
  const hdWant = () => { if (!GL2 || hdBad || G.mode !== 'play' || (G.TK && G.TK.LIVE && G.TK.LIVE.on)) return 0; const M = G.MAPFX, nt = M && M.dn && M.dn(), v = GLR.hdSet(); return !v ? (nt ? 3 : 0) : (G.KASSEN && G.KASSEN.c) || (G.AQ && G.AQ.lv >= 3) ? 3 : v; };   /* 合戰、自動畫質降到最低：只拿掉糊的部分（3），人物光、影子照樣有；設定關掉＝只剩晚上的光 */
  GLR.hdNo = () => !GL2 || !!hdBad || !progH;
  /* sharp：0 景物、1 人物（清楚）、2 招式（清楚、自己發光）、3 地上的圈（預警一律紅、安全一律藍：晚上這兩種顏色自己發亮，才看得到危險圈） */
  GLR.znear = () => { ZF = HD.on ? 63 / 270 : 0; };   /* 貼著鏡頭的東西：跟前景一起糊（215 鏡頭前的葉子、雪） */
  GLR.zset = function (y, sharp) { if (!HD.on || y === null || y === undefined) { ZF = 0; return; } const P = G.SC.P3; let z = 32; if (P && P.w > 0.002 && P.s) { const h = HD.hs || (HD.hs = P.s(HD.fy === undefined ? G.H.y : HD.fy)); z = Math.max(1, Math.min(63, Math.round((32 + Math.log(P.s(y) / h) * 62) * 4) / 4)); } ZF = (z + 64 * (sharp | 0)) / 270; };
  /* 名牌、泡泡、頭上的記號（02 SC.over）：不是人，不加邊緣光、不受霧和夜色影響，也不算成招式的光 */
  let LBL = 0; GLR.lab = function (on) { if (on) { const z = [ZF, LBL, TNT]; if (ZF) ZF = (Math.round(ZF * 270) % 64 + 128) / 270; LBL = 1; TNT = null; return z; } }; GLR.labEnd = z => { ZF = z[0]; LBL = z[1]; TNT = z[2]; }; GLR.noLit = v => { LBL = v ? 1 : 0; };   /* noLit＝畫的東西不算成燈（人物後面的月亮、地上的光：整片當成燈會把霧染成一大塊藍） */
  /* 對話時（56 SC.speaker 找得到人在哪）：說話的人照常，其他人暗一點 */
  const DMQ = { c: [0, 0, 0], w: 0 }; let DMP = null; GLR.dimSt = () => { const D = G.DLG, sp = HD.on && D && D.list && D.active() && G.SC.speaker ? G.SC.speaker() : null; if (sp) DMP = sp; DMQ.w += ((sp ? -0.14 : 0) - DMQ.w) * 0.12; if (DMQ.w > -0.004) { DMQ.w = 0; DMP = null; } }; GLR.dim = w => { TNT = w && DMQ.w && DMP && w !== DMP ? DMQ : own(w); };
  /* 同一種妖怪、沒名字的路人：每一隻明暗、色溫差一點點（出現時決定，之後不變），好幾隻站在一起才不像複製貼上。主角、夥伴、有名字的人、店家、頭目不動 */
  let OWN = 0; const own = w => { if (!w) return null; if (w._tq !== undefined) return w._tq; const foe = w.type && w.hp !== undefined && !w.boss && !w.elite && !w.bb && !w.actor && !w.ally, man = w.amb && !w.shop && !w.name0; if (!foe && !man) return (w._tq = null); const n = OWN++, b = [-0.18, 0.09, -0.06, 0.13, -0.12, 0.02][n % 6] + Math.random() * 0.03 - 0.015, t = [0.07, -0.05, -0.08, 0.05, 0.02, -0.02][n % 6];   /* 照出現順序輪流，旁邊的一定不一樣 */ return (w._tq = { c: [b + t, b, b - t], w: -0.0012, soft: 1 }); };
  const SHQ = { c: [0, 0, 0], w: -2 }, DPQ = { c: [0, 0, 0], w: -3 }; GLR.castOn = () => HD.on && HD.pre && HD.pre.sh > 0 && GLR.pass && !clipN;
  /* 只改「遠近」不改顏色：沒拆開的圖，後面的房子跟遠山是同一張——把房子那一塊標成近一點，房子就不會跟著遠山一起糊（48 NEAR） */
  /* 招式、特效自己就是光：畫特效那一層時，把每張圖的平均顏色和亮度記下來，照左右分四格合成最多四盞燈（暗的煙、土不算）。不必一招一招登記，新的招式圖也自動會亮 */
  const FXA = new WeakMap(), FXB = [0, 1, 2, 3].map(() => ({ w: 0, cw: 0, x: 0, y: 0, r: 0, g: 0, b: 0, I: 0, X: 0, Y: 0, R: 0, c: [1, 1, 1] })), FN = 64, FX0 = [0, 0, 0, 0, 0]; let FXG = null, TXD = 0, FXT = -9; HD.eb = FXB;   /* TXD＝正在畫字（傷害數字不算光） */
  /* 每張圖縮成 64×64 量一次（先在背景解碼好再量，出招當下不會卡）；圖集裡每一格各自算平均，算過就記著 */
  function fxMap(im) { let o = FXA.get(im); if (o) return o; const isC = im instanceof HTMLCanvasElement; if (isC && (G.t - FXT < 3 || im.width > 512 || im.height > 512)) return null;   /* 現畫的小畫布：三格最多量一張；整個畫面大小的暫存圖不量 */
    o = { d: null, m: new Map() }; FXA.set(im, o); const go = () => { try { if (!FXG) { const c = document.createElement('canvas'); c.width = c.height = FN; FXG = c.getContext('2d', { willReadFrequently: true }); FXG.imageSmoothingQuality = 'medium'; } FXG.clearRect(0, 0, FN, FN); FXG.drawImage(im, 0, 0, FN, FN); o.d = FXG.getImageData(0, 0, FN, FN).data; o.m.clear(); } catch (x) {} }; if (isC || !im.src) { FXT = G.t; go(); } else { const j = SMQ.get(im); if (j) o.d = j.fx || null; else if (!im.__az) bjob(im).fx = o; } return o; }
  /* 一格的 [紅, 綠, 藍, 加亮時多亮, 一般混色時多亮]：一般混色只算有顏色的（火、水光）和接近純白的（閃電）；煙、紙片、土不算 */
  function fxAvg(im, u0, v0, uw, vh) { const o = fxMap(im); if (!o || !o.d) return FX0; const x0 = Math.max(0, Math.min(FN - 1, Math.floor(u0 * FN))), y0 = Math.max(0, Math.min(FN - 1, Math.floor(v0 * FN))), x1 = Math.max(x0 + 1, Math.min(FN, Math.round((u0 + uw) * FN))), y1 = Math.max(y0 + 1, Math.min(FN, Math.round((v0 + vh) * FN))), key = ((x0 * FN + y0) * FN + x1 - 1) * FN + y1 - 1; let a = o.m.get(key); if (a) return a;
    let r = 0, g = 0, b = 0, w = 0, q = 0; const d = o.d; for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const i = (y * FN + x) * 4, al = d[i + 3] / 255; if (al < 0.02) continue; const m = Math.max(d[i], d[i + 1], d[i + 2]) / 255, s = m > 0 ? 1 - Math.min(d[i], d[i + 1], d[i + 2]) / 255 / m : 0, k = al * Math.max(0, m - 0.35) / 0.65, j = k * (0.12 + s); r += d[i] * j; g += d[i + 1] * j; b += d[i + 2] * j; w += k; q += k * Math.max(Math.min(1, Math.max(0, s * 1.9 - 0.45)), m > 0.86 ? (m - 0.86) * 5 : 0); }
    const n = (x1 - x0) * (y1 - y0), m = Math.max(r, g, b, 1); a = [r / m, g / m, b / m, w / n, q / n]; const h = (a[0] + a[1] + a[2]) / 3; for (let i = 0; i < 3; i++) a[i] = Math.max(0.05, Math.min(1, h + (a[i] - h) * 1.7)); o.m.set(key, a); return a; }
  function fxLit(im, x, y, area, add, k, u0, v0, uw, vh) { const W = gc.width, H = gc.height; if (x < -W * 0.1 || x > W * 1.1 || y < -H * 0.2 || y > H * 1.2) return; const a = fxAvg(im, u0, v0, uw, vh), a3 = add ? a[3] : a[4]; if (!(a3 > 0.004)) return; const w = Math.min(area, W * H * 0.3) * k * a3, B = FXB[Math.max(0, Math.min(3, x / W * 4 | 0))], s = Math.max(a[0], a[1], a[2]) - Math.min(a[0], a[1], a[2]), c = w * (0.08 + s * s); B.w += w; B.x += x * w; B.y += y * w; B.cw += c; B.r += a[0] * c; B.g += a[1] * c; B.b += a[2] * c; }   /* 顏色以有顏色的那幾張為主，白光只加亮度 */
  /* 收成燈：亮度慢慢跟上，不會一閃一閃 */
  function fxLamps() { const q = gc.width / G.LW, hh = G.HERO_H * G.SC.zAt(G.H.y) * q, ref = hh * hh * 0.42; for (const B of FXB) { const w = B.w, T = w > ref * 0.012 ? Math.min(1, Math.sqrt(w / ref) * 2) : 0; if (T) { const k = B.I < 0.05 ? 1 : 0.4; B.X += (B.x / w - B.X) * k; B.Y += (B.y / w - B.Y) * k; const c = B.c, n = [B.r / B.cw, B.g / B.cw, B.b / B.cw]; for (let i = 0; i < 3; i++) c[i] += (n[i] - c[i]) * k; B.R += (hh * (1.6 + Math.min(1.6, Math.sqrt(w / ref) * 1.4)) - B.R) * k; } B.I += (T - B.I) * (T > B.I ? 0.6 : 0.22); if (B.I < 0.02) B.I = 0; B.w = B.cw = B.x = B.y = B.r = B.g = B.b = 0; } return FXB; }
  /* 特效自己報「站在哪一排、清不清楚」（s＝1 像人物、2 像招式）：沒報的會跟著後面的背景一起糊，大招的岩柱、花瓣旋風上半截就糊掉了 */
  GLR.sharp = function (y, s, fn) { const f = ZF; GLR.zset(y, s); try { fn(); } finally { ZF = f; } };
  GLR.depth = function (y, k, fn) { if (!HD.on || !GLR.pass || clipN) return; const t = TNT, f = ZF; GLR.zset(y, 0); const z = Math.round(ZF * 270); ZF = Math.round(z + (32 - z) * k) / 270; TNT = DPQ; try { fn(); } finally { TNT = t; ZF = f; } };
  /* 天上的光（太陽、月亮）從背景那邊照過來，影子一律往前、往畫面下方倒：背景畫得到太陽、月亮的（217 MF.SUN）從那裡往外散開，其他的從左上方來。→ [往右多少, 往下多少]（身高的倍數） */
  /* 一天（r3.870.0）：太陽從左走到右、月亮再從左走到右（217 MF.cyc），這裡慢慢跟上，休息、劇情跳時刻不會一格就換。on＝這張圖有早晚、u 光在左 0～右 1、a 影子濃淡、moon 月光、su／am 光色 */
  const SKY = HD.sk = { on: false, u: 0.2, a: 1, moon: false, su: [0, 0, 0], am: [0, 0, 0] }, TNW = { day: 1, sky: 1, snow: 0.8, warm: 0.75, cool: 0.6, overcast: 0.45, swamp: 0.4, dusk: 0.3, dawn: 0.3, storm: 0.2, rainy: 0.2 };
  function skStep(cut) { const M = G.MAPFX, m = M && M.now ? M.now() : undefined; if (m === undefined) { SKY.on = false; return; } const C = M.cyc(m), k = cut || !SKY.on ? 1 : 0.05, D = HDL[hdPre()], B = HDL.day, w = TNW[(M.sid === G.SC.id && M.cur && M.cur.tone) || 'day'] || 0.5; const X = (M.wxL && M.wxL()) || null, qs = X ? X.su : 1, qa = X ? X.am : null; SKY.on = true; SKY.moon = C.moon; SKY.u += (C.u - SKY.u) * k; SKY.a += (C.a - SKY.a) * k; for (let i = 0; i < 3; i++) { SKY.su[i] += (D.su[i] * (1 + (C.su[i] / B.su[i] - 1) * w) * qs - SKY.su[i]) * k; SKY.am[i] += (D.am[i] * (1 + (C.am[i] / B.am[i] - 1) * w) * (qa ? qa[i] : 1) - SKY.am[i]) * k; } }
  /* 背景畫得到太陽、月亮的圖（217 MF.SUN）：畫的不會動，光就一直從那裡來，只變顏色 */
  const SKV = [0, 0]; GLR.skyV = function (x) { if (SKY.on && !(G.MAPFX.SUN[G.SC.id] >= 0)) { const l = (0.5 - SKY.u) * 2; SKV[0] = l * (0.55 + 0.5 * Math.abs(l)); SKV[1] = 0.42 - Math.abs(l) * 0.12; return SKV; } const M = G.MAPFX, u = M && M.SUN && M.SUN[G.SC.id], w = G.SC.def ? G.SC.def.w : 1672; const l = u === undefined ? 0.3 : Math.max(-0.8, Math.min(0.8, (x - u * w) / (w * 0.5) * 0.75)); SKV[0] = l; SKV[1] = 0.5 - Math.abs(l) * 0.14; return SKV; };
  GLR.skyA = () => SKY.on && !(G.MAPFX.SUN[G.SC.id] >= 0) ? SKY.a : 1; GLR.moonOn = () => SKY.on ? SKY.moon : !!(HD.pre && (HD.pre.nt || HD.pre.gl > 0));
  /* 人影往哪裡倒：一個人只有一道影子，跟著「現在照著他最亮的那個光」：太陽（月亮）、一盞燈、或招式的光（招式的幾盞合成一個）。換成別的光時，原來那道先淡掉，新的再出來；招式閃一下（不到 6 格）不換 → [[橫移, 縱移, 濃度]]，給 12 A.draw 用 */
  /* 不在人物清單、由各外傳／終章自己畫的人物：同一列第一次畫到「不是特效」的圖時，認出是哪一個（圖集名＋這個畫面第幾個），記住它的影子狀態，才會平順 */
  const RCQ = { gen: 1, y: 0, q: null }, RCM = new Map(); let RCN = -1, RCC = {}; GLR.rowCast = (y, air) => { RCQ.y = y; RCQ.air = air; RCQ.q = null; return RCQ; };
  GLR.castOf = function (key, x, y) { if (RCQ.q) return RCQ.q; if (!HD.on || /fx|wall|raven|crow|_bat|_owl|bird|eagle/.test(key)) return null; if (RCN !== G.RN) { RCN = G.RN; RCC = {}; if (RCM.size > 120) RCM.clear(); } const n = RCC[key] = (RCC[key] || 0) + 1, k = key + '#' + n; let q = RCM.get(k); if (!q) RCM.set(k, q = {}); q.x = x; q.y = RCQ.air ? RCQ.y : y; GLR.zset(RCQ.y, 1);   /* 排前後用的 y 不一定是腳的位置（坐王座的宙斯），照實際畫的腳；只有會騰空的同伴（281）照站的位置 */ return RCQ.q = q; };
  const SVS = [], SVM = new WeakMap(); GLR.shv = function (q) { SVS.length = 0; if (!HD.on || !GLR.pass || clipN || q.seat) return SVS; let m = SVM.get(q); if (!m || m.n !== G.RN) { if (!m || G.RN - m.n > 20) { m = { s: null, a: 0, w: 9 }; SVM.set(q, m); } m.n = G.RN;
      const V = GLR.skyV(q.x), ng = SKY.on ? HD.ntk > 0.45 : HD.pre.nt || HD.pre.gl > 0; let S = HD.pre.sh > 0 ? 'sky' : null, X = -V[0], Y = -V[1], A = S ? 1 : 0, B = (S ? (ng ? 0.3 : 0.75) : 0.08) * (m.s === 'sky' ? 1.15 : 1), fx = 0, fy = 0, fw = 0, fk = 0, hit = m.s === S;
      const cur = { X, Y, A }; const use = (s, k, x, y) => { const me = m.s === s; if (me) { hit = true; cur.X = x; cur.Y = y; cur.A = Math.min(1, k * 1.5); } if (k * (me ? 1.25 : 1) > B) { B = k * (me ? 1.25 : 1); S = s; X = x; Y = y; A = Math.min(1, k * 1.5); } };
      for (const L of HD.ls) { const dx = q.x - L.x, dy = (q.y - L.g) * 1.5, d = Math.hypot(dx, dy), R = L.R * 1.25; if (d >= R) continue; const k = L.I * (1 - d / R) * Math.max(0, Math.min(1, (d - 4) / 30)); if (k < 0.05) continue; const n = d || 1, len = 0.55 + Math.min(0.75, n / 260), x = -dx / n * len; let y = -dy / n * len * 0.5; if (Math.abs(y) < 0.17) y = y < 0 ? -0.17 : 0.17; if (L.s === 'fx') { const w = k * k; fx += x * w; fy += y * w; fw += w; fk = Math.max(fk, k); } else use(L.s, k, x, y); }
      if (fw > 0) { let y = fy / fw; if (Math.abs(y) < 0.17) y = y < 0 ? -0.17 : 0.17; use('fx', fk, fx / fw, y); }
      if (S !== m.s && ++m.w > (hit ? 6 : 0)) { m.a *= 0.72; if (m.a < 0.06) { m.s = S; m.x = X; m.y = Y; m.w = 0; } } else { if (S === m.s) m.w = 0; if (hit) { m.x += (cur.X - m.x) * 0.2; m.y += (cur.Y - m.y) * 0.2; m.a += (cur.A - m.a) * 0.18; } else m.a *= 0.8; } }
    if (m.a > 0.03 && m.s) SVS.push([m.x, Math.abs(m.y) < 0.13 ? (m.y < 0 ? -0.13 : 0.13) : m.y, m.s === 'sky' ? m.a * GLR.skyA() : m.a]); return SVS; };
  /* 腳底接觸陰影：量這一格圖靠近地面那一段，實際碰到地的有幾段、各多寬、最低到哪（兩隻腳＝兩小片、坐著的裙擺＝一大片、躺著＝整個身體），每一格量一次記起來。騰空、飄著的照離地多高變淡、變大 */
  const FTM = new WeakMap(), FTQ = new WeakMap(); let FTI = null; const FTW = 64, FTH = 12;
  function footOf(im, fr) { let M = FTM.get(im); if (!M) FTM.set(im, M = new Map()); const k = fr[0] + ',' + fr[1] + ',' + fr[2] + ',' + fr[3]; let o = M.get(k); if (o) return o; const T = smallOf(im); if (!T) return null;   /* 還沒解好：先不畫，幾格後就有 */
    const w = fr[2], h = fr[3], bd = Math.max(10, Math.min(h, h * 0.16)); o = []; M.set(k, o); const lo = new Int8Array(FTW).fill(-1), X = []; for (let x = 0; x < FTW; x++) X.push(Math.min(T.w - 1, Math.floor((fr[0] + (x + 0.5) / FTW * w) * T.k)));
    for (let y = FTH - 1; y >= 0; y--) { const r = Math.min(T.h - 1, Math.floor((fr[1] + h - bd + (y + 0.5) / FTH * bd) * T.k)) * T.w; for (let x = 0; x < FTW; x++) if (lo[x] < 0 && T.a[r + X[x]] > 110) lo[x] = y; }
    let mx = -1; for (const v of lo) if (v > mx) mx = v; if (mx < 0) return o; const S = []; let a = -1; for (let x = 0; x <= FTW; x++) { const on = x < FTW && lo[x] >= 0 && lo[x] >= mx - 5; if (on && a < 0) a = x; if (!on && a >= 0) { S.push([a, x]); a = -1; } } for (let i = 1; i < S.length; i++) if (S[i][0] - S[i - 1][1] <= 2) { S[i - 1][1] = S[i][1]; S.splice(i--, 1); }
    for (const [p, q] of S) { if ((q - p) / FTW * w < Math.max(3, h * 0.028)) continue; let m = -1; for (let x = p; x < q; x++) if (lo[x] > m) m = lo[x]; o.push([p / FTW * w - fr[4], q / FTW * w - fr[4], h - bd + (m + 1) / FTH * bd - fr[5]]); } return o; }
  /* 腳離地多少（0＝踩著地、1＝騰空）：看這一格最低的地方離站的位置多高；主角還看跳多高、身體有沒有翻過去。起跳、落地各約 5 格淡入淡出。一直飄著的（離地不到 0.25 身高）照舊有人影 */
  const ARM = new WeakMap(); GLR.air = function (im, fr, y, sc, q, B) { if (!HD.on || !GLR.pass || clipN) return 0; let m = ARM.get(q); if (!m) ARM.set(q, m = { n: 0, v: 0, t: -1 }); if (m.n === G.RN) return m.v; const k = G.HERO_H * G.SC.depth(q.y), L = footOf(im, fr); let up = 0; if (L && L.length) { let lo = -1e9; for (const s of L) lo = Math.max(lo, s[2]); up = Math.max(0, q.y - (y + lo * sc)) / k; }
    let T = Math.max(0, Math.min(1, (up - 0.25) / 0.25)); if (q === G.H) { T = Math.max(T, Math.min(1, (G.H.hop || 0) / (k * 0.1))); if (B && Math.abs(B.r) > 0.6) T = 1; } const dt = G.t - m.t; m.v = dt > 20 || dt < 0 ? T : m.v + (T - m.v) * (1 - Math.pow(0.6, Math.max(0, dt))); if (Math.abs(T - m.v) < 0.03) m.v = T; m.t = G.t; m.n = G.RN; return m.v; };
  GLR.foot = function (im, fr, x, y, sc, flip, q, al, ar) { if (!HD.on || !(HD.pl > 0) || !GLR.pass || clipN || ctx.filter !== 'none') return; if (FTQ.get(q) === G.RN) return; FTQ.set(q, G.RN); const L = footOf(im, fr); if (!L || !L.length) return;
    if (!FTI) { FTI = document.createElement('canvas'); FTI.width = FTI.height = 64; const g = FTI.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(18,12,10,1)'); r.addColorStop(0.45, 'rgba(18,12,10,.82)'); r.addColorStop(0.75, 'rgba(18,12,10,.3)'); r.addColorStop(1, 'rgba(18,12,10,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); }
    const z0 = ZF, a0 = ctx.globalAlpha, k = G.HERO_H * G.SC.depth(q.y); let low = -1e9, X0 = 1e9, X1 = -1e9; for (const s of L) { low = Math.max(low, s[2]); X0 = Math.min(X0, s[0]); X1 = Math.max(X1, s[1]); } const up = Math.max(0, q.y - (y + low * sc)), u = Math.min(1, up / (k * 0.5)), A = (al === undefined ? 1 : al) * (1 - 0.72 * u); if (ZF > 0.24) ZF = (Math.round(ZF * 270) % 64) / 270;
    const put = (p, r, b, wk, hk, a) => { const cx = x + (flip ? -1 : 1) * (p + r) / 2 * sc, hw = (r - p) / 2 * sc * wk + k * (0.03 + 0.05 * u), hh = Math.max(k * 0.035, Math.min(k * 0.1, hw * 0.24)) * hk * (1 + u), cy = up > k * 0.06 ? q.y : y + b * sc - hh * 0.12; ctx.globalAlpha = a0 * A * a; ctx.drawImage(FTI, cx - hw, cy - hh, hw * 2, hh * 2); };
    { const r = G.BXF ? Math.abs(G.BXF.r) : 0; ar = Math.max(ar || 0, Math.min(1, r / 0.4)); }   /* 身體斜著（滑步）：腳的位置跟這一格圖對不上，改用整團的 */ if (ar < 0.97) { const A1 = 1 - ar; put(X0, X1, low, 1.2, 1.5, 0.34 * A1); for (const s of L) put(s[0], s[1], s[2], 1.12, 1, 0.72 * A1); }
    if (ar > 0.03) { const h = Math.min(1, (q === G.H ? Math.max(up, G.H.hop || 0) : up) / (k * 1.6)), hw = k * (0.34 - 0.12 * h); ctx.globalAlpha = a0 * (al === undefined ? 1 : al) * ar * (0.62 - 0.34 * h); ctx.drawImage(FTI, x - hw, q.y - hw * 0.3, hw * 2, hw * 0.6); }   /* 騰空：身體正下方一團軟影，越高越小越淡，不跟著身體翻 */ ZF = z0; ctx.globalAlpha = a0; };
  GLR.shade = function (fn) { if (!HD.on || !GLR.pass || clipN || ctx.filter !== 'none') return; const t = TNT; TNT = SHQ; try { fn(); } finally { TNT = t; } };
  /* 水會流的地圖（217 animBuild 的小圖）：畫地面底圖時，水照流向推著走（兩個相位輪流淡入，看不出重來）。樹、草、布不動：把畫好的圖推來推去看起來是扭曲，不是飄動，已拿掉 */
  let ANF = 'uniform sampler2D mA;uniform sampler2D nZ;uniform vec4 mG;uniform vec2 mS;uniform float tw;vec4 txl(vec2 q){'; for (let k = 0; k < NT - 1; k++) ANF += (k ? 'else ' : '') + 'if(vi<' + k + '.5)return textureLod(t' + k + ',q,0.0);'; ANF += 'return textureLod(t' + (NT - 1) + ',q,0.0);}' +
    'vec4 mp(vec2 u){vec2 m=u*mG.xz+mG.yw,s=mG.xz;vec4 a=textureLod(mA,m,0.0);if(a.r<0.01)return tx(u);float T=tw;' +
    'float w=a.r;vec2 f=a.gb*2.0-1.0;float v=a.a,sm=1.0-step(0.15,v),L=sm>0.5?12.0:mix(9.0,30.0,smoothstep(0.35,0.95,v)),sp=sm>0.5?0.22:mix(0.16,0.95,v*v),R=sm>0.5?3.0:mix(2.4,1.2,v);float p1=fract(T*sp),p2=fract(p1+0.5);' +
    'vec2 n=textureLod(nZ,m*vec2(5.0,8.0)+vec2(T*0.021,-T*0.016),0.0).rg-0.5;vec2 e1=-f*(p1-0.5)*L+n*R*2.0,e2=-f*(p2-0.5)*L-n*R*2.0;if(sm>0.5)return tx(u+n*vec2(7.0,2.4)*w/mS/s);vec4 c=tx(u+e1*w/mS/s);' +
    'c=mix(c,txl(u+e2*w/mS/s),abs(p1*2.0-1.0));if(sm<0.5){vec2 Q=m*mS;float g=textureLod(nZ,Q*vec2(0.0052,0.019)+vec2(T*0.017+f.x*T*0.02,-T*0.011),0.0).r+textureLod(nZ,Q*vec2(0.0091,0.031)-vec2(T*0.013,T*0.008),0.0).g-1.0;float lu=dot(c.rgb,vec3(0.33));c.rgb*=1.0+clamp(g,-0.22,0.22)*0.75*smoothstep(0.12,0.5,lu)*w*(1.0-0.6*smoothstep(0.7,0.95,v));}return c;}';
  let ANT = null, ANU = null;
  function animBegin() { HD.an = null; const M = G.MAPFX, D = G.SAVE && G.SAVE.data, n0 = noiseTex(); for (let u = 0; u < 10; u++) { gl.activeTexture(gl.TEXTURE0 + u); gl.bindTexture(gl.TEXTURE_2D, n0); } gl.activeTexture(gl.TEXTURE0);   /* 上一個畫面收尾時這幾個位置放的是畫布本身的圖，不換掉就會「邊讀邊寫」整張畫不出來 */
    if (!M || !M.animOf || (G.AQ && G.AQ.lv >= 2) || (D && D.amb === 0) || HD.noAn) return; const A = M.animOf(); if (!A || A.none) return; const p = UH.p; if (!ANU || ANU.p !== p) { ANU = { p }; for (const k of ['mA', 'nZ', 'mG', 'mS', 'tw']) ANU[k] = gl.getUniformLocation(p, k); }
    if (!ANT || ANT.c !== gl) ANT = { c: gl, v: -1, a: null }; gl.activeTexture(gl.TEXTURE0 + 8); if (ANT.v !== A.v) { if (!ANT.a) ANT.a = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, ANT.a); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, A.w, A.h, 0, gl.RGBA, gl.UNSIGNED_BYTE, A.A); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); for (const [x, y] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, x, y); ANT.v = A.v; }
    gl.bindTexture(gl.TEXTURE_2D, ANT.a); gl.uniform1i(ANU.mA, 8); gl.activeTexture(gl.TEXTURE0 + 9); gl.bindTexture(gl.TEXTURE_2D, n0); gl.uniform1i(ANU.nZ, 9); gl.activeTexture(gl.TEXTURE0); gl.uniform2f(ANU.mS, A.W, A.H); gl.uniform1f(ANU.tw, (G.t || 0) / 60); HD.an = A; }
  GLR.mapGround = (im, e, ks) => { const A = HD.an; if (!A || !HD.on || !GLR.pass || TNT) return false; gl.uniform4f(ANU.mG, im.width / (ks * A.W), -e / (ks * A.W), im.height / (ks * A.H), 0); TNT = MGQ; return true; };
  /* 一張圖的明暗、色溫微調：q＝{ c: [紅, 綠, 藍 各加幾成], w: -0.001 }（215 的葉子用，每片不一樣），null＝還原 */
  GLR.tone = q => { TNT = q || null; };
  GLR.mapEnd = () => { TNT = null; }; const MGQ = { c: [0, 0, 0], w: -4 };
  function initHD() { NTX = null; ANT = null; ANU = null; progH = null; hf = null; htx = {}; HP = null; if (!GL2) return; try {
      const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
      const link = (v, f, bind) => { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, v)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, f)); if (bind) bind(p); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); return p; };
      const v3 = '#version 300 es\n' + VS.replace(/attribute /g, 'in ').replace(/varying /g, 'out ').replace('void main(){', 'out float vz;out float vs;void main(){').replace('vd=step(15.5,i);vi=i-16.0*vd;', 'float i0=floor(i+0.001);vd=step(15.5,i0);vi=i0-16.0*vd;').replace('vk=k;', 'vk=k;float zf=floor((i-i0)*1080.0+0.5)*0.25;vs=floor(zf/64.0+0.001);vz=(zf-64.0*vs)/63.0;');
      const f3 = '#version 300 es\n' + FS.replace(/varying /g, 'in ').replace(/texture2D/g, 'texture').replace('precision mediump float;', 'precision highp float;').replace('void main(){vec4 c=tx(vu);', ANF + 'in float vz;in float vs;layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;void main(){vec4 c=vk.w<-3.5?mp(vu):tx(vu);')
        .replace('gl_FragColor=vec4(c.rgb*va,c.a*va*(1.0-vd));', 'if(vk.w<-2.5&&vk.w>-3.5){float e=c.a*va;o0=vec4(0.0);o1=vec4(vz*e,0.0,0.0,e);return;}if(vk.w<-1.5&&vk.w>-3.5){o0=vec4(0.0);o1=vec4(0.0,0.0,c.a*va,0.0);return;}float al=c.a*va*(1.0-vd);o0=vec4(c.rgb*va,al);if(vs>2.5){o1=vec4(0.0,0.18*min(1.0,c.a*va*2.5),0.0,0.0);return;}float zw=step(0.004,vz+vs)*al;if(vs>1.5)zw*=smoothstep(0.4,0.8,al);o1=vec4(vz*zw,min(1.0,vs*0.5)*zw+vd*max(c.r,max(c.g,c.b))*va*0.9,step(1.5,vs)*zw+vd*max(c.r,max(c.g,c.b))*va*0.9,zw);');
      progH = link(v3, f3, p => { gl.bindAttribLocation(p, aP, 'p'); gl.bindAttribLocation(p, aU, 'u'); gl.bindAttribLocation(p, aA, 'a'); gl.bindAttribLocation(p, aI, 'i'); gl.bindAttribLocation(p, aK, 'k'); });
      gl.useProgram(progH); for (let k = 0; k < NT; k++) gl.uniform1i(gl.getUniformLocation(progH, 't' + k), k); UH = uni(progH);
      const V = '#version 300 es\nin vec2 q;out vec2 v;void main(){v=q*0.5+0.5;gl_Position=vec4(q,0.0,1.0);}', H = '#version 300 es\nprecision highp float;in vec2 v;out vec4 o;';
      /* 糊多少（像素）：遠近差超過一段才開始；人物、敵人只糊一點點 */
      const COC = 'uniform sampler2D z;uniform vec4 kf;uniform vec4 kn;uniform float pf;float coc(vec2 p){vec4 t=texture(z,p);float d=t.r-0.508;float f=clamp((-d-kf.y)/kf.z,0.0,1.0)*kf.x;float n=clamp((d-kn.y)/kn.z,0.0,1.0)*kn.x;float tl=max(clamp((p.y-0.78)/0.22,0.0,1.0),clamp((0.08-p.y)/0.08,0.0,1.0))*kf.w;return max(max(f,n),tl)*(1.0-min(1.0,t.g*2.0)*(0.93-pf*(1.0-step(0.6,t.g))));}';
      const mk = (f, names) => { const p = link(V, H + f, x => gl.bindAttribLocation(x, 0, 'q')), u = { p }; for (const n of names) u[n] = gl.getUniformLocation(p, n); return u; };
      HP = { dn: mk(COC + 'uniform sampler2D s;uniform vec2 px;void main(){vec4 a=vec4(0.0);for(int i=0;i<4;i++){vec2 p=v+px*vec2(i<2?-0.5:0.5,(i==0||i==2)?-0.5:0.5);float w=clamp(coc(p)/2.0,0.03,1.0);a+=vec4(texture(s,p).rgb*w,w);}o=a*0.25;}', ['s', 'z', 'px', 'kf', 'kn', 'pf']),
        bl: mk('uniform sampler2D s;uniform vec2 d;void main(){vec4 a=texture(s,v)*0.2042;a+=(texture(s,v+d*1.407)+texture(s,v-d*1.407))*0.3040;a+=(texture(s,v+d*3.294)+texture(s,v-d*3.294))*0.0939;o=a;}', ['s', 'd']),
        br: mk('uniform sampler2D s;uniform vec2 th;void main(){vec4 t=texture(s,v);vec3 c=t.rgb/max(t.a,0.001);float l=dot(c,vec3(0.33));float w=clamp((c.r-c.b)*1.9,0.0,1.0);float k=clamp((mix(l,c.r,th.y)-th.x)/0.32,0.0,1.0)*mix(1.0,w,th.y);o=vec4(c*c*k,k);}', ['s', 'th']),
        lp: (() => { const p = link('#version 300 es\nin vec2 q;uniform vec2 c[4];out vec2 l;out vec2 v;void main(){vec2 t=q*0.5+0.5;vec2 P=mix(mix(c[0],c[1],t.x),mix(c[2],c[3],t.x),t.y);l=q;v=vec2(P.x,1.0-P.y);gl_Position=vec4(P.x*2.0-1.0,1.0-P.y*2.0,0.0,1.0);}',
            '#version 300 es\nprecision highp float;in vec2 l;in vec2 v;out vec4 o;uniform sampler2D z;uniform vec4 pm;uniform vec3 col;void main(){vec4 t=texture(z,v);float d=t.r-pm.x;if(pm.y<0.5){float k=max(0.0,1.0-length(l));k=k*k*(1.0-smoothstep(0.12,0.46,d))*(1.0-smoothstep(0.1,0.36,-d));o=vec4(col*k*pm.z*0.25,0.0);}else{vec2 e=smoothstep(vec2(0.0),vec2(0.14),1.0-abs(l));o=vec4(0.0,0.0,0.0,e.x*e.y*(1.0-min(1.0,t.g*2.0))*(1.0-smoothstep(0.04,0.11,abs(d)*pm.w))*pm.z);}}', x => gl.bindAttribLocation(x, 0, 'q')), u = { p }; for (const n of ['c', 'z', 'pm', 'col']) u[n] = gl.getUniformLocation(p, n); return u; })(),
        fi: mk(COC + 'uniform sampler2D lm;uniform float nt;uniform sampler2D fg;uniform vec4 fz;uniform vec4 fc;uniform float fh;uniform float sd;uniform sampler2D mk;uniform vec4 pl;uniform float dn2;uniform sampler2D nz;uniform vec4 dm;uniform vec4 dk;uniform vec4 dn;uniform sampler2D s;uniform sampler2D b1;uniform sampler2D b2;uniform sampler2D b3;uniform sampler2D b4;uniform vec2 px;uniform vec3 am;uniform vec3 su;uniform vec4 pr;float P9(vec2 q){vec4 t=texture(z,q);return t.g-t.b;}float S9(vec2 q){vec4 t=texture(z,q);return max(0.0,t.b-t.g);}void main(){float r=(coc(v)*2.0+coc(v+px*vec2(2.5,0.0))+coc(v-px*vec2(2.5,0.0))+coc(v+px*vec2(0.0,2.5))+coc(v-px*vec2(0.0,2.5)))/6.0;' +
          'vec4 t1=texture(b1,v),t2=texture(b2,v);vec3 c=texture(s,v).rgb;c=mix(c,t1.rgb/max(t1.a,0.002),clamp(r/2.1,0.0,1.0));c=mix(c,t2.rgb/max(t2.a,0.002),clamp((r-2.1)/4.6,0.0,1.0));' +
          'float sh=0.0;for(int i=0;i<8;i++){float a=float(i)*0.785;sh+=S9(v+px*vec2(cos(a),sin(a))*3.2);}sh=min(1.0,(sh+S9(v)*2.0)/10.0);float g9=texture(z,v).g;float ch=min(1.0,g9*2.0);vec4 lt=texture(lm,v);vec3 wm=lt.rgb*4.0*(1.0-0.8*sh*(1.0-ch));' +
          'vec3 L=c*c;float ux=mix(v.x,1.0-v.x,sd);float sun=clamp(1.30-0.85*ux-0.40*(1.0-v.y),0.08,1.3);sun=mix(sun,max(sun,0.95),ch)*(1.0-pr.x*sh);vec4 g3=texture(b3,v),g4=texture(b4,v);float gl=(g3.a*1.1+g4.a*6.0)*pr.y*(1.0-0.75*clamp(g3.a*1.3,0.0,1.0));' +
          'float dsh=0.0;float ry=0.0;if(dm.x>0.0){float Y8=1.0-v.y,s8=max(dk.x,1.0-dk.z*(dk.w-Y8));vec2 w8=vec2(dk.y+(v.x-0.5)*dn.x/s8,Y8<dn.w?dn.z-(dn.w-Y8)*dn.y/dk.x:dm.w-(1.0/s8-1.0)*dn.y*0.0-(1.0/s8-1.0)*350.0);float c1=texture(nz,vec2(w8.x/2600.0-dm.y*0.00006,w8.y/1500.0+dm.y*0.00002)).r;dsh=0.34*smoothstep(0.5,0.74,c1)*dm.x*(1.0-0.35*ch);sun*=1.0-dsh;if(dm.z>0.0){float q8=v.x+(1.0-v.y)*mix(-0.42,0.42,sd);float b8=texture(nz,vec2(q8*0.55+dm.y*0.000025,0.31)).r*0.65+texture(nz,vec2(q8*1.9-dm.y*0.00004,0.77)).g*0.45;ry=dm.z*dm.x*smoothstep(0.5,0.82,b8)*smoothstep(0.02,0.75,v.y)*(1.0-0.55*smoothstep(0.35,1.0,mix(v.x,1.0-v.x,sd)))*(1.0-0.5*ch);}}vec3 lit=am+su*sun+vec3(1.9,1.12,0.5)*clamp(gl,0.0,1.25)+wm;lit*=1.0-pr.x*pr.y*0.85*sh*(1.0-ch);vec3 D=mix(L,L*sqrt(max(L,vec3(0.0)))*1.12,0.3*(1.0-pr.y));D*=lit*(1.0+0.45*g3.a*pr.y);' +
          /* 白天的圖轉成晚上：顏色抽掉一半、亮的地方壓下來 → 乘月光（越遠越暗）和燈光；窗戶自己發亮；招式、火、光柱（g9 高的）保持原本的亮度 */
          'if(nt>0.0){float Y=dot(L,vec3(0.25,0.6,0.15));vec3 n=mix(vec3(Y),L,0.6);n=n/(1.0+1.25*n);n*=0.6+0.85*n;float d9=clamp((0.508-texture(z,v).r)*2.2,0.0,1.0)*(1.0-ch);vec3 mo=vec3(0.2,0.285,0.56)*(1.12-0.3*ux)*(1.0-0.42*d9)*(1.0-pr.x*sh*(1.0-ch));float w9=clamp(wm.r*0.8,0.0,1.0);vec3 N=n*(mo*(0.86-0.55*w9)*(1.0+0.55*ch*(1.0-w9))+wm*0.78)*1.5+wm*0.012+(c*c*vec3(3.1,1.75,0.62)+vec3(0.16,0.075,0.018))*lt.a+vec3(0.006,0.010,0.026)*d9;' +
          'float mx=max(c.r,max(c.g,c.b)),mn=min(c.r,min(c.g,c.b));float e=smoothstep(0.52,0.95,g9)*smoothstep(0.22,0.62,mx)*(0.4+0.6*max(smoothstep(0.08,0.4,(mx-mn)/max(mx,0.01)),smoothstep(0.8,0.96,mx)));N=mix(N,c*c*1.05,e);float p8=P9(v),g8=smoothstep(0.02,0.1,p8)*(1.0-smoothstep(0.4,0.48,p8));N+=g8*(vec3(0.34,0.035,0.025)*smoothstep(0.12,0.4,c.r-max(c.g,c.b))+vec3(0.04,0.14,0.36)*smoothstep(0.02,0.16,c.b-c.r));D=mix(D,N,nt);}' +
          'if(dm.x>0.0){float y8=dot(L,vec3(0.3,0.55,0.15));float y9=dot(D,vec3(0.3,0.55,0.15));D*=1.0-dm.x*0.24*smoothstep(0.22,0.75,y9)*(1.0-0.5*ch);D+=vec3(0.15,0.125,0.075)*ry;}' +
          /* 人物光：不用補圖。人物輪廓糊開當成高低，算出每一點朝哪邊；朝光的那側亮、背光那側暗，輪廓朝光的邊再亮一條 */
          'if(pl.x>0.0){float p9=P9(v);float pm=smoothstep(0.3,0.46,p9)*(1.0-smoothstep(0.56,0.7,p9));if(pm>0.0){vec2 e=px*pl.y*5.0;float mR=texture(mk,v+vec2(e.x,0.0)).r,mL=texture(mk,v-vec2(e.x,0.0)).r,mU=texture(mk,v+vec2(0.0,e.y)).r,mD=texture(mk,v-vec2(0.0,e.y)).r;vec2 n=vec2(mL-mR,mD-mU);' +
          /* 衣褶、肌肉、甲片的起伏：直接從人物圖的明暗即時算（法線貼圖的效果，不用多一張圖）；隔壁點不是人物就不算 */
          'if(dn2>0.0){vec3 kw=vec3(0.3,0.55,0.15);vec2 q1=px*pl.y*1.2,q2=px*pl.y*3.2;float l0=dot(c,kw);float gs=0.0;vec2 dt=vec2(0.0);for(int i=0;i<8;i++){vec2 u=i<4?q1:q2;float w=i<4?0.55:0.9;int j=i-(i/4)*4;vec2 o=j==0?vec2(1.0,0.0):j==1?vec2(-1.0,0.0):j==2?vec2(0.0,1.0):vec2(0.0,-1.0);vec2 pq=v+o*u;float gq=P9(pq);float ok9=smoothstep(0.38,0.47,gq)*(1.0-smoothstep(0.56,0.7,gq));dt-=o*(dot(texture(s,pq).rgb,kw)-l0)*ok9*w;}n+=dt*dn2;}' +
          'vec2 h=px*14.0*pl.y;float lR=dot(texture(lm,v+vec2(h.x,0.0)).rgb,vec3(0.4)),lL=dot(texture(lm,v-vec2(h.x,0.0)).rgb,vec3(0.4)),lU=dot(texture(lm,v+vec2(0.0,h.y)).rgb,vec3(0.4)),lD=dot(texture(lm,v-vec2(0.0,h.y)).rgb,vec3(0.4));vec2 gd=vec2(lR-lL,lU-lD);float gl9=length(gd);vec2 dl=gl9>0.0004?gd/gl9:vec2(0.0);float lp=min(1.6,dot(wm,vec3(0.4)));' +
          'vec2 ds=normalize(vec2(pl.z,1.0));float kn9=pl.w;D*=1.0+pl.x*(clamp(dot(n,ds)*1.5,-0.42,0.5)*mix(0.75,0.5,kn9)+clamp(dot(n,dl)*1.7,-0.45,0.8)*min(1.0,lp)*0.9);' +
          'vec2 w1=px*pl.y*0.9,w2=px*pl.y*1.8;float r1=0.5*(2.0-smoothstep(0.05,0.45,P9(v+ds*w1))-smoothstep(0.05,0.45,P9(v+ds*w2))),r2=gl9>0.0004?0.5*(2.0-smoothstep(0.05,0.45,P9(v+dl*w1))-smoothstep(0.05,0.45,P9(v+dl*w2))):0.0;r1*=1.0-0.85*min(1.0,lp*1.3);' +
          'vec2 w3=px*pl.y*1.5;float r3=1.0-smoothstep(0.12,0.4,P9(v-ds*w3));D*=1.0-pl.x*pm*0.5*r3*(1.0-r1);float mm=texture(mk,v).r;vec4 b9=texture(b2,v);D=mix(D,pow(b9.rgb/max(b9.a,0.002),vec3(2.0))*lit,pl.x*pm*0.16*(1.0-smoothstep(0.42,0.7,mm)));D+=pl.x*pm*(r1*(1.0-0.3*kn9)*(D*1.1+mix(vec3(0.26,0.2,0.12),vec3(0.09,0.14,0.28),kn9))+r2*min(vec3(1.0),wm)*(D*1.3+0.12));}}' +
          /* 霧：比這一片霧遠的才被蓋到；地上的預警圈、招式少蓋一點；白天照太陽、晚上照月光，燈旁邊的霧被燈染亮 */
          'if(fc.a>0.0){float z9=texture(z,v).r;vec4 fw=texture(fg,v)*smoothstep(vec4(-0.02),vec4(0.13),fz-vec4(z9));float fa=1.0-(1.0-fw.x)*(1.0-fw.y)*(1.0-fw.z)*(1.0-fw.w);fa=1.0-(1.0-fa)*(1.0-fh*clamp((0.49-z9)*2.6,0.0,1.0)*(1.0-ch*0.4));float k9=g9-texture(z,v).b;fa*=(1.0-0.7*smoothstep(0.02,0.1,k9)*(1.0-smoothstep(0.4,0.48,k9)))*(1.0-0.7*smoothstep(0.52,0.95,g9));vec3 F=fc.rgb*(1.0+0.22*(sun-0.8)*(1.0-nt)*(1.0-pr.y))+lt.rgb*mix(0.35,0.62,nt)+(g3.rgb*0.35+g4.rgb*0.9)*pr.y;D=mix(D,F,fa*fc.a);}' +
          'L=D+(g3.rgb*0.55+g4.rgb*1.1)*pr.z;' +
          'vec2 q=v*2.0-1.0;L*=1.0-clamp(q.x*q.x*0.55+q.y*q.y*0.5-0.28,0.0,1.0)*0.7;float pk=max(L.r,max(L.g,L.b));L*=(1.0+pk*0.1)/(1.0+pk*0.42)*1.3;float m=dot(L,vec3(0.333));L=max(vec3(0.0),m+(L-m)*1.08);o=vec4(mix(c,sqrt(L),pr.w),1.0);}', ['s', 'z', 'b1', 'b2', 'b3', 'b4', 'px', 'kf', 'kn', 'am', 'su', 'pr', 'lm', 'nt', 'pf', 'fg', 'fz', 'fc', 'fh', 'sd', 'mk', 'pl', 'dn2', 'nz', 'dm', 'dk', 'dn']),
        pm: mk('uniform sampler2D z;void main(){vec4 t=texture(z,v);float g=t.g-t.b;o=vec4(smoothstep(0.2,0.45,g)*(1.0-smoothstep(0.6,0.8,g)));}', ['z']),
        /* 霧：一片一片立在地上（離得近遠不同的四排），每一片的濃淡各存一個頻道，不管前後；前後在最後合成時用遠近比：站在霧前面的人擋住霧，站在後面的被霧蓋住 */
        fo: mk('uniform sampler2D n;uniform vec4 gy;uniform vec4 gh;uniform vec4 ox;uniform vec4 kx;uniform vec4 al;uniform float tm;uniform vec4 hr;float sh(float g,float h,float o,float k,float a,float s){float y=(g-(1.0-v.y))/h;if(a<0.004||y<-0.12||y>1.0)return 0.0;float x=(o+v.x*k)/980.0;float n1=texture(n,vec2(x-tm*0.0002+s*0.37,y*0.36+s*0.21+tm*0.00005)).r,n2=texture(n,vec2(x*1.7+tm*0.00016+s*0.63+n1*0.14,y*0.62-tm*0.00012+s*0.47+n1*0.1)).g;float c=smoothstep(0.26,0.86,n1*0.55+n2*0.55-y*0.16);return a*c*smoothstep(-0.1,0.34,y)*(1.0-smoothstep(0.2,1.0,y));}'+
          'void main(){vec4 r=vec4(sh(gy.x,gh.x,ox.x,kx.x,al.x,0.0),sh(gy.y,gh.y,ox.y,kx.y,al.y,1.0),sh(gy.z,gh.z,ox.z,kx.z,al.z,2.0),sh(gy.w,gh.w,ox.w,kx.w,al.w,3.0));vec2 d=(vec2(v.x,1.0-v.y)-hr.xy)*hr.zw;o=r*(1.0-0.5*exp(-dot(d,d)));}', ['n', 'gy', 'gh', 'ox', 'kx', 'al', 'tm', 'hr']) };
      gl.useProgram(prog); } catch (x) { console.warn('hd2', x); progH = null; HP = null; hdBad = 1; gl.useProgram(prog); } }
  const uni = p => ({ p, r: gl.getUniformLocation(p, 'r'), ts: gl.getUniformLocation(p, 'ts'), cm: gl.getUniformLocation(p, 'cm'), co: gl.getUniformLocation(p, 'co'), uf: gl.getUniformLocation(p, 'uf') });
  const useP = u => { gl.useProgram(u.p); uR = u.r; uTS = u.ts; uCM = u.cm; uCO = u.co; uF = u.uf; };
  const mkT = (w, h) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b); return t; };
  function hdFree() { if (!hf) return; for (const k in htx) { gl.deleteTexture(htx[k].t); if (htx[k].f) gl.deleteFramebuffer(htx[k].f); } gl.deleteFramebuffer(hf); hf = null; htx = {}; }
  function hdBuf() { const W = gc.width, H = gc.height; if (hf && htx.c.w === W && htx.c.h === H) return true; hdFree(); const T = (k, d, fb) => { const w = Math.max(1, Math.round(W / d)), h = Math.max(1, Math.round(H / d)), t = mkT(w, h); let f = null; if (fb) { f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); } htx[k] = { t, f, w, h }; };
    T('c', 1); T('z', 1); T('a1', 2, 1); T('b1', 2, 1); T('a2', 4, 1); T('b2', 4, 1); T('a3', 8, 1); T('b3', 8, 1); T('a4', 16, 1); T('b4', 16, 1); T('lm', 4, 1); T('fg', 4, 1); T('pm', 4, 1); T('pn', 4, 1);
    hf = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, hf); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, htx.c.t, 0); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, htx.z.t, 0); gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) { gl.bindFramebuffer(gl.FRAMEBUFFER, null); hdFree(); hdBad = 1; return false; } return true; }
  /* 焦點（r3.869.0）：平常對準主角那一排。說話時對準正在說話的人（56 SC.speaker），背景更糊、離焦點遠的人也跟著糊一點；大招、奧義、秘傳時對準出招的地方，背景糊到最大、敵人照樣清楚；劇情鏡頭看向哪裡就對準哪裡。慢慢移過去，不會跳 */
  function focStep(snap) { const H9 = G.H, D = G.DLG, C = G.CINE, L = G.CAMLOOK, a = H9.act && H9.act.mvx; let y = H9.y, k = 0, p = 0, r = 0, v = 0.07; HD.lk = 0;
    if ((C && C.on) || (a && a.hd)) { k = 1; v = 0.2; if (C && C.on && C.f) { const q = C.f(); if (q && q[1]) { const g = q[2] === undefined ? q[1] : q[2]; if (Math.abs(g - y) < 260) y = g; } } HD.mv = 1; }
    else { HD.mv = 0; if (D && D.active()) { const o = SC9.speaker && SC9.speaker(); k = 1; p = 1; if (o) { r = Math.abs(o.y - y) * 0.42; y = y + (o.y - y) * 0.62; } } else if (L && !L.dl && typeof L.y === 'number') { y = L.y; k = 0.7; p = 0.6; r = 60; HD.lk = 1; } else if (G.STORY && G.STORY.cut) { k = 0.5; p = 0.5; } }
    if (snap || HD.fy === undefined) { HD.fy = y; HD.fK = k; HD.fp = p; HD.fr = r; return; } HD.fy += (y - HD.fy) * v; HD.fK += (k - HD.fK) * (k > HD.fK ? v : 0.05); HD.fp += (p - HD.fp) * 0.06; HD.fr += (r - HD.fr) * 0.08; }
  const SC9 = G.SC;
  /* 一格開始：決定這格開不開；打鬥時（附近有敵人）糊的程度慢慢減半，看得清楚遠處的敵人 */
  function hdBegin() { const v = hdWant(); HD.on = v && progH && hdBuf() ? v : 0; HD.hs = 0; HD.fg = 0; ZF = 0; if (!HD.on) { if (!v && hf) hdFree(); return false; } { const M = G.MAPFX, id = G.SC.id, T = M && M.dark ? M.dark() : 0, cut = HD.sid !== id || G.SC.trans || (G.ENDING && G.ENDING.cine && G.ENDING.cn.v > 0.98); focStep(cut); if (cut) { HD.sid = id; HD.ntk = T; } else HD.ntk += Math.max(-0.02, Math.min(0.02, T - HD.ntk)); skStep(cut); HD.day = HDL[hdPre()]; if (SKY.on && !HD.day.gl) { const X = M && M.wxL && M.wxL(); HD.day = { am: SKY.am, su: SKY.su, sh: HD.day.sh * (X ? X.sh : 1), gl: 0, bl: HD.day.bl }; } { const q = G.AQ && G.AQ.lv >= 2 ? 0 : HD.pf !== undefined ? HD.pf : HD.on === 1 ? 1 : HD.on === 2 ? 0.7 : 0; HD.dy = q; HD.pl = HD.pf !== undefined ? HD.pf : [0, 1, 0.7][GLR.hdSet()] || 0; }   /* 人物光只看「立體模型感」設定（標準 1、淡 0.7、關 0），自動畫質、合戰都不會關掉它；白天光（全畫面的雲影、光束）在自動畫質降到 2 級時先關（HD.pf＝測試用） */ HD.pre = HD.ntk > 0.01 ? HDL.moon : HD.day; }   /* 劇情指定的暗度（0～1）是給舊的壓暗用的，這裡只取一點：太淺會像黃昏 */ HD.fk = G.OCC && G.OCC.on && G.OCC.on(G.SC.id) ? 1 : 0.68;   /* 沒分層的地圖，後面的房子整片一起糊：淡一點 */
    const H9 = G.H, near = (G.BOSS && G.BOSS.enc && !G.BOSS.enc.done) || G.E.some(e => e.st !== 'dead' && e.hp > 0 && !e.ally && !e.train && !(e.delay > 0) && Math.abs(e.x - H9.x) < 620 && Math.abs(e.y - H9.y) < 420); HD.nr = near; HD.k += ((HD.mv ? 1.2 : near ? 0.5 : 1) - HD.k) * (HD.mv ? 0.16 : 0.05); fogStep(near);
    useP(U0); gl.uniform2f(uR, gc.width, gc.height); useP(UH); gl.uniform2f(uR, gc.width, gc.height); gl.bindFramebuffer(gl.FRAMEBUFFER, hf); gl.clearBufferfv(gl.COLOR, 0, [13 / 255, 11 / 255, 16 / 255, 1]); gl.clearBufferfv(gl.COLOR, 1, [0.508, 0, 0, 1]); if (HD.an) HD.an.lk = null; animBegin(); return true; }
  /* 霧的濃淡：每張圖本來就有霧量（217 的表），0.1 以下＝沒有；晚上加一點，打鬥時減半，屋裡沒有。HD.fg＝這一格有新的霧（215 的舊霧帶就不畫） */
  const FOGC = { day: [0.62, 0.66, 0.7], cool: [0.5, 0.56, 0.64], night: [0.07, 0.095, 0.17], dark: [0.1, 0.11, 0.17], under: [0.12, 0.085, 0.16], violet: [0.17, 0.12, 0.24], swamp: [0.42, 0.52, 0.42], snow: [0.72, 0.77, 0.85], warm: [0.68, 0.64, 0.56], dusk: [0.6, 0.47, 0.42], moon: [0.05, 0.075, 0.16] };
  let NTX = null; const F4 = { gy: new Float32Array(4), gh: new Float32Array(4), ox: new Float32Array(4), kx: new Float32Array(4), al: new Float32Array(4), z: new Float32Array(4) };
  /* 霧的花紋：上下左右接得起來的雲紋，開機算一次 */
  function noiseTex() { if (NTX && NTX.c === gl) return NTX.t; const N = 256, D = new Uint8Array(N * N * 4), f = s0 => { const A = new Float32Array(N * N); let w = 0.5, m = 0; for (let c = 4, o = 0; o < 5; o++, c *= 2, w *= 0.5) { m += w; const R = []; let sd = s0 * 7919 + o * 104729; for (let i = 0; i < c * c; i++) { sd = (sd * 1103515245 + 12345) & 0x7fffffff; R.push(sd / 0x7fffffff); }
        for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const X = x / N * c, Y = y / N * c, i = X | 0, j = Y | 0, u = X - i, v = Y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), i1 = (i + 1) % c, j1 = (j + 1) % c; A[y * N + x] += w * ((R[j * c + i] * (1 - a) + R[j * c + i1] * a) * (1 - b) + (R[j1 * c + i] * (1 - a) + R[j1 * c + i1] * a) * b); } } let lo = 9, hi = -9; for (const v of A) { if (v < lo) lo = v; if (v > hi) hi = v; } for (let i = 0; i < A.length; i++) A[i] = (A[i] - lo) / (hi - lo); return A; };
    const a = f(3), b = f(11); for (let i = 0; i < N * N; i++) { D[i * 4] = a[i] * 255; D[i * 4 + 1] = b[i] * 255; D[i * 4 + 3] = 255; } GLR.nzD = D;   /* 215 的粒子跟樹葉吹同一陣風 */ const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, N, N, 0, gl.RGBA, gl.UNSIGNED_BYTE, D); gl.generateMipmap(gl.TEXTURE_2D);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.REPEAT], [gl.TEXTURE_WRAP_T, gl.REPEAT]]) gl.texParameteri(gl.TEXTURE_2D, k, v); NTX = { t, c: gl }; return t; }
  function fogStep(near) { const A = G.AMBX, M = G.MAPFX, P = SC9.P3; let a = 0; if (HD.on < 3 && A && A.on !== false && G.SAVE.data.amb !== 0 && A.fogN !== 0 && P && P.w > 0.5 && !(M && M.indoor && M.indoor(SC9.id))) { const n = HD.ntk || (/night|dark/.test(hdPre()) ? 0.6 : 0); a = Math.max(0, Math.min(1, ((A.fog || 0) - 0.09) / 0.34 + 0.16 * n)); }
    HD.fT = (HD.fT || 0) + 1 + Math.min(4, Math.abs((A && A.wind) || 0) * 1.6); const t = a * (near ? 0.55 : HD.lk ? 0.4 : 1);   /* 鏡頭特地看過去的東西，不要被霧蓋住 */ HD.fa = HD.fS !== SC9.id ? t : HD.fa + (t - HD.fa) * 0.03; HD.fS = SC9.id; HD.fg = HD.on < 3 && P && P.w > 0.5 && !(A && A.fogN === 0) ? 1 : 0; }
  function fogPass(t, go, bind) { if (!(HD.fg && HD.fa > 0.02)) return 0; const P = HP.fo, P3 = SC9.P3, H9 = G.H; const h0 = SC9.toScreen(H9.x, H9.y, H9.y), S = 190, yt = P3.yt || 0, c = (HD.fy - yt - 10) / S, Hs = HD.hs || P3.s(HD.fy), i0 = Math.floor(c) - 1;
    for (let i = i0; i < i0 + 4; i++) { const k = ((i % 4) + 4) % 4, y = yt + 10 + i * S, w = i < 0 || y > SC9.def.h ? 0 : Math.min(1, Math.max(0, (2 - Math.abs(i - c)) / 0.6)), s = P3.s(y), z = P3.Z * s, fr = y > H9.y ? 0.72 : 1; F4.gy[k] = P3.Y(y) / G.LH; F4.gh[k] = (70 + 95 * HD.fa) * fr * z / G.LH; F4.ox[k] = P3.cx(s) - G.LW / 2 / z + i * 137; F4.kx[k] = G.LW / z; F4.al[k] = w * (0.3 + 0.5 * HD.fa) * Math.min(1, HD.fa * 5) * fr; F4.z[k] = Math.max(1, Math.min(63, 32 + Math.log(s / Hs) * 62)) / 63; }
    gl.useProgram(P.p); bind(0, noiseTex()); gl.uniform1i(P.n, 0); for (const k of ['gy', 'gh', 'ox', 'kx', 'al']) gl.uniform4fv(P[k], F4[k]); gl.uniform1f(P.tm, HD.fT); const r = G.HERO_H * SC9.zAt(H9.y) * 0.9; gl.uniform4f(P.hr, h0.x / G.LW, (h0.y - r * 0.45) / G.LH, G.LW / r, G.LH / r); go(P, t.fg); return 1; }
  /* 這一格的光：地圖上的燈和窗（217 MF.lampNow）＋招式、火（GLR.light／flash）。HD.ls 留給下一格算人影 */
  const LCC = new Float32Array(8), WARM = [2.75, 1.62, 0.62];
  function lightPass(t, go, bind) { const P = HP.lp, W = gc.width, H = gc.height, q = W / G.LW, M = G.MAPFX, P3 = G.SC.P3, Hy = HD.hs || (P3 && P3.w > 0.002 ? P3.s(G.H.y) : 1), zOf = g => P3 && P3.w > 0.002 ? Math.max(1, Math.min(63, 32 + Math.log(P3.s(g) / Hy) * 62)) / 63 : 0.508, ls = HD.ls = [], lay9 = !!(G.OCC && G.OCC.on(G.SC.id));   /* 沒拆開的圖：窗前面只會有人，不用比遠近 */
    gl.bindFramebuffer(gl.FRAMEBUFFER, t.lm.f); gl.viewport(0, 0, t.lm.w, t.lm.h); gl.clearBufferfv(gl.COLOR, 0, [0, 0, 0, 0]); gl.useProgram(P.p); bind(1, t.z.t); gl.uniform1i(P.z, 1); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); let n = 0;
    const quad = (c, z, kind, I, col) => { for (let i = 0; i < 8; i++) LCC[i] = c[i]; gl.uniform2fv(P.c, LCC); gl.uniform4f(P.pm, z, kind, I, lay9 ? 1 : 0); gl.uniform3fv(P.col, col); gl.drawArrays(gl.TRIANGLES, 0, 6); n++; };
    const lamp = (X, Y, r, z, I, col) => { const rx = r * q / W, ry = r * q * 0.68 / H, x = X * q / W, y = Y * q / H; if (x + rx < 0 || x - rx > 1 || y + ry < 0 || y - ry > 1) return; quad([x - rx, y - ry, x + rx, y - ry, x - rx, y + ry, x + rx, y + ry], z, 0, I, col); };
    const LK = HD.pre.nt ? Math.max(0, Math.min(1, (HD.ntk - 0.06) * 1.25)) : 1;   /* 天色在變的時候，燈跟著慢慢亮、慢慢暗 */ if (M && M.lampNow) for (const L of M.lampNow()) { if (L.q) { const c = L.q.map((v, i) => i & 1 ? v * q / H : v * q / W); if (Math.max(c[0], c[2], c[4], c[6]) < 0 || Math.min(c[0], c[2], c[4], c[6]) > 1 || Math.max(c[1], c[3], c[5], c[7]) < 0 || Math.min(c[1], c[3], c[5], c[7]) > 1) continue; quad(c, zOf(L.g), 1, L.I * LK, WARM); } else { lamp(L.X, L.Y, L.r, zOf(L.g), L.I * LK, L.c || WARM); ls.push({ x: L.x, g: L.g + 6, R: L.R, I: L.I * LK, s: 'L' + Math.round(L.x) + '_' + Math.round(L.g) }); } }
    flStep(); LTS.sort((a, b) => b[4] - a[4]); for (let k = 0; k < Math.min(12, LTS.length); k++) { const L = LTS[k], g = Math.min(L[1] + G.HERO_H * 0.45 * G.SC.depth(L[1]), G.SC.def.h), p = G.SC.toScreen(L[0], L[1], g), Z = G.SC.zAt(g), kk = 0.9 + 1.5 * HD.ntk; lamp(p.x, p.y, L[2] * 1.5 * Z, zOf(g), L[4], [L[3][0] * kk, L[3][1] * kk, L[3][2] * kk]); ls.push({ x: L[0], g, R: L[2] * 2.2, I: L[4] * 0.9, s: 'fx' }); }
    { const hx = G.SC.toScreen(G.H.x, G.H.y, G.H.y), Zh = G.SC.zAt(G.H.y), kk = 0.7 + 1.3 * HD.ntk; for (const B of fxLamps()) if (B.I > 0) { lamp(B.X / q, B.Y / q, B.R / q, zOf(G.H.y), B.I, B.c.map(v => v * kk)); ls.push({ x: G.H.x + (B.X / q - hx.x) / Zh, g: G.H.y - 8, R: B.R / q / Zh * 1.4, I: B.I * 0.75, s: 'fx' }); } }
    LTS.length = 0; HD.nl = n; gl.disable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); }
  function hdEnd(out) { const W = gc.width, H = gc.height, K = HDK[HD.on], q = W / 1624 * HD.k, L = HD.pre, t = htx, bind = (u, T) => { gl.activeTexture(gl.TEXTURE0 + u); gl.bindTexture(gl.TEXTURE_2D, T); };
    for (const a of [aP, aU, aA, aI, aK]) gl.disableVertexAttribArray(a); gl.bindBuffer(gl.ARRAY_BUFFER, pB); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 8, 0); gl.disable(gl.BLEND);
    const go = (P, T) => { gl.bindFramebuffer(gl.FRAMEBUFFER, T ? T.f : out); gl.viewport(0, 0, T ? T.w : W, T ? T.h : H); gl.drawArrays(gl.TRIANGLES, 0, 6); }, kk = P => { const F = HD.fK || 0, P3 = SC9.P3, rr = HD.fr > 1 && P3 && P3.w > 0.002 ? Math.abs(Math.log(P3.s(HD.fy + HD.fr) / P3.s(HD.fy))) * 0.98 : 0; gl.uniform4f(P.kf, K.far * q * (HD.fk + (1 - HD.fk) * F * 0.6) * (1 + 0.45 * F), K.f0 * (1 - 0.4 * F) + rr, K.f1 * (1 - 0.35 * F), K.tilt * q); gl.uniform4f(P.kn, K.near * q * (1 - 0.35 * HD.fp), K.n0 + rr, K.n1 * (1 + HD.fp), 0); gl.uniform1f(P.pf, 0.24 * HD.fp); };
    let P = HP.dn; gl.useProgram(P.p); bind(0, t.c.t); bind(1, t.z.t); gl.uniform1i(P.s, 0); gl.uniform1i(P.z, 1); gl.uniform2f(P.px, 1 / W, 1 / H); kk(P); go(P, t.a1);
    const B = HP.bl, blur = (a, b, sx) => { gl.useProgram(B.p); gl.uniform1i(B.s, 0); bind(0, a.t); gl.uniform2f(B.d, sx / a.w, 0); go(B, b); bind(0, b.t); gl.uniform2f(B.d, 0, sx / a.h); go(B, a); };   /* 結果回到 a */
    const copy = (a, b) => { gl.useProgram(B.p); gl.uniform1i(B.s, 0); bind(0, a.t); gl.uniform2f(B.d, 0.5 / a.w, 0.5 / a.h); go(B, b); };
    blur(t.a1, t.b1, 0.7); copy(t.a1, t.a2); blur(t.a2, t.b2, 1.15);
    P = HP.br; gl.useProgram(P.p); gl.uniform1i(P.s, 0); bind(0, t.a2.t); if (L.gl) gl.uniform2f(P.th, 0.66, 1); else gl.uniform2f(P.th, 0.8, 0); go(P, t.a3); copy(t.a3, t.a4); blur(t.a3, t.b3, 1.3); blur(t.a4, t.b4, 1.6); blur(t.a4, t.b4, 2.6);
    lightPass(t, go, bind); const fo = fogPass(t, go, bind), pk = HD.pl === undefined ? 0 : HD.pl; if (pk > 0) { P = HP.pm; gl.useProgram(P.p); bind(0, t.z.t); gl.uniform1i(P.z, 0); go(P, t.pm); blur(t.pm, t.pn, 1.1 * Math.max(1, W / 868 * 0.8)); blur(t.pm, t.pn, 1.6 * Math.max(1, W / 868 * 0.8)); }
    P = HP.fi; gl.useProgram(P.p); bind(8, t.pm.t); gl.uniform1i(P.mk, 8); { const V = GLR.skyV(G.H.x); gl.uniform1f(P.dn2, HD.nd || 0); gl.uniform4f(P.pl, pk, W / 868, -V[0] * 1.3, Math.max(HD.ntk, L.gl > 0 ? 1 : 0)); } { const P3 = SC9.P3, dy = HD.dy && P3 && P3.w > 0.5 && !(L.gl > 0) ? HD.dy * Math.max(0, 1 - HD.ntk * 5) * (1 - (G.VX && G.VX.dimT > 0 ? Math.min(1, G.VX.dimA * 1.1) * Math.min(1, G.VX.dimT / 10) : 0)) : 0, c = G.MAPFX && G.MAPFX.cur; if (dy) { bind(9, noiseTex()); gl.uniform1i(P.nz, 9); SC9.toScreen(0, 0, 0); const yt = P3.yt || 0; gl.uniform4f(P.dk, P3.s(yt), SC9.cam.x, P3.K * G.LH / P3.mm, P3.hs / G.LH); gl.uniform4f(P.dn, G.LW / P3.Z, G.LH / P3.Z, yt, P3.Y(yt) / G.LH); } else { bind(9, t.fg.t); gl.uniform1i(P.nz, 9); } { const X = G.MAPFX && G.MAPFX.wxL && G.MAPFX.wxL(), b9 = X ? X.sh : 1; gl.uniform4f(P.dm, dy * (0.25 + 0.75 * b9), G.t || 0, (c && /dapple|ray/.test(c.light) ? 1 : c && c.light === 'sun' ? 0.55 : 0) * b9, dy ? P3.Hy : 0); } }
    bind(7, t.fg.t); gl.uniform1i(P.fg, 7); if (fo) { const V9 = G.VX, c = G.MAPFX && G.MAPFX.cur, tn = c && c.tone, pre = hdPre(), F = FOGC[pre === 'dark' ? (tn === 'under' || tn === 'violet' ? tn : 'dark') : pre === 'night' ? 'night' : FOGC[tn] ? tn : pre] || FOGC.day, m = HD.ntk, B9 = HDL[pre] || HDL.day, fk = i => SKY.on && B9.su[i] ? Math.min(1.1, 0.4 + 0.6 * SKY.su[i] / B9.su[i]) : 1; gl.uniform4fv(P.fz, F4.z); gl.uniform4f(P.fc, F[0] * fk(0) + (FOGC.moon[0] - F[0] * fk(0)) * m, F[1] * fk(1) + (FOGC.moon[1] - F[1] * fk(1)) * m, F[2] * fk(2) + (FOGC.moon[2] - F[2] * fk(2)) * m, 1 - (V9 && V9.dimT > 0 ? Math.min(1, V9.dimA * 1.05) : 0));   /* 大招把背景壓暗時，霧跟著壓下去 */ gl.uniform1f(P.fh, 0.04 + 0.24 * HD.fa); } else gl.uniform4f(P.fc, 0, 0, 0, 0);
    bind(6, t.lm.t); gl.uniform1i(P.lm, 6); gl.uniform1f(P.nt, HD.ntk); bind(0, t.c.t); bind(1, t.z.t); bind(2, t.a1.t); bind(3, t.a2.t); bind(4, t.a3.t); bind(5, t.a4.t); gl.uniform1i(P.s, 0); gl.uniform1i(P.z, 1); gl.uniform1i(P.b1, 2); gl.uniform1i(P.b2, 3); gl.uniform1i(P.b3, 4); gl.uniform1i(P.b4, 5);
    gl.uniform2f(P.px, 1 / W, 1 / H); kk(P); { const M9 = G.MAPFX, u9 = M9 && M9.SUN && M9.SUN[SC9.id]; gl.uniform1f(P.sd, u9 === undefined ? (SKY.on ? SKY.u : 0) : Math.max(0, Math.min(1, (u9 * SC9.def.w - SC9.cam.x) / SC9.view().vw + 0.5))); } { const D9 = HD.day || L, n = HD.ntk, mx = (a, b) => a + (b - a) * n; gl.uniform3fv(P.am, D9.am); gl.uniform3fv(P.su, D9.su); gl.uniform4f(P.pr, mx(D9.sh, HDL.moon.sh), D9.gl * (1 - n), mx(D9.bl, HDL.moon.bl), HD.pl > 0 ? (GLR.hdSet() === 2 ? 0.8 : 1) : HD.on === 3 && SKY.on ? Math.min(1, n * 2.5) : 1); } go(P, null);
    gl.activeTexture(gl.TEXTURE0); gl.disableVertexAttribArray(0); gl.viewport(0, 0, W, H); useP(U0); gl.enable(gl.BLEND); attribs(); HD.on = 0; ZF = 0; }
  /* ---------- 批次 ---------- */
  const QMAX = 3000, VB = new Float32Array(QMAX * 60), SL = [], TS = new Float32Array(16); let nq = 0, curF = 'none';
  function flush() { if (!nq) { SL.length = 0; return; } gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, VB.subarray(0, nq * 60));
    for (let k = 0; k < SL.length; k++) { gl.activeTexture(gl.TEXTURE0 + k); gl.bindTexture(gl.TEXTURE_2D, SL[k].t); TS[k * 2] = 1 / SL[k].W; TS[k * 2 + 1] = 1 / SL[k].H; } gl.activeTexture(gl.TEXTURE0); gl.uniform2fv(uTS, TS.subarray(0, NT * 2));
    if (curF !== 'none') { const M = FM(curF); gl.uniformMatrix3fv(uCM, false, M.m); gl.uniform3fv(uCO, M.o); gl.uniform1f(uF, 1); } else gl.uniform1f(uF, 0);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.drawArrays(gl.TRIANGLES, 0, nq * 6); GLR.calls++; nq = 0; SL.length = 0; }
  /* CSS 濾鏡 → 3×3 色彩矩陣＋位移（只支援色彩類；blur、drop-shadow 等回 null 走 2D） */
  const FMC = new Map(); function FM(str) { if (FMC.has(str)) return FMC.get(str); let M = [1, 0, 0, 0, 1, 0, 0, 0, 1], O = [0, 0, 0], ok = true;
    const mul = (A, o) => { const R = []; for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) R[r * 3 + c] = A[r * 3] * M[c] + A[r * 3 + 1] * M[3 + c] + A[r * 3 + 2] * M[6 + c]; const O2 = [0, 1, 2].map(r => A[r * 3] * O[0] + A[r * 3 + 1] * O[1] + A[r * 3 + 2] * O[2] + (o ? o[r] : 0)); M = R; O = O2; };
    str.replace(/([a-z-]+)\(([^)]*)\)/g, (_, f, v) => { let x = parseFloat(v); if (/%/.test(v)) x /= 100; if (isNaN(x)) x = f === 'hue-rotate' ? 0 : 1; const q = 1 - Math.min(1, x);
      if (f === 'grayscale') mul([0.2126 + 0.7874 * q, 0.7152 - 0.7152 * q, 0.0722 - 0.0722 * q, 0.2126 - 0.2126 * q, 0.7152 + 0.2848 * q, 0.0722 - 0.0722 * q, 0.2126 - 0.2126 * q, 0.7152 - 0.7152 * q, 0.0722 + 0.9278 * q]);
      else if (f === 'sepia') mul([0.393 + 0.607 * q, 0.769 - 0.769 * q, 0.189 - 0.189 * q, 0.349 - 0.349 * q, 0.686 + 0.314 * q, 0.168 - 0.168 * q, 0.272 - 0.272 * q, 0.534 - 0.534 * q, 0.131 + 0.869 * q]);
      else if (f === 'saturate') mul([0.213 + 0.787 * x, 0.715 - 0.715 * x, 0.072 - 0.072 * x, 0.213 - 0.213 * x, 0.715 + 0.285 * x, 0.072 - 0.072 * x, 0.213 - 0.213 * x, 0.715 - 0.715 * x, 0.072 + 0.928 * x]);
      else if (f === 'hue-rotate') { const a = (/rad/.test(v) ? x : x * Math.PI / 180), C = Math.cos(a), S = Math.sin(a); mul([0.213 + C * 0.787 - S * 0.213, 0.715 - C * 0.715 - S * 0.715, 0.072 - C * 0.072 + S * 0.928, 0.213 - C * 0.213 + S * 0.143, 0.715 + C * 0.285 + S * 0.14, 0.072 - C * 0.072 - S * 0.283, 0.213 - C * 0.213 - S * 0.787, 0.715 - C * 0.715 + S * 0.715, 0.072 + C * 0.928 + S * 0.072]); }
      else if (f === 'brightness') mul([x, 0, 0, 0, x, 0, 0, 0, x]);
      else if (f === 'contrast') mul([x, 0, 0, 0, x, 0, 0, 0, x], [0.5 - 0.5 * x, 0.5 - 0.5 * x, 0.5 - 0.5 * x]);
      else ok = false; return ''; });
    /* uniformMatrix3fv 吃欄優先 */ const r = ok ? { m: new Float32Array([M[0], M[3], M[6], M[1], M[4], M[7], M[2], M[5], M[8]]), o: new Float32Array(O) } : null; FMC.set(str, r); return r; }
  /* ---------- 貼圖 ---------- */
  const TX = new Map(); let frameNo = 0;
  /* 程式畫的小畫布：內容有變（__v 版本號）就重新上傳；尺寸變了整張重建 */
  /* r3.481.0：同一張圖（網址去掉 ?v= 後相同）被載成兩個圖物件時共用同一份貼圖（原本各傳一份：夥伴圖、x2_pt 各重複 16～21MB） */
  const SRCM = new Map(), SK = u => (u || '').split('?')[0];
  function drop(e) { if (!e.live) return; e.live = 0; gl.deleteTexture(e.t); GLR.mem -= e.b || 0; for (const [k, v] of TX) if (v === e) TX.delete(k); if (e.sk && SRCM.get(e.sk) === e) SRCM.delete(e.sk); }
  /* ---------- 大圖在背景解碼、分段上傳 ----------
   * 原本大圖要用的當下才交給顯示卡，瀏覽器得在那一格把整張圖解開（2048×2048 要 40～110 毫秒），打怪、出招就頓一下。
   * 現在：先在背景解好（fetch → createImageBitmap，不佔畫面的時間），再一格送一段（512 列）；還沒好的特效、妖怪先不畫，幾格後就出現；地圖、主角、頭目照舊當場送。
   * 解好的同時留一份四分之一大的透明度（smallOf，腳底陰影用）和 64×64 的顏色（特效當燈用），之後不必再碰原圖。 */
  const BJ = new Map(), BAD = new WeakSet(), SMQ = new WeakMap(), STRIP = 512; let WT = 0, SMC = null; const BIGPX = 5e5, LATE = /^(x2_|x3_|fx_|sx_|rg_|ob_|e_|n_|P\d|TD)/;
  const isBig = im => GL2 && !im.__az && im instanceof HTMLImageElement && im.complete && !!im.src && im.naturalWidth * im.naturalHeight > BIGPX && !!window.createImageBitmap && !BAD.has(im), nmOf = im => im.__k || SK(im.src).split('/').pop();
  function bjob(im) { let j = BJ.get(im); if (j) return j; j = { im, st: 0, up: 0, y: 0, t: null, bm: null, fx: null }; BJ.set(im, j); let n = 0; for (const q of BJ.values()) if (q.st === 0 && q.go) n++; j.run = () => { j.go = 1; fetch(im.src, { cache: 'force-cache' }).then(r => { if (!r.ok) throw 0; return r.blob(); }).then(b => createImageBitmap(b, { premultiplyAlpha: 'premultiply' })).then(m => { if (m.width !== im.naturalWidth || m.height !== im.naturalHeight) throw 0; j.bm = m; j.st = 1; }).catch(() => { BAD.add(im); BJ.delete(im); if (j.fx && im.decode) im.decode().then(() => { sample(im, im, j.fx); }, () => {}); }); }; if (n < 3) j.run(); return j; }
  function sample(im, bm, fx) { if (SMQ.has(im)) return; const hs = im.__hs || 1, W = im.__hs ? bm.width : im.naturalWidth, H = im.__hs ? bm.height : im.naturalHeight, k = Math.min(0.25 / hs, 1), w = Math.max(1, Math.round(W * k)), h = Math.max(1, Math.round(H * k)); try { if (!SMC) { const c = document.createElement('canvas'); SMC = c.getContext('2d', { willReadFrequently: true }); } const c = SMC.canvas; if (c.width < w || c.height < h) { c.width = Math.max(c.width, w); c.height = Math.max(c.height, h); } SMC.clearRect(0, 0, w, h); SMC.imageSmoothingQuality = 'low'; const sw = bm.__hs ? im.naturalWidth : W, sh = bm.__hs ? im.naturalHeight : H;   /* 半尺寸圖：來源範圍用原尺寸（12_anim 會自己換算） */ di0.call(SMC, bm, 0, 0, sw, sh, 0, 0, w, h); const d = SMC.getImageData(0, 0, w, h).data, a = new Uint8Array(w * h); for (let i = 0; i < a.length; i++) a[i] = d[i * 4 + 3]; const o = { a, w, h, k: k * hs, fx: null }; SMQ.set(im, o);
      if (c.width < 64 || c.height < 64) { c.width = Math.max(c.width, 64); c.height = Math.max(c.height, 64); } SMC.clearRect(0, 0, 64, 64); di0.call(SMC, bm, 0, 0, sw, sh, 0, 0, 64, 64); o.fx = SMC.getImageData(0, 0, 64, 64).data; if (fx) { fx.d = o.fx; fx.m.clear(); } } catch (x) { SMQ.set(im, { a: new Uint8Array(1), w: 1, h: 1, k: 0, fx: null }); } }
  function smallOf(im) { const o = SMQ.get(im); if (o) return o; if (im.__az) return null; if (im.__hs) { sample(im, im); return SMQ.get(im); } if (!(im instanceof HTMLImageElement) || !im.src) return null; if (!isBig(im)) { sample(im, im); return SMQ.get(im); } bjob(im); return null; }
  GLR.small = smallOf;
  /* 送一段；送完回 true */
  function send(j, rows) { const im = j.im, W = im.naturalWidth, H = im.naturalHeight; flush(); gl.activeTexture(gl.TEXTURE0); if (!j.t) { j.t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, j.t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); } else gl.bindTexture(gl.TEXTURE_2D, j.t);
    const n = Math.min(rows, H - j.y); gl.pixelStorei(gl.UNPACK_SKIP_ROWS, j.y); try { gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, j.y, W, n, gl.RGBA, gl.UNSIGNED_BYTE, j.bm); } finally { gl.pixelStorei(gl.UNPACK_SKIP_ROWS, 0); } j.y += n; if (j.y < H) return false; reg(im, j.t, W, H, false, !(im.__k && CHR.test(im.__k))); j.bm.close(); BJ.delete(im); return true; }
  /* 每格一次：量解好的圖、送一段、開始解下一張 */
  function bstep() { azStep(); let on = 0, w = null; for (const j of BJ.values()) { if (j.st === 0) { if (j.go) on++; else if (!w) w = j; } } if (w && on < 3) w.run();
    for (const j of BJ.values()) { if (j.st !== 1) continue; if (!SMQ.has(j.im)) { sample(j.im, j.bm, j.fx); return; } if (j.fx && !j.fx.d) j.fx.d = SMQ.get(j.im).fx; if (TX.has(j.im) || !j.up) { if (j.t) gl.deleteTexture(j.t); j.bm.close(); BJ.delete(j.im); continue; } try { send(j, STRIP); } catch (x) { BAD.add(j.im); if (j.t) gl.deleteTexture(j.t); BJ.delete(j.im); } return; } }
  /* r3.881.0：縮小備份（mipmap）改成「真的被縮小畫」才做：放大、原尺寸畫的圖用不到，白佔三分之一記憶體；每格重傳的小畫布原本也每格重做一次 */
  function mipUp(e) { flush(); e.wm = 0; e.mip = true; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, e.t); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); const b = e.W * e.H * 5.4; GLR.mem += b - e.b; e.b = b; }
  function reg(im, t, W, H, isC, MIP) { gl.bindTexture(gl.TEXTURE_2D, t); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const e = { t, W, H, src: isC || im.__hs ? null : im.src, sk: isC || im.__hs ? null : SK(im.src), live: 1, f: frameNo, v: im.__v, mip: false, wm: MIP ? 1 : 0, b: W * H * 4 }; TX.set(im, e); if (e.sk) SRCM.set(e.sk, e); GLR.up++; if (!isC) GLR.upI = (GLR.upI || 0) + 1;   /* r3.642.0：圖片（非程式畫布）上傳累計，效能監看用 */ GLR.mem += e.b; if (GLR.mem > BUD) evict(); return e; }
  function tex(im) { const isC = im instanceof HTMLCanvasElement; WT = 0; if (im.__az) return azTex(im); let e = TX.get(im);
    if (!e && !isC && im.src) { const e2 = SRCM.get(SK(im.src)); if (e2 && e2.live && e2.W === im.naturalWidth && e2.H === im.naturalHeight) { TX.set(im, e2); e2.f = frameNo; return e2; } }
    if (e) { e.f = frameNo; if (!isC || (e.v === im.__v && e.W === im.width && e.H === im.height)) return e;
      if (SL.indexOf(e) >= 0) flush(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, e.t); try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); } catch (x) { return null; } e.v = im.__v; if (e.W !== im.width || e.H !== im.height) { const b = im.width * im.height * (e.mip ? 5.4 : 4); GLR.mem += b - e.b; e.b = b; }   /* 尺寸變了：記憶體帳跟著改 */ e.W = im.width; e.H = im.height; if (e.mip) gl.generateMipmap(gl.TEXTURE_2D); GLR.up++; return e; }
    if (!isC && isBig(im)) { const j = BJ.get(im); if (j && j.st === 1) { if (!SMQ.has(im)) sample(im, j.bm, j.fx); while (!send(j, 4096)); return TX.get(im); } if (LATE.test(nmOf(im)) && G.mode === 'play') { bjob(im).up = 1; WT = 1; return null; } }
    const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t);
    try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); } catch (x) { gl.deleteTexture(t); return null; }
    const W = isC || im.__hs ? im.width : im.naturalWidth, H = isC || im.__hs ? im.height : im.naturalHeight, pot = !(W & (W - 1)) && !(H & (H - 1)), MIP = (GL2 || pot) && !(im.__k && CHR.test(im.__k));   /* r3.459.0：角色圖集不建縮小備份（省 26% 顯示卡記憶體） */
    return reg(im, t, W, H, isC, MIP); }
  /* ---------- 顯示卡直接用的壓縮圖（r3.881.0） ----------
   * tools/mk_az.py 先在電腦上把圖集轉成 ASTC 4×4（a/az.json 是清單，檔案在第二個倉庫 a/az/）。手機拿到就直接交給顯示卡：不用在手機上解圖，記憶體是原圖的 1/4，也不必再縮成半尺寸。
   * 裝置不支援、清單沒有、下載失敗 → 照舊用 webp。
   * 給外面的是一個 Image 物件（沒有真的載圖，只有寬高、網址），所以畫法全部不用改；畫到一般 2D 畫布時（白閃剪影、頭像、裁切）從顯示卡把那一格讀回來。 */
  const ZQ = [], AZ = GLR.AZ = { idx: null, f: 0, dead: 0, n: 0, q: ZQ }; let azJ = null, azP = null;
  function azInit() { AZ.f = 0; if (!GL2 || !azJ || !window.DecompressionStream) return; const k = azJ.f === 'bc7' ? ['EXT_texture_compression_bptc', 0x8E8C] : ['WEBGL_compressed_texture_astc', 0x93B0]; if (gl.getExtension(k[0])) AZ.f = k[1]; if (AZ.f && BUD < 240e6) BUD = GLR.BUD = 240e6;   /* 手機不必再把圖解開放在記憶體，讀不到記憶體大小的（iPhone）也給到 240MB */ for (const im of ZQ) { const z = im.__az; z.t = null; z.l = z.y = 0; } azP = null; AZ.G = null; }
  AZ.ready = fetch('a/az.json?v=' + G.VER).then(r => r.ok ? r.json() : null).then(j => { if (!j) return; azJ = j; AZ.idx = new Set(j.n.map(n => 'a/p/' + n)); azInit(); }).catch(() => {});
  AZ.has = p => !!(AZ.f && !AZ.dead && AZ.idx && AZ.idx.has(p) && GLR.ok && want());
  /* 拿一張：回傳 Promise<Image>；失敗會丟出來，呼叫的人改載 webp */
  AZ.img = function (p, key) { const im = new Image(), set = (k, v) => Object.defineProperty(im, k, { value: v, writable: true, configurable: true }); im.__az = { p, buf: null, t: null, l: 0, y: 0, go: null, re: null }; im.__k = key; set('src', p); set('complete', false); for (const k of ['naturalWidth', 'naturalHeight', 'width', 'height']) set(k, 0); return azGet(im).then(() => im); };
  function azGet(im) { const z = im.__az; if (z.go) return z.go; const u = z.p.replace(/^a\/p\//, 'a/az/').replace(/\.\w+$/, '.az');
    return (z.go = fetch(G.far(u) + '?v=' + G.VER).then(r => { if (!r.ok || !r.body) throw new Error('az ' + r.status); return new Response(r.body.pipeThrough(new DecompressionStream('deflate'))).arrayBuffer(); }).then(b => { const h = new Uint32Array(b, 0, 10); if (h[0] !== 0x315A414F) throw new Error('az head');
      z.w = h[1]; z.h = h[2]; z.W = h[3]; z.H = h[4]; z.lv = h[5]; const na = h[6] * h[7], B = new Uint8Array(b), o0 = 40 + na + 16384; z.o = []; let o = o0; for (let l = 0; l < z.lv; l++) { z.o.push(o); o += ((Math.max(1, z.W >> l) + 3) >> 2) * ((Math.max(1, z.H >> l) + 3) >> 2) * 16; } if (o > B.length) throw new Error('az size'); z.b = o - o0;
      if (!SMQ.has(im)) SMQ.set(im, { a: B.slice(40, 40 + na), w: h[6], h: h[7], k: 0.25, fx: new Uint8ClampedArray(B.slice(40 + na, o0)) }); im.naturalWidth = im.width = z.w; im.naturalHeight = im.height = z.h; z.buf = B; z.l = z.y = 0; im.complete = true; const q = FXA.get(im); if (q && !q.d) { q.d = SMQ.get(im).fx; q.m.clear(); } if (ZQ.indexOf(im) < 0) ZQ.push(im); }).catch(e => { z.go = null; throw e; })); }
  /* 送最多 max 位元組；全部送完才登記 */
  function azUp(im, max) { const z = im.__az, T = gl.TEXTURE_2D; flush(); gl.activeTexture(gl.TEXTURE0); if (!z.t) { z.t = gl.createTexture(); gl.bindTexture(T, z.t); if (!AZ.n) while (gl.getError()); gl.texStorage2D(T, z.lv, AZ.f, z.W, z.H); } else gl.bindTexture(T, z.t);
    while (z.l < z.lv && max > 0) { const w = Math.max(1, z.W >> z.l), h = Math.max(1, z.H >> z.l), bw = (w + 3) >> 2, bh = (h + 3) >> 2, n = Math.min(bh - z.y, Math.max(1, Math.ceil(max / (bw * 16)))), o = z.o[z.l] + z.y * bw * 16; gl.compressedTexSubImage2D(T, z.l, 0, z.y * 4, w, Math.min(n * 4, h - z.y * 4), AZ.f, z.buf.subarray(o, o + n * bw * 16)); max -= n * bw * 16; z.y += n; if (z.y >= bh) { z.y = 0; z.l++; } }
    if (!AZ.n++ && gl.getError()) { AZ.dead = 1; gl.deleteTexture(z.t); z.t = z.buf = null; console.warn('az 上傳失敗，改用原圖'); return null; }   /* 第一張就不行 → 整批改用 webp */
    if (z.l < z.lv) return null; for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, z.lv > 1 ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(T, k, v);
    const e = { t: z.t, W: z.W, H: z.H, w0: z.w, h0: z.h, src: im.src, sk: SK(im.src), live: 1, f: frameNo, mip: z.lv > 1, b: z.b }; TX.set(im, e); SRCM.set(e.sk, e); z.t = z.buf = z.go = null; z.l = z.y = 0; GLR.up++; GLR.upI = (GLR.upI || 0) + 1; GLR.mem += e.b; if (GLR.mem > BUD) evict(); return e; }
  const azReal = im => { const z = im.__az; let r = z.re; if (!r) { r = z.re = new Image(); r.decoding = 'async'; r.__k = im.__k; G.PACK.src(z.p).then(s => { r.src = s; }, () => { z.re = null; }); } return r.complete && r.naturalWidth ? r : null; };
  function azTex(im) { const z = im.__az; let e = TX.get(im); if (e) { e.f = frameNo; return e; } if (!im.src) { WT = 1; return null; } e = SRCM.get(SK(im.src)); if (e && e.live) { TX.set(im, e); e.f = frameNo; if (z.t) gl.deleteTexture(z.t); z.t = z.buf = z.go = null; z.l = z.y = 0; return e; }
    if (AZ.dead) { const r = azReal(im); if (r) return tex(r); WT = 1; return null; } if (!z.buf) { azGet(im).catch(() => { AZ.dead = 1; }); WT = 1; return null; }
    if (z.b > 2.2e6 && G.mode === 'play' && LATE.test(nmOf(im))) { WT = 1; const i = ZQ.indexOf(im); if (i > 0) { ZQ.splice(i, 1); ZQ.unshift(im); } else if (i < 0) ZQ.unshift(im); return null; }   /* 大張的：排第一個，分幾格送完再畫 */
    e = azUp(im, 1e9); if (!e) WT = 1; return e; }
  function azWarm(im) { if (!im.src || TX.has(im) || AZ.dead) return; if (im.__az.buf) { if (ZQ.indexOf(im) < 0) ZQ.push(im); } else azGet(im).catch(() => {}); }
  /* 每格送一段（約 1.5MB，手機不到 1 毫秒；換場、對話時多送一點） */
  function azStep() { while (ZQ.length) { const im = ZQ[0], z = im.__az; if (!im.src || !z.buf || TX.has(im) || AZ.dead) { ZQ.shift(); if (z.t && !TX.has(im)) { gl.deleteTexture(z.t); z.t = null; z.l = z.y = 0; } if (!AZ.dead) z.buf = z.go = null; continue; } if (azUp(im, G.SC.trans || (G.DLG && G.DLG.active && G.DLG.active()) ? 6e6 : 1.5e6)) ZQ.shift(); return; } }
  /* 一般 2D 畫布要這張圖的其中一塊：從顯示卡讀回來做成小畫布（同一塊只讀一次，留最近 90 塊） */
  const GRB = new Map(); let grbB = 0;
  AZ.grab = function (im, sx, sy, sw, sh) { const z = im.__az, r0 = z.re && z.re.complete && z.re.naturalWidth ? z.re : null; if (r0) return { c: r0, x: 0, y: 0 }; if (!GLR.ok || AZ.dead) { azReal(im); return null; }
    const x = Math.max(0, Math.floor(sx)), y = Math.max(0, Math.floor(sy)), w = Math.min(z.W, Math.ceil(sx + sw)) - x, h = Math.min(z.H, Math.ceil(sy + sh)) - y; if (!(w > 0 && h > 0)) return null; const key = z.p + ':' + x + ',' + y + ',' + w + ',' + h; let g = GRB.get(key); if (g) { GRB.delete(key); GRB.set(key, g); return g; }
    flush(); let e = TX.get(im) || SRCM.get(SK(im.src || z.p)); if (!e || !e.live) { if (!z.buf) { azGet(im).catch(() => {}); azReal(im); return null; } e = azUp(im, 1e9); if (!e) return null; } e.f = frameNo;
    try { if (!azP) { const s = (t, q) => { const o = gl.createShader(t); gl.shaderSource(o, q); gl.compileShader(o); return o; }; azP = gl.createProgram(); gl.attachShader(azP, s(gl.VERTEX_SHADER, '#version 300 es\nvoid main(){vec2 p=vec2(gl_VertexID==1?3.0:-1.0,gl_VertexID==2?3.0:-1.0);gl_Position=vec4(p,0.0,1.0);}')); gl.attachShader(azP, s(gl.FRAGMENT_SHADER, '#version 300 es\nprecision highp float;precision highp int;uniform highp sampler2D t;uniform ivec2 o;out vec4 c;void main(){c=texelFetch(t,ivec2(gl_FragCoord.xy)+o,0);}')); gl.linkProgram(azP); azP.t = gl.getUniformLocation(azP, 't'); azP.o = gl.getUniformLocation(azP, 'o'); azP.f = gl.createFramebuffer(); }
      const p0 = gl.getParameter(gl.CURRENT_PROGRAM), f0 = gl.getParameter(gl.FRAMEBUFFER_BINDING), v0 = gl.getParameter(gl.VIEWPORT), b0 = gl.isEnabled(gl.BLEND), rt = gl.createTexture(), d = new Uint8Array(w * h * 4);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, rt); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, w, h); gl.bindFramebuffer(gl.FRAMEBUFFER, azP.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, rt, 0); gl.bindTexture(gl.TEXTURE_2D, e.t); gl.useProgram(azP); gl.uniform1i(azP.t, 0); gl.uniform2i(azP.o, x, y); gl.viewport(0, 0, w, h); gl.disable(gl.BLEND); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, d);
      gl.bindFramebuffer(gl.FRAMEBUFFER, f0); gl.viewport(v0[0], v0[1], v0[2], v0[3]); gl.useProgram(p0); if (b0) gl.enable(gl.BLEND); gl.deleteTexture(rt);
      for (let i = 0; i < d.length; i += 4) { const a = d[i + 3]; if (a && a < 255) { const k = 255 / a; d[i] = Math.min(255, d[i] * k + 0.5); d[i + 1] = Math.min(255, d[i + 1] * k + 0.5); d[i + 2] = Math.min(255, d[i + 2] * k + 0.5); } }
      const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(d.buffer), w, h), 0, 0); g = { c, x, y, b: w * h * 4 }; AZ.gn = (AZ.gn | 0) + 1; } catch (x9) { azReal(im); return null; }
    if (g.b > 2e6) return g;   /* 整張圖（換色用）：呼叫的人自己會留，不重複留 */ GRB.set(key, g); grbB += g.b; while (GRB.size > 90 || grbB > 48e6) { const k = GRB.keys().next().value; if (k === key) break; grbB -= GRB.get(k).b; GRB.delete(k); } return g; };
  /* r3.358.0：顯示卡記憶體上限（約 160MB）：超過就從最久沒用的貼圖開始釋放（本格與上一格用過的不動） */
  /* r3.459.0：上限依手機記憶體：8GB 以上 320MB、4～6GB 240MB、其他（含讀不到）160MB；目前武器的圖頁永遠不釋放 */
  const DM = navigator.deviceMemory || 0; let BUD = DM >= 8 ? 450e6 : DM >= 4 ? 240e6 : 160e6; GLR.mem = 0; GLR.BUD = BUD; GLR._TX = TX;
  const CHR = /^(w_|e_|b_|n_|p_|j_|lv_|rest_)/, curW = () => { try { return 'w_' + G.WPN.curId(); } catch (x) { return ''; } };
  /* r3.481.0：原本超過上限就把 2 格前才用過的圖也丟掉 → 夥伴 2 隻＋多種妖怪時，正在用的圖每幾格就被丟、再重新上傳（大卡頓）。
   *  改成：先丟 2 秒沒用的（武器圖頁 30 秒沒用才丟）；都還在用就容許超出，到上限 1.5 倍才丟最近沒用的 */
  function evict() { const cw = curW(), HARD = BUD * 1.5;
    const pass = (idle, wIdle, to) => { if (GLR.mem <= to) return; const L = [...TX.entries()].filter(([im, e]) => SL.indexOf(e) < 0 && frameNo - e.f > (im.__k === cw || keep(im) ? wIdle : idle)).sort((a, b) => a[1].f - b[1].f);
      for (const [im, e] of L) { if (GLR.mem <= to) break; drop(e); } };
    pass(120, 1800, BUD * 0.85); if (GLR.mem > HARD) pass(1, 1e9, HARD * 0.9); GLR.tex = TX.size; }
  GLR.TK = null;   /* 天下爭霸這一場上場的圖集（431 填、430 離場清掉）：布陣時先傳、打的時候不擠掉 */ const keep = im => GLR.KEEP.has(im.__k) || !!(GLR.TK && GLR.TK.has(im.__k));
  GLR.KEEP = new Set(['fx_common', 'x2_core', 'x2_boss', 'x3_ic', 'sx_st2']);    /* r3.639.0：戰鬥共用圖集比照目前武器，30 秒沒用才釋放（避免預載後馬上被釋放、開打又重傳） */
  function gc_() { const cw = curW(), roomy = GLR.mem < BUD * 0.92; for (const [im, e] of TX) if (SL.indexOf(e) < 0 && ((frameNo - e.f > 900 && !roomy && im.__k !== cw && !keep(im)) || (e.src !== null && (SK(im.src) !== e.sk || !im.complete)) || (e.src === null && !im.width)) ) {   /* 最後一項：已經清空（寬 0）的程式畫布 */   /* r3.459.0：記憶體還寬裕（9 成以下）就不丟久沒用的貼圖、目前武器不丟——避免再用時當格重新解壓 */ if (e.src !== null && SK(im.src) !== e.sk) { TX.delete(im); let o = 0; for (const v of TX.values()) if (v === e) { o = 1; break; } if (!o) drop(e); }   /* r3.881.0：沒有別人在用同一張 → 顯示卡那份一起放掉（原本只劃掉登記、貼圖一直留著，換越多地圖佔越多，滿了就一直丟掉正在用的圖再重傳） */ else drop(e); } GLR.tex = TX.size; }
  /* ---------- 攔截 2D 的 drawImage／clip／save／restore／fillRect ---------- */
  GLR.raw = ctx.drawImage;   /* r3.835.0：直接畫在 2D 上層（不進 WebGL 批次） */
  const di0 = ctx.drawImage, sv0 = ctx.save, rs0 = ctx.restore, cl0 = ctx.clip, fr0 = ctx.fillRect;
  /* 其他畫布的內容版本號（畫了東西就 +1），給上面判斷要不要重新上傳 */
  const P2 = CanvasRenderingContext2D.prototype; ['fillRect', 'clearRect', 'strokeRect', 'fill', 'stroke', 'drawImage', 'putImageData', 'fillText', 'strokeText'].forEach(k => { const f = P2[k]; P2[k] = function () { if (this !== ctx) { const c = this.canvas; c.__v = (c.__v | 0) + 1; } return f.apply(this, arguments); }; });
  /* r3.360.0：改畫布寬高會清空內容，也要算成「內容變了」（否則 WebGL 還貼著舊圖，像招式殘留在地上） */
  ['width', 'height'].forEach(k => { const d = Object.getOwnPropertyDescriptor(HTMLCanvasElement.prototype, k); if (!d || !d.set) return;
    Object.defineProperty(HTMLCanvasElement.prototype, k, { configurable: true, enumerable: d.enumerable, get: d.get, set(v) { this.__v = (this.__v | 0) + 1; d.set.call(this, v); } }); });
  const CS = [0]; let clipN = 0;
  ctx.save = function () { CS.push(clipN); return sv0.call(ctx); };
  ctx.restore = function () { if (CS.length > 1) clipN = CS.pop(); return rs0.call(ctx); };
  ctx.clip = function () { clipN++; return cl0.apply(ctx, arguments); };
  ctx.fillRect = function (x, y, w, h) { if (GLR.frame && w >= G.LW - 1 && h >= G.LH - 1 && x <= 0 && y <= 0 && ctx.fillStyle === '#0d0b10' && ctx.globalAlpha === 1) { const t = ctx.getTransform(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height); ctx.setTransform(t); return; } return fr0.call(ctx, x, y, w, h); };
  /* r3.358.0：場景裡的文字（名牌、緩速、標籤…）先畫成小圖快取，再交給 WebGL（前後順序跟角色一致，2D 層更輕） */
  const ft0 = ctx.fillText, st0 = ctx.strokeText, TXC = new Map(), TCV = document.createElement('canvas').getContext('2d');
  /* r3.360.0：預設關閉——名牌、對話泡泡的底框在 2D 上層，字搬到下層會被底框蓋住；GLR.txt＝1 才啟用 */
  function txt(stroke, t, x, y, mw) { if (!GLR.txt || !GLR.pass || clipN || mw !== undefined || ctx.filter !== 'none' || (ctx.shadowBlur > 0 && ctx.shadowColor !== 'rgba(0, 0, 0, 0)')) return false;
    const sty = stroke ? ctx.strokeStyle : ctx.fillStyle; if (typeof sty !== 'string') return false; t = String(t); if (!t) return true;
    const op = ctx.globalCompositeOperation; if (op !== 'source-over' && op !== 'lighter') return false;
    const m = ctx.getTransform(), sc = Math.max(0.5, Math.min(4, Math.round(Math.hypot(m.a, m.b) * 4) / 4)), font = ctx.font, lw = stroke ? ctx.lineWidth : 0, key = (stroke ? 's' : 'f') + font + '|' + sty + '|' + lw + '|' + sc + '|' + t;
    let e = TXC.get(key); if (e) { TXC.delete(key); TXC.set(key, e); }
    else { TCV.font = font; const mt = TCV.measureText(t), A = Math.ceil(mt.fontBoundingBoxAscent || mt.actualBoundingBoxAscent || 12), D = Math.ceil(mt.fontBoundingBoxDescent || mt.actualBoundingBoxDescent || 4), w = Math.ceil(mt.width), pad = Math.ceil(lw / 2) + 2;
      const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil((w + pad * 2) * sc)); c.height = Math.max(1, Math.ceil((A + D + pad * 2) * sc)); const g = c.getContext('2d'); g.scale(sc, sc); g.font = font; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
      if (stroke) { g.strokeStyle = sty; g.lineWidth = lw; g.lineJoin = ctx.lineJoin; g.miterLimit = ctx.miterLimit; g.strokeText(t, pad, pad + A); } else { g.fillStyle = sty; g.fillText(t, pad, pad + A); }
      e = { c, w, A, D, pad, sc }; TXC.set(key, e); if (TXC.size > 500) TXC.delete(TXC.keys().next().value); }
    const al = ctx.textAlign, bl = ctx.textBaseline, ox = al === 'center' ? -e.w / 2 : (al === 'right' || al === 'end') ? -e.w : 0;
    const by = bl === 'middle' ? y + (e.A - e.D) / 2 : bl === 'top' ? y + e.A : bl === 'hanging' ? y + e.A * 0.8 : (bl === 'bottom' || bl === 'ideographic') ? y - e.D : y;
    TXD = 1; try { ctx.drawImage(e.c, x + ox - e.pad, by - e.A - e.pad, e.c.width / e.sc, e.c.height / e.sc); } finally { TXD = 0; } return true; }
  ctx.fillText = function (t, x, y, mw) { if (txt(false, t, x, y, mw)) return; return ft0.apply(ctx, arguments); };
  ctx.strokeText = function (t, x, y, mw) { if (txt(true, t, x, y, mw)) return; return st0.apply(ctx, arguments); };
  ctx.drawImage = function (im) {
    if (!GLR.pass || clipN) return di0.apply(ctx, arguments); const isC = im instanceof HTMLCanvasElement;
    if (isC ? (!im.width || !im.height || im.width > MAXT || im.height > MAXT || im === cv) :   /* r3.361.0：拿掉 60 萬像素上限（大遮擋物快取圖原本退回上層，會切到角色） */ !((im instanceof HTMLImageElement || im.__hs) && im.complete && im.naturalWidth)) return di0.apply(ctx, arguments);   /* r3.641.0：im.__hs＝半尺寸圖（ImageBitmap） */
    const op = ctx.globalCompositeOperation, b = op === 'source-over' ? 0 : op === 'lighter' ? 1 : -1;
    const fk = ctx.filter; if (b < 0 || (fk !== 'none' && !FM(fk)) || (ctx.shadowBlur > 0 && ctx.shadowColor !== 'rgba(0, 0, 0, 0)') || (!isC && (im.naturalWidth > MAXT || im.naturalHeight > MAXT))) { GLR.fb++; return di0.apply(ctx, arguments); }
    const ga = ctx.globalAlpha; if (ga <= 0) return;
    const e = tex(im); if (!e) { if (WT) return; return di0.apply(ctx, arguments); }   /* WT＝背景解碼中，這一格先不畫 */
    const n = arguments.length; let sx = 0, sy = 0, sw = e.w0 || e.W, sh = e.h0 || e.H, dx, dy, dw, dh;
    const hs = im.__hs || 1; if (n >= 9) { sx = arguments[1] * hs; sy = arguments[2] * hs; sw = arguments[3] * hs; sh = arguments[4] * hs; dx = arguments[5]; dy = arguments[6]; dw = arguments[7]; dh = arguments[8]; }
    else if (n >= 5) { dx = arguments[1]; dy = arguments[2]; dw = arguments[3]; dh = arguments[4]; }
    else { dx = arguments[1]; dy = arguments[2]; dw = sw / hs; dh = sh / hs; }
    if (!sw || !sh || !dw || !dh) return; const m = ctx.getTransform(); if (e.wm && Math.min(Math.abs(dw / sw) * Math.hypot(m.a, m.b), Math.abs(dh / sh) * Math.hypot(m.c, m.d)) < 0.8) mipUp(e);
    if (fk !== curF || nq >= QMAX) { flush(); curF = fk; } let ti = SL.indexOf(e); if (ti < 0) { if (SL.length >= NT) { flush(); curF = fk; } ti = SL.length; SL.push(e); } if (b) ti += 16;
    const A = m.a, B = m.b, C = m.c, D = m.d, E = m.e, F = m.f, x1 = dx + dw, y1 = dy + dh;
    const u0 = sx / e.W, v0 = sy / e.H, u1 = (sx + sw) / e.W, v1 = (sy + sh) / e.H;
    const p0x = A * dx + C * dy + E, p0y = B * dx + D * dy + F, p1x = A * x1 + C * dy + E, p1y = B * x1 + D * dy + F, p2x = A * dx + C * y1 + E, p2y = B * dx + D * y1 + F, p3x = A * x1 + C * y1 + E, p3y = B * x1 + D * y1 + F, tz = ZF && !(ZF > 0.476 && TNT !== DPQ && Math.abs(p3x - p0x) > gc.width * 0.8 && Math.abs(p3y - p0y) > gc.height * 0.8) ? ti + ZF : ti;   /* 蓋滿畫面的招式圖（染色、閃光）不算哪一排；背景、房子、人再大也照算——原本鏡頭一近，房子的遠近記號超過畫面八成就被跳過，屋前的燈照不到牆，走一走忽然變暗 */
    let o = nq * 60; const V = VB, R = TNT && !(TNT.soft && RIM.on && RIM.set.has(im)) ? TNT : RIM.on && RIM.set.has(im) ? RIM : null, kr = R ? R.c[0] : 0, kg = R ? R.c[1] : 0, kb = R ? R.c[2] : 0, kw = R ? R.w : 0;
    const pv = (x, y, uu, vv) => { V[o++] = x; V[o++] = y; V[o++] = uu; V[o++] = vv; V[o++] = ga; V[o++] = tz; V[o++] = kr; V[o++] = kg; V[o++] = kb; V[o++] = kw; };
    pv(p0x, p0y, u0, v0); pv(p1x, p1y, u1, v0); pv(p2x, p2y, u0, v1); pv(p1x, p1y, u1, v0); pv(p3x, p3y, u1, v1); pv(p2x, p2y, u0, v1);
    nq++; GLR.n++; if (HD.on && !LBL && !TXD && ((ZF > 0.476 && ZF < 0.71) || (b && !isC))) fxLit(im, (p0x + p3x) / 2, (p0y + p3y) / 2, Math.abs((p1x - p0x) * (p2y - p0y) - (p1y - p0y) * (p2x - p0x)), b, ga * (b ? 1 : 1.6), u0, v0, u1 - u0, v1 - v0); };
  /* 任意四邊形貼圖（遠近鏡頭的地面、貼地的圈圈用）：四個角各給畫面位置（實際像素）和圖上的位置，上下兩邊可以不一樣寬，一條接一條時斜線不會變鋸齒。
     P＝[左上x,左上y,右上x,右上y,左下x,左下y,右下x,右下y]；U＝同順序的圖上座標（原圖像素）。畫不了（沒有 WebGL、正在裁切…）回 false */
  GLR.quadOk = im => { if (!GLR.on || !GLR.pass || clipN || !im) return false; const isC = im instanceof HTMLCanvasElement; if (isC ? (!im.width || !im.height || im.width > MAXT || im.height > MAXT) : !((im instanceof HTMLImageElement || im.__hs) && im.complete && im.naturalWidth && im.naturalWidth <= MAXT && im.naturalHeight <= MAXT)) return false;
    const op = ctx.globalCompositeOperation; if ((op !== 'source-over' && op !== 'lighter') || (ctx.filter !== 'none' && !FM(ctx.filter)) || (ctx.shadowBlur > 0 && ctx.shadowColor !== 'rgba(0, 0, 0, 0)')) return false; return !!tex(im); };
  GLR.quad = function (im, P, U) { const ga = ctx.globalAlpha; if (ga <= 0) return; const e = tex(im); if (!e) return; const fk = ctx.filter, hs = im.__hs || 1, kx = hs / e.W, ky = hs / e.H; if (e.wm && (Math.min(Math.hypot(P[2] - P[0], P[3] - P[1]), Math.hypot(P[6] - P[4], P[7] - P[5])) < Math.abs(U[2] - U[0]) * hs * 0.8 || Math.hypot(P[4] - P[0], P[5] - P[1]) < Math.abs(U[5] - U[1]) * hs * 0.8)) mipUp(e);
    if (fk !== curF || nq >= QMAX) { flush(); curF = fk; } let ti = SL.indexOf(e); if (ti < 0) { if (SL.length >= NT) { flush(); curF = fk; } ti = SL.length; SL.push(e); } if (ctx.globalCompositeOperation === 'lighter') ti += 16;
    let o = nq * 60; const V = VB, R = TNT && !(TNT.soft && RIM.on && RIM.set.has(im)) ? TNT : RIM.on && RIM.set.has(im) ? RIM : null, kr = R ? R.c[0] : 0, kg = R ? R.c[1] : 0, kb = R ? R.c[2] : 0, kw = R ? R.w : 0;
    for (const i of QI) { V[o++] = P[i]; V[o++] = P[i + 1]; V[o++] = U[i] * kx; V[o++] = U[i + 1] * ky; V[o++] = ga; V[o++] = ti + ZF; V[o++] = kr; V[o++] = kg; V[o++] = kb; V[o++] = kw; } nq++; GLR.n++; };
  const QI = [0, 2, 4, 2, 6, 4];
  /* 單色上色直接在顯示卡做：特效零件每種顏色原本各做一張小畫布、各上傳一次（合戰好幾位武將同時出招時佔一成多的時間） */
  let TNT = null; const HXC = new Map(), hexC = s => { let c = HXC.get(s); if (c === undefined) { const m = /^#([0-9a-f]{6})$/i.exec(s) || (/^#[0-9a-f]{3}$/i.test(s) ? [0, s.slice(1).replace(/./g, '$&$&')] : null), v = m && parseInt(m[1], 16); c = m ? { c: [(v >> 16 & 255) / 255, (v >> 8 & 255) / 255, (v & 255) / 255], w: -1 } : null; HXC.set(s, c); } return c; };
  GLR.tint = function (im, col, dx, dy, dw, dh, r) { if (!GLR.on || !GLR.pass || clipN) return false; const c = hexC(col); if (!c || !(im instanceof HTMLImageElement || (im && im.__hs)) || !im.complete || !im.naturalWidth || im.naturalWidth > MAXT || im.naturalHeight > MAXT) return false;
    const op = ctx.globalCompositeOperation; if ((op !== 'source-over' && op !== 'lighter') || ctx.filter !== 'none' || (ctx.shadowBlur > 0 && ctx.shadowColor !== 'rgba(0, 0, 0, 0)')) return false; const t0 = TNT; TNT = c; try { if (r) ctx.drawImage(im, r[0], r[1], r[2], r[3], dx, dy, dw, dh); else ctx.drawImage(im, dx, dy, dw, dh); } finally { TNT = t0; } return true; };
  /* ---------- 每格流程 ---------- */
  function begin() { if (gc.width !== cv.width || gc.height !== cv.height) { gc.width = cv.width; gc.height = cv.height; }
    gl.viewport(0, 0, gc.width, gc.height); useP(U0); gl.uniform2f(uR, gc.width, gc.height); GLR.hdp = hdBegin(); GLR.post = GLR.hdp ? postNeed() : postBegin(); GLR.heat = 0; if (!GLR.hdp) { gl.clearColor(13 / 255, 11 / 255, 16 / 255, 1); gl.clear(gl.COLOR_BUFFER_BIT); } SL.length = 0; curF = 'none'; nq = 0; GLR.n = 0; GLR.up = 0; GLR.calls = 0; GLR.fb = 0; }
  let shown = false; const show = v => { if (v === shown) return; shown = v; gc.style.visibility = v ? 'visible' : 'hidden'; cv.style.background = v ? 'transparent' : ''; };
  gc.addEventListener('webglcontextlost', ev => { ev.preventDefault(); GLR.ok = false; GLR.on = false; show(false); }, false);
  gc.addEventListener('webglcontextrestored', () => { try { init(); } catch (x) { GLR.ok = false; } }, false);
  try { init(); } catch (x) { console.warn('glr', x); GLR.ok = false; return; }
  (function hk() { if (!G.render || !G.drawWorld) return G.WAIT(hk, 200);
    setTimeout(() => {   /* 等其他模組都掛完，包在最外層 */
      const dw0 = G.drawWorld; G.drawWorld = function () { if (!GLR.frame) return dw0.apply(this, arguments); begin(); GLR.pass = 1; GLR.drew = 1;
        try { return dw0.apply(this, arguments); } finally { GLR.pass = 0; flush(); GLR.hdl = GLR.hdp; if (GLR.hdp) { GLR.hdp = false; let out = null; if (GLR.post && postBuf()) out = fbo; else GLR.post = false; hdEnd(out); } if (GLR.post) { GLR.post = false; postEnd(); } } };
      const r0 = G.render; G.render = function () { frameNo++; const use = GLR.ok && want() && G.mode !== 'load' && G.mode !== 'title'; GLR.on = use; GLR.frame = use; GLR.drew = 0;
        try { return r0.apply(this, arguments); } finally { GLR.frame = false; show(use && GLR.drew); if (use) warmStep(); if (!(frameNo % 120)) gc_(); } };
    }, 1700); })();
  /* r3.352.0：場景外的大量貼圖（水墨連擊字）也可借用下層：畫在場景圖之上、2D 上層之下 */
  /* r3.353.0：預先上傳貼圖（走近出口時預載的下一張地圖）；換場中或場上沒敵人時每格傳 1 張，其他時候每 15 格 1 張 */
  GLR.rdy = im => { if (!GLR.ok || !im) return true; const r = tex(im); return !!r || !WT; };   /* 這張圖能不能畫了；還在背景準備就先排進去，回 false */
  const WQ = []; GLR.warm = im => { if (im && im.__az) return azWarm(im); if (im && GLR.ok && !TX.has(im) && WQ.indexOf(im) < 0) WQ.push(im); };
  let still = 0;
  /* r3.644.0：預先上傳只挑「看不出來」的時候：換場中、對話中、選單開著、或主角停住 0.5 秒以上（原本場上沒敵人就每格傳——在神社往出口走時，下一張地圖的底圖、路人圖一張 30～65ms，邊走邊卡） */
  const tkPrep = () => { const c = G.TK && G.TK.KZ && G.TK.KZ.c; return !!(c && c.tk && !c.done && (!c.ready || c.ph === 'prep')); };   /* 天下爭霸布陣時：雙方還沒動手，先把出陣武將的大圖傳完，開打才不會頓 */
  function warmStep() { const H = G.H, IN = G.IN; still = (IN && (IN.mx || IN.my)) || (H && H.act) ? 0 : still + 1; if (!GLR.ok) return; bstep(); if (!WQ.length) return;
    let wi = 0; if (GLR.TK) { wi = WQ.findIndex(q => GLR.TK.has(q.__k)); if (wi < 0) return; } if (isBig(WQ[wi])) { if (BJ.size < 2) { const im = WQ.splice(wi, 1)[0]; if (!TX.has(im)) bjob(im).up = 1; } return; }   /* 大圖走背景解碼，走路、打怪時也能先備好 */
    if (!(G.SC.trans || (G.DLG && G.DLG.active && G.DLG.active()) || (G.MENU && G.MENU.open) || still > 30 || tkPrep())) return; const im = WQ.splice(wi, 1)[0]; if ((im instanceof HTMLImageElement || im.__hs) && im.complete && im.naturalWidth && im.naturalWidth <= MAXT && im.naturalHeight <= MAXT) tex(im); }
  /* r3.355.0：受擊邊緣光——rim(圖片集合, [r,g,b] 0～1, 強度, 畫法)：只對該集合的圖套用 */
  const RIM = { on: false, set: null, c: [1, 1, 1], w: 0 };
  GLR.rim = function (set, c, w, fn) { if (!GLR.pass || !set) return fn(); const o = RIM.on, os = RIM.set, oc = RIM.c, ow = RIM.w; RIM.on = true; RIM.set = set; RIM.c = c; RIM.w = w; try { return fn(); } finally { RIM.on = o; RIM.set = os; RIM.c = oc; RIM.w = ow; } };
  GLR.extra = function (fn) { if (!(GLR.frame && GLR.drew && GLR.ok)) return fn(); GLR.pass = 1; try { return fn(); } finally { GLR.pass = 0; flush(); } };
  /* r3.641.0：設定頁：角色圖尺寸（自動＝8GB 以下或讀不到記憶體就用半尺寸；重開生效）＋顯示卡記憶體狀況 */
  (G.SET_EXTRA = G.SET_EXTRA || []).push(() => { const v = (G.SAVE.data.halfres | 0), L = ['自動', '半尺寸', '原尺寸']; return ['角色圖片', L[v], () => { G.SAVE.data.halfres = (v + 1) % 3; G.SAVE.markDirty(); G.UI.toast('重開後生效'); }]; });
  (G.SET_EXTRA = G.SET_EXTRA || []).push(() => ['圖形加速', want() ? (GLR.ok ? '開' : '不支援') : '關', () => { G.SAVE.data.glr = want() ? 0 : 1; G.SAVE.markDirty(); }]);
}));

/* ■ 220_glfx
 * 說明    : 1. 受擊邊緣光：原本受擊是整張染色剪影（每次重畫一張小畫布），WebGL 時改成角色內緣亮一圈＋淡淡染色（顏色沿用 162 的受擊色，會心偏金）。
 *              2D 模式維持原本剪影。
 *           2. 黑白瞬間：一閃（209 IK.flash）約 0.4 秒、奧義發動約 0.5 秒，場景轉黑白、只留紅色（血、朱印）；介面不受影響。
 *           3. 衝擊波：重擊命中（damageOni 第三參數 big）、大筒／爆炸等，以命中點往外漾一圈；同 8 格內只出一圈，最多同時 4 圈。
 *           8. 水墨暈染換場：換地圖的淡出淡入改成墨從幾個點暈開蓋滿、再收回（1/4 解析度遮罩放大，邊緣自然柔化）；2D 模式也適用。
 *           ・WebGL 關閉時 1～3 不出現（2D 畫不了）；設定「打擊演出」關＝1～3 都不出。
 *           r3.358.0：點光源——爆炸、火焰特效、會心／重擊命中短暫照亮周圍（WebGL 後製）。
 * 依賴    : 219_glr（G.GLR.rim／ring／mono／light／flash）、162_fx3（受擊色 e._hf、e._fx3）、209_inkfx（G.INK.flash）、02_scene（SC.end 換場遮罩）
 */
G.MOD(2020, '220_glfx', (function () {
  'use strict';
  const SC = G.SC, R = () => G.GLR, juice = () => !(G.SAVE && G.SAVE.data && G.SAVE.data.juice === 0);
  /* r3.364.0：秘傳期間不出黑白（藍色劍氣會被洗成灰）；黑白至少隔 90 格（1.5 秒）才再出 */
  let monoAt = -999; const hdOn = () => { const a = G.H && G.H.act; return !!(a && a.mvx && a.mvx.hd); };
  const mono = n => { { const Z = G.TK && G.TK.KZ; if (Z && (Z.hAI || (Z.c && Z.c.tk && Z.c.tk.watch))) return; }   /* 天下爭霸：蒼真由電腦操作、自動作戰時，整個畫面不變黑白 */ if (hdOn() || G.t - monoAt < 90) return; monoAt = G.t; R().mono(n); };
  /* ---------- 2. 黑白：一閃、奧義 ---------- */
  (function hkI() { if (!G.INK || !G.INK.flash) return G.WAIT(hkI, 100); const f0 = G.INK.flash; G.INK.flash = function () { if (R() && juice()) mono(22); return f0.apply(this, arguments); }; })();
  let lastUlt = null;
  (function hkU() { if (!G.UI || !G.UI.step) return G.WAIT(hkU, 100); const us = G.UI.step; G.UI.step = function () { const r = us.apply(this, arguments);
      try { const a = G.H && G.H.act; if (a && a.kind === 'ult' && a !== lastUlt && !(G.TK && G.TK.KZ && G.TK.KZ.hAI) && G.mode === 'play' && R() && juice()) { lastUlt = a; mono(30); const q = SC.toScreen(G.H.x, G.H.y - G.HERO_H * 0.5 * SC.depth(G.H.y), G.H.y); R().ring(q.x, q.y, 220, 14, 30); } else if (!a) lastUlt = null; } catch (x) {}
      return r; }; })();
  /* ---------- 3. 衝擊波：重擊命中 ---------- */
  let ringT = -99;
  (function hkD() { if (!G.damageOni) return G.WAIT(hkD, 100); const d0 = G.damageOni; G.damageOni = function (e, mult, big) { const h0 = e && e.hp, r = d0.apply(this, arguments);
      try { if (big && e && e.hp < h0 && G.t - ringT >= 8 && R() && R().on && juice() && !G.AOE) { ringT = G.t; const k = SC.depth(e.y), q = SC.toScreen(e.x, e.y - G.HERO_H * 0.45 * k * (e.ratio || 1), e.y), Z = SC.view().Z; R().ring(q.x, q.y, 120 * k * Z * Math.min(1.6, e.ratio || 1), 9, 20); } } catch (x) {}
      return r; }; })();
  /* ---------- r3.358.0 點光源：爆炸、火焰特效、重擊閃光 ---------- */
  (function hkV() { const VX = G.VX; if (!VX || !VX.s2) return G.WAIT(hkV, 120); const s0 = VX.s2; VX.s2 = function (n, o) { const r = s0.apply(this, arguments);
      try { const L = R(); if (L && L.on && !L.hdl && o && typeof n === 'string' && o.x !== undefined) { const k = o.k || 1, hh = G.HERO_H * SC.depth(o.y || 0);
          if (/blast|boom|explo|bomb/.test(n)) L.flash(o.x, o.y - hh * 0.3, hh * 2.0 * k, [1, 0.78, 0.45], 0.9, 16);
          else if (/burn|fire|flame|ember/.test(n)) L.flash(o.x, o.y - hh * 0.2, hh * 1.3 * k, [1, 0.5, 0.18], 0.5, Math.min(40, o.life || 20)); } } catch (x) {} return r; }; })();
  (function hkH() { if (!G.damageOni) return G.WAIT(hkH, 120); const d0 = G.damageOni; G.damageOni = function (e, mult, big, fc, opt) { const h0 = e && e.hp, n0 = G.NUMS.length, r = d0.apply(this, arguments);
      try { const L = R(); if (L && L.on && e && e.hp < h0 && !G.AOE && juice() && !(opt && (opt.party || opt.rune))) { const nn = G.NUMS.length > n0 ? G.NUMS[G.NUMS.length - 1] : null, cr = nn && nn.crit, k = SC.depth(e.y), hy = e.y - G.HERO_H * 0.5 * k * (e.ratio || 1);
          if (cr || big) L.flash(e.x, hy, G.HERO_H * k * (big ? 1.8 : 1.3), cr ? [1, 0.85, 0.45] : [1, 0.95, 0.85], big ? 0.9 : 0.6, 9); } } catch (x) {} return r; }; })();
  /* ---------- 8. 水墨暈染換場 ---------- */
  const IC = document.createElement('canvas'), IG = IC.getContext('2d'); let F = null, fW = 0, fH = 0, fT = null, img = null;
  const hash = (x, y, s) => { const v = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return v - Math.floor(v); };
  function noise(x, y, s) { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
  function field(T) { fW = Math.ceil(G.LW / 4); fH = Math.ceil(G.LH / 4); IC.width = fW; IC.height = fH; img = IG.createImageData(fW, fH); F = new Float32Array(fW * fH); const sd = Math.random() * 100;
    const B = Array.from({ length: 4 + (Math.random() * 3 | 0) }, () => [Math.random() * fW, Math.random() * fH, 0.6 + Math.random() * 0.6]), D = Math.hypot(fW, fH);
    let mn = 9, mx = -9; for (let y = 0; y < fH; y++) for (let x = 0; x < fW; x++) { let d = 9; for (const b of B) d = Math.min(d, Math.hypot(x - b[0], (y - b[1]) * 1.3) / D / b[2]);
      const n = noise(x / 14, y / 14, sd) * 0.6 + noise(x / 6, y / 6, sd + 9) * 0.3 + noise(x / 3.2, y / 3.2, sd + 3) * 0.1, v = d * 1.6 + n * 0.5; F[y * fW + x] = v; mn = Math.min(mn, v); mx = Math.max(mx, v); }
    for (let i = 0; i < F.length; i++) F[i] = (F[i] - mn) / (mx - mn); fT = T; }
  G.inkVeil = function (a) { a = Math.max(0, Math.min(1, a)); const T = SC.trans; if (!T) return G.veil(a); if (fT !== T || fW !== Math.ceil(G.LW / 4)) field(T);
    if (a >= 0.985) return G.veil(1); if (a <= 0.01) return;
    const th = a * 1.2 - 0.05, d = img.data; for (let i = 0, j = 0; i < F.length; i++, j += 4) { const v = (th - F[i]) / 0.13, al = v <= 0 ? 0 : v >= 1 ? 1 : v * v * (3 - 2 * v);
      /* 墨邊略帶褐（暈開的淡墨），中心是墨黑 */ d[j] = 8 + (1 - al) * 22; d[j + 1] = 5 + (1 - al) * 14; d[j + 2] = 8 + (1 - al) * 10; d[j + 3] = al * 255 | 0; }
    IG.putImageData(img, 0, 0); const c = G.ctx; c.save(); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'medium'; c.drawImage(IC, 0, 0, G.LW, G.LH); c.restore(); };
  /* ---------- 1. 受擊邊緣光：給 162 用 ---------- */
  const SETS = new WeakMap(); G.GLFX = { rimSet: u => { let s = SETS.get(u); if (!s || s.size !== u.imgs.length) { s = new Set(u.imgs); SETS.set(u, s); } return s; }, on: () => !!(R() && R().on && R().pass && juice()) };
}));

/* ■ 272_war_lite
 * 說明    : ・G.WARLITE()＝合戰進行中（93 KASSEN 或 235 RGWAR）。
 *           ・畫質固定最低（217 讀 WARLITE → 3 級：不畫光影、霧帶，粒子 30%；丘陵的雪跟著變少）。
 *           ・一般妖怪受擊不畫白閃剪影（03 讀 WARLITE；頭目、精英照畫）。
 *           ・傷害數字同時最多 10 個（舊的先拿掉）；鏡頭震動不跳。
 *           ・實測（丘陵合戰第 8 波、CPU 降速 4 倍）：畫場景 85～125 → 30～50 ms／格。
 * 依賴    : 93_kassen（G.KASSEN）、235_rg_war（G.RGWAR）、217_mapfx（AQ）、03_actors（drawOni 白閃、G.NUMS）、00_core（G.render）
 */
G.MOD(2540, '272_war_lite', (function () {
  'use strict';
  const SC = G.SC;
  G.WARLITE = function () { const K = G.KZA(); if (K && K.c && !K.c.done) return true; const R = G.RGWAR, W = R && R.W && R.W(); return !!(W && !W.done && SC.id === 'G12'); };
  (function hk() { if (!G.render || !G.fxStep) return G.WAIT(hk, 80);
    const fs0 = G.fxStep; G.fxStep = function () { const r = fs0.apply(this, arguments); if (G.WARLITE()) { const N = G.NUMS; if (N && N.length > 10) N.splice(0, N.length - 10); } return r; };
    const r0 = G.render; G.render = function () { if (G.WARLITE()) SC.shake = 0; return r0.apply(this, arguments); }; })();
  /* 夥伴：合戰開始收起、結束放回 */
  (function hkP() { const PY = G.PARTY; if (!PY || !PY.sync) return G.WAIT(hkP, 80); const s0 = PY.sync; PY.sync = function () { const r = s0.apply(this, arguments); if (G.WARLITE() && !(G.TK && G.TK.LIVE && G.TK.LIVE.on)) PY.list = []; return r; };   /* 天下爭霸：夥伴類武將要上場 */
    let was = false; setInterval(() => { try { const on = G.WARLITE(); if (on !== was) { was = on; PY.sync(); } } catch (e) {} }, 300); })();
}));

/* ■ 276_hitfx_cap
 * 說明    : ・實測：一刀打中 12 隻 → 同一格新增約 50 個刀光／火花、33 個傷害數字、85 團地面揚塵，每隻還要做白閃剪影 → 卡頓。
 *           ・做法：每格記下主角打中的敵人；這一格結束時，依離主角遠近排序，只留最近 4 隻的
 *             傷害數字（G.NUMS）、火花與刀光（G.VX.L、G.FX）、揚塵（MAPFX.puffs）；其他隻的這些都拿掉、白閃取消。
 *           ・傷害照算、擊退照算，只減畫面效果。夥伴、士兵、英靈的攻擊不受影響。
 * 依賴    : 09_main（G.step）、03_actors（damageOni、G.NUMS、G.FX）、76_vfx（G.VX.L）、217_mapfx（MAPFX.puffs）
 */
G.MOD(2580, '276_hitfx_cap', (function () {
  'use strict';
  const N = 4, R = 46;
  let hit = null, base = null;
  const arrs = () => [G.NUMS, G.FX, G.VX && G.VX.L, G.MAPFX && G.MAPFX.puffs];
  (function hk() { if (!G.step || !G.damageOni || !G.VX) return G.WAIT(hk, 100);
    const dm = G.damageOni; G.damageOni = function (e, mult, big, fc, opt) { if (hit && e && !(opt && opt.party) && !hit.includes(e)) hit.push(e); return dm.apply(this, arguments); };
    const st0 = G.step; G.step = function () { if (G.mode !== 'play') return st0.apply(this, arguments); hit = []; base = arrs().map(a => a ? a.length : 0);
      const r = st0.apply(this, arguments);
      try { if (hit.length > N) { const H = G.H; hit.sort((a, b) => Math.hypot(a.x - H.x, a.y - H.y) - Math.hypot(b.x - H.x, b.y - H.y)); const keep = hit.slice(0, N), drop = hit.slice(N);
          const near = o => { if (!o || o.x === undefined) return true; return keep.some(e => Math.abs(o.x - e.x) < R && Math.abs((o.y || e.y) - e.y) < G.HERO_H * 2.2); };
          const farD = o => o && o.x !== undefined && drop.some(e => Math.abs(o.x - e.x) < R && Math.abs((o.y || e.y) - e.y) < G.HERO_H * 2.2);
          arrs().forEach((a, i) => { if (!a) return; for (let j = a.length - 1; j >= base[i]; j--) { const o = a[j]; if (farD(o) && !near(o)) a.splice(j, 1); } });
          for (const e of drop) e.flash = 0; } } catch (x) {}
      hit = null; return r; }; })();
}));
