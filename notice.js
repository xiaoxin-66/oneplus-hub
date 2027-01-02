(function () {
  var ROOT_ID = 'nbRoot';
  var prev = document.getElementById(ROOT_ID);
  if (prev && prev.parentNode) prev.parentNode.removeChild(prev);
  ['noticeStyle', 'nbBarHost'].forEach(function (id) {
    var n = document.getElementById(id);
    if (n && n.parentNode) n.parentNode.removeChild(n);
  });
  var oldBar = document.querySelector('.card .notice-bar');
  if (oldBar && oldBar.parentNode) oldBar.parentNode.removeChild(oldBar);
  document.querySelectorAll('.nb-mask,.nb-sheet').forEach(function (n) { n.remove(); });

  var root = document.createElement('div');
  root.id = ROOT_ID;
  root.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;overflow:visible;z-index:9400;pointer-events:none;';
  document.body.appendChild(root);

  var READ_KEY = 'nb_read_ts';
  var NAMES = { suki: 'SukiSU Nova', baka: 'BakaSU', fina: 'FinaSU' };
  var TX = { badge: '✦ 满天星 · 公告', title: '站内公告', sub: '版本与更新记录' };

  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }

  var CSS = [
    '.nb-bar{position:relative;z-index:12;display:inline-flex;align-self:center;align-items:center;gap:6px;',
    'height:28px;padding:0 11px 0 9px;width:auto;max-width:none;',
    'margin:0 auto 10px;border-radius:100px;overflow:visible;cursor:pointer;-webkit-tap-highlight-color:transparent;',
    'background:linear-gradient(180deg,rgba(255,206,120,.13),rgba(255,255,255,.03) 70%,rgba(255,255,255,0));',
    'border:1px solid rgba(255,200,120,.26);',
    'box-shadow:inset 0 1px 0 rgba(255,255,255,.12),0 8px 22px -18px rgba(255,170,60,.9);}',
    '.nb-bar::after{content:"";position:absolute;inset:0;pointer-events:none;border-radius:inherit;',
    'background:radial-gradient(120% 80% at 0% 0%,rgba(255,196,92,.16),transparent 62%);}',
    '.nb-bar:active{transform:scale(.985);transition:transform .18s ease;}',
    '.nb-ic{position:relative;z-index:1;flex:0 0 auto;width:15px;height:15px;border-radius:50%;display:grid;place-items:center;',
    'font-size:8px;color:#ffd38a;background:rgba(255,190,90,.14);box-shadow:0 0 10px rgba(255,180,80,.3);}',
    '.nb-label{position:relative;z-index:1;flex:0 0 auto;font-size:11.5px;font-weight:800;letter-spacing:2px;color:#ffe0a8;line-height:1;}',
    '.nb-arrow{position:relative;z-index:1;flex:0 0 auto;font-size:10px;color:rgba(255,214,150,.45);margin-left:-1px;}',
    '.nb-dot{position:absolute;z-index:2;right:-1px;top:-1px;width:6px;height:6px;border-radius:50%;background:#ff5a5a;',
    'box-shadow:0 0 0 2px rgba(10,10,18,.9),0 0 8px #ff5a5a;animation:nbBlink 1.8s ease-in-out infinite;}',
    '@keyframes nbBlink{0%,100%{opacity:.45;}50%{opacity:1;}}',
    '#nbSheet .sheet-field{flex:0 1 auto;min-height:0;display:flex;flex-direction:column;}',
    '.nb-sec{display:flex;flex-direction:column;min-height:0;}',
    '.nb-sec+.nb-sec{margin-top:2px;}',
    '.nb-cap{flex:0 0 auto;display:flex;align-items:center;justify-content:space-between;gap:10px;',
    'padding:2px 22px 6px;font-size:10px;font-weight:800;letter-spacing:2px;color:rgba(255,214,150,.55);}',
    '.nb-cap i{font-style:normal;font-weight:600;letter-spacing:.5px;font-size:9.5px;color:rgba(214,226,255,.36);}',
    '.nb-cap i::before{content:"";display:inline-block;width:4px;height:4px;border-radius:50%;',
    'background:rgba(214,226,255,.28);margin-right:5px;vertical-align:middle;}',
    '.nb-list{flex:0 1 auto;min-height:0;max-height:30vh;overflow-y:auto;-webkit-overflow-scrolling:touch;',
    'overscroll-behavior:contain;padding:0 20px 4px;transform:translateZ(0);}',
    '#nbSheet{contain:layout paint;backface-visibility:hidden;-webkit-backface-visibility:hidden;}',
    '#nbSheet.dragging{transition:none !important;will-change:transform;}',
    '#nbMask.dragging{will-change:opacity;}',
    '.nb-row{display:flex;align-items:flex-start;gap:9px;padding:12px 14px;margin-bottom:9px;border-radius:14px;',
    'background:rgba(255,255,255,.045);border:1px solid rgba(255,255,255,.075);',
    'box-shadow:inset 0 1px 0 rgba(255,255,255,.05);',
    'opacity:0;transform:translateY(10px);}',
    '.nb-row.in{opacity:1;transform:none;transition:opacity .42s ease,transform .5s cubic-bezier(.22,.86,.34,1);}',
    '.nb-row.plain .nb-tx{color:#cfd9f5;}',
    '.nb-star{flex:0 0 auto;font-size:8px;line-height:1.9;color:rgba(255,200,110,.7);}',
    '.nb-k{flex:0 0 auto;font-size:12px;font-weight:800;line-height:1.6;letter-spacing:.5px;color:#ffd79a;}',
    '.nb-tx{flex:1;min-width:0;font-size:12.5px;line-height:1.6;color:#dfe7ff;word-break:break-word;}',
    '.nb-tx b{color:#e8efff;font-weight:800;}',
    '.nb-tx em{font-style:normal;color:rgba(190,206,245,.6);font-size:11.5px;margin-left:6px;}',
    '.nb-list.is-empty{flex:0 0 auto;display:grid;place-items:center;height:92px;}',
    '.nb-empty{text-align:center;font-size:12px;letter-spacing:.5px;color:rgba(214,226,255,.45);padding:14px 0;}',
    '.dl-cap{flex:0 0 auto;display:inline-flex;align-items:center;gap:7px;margin:10px auto 0;padding:0 12px;',
    'white-space:nowrap;overflow:hidden;box-sizing:border-box;',
    'height:27px;border-radius:100px;background:#05050c;cursor:pointer;-webkit-tap-highlight-color:transparent;',
    'border:1px solid rgba(255,255,255,.10);box-shadow:0 10px 24px -18px #000,inset 0 1px 0 rgba(255,255,255,.09);',
    'transition:transform .22s cubic-bezier(.22,.86,.34,1),border-color .3s;}',
    '.dl-cap:active{transform:scale(.94);}',
    '.dl-cap i{width:5px;height:5px;border-radius:50%;background:#4ade80;box-shadow:0 0 8px #4ade80;transition:background .3s,box-shadow .3s;}',
    '.dl-cap.dev i{background:#ffb45c;box-shadow:0 0 8px #ffb45c;}',
    '.dl-cap b,.dl-cap s,.dl-cap u{white-space:nowrap;flex:0 0 auto;}',
    '.dl-cap b{font-size:10px;font-weight:800;letter-spacing:1.6px;color:#fff;line-height:1;}',
    '.dl-cap s{font-size:10px;color:rgba(214,226,255,.46);text-decoration:none;letter-spacing:.6px;line-height:1;}',
    '.dl-cap u{font-size:9px;color:rgba(214,226,255,.24);text-decoration:none;line-height:1;}',
    '.dl-cap.tap{animation:dlTap .32s ease;}',
    '#testerTitle,#testerSub,#testerBadge{will-change:opacity,transform;}',
    '@keyframes dlTap{0%{transform:scale(1);}40%{transform:scale(.9);}100%{transform:scale(1);}}',
    'html{touch-action:manipulation;-webkit-tap-highlight-color:transparent;}',
    '.card,.card-inner{transform:translateZ(0);backface-visibility:hidden;-webkit-backface-visibility:hidden;}',
    '.sheet{transform:translateZ(0);backface-visibility:hidden;will-change:transform,opacity;}',
    '.sheet-mask{backface-visibility:hidden;will-change:opacity;}',
    '.t-node{transform:translateZ(0);backface-visibility:hidden;}',
    '.t-name{backface-visibility:hidden;}',
    '.sheet-field,.nb-list,.sheet{overscroll-behavior:contain;}',
    '.sheet-field,.nb-list{-webkit-overflow-scrolling:touch;}',
    'html.ui-busy .card *,html.ui-busy .planet,html.ui-busy .station-slot,html.ui-busy .bh-disk{animation-play-state:paused !important;}',
    '@media (max-width:620px){.sheet-mask{-webkit-backdrop-filter:blur(4px);backdrop-filter:blur(4px);background:rgba(2,3,10,.70);}}',
    '#nbSheet{pointer-events:auto;height:auto;max-height:80vh;background:linear-gradient(180deg,rgba(12,14,30,.985) 0%,rgba(5,6,14,.995) 58%,#04050c 100%);}',
    '#nbSheet.show{pointer-events:auto;}'
  ].join('');

  var st = document.createElement('style');
  st.id = 'noticeStyle';
  st.textContent = CSS;
  document.head.appendChild(st);

  var bar = document.createElement('div');
  bar.className = 'nb-bar';
  bar.id = 'nbBarHost';
  bar.innerHTML =
    '<span class="nb-ic">\u2726</span>' +
    '<span class="nb-label">\u516c\u544a</span>' +
    '<span class="nb-arrow">\u203A</span>';

  var mask = document.createElement('div');
  mask.className = 'sheet-mask';
  mask.id = 'nbMask';
  var sheet = document.createElement('div');
  sheet.className = 'sheet';
  sheet.id = 'nbSheet';
  sheet.innerHTML =
    '<div class="sheet-grab"></div>' +
    '<div class="sheet-close">\u2715</div>' +
    '<div class="sheet-head">' +
      '<div class="sheet-badge">' + esc(TX.badge) + '</div>' +
      '<div class="sheet-title">' + esc(TX.title) + '</div>' +
      '<div class="sheet-sub">' + esc(TX.sub) + '</div>' +
    '</div>' +
    '<div class="sheet-field">' +
      '<div class="nb-sec" id="nbSecA"><div class="nb-cap">\u516c\u544a<i>\u5185\u5bb9\u53ef\u6ed1\u52a8</i></div><div class="nb-list" id="nbListA"></div></div>' +
      '<div class="nb-sec" id="nbSecB"><div class="nb-cap">\u7248\u672c</div><div class="nb-list" id="nbListB"></div></div>' +
    '</div>' +
    '<div class="sheet-foot"></div>';

  root.appendChild(mask);
  root.appendChild(sheet);

  var secA = sheet.querySelector('#nbSecA');
  var secB = sheet.querySelector('#nbSecB');
  var listA = sheet.querySelector('#nbListA');
  var listB = sheet.querySelector('#nbListB');
  var footEl = sheet.querySelector('.sheet-foot');
  var data = [];

  function mount() {
    if (document.getElementById('nbBarHost')) return;
    var host = document.querySelector('.card-inner');
    if (!host) { setTimeout(mount, 120); return; }
    host.insertBefore(bar, host.firstChild);
  }
  mount();

  function pickVer(v) {
    if (!v) return '';
    var s = String(v).split('·')[0].trim();
    s = s.replace(/^版本\s*/, '').trim();
    if (!/\d/.test(s)) return '';
    return s;
  }
  function pickDate(b) {
    if (!b) return '';
    var m = String(b).match(/(\d{1,2}\s*月\s*\d{1,2}\s*日)/);
    return m ? m[1].replace(/\s+/g, '') : '';
  }

  function autoList(D) {
    var out = [];
    if (!D || !D.items) return out;
    ['suki', 'baka', 'fina'].forEach(function (k) {
      var it = D.items[k];
      if (!it) return;
      var v = pickVer(it.ver), d = pickDate(it.badge);
      if (!v) return;
      out.push({ name: NAMES[k] || k, ver: v, date: d });
    });
    return out;
  }

  function norm(arr) {
    if (!Array.isArray(arr)) return [];
    return arr.map(function (x) {
      if (x && typeof x === 'object') {
        if (x.text != null) return { text: String(x.text).trim() };
        return { name: String(x.name || '').trim(), ver: String(x.ver || '').trim(), date: String(x.date || '').trim() };
      }
      return { text: String(x == null ? '' : x).trim() };
    }).filter(function (o) { return o.text || o.name || o.ver || o.date; });
  }

  function lineHTML(o) {
    if (o.text) return esc(o.text);
    var s = '';
    if (o.name) s += '<b>' + esc(o.name) + '</b>';
    if (o.ver) s += (s ? ' ' : '') + '<b>' + esc(o.ver) + '</b>';
    if (o.date) s += '<em>' + esc(o.date) + ' 更新</em>';
    return s;
  }

  function rowHTML(o, plain) {
    var cls = plain ? 'nb-row plain' : 'nb-row';
    var pre = plain ? '' : '<span class="nb-star">\u2726</span>';
    return '<div class="' + cls + '">' + pre + '<span class="nb-tx">' + lineHTML(o) + '</span></div>';
  }

  function fill(list, arr, plain) {
    list.innerHTML = arr.map(function (o) { return rowHTML(o, plain); }).join('');
    var rows = list.querySelectorAll('.nb-row');
    for (var i = 0; i < rows.length; i++) {
      (function (el, k) {
        setTimeout(function () { el.classList.add('in'); }, 40 + k * 55);
      })(rows[i], i);
    }
  }

  function renderSheet() {
    var notes = [], vers = [];
    data.forEach(function (o) { (o.text ? notes : vers).push(o); });
    secA.style.display = '';
    secB.style.display = vers.length ? '' : 'none';
    if (notes.length) {
      listA.classList.remove('is-empty');
      fill(listA, notes, true);
    } else {
      listA.classList.add('is-empty');
      listA.innerHTML = '<div class="nb-empty">\u6682\u65e0\u5185\u5bb9\u54e6~</div>';
    }
    fill(listB, vers, false);
    footEl.innerHTML = '共 <b>' + data.length + '</b> 条 · 版本与更新记录';
  }

  function setData(arr) {
    data = norm(arr);
    renderSheet();
    var read = localStorage.getItem(READ_KEY);
    var unread = !read || (Date.now() - Number(read)) > 86400000 * 3;
    if (unread && !bar.querySelector('.nb-dot')) {
      var d = document.createElement('span');
      d.className = 'nb-dot';
      bar.appendChild(d);
    }
  }

  function collect() {
    var rows = [];
    var D = window.SITE_DATA;
    var extra = norm(window.NOTICE_LIST);
    if (extra.length) rows = rows.concat(extra);
    if (D && D.items) rows = rows.concat(autoList(D));
    if (!rows.length && D && Array.isArray(D.notices)) rows = norm(D.notices);
    return rows;
  }

  function stamp(arr) {
    return arr.map(function (o) { return (o.text || (o.name + o.ver + o.date)); }).join('|');
  }

  var opened = false;
  var openedAt = 0;

  function open() {
    if (opened) return;
    opened = true;
    openedAt = Date.now();
    renderSheet();
    listA.scrollTop = 0;
    listB.scrollTop = 0;
    mask.style.transition = '';
    mask.style.opacity = '';
    sheet.style.transition = '';
    sheet.style.transform = '';
    mask.classList.add('show');
    sheet.classList.add('show');
    document.body.style.overflow = 'hidden';
    try { localStorage.setItem(READ_KEY, String(Date.now())); } catch (e) {}
    var d = bar.querySelector('.nb-dot');
    if (d) d.remove();
  }

  function close() {
    if (!opened) return;
    opened = false;
    sheet.style.transition = '';
    sheet.style.transform = '';
    mask.style.opacity = '';
    mask.classList.remove('show');
    sheet.classList.remove('show');
    document.body.style.overflow = '';
  }

  bar.addEventListener('click', open);
  // 刚打开 350ms 内的遮罩点击当穿透/幽灵点击忽略，避免弹窗一闪就关
  mask.addEventListener('click', function () { if (Date.now() - openedAt < 350) return; close(); });
  sheet.addEventListener('click', function (e) {
    if (e.target.closest('.sheet-close')) close();
  });

  var sy = 0, dy = 0, mode = null, raf = 0, pend = 0;

  function applyDrag() {
    raf = 0;
    sheet.style.transform = 'translate3d(0,' + pend + 'px,0)';
    mask.style.opacity = String(Math.max(0, 1 - pend / 460));
  }

  function springBack() {
    sheet.style.transition = 'transform .26s cubic-bezier(.22,.86,.34,1)';
    mask.style.transition = 'opacity .26s ease';
    sheet.classList.remove('dragging');
    mask.classList.remove('dragging');
    requestAnimationFrame(function () {
      sheet.style.transform = 'translate3d(0,0,0)';
      mask.style.opacity = '1';
    });
    setTimeout(function () {
      sheet.style.transition = '';
      sheet.style.transform = '';
      mask.style.transition = '';
      mask.style.opacity = '';
    }, 290);
    mode = null;
    pend = 0;
  }

  function closeDragged(fromY) {
    if (!opened) return;
    opened = false;
    var h = sheet.offsetHeight || 600;
    sheet.classList.remove('dragging');
    mask.classList.remove('dragging');
    sheet.style.transform = 'translate3d(0,' + fromY + 'px,0)';
    sheet.style.transition = 'transform .34s cubic-bezier(.4,0,.6,1)';
    mask.style.transition = 'opacity .34s ease';
    mask.classList.remove('show');
    document.body.style.overflow = '';
    requestAnimationFrame(function () {
      sheet.style.transform = 'translate3d(0,' + (h + 60) + 'px,0)';
      mask.style.opacity = '0';
    });
    setTimeout(function () {
      sheet.classList.remove('show');
      sheet.style.transition = '';
      sheet.style.transform = '';
      mask.style.transition = '';
      mask.style.opacity = '';
      mode = null;
      pend = 0;
    }, 380);
  }

  function endDrag() {
    var d = pend;
    if (raf) { cancelAnimationFrame(raf); raf = 0; }
    if (d > 90) closeDragged(d);
    else springBack();
  }

  sheet.addEventListener('touchstart', function (e) {
    if (e.touches.length > 1) return;
    if (e.target.closest('.nb-list')) { mode = 'scroll'; return; }
    if (e.target.closest('.sheet-close')) { mode = null; return; }
    mode = 'pending';
    sy = e.touches[0].clientY;
    dy = 0;
    pend = 0;
  }, { passive: true });

  sheet.addEventListener('touchmove', function (e) {
    if (mode === 'scroll' || !mode) return;
    if (mode === 'pending') {
      dy = e.touches[0].clientY - sy;
      if (dy > 4) {
        mode = 'drag';
        sheet.classList.add('dragging');
        mask.classList.add('dragging');
      } else if (dy < -4) {
        mode = null;
        return;
      }
    }
    if (mode !== 'drag') return;
    dy = e.touches[0].clientY - sy;
    if (dy < 0) dy = 0;
    pend = dy;
    if (!raf) raf = requestAnimationFrame(applyDrag);
  }, { passive: true });

  sheet.addEventListener('touchend', function () {
    if (mode === 'drag') {
      pend = Math.max(0, dy);
      endDrag();
    } else { mode = null; pend = 0; }
  }, { passive: true });

  sheet.addEventListener('touchcancel', function () {
    if (mode === 'drag') endDrag();
    else { mode = null; pend = 0; }
  }, { passive: true });

  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });

  var lastStamp = '';

  function sync() {
    var rows = collect();
    var s = stamp(rows);
    if (!rows.length || s === lastStamp) return false;
    lastStamp = s;
    // 弹窗开着的时候不重绘列表（重绘会闪），等下次打开再渲染最新内容
    if (opened) { data = norm(rows); return true; }
    setData(rows);
    return true;
  }

  function boot() {
    sync();
    [360, 800, 1500, 2600].forEach(function (t) { setTimeout(sync, t); });
    var tries = 0;
    (function loop() {
      if (sync()) return;
      if (++tries > 40) return;
      setTimeout(loop, 150);
    })();
  }

  if (window.loadRes) window.loadRes('notice-data.js', boot);
  else boot();


  var DL_PAL = [
    ['#b6ecff', '#4f8bff', '#b98bff', 'rgba(79,139,255,.60)'],
    ['#ffd0f8', '#a855f7', '#6f8bff', 'rgba(168,85,247,.60)'],
    ['#b6ffe8', '#22d3ee', '#5b8cff', 'rgba(34,211,238,.60)'],
    ['#ffd6e0', '#ff5c8a', '#ffb454', 'rgba(255,92,138,.60)'],
    ['#eef0ff', '#8b9cff', '#62e6ff', 'rgba(139,156,255,.60)'],
    ['#fff2b8', '#ffb84d', '#ff7b54', 'rgba(255,159,67,.55)']
  ];
  var DL_DEF = ['@\u7070\u6e3a'];
  var dlMode = 'tester';
  var dlCap = null;
  var dlField = null;

  function dlRnd(a, b) { return a + Math.random() * (b - a); }

  function dlList() {
    var raw = dlMode === 'dev' ? window.DEV_LIST : window.TESTER_LIST;
    var src = (Array.isArray(raw) && raw.length) ? raw : (dlMode === 'dev' ? DL_DEF : []);
    if (dlMode === 'tester' && !src.length && Array.isArray(window.TESTER_LIST)) src = window.TESTER_LIST;
    return src.map(function (s) {
      return typeof s === 'string' ? s.trim() : '';
    }).filter(function (s) { return s && s !== '@'; });
  }

  function dlNode(name, x, y, fs, pal, isLead, far) {
    var c = pal || ['#fff6cf', '#ffd166', '#ff9d3c', 'rgba(255,190,80,.6)'];
    var el = document.createElement('div');
    el.className = 't-node' + (isLead ? ' lead' : '');
    el.style.left = x + 'px';
    el.style.top = y + 'px';
    el.style.setProperty('--fs', fs.toFixed(1) + 'px');
    el.style.setProperty('--c1', c[0]);
    el.style.setProperty('--c2', c[1]);
    el.style.setProperty('--c3', c[2] || c[1]);
    el.style.setProperty('--glow', c[3] || c[2]);
    el.style.setProperty('--fl', dlRnd(5, 9).toFixed(2) + 's');
    el.style.setProperty('--fdl', (-dlRnd(0, 8)).toFixed(2) + 's');
    el.style.setProperty('--t', dlRnd(4.6, 8.2).toFixed(2) + 's');
    el.style.setProperty('--dl', (-dlRnd(0, 6)).toFixed(2) + 's');
    el.style.setProperty('--bt', dlRnd(2.6, 4.4).toFixed(2) + 's');
    el.style.setProperty('--bdl', (-dlRnd(0, 3)).toFixed(2) + 's');
    el.style.setProperty('--o1', (far ? dlRnd(.42, .58) : dlRnd(.7, .9)).toFixed(2));
    var dx = isLead ? 9 : 13, dy = isLead ? 7 : 11;
    el.style.setProperty('--x1', (-dlRnd(0, dx)).toFixed(1) + 'px');
    el.style.setProperty('--y1', (-dlRnd(0, dy)).toFixed(1) + 'px');
    el.style.setProperty('--x2', dlRnd(0, dx).toFixed(1) + 'px');
    el.style.setProperty('--y2', dlRnd(0, dy).toFixed(1) + 'px');
    el.style.setProperty('--r1', (-dlRnd(0, 2.5)).toFixed(2) + 'deg');
    el.style.setProperty('--r2', dlRnd(0, 2.5).toFixed(2) + 'deg');
    var sp = document.createElement('span');
    sp.className = 't-name';
    sp.style.fontSize = fs.toFixed(1) + 'px';
    sp.textContent = name;
    el.appendChild(sp);
    return el;
  }

  function dlBuild() {
    if (!dlField) return false;
    var W = dlField.clientWidth, H = dlField.clientHeight;
    if (!W || !H) return false;
    dlField.innerHTML = '';
    var list = dlList();
    var titleEl = document.getElementById('testerTitle');
    var subEl = document.getElementById('testerSub');
    var badgeEl = document.getElementById('testerBadge');
    var footEl = document.getElementById('testerFoot');
    var T = window.TESTER_TEXT || {};
    var D = window.DEV_TEXT || {};
    if (dlMode === 'dev') {
      if (badgeEl) badgeEl.textContent = D.badge || '✦ 满天星 · 开发组';
      if (titleEl) titleEl.textContent = D.title || '开发者名单';
      if (subEl) subEl.textContent = D.sub || '负责开发、测试与维护的人';
    } else {
      if (badgeEl) badgeEl.textContent = T.badge || '✦ 满天星 · ONEPLUS';
      if (titleEl) titleEl.textContent = T.title || '参与测试名单';
      if (subEl) subEl.textContent = T.sub || '感谢每一位愿意陪它长大的你';
    }
    if (!list.length) {
      dlField.innerHTML = '<div class="t-empty">名单还没有加载出来<br><span>检查 testers.js 是否和 index.html 放在同一目录</span></div>';
      if (footEl) footEl.innerHTML = '共 <b>0</b> ' + (dlMode === 'dev' ? '位开发者 · 开发组名单' : (T.foot || '位测试者 · 名单持续更新'));
      return false;
    }
    var lead = list[0];
    var rest = list.slice(1).sort(function () { return Math.random() - .5; });
    var cols = W < 300 ? 2 : W < 520 ? 3 : 4;
    var rows = Math.max(1, Math.ceil(rest.length / cols));
    var cellW = W / cols;
    var startY = H * 0.245;
    var availH = H * 0.68;
    var cellH = Math.min(availH / rows, 88);
    var blockTop = startY + (availH - cellH * rows) / 2;
    var nodes = [];
    nodes.push(dlNode(lead, W / 2, H * 0.10, Math.min(24, W * 0.064), null, true, false));
    rest.forEach(function (name, i) {
      var col = i % cols, row = Math.floor(i / cols);
      var cx = cellW * (col + .5) + dlRnd(-cellW * .10, cellW * .10);
      var cy = blockTop + cellH * (row + .5) + dlRnd(-cellH * .12, cellH * .12);
      var fit = Math.min(15.5, (cellW - 8) / (name.length * 0.62));
      var far = i % 4 === 1;
      var fs = Math.max(10.5, far ? fit * dlRnd(.74, .84) : fit * dlRnd(.92, 1.02));
      nodes.push(dlNode(name, cx, cy, fs, DL_PAL[i % DL_PAL.length], false, far));
    });
    nodes.forEach(function (el) {
      dlField.appendChild(el);
    });
    void dlField.offsetHeight;
    nodes.forEach(function (el, i) {
      el.style.transitionDelay = (0.05 + i * 0.03).toFixed(2) + 's';
      el.style.opacity = '1';
    });
    if (footEl) {
      footEl.innerHTML = '共 <b>' + list.length + '</b> ' + (dlMode === 'dev' ? '位开发者 · 开发组名单' : (T.foot || '位测试者 · 名单持续更新'));
    }
    return true;
  }

  function dlPaint() {
    if (!dlCap) return;
    dlCap.classList.toggle('dev', dlMode === 'dev');
    dlCap.innerHTML =
      '<i></i>' +
      '<b>' + (dlMode === 'dev' ? '\u5f00\u53d1\u8005\u540d\u5355' : '\u6d4b\u8bd5\u540d\u5355') + '</b>' +
      '<u>\u00b7</u>' +
      '<s>' + (dlMode === 'dev' ? '\u5207\u56de\u6d4b\u8bd5' : '\u5207\u5f00\u53d1\u8005') + '</s>';
  }

  function dlPaintMorph() {
    if (!dlCap) { dlPaint(); return; }
    var w0 = dlCap.offsetWidth;
    dlCap.style.transition = 'none';
    dlPaint();
    dlCap.style.width = 'auto';
    var w1 = Math.ceil(dlCap.offsetWidth);
    var wmax = Math.max(w0, w1) + 1;
    dlCap.style.width = wmax + 'px';
    void dlCap.offsetWidth;
    dlCap.style.transition = 'width .3s cubic-bezier(.22,.86,.34,1)';
    dlCap.style.width = w1 + 'px';
    setTimeout(function () {
      dlCap.style.transition = '';
      dlCap.style.width = '';
    }, 360);
  }

  var dlBusy = false;

  function dlToggle() {
    if (dlBusy) return;
    dlBusy = true;
    dlMode = dlMode === 'dev' ? 'tester' : 'dev';
    if (dlCap) {
      dlCap.classList.remove('tap');
      void dlCap.offsetWidth;
      dlCap.classList.add('tap');
    }
    dlPaintMorph();

    var tEl = document.getElementById('testerTitle');
    var sEl = document.getElementById('testerSub');
    var bEl = document.getElementById('testerBadge');

    function fadeOut() {
      [tEl, sEl, bEl].forEach(function (e) {
        if (!e) return;
        e.style.transition = 'opacity .16s ease,transform .18s ease';
        e.style.opacity = '0';
        e.style.transform = 'translateY(-7px)';
      });
    }

    function fadeIn() {
      [tEl, sEl, bEl].forEach(function (e) {
        if (!e) return;
        e.style.transition = 'none';
        e.style.transform = 'translateY(8px)';
        e.style.opacity = '0';
      });
      requestAnimationFrame(function () {
        [tEl, sEl, bEl].forEach(function (e, i) {
          if (!e) return;
          e.style.transition = 'opacity .34s ease ' + (i * 0.035).toFixed(3) + 's,transform .4s cubic-bezier(.22,.86,.34,1) ' + (i * 0.035).toFixed(3) + 's';
          e.style.opacity = '1';
          e.style.transform = 'none';
        });
        setTimeout(function () {
          [tEl, sEl, bEl].forEach(function (e) {
            if (!e) return;
            e.style.transition = '';
            e.style.transform = '';
          });
        }, 520);
      });
    }

    var nodes = document.querySelectorAll('#testerField .t-node');
    var n = nodes.length;
    for (var i = 0; i < n; i++) {
      (function (el, k) {
        el.style.transition = 'opacity .14s ease';
        el.style.transitionDelay = (k * 0.004).toFixed(3) + 's';
        el.style.opacity = '0';
      })(nodes[i], i);
    }
    fadeOut();

    var wait = n ? 205 : 130;
    setTimeout(function () {
      dlBuild();
      fadeIn();
      dlBusy = false;
    }, wait);
  }


  var perfRaf = 0;

  function perfBusy() {
    perfRaf = 0;
    var on = !!(document.querySelector('.sheet.show') || document.querySelector('.sheet-mask.show'));
    var de = document.documentElement;
    if (on) de.classList.add('ui-busy');
    else de.classList.remove('ui-busy');
  }

  function perfWatch() {
    ['testerSheet', 'sheetMask', 'nbSheet', 'nbMask'].forEach(function (id) {
      var el = document.getElementById(id);
      if (!el || el.__perfObs) return;
      el.__perfObs = true;
      new MutationObserver(function () {
        if (!perfRaf) perfRaf = requestAnimationFrame(perfBusy);
      }).observe(el, { attributes: true, attributeFilter: ['class'] });
    });
    perfBusy();
  }

  window.__perf = {
    busy: function () { perfBusy(); return document.documentElement.classList.contains('ui-busy'); },
    refresh: perfWatch
  };

  setTimeout(perfWatch, 260);

  function dlMount() {
    var host = document.querySelector('#testerSheet .sheet-head');
    if (!host) { setTimeout(dlMount, 200); return; }
    dlField = document.getElementById('testerField');
    if (document.getElementById('dlCap')) { dlCap = document.getElementById('dlCap'); return; }
    dlCap = document.createElement('div');
    dlCap.className = 'dl-cap';
    dlCap.id = 'dlCap';
    dlPaint();
    dlCap.addEventListener('click', function (e) { e.stopPropagation(); dlToggle(); });
    host.appendChild(dlCap);

    var wrap = function () {
      if (typeof window.openTesters !== 'function' || window.openTesters.__dl) { return; }
      var orig = window.openTesters;
      var fn = function () {
        orig.apply(window, arguments);
        dlMode = 'tester';
        dlPaint();
        setTimeout(function () { if (dlMode === 'dev') dlBuild(); }, 320);
      };
      fn.__dl = true;
      window.openTesters = fn;
    };
    wrap();
    setTimeout(wrap, 800);
    setTimeout(wrap, 2200);

    window.addEventListener('resize', function () {
      var sh = document.getElementById('testerSheet');
      if (!sh || !sh.classList.contains('show')) return;
      clearTimeout(dlResizeT);
      dlResizeT = setTimeout(function () { dlBuild(); }, 180);
    });
  }

  var dlResizeT = 0;
  dlMount();

  window.noticeUI = {
    set: function (arr) { setData(arr); },
    add: function (arr) { setData(data.concat(norm(arr))); },
    open: open,
    close: close,
    data: function () { return data.slice(); }
  };
})();
