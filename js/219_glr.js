/* ==========================================================================
 * 檔案    : js/219_glr.js
 * 版本    : r3.352.0  (2026-12-01)　WebGL 第二步：雨絲／塵點／水滴改小貼圖（天候全部走 WebGL）、水墨連擊字改畫在 WebGL 層、WebGL 開啟時自動畫質門檻放寬（30ms 持續 2.5 秒才降）、手機開局全開（不支援 WebGL 才從 1 級起）
 * 舊版    : r3.351.0  (2026-12-04)　WebGL 繪圖層第一步：場景中的圖片（背景、角色、敵人、夥伴、遮擋、特效圖集）改由 WebGL 批次畫在下層
 * 說明    : 雙層畫布——
 *           下層 #glcv（WebGL）：畫場景期間（G.drawWorld 內）所有「從圖片貼圖」的 drawImage，依呼叫順序批次畫；同一張圖只上傳一次貼圖。
 *           上層 #cv（原本的 2D）：線條、文字、漸層、程式做的小畫布（傷害數字、白閃剪影、色調層）、介面全部照舊，背景改透明。
 *           走 2D 的情況（維持原畫法）：來源是畫布、正在裁切（clip）、有濾鏡（filter）、有陰影模糊、混色不是一般／疊加（lighter）、圖太大。
 *           ・畫面底色：G.render 與 SC.begin 的全螢幕底色（#0d0b10）在 WebGL 模式改成清空上層，底色由下層畫。
 *           ・貼圖回收：15 秒沒用到的貼圖釋放（之後要畫再上傳）；圖片已被 57_mem 釋放的也一起刪。
 *           ・WebGL2 有縮圖鏈（mipmap，縮小不閃爍），沒有就用 WebGL1 線性插值。顯示卡內容遺失時自動退回 2D。
 *           ・開關：設定→遊戲「WebGL 繪圖」（SAVE.data.glr：0＝關，預設開）；G.GLR.on 看目前是否生效。
 * 依賴    : 00_core（G.cv／G.ctx／G.render／G.LW／G.LH）、03_actors（G.drawWorld）、02_scene（SC.begin 底色）、16_growth（G.SET_EXTRA）
 * ========================================================================== */
