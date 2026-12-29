/* 满天星 · UI 切片碎裂 / 黑洞引力场拉扯吸入·吐出重组（WebGL 单批次渲染）   文件：ui-fx.js */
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

  var DPR = Math.min(MOBILE || LOW ? 1.5 : 2, window.devicePixelRatio || 1);
  var TDP = Math.min(3, Math.max(DPR, window.devicePixelRatio || 1));
  var VW = 0, VH = 0, hole = { x: 0, y: 0 };

  function rnd(a, b) { return a + Math.random() * (b - a); }
  function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }

  var gl = null, prog = null, uR = null, uS = null, aP = -1, aT = -1, aA = -1;
  var vbo = null, ibo = null, texGL = null, texReady = false, VPF = 5;
  var verts = null, idx = null, vTotal = 0, iTotal = 0;

  function glInit() {
    try {
      var o = {
        alpha: true, antialias: true, depth: false, stencil: false,
        premultipliedAlpha: false, preserveDrawingBuffer: false, powerPreference: 'high-performance'
      };
      gl = cv.getContext('webgl', o) || cv.getContext('experimental-webgl', o);
    } catch (e) { gl = null; }
    if (!gl) return false;

    var VSH =
      'attribute vec2 aP;attribute vec2 aT;attribute float aA;' +
      'varying vec2 vT;varying float vA;uniform vec2 uR;' +
      'void main(){vT=aT;vA=aA;gl_Position=vec4(aP.x/uR.x*2.0-1.0,1.0-aP.y/uR.y*2.0,0.0,1.0);}';
    var FSH =
      'precision mediump float;uniform sampler2D uS;varying vec2 vT;varying float vA;' +
      'void main(){vec4 c=texture2D(uS,vT);gl_FragColor=vec4(c.rgb,c.a*vA);}';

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
    aT = gl.getAttribLocation(prog, 'aT');
    aA = gl.getAttribLocation(prog, 'aA');
    uR = gl.getUniformLocation(prog, 'uR');
    uS = gl.getUniformLocation(prog, 'uS');

    vbo = gl.createBuffer();
    ibo = gl.createBuffer();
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
      stop();
      card.style.opacity = '1';
      card.style.transform = 'none';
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
  function fxShock(mode) {
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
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

  var raf = 0, shards = [], dir = 1, box = null;
  var curCO = 0, pendingAlign = 0, lastT = 0;

  var cssCache = null, tex = null, texBusy = false;
  var ATW = 0;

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

  function texOk(rect, sig) {
    return !!tex && !!rect &&
      Math.abs(tex.x - rect.left) < 1.5 &&
      Math.abs(tex.y - rect.top) < 1.5 &&
      Math.abs(tex.w - rect.width) < 2.5 &&
      Math.abs(tex.h - rect.height) < 2.5 &&
      (sig === undefined || tex.sig === sig);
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
    function done(ok) {
      if (ok) {
        try {
          var c = document.createElement('canvas');
          c.width = Math.max(1, Math.round(w * TDP));
          c.height = Math.max(1, Math.round(h * TDP));
          var g = c.getContext('2d');
          var nw = img.naturalWidth || VW, nh = img.naturalHeight || VH;
          var sx = rect.left / VW * nw, sy = rect.top / VH * nh;
          var sw = w / VW * nw, sh = h / VH * nh;
          g.drawImage(img, sx, sy, sw, sh, 0, 0, c.width, c.height);
          tex = { c: c, x: rect.left, y: rect.top, w: w, h: h, sig: card.textContent || '' };
          if (gl) { texReady = false; ATW = c.width; }
        } catch (e) { tex = null; }
      } else { tex = null; }
      texBusy = false;
      if (cb) cb();
    }
    img.onload = function () { done(true); };
    img.onerror = function () { done(false); };
    var b64;
    try { b64 = btoa(unescape(encodeURIComponent(svg))); }
    catch (e) { b64 = ''; }
    if (b64) img.src = 'data:image/svg+xml;base64,' + b64;
    else img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }

  function prepare(cb) {
    var tries = 0;
    function step() {
      var r = card.getBoundingClientRect();
      if (!r || r.height < 20) { cb(r); return; }
      if (texOk(r)) { cb(r); return; }
      if (tries > 6) { cb(r); return; }
      tries++;
      if (texBusy) { setTimeout(step, 40); return; }
      capture(r, function () { setTimeout(step, 0); });
    }
    step();
  }

  function clipToRect(pts, L, T, R, B) {
    var poly = pts;
    var sides = [
      { ok: function (p) { return p.x >= L; }, cut: function (a, b) { var t = (L - a.x) / (b.x - a.x); return { x: L, y: a.y + (b.y - a.y) * t }; } },
      { ok: function (p) { return p.x <= R; }, cut: function (a, b) { var t = (R - a.x) / (b.x - a.x); return { x: R, y: a.y + (b.y - a.y) * t }; } },
      { ok: function (p) { return p.y >= T; }, cut: function (a, b) { var t = (T - a.y) / (b.y - a.y); return { x: a.x + (b.x - a.x) * t, y: T }; } },
      { ok: function (p) { return p.y <= B; }, cut: function (a, b) { var t = (B - a.y) / (b.y - a.y); return { x: a.x + (b.x - a.x) * t, y: B }; } }
    ];
    for (var s = 0; s < 4; s++) {
      var sd = sides[s], res = [], n = poly.length, i, cur, prev, ci, pi;
      if (n < 3) return null;
      for (i = 0; i < n; i++) {
        cur = poly[i]; prev = poly[(i + n - 1) % n];
        ci = sd.ok(cur); pi = sd.ok(prev);
        if (ci) {
          if (!pi) res.push(sd.cut(prev, cur));
          res.push(cur);
        } else if (pi) res.push(sd.cut(prev, cur));
      }
      poly = res;
      if (poly.length < 3) return null;
    }
    return poly;
  }

  function clipHalf(poly, px, py, nx, ny) {
    var res = [], n = poly.length, i, cur, prev, dc, dp, t;
    if (n < 3) return null;
    for (i = 0; i < n; i++) {
      cur = poly[i]; prev = poly[(i + n - 1) % n];
      dc = (cur.x - px) * nx + (cur.y - py) * ny;
      dp = (prev.x - px) * nx + (prev.y - py) * ny;
      if (dc <= 0) {
        if (dp > 0) {
          t = dp / (dp - dc);
          res.push({ x: prev.x + (cur.x - prev.x) * t, y: prev.y + (cur.y - prev.y) * t });
        }
        res.push(cur);
      } else if (dp <= 0) {
        t = dp / (dp - dc);
        res.push({ x: prev.x + (cur.x - prev.x) * t, y: prev.y + (cur.y - prev.y) * t });
      }
    }
    return res.length >= 3 ? res : null;
  }

  function clipRound(poly, L, T, R, B, r) {
    poly = clipToRect(poly, L, T, R, B);
    if (!poly || !r) return poly;
    var step = Math.PI / 2 / 10, corners = [
      [L + r, T + r, Math.PI],
      [R - r, T + r, Math.PI * 1.5],
      [R - r, B - r, 0],
      [L + r, B - r, Math.PI * 0.5]
    ];
    for (var c = 0; c < 4; c++) {
      var cx = corners[c][0], cy = corners[c][1], a0 = corners[c][2];
      for (var k = 0; k <= 10; k++) {
        var a = a0 + step * k, nx = Math.cos(a), ny = Math.sin(a);
        poly = clipHalf(poly, cx + nx * r, cy + ny * r, nx, ny);
        if (!poly) return null;
      }
    }
    return poly;
  }

  function addShard(pts) {
    var i, n = pts.length, sx = 0, sy = 0;
    for (i = 0; i < n; i++) { sx += pts[i].x; sy += pts[i].y; }
    sx /= n; sy /= n;
    sx = Math.round(sx * DPR) / DPR;
    sy = Math.round(sy * DPR) / DPR;

    var minx = 1e9, miny = 1e9, maxx = -1e9, maxy = -1e9;
    for (i = 0; i < n; i++) {
      var p = pts[i];
      if (p.x < minx) minx = p.x;
      if (p.y < miny) miny = p.y;
      if (p.x > maxx) maxx = p.x;
      if (p.y > maxy) maxy = p.y;
    }

    var hdx = sx - hole.x, hdy = sy - hole.y;
    shards.push({
      wp: pts, loc: null,
      cx: sx, cy: sy,
      bx: minx, by: miny, bw: Math.max(2, maxx - minx), bh: Math.max(2, maxy - miny),
      r0: Math.sqrt(hdx * hdx + hdy * hdy) || 1,
      a0: Math.atan2(hdy, hdx),
      rot0: rnd(-0.16, 0.16),
      spin: rnd(-0.5, 0.5),
      swirl: 0.85 + Math.random() * 0.3,
      ex: rnd(0, 0.035),
      trav: rnd(0.9, 1.0)
    });
  }

  function build(rect) {
    shards = [];
    box = { left: rect.left, top: rect.top, w: rect.width, h: rect.height };
    var L = rect.left, T = rect.top, R = rect.left + rect.width, B = rect.top + rect.height;
    var br = 0;
    try { br = parseFloat(getComputedStyle(card).borderTopLeftRadius) || 0; } catch (e) { br = 0; }
    br = Math.max(0, Math.min(br, rect.width / 2, rect.height / 2));
    var ixx = L + rect.width * rnd(0.36, 0.64);
    var iyy = T + rect.height * rnd(0.34, 0.60);
    box.ix = ixx; box.iy = iyy;

    var hxl = ixx - L, hxr = R - ixx, hyt = iyy - T, hyb = B - iyy;

    var N = MOBILE || LOW ? 18 : 24;
    var step = 6.28318 / N, raw = [], tot = 0, i;
    for (i = 0; i < N; i++) { var sv = step * rnd(0.62, 1.38); raw.push(sv); tot += sv; }
    var kf = 6.28318 / tot, ang = rnd(0, 6.28318), angs = [ang];
    for (i = 0; i < N; i++) { ang += raw[i] * kf; angs.push(ang); }

    var RK = [0, 0.18, 0.37, 0.58, 0.79, 1.0];
    var rad = [];
    for (i = 0; i <= 5; i++) rad.push(i === 0 ? 0 : (i === 5 ? 1.0 : RK[i] * rnd(0.95, 1.05)));

    var V = [], r, a, row, jr, cc, ss, kt;
    for (r = 0; r <= 5; r++) {
      row = [];
      for (a = 0; a < N; a++) {
        jr = r === 5 ? 1.06 : (1 + rnd(-0.045, 0.045));
        cc = Math.cos(angs[a]); ss = Math.sin(angs[a]);
        kt = 1 / Math.max(Math.abs(cc), Math.abs(ss));
        row.push({
          x: ixx + cc * kt * rad[r] * (cc > 0 ? hxr : hxl) * jr,
          y: iyy + ss * kt * rad[r] * (ss > 0 ? hyb : hyt) * jr
        });
      }
      row.push(row[0]);
      V.push(row);
    }

    var cp, p1, p2, p3, p4;
    for (r = 0; r < 5; r++) {
      for (a = 0; a < N; a++) {
        p1 = V[r][a]; p2 = V[r][a + 1]; p3 = V[r + 1][a + 1]; p4 = V[r + 1][a];
        cp = clipRound([p1, p2, p3, p4], L, T, R, B, br);
        if (cp && cp.length >= 3) addShard(cp);
      }
    }

    var mr = 160, j2, ddx, ddy, dd;
    for (j2 = 0; j2 < shards.length; j2++) {
      ddx = shards[j2].cx - hole.x; ddy = shards[j2].cy - hole.y;
      dd = Math.sqrt(ddx * ddx + ddy * ddy);
      if (dd > mr) mr = dd;
    }
    box.R = mr;
  }

  function prepLoc() {
    if (!tex) return;
    for (var i = 0; i < shards.length; i++) {
      var s = shards[i], loc = [], j, v;
      for (j = 0; j < s.wp.length; j++) {
        v = s.wp[j];
        loc.push(v.x - s.cx, v.y - s.cy, (v.x - tex.x) / tex.w, (v.y - tex.y) / tex.h);
      }
      s.loc = loc;
    }
  }

  function buildBuf() {
    var vc = 0, ic = 0, i, L, k;
    for (i = 0; i < shards.length; i++) { L = shards[i].wp.length; vc += L; ic += (L - 2) * 3; }
    vTotal = vc; iTotal = ic;
    verts = new Float32Array(vc * VPF);
    var ix = new Uint16Array(ic);
    var vb = 0, ib = 0;
    for (i = 0; i < shards.length; i++) {
      L = shards[i].wp.length;
      for (k = 1; k < L - 1; k++) { ix[ib++] = vb; ix[ib++] = vb + k; ix[ib++] = vb + k + 1; }
      vb += L;
    }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ix, gl.STATIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(gl.ARRAY_BUFFER, verts.byteLength, gl.DYNAMIC_DRAW);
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

  function drawGL(t, reverse) {
    if (!gl || !texReady || !verts || !iTotal) return;
    var Rbox = box && box.R ? box.R : 620;
    var off = 0, i, j, k;

    for (i = 0; i < shards.length; i++) {
      var s = shards[i];
      var nv = s.wp.length;
      var vs = off, ve = off + nv * VPF;
      off = ve;
      if (!s.loc) { for (k = vs; k < ve; k += VPF) verts[k + 4] = 0; continue; }

      var p = clamp01((t - s.ex) / s.trav);
      var q = reverse ? 1 - p : p;
      var e = Math.pow(clamp01((q - 0.05) / 0.95), reverse ? 1.5 : 2.2);
      var E = Math.pow(clamp01((q - 0.02) / 0.98), 2.2) * 1.45;
      if (reverse) E *= 0.94;
      var R = Rbox * (0.72 + 1.9 * E);
      var R2 = R * R;

      var alpha = clamp01((1 - e) / 0.12);
      if (reverse) alpha *= 1 - curCO;
      if (alpha <= 0.012) { for (k = vs; k < ve; k += VPF) verts[k + 4] = 0; continue; }

      var sc = 1 - 0.5 * e * e;
      var jit = s.rot0 * E * 0.6;
      var cj = Math.cos(jit) * sc, sj = Math.sin(jit) * sc;
      var twist = dir * (0.55 + s.swirl * 0.9) * E;

      var loc = s.loc;
      for (j = 0, k = 0; j < nv; j++, k += 4) {
        var wx = s.cx + cj * loc[k] - sj * loc[k + 1] - hole.x;
        var wy = s.cy + sj * loc[k] + cj * loc[k + 1] - hole.y;
        var r2 = wx * wx + wy * wy;
        var r = Math.sqrt(r2) + 0.001;
        var w = R2 / (R2 + r2);
        var kd = 1 - E * w;
        if (kd < 0) kd = 0;
        var del = twist * w;
        var cd = 1, sd = 0;
        if (del > 0.0015 || del < -0.0015) { cd = Math.cos(del); sd = Math.sin(del); }
        var nx = (wx * cd - wy * sd) * kd;
        var ny = (wx * sd + wy * cd) * kd;
        var o = vs + j * VPF;
        verts[o] = Math.round((hole.x + nx) * DPR) / DPR;
        verts[o + 1] = Math.round((hole.y + ny) * DPR) / DPR;
        verts[o + 2] = loc[k + 2];
        verts[o + 3] = loc[k + 3];
        verts[o + 4] = alpha * clamp01((r * kd - 16) / 64);
      }
    }

    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, verts);
    gl.enableVertexAttribArray(aP);
    gl.vertexAttribPointer(aP, 2, gl.FLOAT, false, VPF * 4, 0);
    gl.enableVertexAttribArray(aT);
    gl.vertexAttribPointer(aT, 2, gl.FLOAT, false, VPF * 4, 8);
    gl.enableVertexAttribArray(aA);
    gl.vertexAttribPointer(aA, 1, gl.FLOAT, false, VPF * 4, 16);
    gl.uniform2f(uR, VW, VH);
    gl.uniform1i(uS, 0);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, texGL);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
    gl.drawElements(gl.TRIANGLES, iTotal, gl.UNSIGNED_SHORT, 0);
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

    drawGL(p, reverse);

    if (t >= 1) { finish(); return; }
    raf = requestAnimationFrame(render);
  }

  function finish() {
    if (raf) cancelAnimationFrame(raf);
    raf = 0; t0 = 0;
    var wasOut = phase === 'out';
    phase = 'idle';
    shards = []; verts = null; iTotal = 0; texReady = false;
    window.__fxBusy = 0;
    gl.viewport(0, 0, cv.width, cv.height);
    gl.clear(gl.COLOR_BUFFER_BIT);
    card.style.transform = 'none';
    card.style.opacity = wasOut ? '0' : '1';
    var cb = jobCb;
    jobCb = null;
    if (cb) cb();
    setTimeout(function () {
      if (!raf) capture(card.getBoundingClientRect(), null);
    }, 360);
  }

  function start(m, ms, cb) {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    phase = m;
    dur = Math.max(320, ms || 1000);
    t0 = 0; lastT = 0; curCO = 0; pendingAlign = 1;
    jobCb = cb || null;
    window.__fxBusy = 1;
    card.style.opacity = '0';
    gl.viewport(0, 0, cv.width, cv.height);
    gl.clear(gl.COLOR_BUFFER_BIT);
    render(performance.now());
  }

  function stop() {
    if (raf) cancelAnimationFrame(raf);
    raf = 0; t0 = 0; phase = 'idle'; jobCb = null;
    window.__fxBusy = 0;
    shards = []; verts = null; iTotal = 0; texReady = false;
    if (gl) { gl.viewport(0, 0, cv.width, cv.height); gl.clear(gl.COLOR_BUFFER_BIT); }
    card.style.transform = 'none';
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
    fxShock('burst');
    if (!OKGL) { fbIn(Math.max(560, ms || 800)); return; }
    killAnims();
    var total = Math.max(620, ms || 860);
    if (card.getBoundingClientRect().height < 20) {
      stop();
      card.style.opacity = '1';
      card.style.transform = 'none';
      return;
    }
    dir = Math.random() < 0.5 ? -1 : 1;
    card.style.transform = 'none';
    card.style.opacity = '0';
    if (bh) bh.punch(2.3);

    var started = false;
    prepare(function (rect) {
      if (started) return;
      started = true;
      if (!rect || rect.height < 20) { stop(); card.style.opacity = '1'; return; }
      killAnims();
      card.style.transform = 'none';
      card.style.opacity = '0';
      build(rect);
      if (!tex || !texFits()) { fbIn(total); return; }
      prepLoc();
      buildBuf();
      if (!uploadTex()) { fbIn(total); return; }
      start('in', total, null);
    });
  }

  function collapse(cb, ms) {
    fxShock('suck');
    var total = Math.max(780, Math.min(1150, ms ? ms * 2.1 : 1000));
    var fired = false;
    function once() { if (fired) return; fired = true; if (cb) cb(); }

    if (card.getBoundingClientRect().height < 20) {
      card.style.opacity = '0';
      if (cb) setTimeout(cb, 60);
      return;
    }
    if (!OKGL) { fbOut(Math.min(520, total * 0.5), once); card.style.opacity = '0'; return; }

    killAnims();
    dir = Math.random() < 0.5 ? -1 : 1;
    card.style.transform = 'none';
    card.style.opacity = '1';

    var started = false;
    prepare(function (rect) {
      if (started) return;
      started = true;
      if (!rect || rect.height < 20) { card.style.opacity = '0'; once(); return; }
      killAnims();
      card.style.transform = 'none';
      card.style.opacity = '1';
      build(rect);
      if (!tex || !texFits()) { fbOut(total, function () { card.style.opacity = '0'; once(); }); return; }
      prepLoc();
      buildBuf();
      if (!uploadTex()) { fbOut(total, function () { card.style.opacity = '0'; once(); }); return; }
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
  setTimeout(function () { if (!texBusy) capture(card.getBoundingClientRect(), null); }, 1600);
})();
