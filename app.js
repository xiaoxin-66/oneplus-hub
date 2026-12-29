/* 满天星 · 页面逻辑（视图/密钥/上报/名单）   文件：app.js */
function bootSite() {

var applyData = function () {
  var D = window.SITE_DATA;
  if (!D) return false;
  var tr = document.getElementById('noticeTrack');
  if (Array.isArray(D.notices) && D.notices.length && tr) {
    var h = D.notices.map(function (x) { return '<span>' + x + '</span>'; }).join('');
    tr.innerHTML = h + h;
  }
  if (Array.isArray(D.quotes) && D.quotes.length) {
    var q = document.getElementById('dailyQuote');
    if (q) q.textContent = D.quotes[new Date().getDate() % D.quotes.length];
  }
  document.querySelectorAll('[data-v]').forEach(function (el) {
    var it = D.items && D.items[el.getAttribute('data-v')];
    if (it && it.ver) el.textContent = it.ver;
  });
  document.querySelectorAll('[data-b]').forEach(function (el) {
    var it = D.items && D.items[el.getAttribute('data-b')];
    if (!it || !it.badge) return;
    el.classList.toggle('none', it.state === 'none');
    el.innerHTML = '<span class="update-dot"></span>' + it.badge;
  });
  return true;
};
if (!applyData()) {
  setTimeout(applyData, 700);
  setTimeout(applyData, 2000);
}
(function siteConfig() {
  setTimeout(function () {
    if (window.SITE_DATA) return;
    var t = document.getElementById('noticeTrack');
    if (t) t.parentNode.parentNode.innerHTML = '<span style="color:#ff6b6b;padding-left:8px">数据未加载：检查 data.js 是否在同一目录、文件名是否正确</span>';
  }, 3000);
})();

  if (localStorage.getItem('suki_is_paid') === 'true') {
    const sukiTag = document.getElementById('sukiTag');
    sukiTag.classList.add('unlocked');
    sukiTag.innerHTML = '已解锁';
  }

  const viewList = document.getElementById('viewList');
  const viewSuki = document.getElementById('viewSuki');
  const viewKey = document.getElementById('viewKey');
  const viewReport = document.getElementById('viewReport');

  const views = { list: viewList, suki: viewSuki, key: viewKey, report: viewReport };

  var bhEl = document.getElementById('bh');
  var bhBusy = false;
  var curView = 'list';

  function setView(type) {
    Object.keys(views).forEach(k => { if (k !== type) views[k].style.display = 'none'; });
    if (views[type]) views[type].style.display = 'flex';
    if (window.__bh && window.__bh.idleFor) window.__bh.idleFor(type);
    window.scrollTo(0, 0);
  }

  // 新视图入场：给容器加 entering，让内容在黑洞吐出卡片时依次浮起
  function playEntering(type) {
    Object.keys(views).forEach(function (k) { if (views[k]) views[k].classList.remove('entering'); });
    var v = views[type];
    if (!v) return;
    void v.offsetWidth;
    v.classList.add('entering');
    clearTimeout(playEntering._t);
    playEntering._t = setTimeout(function () { v.classList.remove('entering'); }, 1700);
  }

  var cardEl = document.querySelector('.card');
  function bhPopIn() {
    if (!bhEl) return;
    bhEl.className = 'bh on';
    setTimeout(function () { if (bhEl) bhEl.className = 'bh on off'; }, 300);
    setTimeout(function () { if (bhEl) bhEl.className = 'bh'; }, 640);
  }

  function showView(type) {
    if (!views[type]) return;
    if (type === curView) return;
    if (bhBusy) { setTimeout(function () { showView(type); }, 100); return; }

    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce || typeof window.uiCollapse !== 'function') {
      setView(type); curView = type; return;
    }

    bhBusy = true;
    window.uiCollapse(function () {
      setView(type);
      curView = type;
      playEntering(type);
      setTimeout(function () {
        window.uiEnter(780);
        setTimeout(function () { bhBusy = false; }, 820);
      }, 120);
    }, 480);
  }

  window.addEventListener('pageshow', function(event) {
    showView('list');
    verifyBtn.innerHTML = '验证并前往下载';
    verifyBtn.disabled = false;
    isVerifying = false;
  });

  function getVault() { return window.KEY_VAULT || null; }
  function maxTries() { const v = getVault(); return (v && v.maxTries) || 5; }
  function lockTime() { const v = getVault(); return ((v && v.lockMin) || 10) * 60 * 1000; }

  function reloadVault() {
    return new Promise(resolve => {
      packCache = null;
      window.loadRes('secret.js', () => resolve());
    });
  }
  const b64ToU8 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  const u8ToHex = u8 => [...u8].map(b => b.toString(16).padStart(2, '0')).join('');

  async function decryptUrl(val, e) {
    const enc = new TextEncoder();
    const baseKey = await crypto.subtle.importKey('raw', enc.encode(val), 'PBKDF2', false, ['deriveKey']);
    const aesKey = await crypto.subtle.deriveKey(
      { name: 'PBKDF2', salt: b64ToU8(e.salt), iterations: 100000, hash: 'SHA-256' },
      baseKey, { name: 'AES-GCM', length: 256 }, false, ['decrypt']
    );
    const pt = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: b64ToU8(e.iv) },
      aesKey, b64ToU8(e.cipher)
    );
    return new TextDecoder().decode(pt);
  }

  const LINK_PASS = 'XingKong-OnePlus-2026';
  const LINK_SALT = 'NTD5fB9Gm7PqJgxIOAjNOQ==';
  const LINK_IV = 'CPNw+pdacC/DTepk';
  const LINK_CIPHER = 'iEeSMlhmdbVOI3VsiJh/3O/ORZeYDH0Dzgmxy4oVzSL3aSimRRIYrLA83osfHIgVf7t8qD4=';
  let linkCache = null;

  async function pageLink() {
    if (linkCache !== null) return linkCache;
    try {
      const enc = new TextEncoder();
      const baseKey = await crypto.subtle.importKey('raw', enc.encode(LINK_PASS), 'PBKDF2', false, ['deriveKey']);
      const aesKey = await crypto.subtle.deriveKey(
        { name: 'PBKDF2', salt: b64ToU8(LINK_SALT), iterations: 100000, hash: 'SHA-256' },
        baseKey, { name: 'AES-GCM', length: 256 }, false, ['decrypt']
      );
      const pt = await crypto.subtle.decrypt(
        { name: 'AES-GCM', iv: b64ToU8(LINK_IV) },
        aesKey, b64ToU8(LINK_CIPHER)
      );
      linkCache = new TextDecoder().decode(pt);
    } catch (e) {
      linkCache = '';
    }
    return linkCache;
  }

  const PACK_KEY = 'XingKong-2026';
  let packCache = null;

  function unpackPayload(pk) {
    if (packCache !== null) return packCache;
    const raw = atob(pk);
    const bytes = Uint8Array.from(raw, c => c.charCodeAt(0));
    const kb = new TextEncoder().encode(PACK_KEY);
    for (let i = 0; i < bytes.length; i++) bytes[i] ^= kb[i % kb.length];
    packCache = new TextDecoder().decode(bytes).split('|').filter(Boolean);
    return packCache;
  }

  async function resolveKey(val) {
    const V = getVault();
    if (!V) return null;
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(val));
    const h = u8ToHex(new Uint8Array(digest));

    if (V.p) {
      let list;
      try { list = unpackPayload(V.p); } catch (e) { return null; }
      if (!list.includes(h)) return null;
      return await pageLink();
    }

    if (!V.entries || !V.entries.length) return null;
    const e = V.entries.find(x => x.hash === h);
    if (!e) return null;
    if (e.cipher) return await decryptUrl(val, e);
    return await pageLink();
  }

  async function handleSukiClick(element) {
    await reloadVault();
    const savedKey = localStorage.getItem('suki_saved_key');
    if (savedKey) {
      try {
        const url = await resolveKey(savedKey);
        if (url) { window.location.href = url; return; }
        throw new Error('stale');
      } catch (e) {
        localStorage.removeItem('suki_saved_key');
        localStorage.removeItem('suki_is_paid');
      }
    }
    showView('suki');
    checkLockStatus(); 
  }

  const passInput = document.getElementById('pass');
  const verifyBtn = document.getElementById('verifyBtn');
  const errText = document.getElementById('err');
  const eyeBtn = document.getElementById('eyeBtn');
  const eyeIcon = document.getElementById('eyeIcon');
  let isVerifying = false;
  let timerInterval = null;

  const eyeOpen = `<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8S1 12 1 12z"></path><circle cx="12" cy="12" r="3"></circle>`;
  const eyeClosed = `<path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path><line x1="1" y1="1" x2="23" y2="23"></line>`;

  eyeBtn.addEventListener('click', () => {
    if (passInput.type === 'password') {
      passInput.type = 'text';
      eyeIcon.innerHTML = eyeOpen;
      eyeBtn.classList.add('active');
    } else {
      passInput.type = 'password';
      eyeIcon.innerHTML = eyeClosed;
      eyeBtn.classList.remove('active');
    }
  });

  verifyBtn.addEventListener('click', async () => {
    if (verifyBtn.disabled || isVerifying) return;
    const val = passInput.value.trim();
    if (!val) return;

    isVerifying = true;
    verifyBtn.disabled = true;
    errText.classList.remove('show');

    try {
      await reloadVault();
      const url = await resolveKey(val);

      if (url === null) {
        verifyBtn.disabled = false;
        isVerifying = false;
        document.getElementById('sukiCard').classList.add('shake');
        setTimeout(() => document.getElementById('sukiCard').classList.remove('shake'), 400);
        handleFail(); 
        return; 
      }

      localStorage.setItem('suki_is_paid', 'true');
      localStorage.setItem('suki_saved_key', val);
      localStorage.removeItem('suki_fail_count');
      localStorage.removeItem('suki_lock_until');
      
      const sukiTag = document.getElementById('sukiTag');
      sukiTag.classList.add('unlocked');
      sukiTag.innerHTML = '已解锁';

      if (url) {
        window.location.href = url;
      } else {
        verifyBtn.disabled = false;
        isVerifying = false;
        verifyBtn.innerHTML = '已验证 · 暂无下载链接';
        showError('密钥正确，但链接读取失败');
      }

    } catch (e) {
      verifyBtn.disabled = false;
      isVerifying = false;
      handleFail();
    }
  });

  function handleFail() {
    let failCount = parseInt(localStorage.getItem('suki_fail_count') || '0') + 1;
    localStorage.setItem('suki_fail_count', failCount);
    const remain = maxTries() - failCount;

    document.getElementById('sukiCard').classList.add('shake');
    setTimeout(() => document.getElementById('sukiCard').classList.remove('shake'), 400);

    if (failCount >= maxTries()) {
      localStorage.setItem('suki_lock_until', Date.now() + lockTime());
      checkLockStatus();
    } else {
      showError(`密钥错误，您还有 ${remain} 次尝试机会`);
      passInput.value = '';
      passInput.focus();
      verifyBtn.disabled = false; 
    }
  }

  function showError(msg) { 
    errText.innerText = msg; 
    errText.classList.add('show'); 
  }

  function checkLockStatus() {
    const lockUntil = localStorage.getItem('suki_lock_until');
    if (lockUntil && Date.now() < lockUntil) {
      passInput.disabled = true;
      verifyBtn.disabled = true;
      if (timerInterval) clearInterval(timerInterval);
      
      const updateTimer = () => {
        const left = lockUntil - Date.now();
        if (left <= 0) {
          clearInterval(timerInterval);
          localStorage.removeItem('suki_fail_count');
          localStorage.removeItem('suki_lock_until');
          unlockInputs();
        } else {
          const m = Math.floor(left / 60000);
          const s = Math.floor((left % 60000) / 1000);
          showError(`错误次数过多，请 ${m}分${s < 10 ? '0'+s : s}秒 后重试`);
        }
      };
      
      updateTimer();
      timerInterval = setInterval(updateTimer, 1000);
      
    } else {
      if (lockUntil) {
        localStorage.removeItem('suki_fail_count');
        localStorage.removeItem('suki_lock_until');
      }
      unlockInputs();
    }
  }

  function unlockInputs() {
    passInput.disabled = false;
    verifyBtn.disabled = false;
    errText.classList.remove('show');
  }

  passInput.addEventListener('keydown', e => { 
    if (e.key === 'Enter' && !verifyBtn.disabled) {
      verifyBtn.click(); 
    }
  });
  passInput.addEventListener('input', () => errText.classList.remove('show'));

  (function revalidateSaved() {
    if (localStorage.getItem('suki_is_paid') !== 'true') return;
    const k = localStorage.getItem('suki_saved_key');
    if (!k) { clearPaid(); return; }
    resolveKey(k).then(url => {
      if (url === null) clearPaid();
    }).catch(clearPaid);
  })();

  function clearPaid() {
    localStorage.removeItem('suki_is_paid');
    localStorage.removeItem('suki_saved_key');
    const tag = document.getElementById('sukiTag');
    if (tag) { tag.classList.remove('unlocked'); tag.innerHTML = '收费'; }
  }

  const REPORT_MAIL = window.REPORT_MAIL || '';

  function dynIsland(kind, text) {
    const el = document.getElementById('dynIsland');
    if (!el) return;
    el.classList.remove('ok', 'bad', 'load');
    el.classList.add(kind);
    el.querySelector('.di-icon').textContent = kind === 'ok' ? '\u2713' : kind === 'bad' ? '\u2715' : '\u25cb';
    el.querySelector('.di-text').textContent = text;
    el.classList.add('show');
    clearTimeout(el._t);
    if (kind !== 'load') el._t = setTimeout(() => el.classList.remove('show'), 2300);
  }
  let reportCat = '';

  document.querySelectorAll('#reportTags .report-tag').forEach(t => {
    t.addEventListener('click', () => {
      document.querySelectorAll('#reportTags .report-tag').forEach(x => x.classList.remove('on'));
      t.classList.add('on');
      reportCat = t.textContent.trim();
    });
  });

  function reportBody() {
    const lines = [
      '【满天星 · 问题上报】',
      '问题类型：' + (reportCat || '未选择'),
      '问题描述：' + (document.getElementById('reportText').value.trim() || '无'),
      '------------------------------',
      '设备：' + navigator.userAgent,
      '屏幕：' + window.screen.width + 'x' + window.screen.height + ' @' + (window.devicePixelRatio || 1) + 'x',
      '语言：' + navigator.language,
      '付费状态：' + (localStorage.getItem('suki_is_paid') === 'true' ? '已解锁' : '未解锁'),
      '页面：' + location.href,
      '时间：' + new Date().toLocaleString('zh-CN')
    ];
    return lines.join('\n');
  }

  function reportNotice(msg, ok, ms) {
    const tip = document.getElementById('reportTip');
    tip.textContent = msg;
    tip.style.color = ok ? '#3ddc84' : '#ff6b6b';
    clearTimeout(tip._t);
    tip._t = setTimeout(() => {
      tip.textContent = '发送时会自动附带设备与浏览器信息，方便快速定位问题';
      tip.style.color = '';
    }, ms || 3000);
  }

  function reportMails() {
    const list = Array.isArray(REPORT_MAIL) ? REPORT_MAIL : [REPORT_MAIL];
    return list.filter(x => typeof x === 'string' && x.indexOf('@') > 0).map(x => x.trim());
  }

  const sendBtn = document.getElementById('reportSend');

  function reportTargets() {
    const ep = Array.isArray(window.REPORT_ENDPOINT) ? window.REPORT_ENDPOINT : [window.REPORT_ENDPOINT];
    const ky = Array.isArray(window.REPORT_KEY) ? window.REPORT_KEY : [window.REPORT_KEY];
    return ep.map((url, i) => ({ url: url, key: ky[i] || ky[0] || '' }))
             .filter(t => typeof t.url === 'string' && t.url.trim());
  }

  function reportPayload(key) {
    const subject = '满天星问题上报 - ' + (reportCat || '其他');
    const message = reportBody();
    const data = {
      _subject: subject,
      _template: 'table',
      _captcha: 'false',
      email: 'noreply@xiaoxin-66.github.io',
      name: '满天星 - OnePlus',
      message: message
    };
    if (key) data.access_key = key;
    return data;
  }

  async function postReport() {
    const targets = reportTargets();
    if (!targets.length) throw new Error('no endpoint');
    const results = await Promise.allSettled(targets.map(async t => {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 90000);
      let res;
      try {
        res = await fetch(t.url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
          body: JSON.stringify(reportPayload(t.key)),
          signal: ctrl.signal
        });
      } finally { clearTimeout(timer); }
      const text = await res.text();
      let ok = res.ok;
      try {
        const j = JSON.parse(text);
        if (j && String(j.success) === 'false') ok = false;
      } catch (e) {}
      if (!ok) throw new Error(text.slice(0, 120) || ('HTTP ' + res.status));
      return true;
    }));
    const done = results.filter(r => r.status === 'fulfilled').length;
    if (!done) throw new Error(String(results[0] && results[0].reason));
    return done;
  }

  sendBtn.addEventListener('click', async () => {
    if (sendBtn.disabled) return;
    const text = document.getElementById('reportText').value.trim();
    if (!text) {
      reportNotice('请先填写问题描述', false);
      return;
    }

    if (!reportTargets().length) {
      dynIsland('bad', '上报失败');
      fallbackCopy(reportBody(), () => reportNotice('内容已复制，可直接粘贴发我', false));
      return;
    }

    sendBtn.disabled = true;
    sendBtn.textContent = '提交中…';
    dynIsland('load', '正在上报');

    const outcome = await Promise.race([
      postReport().then(() => 'ok').catch(() => 'fail'),
      new Promise(r => setTimeout(() => r('slow'), 6000))
    ]);

    if (outcome === 'fail') {
      sendBtn.disabled = false;
      sendBtn.textContent = '提交上报';
      dynIsland('bad', '上报失败');
      fallbackCopy(reportBody(), () => reportNotice('内容已复制，可直接粘贴发我', false));
      return;
    }

    sendBtn.textContent = '已提交 ✓';
    dynIsland('ok', '已上报');
    document.getElementById('reportText').value = '';
    document.querySelectorAll('#reportTags .report-tag').forEach(x => x.classList.remove('on'));
    reportCat = '';
    setTimeout(() => { sendBtn.disabled = false; sendBtn.textContent = '提交上报'; }, 3000);
  });

  document.getElementById('reportCopy').addEventListener('click', () => {
    const text = reportBody();
    const done = () => reportNotice('已复制，粘贴到 QQ 或 TG 发给我即可', true);
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(() => fallbackCopy(text, done));
    } else {
      fallbackCopy(text, done);
    }
  });

  function fallbackCopy(text, done) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.cssText = 'position:fixed;left:-9999px;top:0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); done(); } catch (e) { reportNotice('复制失败，请长按手动选择', false); }
    ta.remove();
  }

  if (typeof window.openLk !== 'function') {
    window.openLk = function () { alert('资源未加载，请刷新或检查 common.js'); return false; };
  }
  window.showView = showView;
  window.handleSukiClick = handleSukiClick;

  // 名单数据统一在 testers.js 里维护：window.TESTER_LIST / window.TESTER_TEXT
  const T_PAL = [
    ['#b6ecff', '#4f8bff', '#b98bff', 'rgba(79,139,255,.60)'],
    ['#ffd0f8', '#a855f7', '#6f8bff', 'rgba(168,85,247,.60)'],
    ['#b6ffe8', '#22d3ee', '#5b8cff', 'rgba(34,211,238,.60)'],
    ['#ffd6e0', '#ff5c8a', '#ffb454', 'rgba(255,92,138,.60)'],
    ['#eef0ff', '#8b9cff', '#62e6ff', 'rgba(139,156,255,.60)'],
    ['#fff2b8', '#ffb84d', '#ff7b54', 'rgba(255,159,67,.55)']
  ];
  const tSheet = document.getElementById('testerSheet');
  const tMask = document.getElementById('sheetMask');
  const tField = document.getElementById('testerField');
  const tRnd = (a, b) => a + Math.random() * (b - a);
  let tOpen = false, tTimer = null, tRT = null;

  const T_DEFAULT = ['@料理猫','@夜未央','@拾光','@小满','@孤鲸','@北辰','@萤火','@半糖','@南星','@长夜','@惊蛰','@流萤','@未眠'];
  function testerList() {
    const raw = window.TESTER_LIST;
    const src = (Array.isArray(raw) && raw.length) ? raw : T_DEFAULT;
    return src.map(s => typeof s === 'string' ? s.trim() : '').filter(s => s && s !== '@');
  }

  function testerText() {
    const T = window.TESTER_TEXT || {};
    return {
      badge: T.badge || '✦ 满天星 · ONEPLUS',
      title: T.title || '参与测试名单',
      sub: T.sub || '感谢每一位愿意陪它长大的你',
      foot: T.foot || '位测试者 · 名单持续更新'
    };
  }

  function tAdd(name, x, y, fs, pal, isLead, far) {
    const c = pal || ['#fff6cf', '#ffd166', '#ff9d3c', 'rgba(255,190,80,.6)'];
    const el = document.createElement('div');
    el.className = 't-node' + (isLead ? ' lead' : '');
    el.style.left = x + 'px';
    el.style.top = y + 'px';
    el.style.setProperty('--fs', fs.toFixed(1) + 'px');
    el.style.setProperty('--c1', c[0]);
    el.style.setProperty('--c2', c[1]);
    el.style.setProperty('--c3', c[2] || c[1]);
    el.style.setProperty('--glow', c[3] || c[2]);
    el.style.setProperty('--fl', tRnd(5, 9).toFixed(2) + 's');
    el.style.setProperty('--fdl', (-tRnd(0, 9)).toFixed(2) + 's');
    el.style.setProperty('--t', tRnd(4.6, 8.2).toFixed(2) + 's');
    el.style.setProperty('--dl', (-tRnd(0, 6)).toFixed(2) + 's');
    el.style.setProperty('--bt', tRnd(2.6, 4.4).toFixed(2) + 's');
    el.style.setProperty('--bdl', (-tRnd(0, 3)).toFixed(2) + 's');
    el.style.setProperty('--o1', (far ? tRnd(.42, .58) : tRnd(.7, .9)).toFixed(2));
    const dx = isLead ? 9 : 13, dy = isLead ? 7 : 11;
    el.style.setProperty('--x1', (-tRnd(0, dx)).toFixed(1) + 'px');
    el.style.setProperty('--y1', (-tRnd(0, dy)).toFixed(1) + 'px');
    el.style.setProperty('--x2', tRnd(0, dx).toFixed(1) + 'px');
    el.style.setProperty('--y2', tRnd(0, dy).toFixed(1) + 'px');
    el.style.setProperty('--r1', (-tRnd(0, 2.5)).toFixed(2) + 'deg');
    el.style.setProperty('--r2', tRnd(0, 2.5).toFixed(2) + 'deg');
    const span = document.createElement('span');
    span.className = 't-name';
    span.style.fontSize = fs.toFixed(1) + 'px';
    span.textContent = name;
    el.appendChild(span);
    tField.appendChild(el);
    return el;
  }

  function buildTesters() {
    tField.innerHTML = '';
    const W = tField.clientWidth, H = tField.clientHeight;
    if (!W || !H) return false;

    const T = testerText();
    const badgeEl = document.getElementById('testerBadge');
    const titleEl = document.getElementById('testerTitle');
    const subEl = document.getElementById('testerSub');
    const footEl = document.getElementById('testerFoot');
    if (badgeEl) badgeEl.textContent = T.badge;
    if (titleEl) titleEl.textContent = T.title;
    if (subEl) subEl.textContent = T.sub;

    const list = testerList();
    if (footEl) footEl.innerHTML = '共 <b>' + list.length + '</b> ' + T.foot;

    if (!list.length) {
      tField.innerHTML = '<div class="t-empty">名单还没有加载出来<br><span>检查 testers.js 是否和 index.html 放在同一目录</span></div>';
      return false;
    }

    const nodes = [];
    const lead = list[0];
    const rest = list.slice(1).sort(() => Math.random() - .5);
    const cols = W < 300 ? 2 : W < 520 ? 3 : 4;
    const rows = Math.max(1, Math.ceil(rest.length / cols));
    const cellW = W / cols;

    const startY = H * 0.245;
    const availH = H * 0.68;
    const cellH = Math.min(availH / rows, 88);
    const blockTop = startY + (availH - cellH * rows) / 2;

    nodes.push(tAdd(lead, W / 2, H * 0.10, Math.min(24, W * 0.064), null, true));

    rest.forEach((name, i) => {
      const col = i % cols, row = Math.floor(i / cols);
      const cx = cellW * (col + .5) + tRnd(-cellW * .10, cellW * .10);
      const cy = blockTop + cellH * (row + .5) + tRnd(-cellH * .12, cellH * .12);
      const fit = Math.min(15.5, (cellW - 8) / (name.length * 0.62));
      const far = i % 4 === 1;
      const fs = Math.max(10.5, far ? fit * tRnd(.74, .84) : fit * tRnd(.92, 1.02));
      nodes.push(tAdd(name, cx, cy, fs, T_PAL[i % T_PAL.length], false, far));
    });

    void tField.offsetHeight;
    nodes.forEach((el, i) => {
      if (!el) return;
      el.style.transitionDelay = (0.06 + i * 0.028).toFixed(2) + 's';
      el.style.opacity = '1';
    });

    return true;
  }

  function openTesters() {
    if (tOpen) return;
    tOpen = true;
    clearTimeout(tTimer);
    tSheet.style.transition = '';
    tSheet.style.transform = '';
    tMask.style.opacity = '';
    tMask.classList.add('show');
    tSheet.classList.add('show');
    document.body.style.overflow = 'hidden';
    if (!buildTesters()) {
      window.loadRes('testers.js', () => { if (tOpen) buildTesters(); });
    }
  }

  function closeTesters() {
    if (!tOpen) return;
    tOpen = false;
    tSheet.style.transition = '';
    tSheet.style.transform = '';
    tMask.style.opacity = '';
    tMask.classList.remove('show');
    tSheet.classList.remove('show');
    document.body.style.overflow = '';
    clearTimeout(tTimer);
    tTimer = setTimeout(() => { if (!tOpen) tField.innerHTML = ''; }, 640);
  }

  let tSy = 0, tDy = 0, tDrag = false;
  tSheet.addEventListener('touchstart', e => {
    if (e.target.closest('.sheet-close')) return;
    tSy = e.touches[0].clientY; tDy = 0; tDrag = true;
    tSheet.style.transition = 'none';
  }, { passive: true });
  tSheet.addEventListener('touchmove', e => {
    if (!tDrag) return;
    tDy = Math.max(0, e.touches[0].clientY - tSy);
    tSheet.style.transform = 'translateY(' + tDy + 'px)';
    tMask.style.opacity = String(Math.max(0, 1 - tDy / 420));
  }, { passive: true });
  tSheet.addEventListener('touchend', () => {
    if (!tDrag) return;
    tDrag = false;
    tSheet.style.transition = '';
    tMask.style.opacity = '';
    if (tDy > 90) closeTesters();
    else tSheet.style.transform = '';
  });

  document.addEventListener('keydown', e => { if (e.key === 'Escape' && tOpen) closeTesters(); });
  window.addEventListener('resize', () => {
    if (!tOpen) return;
    clearTimeout(tRT);
    tRT = setTimeout(buildTesters, 180);
  });

  window.openTesters = openTesters;
  window.closeTesters = closeTesters;

  if (window.loadRes) window.loadRes('space.js', function () { window.loadRes('ui-fx.js'); });
  document.body.classList.remove('booting');

}
bootSite();

/* ===== 2026-12-29 动画精修：点按涟漪 ===== */
(function () {
  'use strict';
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var SEL = '.btn, button.verify, .report-tag, .back-icon';
  document.addEventListener('pointerdown', function (e) {
    var t = e.target;
    var el = t && t.closest ? t.closest(SEL) : null;
    if (!el || el.disabled) return;
    var r = el.getBoundingClientRect();
    if (!r.width || !r.height) return;
    var size = Math.max(r.width, r.height) * 2.2;
    var x = (typeof e.clientX === 'number' ? e.clientX : r.left + r.width / 2) - r.left;
    var y = (typeof e.clientY === 'number' ? e.clientY : r.top + r.height / 2) - r.top;
    var s = document.createElement('span');
    s.className = 'ui-ripple';
    s.style.width = s.style.height = size + 'px';
    s.style.left = (x - size / 2) + 'px';
    s.style.top = (y - size / 2) + 'px';
    el.appendChild(s);
    setTimeout(function () { if (s.parentNode) s.parentNode.removeChild(s); }, 620);
  }, { passive: true });
})();
