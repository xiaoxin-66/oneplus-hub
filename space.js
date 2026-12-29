/* 满天星 · GPU 宇宙漫游背景 + 黑洞引擎   文件：space.js */
/* ===== 满天星 · GPU 宇宙漫游背景（WebGL，失败自动回退 CSS 星空） ===== */
(function () {
  var cvs = document.getElementById('spaceBg');
  if (!cvs) return;

  var opt = { alpha: false, antialias: false, depth: false, stencil: false, premultipliedAlpha: false, powerPreference: 'high-performance', desynchronized: true };
  var gl = null;
  try {
    gl = cvs.getContext('webgl', opt) || cvs.getContext('experimental-webgl', opt);
  } catch (e) { gl = null; }
  if (!gl) return;

  var reduced = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var cores = navigator.hardwareConcurrency || 4;
  var LOW = cores <= 4;
  var MOBILE = /Android|iPhone|iPad|iPod|Mobile|HarmonyOS/i.test(navigator.userAgent || '');
  var DPR = Math.min(window.devicePixelRatio || 1, MOBILE ? 1.5 : (LOW ? 1.35 : 2));

  function mkShader(type, src) {
    var s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) return null;
    return s;
  }
  function mkProg(vsrc, fsrc) {
    var v = mkShader(gl.VERTEX_SHADER, vsrc);
    var f = mkShader(gl.FRAGMENT_SHADER, fsrc);
    if (!v || !f) return null;
    var p = gl.createProgram();
    gl.attachShader(p, v);
    gl.attachShader(p, f);
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return null;
    return p;
  }

  /* ---------- 星云底：全屏一次渐变，替代原来三个 blur 大图层 ---------- */
  var pNeb = mkProg(
    'attribute vec2 aP;varying vec2 vUv;' +
    'void main(){vUv=aP*0.5+0.5;gl_Position=vec4(aP,0.0,1.0);}',
    'precision mediump float;varying vec2 vUv;uniform vec2 uRes;uniform float uT;' +
    'void main(){' +
      'vec2 p=(vUv-0.5)*vec2(uRes.x/uRes.y,1.0);' +
      'float n1=smoothstep(1.05,0.0,length((p-vec2(-0.62,0.55))*vec2(0.85,1.15)));' +
      'float n2=smoothstep(0.95,0.0,length((p-vec2(0.72,0.44))*vec2(1.0,1.1)));' +
      'float n3=smoothstep(1.15,0.0,length((p-vec2(0.05,-1.05))*vec2(0.8,1.25)));' +
      'float bt=(p.x*0.78-p.y*0.62+0.06)/0.34;' +
      'float band=exp(-bt*bt);' +
      'vec3 col=vec3(0.012,0.017,0.036);' +
      'col+=vec3(0.34,0.22,0.78)*n1*0.40;' +
      'col+=vec3(0.05,0.32,0.72)*n2*0.30;' +
      'col+=vec3(0.40,0.10,0.44)*n3*0.26;' +
      'col+=vec3(0.10,0.13,0.30)*band*0.75;' +
      'float vig=1.0-0.34*smoothstep(0.35,1.25,length(p));' +
      'col*=vig*(0.95+0.05*sin(uT*0.22));' +
      'gl_FragColor=vec4(col,1.0);' +
    '}'
  );

  /* ---------- 星星：透视飞行 + 闪烁 ---------- */
  var pStar = mkProg(
    'attribute vec3 aP;attribute vec3 aC;attribute vec2 aM;' +
    'uniform float uT;uniform float uDPR;uniform float uSpeed;uniform vec2 uDrift;' +
    'varying vec3 vC;varying float vA;' +
    'void main(){' +
      'float z=fract(aP.z-uT*uSpeed);' +
      'float d=0.14+z*1.30;' +
      'float k=1.0/d;' +
      'vec2 p=aP.xy*k+uDrift*k;' +
      'gl_Position=vec4(p,0.0,1.0);' +
      'float tw=0.62+0.38*sin(uT*1.7+aM.y*6.28318);' +
      'vA=tw*smoothstep(0.0,0.10,z)*(1.0-smoothstep(0.80,1.0,z));' +
      'vC=aC;' +
      'gl_PointSize=clamp(aM.x*k*2.35*uDPR,1.0,8.0*uDPR);' +
    '}',
    'precision mediump float;varying vec3 vC;varying float vA;' +
    'void main(){' +
      'vec2 q=gl_PointCoord-0.5;' +
      'float r=length(q);' +
      'float a=smoothstep(0.5,0.0,r);a*=a;' +
      'gl_FragColor=vec4(vC,a*vA);' +
    '}'
  );

  /* ---------- 3D 陨石：低模 + 平行光 + 轮廓光 ---------- */
  var pRock = mkProg(
    'attribute vec3 aP;attribute vec3 aN;' +
    'uniform mat4 uProj;uniform mat4 uModel;uniform mat3 uNM;' +
    'varying vec3 vN;varying vec3 vV;' +
    'void main(){' +
      'vec4 wp=uModel*vec4(aP,1.0);' +
      'vV=-wp.xyz;vN=uNM*aN;' +
      'gl_Position=uProj*wp;' +
    '}',
    'precision mediump float;' +
    'varying vec3 vN;varying vec3 vV;' +
    'uniform vec3 uLight;uniform vec3 uTint;uniform float uA;' +
    'void main(){' +
      'vec3 n=normalize(vN);vec3 v=normalize(vV);' +
      'float d=max(dot(n,uLight),0.0);' +
      'float rim=pow(1.0-max(dot(n,v),0.0),3.0);' +
      'float s=pow(max(dot(reflect(-uLight,n),v),0.0),22.0);' +
      'vec3 c=uTint*(0.10+0.95*d)+vec3(0.24,0.42,0.94)*rim*0.44+vec3(1.0,0.97,0.94)*s*0.30;' +
      'gl_FragColor=vec4(c,uA);' +
    '}'
  );

  /* ---------- 流星：屏幕空间细长四边形 ---------- */
  var pMet = mkProg(
    'attribute vec2 aP;attribute float aA;varying float vA;' +
    'void main(){gl_Position=vec4(aP,0.0,1.0);vA=aA;}',
    'precision mediump float;varying float vA;uniform vec3 uC;' +
    'void main(){gl_FragColor=vec4(uC,vA);}'
  );


  /* ===== 黑洞外观参数：只改这里，别动下面的着色器 ===== */
  var SHOW_WEBGL_MET = false; // 流星用原来的 CSS 版；想用回 WebGL 流星改成 true
  var BH_Y = 0.700;          // 竖直位置 0~1，越大越靠下
  var BH_R = 0.094;          // 半径，屏幕短边的比例
  var BH_IDLE = 0.78;        // 常驻亮度：黑洞一直显示，不再只在转场时亮起
  var BH_IDLE_REPORT = 0.52; // 上报页常驻亮度（字多用小值）
  var BH_RING = 1.35;        // 光子环亮度
  var BH_DISK = 0.92;        // 吸积盘亮度
  var BH_HALO = 0.55;        // 外圈冷蓝光晕
  /* 黑洞常驻显示；想换风格就整行替换上面的值：
     更亮更近  BH_IDLE=0.95 BH_RING=1.60 BH_DISK=1.05 BH_HALO=0.62 BH_R=0.108
     更淡一些  BH_IDLE=0.55 BH_RING=1.10 BH_DISK=0.75 BH_HALO=0.45 */

  /* ---------- 黑洞：真实 3D 吸积盘（射线求交 + 厚度积分） ---------- */
  var pBH = mkProg(
    'attribute vec2 aP;uniform vec2 uC;uniform vec2 uHalf;varying vec2 vUv;' +
    'void main(){vUv=aP;gl_Position=vec4(uC+aP*uHalf,0.0,1.0);}',
    'precision highp float;varying vec2 vUv;uniform float uT;uniform float uI;uniform float uIA;' +
      'const float D=10.0;' +
      'const float FL=10.0;' +
      'const float INC=0.30;' +
      'const float RIN=1.30;' +
      'const float ROUT=3.55;' +
      'const float TH=0.120;' +
      'void main(){' +
        'vec2 p=vUv*4.4;' +
        'float rs=length(p);' +
        'if(rs>4.1){gl_FragColor=vec4(0.0);return;}' +
        'vec3 cw=vec3(0.0,-sin(INC),cos(INC));' +
        'vec3 cu=vec3(1.0,0.0,0.0);' +
        'vec3 cv=vec3(0.0,cos(INC),sin(INC));' +
        'vec3 C=-cw*D;' +
        'vec3 rd=normalize(cu*p.x+cv*p.y+cw*FL);' +
        'float b=dot(C,rd);' +
        'float dd=b*b-(dot(C,C)-1.0);' +
        'float ts=-1.0;' +
        'if(dd>0.0){float q=-b-sqrt(dd);if(q>0.0)ts=q;}' +
        'vec3 col=vec3(0.0);' +
        'float da=0.0;' +
        'if(abs(rd.y)>0.004&&rd.y*C.y<0.0){' +
          'float t1=(-TH-C.y)/rd.y;' +
          'float t2=(TH-C.y)/rd.y;' +
          'float tn=max(min(t1,t2),0.0);' +
          'float tf=max(t1,t2);' +
          'if(ts>0.0&&ts<tn){tf=tn;}else if(ts>0.0&&ts<tf){tf=ts;}' +
          'float tm=-C.y/rd.y;' +
          'vec3 Hm=C+rd*tm;' +
          'float rho0=length(Hm.xz);' +
          'if(tf>tn&&rho0<ROUT+0.9){' +
            'float stp=(tf-tn)/7.0;' +
            'for(int i=0;i<7;i++){' +
              'float t=tn+stp*(float(i)+0.5);' +
              'vec3 H=C+rd*t;' +
              'float rho=length(H.xz);' +
              'float e=smoothstep(RIN,RIN+0.45,rho)*(1.0-smoothstep(ROUT-0.85,ROUT,rho));' +
              'if(e>0.0){' +
                'float az=atan(H.z,H.x);' +
                'float band=0.74+0.26*sin(az*3.0+rho*7.5-uT*2.3);' +
                'band*=0.88+0.12*sin(az*13.0-rho*17.0+uT*3.4);' +
                'float heat=1.0-smoothstep(RIN,ROUT,rho);' +
                'vec3 c=mix(vec3(1.00,0.28,0.07),vec3(1.00,0.66,0.24),smoothstep(0.0,0.55,heat));' +
                'c=mix(c,vec3(1.00,0.98,0.94),smoothstep(0.60,1.0,heat));' +
                'vec3 vel=normalize(cross(vec3(0.0,1.0,0.0),H));' +
                'float bm=dot(vel,normalize(C-H));' +
                'float boost=0.50+0.88*smoothstep(-0.9,0.9,bm);' +
                'float dens=e*band*boost;' +
                'col+=c*dens*stp*1.55;' +
                'da+=dens*stp*0.60;' +
              '}' +
            '}' +
          '}' +
        '}' +
        'float hole=1.0-smoothstep(0.92,1.04,rs);' +
        'float d1=(rs-1.050)/0.036;float ring=exp(-d1*d1)*' + BH_RING + ';' +
        'float d2=(rs-1.24)/0.30;float halo=exp(-d2*d2)*' + BH_HALO + ';' +
        'float d3=(rs-1.30)/0.075;float arc=exp(-d3*d3)*smoothstep(-0.15,0.80,p.y)*0.55;' +
        'float d6=(rs-1.27)/0.070;float arc2=exp(-d6*d6)*smoothstep(-0.10,0.75,-p.y)*0.40;' +
        'vec3 emit=col*' + BH_DISK + '+vec3(0.50,0.63,1.00)*halo+vec3(1.00,0.96,0.90)*ring' +
        '+vec3(1.00,0.84,0.60)*(arc+arc2);' +
        'float a=clamp(da*0.9+halo*0.52+ring*0.55+arc*0.30+arc2*0.24,0.0,1.0);' +
        'emit*=uI;' +
        'a=max(a,hole*clamp(uIA,0.0,1.0));' +
        'gl_FragColor=vec4(emit,a);' +
      '}'
  );

  var unitQuad = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, unitQuad);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
  if (!pNeb || !pStar || !pRock || !pMet || !pBH) return;

  var L = {
    neb: { aP: gl.getAttribLocation(pNeb, 'aP'), uRes: gl.getUniformLocation(pNeb, 'uRes'), uT: gl.getUniformLocation(pNeb, 'uT') },
    star: {
      aP: gl.getAttribLocation(pStar, 'aP'), aC: gl.getAttribLocation(pStar, 'aC'), aM: gl.getAttribLocation(pStar, 'aM'),
      uT: gl.getUniformLocation(pStar, 'uT'), uDPR: gl.getUniformLocation(pStar, 'uDPR'),
      uSpeed: gl.getUniformLocation(pStar, 'uSpeed'), uDrift: gl.getUniformLocation(pStar, 'uDrift')
    },
    rock: {
      aP: gl.getAttribLocation(pRock, 'aP'), aN: gl.getAttribLocation(pRock, 'aN'),
      uProj: gl.getUniformLocation(pRock, 'uProj'), uModel: gl.getUniformLocation(pRock, 'uModel'),
      uNM: gl.getUniformLocation(pRock, 'uNM'), uLight: gl.getUniformLocation(pRock, 'uLight'),
      uTint: gl.getUniformLocation(pRock, 'uTint'), uA: gl.getUniformLocation(pRock, 'uA')
    },
    met: { aP: gl.getAttribLocation(pMet, 'aP'), aA: gl.getAttribLocation(pMet, 'aA'), uC: gl.getUniformLocation(pMet, 'uC') },
    bh: {
      aP: gl.getAttribLocation(pBH, 'aP'), uC: gl.getUniformLocation(pBH, 'uC'),
      uHalf: gl.getUniformLocation(pBH, 'uHalf'), uT: gl.getUniformLocation(pBH, 'uT'),
      uI: gl.getUniformLocation(pBH, 'uI'), uIA: gl.getUniformLocation(pBH, 'uIA')
    }
  };

  var quadBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);

  function attribOff(n) {
    for (var i = 0; i < n; i++) gl.disableVertexAttribArray(i);
  }

  function hash(i, s) {
    var x = Math.sin(i * 127.1 + s * 311.7) * 43758.5453;
    return x - Math.floor(x);
  }
  function vn(p) {
    var l = Math.sqrt(p[0] * p[0] + p[1] * p[1] + p[2] * p[2]) || 1;
    return [p[0] / l, p[1] / l, p[2] / l];
  }

  function rockGeo(seed) {
    var t = (1 + Math.sqrt(5)) / 2;
    var base = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t],
                [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map(vn);
    var faces = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2],
                 [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5],
                 [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
    var verts = base.slice(0);
    var map = {};
    function keyOf(p) { return p[0].toFixed(4) + ',' + p[1].toFixed(4) + ',' + p[2].toFixed(4); }
    for (var i = 0; i < verts.length; i++) map[keyOf(verts[i])] = i;
    function vid(p) {
      p = vn(p);
      var k = keyOf(p);
      if (map[k] !== undefined) return map[k];
      verts.push(p);
      map[k] = verts.length - 1;
      return verts.length - 1;
    }
    var nf = [];
    for (var f = 0; f < faces.length; f++) {
      var ia = faces[f][0], ib = faces[f][1], ic = faces[f][2];
      var A = verts[ia], B = verts[ib], C = verts[ic];
      var iab = vid([(A[0] + B[0]) / 2, (A[1] + B[1]) / 2, (A[2] + B[2]) / 2]);
      var ibc = vid([(B[0] + C[0]) / 2, (B[1] + C[1]) / 2, (B[2] + C[2]) / 2]);
      var ica = vid([(C[0] + A[0]) / 2, (C[1] + A[1]) / 2, (C[2] + A[2]) / 2]);
      nf.push([ia, iab, ica], [ib, ibc, iab], [ic, ica, ibc], [iab, ibc, ica]);
    }
    var rv = verts.map(function (p, i) {
      var r = 0.74 + hash(i, seed) * 0.46;
      return [p[0] * r, p[1] * r * 0.90, p[2] * r];
    });
    var pos = [], nor = [];
    for (var k2 = 0; k2 < nf.length; k2++) {
      var a = rv[nf[k2][0]], b = rv[nf[k2][1]], c = rv[nf[k2][2]];
      var u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
      var v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
      var n = vn([u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]);
      pos.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
      nor.push(n[0], n[1], n[2], n[0], n[1], n[2], n[0], n[1], n[2]);
    }
    return { pos: new Float32Array(pos), nor: new Float32Array(nor), count: nf.length * 3 };
  }

  var rocks = [];
  function spawnRock(r, near) {
    r.z = near ? -(5.5 + Math.random() * 6) : -(11 + Math.random() * 3);
    var halfW = -r.z * 0.52 * aspect;
    var halfH = -r.z * 0.52;
    var side = Math.floor(Math.random() * 4);
    if (side === 0) { r.x = -(0.52 + Math.random() * 0.42) * halfW; r.y = (Math.random() * 1.7 - 0.85) * halfH; }
    else if (side === 1) { r.x = (0.52 + Math.random() * 0.42) * halfW; r.y = (Math.random() * 1.7 - 0.85) * halfH; }
    else if (side === 2) { r.x = (Math.random() < 0.5 ? -1 : 1) * (0.5 + Math.random() * 0.42) * halfW; r.y = -(0.55 + Math.random() * 0.4) * halfH; }
    else { r.x = (Math.random() < 0.5 ? -1 : 1) * (0.5 + Math.random() * 0.42) * halfW; r.y = (0.55 + Math.random() * 0.4) * halfH; }
    r.s = 0.11 + Math.random() * 0.26;
    r.rx = Math.random() * 6.28;
    r.ry = Math.random() * 6.28;
    r.rz = Math.random() * 6.28;
    r.spin = [(Math.random() - 0.5) * 0.42, (Math.random() - 0.5) * 0.46, (Math.random() - 0.5) * 0.34];
    r.vz = 0.20 + Math.random() * 0.30;
    var t = 0.34 + Math.random() * 0.12;
    r.tint = [t, t * 1.02, t * 1.14];
  }

  function initRocks() {
    var n = LOW ? 3 : 5;
    for (var i = 0; i < n; i++) {
      var g = rockGeo(1.7 + i * 3.1);
      var pb = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, pb);
      gl.bufferData(gl.ARRAY_BUFFER, g.pos, gl.STATIC_DRAW);
      var nb = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, nb);
      gl.bufferData(gl.ARRAY_BUFFER, g.nor, gl.STATIC_DRAW);
      var r = { pb: pb, nb: nb, count: g.count };
      spawnRock(r, true);
      r.z = -(4.5 + i * 1.9 + Math.random() * 1.6);
      rocks.push(r);
    }
  }

  var starBuf = null, starN = 0;
  function buildStars(n) {
    var a = new Float32Array(n * 8);
    for (var i = 0; i < n; i++) {
      var ang = Math.random() * 6.28318;
      var rad = Math.pow(Math.random(), 0.55) * 1.5;
      a[i * 8] = Math.cos(ang) * rad;
      a[i * 8 + 1] = Math.sin(ang) * rad;
      a[i * 8 + 2] = Math.random();
      var t = Math.random();
      if (t < 0.10) { a[i * 8 + 3] = 1.0; a[i * 8 + 4] = 0.85; a[i * 8 + 5] = 0.68; }
      else if (t < 0.34) { a[i * 8 + 3] = 0.74; a[i * 8 + 4] = 0.86; a[i * 8 + 5] = 1.0; }
      else { a[i * 8 + 3] = 1.0; a[i * 8 + 4] = 0.98; a[i * 8 + 5] = 1.0; }
      a[i * 8 + 6] = 0.55 + Math.random() * 1.35;
      a[i * 8 + 7] = Math.random() * 6.28318;
    }
    if (!starBuf) starBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, starBuf);
    gl.bufferData(gl.ARRAY_BUFFER, a, gl.STATIC_DRAW);
    starN = n;
  }

  var MN = 5;
  var metBuf = gl.createBuffer();
  var metAlphaBuf = gl.createBuffer();
  var metPos = new Float32Array(MN * 12);
  var metAlp = new Float32Array(MN * 6);
  var mets = [];
  for (var mi = 0; mi < MN; mi++) {
    mets.push({ x: 0, y: 0, vx: 0, vy: 0, len: 0.3, life: -1, ttl: 1, wait: Math.random() * 7 });
  }
  function spawnMeteor(m) {
    var fromLeft = Math.random() < 0.5;
    m.x = fromLeft ? -1.3 : 1.3;
    m.y = 0.5 + Math.random() * 1.0;
    var ang = 0.55 + Math.random() * 0.35;
    var sp = 0.85 + Math.random() * 0.8;
    var dir = fromLeft ? 1 : -1;
    m.vx = dir * Math.sin(ang) * sp;
    m.vy = -Math.cos(ang) * sp;
    m.len = 0.24 + Math.random() * 0.30;
    m.ttl = 0.8 + Math.random() * 0.6;
    m.life = 0;
  }

  var W = 1, H = 1, aspect = 1, proj = null;
  function resize() {
    var r = cvs.getBoundingClientRect();
    W = Math.max(1, Math.round(r.width));
    H = Math.max(1, Math.round(r.height));
    cvs.width = Math.round(W * DPR);
    cvs.height = Math.round(H * DPR);
    gl.viewport(0, 0, cvs.width, cvs.height);
    aspect = W / H;
    var f = 1 / Math.tan((55 * Math.PI / 180) / 2), n = 0.1, fa = 40;
    proj = new Float32Array([f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (fa + n) / (n - fa), -1, 0, 0, (2 * fa * n) / (n - fa), 0]);
    if (!rocks.length) initRocks();
    buildStars(MOBILE ? 900 : (LOW ? 760 : (W > 820 ? 1800 : 1200)));
  }

  var LIGHT = vn([0.42, 0.74, 0.52]);

  /* 黑洞参数与对 UI 暴露的控制口 */
  var BH_Y = 0.700;
  var holeI = 0, holeTarget = BH_IDLE, holeTimer = 0, idleI = BH_IDLE;
  function holePulse(v, backTo, ms) {
    holeTarget = v;
    clearTimeout(holeTimer);
    if (typeof backTo === 'number') holeTimer = setTimeout(function () { holeTarget = backTo; }, ms || 700);
  }
  window.__bh = {
    punch: function (v) { holePulse(typeof v === 'number' ? v : 2.1, idleI, 760); },
    set: function (v) { holeTarget = v; },
    idle: function (v) {
      var atIdle = holeTarget <= idleI + 0.01;
      idleI = v;
      if (atIdle) holeTarget = v;
    },
    idleFor: function (type) {
      var v = (type === 'report' ? BH_IDLE_REPORT : BH_IDLE);
      var atIdle = holeTarget <= idleI + 0.01;
      idleI = v;
      if (atIdle) holeTarget = v;
    },
    low: LOW
  };
  window.__BH_LOW = LOW;

  function rockModel(r) {
    var cx = Math.cos(r.rx), sx = Math.sin(r.rx);
    var cy = Math.cos(r.ry), sy = Math.sin(r.ry);
    var cz = Math.cos(r.rz), sz = Math.sin(r.rz);
    var m00 = cz * cy, m01 = cz * sy * sx - sz * cx, m02 = cz * sy * cx + sz * sx;
    var m10 = sz * cy, m11 = sz * sy * sx + cz * cx, m12 = sz * sy * cx - cz * sx;
    var m20 = -sy, m21 = cy * sx, m22 = cy * cx;
    var s = r.s;
    return {
      m4: new Float32Array([
        m00 * s, m10 * s, m20 * s, 0,
        m01 * s, m11 * s, m21 * s, 0,
        m02 * s, m12 * s, m22 * s, 0,
        r.x, r.y, r.z, 1
      ]),
      m3: new Float32Array([m00, m10, m20, m01, m11, m21, m02, m12, m22])
    };
  }

  var t0 = 0, hidden = false, last = 0, started = false;

  var sheetEl = document.getElementById('testerSheet');
  function drawFrame(now) {
    requestAnimationFrame(drawFrame);
    if (hidden) return;
    /* 只有低端机在 UI 转场期间把背景降到 ~30fps；中高端保持 60fps，避免切视图时背景发卡 */
    if (started && window.__fxBusy && LOW) {
      if (now - (drawFrame._sk || 0) < 34) return;
      drawFrame._sk = now;
    }
    /* 名单浮层打开时冻结背景：全屏 backdrop-filter 叠加持续动画会掉帧 */
    if (sheetEl && sheetEl.classList.contains('show')) { last = now; return; }
    if (!t0) { t0 = now; last = now; }
    var dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    var T = (now - t0) / 1000;

    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.CULL_FACE);

    /* 1. 星云底 */
    gl.disable(gl.BLEND);
    attribOff(3);
    gl.useProgram(pNeb);
    gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
    gl.enableVertexAttribArray(L.neb.aP);
    gl.vertexAttribPointer(L.neb.aP, 2, gl.FLOAT, false, 0, 0);
    gl.uniform2f(L.neb.uRes, W, H);
    gl.uniform1f(L.neb.uT, T);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    /* 2. 3D 陨石 */
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    attribOff(3);
    gl.useProgram(pRock);
    gl.uniformMatrix4fv(L.rock.uProj, false, proj);
    gl.uniform3f(L.rock.uLight, LIGHT[0], LIGHT[1], LIGHT[2]);
    for (var i = 0; i < rocks.length; i++) {
      var r = rocks[i];
      r.z += r.vz * dt;
      r.rx += r.spin[0] * dt;
      r.ry += r.spin[1] * dt;
      r.rz += r.spin[2] * dt;
      if (r.z > -1.3) spawnRock(r, false);
      var mm = rockModel(r);
      var fadeIn = Math.min(1, Math.max(0, (r.z + 11.5) / 2.5));
      var fadeOut = Math.min(1, Math.max(0, -(r.z + 1.3) / 1.6));
      gl.uniformMatrix4fv(L.rock.uModel, false, mm.m4);
      gl.uniformMatrix3fv(L.rock.uNM, false, mm.m3);
      gl.uniform3f(L.rock.uTint, r.tint[0], r.tint[1], r.tint[2]);
      gl.uniform1f(L.rock.uA, fadeIn * fadeOut * 0.9);
      gl.bindBuffer(gl.ARRAY_BUFFER, r.pb);
      gl.enableVertexAttribArray(L.rock.aP);
      gl.vertexAttribPointer(L.rock.aP, 3, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, r.nb);
      gl.enableVertexAttribArray(L.rock.aN);
      gl.vertexAttribPointer(L.rock.aN, 3, gl.FLOAT, false, 0, 0);
      gl.drawArrays(gl.TRIANGLES, 0, r.count);
    }

    /* 3. 星野 */
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
    attribOff(3);
    gl.useProgram(pStar);
    gl.bindBuffer(gl.ARRAY_BUFFER, starBuf);
    gl.enableVertexAttribArray(L.star.aP);
    gl.vertexAttribPointer(L.star.aP, 3, gl.FLOAT, false, 32, 0);
    gl.enableVertexAttribArray(L.star.aC);
    gl.vertexAttribPointer(L.star.aC, 3, gl.FLOAT, false, 32, 12);
    gl.enableVertexAttribArray(L.star.aM);
    gl.vertexAttribPointer(L.star.aM, 2, gl.FLOAT, false, 32, 24);
    gl.uniform1f(L.star.uT, T);
    gl.uniform1f(L.star.uDPR, DPR);
    gl.uniform1f(L.star.uSpeed, reduced ? 0.012 : 0.052);
    gl.uniform2f(L.star.uDrift, Math.sin(T * 0.07) * 0.03, Math.cos(T * 0.055) * 0.024);
    gl.drawArrays(gl.POINTS, 0, starN);

    /* 4. 流星：改用原来的 common.js + common.css 版本，这里的 WebGL 流星默认关闭 */
    if (SHOW_WEBGL_MET && !reduced) {
      attribOff(3);
      gl.useProgram(pMet);
      gl.uniform3f(L.met.uC, 0.86, 0.93, 1.0);
      for (var k = 0; k < MN; k++) {
        var m = mets[k], o = k * 12, ao = k * 6;
        var alive = m.life >= 0;
        if (alive) {
          m.life += dt;
          if (m.life > m.ttl) { alive = false; m.life = -1; m.wait = 4 + Math.random() * 7; }
        } else {
          m.wait -= dt;
          if (m.wait <= 0) { spawnMeteor(m); alive = true; }
        }
        if (!alive) {
          for (var z = 0; z < 6; z++) metAlp[ao + z] = 0;
          for (var z2 = 0; z2 < 12; z2++) metPos[o + z2] = 2;
          continue;
        }
        m.x += m.vx * dt;
        m.y += m.vy * dt;
        var fade = Math.sin(Math.PI * Math.min(1, m.life / m.ttl));
        var sp = Math.sqrt(m.vx * m.vx + m.vy * m.vy) || 1;
        var dx = m.vx / sp, dy = m.vy / sp;
        var hx = m.x, hy = m.y, tx = m.x - dx * m.len, ty = m.y - dy * m.len;
        var wx = -dy * 0.0045, wy = dx * 0.0045;
        metPos[o] = hx + wx; metPos[o + 1] = hy + wy;
        metPos[o + 2] = hx - wx; metPos[o + 3] = hy - wy;
        metPos[o + 4] = tx - wx; metPos[o + 5] = ty - wy;
        metPos[o + 6] = hx + wx; metPos[o + 7] = hy + wy;
        metPos[o + 8] = tx - wx; metPos[o + 9] = ty - wy;
        metPos[o + 10] = tx + wx; metPos[o + 11] = ty + wy;
        metAlp[ao] = fade; metAlp[ao + 1] = fade; metAlp[ao + 2] = 0;
        metAlp[ao + 3] = fade; metAlp[ao + 4] = 0; metAlp[ao + 5] = 0;
      }
      gl.bindBuffer(gl.ARRAY_BUFFER, metBuf);
      gl.bufferData(gl.ARRAY_BUFFER, metPos, gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(L.met.aP);
      gl.vertexAttribPointer(L.met.aP, 2, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, metAlphaBuf);
      gl.bufferData(gl.ARRAY_BUFFER, metAlp, gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(L.met.aA);
      gl.vertexAttribPointer(L.met.aA, 1, gl.FLOAT, false, 0, 0);
      gl.drawArrays(gl.TRIANGLES, 0, MN * 6);
    }

    /* 5. 黑洞 */
    holeI += (holeTarget - holeI) * Math.min(1, dt * 4.5);
    if (holeI > 0.015) {
      attribOff(3);
      gl.useProgram(pBH);
      var rp = Math.max(32, Math.min(W, H) * BH_R);
      gl.uniform2f(L.bh.uC, 0, 1 - BH_Y * 2);
      gl.uniform2f(L.bh.uHalf, 13.2 * rp / W, 13.2 * rp / H);
      gl.uniform1f(L.bh.uT, T);
      gl.uniform1f(L.bh.uI, holeI);
      gl.uniform1f(L.bh.uIA, holeI > 0.0001 ? Math.min(1, holeI * 1.5) : 0);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.bindBuffer(gl.ARRAY_BUFFER, unitQuad);
      gl.enableVertexAttribArray(L.bh.aP);
      gl.vertexAttribPointer(L.bh.aP, 2, gl.FLOAT, false, 0, 0);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    }

    if (!started) {
      started = true;
      document.body.classList.add('gl-on');
    }
  }

  document.addEventListener('visibilitychange', function () {
    hidden = document.hidden;
    if (!hidden) last = 0;
  });

  var rt = 0;
  window.addEventListener('resize', function () {
    clearTimeout(rt);
    rt = setTimeout(resize, 200);
  });

  resize();
  requestAnimationFrame(drawFrame);
})();
