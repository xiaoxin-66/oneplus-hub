/* 满天星 · UI 切换转场：黑洞漩涡（逐像素着色器：引力拉扯 + 漩涡扭转 + 吸积环）   文件：ui-fx.js */
(function () {
  'use strict';
  if (window.__uiFxLoaded) return;
  window.__uiFxLoaded = 1;

  var card = document.querySelector('.card');
  if (!card) return;
  var LOW = !!window.__BH_LOW;
  var bh = window.__bh;
  var MOBILE = /Android|iPhone|iPad|iPod|Mobile|HarmonyOS/i.test(navigator.userAgent || '');

  var cv = document.getElementById('starFx');
  if (!cv) {
    cv = document.createElement('canvas');
    cv.id = 'starFx';
    cv.setAttribute('aria-hidden', 'true');
    document.body.appendChild(cv);
  }
  cv.style.cssText = 'position:fixed;left:0;top:0;width:100%;height:100%;display:block;z-index:60;pointer-events:none;';

  var DPR = Math.min(LOW ? 1 : (MOBILE ? 1.25 : 1.5), window.devicePixelRatio || 1);
  var TDP = DPR;
  var VW = 0, VH = 0, hole = { x: 0, y: 0 };

  function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }

  var gl = null, prog = null;
  var uR = null, uS = null, uHole = null, uTex = null, uP = null, uDir = null, uRev = null, uTime = null, uMaxR = null, uA = null;
  var aP = -1;
  var vbo = null, texGL = null, texReady = false;
  var quad = null;

  function glInit() {
    texGL = null; texReady = false;
    try {
      var o = {
        alpha: true, antialias: true, depth: false, stencil: false,
        premultipliedAlpha: false, preserveDrawingBuffer: false, powerPreference: 'high-performance'
      };
      gl = cv.getContext('webgl', o) || cv.getContext('experimental-webgl', o);
    } catch (e) { gl = null; }
    if (!gl) return false;

    var VSH =
      'attribute vec2 aP;varying vec2 vP;uniform vec2 uR;' +
      'void main(){vP=aP;gl_Position=vec4(aP.x/uR.x*2.0-1.0,1.0-aP.y/uR.y*2.0,0.0,1.0);}';
    var taps = MOBILE || LOW ? 2 : 3;
    var FSH =
      '#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\n' +
      'uniform sampler2D uS;uniform vec2 uHole;uniform vec4 uTex;' +
      'uniform float uP,uDir,uRev,uTime,uMaxR,uA;varying vec2 vP;' +
      'vec2 rot(vec2 d,float a){float c=cos(a),s=sin(a);return vec2(d.x*c-d.y*s,d.x*s+d.y*c);}' +
      'void main(){' +
      'vec2 d=vP-uHole;float r=length(d)+0.0001;float rn=r/uMaxR;float s=clamp(uP,0.0,1.0);' +
      'float wf=1.0/(1.0+rn*rn*4.0);' +
      'float kd=max(1.0-s*1.25*wf,0.06);' +
      'float k=1.0/kd;' +
      'float ang=uDir*s*(0.18+1.6*wf);' +
      'vec2 rd=rot(d,ang);' +
      'vec4 acc=vec4(0.0);float wsum=0.0;' +
      'for(int i=0;i<' + taps + ';i++){' +
      'float f=float(i)/' + (taps - 1) + '.0;' +
      'vec2 sp=uHole+rd*k*(1.0+f*0.10*s);' +
      'vec2 uv=(sp-uTex.xy)/uTex.zw;' +
      'vec4 c=texture2D(uS,uv);' +
      'vec2 ed=smoothstep(vec2(0.0),vec2(0.012),uv)*(1.0-smoothstep(vec2(0.988),vec2(1.0),uv));' +
      'c*=ed.x*ed.y;' +
      'float w=1.0-f*0.6;' +
      'acc+=c*w;wsum+=w;}' +
      'vec4 col=acc/wsum;' +
      'col.a*=1.0-smoothstep(0.84,1.0,s);' +
      'float q=clamp(1.0-rn,0.0,1.0);' +
      'float ang2=atan(d.y,d.x+0.00001);' +
      'float sw=0.72+0.28*sin(ang2*6.0+rn*26.0-uTime*0.009);' +
      'float ringFade=uRev>0.5?1.0:(1.0-smoothstep(0.88,1.0,s));' +
      'float ring=smoothstep(0.05,0.0,abs(rn-(0.50-0.42*s)))*s*sw*ringFade;' +
      'float glow=pow(q,5.0)*s;' +
      'col.rgb+=vec3(0.50,0.72,1.0)*(ring*0.5+glow*0.25);' +
      'col.a=max(col.a,ring*0.30);' +
      'gl_FragColor=vec4(col.rgb,clamp(col.a*uA,0.0,1.0));' +
      '}';

    function mk(type, src) {
      var s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) return null;
      return s;
    }
    var vs = mk(gl.VERTEX_SHADER, VSH), fs = mk(gl.FRAGMENT_SHADER, FSH);
    if (!vs || !fs) return false;
    prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return false;
    gl.useProgram(prog);

    aP = gl.getAttribLocation(prog, 'aP');
    uR = gl.getUniformLocation(prog, 'uR');
    uS = gl.getUniformLocation(prog, 'uS');
    uHole = gl.getUniformLocation(prog, 'uHole');
    uTex = gl.getUniformLocation(prog, 'uTex');
    uP = gl.getUniformLocation(prog, 'uP');
    uDir = gl.getUniformLocation(prog, 'uDir');
    uRev = gl.getUniformLocation(prog, 'uRev');
    uTime = gl.getUniformLocation(prog, 'uTime');
    uMaxR = gl.getUniformLocation(prog, 'uMaxR');
    uA = gl.getUniformLocation(prog, 'uA');

    vbo = gl.createBuffer();
    quad = new Float32Array(8);
    gl.disable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.clearColor(0, 0, 0, 0);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    return true;
  }

  var OKGL = glInit();
  if (gl) {
    cv.addEventListener('webglcontextlost', function (e) {
      try { e.preventDefault(); } catch (err) {}
      OKGL = false;
      stop();
      card.style.opacity = '1';
      card.style.transform = 'none';
    }, false);
    cv.addEventListener('webglcontextrestored', function () {
      OKGL = glInit();
      if (OKGL) fit();
    }, false);
  }

  function fit() {
    VW = window.innerWidth || 1;
    VH = window.innerHeight || 1;
    cv.width = Math.max(1, Math.floor(VW * DPR));
    cv.height = Math.max(1, Math.floor(VH * DPR));
    cv.style.width = VW + 'px';
    cv.style.height = VH + 'px';
    hole.x = VW / 2;
    hole.y = VH * 0.70;
    if (gl) gl.viewport(0, 0, cv.width, cv.height);
  }
  fit();
  window.addEventListener('resize', fit);

  var shockEl = null;
  function reducedMotion() {
    return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }
  function fxShock(mode) {
    if (reducedMotion()) return;
    if (!shockEl) {
      shockEl = document.createElement('div');
      shockEl.className = 'fx-shock';
      shockEl.setAttribute('aria-hidden', 'true');
      document.body.appendChild(shockEl);
    }
    shockEl.style.left = hole.x + 'px';
    shockEl.style.top = hole.y + 'px';
    shockEl.classList.remove('suck', 'burst');
    void shockEl.offsetWidth;
    shockEl.classList.add(mode);
  }

  var raf = 0, dir = 1, box = null;
  var curCO = 0, pendingAlign = 0, lastT = 0;

  var cssCache = null, tex = null, texBusy = false;

  function rgbOf(c) {
    var m = /rgba?\(([^)]+)\)/.exec(c || '');
    if (!m) return null;
    var a = m[1].split(',');
    return { r: +a[0], g: +a[1], b: +a[2], a: a.length > 3 ? +a[3] : 1 };
  }

  function tintAt(x, y) {
    var el = null;
    try { el = document.elementFromPoint(x, y); } catch (e) { el = null; }
    if (!el) return null;
    if (el.__nbTint !== undefined) return el.__nbTint;
    var st = getComputedStyle(el);
    var res = null;
    var bg = rgbOf(st.backgroundColor);
    if (bg && bg.a > 0.08) res = bg;
    else {
      var tc = rgbOf(st.color);
      if (tc) { tc.a = 0.34; res = tc; }
    }
    el.__nbTint = res;
    return res;
  }

  function collectCss() {
    if (cssCache !== null) return cssCache;
    var out = '', i, j, sh, rs;
    try {
      for (i = 0; i < document.styleSheets.length; i++) {
        sh = document.styleSheets[i];
        try {
          rs = sh.cssRules;
          if (!rs) continue;
          for (j = 0; j < rs.length; j++) out += rs[j].cssText + '\n';
        } catch (e) {}
      }
    } catch (e) {}
    cssCache = out;
    return out;
  }

  var cache = {};

  function cardSig() {
    var t = card.textContent || '';
    var e = document.getElementById('err');
    if (e && e.textContent) t = t.replace(e.textContent, '');
    return t;
  }

  function visibleViewId() {
    var els = document.querySelectorAll('.view-container');
    for (var i = 0; i < els.length; i++) {
      if (els[i].style.display !== 'none') return els[i].id || '';
    }
    return '';
  }

  // 只读缓存：快照只存卡片内容，位置随当前 rect 平移（页面滚动/地址栏伸缩也能命中）
  function lookupTex(rect) {
    var e = cache[visibleViewId()];
    if (e && e.sig === cardSig() && !!rect &&
        Math.abs(e.w - rect.width) < 2.5 && Math.abs(e.h - rect.height) < 2.5) {
      tex = { c: e.c, x: rect.left, y: rect.top, w: e.w, h: e.h, sig: e.sig };
      return true;
    }
    tex = null;
    return false;
  }

  function texFits() {
    return !!tex && !!box &&
      Math.abs(tex.x - box.left) < 1.5 &&
      Math.abs(tex.y - box.top) < 1.5 &&
      Math.abs(tex.w - box.w) < 2.5 &&
      Math.abs(tex.h - box.h) < 2.5;
  }

  function capture(rect, cb) {
    if (texBusy || !rect || rect.height < 20) { if (cb) cb(); return; }
    texBusy = true;
    var w = rect.width, h = rect.height;
    var vk = visibleViewId(), sig = cardSig();
    var html = '';
    try { html = new XMLSerializer().serializeToString(card); } catch (e) { html = ''; }
    if (!html) { texBusy = false; if (cb) cb(); return; }

    var css = collectCss().replace(/</g, '&lt;');
    var svg =
      '<svg xmlns="http://www.w3.org/2000/svg" width="' + VW + '" height="' + VH + '">' +
      '<foreignObject x="0" y="0" width="' + VW + '" height="' + VH + '">' +
      '<div xmlns="http://www.w3.org/1999/xhtml" style="width:' + VW + 'px;height:' + VH + 'px;overflow:hidden;position:relative;background:transparent">' +
      '<style>' + css + '</style>' +
      '<style>*{animation:none !important;transition:none !important;opacity:1 !important;filter:none !important;}' +
      'html,body{margin:0 !important;padding:0 !important;background:transparent !important;}' +
      '.card{position:absolute !important;left:' + rect.left + 'px !important;top:' + rect.top + 'px !important;right:auto !important;bottom:auto !important;margin:0 !important;transform:none !important;}' +
      '</style>' +
      html + '</div></foreignObject></svg>';

    var img = new Image();
    function done(ok, src) {
      if (ok) {
        try {
          var c = document.createElement('canvas');
          c.width = Math.max(1, Math.round(w * TDP));
          c.height = Math.max(1, Math.round(h * TDP));
          var g = c.getContext('2d');
          var nw = img.naturalWidth || VW, nh = img.naturalHeight || VH;
          var sx = rect.left / VW * nw, sy = rect.top / VH * nh;
          var sw = w / VW * nw, sh = h / VH * nh;
          g.drawImage(src || img, sx, sy, sw, sh, 0, 0, c.width, c.height);
          tex = { c: c, x: rect.left, y: rect.top, w: w, h: h, sig: sig };
          if (vk) cache[vk] = tex;
          if (gl) { texReady = false; }
        } catch (e) { tex = null; }
      } else { tex = null; }
      texBusy = false;
      if (cb) cb();
    }
    img.onload = function () {
      // 用 createImageBitmap 把 SVG 光栅化挪到主线程之外，避免预拍时背景卡顿
      if (window.createImageBitmap) {
        var p = null;
        try { p = createImageBitmap(img); } catch (e) { p = null; }
        if (p && typeof p.then === 'function') {
          p.then(function (bmp) {
            done(true, bmp);
            try { if (bmp && bmp.close) bmp.close(); } catch (e) {}
          }, function () { done(true); });
          return;
        }
      }
      done(true);
    };
    img.onerror = function () { done(false); };
    var b64;
    try { b64 = btoa(unescape(encodeURIComponent(svg))); }
    catch (e) { b64 = ''; }
    if (b64) img.src = 'data:image/svg+xml;base64,' + b64;
    else img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }

  var prefetchTimer = 0;
  var lastAct = 0;
  ['pointerdown', 'touchstart', 'wheel', 'scroll', 'keydown'].forEach(function (ev) {
    window.addEventListener(ev, function () { lastAct = performance.now(); }, { passive: true });
  });
  function prefetchNow() {
    prefetchTimer = 0;
    if (!OKGL || reducedMotion() || document.hidden) return;
    if (window.__fxBusy || raf || phase !== 'idle' || texBusy ||
        document.documentElement.classList.contains('ui-busy') ||
        (lastAct && performance.now() - lastAct < 1500)) {
      prefetchTimer = setTimeout(prefetchNow, 600);
      return;
    }
    var r = card.getBoundingClientRect();
    if (!r || r.height < 20) return;
    if (lookupTex(r)) return;
    capture(r, null);
  }
  // 空闲时预拍当前视图，下次切换直接命中缓存；不在转场/加载关键路径上做光栅化
  function schedulePrefetch(delay) {
    if (!OKGL || reducedMotion()) return;
    if (prefetchTimer) clearTimeout(prefetchTimer);
    prefetchTimer = setTimeout(function () {
      prefetchTimer = 0;
      if (window.requestIdleCallback) {
        try { window.requestIdleCallback(prefetchNow, { timeout: 1400 }); return; } catch (e) {}
      }
      prefetchNow();
    }, delay == null ? 700 : delay);
  }

  // 取当前视图快照：命中缓存直接用；否则现拍（createImageBitmap 光栅化不占主线程），
  // 超时仍失败就回退 CSS 动画。
  function getTex(rect, cb) {
    if (lookupTex(rect)) { cb(true); return; }
    var done = false;
    var timer = setTimeout(function () { finish(false); }, 900);
    function finish(ok) {
      if (done) return;
      done = true;
      clearTimeout(timer);
      cb(ok);
    }
    function attempt() {
      if (done) return;
      if (lookupTex(rect)) { finish(true); return; }
      if (texBusy) { setTimeout(attempt, 50); return; }
      capture(rect, function () {
        if (done) return;
        if (lookupTex(rect)) finish(true);
        else finish(false);
      });
    }
    attempt();
  }

  function build(rect) {
    box = { left: rect.left, top: rect.top, w: rect.width, h: rect.height };
    var x1 = rect.left - hole.x, x2 = rect.left + rect.width - hole.x;
    var y1 = rect.top - hole.y, y2 = rect.top + rect.height - hole.y;
    var R = Math.max(
      Math.sqrt(x1 * x1 + y1 * y1), Math.sqrt(x1 * x1 + y2 * y2),
      Math.sqrt(x2 * x2 + y1 * y1), Math.sqrt(x2 * x2 + y2 * y2)
    );
    box.R = Math.max(140, R);
  }

  function uploadTex() {
    if (!gl || !tex) return false;
    try {
      if (!texGL) texGL = gl.createTexture();
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, texGL);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, tex.c);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      texReady = true;
      return true;
    } catch (e) { texReady = false; return false; }
  }

  function drawGL(t, reverse, now) {
    if (!gl || !texReady || !tex) return;
    var R = box && box.R ? box.R : 620;
    var x0 = Math.max(0, hole.x - R), x1 = Math.min(VW, hole.x + R);
    var y0 = Math.max(0, hole.y - R), y1 = Math.min(VH, hole.y + R);
    if (x1 <= x0 || y1 <= y0) return;
    quad[0] = x0; quad[1] = y0; quad[2] = x1; quad[3] = y0;
    quad[4] = x0; quad[5] = y1; quad[6] = x1; quad[7] = y1;

    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(gl.ARRAY_BUFFER, quad, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(aP);
    gl.vertexAttribPointer(aP, 2, gl.FLOAT, false, 0, 0);
    gl.uniform2f(uR, VW, VH);
    gl.uniform2f(uHole, hole.x, hole.y);
    gl.uniform4f(uTex, tex.x, tex.y, tex.w, tex.h);
    gl.uniform1f(uP, reverse ? 1 - t : t);
    gl.uniform1f(uDir, dir);
    gl.uniform1f(uRev, reverse ? 1 : 0);
    gl.uniform1f(uTime, now || 0);
    gl.uniform1f(uMaxR, R);
    gl.uniform1f(uA, reverse ? 1 - curCO : 1);
    gl.uniform1i(uS, 0);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, texGL);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  var phase = 'idle', t0 = 0, dur = 1000, jobCb = null;

  function render(now) {
    if (!t0) { t0 = now; }
    else if (pendingAlign) { pendingAlign = 0; if (now - t0 > 150) t0 = now; }
    var t = (now - t0) / dur;
    if (t < 0) t = 0;
    if (t > lastT + 0.12) t = lastT + 0.12;
    lastT = t;
    var p = Math.min(1, t);
    var reverse = phase === 'in';

    gl.viewport(0, 0, cv.width, cv.height);
    gl.clear(gl.COLOR_BUFFER_BIT);

    if (reverse) {
      curCO = clamp01((p - 0.78) / 0.22);
      card.style.opacity = curCO.toFixed(3);
    } else {
      curCO = 0;
    }

    drawGL(p, reverse, now);

    if (t >= 1) { finish(); return; }
    raf = requestAnimationFrame(render);
  }

  function finish() {
    if (raf) cancelAnimationFrame(raf);
    raf = 0; t0 = 0;
    var wasOut = phase === 'out';
    phase = 'idle';
    texReady = false; box = null;
    window.__fxBusy = 0;
    gl.viewport(0, 0, cv.width, cv.height);
    gl.clear(gl.COLOR_BUFFER_BIT);
    fxShow(false);
    card.style.transform = 'none';
    card.style.opacity = wasOut ? '0' : '1';
    var cb = jobCb;
    jobCb = null;
    if (cb) cb();
    schedulePrefetch(600);
  }

  function start(m, ms, cb) {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    phase = m;
    dur = Math.max(320, ms || 1000);
    t0 = 0; lastT = 0; curCO = 0; pendingAlign = 1;
    jobCb = cb || null;
    window.__fxBusy = 1;
    fxShow(true);
    card.style.opacity = '0';
    gl.viewport(0, 0, cv.width, cv.height);
    gl.clear(gl.COLOR_BUFFER_BIT);
    render(performance.now());
  }

  function stop() {
    if (raf) cancelAnimationFrame(raf);
    raf = 0; t0 = 0; phase = 'idle'; jobCb = null;
    window.__fxBusy = 0;
    texReady = false; box = null;
    if (gl) { gl.viewport(0, 0, cv.width, cv.height); gl.clear(gl.COLOR_BUFFER_BIT); }
    fxShow(false);
    card.style.transform = 'none';
  }

  function fxShow(on) {
    if (on) document.documentElement.classList.add('fx-busy');
    else document.documentElement.classList.remove('fx-busy');
  }

  function killAnims() {
    if (card.getAnimations) card.getAnimations().forEach(function (a) { a.cancel(); });
    card.style.animation = 'none';
    card.style.transition = 'none';
  }

  function fbOut(ms, cb) {
    killAnims();
    card.style.transition = 'none';
    card.style.opacity = '1';
    card.style.transform = 'none';
    requestAnimationFrame(function () {
      card.style.transition = 'transform ' + ms + 'ms cubic-bezier(.4,0,.55,1),opacity ' + ms + 'ms ease-in';
      card.style.transform = 'scale(0.9)';
      card.style.opacity = '0';
      setTimeout(function () { if (cb) cb(); }, ms);
    });
  }

  function fbIn(ms) {
    killAnims();
    card.style.transition = 'none';
    card.style.transform = 'scale(0.9)';
    card.style.opacity = '0';
    requestAnimationFrame(function () {
      card.style.transition = 'transform ' + ms + 'ms cubic-bezier(.2,0,.4,1),opacity ' + ms + 'ms ease-out';
      card.style.transform = 'scale(1)';
      card.style.opacity = '1';
    });
  }

  function enter(ms) {
    if (reducedMotion()) {
      card.style.opacity = '1';
      card.style.transform = 'none';
      return;
    }
    fxShock('burst');
    var total = Math.max(620, ms || 860);
    if (!OKGL) { fbIn(Math.max(560, ms || 800)); return; }
    killAnims();
    var rect = card.getBoundingClientRect();
    if (!rect || rect.height < 20) {
      stop();
      card.style.opacity = '1';
      card.style.transform = 'none';
      return;
    }
    dir = Math.random() < 0.5 ? -1 : 1;
    card.style.transform = 'none';
    card.style.opacity = '0';
    if (bh) bh.punch(2.3);

    getTex(rect, function (ok) {
      if (!ok) { fbIn(total); schedulePrefetch(total + 700); return; }
      build(rect);
      if (!texFits() || !uploadTex()) { fbIn(total); schedulePrefetch(total + 700); return; }
      start('in', total, null);
    });
  }

  function collapse(cb, ms) {
    if (reducedMotion()) {
      card.style.opacity = '0';
      if (cb) cb();
      return;
    }
    fxShock('suck');
    var total = Math.max(780, Math.min(1150, ms ? ms * 2.1 : 1000));
    var fired = false;
    function once() { if (fired) return; fired = true; if (cb) cb(); }

    var rect = card.getBoundingClientRect();
    if (!rect || rect.height < 20) {
      card.style.opacity = '0';
      if (cb) setTimeout(cb, 60);
      return;
    }
    if (!OKGL) { fbOut(Math.min(520, total * 0.5), once); card.style.opacity = '0'; return; }

    killAnims();
    dir = Math.random() < 0.5 ? -1 : 1;
    card.style.transform = 'none';
    card.style.opacity = '1';

    getTex(rect, function (ok) {
      if (!ok) { fbOut(total, function () { card.style.opacity = '0'; once(); }); return; }
      build(rect);
      if (!texFits() || !uploadTex()) { fbOut(total, function () { card.style.opacity = '0'; once(); }); return; }
      start('out', total, function () { card.style.opacity = '0'; once(); });
      if (bh) bh.punch(2.2);
    });

    setTimeout(function () {
      if (fired) return;
      stop();
      card.style.opacity = '0';
      once();
    }, Math.round(total * 1.8) + 520);
  }

  window.uiEnter = enter;
  window.uiCollapse = collapse;
  window.uiReset = function () {
    collapse(function () { setTimeout(function () { enter(860); }, 110); }, 950);
  };
  window.__uiFxStop = stop;
  window.uiStopFx = stop;

  var logo = document.querySelector('.logo');
  if (logo) logo.addEventListener('click', function () { window.uiReset(); });

  window.addEventListener('pageshow', function (e) {
    if (e.persisted) { stop(); enter(880); }
  });

  card.style.willChange = 'transform, opacity';
  enter(1000);
})();