(function () {
  'use strict';
  const cv = G.cv, ctx = G.ctx; if (!cv || !ctx) return;
  const want = () => !(G.SAVE && G.SAVE.data && G.SAVE.data.glr === 0);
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
  const VS = 'attribute vec2 p;attribute vec2 u;attribute float a;uniform vec2 r;varying vec2 vu;varying float va;void main(){vu=u;va=a;gl_Position=vec4(p.x/r.x*2.0-1.0,1.0-p.y/r.y*2.0,0.0,1.0);}';
  const FS = 'precision mediump float;uniform sampler2D t;varying vec2 vu;varying float va;void main(){gl_FragColor=texture2D(t,vu)*va;}';
  let prog, aP, aU, aA, uR, buf;
  function init() {
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
    prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
    gl.useProgram(prog); aP = gl.getAttribLocation(prog, 'p'); aU = gl.getAttribLocation(prog, 'u'); aA = gl.getAttribLocation(prog, 'a'); uR = gl.getUniformLocation(prog, 'r');
    buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, VB.byteLength, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(aP); gl.enableVertexAttribArray(aU); gl.enableVertexAttribArray(aA);
    gl.vertexAttribPointer(aP, 2, gl.FLOAT, false, 20, 0); gl.vertexAttribPointer(aU, 2, gl.FLOAT, false, 20, 8); gl.vertexAttribPointer(aA, 1, gl.FLOAT, false, 20, 16);
    gl.enable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.activeTexture(gl.TEXTURE0);
    gl.uniform1i(gl.getUniformLocation(prog, 't'), 0); TX.clear(); GLR.ok = true; }
  /* ---------- 批次 ---------- */
  const QMAX = 3000, VB = new Float32Array(QMAX * 6 * 5); let nq = 0, curT = null, curB = -1;
  function flush() { if (!nq) return; gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, VB.subarray(0, nq * 30)); gl.bindTexture(gl.TEXTURE_2D, curT.t);
    if (curB === 1) gl.blendFunc(gl.ONE, gl.ONE); else gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.drawArrays(gl.TRIANGLES, 0, nq * 6); GLR.calls++; nq = 0; }
  /* ---------- 貼圖 ---------- */
  const TX = new Map(); let frameNo = 0;
  /* 程式畫的小畫布：內容有變（__v 版本號）就重新上傳；尺寸變了整張重建 */
  function tex(im) { const isC = im instanceof HTMLCanvasElement; let e = TX.get(im);
    if (e) { e.f = frameNo; if (!isC || (e.v === im.__v && e.W === im.width && e.H === im.height)) return e;
      if (curT === e) flush(); gl.bindTexture(gl.TEXTURE_2D, e.t); try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); } catch (x) { return null; } e.v = im.__v; e.W = im.width; e.H = im.height; if (e.mip) gl.generateMipmap(gl.TEXTURE_2D); GLR.up++; if (curT) gl.bindTexture(gl.TEXTURE_2D, curT.t); return e; }
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); } catch (x) { gl.deleteTexture(t); return null; }
    const W = isC ? im.width : im.naturalWidth, H = isC ? im.height : im.naturalHeight, pot = !(W & (W - 1)) && !(H & (H - 1));
    if (GL2 || pot) { gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); } else gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    if (curT) gl.bindTexture(gl.TEXTURE_2D, curT.t);
    e = { t, W, H, src: isC ? null : im.src, f: frameNo, v: im.__v, mip: GL2 || pot }; TX.set(im, e); GLR.up++; return e; }
  function gc_() { for (const [im, e] of TX) if (frameNo - e.f > 900 || (e.src !== null && (im.src !== e.src || !im.complete))) { gl.deleteTexture(e.t); TX.delete(im); } GLR.tex = TX.size; }
  /* ---------- 攔截 2D 的 drawImage／clip／save／restore／fillRect ---------- */
  const di0 = ctx.drawImage, sv0 = ctx.save, rs0 = ctx.restore, cl0 = ctx.clip, fr0 = ctx.fillRect;
  /* 其他畫布的內容版本號（畫了東西就 +1），給上面判斷要不要重新上傳 */
  const P2 = CanvasRenderingContext2D.prototype; ['fillRect', 'clearRect', 'strokeRect', 'fill', 'stroke', 'drawImage', 'putImageData', 'fillText', 'strokeText'].forEach(k => { const f = P2[k]; P2[k] = function () { if (this !== ctx) { const c = this.canvas; c.__v = (c.__v | 0) + 1; } return f.apply(this, arguments); }; });
  const CS = [0]; let clipN = 0;
  ctx.save = function () { CS.push(clipN); return sv0.call(ctx); };
  ctx.restore = function () { if (CS.length > 1) clipN = CS.pop(); return rs0.call(ctx); };
  ctx.clip = function () { clipN++; return cl0.apply(ctx, arguments); };
  ctx.fillRect = function (x, y, w, h) { if (GLR.frame && w >= G.LW - 1 && h >= G.LH - 1 && x <= 0 && y <= 0 && ctx.fillStyle === '#0d0b10' && ctx.globalAlpha === 1) { const t = ctx.getTransform(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height); ctx.setTransform(t); return; } return fr0.call(ctx, x, y, w, h); };
  ctx.drawImage = function (im) {
    if (!GLR.pass || clipN) return di0.apply(ctx, arguments); const isC = im instanceof HTMLCanvasElement;
    if (isC ? (!im.width || !im.height || im.width * im.height > 600000 || im === cv) : !(im instanceof HTMLImageElement && im.complete && im.naturalWidth)) return di0.apply(ctx, arguments);
    const op = ctx.globalCompositeOperation, b = op === 'source-over' ? 0 : op === 'lighter' ? 1 : -1;
    if (b < 0 || ctx.filter !== 'none' || (ctx.shadowBlur > 0 && ctx.shadowColor !== 'rgba(0, 0, 0, 0)') || (!isC && (im.naturalWidth > MAXT || im.naturalHeight > MAXT))) { GLR.fb++; return di0.apply(ctx, arguments); }
    const ga = ctx.globalAlpha; if (ga <= 0) return;
    const e = tex(im); if (!e) return di0.apply(ctx, arguments);
    const n = arguments.length; let sx = 0, sy = 0, sw = e.W, sh = e.H, dx, dy, dw, dh;
    if (n >= 9) { sx = arguments[1]; sy = arguments[2]; sw = arguments[3]; sh = arguments[4]; dx = arguments[5]; dy = arguments[6]; dw = arguments[7]; dh = arguments[8]; }
    else if (n >= 5) { dx = arguments[1]; dy = arguments[2]; dw = arguments[3]; dh = arguments[4]; }
    else { dx = arguments[1]; dy = arguments[2]; dw = e.W; dh = e.H; }
    if (!sw || !sh || !dw || !dh) return;
    if (e !== curT || b !== curB) { flush(); curT = e; curB = b; } if (nq >= QMAX) flush();
    const m = ctx.getTransform(), A = m.a, B = m.b, C = m.c, D = m.d, E = m.e, F = m.f, x1 = dx + dw, y1 = dy + dh;
    const u0 = sx / e.W, v0 = sy / e.H, u1 = (sx + sw) / e.W, v1 = (sy + sh) / e.H;
    const p0x = A * dx + C * dy + E, p0y = B * dx + D * dy + F, p1x = A * x1 + C * dy + E, p1y = B * x1 + D * dy + F, p2x = A * dx + C * y1 + E, p2y = B * dx + D * y1 + F, p3x = A * x1 + C * y1 + E, p3y = B * x1 + D * y1 + F;
    let o = nq * 30; const V = VB;
    V[o++] = p0x; V[o++] = p0y; V[o++] = u0; V[o++] = v0; V[o++] = ga; V[o++] = p1x; V[o++] = p1y; V[o++] = u1; V[o++] = v0; V[o++] = ga; V[o++] = p2x; V[o++] = p2y; V[o++] = u0; V[o++] = v1; V[o++] = ga;
    V[o++] = p1x; V[o++] = p1y; V[o++] = u1; V[o++] = v0; V[o++] = ga; V[o++] = p3x; V[o++] = p3y; V[o++] = u1; V[o++] = v1; V[o++] = ga; V[o++] = p2x; V[o++] = p2y; V[o++] = u0; V[o++] = v1; V[o++] = ga;
    nq++; GLR.n++; };
  /* ---------- 每格流程 ---------- */
  function begin() { if (gc.width !== cv.width || gc.height !== cv.height) { gc.width = cv.width; gc.height = cv.height; }
    gl.viewport(0, 0, gc.width, gc.height); gl.useProgram(prog); gl.uniform2f(uR, gc.width, gc.height); gl.clearColor(13 / 255, 11 / 255, 16 / 255, 1); gl.clear(gl.COLOR_BUFFER_BIT); curT = null; curB = -1; nq = 0; GLR.n = 0; GLR.up = 0; GLR.calls = 0; GLR.fb = 0; }
  let shown = false; const show = v => { if (v === shown) return; shown = v; gc.style.visibility = v ? 'visible' : 'hidden'; cv.style.background = v ? 'transparent' : ''; };
  gc.addEventListener('webglcontextlost', ev => { ev.preventDefault(); GLR.ok = false; GLR.on = false; show(false); }, false);
  gc.addEventListener('webglcontextrestored', () => { try { init(); } catch (x) { GLR.ok = false; } }, false);
  try { init(); } catch (x) { console.warn('glr', x); GLR.ok = false; return; }
  (function hk() { if (!G.render || !G.drawWorld) return setTimeout(hk, 200);
    setTimeout(() => {   /* 等其他模組都掛完，包在最外層 */
      const dw0 = G.drawWorld; G.drawWorld = function () { if (!GLR.frame) return dw0.apply(this, arguments); begin(); GLR.pass = 1; GLR.drew = 1;
        try { return dw0.apply(this, arguments); } finally { GLR.pass = 0; flush(); } };
      const r0 = G.render; G.render = function () { frameNo++; const use = GLR.ok && want() && G.mode !== 'load' && G.mode !== 'title'; GLR.on = use; GLR.frame = use; GLR.drew = 0;
        try { return r0.apply(this, arguments); } finally { GLR.frame = false; show(use && GLR.drew); if (!(frameNo % 120)) gc_(); } };
    }, 1700); })();
  /* r3.352.0：場景外的大量貼圖（水墨連擊字）也可借用下層：畫在場景圖之上、2D 上層之下 */
  GLR.extra = function (fn) { if (!(GLR.frame && GLR.drew && GLR.ok)) return fn(); GLR.pass = 1; try { return fn(); } finally { GLR.pass = 0; flush(); } };
  (G.SET_EXTRA = G.SET_EXTRA || []).push(() => ['WebGL 繪圖', want() ? (GLR.ok ? '開' : '開（不支援）') : '關', () => { G.SAVE.data.glr = want() ? 0 : 1; G.SAVE.markDirty(); }]);
})();
