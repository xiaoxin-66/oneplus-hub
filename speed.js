/* 满天星 · 手机加速层：只做 GPU 合成与重绘削减，不改任何视觉 */
(function () {
  if (window.__SPEED_ON) return;
  window.__SPEED_ON = true;

  var CSS = [
    'html{touch-action:manipulation;-webkit-tap-highlight-color:transparent;}',
    '.card,.card-inner{transform:translateZ(0);backface-visibility:hidden;-webkit-backface-visibility:hidden;}',
    '.btn,.btn .icon{backface-visibility:hidden;-webkit-backface-visibility:hidden;}',
    '.sheet{backface-visibility:hidden;-webkit-backface-visibility:hidden;will-change:transform,opacity;}',
    '.sheet:not(.show){transform:translateY(103%);}',
    '.sheet.show{transform:translateY(0);}',
    '.sheet-mask{backface-visibility:hidden;-webkit-backface-visibility:hidden;will-change:opacity;}',
    '.t-node{transform:translateZ(0);backface-visibility:hidden;-webkit-backface-visibility:hidden;contain:layout style;}',
    '.t-name{backface-visibility:hidden;-webkit-backface-visibility:hidden;}',
    '.planet,#planet3d,.station-slot,#station3d,#starFx{transform:translateZ(0);backface-visibility:hidden;-webkit-backface-visibility:hidden;}',
    '.sheet-field,.nb-list,.sheet,.card-inner{overscroll-behavior:contain;}',
    '.sheet-field,.nb-list{-webkit-overflow-scrolling:touch;}',
    '.nb-row,.nb-sec,.sheet-head,.sheet-foot{contain:layout style;}',
    'html.ui-busy .card *,html.ui-busy .card-inner *,html.ui-busy .planet,html.ui-busy .station-slot,html.ui-busy .bh-disk{animation-play-state:running !important;}'
  ].join('');

  var st = document.createElement('style');
  st.id = 'speedStyle';
  st.textContent = CSS;

  function addStyle() {
    if (document.getElementById('speedStyle')) return;
    (document.head || document.documentElement).appendChild(st);
  }
  addStyle();
  document.addEventListener('DOMContentLoaded', addStyle);

  window.__speed = {
    busy: function () { return false; },
    refresh: function () {}
  };
})();
