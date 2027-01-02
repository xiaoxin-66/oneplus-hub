/*
 * 管理员登录校验（前端校验，密码不落明文）。
 * 账号与密码均以哈希形式保存：
 *   - u : 账号的 SHA-256
 *   - salt/iter/hash : 密码的 PBKDF2-SHA256（150000 次）派生结果
 * 校验成功后在 sessionStorage 写入 wb_admin，仅供本次会话打开密钥生成页。
 */
(function () {
  var AUTH = {
    u: 'd17c652d7a0151a767150f11119aebd03007b5c11d165c9917ab7d9784f408cd',
    salt: 'PZQv3Yw/HARpbqdhRbuhdg==',
    iter: 150000,
    hash: 'e25e9866475e391b237716f4c3a43f9dce3e11a5359a924e5f1f021e96b785ab'
  };

  function b64(s) { return Uint8Array.from(atob(s), function (c) { return c.charCodeAt(0); }); }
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

  window.WB_ADMIN = {
    verify: verifyAdmin,
    isLoggedIn: function () { return sessionStorage.getItem('wb_admin') === '1'; },
    login: function () { sessionStorage.setItem('wb_admin', '1'); },
    logout: function () { sessionStorage.removeItem('wb_admin'); }
  };
})();
