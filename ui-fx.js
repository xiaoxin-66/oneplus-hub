/* 满天星 · UI 随机爆破消散 / 黑洞吐出重组   文件：ui-fx.js */
(function () {
  'use strict';
  if (window.__uiFxLoaded) return;
  window.__uiFxLoaded = 1;

  var card = document.querySelector('.card');
  if (!card) return;
  var LOW = !!window.__BH_LOW;
  var bh = window.__bh;

  /* ---------------- 画布 ---------------- */
  var cv = document.getElementById('starFx');
  if (!cv) {
    cv = document.createElement('canvas');
    cv.id = 'starFx';
    cv.setAttribute('aria-hidden', 'true');
    document.body.appendChild(cv);
  }
  cv.style.cssText = 'position:fixed;left:0;top:0;width:100%;height:100%;display:block;z-index:60;pointer-events:none;';
  var ctx = cv.getContext('2d');
  var DPR = Math.min(2, window.devicePixelRatio || 1);
  var VW = 0, VH = 0, hole = { x: 0, y: 0 };

  function fit() {
    VW = window.innerWidth; VH = window.innerHeight;
    cv.width = Math.floor(VW * DPR);
    cv.height = Math.floor(VH * DPR);
    cv.style.width = VW + 'px';
    cv.style.height = VH + 'px';
    hole.x = VW / 2;
    hole.y = VH * 0.70;
  }
  fit();
  window.addEventListener('resize', fit);

  /* ---------------- 基础 ---------------- */
  var COLORS = ['#bcdcff', '#ffffff', '#8fc0ff', '#ffd77a', '#e8f3ff', '#7fb4ff', '#fff3c4'];
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }

  var raf = 0, t0 = 0, mode = '', dur = 1000, done = null;
  var stars = [], box = null;

  /* ---------------- 星屑：铺满卡片，每颗星自带随机爆炸 / 随机吸入参数 ---------------- */
  function build(rect) {
    stars = [];
    box = { left: rect.left, top: rect.top, w: rect.width, h: rect.height };
    var gap = LOW ? 19 : 13;
    var cols = Math.max(4, Math.round(rect.width / gap));
    var rows = Math.max(4, Math.round(rect.height / gap));
    var cw = rect.width / cols, ch = rect.height / rows;
    var cap = (cw - 3) / 4.7;
    var cx = rect.left + rect.width / 2;
    var cy = rect.top + rect.height / 2;

    for (var r = 0; r < rows; r++) {
      for (var c = 0; c < cols; c++) {
        if (Math.random() < 0.07) continue;
        var x = rect.left + cw * (c + .5) + rnd(-cw * .5, cw * .5);
        var y = rect.top + ch * (r + .5) + rnd(-ch * .5, ch * .5);

        var hdx = hole.x - x, hdy = hole.y - y;
        var hd = Math.sqrt(hdx * hdx + hdy * hdy) || 1;
        var outA = Math.atan2(y - cy, x - cx);
        var ba = outA + rnd(-2.5, 2.5) + (Math.random() < .35 ? Math.PI : 0);
        var ps = rnd(0.30, 0.62);

        stars.push({
          x: x, y: y,
          r: Math.min(cap, rnd(0.95, 1.85)) * (Math.random() < .15 ? 1.9 : 1),
          sp: Math.random() < .32,
          c: COLORS[(Math.random() * COLORS.length) | 0],
          tw: Math.random() * 6.2832,

          ba: ba,
          bd: rnd(16, 98) * (LOW ? 0.9 : 1),
          dl: rnd(0, 0.04),
          bdur: rnd(0.26, 0.50),
          spin: rnd(-2.6, 2.6),

          ps: ps,
          pdur: Math.max(0.18, Math.min(rnd(0.26, 0.42), 0.97 - ps)),
          sw: rnd(-1, 1),

          hd: hd,
          ex: rnd(0, 0.12),
          trav: rnd(0.34, 0.44),
          curl: rnd(-1.35, 1.35),
          reach: rnd(0.30, 0.66)
        });
      }
    }

    for (var i = 0; i < stars.length; i++) {
      var s = stars[i];
      var base = Math.atan2(s.y - hole.y, s.x - hole.x);
      var ca = base + s.curl;
      var cr = s.hd * s.reach;
      s.cx = hole.x + Math.cos(ca) * cr;
      s.cy = hole.y + Math.sin(ca) * cr * 0.92;
    }
  }

  /* ---------------- 单个光点 ---------------- */
  function dot(x, y, r, color, alpha, glow, sp) {
    if (alpha <= 0.004 || r <= 0.04) return;
    if (glow) {
      if (!LOW) {
        ctx.globalAlpha = alpha * 0.10;
        ctx.beginPath(); ctx.arc(x, y, r * 4.0, 0, 6.2832); ctx.fillStyle = color; ctx.fill();
      }
      ctx.globalAlpha = alpha * 0.22;
      ctx.beginPath(); ctx.arc(x, y, r * 2.0, 0, 6.2832); ctx.fill();
    }
    ctx.globalAlpha = alpha;
    ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832); ctx.fillStyle = color; ctx.fill();
    if (sp) {
      ctx.globalAlpha = alpha * 0.55;
      ctx.fillRect(x - r * 3.1, y - 0.35, r * 6.2, 0.7);
      ctx.fillRect(x - 0.35, y - r * 3.1, 0.7, r * 6.2);
    }
  }

  function streak(x1, y1, x2, y2, w, color, alpha) {
    if (alpha <= 0.01) return;
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = color;
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }

  /* ---------------- 收场：随机爆破 → 各自被黑洞吸走 ---------------- */
  function drawSuck(t) {
    ctx.globalCompositeOperation = 'lighter';

    if (box && t < 0.11) {
      var fa = (1 - t / 0.11) * 0.34;
      var rg = ctx.createRadialGradient(hole.x, hole.y, 0, hole.x, hole.y, Math.max(VW, VH) * 0.55);
      rg.addColorStop(0, 'rgba(170,215,255,' + (fa * 0.75).toFixed(3) + ')');
      rg.addColorStop(1, 'rgba(90,150,255,0)');
      ctx.globalAlpha = 1;
      ctx.fillStyle = rg;
      ctx.fillRect(0, 0, VW, VH);
    }

    for (var j = 0; j < stars.length; j++) {
      var s = stars[j];
      if (t < s.dl) continue;

      var bt = clamp01((t - s.dl) / s.bdur);
      var eo = 1 - Math.pow(1 - bt, 2.3);
      var ang = s.ba + s.spin * eo * 0.22;
      var bx = s.x + Math.cos(ang) * s.bd * eo;
      var by = s.y + Math.sin(ang) * s.bd * eo * 0.93;

      var pk = (t - s.ps) / s.pdur;
      var twk = 0.70 + 0.30 * Math.sin(s.tw + t * 24);

      if (pk <= 0) {
        var al = (0.55 + 0.45 * bt) * twk;
        streak(bx - Math.cos(ang) * (6 + 10 * bt), by - Math.sin(ang) * (6 + 10 * bt), bx, by,
               Math.max(0.6, s.r * 0.8), s.c, al * 0.5);
        dot(bx, by, s.r * (0.85 + 0.25 * bt), s.c, al, true, s.sp);
        continue;
      }
      if (pk >= 1) continue;

      var e = pk * pk;
      var inv = 1 - e;
      var px = bx * inv + hole.x * e;
      var py = by * inv + hole.y * e;
      var vx = hole.x - bx, vy = hole.y - by;
      var len = Math.sqrt(vx * vx + vy * vy) || 1;
      var off = s.sw * Math.sin(Math.PI * e) * Math.min(150, len * 0.42);
      px += (-vy / len) * off;
      py += (vx / len) * off * 0.92;

      var al2 = (1 - e) * 0.95 * twk;
      streak(px + (px - hole.x) * 0.16, py + (py - hole.y) * 0.16, px, py,
             Math.max(0.6, s.r * 0.9), s.c, al2 * 0.45);
      dot(px, py, s.r * (1.25 - e * 0.75), s.c, al2, e < 0.5, s.sp);
    }
    ctx.globalAlpha = 1;
  }

  /* ---------------- 入场：黑洞随机吐出星屑，各自走曲线重组成 UI ---------------- */
  function drawBurst(t) {
    ctx.globalCompositeOperation = 'lighter';

    for (var i = 0; i < stars.length; i++) {
      var s = stars[i];
      var k = (t - s.ex) / s.trav;
      if (k <= 0) continue;
      var kk = Math.min(1, k);
      var q = 1 - Math.pow(1 - kk, 2.5);

      var iq = 1 - q;
      var px = iq * iq * hole.x + 2 * iq * q * s.cx + q * q * s.x;
      var py = iq * iq * hole.y + 2 * iq * q * s.cy + q * q * s.y;

      var settle = k > 1 ? Math.min(1, (k - 1) / 0.18) : 0;
      px += Math.sin((1 - settle) * 3.14) * 2.4;
      py += Math.cos((1 - settle) * 3.14) * 1.6;

      var out = k > 1.00 ? clamp01(1 - (k - 1.00) / 0.14) : 1;
      if (out <= 0.01) continue;

      var al = (0.20 + 0.80 * Math.min(1, kk * 2.4)) * out * (0.76 + 0.24 * Math.sin(s.tw + t * 20));
      var tx = iq * (s.cx - hole.x) + q * (s.x - s.cx);
      var ty = iq * (s.cy - hole.y) + q * (s.y - s.cy);
      var tl = Math.sqrt(tx * tx + ty * ty) || 1;
      streak(px - tx / tl * (5 + 9 * (1 - q)), py - ty / tl * (5 + 9 * (1 - q)),
             px, py, Math.max(0.6, s.r * 0.8), s.c, al * 0.42);

      dot(px, py, s.r * (0.5 + 0.65 * q), s.c, al, true, s.sp && q > 0.5);
    }
    ctx.globalAlpha = 1;
  }

  /* ---------------- 状态机：一个时钟同时驱动星屑与卡片透明度 ---------------- */
  var phase = 'idle', t0s = 0, durS = 900, jobCb = null;

  function easeOut(v) { return 1 - Math.pow(1 - v, 3); }

  function render(now) {
    if (!t0s) t0s = now;
    var t = (now - t0s) / durS;
    if (t < 0) t = 0;

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, cv.width, cv.height);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);

    if (phase === 'out') {
      drawSuck(Math.min(1, t));
      var f;
      if (t < 0.10) f = 1;
      else if (t < 0.26) f = 1 - (t - 0.10) / 0.16;
      else f = 0;
      card.style.opacity = f.toFixed(3);
      if (t >= 1) { finish(); return; }
    } else {
      drawBurst(Math.min(1, t));
      var o;
      if (t < 0.68) o = 0;
      else o = easeOut(Math.min(1, (t - 0.68) / 0.26));
      card.style.opacity = o.toFixed(3);
      if (t >= 1) { card.style.opacity = '1'; finish(); return; }
    }
    raf = requestAnimationFrame(render);
  }

  function finish() {
    if (raf) cancelAnimationFrame(raf);
    raf = 0; t0s = 0; phase = 'idle';
    stars = []; box = null;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, cv.width, cv.height);
    var cb = jobCb;
    jobCb = null;
    if (cb) cb();
  }

  function start(m, ms, cb) {
    if (raf) cancelAnimationFrame(raf);
    phase = m;
    durS = Math.max(320, ms || 900);
    t0s = 0;
    jobCb = cb || null;
    raf = requestAnimationFrame(render);
  }

  window.__uiFxStop = function () {
    if (raf) cancelAnimationFrame(raf);
    raf = 0; t0s = 0; phase = 'idle'; jobCb = null;
    stars = []; box = null;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, cv.width, cv.height);
  };

  function killAnims() {
    if (card.getAnimations) card.getAnimations().forEach(function (a) { a.cancel(); });
    card.style.animation = 'none';
    card.style.transition = 'none';
  }

  /* ---------------- 对外 ---------------- */
  function enter(ms) {
    killAnims();
    var total = Math.max(520, ms || 780);
    card.style.transform = 'none';
    card.style.opacity = '0';

    var rect = card.getBoundingClientRect();
    if (rect.height > 20) {
      build(rect);
      start('in', total, null);
    } else {
      window.__uiFxStop();
      card.style.opacity = '1';
    }
    if (bh) bh.punch(2.3);
  }

  function collapse(cb, ms) {
    var rect = card.getBoundingClientRect();
    var total = Math.max(700, Math.min(1000, ms ? ms * 2.0 : 940));

    if (rect.height < 20) {
      card.style.opacity = '0';
      if (cb) setTimeout(cb, 60);
      return;
    }

    killAnims();
    card.style.transformOrigin = '50% 50%';
    card.style.transform = 'none';
    build(rect);

    var fired = false;
    function once() { if (fired) return; fired = true; if (cb) cb(); }
    start('out', total, function () { card.style.opacity = '0'; once(); });
    if (bh) bh.punch(2.2);

    /* 兜底：无论中途被谁打断，视图切换都不能丢 */
    setTimeout(function () {
      if (fired) return;
      window.__uiFxStop();
      card.style.opacity = '0';
      once();
    }, Math.round(total * 1.8 + 300));
  }

  window.uiEnter = enter;
  window.uiCollapse = collapse;
  window.uiReset = function () {
    collapse(function () { setTimeout(function () { enter(760); }, 110); }, 900);
  };
  window.uiStopFx = window.__uiFxStop;

  var logo = document.querySelector('.logo');
  if (logo) logo.addEventListener('click', function () { window.uiReset(); });

  window.addEventListener('pageshow', function (e) {
    if (e.persisted) { window.__uiFxStop(); enter(820); }
  });

  card.style.willChange = 'opacity';
  enter(1000);
})();
