/*
 * 管理员登录校验（前端校验，密码不落明文）。
 * 账号与密码均以哈希形式保存：
 *   - u : 账号的 SHA-256
 *   - salt/iter/hash : 密码的 PBKDF2-SHA256（150000 次）派生结果
 * 密钥生成页（keygen.html）整页 AES-GCM 加密；解密密钥由密码现场派生，
 * 以「不可导出 CryptoKey」形式存进 IndexedDB，页面/存储里都拿不到原始密钥。
 * 登录状态只在本次会话有效（sessionStorage）。
 */
(function () {
  var AUTH = {
    u: 'd17c652d7a0151a767150f11119aebd03007b5c11d165c9917ab7d9784f408cd',
    salt: 'PZQv3Yw/HARpbqdhRbuhdg==',
    iter: 150000,
    hash: 'e25e9866475e391b237716f4c3a43f9dce3e11a5359a924e5f1f021e96b785ab',
    ekSalt: "qfmduvSfEJRHh5hSzxNWRg==",
    ekIter: 200000
  };

  function b64(s) { return Uint8Array.from(atob(s), function (c) { return c.charCodeAt(0); }); }
  function u8b64(u8) { var s = ''; for (var i = 0; i < u8.length; i++) s += String.fromCharCode(u8[i]); return btoa(s); }
  function hex(buf) { return Array.from(new Uint8Array(buf)).map(function (b) { return b.toString(16).padStart(2, '0'); }).join(''); }

  async function verifyAdmin(user, pass) {
    if (!user || !pass) return false;
    var enc = new TextEncoder();
    var uHash = hex(await crypto.subtle.digest('SHA-256', enc.encode(user.trim())));
    if (uHash !== AUTH.u) return false;
    var key = await crypto.subtle.importKey('raw', enc.encode(pass), 'PBKDF2', false, ['deriveBits']);
    var bits = await crypto.subtle.deriveBits(
      { name: 'PBKDF2', salt: b64(AUTH.salt), iterations: AUTH.iter, hash: 'SHA-256' },
      key, 256
    );
    return hex(bits) === AUTH.hash;
  }

  // ---- IndexedDB：存不可导出的 CryptoKey ----
  function idbOpen() {
    return new Promise(function (resolve, reject) {
      if (!window.indexedDB) return reject(new Error('no idb'));
      var req = indexedDB.open('wb-admin', 1);
      req.onupgradeneeded = function () { try { req.result.createObjectStore('kv'); } catch (e) {} };
      req.onerror = function () { reject(req.error); };
      req.onsuccess = function () { resolve(req.result); };
    });
  }
  function idbSet(k, v) {
    return idbOpen().then(function (db) {
      return new Promise(function (res, rej) {
        var tx = db.transaction('kv', 'readwrite');
        tx.objectStore('kv').put(v, k);
        tx.oncomplete = function () { db.close(); res(); };
        tx.onerror = function () { db.close(); rej(tx.error); };
      });
    });
  }
  function idbGet(k) {
    return idbOpen().then(function (db) {
      return new Promise(function (res, rej) {
        var tx = db.transaction('kv', 'readonly');
        var r = tx.objectStore('kv').get(k);
        r.onsuccess = function () { db.close(); res(r.result); };
        r.onerror = function () { db.close(); rej(r.error); };
      });
    });
  }
  function idbDel(k) {
    return idbOpen().then(function (db) {
      return new Promise(function (res) {
        var tx = db.transaction('kv', 'readwrite');
        tx.objectStore('kv').delete(k);
        tx.oncomplete = function () { db.close(); res(); };
        tx.onerror = function () { db.close(); res(); };
      });
    });
  }

  // 用密码派生 keygen 页的 AES-GCM 解密密钥（extractable=false → 拿不到原始字节）
  async function derivePageKey(pass, extractable) {
    var enc = new TextEncoder();
    var base = await crypto.subtle.importKey('raw', enc.encode(pass), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey(
      { name: 'PBKDF2', salt: b64(AUTH.ekSalt), iterations: AUTH.ekIter, hash: 'SHA-256' },
      base, { name: 'AES-GCM', length: 256 }, !!extractable, ['decrypt']
    );
  }

  window.WB_ADMIN = {
    verify: verifyAdmin,
    login: async function (pass) {
      var key = await derivePageKey(pass || '', false);
      var stored = false;
      try { await idbSet('wb_page_key', key); stored = true; } catch (e) { stored = false; }
      if (!stored) {
        // 极少数无 IndexedDB 的环境：退化为会话内保存原始密钥
        var ek = await derivePageKey(pass || '', true);
        sessionStorage.setItem('wb_admin_key', u8b64(new Uint8Array(await crypto.subtle.exportKey('raw', ek))));
      } else {
        sessionStorage.removeItem('wb_admin_key');
      }
      sessionStorage.setItem('wb_admin', '1');
    },
    getPageKey: async function () {
      try {
        var k = await idbGet('wb_page_key');
        if (k) return k;
      } catch (e) {}
      var b = sessionStorage.getItem('wb_admin_key');
      if (b) {
        try { return await crypto.subtle.importKey('raw', b64(b), 'AES-GCM', false, ['decrypt']); } catch (e) {}
      }
      return null;
    },
    isLoggedIn: function () { return sessionStorage.getItem('wb_admin') === '1'; },
    logout: function () {
      sessionStorage.removeItem('wb_admin');
      sessionStorage.removeItem('wb_admin_key');
      try { idbDel('wb_page_key'); } catch (e) {}
    }
  };
})();
