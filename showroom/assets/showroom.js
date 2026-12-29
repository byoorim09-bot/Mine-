/* =========================================================================
   영앤클래식 3D 쇼룸  ·  외관(거리) + 부티크 내부 5구역
   · 마인이 만든 뉴욕데이앤나이트 3D 쇼룸 v2(2026-12-15)의 화면·조작·구역 구조를
     가져와, 영앤클래식 부티크(아이보리·네이비·골드)에 맞게 다시 지었습니다.
   · 상품·코디·가격·제휴 링크는 ../index.html 의 실제 데이터(assets/catalog.js)만 씁니다.
   · 벽·바닥·간판 등 소품 재질은 코드(캔버스)로 그리고, 옷 사진만 실제 이미지를 씁니다.
   ========================================================================= */
(function () {
  'use strict';

  var T = window.THREE;
  var doc = document;
  var YC = window.YC || { items: {}, looks: {} };
  /* 공식 브랜드관 — 네이버 브랜드 커넥트 공식 브랜드 스토어 4곳 · 대표 상품 11개 (assets/brandhall.js) */
  var HALL = window.YC_BRAND_HALL || [];
  var BRAND_NOTE = window.YC_BRAND_NOTE || '이 페이지의 쇼핑 링크는 네이버 브랜드 커넥트 활동의 일환으로, 구매 시 수수료를 받을 수 있습니다.';
  var BRAND_SHORT = { spao: '스파오', sakpiens: '삭피엔스', decathlon: '데카트론', fittingnam: '피팅남' };
  /* 브랜드 명패·행거 카드에 쓰는 짧은 소개 (내부 수수료율은 방문자에게 노출하지 않습니다) */
  var BRAND_TAG = { spao: '베이직 캐주얼', sakpiens: '무압박 양말·소품', decathlon: '스포츠·방한 이너', fittingnam: '밴딩·빅사이즈 팬츠' };
  var bootEl = doc.getElementById('boot');
  var noglEl = doc.getElementById('nogl');
  var canvas = doc.getElementById('c');

  function fail() {
    if (bootEl) bootEl.style.display = 'none';
    if (noglEl) noglEl.style.display = 'grid';
  }
  if (!T) { fail(); return; }

  var LINK = { home: '../' };
  var MOB = (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) || window.innerWidth < 820;
  var W = window.innerWidth, H = window.innerHeight;
  var dirty = true;
  function markDirty() { dirty = true; }

  /* =====================================================================
     배경음악(BGM) — 잔잔한 부티크 라운지 재즈 피아노 (assets/bgm.mp3, 로컬)
     · 브라우저 자동재생 정책상 첫 사용자 제스처(입장 클릭·터치) 때부터 재생
     · 기본 볼륨 0.27로 은은하게 루프 · 상단 바 버튼으로 언제든 켜기/끄기(상태 기억)
     ===================================================================== */
  var bgmEl = doc.getElementById('bgm');
  var bgmBtn = doc.getElementById('bgmBtn');
  var BGM_VOL = 0.27;
  var bgmWanted = true, bgmPlaying = false, bgmPausedByHide = false;
  try { if (window.localStorage && localStorage.getItem('yc_bgm') === '0') bgmWanted = false; } catch (e) { }
  function syncBgmBtn() {
    if (!bgmBtn) return;
    var on = bgmWanted;
    bgmBtn.classList.toggle('on', on);
    bgmBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
    bgmBtn.setAttribute('aria-label', on ? '배경음악 끄기' : '배경음악 켜기');
    bgmBtn.title = on ? '배경음악 끄기' : '배경음악 켜기';
  }
  function bgmApply() {
    syncBgmBtn();
    if (!bgmEl) return;
    if (bgmWanted) {
      try {
        bgmEl.volume = BGM_VOL;
        var p = bgmEl.play();
        if (p && p.then) p.then(function () { bgmPlaying = true; syncBgmBtn(); }).catch(function () { bgmPlaying = false; });
        else bgmPlaying = true;
      } catch (e) { }
    } else {
      try { bgmEl.pause(); } catch (e) { }
      bgmPlaying = false;
    }
  }
  function bgmKick() { if (bgmEl && bgmWanted && !bgmPlaying) bgmApply(); }
  if (bgmEl) {
    try { bgmEl.load(); } catch (e) { }
    document.addEventListener('pointerdown', bgmKick, { passive: true });
    document.addEventListener('touchstart', bgmKick, { passive: true });
    document.addEventListener('keydown', bgmKick);
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) {
        if (bgmPlaying) { try { bgmEl.pause(); } catch (e) { } bgmPausedByHide = true; }
      } else if (bgmPausedByHide) {
        bgmPausedByHide = false;
        if (bgmWanted) bgmApply();
      }
    });
  }
  if (bgmBtn) bgmBtn.addEventListener('click', function (e) {
    if (e && e.stopPropagation) e.stopPropagation();
    bgmWanted = !bgmWanted;
    bgmPausedByHide = false;
    try { if (window.localStorage) localStorage.setItem('yc_bgm', bgmWanted ? '1' : '0'); } catch (e2) { }
    bgmPlaying = false;
    bgmApply();
  });
  syncBgmBtn();

  var renderer;
  try {
    renderer = new T.WebGLRenderer({ canvas: canvas, antialias: !MOB, powerPreference: 'high-performance' });
  } catch (e) { fail(); return; }
  if (!renderer || !renderer.getContext()) { fail(); return; }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, MOB ? 1.5 : 2));
  renderer.setSize(W, H, false);
  if ('outputColorSpace' in renderer) renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.04;
  renderer.shadowMap.enabled = !MOB;
  renderer.shadowMap.type = T.PCFSoftShadowMap;

  var camera = new T.PerspectiveCamera(62, W / H, 0.05, 180);
  camera.fov = (W / H < 1) ? 70 : 60;
  camera.updateProjectionMatrix();
  camera.rotation.order = 'YXZ';

  /* 환경 반사 — 금속(황동·골드)과 대리석이 검게 죽지 않도록 */
  var envRT = null;
  try {
    var envCv = cvs(1024, 512), eg = envCv.getContext('2d');
    var egrd = eg.createLinearGradient(0, 0, 0, 512);
    egrd.addColorStop(0, '#FFFDF8');
    egrd.addColorStop(0.42, '#F4ECE0');
    egrd.addColorStop(0.58, '#DED2BE');
    egrd.addColorStop(1, '#B4A791');
    eg.fillStyle = egrd; eg.fillRect(0, 0, 1024, 512);
    var blobs = [[210, 120, 190, 130], [700, 100, 160, 100], [980, 190, 210, 120]];
    for (var bi = 0; bi < blobs.length; bi++) {
      var b0 = blobs[bi];
      var rg = eg.createRadialGradient(b0[0], b0[1], 6, b0[0], b0[1], b0[2]);
      rg.addColorStop(0, 'rgba(255,255,255,.95)');
      rg.addColorStop(0.5, 'rgba(255,250,238,.35)');
      rg.addColorStop(1, 'rgba(255,250,238,0)');
      eg.fillStyle = rg;
      eg.beginPath(); eg.ellipse(b0[0], b0[1], b0[2], b0[3] * 0.55, 0, 0, Math.PI * 2); eg.fill();
    }
    /* 바닥 반사（어두운 띠） */
    eg.fillStyle = 'rgba(120,106,86,.35)';
    eg.fillRect(0, 430, 1024, 82);
    var envTex = new T.CanvasTexture(envCv);
    if ('colorSpace' in envTex) envTex.colorSpace = T.SRGBColorSpace;
    if (T.EquirectangularReflectionMapping) envTex.mapping = T.EquirectangularReflectionMapping;
    var pmrem = new T.PMREMGenerator(renderer);
    if (pmrem.compileEquirectangularShader) pmrem.compileEquirectangularShader();
    envRT = pmrem.fromEquirectangular(envTex).texture;
    envTex.dispose();
    if (pmrem.dispose) pmrem.dispose();
  } catch (e) { envRT = null; }

  /* =====================================================================
     캔버스 텍스처
     ===================================================================== */
  function cvs(w, h) { var c = doc.createElement('canvas'); c.width = w; c.height = h; return c; }
  function rnd(s) { var x = Math.sin(s * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
  function tex(c, rx, ry) {
    var t = new T.CanvasTexture(c);
    if ('colorSpace' in t) t.colorSpace = T.SRGBColorSpace;
    if (rx) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx, ry || 1); }
    t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    return t;
  }
  function spaced(g, txt, cx, cy, gap) {
    var chars = String(txt).split('');
    var widths = chars.map(function (ch) { return g.measureText(ch).width; });
    var total = widths.reduce(function (a, b) { return a + b; }, 0) + gap * (chars.length - 1);
    var x = cx - total / 2;
    g.textAlign = 'left';
    for (var i = 0; i < chars.length; i++) { g.fillText(chars[i], x, cy); x += widths[i] + gap; }
  }

  /* ---------- 대리석 바닥 (아이보리 · 옅은 회갈색 결) ---------- */
  function marbleCanvas() {
    var S = 512, c = cvs(S, S), g = c.getContext('2d');
    g.fillStyle = '#F5F0E7'; g.fillRect(0, 0, S, S);
    for (var i = 0; i < 90; i++) {
      var x = rnd(i * 3.1) * S, y = rnd(i * 5.7) * S, r = 30 + rnd(i * 2.3) * 90;
      var gr = g.createRadialGradient(x, y, 1, x, y, r);
      gr.addColorStop(0, 'rgba(226,218,204,' + (0.16 + rnd(i) * 0.22).toFixed(2) + ')');
      gr.addColorStop(1, 'rgba(240,235,226,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
    }
    /* 결(vein) */
    for (var v = 0; v < 30; v++) {
      g.strokeStyle = 'rgba(158,148,132,' + (0.06 + rnd(v * 7.7) * 0.14).toFixed(3) + ')';
      g.lineWidth = 0.6 + rnd(v * 3.3) * 1.6;
      var sx = rnd(v * 11.3) * S, sy = -10;
      g.beginPath(); g.moveTo(sx, sy);
      var px = sx, py = sy;
      for (var k = 0; k < 6; k++) {
        var nx = px + (rnd(v + k * 2.7) - 0.5) * 90;
        var ny = py + 40 + rnd(v + k * 5.1) * 60;
        g.quadraticCurveTo(px + (rnd(v + k) - 0.5) * 40, (py + ny) / 2, nx, ny);
        px = nx; py = ny;
      }
      g.stroke();
    }
    /* 타일 이음매 2m 격자 (텍스처 = 2×2 타일) */
    g.strokeStyle = 'rgba(176,164,146,.34)'; g.lineWidth = 2.4;
    g.beginPath();
    g.moveTo(S / 2, 0); g.lineTo(S / 2, S);
    g.moveTo(0, S / 2); g.lineTo(S, S / 2);
    g.stroke();
    g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 1;
    g.beginPath();
    g.moveTo(S / 2 + 2, 0); g.lineTo(S / 2 + 2, S);
    g.moveTo(0, S / 2 + 2); g.lineTo(S, S / 2 + 2);
    g.stroke();
    return c;
  }

  /* ---------- 아이보리 벽 (미세한 회벽 질감) ---------- */
  function plasterCanvas(base) {
    var S = 256, c = cvs(S, S), g = c.getContext('2d');
    g.fillStyle = base || '#FAF8F5'; g.fillRect(0, 0, S, S);
    for (var i = 0; i < 4200; i++) {
      var l = rnd(i * 1.7);
      g.fillStyle = l > 0.5 ? 'rgba(255,255,255,.20)' : 'rgba(196,186,170,.14)';
      g.fillRect(rnd(i * 3.1) * S, rnd(i * 7.3) * S, 1.6, 1.6);
    }
    return c;
  }

  /* ---------- 네이비 벽 (아우터 존) ---------- */
  function navyCanvas() {
    var S = 256, c = cvs(S, S), g = c.getContext('2d');
    var gr = g.createLinearGradient(0, 0, 0, S);
    gr.addColorStop(0, '#22304F'); gr.addColorStop(0.6, '#1E2A4A'); gr.addColorStop(1, '#18223C');
    g.fillStyle = gr; g.fillRect(0, 0, S, S);
    for (var i = 0; i < 2600; i++) {
      g.fillStyle = 'rgba(255,255,255,' + (0.012 + rnd(i) * 0.03).toFixed(3) + ')';
      g.fillRect(rnd(i * 2.3) * S, rnd(i * 5.1) * S, 1.4, 1.4);
    }
    return c;
  }

  /* ---------- 월넛 (카운터 · 진열대) ---------- */
  function walnutCanvas() {
    var S = 512, c = cvs(S, S), g = c.getContext('2d');
    g.fillStyle = '#4A3324'; g.fillRect(0, 0, S, S);
    for (var i = 0; i < 140; i++) {
      g.strokeStyle = 'rgba(' + (30 + Math.round(rnd(i) * 40)) + ',' + (20 + Math.round(rnd(i * 3) * 26)) + ',14,' + (0.10 + rnd(i * 7) * 0.22).toFixed(2) + ')';
      g.lineWidth = 0.7 + rnd(i * 5) * 2.2;
      var y = rnd(i * 2.7) * S;
      g.beginPath(); g.moveTo(0, y);
      for (var x = 0; x <= S; x += 24) g.lineTo(x, y + Math.sin(x / 60 + i) * (1.4 + rnd(i) * 2.2));
      g.stroke();
    }
    var sh = g.createLinearGradient(0, 0, S, S);
    sh.addColorStop(0, 'rgba(255,225,190,.10)');
    sh.addColorStop(0.5, 'rgba(255,255,255,0)');
    sh.addColorStop(1, 'rgba(255,225,190,.06)');
    g.fillStyle = sh; g.fillRect(0, 0, S, S);
    return c;
  }

  /* ---------- 헤링본 목재 (일부 바닥 · 진열장 안) ---------- */
  function herringCanvas() {
    var S = 512, c = cvs(S, S), g = c.getContext('2d');
    g.fillStyle = '#8A6A48'; g.fillRect(0, 0, S, S);
    var w = 34, h = 118;
    for (var row = -2; row < 14; row++) {
      for (var col = -2; col < 14; col++) {
        var x = col * w * 2 + (row % 2 ? w : 0);
        var y = row * h * 0.5;
        var l = 118 + Math.round(rnd(row * 7.1 + col * 3.3) * 34);
        g.save();
        g.translate(x, y);
        g.rotate((col + row) % 2 ? 0.62 : -0.62);
        g.fillStyle = 'rgb(' + l + ',' + Math.round(l * 0.76) + ',' + Math.round(l * 0.55) + ')';
        g.fillRect(0, 0, w - 2, h - 2);
        g.fillStyle = 'rgba(255,235,210,.10)';
        g.fillRect(0, 0, w - 2, 3);
        g.restore();
      }
    }
    return c;
  }

  /* ---------- 보도 블록 ---------- */
  function stoneCanvas() {
    var S = 512, c = cvs(S, S), g = c.getContext('2d');
    g.fillStyle = '#C9C3B8'; g.fillRect(0, 0, S, S);
    var n = 4, s = S / n;
    for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) {
      var t = 202 + Math.round(rnd(x * 7 + y * 3) * 26);
      g.fillStyle = 'rgb(' + t + ',' + (t - 4) + ',' + (t - 12) + ')';
      g.fillRect(x * s + 3, y * s + 3, s - 6, s - 6);
      g.fillStyle = 'rgba(255,255,255,.22)';
      g.fillRect(x * s + 5, y * s + 5, s - 10, 2);
    }
    return c;
  }

  function asphaltCanvas() {
    var S = 512, c = cvs(S, S), g = c.getContext('2d');
    g.fillStyle = '#4A4A48'; g.fillRect(0, 0, S, S);
    for (var i = 0; i < 12000; i++) {
      var l = 52 + Math.round(rnd(i) * 52);
      g.fillStyle = 'rgba(' + l + ',' + l + ',' + (l + 2) + ',' + (0.05 + rnd(i * 3) * 0.14).toFixed(2) + ')';
      g.fillRect(rnd(i * 7) * S, rnd(i * 11) * S, 1.4, 1.4);
    }
    return c;
  }

  /* ---------- 하늘 (겨울 오후) ---------- */
  function skyCanvas() {
    var Wc = 32, Hc = 320, c = cvs(Wc, Hc), g = c.getContext('2d');
    var gr = g.createLinearGradient(0, 0, 0, Hc);
    gr.addColorStop(0, '#8FA9C6');
    gr.addColorStop(0.34, '#B7C8D8');
    gr.addColorStop(0.62, '#DCDCD6');
    gr.addColorStop(0.82, '#EFDEC9');
    gr.addColorStop(1, '#D9C9B4');
    g.fillStyle = gr; g.fillRect(0, 0, Wc, Hc);
    for (var i = 0; i < 10; i++) {
      g.fillStyle = 'rgba(255,255,255,' + (0.05 + rnd(i) * 0.07).toFixed(3) + ')';
      g.beginPath();
      g.ellipse(rnd(i * 3) * Wc, 30 + rnd(i * 7) * 80, 8 + rnd(i) * 6, 1.6 + rnd(i * 2) * 2, 0, 0, Math.PI * 2);
      g.fill();
    }
    return c;
  }

  /* ---------- 건너편 거리 건물 ---------- */
  function cityCanvas() {
    var Wc = 1024, Hc = 320, c = cvs(Wc, Hc), g = c.getContext('2d');
    g.fillStyle = '#C9C7C1'; g.fillRect(0, 0, Wc, Hc);
    var x = -20, i = 0;
    while (x < Wc + 40) {
      var w = 70 + rnd(i * 5.1) * 110;
      var h = 110 + rnd(i * 2.7) * 190;
      var top = Hc - h;
      var tone = 176 + Math.round(rnd(i * 3.3) * 38);
      g.fillStyle = 'rgb(' + tone + ',' + (tone - 4) + ',' + (tone - 12) + ')';
      g.fillRect(x, top, w, h);
      g.fillStyle = 'rgba(255,255,255,.14)'; g.fillRect(x, top, w, 4);
      for (var wy = top + 14; wy < Hc - 16; wy += 22) {
        for (var wx = x + 9; wx < x + w - 10; wx += 17) {
          g.fillStyle = 'rgba(70,80,96,' + (0.16 + rnd(wx + wy) * 0.22).toFixed(2) + ')';
          g.fillRect(wx, wy, 8, 12);
        }
      }
      x += w + 8; i++;
    }
    g.fillStyle = 'rgba(228,226,220,.55)'; g.fillRect(0, Hc - 74, Wc, 74);
    return c;
  }

  /* ---------- 부티크 간판 (네이비 + 금색 세리프) ---------- */
  function signCanvas() {
    var Wc = 2400, Hc = 200, c = cvs(Wc, Hc), g = c.getContext('2d');
    var gr = g.createLinearGradient(0, 0, 0, Hc);
    gr.addColorStop(0, '#1A2440'); gr.addColorStop(0.55, '#16203A'); gr.addColorStop(1, '#1E2A4A');
    g.fillStyle = gr; g.fillRect(0, 0, Wc, Hc);
    for (var i = 0; i < 40; i++) {
      g.fillStyle = 'rgba(255,255,255,' + (0.008 + rnd(i) * 0.014).toFixed(3) + ')';
      g.fillRect(0, rnd(i * 3) * Hc, Wc, 1);
    }
    /* 금색 테두리 */
    g.strokeStyle = 'rgba(216,183,138,.85)'; g.lineWidth = 3;
    g.strokeRect(11, 11, Wc - 22, Hc - 22);
    g.strokeStyle = 'rgba(216,183,138,.36)'; g.lineWidth = 1.2;
    g.strokeRect(20, 20, Wc - 40, Hc - 40);
    g.textBaseline = 'middle';
    g.fillStyle = '#E7C98F';
    g.font = '600 108px "Cormorant Garamond", Georgia, serif';
    spaced(g, 'YOUNG & CLASSIC', Wc / 2, Hc * 0.44, 26);
    g.fillStyle = 'rgba(216,183,138,.92)';
    g.font = '500 28px "Cormorant Garamond", Georgia, serif';
    spaced(g, '3D SHOWROOM', Wc / 2, Hc * 0.76, 30);
    /* 작은 다이아몬드 */
    function dia(cx, cy, r) {
      g.beginPath(); g.moveTo(cx, cy - r); g.lineTo(cx + r, cy); g.lineTo(cx, cy + r); g.lineTo(cx - r, cy); g.closePath(); g.fill();
    }
    g.fillStyle = 'rgba(216,183,138,.75)';
    dia(Wc / 2 - 560, Hc * 0.76, 5); dia(Wc / 2 + 560, Hc * 0.76, 5);
    return c;
  }

  /* ---------- 네이비 벽 브랜드 레터링 ---------- */
  function brandWallCanvas() {
    var Wc = 1600, Hc = 300, c = cvs(Wc, Hc), g = c.getContext('2d');
    g.clearRect(0, 0, Wc, Hc);
    g.textBaseline = 'middle';
    g.fillStyle = 'rgba(231,201,143,.96)';
    g.font = '600 108px "Cormorant Garamond", Georgia, serif';
    spaced(g, 'YOUNG & CLASSIC', Wc / 2, Hc * 0.42, 10);
    g.fillStyle = 'rgba(240,232,214,.86)';
    g.font = '500 40px "Noto Serif KR", Georgia, serif';
    g.textAlign = 'center';
    g.fillText('중년의 격을 아는 옷', Wc / 2, Hc * 0.72);
    g.strokeStyle = 'rgba(216,183,138,.55)'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(Wc * 0.32, Hc * 0.57); g.lineTo(Wc * 0.68, Hc * 0.57); g.stroke();
    return c;
  }

  /* ---------- 공식 브랜드관 부스 간판 (네이버 브랜드 커넥트) ---------- */
  function brandBoothSignCanvas() {
    var Wc = 1600, Hc = 260, c = cvs(Wc, Hc), g = c.getContext('2d');
    var gr = g.createLinearGradient(0, 0, 0, Hc);
    gr.addColorStop(0, '#1A2440'); gr.addColorStop(0.55, '#16203A'); gr.addColorStop(1, '#1E2A4A');
    g.fillStyle = gr; g.fillRect(0, 0, Wc, Hc);
    g.strokeStyle = 'rgba(216,183,138,.85)'; g.lineWidth = 4; g.strokeRect(10, 10, Wc - 20, Hc - 20);
    g.strokeStyle = 'rgba(216,183,138,.35)'; g.lineWidth = 1.5; g.strokeRect(20, 20, Wc - 40, Hc - 40);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#E7C98F';
    g.font = '600 84px "Cormorant Garamond", Georgia, serif';
    spaced(g, 'OFFICIAL BRAND HALL', Wc / 2, Hc * 0.40, 14);
    g.fillStyle = 'rgba(246,238,222,.95)';
    g.font = '600 42px "Noto Serif KR", Georgia, serif';
    g.fillText('공식 브랜드관 · 네이버 브랜드 커넥트', Wc / 2, Hc * 0.73);
    return c;
  }

  /* ---------- 공식 브랜드관 부스 — 브랜드 명패 ---------- */
  function brandPlateCanvas(name, sub) {
    var Wc = 640, Hc = 160, c = cvs(Wc, Hc), g = c.getContext('2d');
    g.fillStyle = '#16203A'; g.fillRect(0, 0, Wc, Hc);
    g.strokeStyle = 'rgba(216,183,138,.78)'; g.lineWidth = 4; g.strokeRect(7, 7, Wc - 14, Hc - 14);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#EFDDB8';
    var len = String(name || '').length;
    var fs = len > 11 ? 42 : (len > 9 ? 46 : 54);
    g.font = '700 ' + fs + 'px "Noto Sans KR", sans-serif';
    g.fillText(String(name || 'OFFICIAL'), Wc / 2, Hc * 0.40);
    if (sub) {
      g.fillStyle = 'rgba(216,183,138,.95)';
      g.font = '600 30px "Noto Sans KR", sans-serif';
      g.fillText(String(sub), Wc / 2, Hc * 0.74);
    }
    return c;
  }

  /* ---------- 공식 브랜드관 부스 — 행거에 거는 브랜드 카드 ---------- */
  function brandHangCanvas(b) {
    var Wc = 384, Hc = 512, c = cvs(Wc, Hc), g = c.getContext('2d');
    g.fillStyle = '#FFFDF8'; g.fillRect(0, 0, Wc, Hc);
    g.strokeStyle = 'rgba(184,134,75,.78)'; g.lineWidth = 6; g.strokeRect(8, 8, Wc - 16, Hc - 16);
    g.fillStyle = '#F1E6D2'; g.fillRect(14, 14, Wc - 28, 92);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#B8864B';
    g.font = '700 28px "Noto Sans KR", sans-serif';
    g.fillText('OFFICIAL STORE', Wc / 2, 60);
    var short = BRAND_SHORT[b.id] || b.name;
    g.fillStyle = '#1E2A4A';
    g.font = '800 ' + (String(short).length > 4 ? 62 : 80) + 'px "Noto Serif KR", serif';
    g.fillText(short, Wc / 2, 232);
    g.fillStyle = '#B8864B';
    g.font = '700 30px "Noto Sans KR", sans-serif';
    g.fillText('대표 상품 ' + b.products.length + '개', Wc / 2, 330);
    g.fillStyle = '#5B6272';
    g.font = '600 26px "Noto Sans KR", sans-serif';
    g.fillText(BRAND_TAG[b.id] || '공식 브랜드 스토어', Wc / 2, 380);
    g.strokeStyle = 'rgba(184,134,75,.45)'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(80, 418); g.lineTo(Wc - 80, 418); g.stroke();
    g.fillStyle = '#1E2A4A';
    g.font = '600 22px "Cormorant Garamond", Georgia, serif';
    spaced(g, 'NAVER BRAND CONNECT', Wc / 2, 456, 3);
    return c;
  }

  /* ---------- 공식 브랜드관 부스 — 안내 콘솔 명패 ---------- */
  function brandKioskCanvas(stores, prods) {
    var Wc = 900, Hc = 180, c = cvs(Wc, Hc), g = c.getContext('2d');
    g.fillStyle = '#1A2440'; g.fillRect(0, 0, Wc, Hc);
    g.strokeStyle = 'rgba(216,183,138,.8)'; g.lineWidth = 4; g.strokeRect(7, 7, Wc - 14, Hc - 14);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#EFDDB8';
    g.font = '700 46px "Noto Sans KR", sans-serif';
    g.fillText('공식 브랜드관 · ' + stores + '개 스토어 ' + prods + '개 상품', Wc / 2, Hc * 0.40);
    g.fillStyle = 'rgba(216,183,138,.95)';
    g.font = '600 28px "Noto Sans KR", sans-serif';
    g.fillText('둘러보다 마음에 드는 상품을 눌러 제휴 링크로 이동하세요', Wc / 2, Hc * 0.72);
    return c;
  }

  /* ---------- 입간판 (외관) ---------- */
  function aFrameCanvas() {
    var Wc = 640, Hc = 840, c = cvs(Wc, Hc), g = c.getContext('2d');
    g.fillStyle = '#1E2A4A'; g.fillRect(0, 0, Wc, Hc);
    g.strokeStyle = 'rgba(216,183,138,.8)'; g.lineWidth = 4; g.strokeRect(18, 18, Wc - 36, Hc - 36);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#E7C98F';
    g.font = '600 54px "Cormorant Garamond", Georgia, serif';
    g.fillText('YOUNG &', Wc / 2, 200);
    g.fillText('CLASSIC', Wc / 2, 268);
    g.strokeStyle = 'rgba(216,183,138,.5)'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(Wc * 0.28, 322); g.lineTo(Wc * 0.72, 322); g.stroke();
    g.fillStyle = 'rgba(246,238,222,.95)';
    g.font = '500 62px "Noto Serif KR", serif';
    g.fillText('3D 쇼룸', Wc / 2, 430);
    g.font = '400 34px "Noto Sans KR", sans-serif';
    g.fillStyle = 'rgba(216,183,138,.95)';
    g.fillText('OPEN', Wc / 2, 516);
    g.font = '400 30px "Noto Sans KR", sans-serif';
    g.fillStyle = 'rgba(240,232,214,.8)';
    g.fillText('들어가서 걸어 보세요', Wc / 2, 620);
    g.fillStyle = 'rgba(216,183,138,.9)';
    g.beginPath(); g.moveTo(Wc / 2, 700); g.lineTo(Wc / 2 - 22, 668); g.lineTo(Wc / 2 + 22, 668); g.closePath(); g.fill();
    return c;
  }

  /* ---------- 상품 라벨 (진열대 명패) ---------- */
  function plateCanvas(text, sub) {
    var Wc = 512, Hc = 128, c = cvs(Wc, Hc), g = c.getContext('2d');
    g.fillStyle = '#1A2440'; g.fillRect(0, 0, Wc, Hc);
    g.strokeStyle = 'rgba(216,183,138,.7)'; g.lineWidth = 3; g.strokeRect(6, 6, Wc - 12, Hc - 12);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#EFDDB8';
    g.font = '600 40px "Noto Sans KR", sans-serif';
    g.fillText(String(text || 'YOUNG & CLASSIC'), Wc / 2, sub ? Hc * 0.40 : Hc * 0.52);
    if (sub) {
      g.fillStyle = 'rgba(216,183,138,.9)';
      g.font = '500 26px "Cormorant Garamond", Georgia, serif';
      g.fillText(String(sub), Wc / 2, Hc * 0.72);
    }
    return c;
  }

  /* ---------- 액자 매트 ---------- */  function matCanvas() {
    var S = 256, c = cvs(S, S), g = c.getContext('2d');
    g.fillStyle = '#FFFDF8'; g.fillRect(0, 0, S, S);
    g.strokeStyle = 'rgba(196,184,164,.55)'; g.lineWidth = 2;
    g.strokeRect(12, 12, S - 24, S - 24);
    g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 1;
    g.strokeRect(15, 15, S - 30, S - 30);
    return c;
  }

  /* ---------- 시즌 룩북 헤더판 ---------- */
  function lookbookHeaderCanvas() {
    var Wc = 1200, Hc = 500, c = cvs(Wc, Hc), g = c.getContext('2d');
    g.fillStyle = '#FAF8F5'; g.fillRect(0, 0, Wc, Hc);
    g.strokeStyle = 'rgba(184,134,75,.55)'; g.lineWidth = 3;
    g.strokeRect(16, 16, Wc - 32, Hc - 32);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#1E2A4A';
    g.font = '600 96px "Cormorant Garamond", Georgia, serif';
    spaced(g, 'WINTER LOOKBOOK', Wc / 2, Hc * 0.4, 8);
    g.fillStyle = '#B8864B';
    g.font = '500 52px "Noto Serif KR", Georgia, serif';
    g.fillText('2026 겨울 시즌 코디', Wc / 2, Hc * 0.64);
    g.strokeStyle = 'rgba(184,134,75,.45)'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(Wc * 0.3, Hc * 0.78); g.lineTo(Wc * 0.7, Hc * 0.78); g.stroke();
    return c;
  }

  /* ---------- 원단(울 · 니트) ---------- */
  function woolCanvas(base, contrast) {    var S = 128, c = cvs(S, S), g = c.getContext('2d');
    g.fillStyle = base; g.fillRect(0, 0, S, S);
    for (var i = 0; i < 2600; i++) {
      g.fillStyle = rnd(i) > 0.5 ? 'rgba(255,255,255,' + (0.04 + rnd(i * 3) * 0.08).toFixed(3) + ')'
        : 'rgba(0,0,0,' + (0.03 + rnd(i * 5) * 0.06).toFixed(3) + ')';
      g.fillRect(rnd(i * 2.1) * S, rnd(i * 6.3) * S, 1.5, 1.5);
    }
    if (contrast) {
      g.strokeStyle = contrast; g.lineWidth = 1;
      for (var x = 0; x < S; x += 6) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, S); g.stroke(); }
    }
    return c;
  }

  /* =====================================================================
     실제 상품 · 코디 사진 텍스처 (비동기)
     ===================================================================== */
  var TL = new T.TextureLoader();
  var matCache = {};
  function imgMat(path, fallbackColor) {
    var key = 'img:' + path;
    if (matCache[key]) return matCache[key];
    /* 사진은 조명을 받지 않는 MeshBasic + toneMapped:false — 매장 조명과 ACES 톤매핑에
       사진 색·톤(핑크·하늘·베이지·카멜·네이비)이 하얗게 씻기는 현상을 없앱니다. */
    var m = new T.MeshBasicMaterial({ color: fallbackColor || 0xE9E1D2, toneMapped: false });
    matCache[key] = m;
    TL.load('../' + path, function (t) {
      if ('colorSpace' in t) t.colorSpace = T.SRGBColorSpace;
      t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
      m.map = t; m.color.set(0xffffff); m.needsUpdate = true;
      markDirty();
    }, undefined, function () { /* 이미지가 없으면 매트 색으로 남습니다 */ });
    return m;
  }

  var TEX = {};
  var boothTex = [];
  function boothCanvasTex(make) {
    var t = tex(make(), 1, 1);
    boothTex.push({ t: t, make: make });
    return t;
  }
  TEX.marble = tex(marbleCanvas(), 5, 3.8);
  TEX.marbleSmall = tex(marbleCanvas(), 1, 1);
  TEX.plaster = tex(plasterCanvas(), 4, 2);
  TEX.navy = tex(navyCanvas(), 3, 1);
  TEX.walnut = tex(walnutCanvas(), 1, 1);
  TEX.walnutBig = tex(walnutCanvas(), 3, 1);
  TEX.herring = tex(herringCanvas(), 1, 1);
  TEX.stone = tex(stoneCanvas(), 9, 3);
  TEX.asphalt = tex(asphaltCanvas(), 10, 6);
  TEX.sky = tex(skyCanvas(), 1, 1);
  TEX.city = tex(cityCanvas(), 1, 1);
  TEX.sign = tex(signCanvas(), 1, 1);
  TEX.brandWall = tex(brandWallCanvas(), 1, 1);
  TEX.brandBooth = tex(brandBoothSignCanvas(), 1, 1);
  TEX.aFrame = tex(aFrameCanvas(), 1, 1);
  TEX.mat = tex(matCanvas(), 1, 1);
  TEX.woolCream = tex(woolCanvas('#EFE6D6'), 2, 2);
  TEX.woolNavy = tex(woolCanvas('#2A3450'), 2, 2);
  TEX.woolCamel = tex(woolCanvas('#C0A379'), 2, 2);
  /* 럭셔리 부티크 — 버건디 카펫 런웨이 · 초콜릿 울 · 크리스탈 */
  TEX.runwayBurg = tex(woolCanvas('#6B1E2C', 'rgba(190,120,120,.16)'), 3, 8);
  TEX.woolChoco = tex(woolCanvas('#4A3022'), 2, 2);
  TEX.woolBurg = tex(woolCanvas('#7A2438'), 2, 2);

  /* =====================================================================
     재질
     ===================================================================== */
  function std(p) { return new T.MeshStandardMaterial(p); }
  var M = {
    marble: std({ map: TEX.marble, roughness: 0.34, metalness: 0.04, color: 0xffffff }),
    marbleTop: std({ map: TEX.marbleSmall, roughness: 0.22, metalness: 0.05 }),
    plaster: std({ map: TEX.plaster, roughness: 0.94 }),
    plasterPlain: std({ color: 0xFBF8F3, roughness: 0.93 }),
    ivory: std({ color: 0xFDFBF6, roughness: 0.9 }),
    navy: std({ map: TEX.navy, roughness: 0.86, metalness: 0.04 }),
    navyPlain: std({ color: 0x1E2A4A, roughness: 0.8 }),
    navyDeep: std({ color: 0x16203A, roughness: 0.82 }),
    walnut: std({ map: TEX.walnut, roughness: 0.55, metalness: 0.05 }),
    walnutBig: std({ map: TEX.walnutBig, roughness: 0.55, metalness: 0.05 }),
    herring: std({ map: TEX.herring, roughness: 0.62, metalness: 0.04 }),
    gold: std({ color: 0xC79A50, roughness: 0.28, metalness: 0.9 }),
    goldSoft: std({ color: 0xD8B78A, roughness: 0.4, metalness: 0.72 }),
    brass: std({ color: 0xB98F4E, roughness: 0.34, metalness: 0.88 }),
    chrome: std({ color: 0xD9DDE2, roughness: 0.16, metalness: 0.96 }),
    steel: std({ color: 0xC8CCD2, roughness: 0.3, metalness: 0.86 }),
    glass: std({ color: 0xDDE8EC, roughness: 0.04, metalness: 0.02, transparent: true, opacity: 0.13, side: T.DoubleSide }),
    glassCase: std({ color: 0xE4EEF2, roughness: 0.05, metalness: 0.03, transparent: true, opacity: 0.16, side: T.DoubleSide }),
    glassDark: std({ color: 0x9FB0B8, roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.24, side: T.DoubleSide }),
    mirror: std({ color: 0xC8D2DA, roughness: 0.06, metalness: 0.92 }),
    velvetNavy: std({ color: 0x2B3A5E, roughness: 0.92 }),
    velvetCream: std({ color: 0xE9DFCC, roughness: 0.94 }),
    woolCream: std({ map: TEX.woolCream, roughness: 0.95 }),
    woolNavy: std({ map: TEX.woolNavy, roughness: 0.95 }),
    woolCamel: std({ map: TEX.woolCamel, roughness: 0.95 }),
    runwayBurg: std({ map: TEX.runwayBurg, roughness: 0.96 }),
    woolChoco: std({ map: TEX.woolChoco, roughness: 0.95 }),
    woolBurg: std({ map: TEX.woolBurg, roughness: 0.95 }),
    velvetBurg: std({ color: 0x5E1A28, roughness: 0.94 }),
    archNavy: std({ color: 0x1B2745, roughness: 0.78, metalness: 0.06 }),
    archInner: std({ color: 0xF7E9D0, emissive: 0xFFE9C2, emissiveIntensity: 0.55, roughness: 0.8 }),
    crystal: std({ color: 0xFFF8EC, emissive: 0xFFF1D8, emissiveIntensity: 1.1, roughness: 0.22, transparent: true, opacity: 0.9 }),
    chocoPlain: std({ color: 0x4A3022, roughness: 0.95 }),
    card: std({ color: 0xFFFDF8, roughness: 0.82 }),
    /* 진열 사진 카드의 크림 매트 · 얇은 샴페인 골드 헤어라인 */
    cardMat: std({ color: 0xF1E7D6, roughness: 0.92, metalness: 0.0 }),
    goldHair: new T.MeshBasicMaterial({ color: 0xD8B78A, toneMapped: false }),
    cardEdge: std({ color: 0xE7DCC8, roughness: 0.7 }),
    mat: std({ map: TEX.mat, roughness: 0.85 }),
    signBoard: std({ map: TEX.sign, roughness: 0.45, emissive: 0xffffff, emissiveIntensity: 0.85, emissiveMap: TEX.sign }),
    brandWall: std({ map: TEX.brandWall, transparent: true, roughness: 0.7, emissive: 0xffffff, emissiveIntensity: 0.5, emissiveMap: TEX.brandWall, depthWrite: false }),
    brandBooth: std({ map: TEX.brandBooth, roughness: 0.45, emissive: 0xffffff, emissiveIntensity: 0.72, emissiveMap: TEX.brandBooth }),
    aFrame: std({ map: TEX.aFrame, roughness: 0.6, emissive: 0xffffff, emissiveIntensity: 0.16, emissiveMap: TEX.aFrame }),
    lampWarm: std({ color: 0xFFF6E6, emissive: 0xFFE7C0, emissiveIntensity: 2.1, roughness: 0.5 }),
    lampSoft: std({ color: 0xFFFAF0, emissive: 0xFFF2DC, emissiveIntensity: 1.5, roughness: 0.6 }),
    nicheBack: std({ color: 0xFFF4E2, emissive: 0xFFEFD6, emissiveIntensity: 1.05, roughness: 0.8 }),
    stone: std({ map: TEX.stone, roughness: 0.9 }),
    asphalt: std({ map: TEX.asphalt, roughness: 0.94 }),
    city: std({ map: TEX.city, roughness: 0.95 }),
    concrete: std({ color: 0xB9B4A9, roughness: 0.92 }),
    bark: std({ color: 0x6B5B4A, roughness: 0.95 }),
    leaf: std({ color: 0x4E6B46, roughness: 0.9 }),
    leaf2: std({ color: 0x63805A, roughness: 0.9 }),
    pot: std({ color: 0xF2EEE6, roughness: 0.72 }),
    potStone: std({ color: 0xD9D3C6, roughness: 0.85 }),
    soil: std({ color: 0x3B3327, roughness: 1 }),
    paper: std({ color: 0xF6F1E6, roughness: 0.95 }),
    black: std({ color: 0x22242A, roughness: 0.5, metalness: 0.3 }),
    white: std({ color: 0xFCFAF6, roughness: 0.82 }),
    screenGlow: new T.MeshBasicMaterial({ color: 0xFFF3DF, transparent: true, opacity: 0.42 })
  };

  /* =====================================================================
     실물 CC0 3D 의류 모델 (showroom/models/*.glb)
     · Mint.gg 무료 3D 모델 라이브러리(CC0 1.0, 출처 표기 불필요·상업적 이용 가능)의
       실제 코트·재킷·니트·셔츠·팬츠·스커트·신발·가방·머플러 GLB를 경량화해 로컬에 둡니다.
     · three.js GLTFLoader(assets/GLTFLoader.js, 로컬)로 불러오고, 코디·상품의
       대표 색상(카멜·초콜릿 브라운·네이비·블랙·버건디 등)에 맞춰 원단 텍스처의 명암을
       살린 채 색을 입힙니다(원래 색과 같으면 원본 텍스처 그대로).
     · 로딩은 필요한 모델만 비동기로 — 장면·뷰어가 멈추지 않고, 준비되면 markDirty().
     ===================================================================== */
  var GLB_BASE = 'models/';
  var GLB_MODELS = {
    /* cls: outer/top/bottom = 몸에 입힌 옷(wear: [아래끝, 위끝] m) · shoes = 신발 한 켤레 · prop = 선반 소품 */
    trench:         { f: 'trench.glb',        cls: 'outer',  wear: [0.20, 1.50], native: ['카멜', '베이지', '샴페인'] },
    coat:           { f: 'coat.glb',          cls: 'outer',  wear: [0.15, 1.50], native: ['블랙', '차콜'] },
    /* 하프 코트 — coat.glb 롱 오버코트에서 밑단을 허벅지 중간(wear 0.594m)에서 자른 파생 모델. 하의·신발이 보이도록 */
    'coat-half':    { f: 'coat-half.glb',     cls: 'outer',  wear: [0.594, 1.50], native: ['블랙', '차콜'] },
    'blazer-navy':  { f: 'blazer-navy.glb',   cls: 'outer',  wear: [0.77, 1.50], native: ['네이비'] },
    'blazer-women': { f: 'blazer-women.glb',  cls: 'outer',  wear: [0.78, 1.50], native: ['블랙'] },
    parka:          { f: 'parka.glb',         cls: 'outer',  wear: [0.62, 1.52], native: ['올리브'] },
    bomber:         { f: 'bomber.glb',        cls: 'outer',  wear: [0.74, 1.50], native: ['브라운'] },
    puffer:         { f: 'puffer.glb',        cls: 'outer',  wear: [0.74, 1.50], native: [] },
    cardigan:       { f: 'cardigan.glb',      cls: 'outer',  wear: [0.78, 1.50], native: ['그레이'] },
    denim:          { f: 'denim.glb',         cls: 'outer',  wear: [0.78, 1.50], native: ['인디고'] },
    varsity:        { f: 'varsity.glb',       cls: 'outer',  wear: [0.78, 1.50], native: [], ts: 0.74 },
    hoodie:         { f: 'hoodie.glb',        cls: 'top',    wear: [0.76, 1.50], native: [], ts: 0.82 },
    knit:           { f: 'knit.glb',          cls: 'top',    wear: [0.80, 1.50], native: ['오트밀', '크림', '아이보리'] },
    turtleneck:     { f: 'turtleneck.glb',    cls: 'top',    wear: [0.80, 1.51], native: ['블랙'] },
    shirt:          { f: 'shirt.glb',         cls: 'top',    wear: [0.82, 1.50], native: ['화이트', '아이보리'] },
    blouse:         { f: 'blouse.glb',        cls: 'top',    wear: [0.82, 1.50], native: ['화이트', '아이보리', '샴페인'] },
    trousers:       { f: 'trousers.glb',      cls: 'bottom', wear: [0.02, 1.06], native: ['블랙', '차콜'] },
    jeans:          { f: 'jeans.glb',         cls: 'bottom', wear: [0.02, 1.06], native: ['블랙'] },
    skirt:          { f: 'skirt.glb',         cls: 'bottom', wear: [0.08, 1.06], native: ['그레이'] },
    'ankle-boot':   { f: 'ankle-boot.glb',    cls: 'shoes',  len: 0.265, spread: 0.10,  native: ['블랙'] },
    loafer:         { f: 'loafer.glb',        cls: 'shoes',  len: 0.285, spread: 0.10,  native: ['브라운'] },
    /* 옥스퍼드·더비 — 원본 ORM 텍스처의 금속도(B≈0.24)가 환경 반사와 만나 은색 구두처럼 보여, 코드에서 금속도를 낮추고 무광/반광 블랙 가죽으로 보정 */
    oxford:         { f: 'oxford.glb',        cls: 'shoes',  len: 0.29,  spread: 0.10,  native: ['블랙'], mat: { metalness: 0.10, roughness: 0.92, envMapIntensity: 0.30, color: 0x6A6C70 } },
    pump:           { f: 'pump.glb',          cls: 'shoes',  len: 0.26,  spread: 0.085, native: ['블랙'] },
    sneaker:        { f: 'sneaker.glb',       cls: 'shoes',  len: 0.29,  spread: 0.10,  native: ['화이트'] },
    handbag:        { f: 'handbag.glb',       cls: 'prop',   prop: ['y', 0.30], native: ['블랙'] },
    messenger:      { f: 'messenger.glb',     cls: 'prop',   prop: ['x', 0.38], native: ['브라운'] },
    crossbody:      { f: 'crossbody.glb',     cls: 'prop',   prop: ['x', 0.28], native: ['블랙', '네이비'] },
    scarf:          { f: 'scarf.glb',         cls: 'prop',   prop: ['x', 0.50], native: ['로즈'] }
  };

  /* 상품(종류·성별·색) → GLB 모델 키. 없으면 null(사진으로 보여줌) */
  function glbKeyForItem(it) {
    if (!it || !it.k) return null;
    var k = it.k, c = it.c, g = it.g, col = it.col || '', n = it.n || '';
    if (c === 'outer') {
      /* 울·핸드메이드 코트는 벨트 없는 더블브레스트 롱 오버코트(coat.glb) — 벨티드 코트만 트렌치(벨트) 근사,
         하프 코트는 밑단을 자른 파생 모델(coat-half)로 길이를 맞춤 */
      if (k === 'coat') return /벨티드/.test(n) ? 'trench' : (/하프\s*코트/.test(n) ? 'coat-half' : 'coat');
      if (k === 'trench') return 'trench';
      if (k === 'padding') return 'puffer';
      if (k === 'cardigan') return 'cardigan';
      if (k === 'blazer') return g === 'f' ? 'blazer-women' : 'blazer-navy';
      if (k === 'varsity') return 'varsity';
      if (k === 'jacket') {
        if (/데님|트러커/.test(n)) return 'denim';
        if (/퀄팅|퀼팅/.test(n)) return 'puffer';
        /* 필드 재킷·에코퍼·무스탕은 맞는 모델이 없어 보머로 근사(사진 탭 기본) */
        return 'bomber';
      }
      if (k === 'trackjacket' || k === 'blouson' || k === 'bomber') return 'bomber';
      if (k === 'sweatshirt' || k === 'hoodie') return 'hoodie';
      return null;
    }
    if (c === 'top') {
      if (k === 'sweatshirt' || k === 'hoodie') return 'hoodie';
      if (k === 'knit') return 'knit';
      if (k === 'turtleneck') return 'turtleneck';
      if (k === 'blouse') return 'blouse';
      if (k === 'shirt' || k === 'polo' || k === 'tee') return 'shirt';
      return 'shirt';
    }
    if (c === 'bottom') {
      if (k === 'skirt') return 'skirt';
      if (k === 'jeans') return 'jeans';
      return 'trousers';
    }
    if (c === 'shoes') {
      if (k === 'boot') return 'ankle-boot';
      if (k === 'loafer') return 'loafer';
      if (k === 'derby' || k === 'oxford') return 'oxford';
      if (k === 'pump' || k === 'flat') return 'pump';
      if (k === 'sneaker') return 'sneaker';
      return null;
    }
    if (c === 'acc') {
      if (k === 'scarf') return 'scarf';
      if (k === 'bag' || k === 'tote') return /크로스/.test(n) ? 'crossbody' : /브리프/.test(n) ? 'messenger' : 'handbag';
      return null;
    }
    return null;
  }
  /* 대표 색상(한글) → 0xRRGGBB. 원래 모델 색과 같으면 null(원본 텍스처 유지) */
  function glbTintFor(key, col) {
    var d = GLB_MODELS[key];
    if (!d || !col) return null;
    if (d.native && d.native.indexOf(col) >= 0) return null;
    var hex = VM_COL[col];
    if (hex == null) {
      if (/그레이/.test(col)) hex = 0x8A8D93;
      else if (/브라운/.test(col)) hex = 0x5A3A26;
      else hex = 0x6E7480;
    }
    return hex;
  }
  /* 코디(룩) → 입힐 부위 목록: 아우터(또는 상의) + 하의 + 신발 (+ 가방·머플러 소품) */
  function glbPartsForLook(id) {
    var l = look(id), ids = l.items || [], outer = null, top = null, bottom = null, shoes = null, acc = null;
    for (var i = 0; i < ids.length; i++) {
      var it = item(ids[i]);
      if (!outer && it.c === 'outer') outer = it;
      else if (!top && it.c === 'top') top = it;
      else if (!bottom && it.c === 'bottom') bottom = it;
      else if (!shoes && it.c === 'shoes') shoes = it;
      else if (!acc && it.c === 'acc') acc = it;
    }
    var parts = [];
    var main = outer || top;
    if (main) {
      var mk = glbKeyForItem(main);
      if (mk) parts.push({ key: mk, tint: glbTintFor(mk, main.col) });
    }
    if (bottom) {
      var bk = glbKeyForItem(bottom);
      if (bk) {
        /* 아우터 안쪽에 입는 바지는 겹침(poke-through)을 막기 위해 가로를 살짝 줄임 */
        var slim = (outer && (bk === 'trousers' || bk === 'jeans')) ? 0.84 : 1;
        parts.push({ key: bk, tint: glbTintFor(bk, bottom.col), slim: slim });
      }
    }
    if (shoes) { var sk = glbKeyForItem(shoes); if (sk) parts.push({ key: sk, tint: glbTintFor(sk, shoes.col) }); }
    if (acc) { var ak = glbKeyForItem(acc); if (ak && GLB_MODELS[ak].cls === 'prop') parts.push({ key: ak, tint: glbTintFor(ak, acc.col), side: true }); }
    return { parts: parts, hasOuter: !!outer };
  }
  /* 단일 상품 → 부위 목록 */
  function glbPartsForItem(id) {
    var it = item(id), key = glbViewerKeyForItem(it);
    if (!key) return { parts: [], hasOuter: false };
    var d = GLB_MODELS[key];
    return { parts: [{ key: key, tint: glbTintFor(key, it.col) }], hasOuter: d.cls === 'outer' };
  }
  /* 장면 마네킹용 — 실제 진열 상품 id 하나를 GLB 부위(key·col)로 */
  function glbPartOfItem(id) { var it = item(id); return { key: glbKeyForItem(it), col: it.col }; }

  /* 2026-12-25: 모든 상품·코디를 처음부터 3D 모델로 엽니다(사진 탭은 눌러서 전환).
     · 예전에는 3D 모델이 상품과 달라 보이는 17종(GLB_PHOTO_FIRST)을 사진으로 먼저 열었고,
       GLB가 없는 액세서리 12종(벨트·시계·장갑·우산·귀걸이·모자)은 사진만 있었습니다.
     · 이제 아래 glbFallbackKeyForItem + glbViewerKeyForItem이 129종 모두에게 3D 모델을 줍니다. */
  /* 상품에 맞는 GLB가 없을 때(액세서리 등) 가장 가까운 기존 모델 — 같은 계열의 기본 모델 */
  function glbFallbackKeyForItem(it) {
    if (!it) return null;
    if (it.c === 'acc') {
      if (it.k === 'watch' || it.k === 'earring') return 'handbag';   /* 작은 금속·보석 소품 → 핸드백 */
      if (it.k === 'bag' || it.k === 'tote') return 'handbag';
      return 'scarf';                                                 /* 벨트·장갑·모자·우산 → 스카프(천 소품) */
    }
    if (it.c === 'shoes') return it.g === 'f' ? 'pump' : 'oxford';
    if (it.c === 'outer') return 'coat';
    if (it.c === 'top') return 'shirt';
    if (it.c === 'bottom') return 'trousers';
    return null;
  }
  /* 360° 뷰어 전용 모델 키 — 실제 매핑이 없으면 계열 기본 모델로 채워 절대 빈 3D가 되지 않게 */
  function glbViewerKeyForItem(it) { return glbKeyForItem(it) || glbFallbackKeyForItem(it); }

  var gltfLoader = (T.GLTFLoader ? new T.GLTFLoader() : null);
  var glbCache = {};       /* key → { st: 0 로딩/1 완료/-1 실패, cbs, tpl, base, stats, box, mat, matInfo } */
  var glbMatCache = {};    /* key|tint → MeshStandardMaterial */
  var glbTintCache = {};   /* key|tint → CanvasTexture */

  function glbLumStats(img) {
    var out = { lo: 0.25, hi: 0.85 };
    try {
      var S = 96, cv = cvs(S, S), g = cv.getContext('2d');
      g.drawImage(img, 0, 0, S, S);
      var d = g.getImageData(0, 0, S, S).data, hist = [], n = 0, i;
      for (i = 0; i < 64; i++) hist[i] = 0;
      for (i = 0; i < d.length; i += 4) {
        var l = (0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]) / 255;
        var b = Math.max(0, Math.min(63, Math.floor(l * 64)));
        hist[b]++; n++;
      }
      var acc = 0, lo = 0, hi = 63;
      for (i = 0; i < 64; i++) { acc += hist[i]; if (acc >= n * 0.03) { lo = i; break; } }
      acc = 0;
      for (i = 63; i >= 0; i--) { acc += hist[i]; if (acc >= n * 0.03) { hi = i; break; } }
      out.lo = lo / 64; out.hi = (hi + 1) / 64;
      if (out.hi - out.lo < 0.10) { out.hi = Math.min(1, out.lo + 0.10); out.lo = Math.max(0, out.hi - 0.10); }
    } catch (e) { }
    return out;
  }

  function loadGLB(key, cb) {
    var def = GLB_MODELS[key];
    if (!def || !gltfLoader) { if (cb) cb(null); return; }
    var c = glbCache[key];
    if (!c) {
      c = glbCache[key] = { st: 0, cbs: [], tpl: null, base: null, stats: null, box: null };
      try {
        gltfLoader.load(GLB_BASE + def.f, function (gltf) {
          try {
            var tpl = gltf.scene, base = null;
            tpl.updateMatrixWorld(true);
            tpl.traverse(function (o) {
              if (o.isMesh) {
                o.castShadow = !MOB; o.receiveShadow = !MOB;
                if (!base && o.material) base = o.material;
              }
            });
            if (!base) throw new Error('no material');
            if (base.map) {
              if ('colorSpace' in base.map) base.map.colorSpace = T.SRGBColorSpace;
              try { base.map.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); } catch (e) { }
              c.stats = glbLumStats(base.map.image);
            }
            c.tpl = tpl; c.base = base;
            c.box = new T.Box3().setFromObject(tpl);
            c.st = 1;
          } catch (e) { c.st = -1; }
          var q = c.cbs; c.cbs = [];
          for (var i = 0; i < q.length; i++) { try { q[i](c.st === 1 ? c : null); } catch (e2) { } }
          markDirty();
        }, undefined, function () {
          c.st = -1;
          var q = c.cbs; c.cbs = [];
          for (var i = 0; i < q.length; i++) { try { q[i](null); } catch (e2) { } }
        });
      } catch (e) { c.st = -1; }
    }
    if (c.st === 1) { if (cb) cb(c); return; }
    if (c.st === -1) { if (cb) cb(null); return; }
    if (cb) c.cbs.push(cb);
  }

  /* 원단 텍스처의 명암(주름·라펠·소매 음영)을 그대로 두고 대표 색상으로 염색한 CanvasTexture */
  function glbMaterial(key, tint) {
    var mk = key + '|' + (tint == null ? 'o' : tint);
    if (glbMatCache[mk]) return glbMatCache[mk];
    var c = glbCache[key];
    var m = c.base.clone();
    if (tint != null && c.base.map && c.base.map.image) {
      var t = glbTintCache[mk];
      if (!t) {
        try {
          var img = c.base.map.image;
          var iw = img.width || 1024, ih = img.height || 1024;
          var cap2 = Math.min(512, Math.max(iw, ih));
          var w2 = Math.max(1, Math.round(iw * cap2 / Math.max(iw, ih))), h2 = Math.max(1, Math.round(ih * cap2 / Math.max(iw, ih)));
          var cv = cvs(w2, h2), g = cv.getContext('2d');
          g.drawImage(img, 0, 0, w2, h2);
          var id = g.getImageData(0, 0, w2, h2), d = id.data;
          var lo = c.stats ? c.stats.lo : 0.25, hi = c.stats ? c.stats.hi : 0.85, rng = Math.max(0.08, hi - lo);
          var tr = (tint >> 16 & 255) / 255, tg = (tint >> 8 & 255) / 255, tb = (tint & 255) / 255;
          var mx = Math.max(tr, tg, tb, 0.001), cap = 1 / mx;
          var tDef = GLB_MODELS[key] || {};
          var baseS = tDef.ts != null ? tDef.ts : 0.56, amp = 0.62;
          for (var i = 0; i < d.length; i += 4) {
            var lum = (0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]) / 255;
            var s = baseS + amp * Math.max(0, Math.min(1, (lum - lo) / rng));
            if (s > cap) s = cap;
            d[i] = Math.min(255, tr * s * 255);
            d[i + 1] = Math.min(255, tg * s * 255);
            d[i + 2] = Math.min(255, tb * s * 255);
          }
          g.putImageData(id, 0, 0);
          t = new T.CanvasTexture(cv);
          if ('colorSpace' in t) t.colorSpace = T.SRGBColorSpace;
          t.flipY = c.base.map.flipY;
          t.wrapS = c.base.map.wrapS; t.wrapT = c.base.map.wrapT;
          t.anisotropy = c.base.map.anisotropy || 4;
          t.needsUpdate = true;
          glbTintCache[mk] = t;
        } catch (e) { t = null; }
      }
      if (t) { m.map = t; if (m.color) m.color.setRGB(1, 1, 1); }
    }
    /* 옷감 느낌 — 환경 반사(금속 광택)를 줄여 매트하게 */
    if ('envMapIntensity' in m) m.envMapIntensity = 0.55;
    /* 모델별 재질 보정(예: 옥스퍼드 원본 금속도 → 매트 블랙 가죽) */
    var mDef = GLB_MODELS[key];
    if (mDef && mDef.mat) {
      var mo = mDef.mat;
      if (mo.metalness != null) m.metalness = mo.metalness;
      if (mo.roughness != null) m.roughness = mo.roughness;
      if (mo.envMapIntensity != null && 'envMapIntensity' in m) m.envMapIntensity = mo.envMapIntensity;
      if (mo.color != null && m.color) m.color.setHex(mo.color);
    }
    m.needsUpdate = true;
    glbMatCache[mk] = m;
    return m;
  }

  function glbInstance(key, tint) {
    var c = glbCache[key];
    if (!c || !c.tpl) return null;
    var mat = glbMaterial(key, tint);
    var g = c.tpl.clone(true);
    g.traverse(function (o) { if (o.isMesh) { o.material = mat; o.castShadow = !MOB; o.receiveShadow = !MOB; } });
    return g;
  }

  /* 상품/코디 하나의 부위(key,tint)를 몸 비율 좌표(발바닥 y=0, m)에 놓습니다. */
  function glbPartInto(group, part) {
    var key = part.key, def = GLB_MODELS[key];
    if (!def) return;
    var c = glbCache[key];
    if (!c || !c.tpl || !c.box) return;
    var b = c.box, sx = Math.max(0.001, b.max.x - b.min.x), sy = Math.max(0.001, b.max.y - b.min.y), sz = Math.max(0.001, b.max.z - b.min.z);
    var cx = (b.min.x + b.max.x) / 2, cz = (b.min.z + b.max.z) / 2;
    if (def.cls === 'shoes') {
      [-1, 1].forEach(function (sgn) {
        var g = glbInstance(key, part.tint);
        if (!g) return;
        g.scale.setScalar(def.len / sz);
        g.position.set(sgn * def.spread - cx * def.len / sz, -b.min.y * def.len / sz, 0.03 - cz * def.len / sz);
        group.add(g);
      });
    } else if (def.cls === 'prop') {
      var pg = glbInstance(key, part.tint);
      if (!pg) return;
      var ax = def.prop[0], target = def.prop[1];
      var s = target / (ax === 'y' ? sy : ax === 'x' ? sx : sz);
      pg.scale.setScalar(s);
      var side = !!part.side;
      var px = side ? 0.52 : 0, pz = side ? 0.10 : 0.02;
      if (side && ax === 'x' && target > 0.33) px = 0.60;
      pg.position.set(px - cx * s, -b.min.y * s, pz - cz * s);
      pg.rotation.y = side ? -0.35 : -0.25;
      group.add(pg);
    } else {
      var w = def.wear || [0.2, 1.5];
      var gg = glbInstance(key, part.tint);
      if (!gg) return;
      var sc = (w[1] - w[0]) / sy;
      var slim = part.slim || 1;
      gg.scale.set(sc * slim, sc, sc * slim);
      gg.position.set(-cx * sc * slim, w[0] - b.min.y * sc, -cz * sc * slim);
      group.add(gg);
    }
  }

  /* 부위 목록을 GLB 로딩 후 group 에 채웁니다. 로딩 전·실패 시에는 legacy()가 있으면 잠시 보여 줍니다. */
  function glbFill(group, parts, opts) {
    opts = opts || {};
    var token = opts.token;          /* 늦게 도착한 이전 요청 무시 */
    var need = parts.length, doneCount = 0, anyOk = false, built = false;
    if (!parts || !parts.length || !gltfLoader) { if (opts.done) opts.done(false); return; }
    parts.forEach(function (p) {
      var k = typeof p === 'string' ? p : p.key;
      if (!GLB_MODELS[k]) { doneCount++; return; }
      loadGLB(k, function (c) {
        doneCount++;
        if (c) anyOk = true;
        if (doneCount < need || built) return;
        built = true;
        if (opts.token !== undefined && opts.token !== token) { if (opts.done) opts.done(false); return; }
        if (!anyOk) { if (opts.done) opts.done(false); return; }
        /* 같은 key 가 두 번 들어와도 한 번만 — 로딩된 부위만 몸 비율 좌표에 놓기 */
        var seen = {};
        parts.forEach(function (pp) {
          var pk = typeof pp === 'string' ? pp : pp.key;
          if (seen[pk]) return;
          if (!glbCache[pk] || glbCache[pk].st !== 1) return;
          seen[pk] = 1;
          var part = typeof pp === 'string' ? { key: pp, tint: glbTintFor(pp, opts.col) } : pp;
          try { glbPartInto(group, part); } catch (e) { if (window.console) console.warn('glbPart', pk, e && e.message); }
        });
        if (opts.done) opts.done(true);
        markDirty();
      });
    });
  }
  /* 전역 로딩 토큰 버전 — 같은 group 에 중복 채우기 방지 */

  /* 장면 속 입체 마네킹 — 실제 GLB 의류 아웃핏(코트+하의+신발)을 세웁니다. 로딩되면 자동으로 나타납니다. */
  function glbSceneMannequin(parent, o) {
    var holder = new T.Group();
    holder.position.set(o.x || 0, o.y || 0, o.z || 0);
    if (o.s) holder.scale.setScalar(o.s);
    if (o.ry) holder.rotation.y = o.ry;
    parent.add(holder);
    var parts = [];
    for (var i = 0; i < o.parts.length; i++) {
      var p = o.parts[i];
      if (!p.key || !GLB_MODELS[p.key]) continue;
      var slim = 1;
      if (i > 0 && (p.key === 'trousers' || p.key === 'jeans')) slim = 0.84;
      parts.push({ key: p.key, tint: glbTintFor(p.key, p.col), side: !!p.side, slim: slim });
    }
    glbFill(holder, parts, {});
    return holder;
  }
  /* 진열대 위 실제 3D 신발 한 켤레 */
  function glbShoesPair(parent, key, col, o) {
    o = o || {};
    var holder = new T.Group();
    holder.position.set(o.x || 0, o.y || 0, o.z || 0);
    if (o.ry) holder.rotation.y = o.ry;
    if (o.s) holder.scale.setScalar(o.s);
    parent.add(holder);
    glbFill(holder, [{ key: key, tint: glbTintFor(key, col) }], {});
    return holder;
  }

  /* =====================================================================
     헬퍼
     ===================================================================== */
  function mesh(geo, mat, x, y, z) { var m = new T.Mesh(geo, mat); m.position.set(x, y, z); return m; }
  function box(w, h, d, mat, x, y, z) { return mesh(new T.BoxGeometry(w, h, d), mat, x, y, z); }
  function plane(w, h, mat, x, y, z, rx, ry) {
    var m = mesh(new T.PlaneGeometry(w, h), mat, x, y, z);
    if (rx) m.rotation.x = rx;
    if (ry) m.rotation.y = ry;
    return m;
  }
  function cyl(rt, rb, h, seg, mat, x, y, z) { return mesh(new T.CylinderGeometry(rt, rb, h, seg), mat, x, y, z); }
  function castOn(g) {
    g.traverse(function (o) { if (o.isMesh && !o.userData.noShadow) { o.castShadow = !MOB; o.receiveShadow = !MOB; } });
    return g;
  }
  function item(id) { return YC.items[id] || { n: '', p: 0, nv: '', cp: '', img: '', col: '' }; }
  function look(id) { return YC.looks[id] || { t: '', items: [], tip: '', reason: '', img: '' }; }
  function priceTier(p) { return p ? Math.floor(p / 10000) + '만~' : ''; }
  function fmt(p) { return p ? String(p).replace(/\B(?=(\d{3})+(?!\d))/g, ',') : ''; }

  /* ---------- 상품 카드 (따뜻한 크림 매트 + 정면 사진 · 무조명 원색) ---------- */
  function itemCard(id, w) {
    var it = item(id);
    var g = new T.Group();
    var h = w;
    var mw = Math.max(0.02, w * 0.07);   /* 크림 매트 여백 — 예전의 검게 보이는 금속 테두리 대신 */
    g.add(box(w + mw * 2, h + mw * 2, 0.012, M.cardMat, 0, 0, 0));
    g.add(box(w + mw * 2 + 0.004, h + mw * 2 + 0.004, 0.004, M.cardMat, 0, 0, -0.007));
    var p = plane(w, h, imgMat(it.img), 0, 0, 0.0095);
    p.userData.noShadow = 1;
    g.add(p);
    return g;
  }

  /* ---------- 행거용 옷 카드 — 크림 매트 + 사진 + 얇은 샴페인 골드 라인 ---------- */
  function garmentCard(id, w) {
    var it = item(id);
    var g = new T.Group();
    var h = w;
    var mw = 0.03;
    g.add(box(w + mw * 2, h + mw * 2, 0.016, M.cardMat, 0, 0, 0));
    var p = plane(w, h, imgMat(it.img), 0, 0, 0.011);
    p.userData.noShadow = 1;
    g.add(p);
    /* 매트 상·하단 얇은 골드 라인 */
    g.add(box(w + mw * 2 - 0.03, 0.007, 0.003, M.goldHair, 0, h / 2 + mw / 2, 0.0095));
    g.add(box(w + mw * 2 - 0.03, 0.007, 0.003, M.goldHair, 0, -h / 2 - mw / 2, 0.0095));
    return g;
  }

  /* ---------- 액자 (코디 룩북) ---------- */
  function lookFrame(id, w, opts) {
    opts = opts || {};
    var l = look(id);
    var g = new T.Group();
    var h = w * 0.667;
    var t = opts.thin ? 0.022 : 0.038;
    g.add(box(w + t * 2, h + t * 2, 0.05, M.gold, 0, 0, 0));
    g.add(box(w + 0.03, h + 0.03, 0.03, M.mat, 0, 0, 0.028));
    var p = plane(w, h, imgMat(l.img), 0, 0, 0.046);
    p.userData.noShadow = 1;
    g.add(p);
    /* 유리 반사 */
    var gl = plane(w, h, M.glass, 0, 0, 0.052);
    gl.userData.noShadow = 1;
    g.add(gl);
    return g;
  }

  /* ---------- 의류 랙 (황동 레일 + 나무 옷걸이에 걸린 옷 카드) ---------- */
  function apparelRack(ids, len, opts) {
    opts = opts || {};
    var g = new T.Group();
    var top = opts.top || 1.75;
    var rail = cyl(0.018, 0.018, len, 10, M.brass, 0, top, 0);
    rail.rotation.z = Math.PI / 2;
    g.add(rail);
    /* 세로 지지대 2개 + 받침 */
    [-len / 2 + 0.02, len / 2 - 0.02].forEach(function (x) {
      g.add(cyl(0.016, 0.016, top, 8, M.brass, x, top / 2, 0));
      g.add(box(0.06, 0.04, 0.52, M.brass, x, 0.02, 0));
      g.add(box(0.05, 0.05, 0.05, M.goldSoft, x, top, 0));
    });
    /* 옷 카드 + 옷걸이 — 황동 고리로 레일에 걸고, 나무 어깨 두 갈래로 카드 상단을 집습니다 */
    var n = ids.length;
    var span = len - 0.42;
    var cw = opts.cardW || 0.34;
    var ch = cw + 0.06;               /* 크림 매트 포함 카드 높이 */
    var barY = top - 0.15;            /* 옷걸이 어깨 중심 높이 */
    for (var i = 0; i < n; i++) {
      var x = n === 1 ? 0 : -span / 2 + (span * i) / (n - 1);
      var hg = new T.Group();
      hg.position.set(x, 0, 0.02);
      hg.rotation.y = (i % 2 ? -1 : 1) * 0.035;
      /* 옷 카드 — 어깨 끝(barY-0.055)에 카드 상단을 맞춥니다 */
      var card = garmentCard(ids[i], cw);
      card.position.set(0, barY - 0.055 - ch / 2, 0);
      hg.add(card);
      /* 황동 고리(레일 위) · 고리 기둥 */
      var ring = new T.Mesh(new T.TorusGeometry(0.032, 0.006, 6, 14), M.brass);
      ring.rotation.y = Math.PI / 2;
      ring.position.set(0, top, 0);
      hg.add(ring);
      hg.add(cyl(0.006, 0.006, top - barY - 0.06, 6, M.brass, 0, (top + barY) / 2, 0));
      /* 나무 옷걸이 어깨(두 갈래) + 어깨 끝 황동 집게 */
      [-1, 1].forEach(function (s) {
        var sh = box(0.21, 0.026, 0.024, M.walnut, s * 0.095, barY - 0.02, 0);
        sh.rotation.z = -s * 0.376;
        hg.add(sh);
        hg.add(box(0.02, 0.05, 0.028, M.brass, s * 0.19, barY - 0.06, 0));
      });
      g.add(hg);
    }
    return g;
  }

  /* ---------- 접이 테이블 (니트 · 팬츠) ---------- */
  function foldTable(ids, w, d, opts) {
    opts = opts || {};
    var g = new T.Group();
    var h = opts.h || 0.86;
    g.add(box(w, 0.06, d, M.marbleTop, 0, h, 0));
    g.add(box(w - 0.12, h - 0.05, d - 0.12, M.walnut, 0, (h - 0.05) / 2, 0));
    g.add(box(w - 0.14, 0.03, d - 0.14, M.goldSoft, 0, h - 0.055, 0));
    /* 접힌 옷 더미 */
    var cols = ['#E9E2D4', '#2A3450', '#B98A56', '#3B3E46', '#C9B393', '#4A3324', '#D8C7AE'];
    var n = ids.length;
    for (var i = 0; i < n; i++) {
      var x = n === 1 ? 0 : -w * 0.33 + (w * 0.66 * i) / (n - 1);
      var stack = 2 + (i % 3);
      for (var s = 0; s < stack; s++) {
        var it = item(ids[i]);
        var mt = std({ color: cols[(i + s) % cols.length], roughness: 0.95 });
        g.add(box(0.34, 0.055, 0.28, mt, x, h + 0.08 + s * 0.058, (i % 2 ? 0.05 : -0.04)));
      }
      /* 더미 위 카드 (살짝 세워 둠) */
      var card = itemCard(ids[i], 0.2);
      card.position.set(x, h + 0.13 + stack * 0.058, d * 0.28);
      card.rotation.x = -0.35;
      g.add(card);
    }
    return g;
  }

  /* ---------- 마네킹(드레스 폼) ---------- */
  function dressForm(garmentMat, opts) {
    opts = opts || {};
    var g = new T.Group();
    g.add(cyl(0.24, 0.26, 0.05, 20, M.brass, 0, 0.025, 0));
    g.add(cyl(0.028, 0.028, 0.52, 10, M.brass, 0, 0.3, 0));
    var torso = mesh(new T.CylinderGeometry(0.19, 0.29, 0.66, 22, 1, false), garmentMat || M.woolCream, 0, 0.9, 0);
    torso.scale.z = 0.62;
    g.add(torso);
    var shoulder = mesh(new T.CylinderGeometry(0.24, 0.2, 0.18, 20), garmentMat || M.woolCream, 0, 1.28, 0);
    shoulder.scale.z = 0.58;
    g.add(shoulder);
    g.add(cyl(0.055, 0.055, 0.1, 12, M.goldSoft, 0, 1.42, 0));
    if (opts.head !== false) {
      var head = mesh(new T.SphereGeometry(0.115, 16, 14), M.ivory, 0, 1.52, 0);
      head.scale.set(0.92, 1.12, 0.95);
      g.add(head);
    }
    /* 코트 칼라 */
    if (opts.coat) {
      var collar = box(0.32, 0.12, 0.14, garmentMat || M.woolCamel, -0.06, 1.34, 0.1);
      collar.rotation.z = 0.18;
      collar.rotation.y = -0.3;
      g.add(collar);
      var collar2 = box(0.32, 0.12, 0.14, garmentMat || M.woolCamel, 0.06, 1.34, 0.1);
      collar2.rotation.z = -0.18;
      collar2.rotation.y = 0.3;
      g.add(collar2);
    }
    if (opts.coat) {
      var gm = garmentMat || M.woolCamel;
      var coat = mesh(new T.CylinderGeometry(0.245, 0.30, 0.98, 24), gm, 0, 0.86, 0);
      coat.scale.z = 0.72;
      g.add(coat);
      /* 앞 여밈선 · 단추 */
      var placket = box(0.045, 0.9, 0.03, std({ color: 0x2A2F3A, roughness: 0.7, transparent: true, opacity: 0.22 }), 0.02, 0.86, 0.215);
      g.add(placket);
      for (var bi2 = 0; bi2 < 3; bi2++) {
        g.add(mesh(new T.SphereGeometry(0.016, 8, 6), M.brass, 0.02, 1.14 - bi2 * 0.2, 0.228));
      }
      /* 소매 */
      [-1, 1].forEach(function (s) {
        var sleeve = mesh(new T.CylinderGeometry(0.075, 0.062, 0.62, 12), gm, s * 0.235, 0.98, 0.01);
        sleeve.rotation.z = s * 0.16;
        sleeve.rotation.x = 0.05;
        g.add(sleeve);
      });
    }
    return g;
  }

  /* ---------- 유리 진열 케이스 ---------- */
  function vitrine(w, d, h, opts) {
    opts = opts || {};
    var g = new T.Group();
    g.add(box(w, 0.06, d, M.marbleTop, 0, 0.03, 0));
    g.add(box(w - 0.06, h - 0.1, d - 0.06, M.glassCase, 0, h / 2, 0));
    /* 황동 기둥 */
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (s) {
      g.add(cyl(0.012, 0.012, h, 8, M.brass, s[0] * (w / 2 - 0.03), h / 2, s[1] * (d / 2 - 0.03)));
    });
    g.add(box(w + 0.04, 0.03, d + 0.04, M.brass, 0, h, 0));
    g.add(box(w, 0.03, d, M.velvetNavy, 0, 0.07, 0));
    return g;
  }

  /* ---------- 원형 스툴 (벨벳) ---------- */
  function stool(x, z, mat) {
    var g = new T.Group();
    g.add(cyl(0.19, 0.19, 0.1, 18, mat || M.velvetNavy, 0, 0.47, 0));
    g.add(cyl(0.155, 0.155, 0.02, 18, M.goldSoft, 0, 0.41, 0));
    g.add(cyl(0.02, 0.02, 0.38, 8, M.brass, 0, 0.2, 0));
    g.add(cyl(0.16, 0.18, 0.03, 18, M.brass, 0, 0.02, 0));
    g.position.set(x, 0, z);
    return castOn(g);
  }

  /* ---------- 펜던트 조명 (황동 링 + 유리구) ---------- */
  function pendant(x, y, z, r) {
    var g = new T.Group();
    g.add(cyl(0.006, 0.006, 0.9, 6, M.brass, 0, 0.45, 0));
    var ring = new T.Mesh(new T.TorusGeometry(r, 0.018, 8, 30), M.brass);
    ring.rotation.x = Math.PI / 2;
    g.add(ring);
    var bulbs = 5;
    for (var i = 0; i < bulbs; i++) {
      var a = (i / bulbs) * Math.PI * 2;
      var b = mesh(new T.SphereGeometry(0.055, 12, 10), M.lampWarm, Math.cos(a) * r, 0, Math.sin(a) * r);
      b.userData.noShadow = 1;
      g.add(b);
    }
    var glow = mesh(new T.SphereGeometry(r * 0.26, 14, 12), M.lampWarm, 0, 0.02, 0);
    glow.userData.noShadow = 1;
    g.add(glow);
    g.position.set(x, y, z);
    return g;
  }

  /* ---------- 샹들리에 (황동 2단 링 + 크리스탈 드롭) ---------- */
  function chandelier(x, y, z, r) {
    var g = new T.Group();
    /* 천장까지 올라가는 황동 로드 */
    g.add(cyl(0.022, 0.022, 1.75, 8, M.brass, 0, 0.85, 0));
    g.add(cyl(0.11, 0.07, 0.08, 14, M.brass, 0, 1.7, 0));
    /* 2단 황동 링 */
    var r1 = new T.Mesh(new T.TorusGeometry(r, 0.024, 8, 36), M.brass);
    r1.rotation.x = Math.PI / 2; g.add(r1);
    var r2 = new T.Mesh(new T.TorusGeometry(r * 0.66, 0.02, 8, 30), M.brass);
    r2.rotation.x = Math.PI / 2; r2.position.y = 0.17; g.add(r2);
    var r3 = new T.Mesh(new T.TorusGeometry(r * 0.34, 0.018, 8, 24), M.brass);
    r3.rotation.x = Math.PI / 2; r3.position.y = 0.33; g.add(r3);
    /* 스포크 */
    for (var s = 0; s < 6; s++) {
      var sa = (s / 6) * Math.PI * 2;
      var sp = box(r * 0.9, 0.012, 0.012, M.brass, Math.cos(sa) * r * 0.5, 0.02 + (s % 2) * 0.16, Math.sin(sa) * r * 0.5);
      sp.rotation.y = -sa; g.add(sp);
    }
    /* 크리스탈 드롭 */
    var drops = 26;
    for (var i = 0; i < drops; i++) {
      var a = (i / drops) * Math.PI * 2;
      var rr = (i % 2) ? r * 0.97 : r * 0.64;
      var dy = (i % 2) ? -0.07 : 0.1;
      var dr = mesh(new T.SphereGeometry(0.034, 6, 5), M.crystal, Math.cos(a) * rr, dy - (i % 3) * 0.03, Math.sin(a) * rr);
      dr.scale.y = 1.9;
      dr.userData.noShadow = 1;
      g.add(dr);
    }
    /* 중앙 글로우 */
    var glow = mesh(new T.SphereGeometry(r * 0.24, 14, 12), M.lampWarm, 0, 0.02, 0);
    glow.userData.noShadow = 1; g.add(glow);
    g.position.set(x, y, z);
    return g;
  }

  /* ---------- 딥네이비 · 샴페인 골드 아치 진열대 ---------- */
  function archDisplay(w, h, opts) {
    opts = opts || {};
    var g = new T.Group();
    var r = w / 2;
    function archShape(ww, hh, rr) {
      var sh = new T.Shape();
      sh.moveTo(-ww / 2, 0); sh.lineTo(ww / 2, 0); sh.lineTo(ww / 2, hh);
      sh.absarc(0, hh, rr, 0, Math.PI, false);
      sh.lineTo(-ww / 2, 0);
      return sh;
    }
    /* 딥네이비 아치 패널 */
    var panel = new T.Mesh(new T.ShapeGeometry(archShape(w, h, r)), M.archNavy);
    panel.position.z = 0.02; panel.receiveShadow = !MOB; g.add(panel);
    /* 샴페인 골드 내부 백라이트 패널 */
    var iw = w - 0.34, ir = iw / 2;
    var inner = new T.Mesh(new T.ShapeGeometry(archShape(iw, h - 0.1, ir)), M.archInner);
    inner.position.z = 0.045; inner.userData.noShadow = 1; g.add(inner);
    /* 샴페인 골드 아치 프레임 — 좌우 기둥 + 반원 아치 */
    [-1, 1].forEach(function (s) {
      g.add(box(0.09, h, 0.16, M.goldSoft, s * (w / 2 - 0.045), h / 2, 0.09));
      g.add(box(0.055, h - 0.05, 0.05, M.gold, s * (iw / 2 + 0.03), (h - 0.05) / 2, 0.085));
    });
    var arc = new T.Mesh(new T.TorusGeometry(r - 0.045, 0.05, 10, 40, Math.PI), M.goldSoft);
    arc.position.set(0, h, 0.09); g.add(arc);
    var arcIn = new T.Mesh(new T.TorusGeometry(ir + 0.02, 0.026, 8, 36, Math.PI), M.gold);
    arcIn.position.set(0, h - 0.1, 0.085); g.add(arcIn);
    /* 대리석 받침 + 금장 상단 장식 */
    g.add(box(w + 0.2, 0.14, 0.34, M.marbleTop, 0, 0.07, 0.09));
    g.add(box(w + 0.12, 0.05, 0.24, M.goldSoft, 0, 0.145, 0.09));
    var cap = new T.Mesh(new T.SphereGeometry(0.075, 12, 8), M.gold);
    cap.position.set(0, h + r + 0.03, 0.09); g.add(cap);
    /* 아치 상단 미니 스포트 */
    g.add(cyl(0.04, 0.035, 0.09, 8, M.navyDeep, 0, h + r - 0.44, 0.16));
    var dl = cyl(0.05, 0.05, 0.02, 8, M.lampWarm, 0, h + r - 0.49, 0.16);
    dl.userData.noShadow = 1; g.add(dl);
    g.userData.archH = h; g.userData.archR = r; g.userData.innerW = iw;
    return g;
  }

  /* ---------- 화분 ---------- */
  function plant(x, z, s, tall) {
    s = s || 1;
    var g = new T.Group();
    g.add(cyl(0.2 * s, 0.16 * s, 0.38 * s, 16, M.pot, 0, 0.19 * s, 0));
    g.add(cyl(0.2 * s, 0.2 * s, 0.03 * s, 16, M.soil, 0, 0.38 * s, 0));
    g.add(cyl(0.03 * s, 0.034 * s, (tall ? 1.0 : 0.55) * s, 6, M.bark, 0, (tall ? 0.95 : 0.6) * s, 0));
    var n = tall ? 10 : 6;
    for (var i = 0; i < n; i++) {
      var rr = (tall ? 0.32 : 0.25) * s;
      var l = mesh(new T.SphereGeometry((tall ? 0.2 : 0.18) * s, 9, 7), i % 2 ? M.leaf : M.leaf2,
        Math.cos(i * 1.35) * rr, (0.8 + (i % 4) * 0.22) * s * (tall ? 1.45 : 1), Math.sin(i * 1.35) * rr);
      l.scale.set(1, 0.62, 1);
      g.add(l);
    }
    g.position.set(x, 0, z);
    return castOn(g);
  }

  /* ---------- 사각 플랜터 ---------- */
  function planter(x, z, s) {
    s = s || 1;
    var g = new T.Group();
    g.add(box(0.9 * s, 0.46 * s, 0.42 * s, M.potStone, 0, 0.23 * s, 0));
    g.add(box(0.82 * s, 0.04 * s, 0.36 * s, M.soil, 0, 0.46 * s, 0));
    for (var i = 0; i < 6; i++) {
      var l = mesh(new T.SphereGeometry(0.15 * s, 8, 6), i % 2 ? M.leaf : M.leaf2,
        -0.3 * s + i * 0.12 * s, 0.6 * s + (i % 2) * 0.1 * s, (i % 3 - 1) * 0.07 * s);
      l.scale.set(1, 0.7, 1);
      g.add(l);
    }
    g.position.set(x, 0, z);
    return castOn(g);
  }

  /* ---------- 토피어리 (부티크 앞 화단) ---------- */
  function topiary(x, z, s) {
    s = s || 1;
    var g = new T.Group();
    g.add(box(0.62 * s, 0.44 * s, 0.62 * s, M.potStone, 0, 0.22 * s, 0));
    g.add(cyl(0.05 * s, 0.055 * s, 0.7 * s, 8, M.bark, 0, 0.78 * s, 0));
    var ball = mesh(new T.SphereGeometry(0.42 * s, 18, 14), M.leaf, 0, 1.34 * s, 0);
    ball.scale.set(1, 0.92, 1);
    g.add(ball);
    var ball2 = mesh(new T.SphereGeometry(0.26 * s, 16, 12), M.leaf2, 0.1 * s, 1.78 * s, 0.04 * s);
    ball2.scale.set(1, 0.9, 1);
    g.add(ball2);
    g.position.set(x, 0, z);
    return castOn(g);
  }

  /* ---------- 나무 (겨울 가지) ---------- */
  function tree(x, z, s) {
    s = s || 1;
    var g = new T.Group();
    g.add(cyl(0.13 * s, 0.17 * s, 2.4 * s, 10, M.bark, 0, 1.2 * s, 0));
    for (var i = 0; i < 9; i++) {
      var a = i * 0.72 + rnd(i) * 0.5;
      var len = (0.9 + rnd(i * 3) * 0.9) * s;
      var br = cyl(0.03 * s, 0.05 * s, len, 6, M.bark,
        Math.cos(a) * 0.28 * s, (2.3 + rnd(i * 5) * 0.5) * s, Math.sin(a) * 0.28 * s);
      br.rotation.z = Math.cos(a) * 0.7;
      br.rotation.x = Math.sin(a) * 0.7;
      g.add(br);
    }
    g.add(box(1.4 * s, 0.12 * s, 1.4 * s, M.concrete, 0, 0.06 * s, 0));
    g.position.set(x, 0, z);
    return castOn(g);
  }

  /* ---------- 가로등 ---------- */
  function lampPost(x, z) {
    var g = new T.Group();
    g.add(cyl(0.06, 0.08, 3.6, 10, M.black, 0, 1.8, 0));
    g.add(cyl(0.14, 0.12, 0.1, 12, M.black, 0, 0.05, 0));
    var head = mesh(new T.SphereGeometry(0.17, 12, 10), M.lampWarm, 0, 3.66, 0);
    head.userData.noShadow = 1;
    g.add(head);
    g.add(cyl(0.1, 0.18, 0.16, 12, M.black, 0, 3.78, 0));
    g.position.set(x, 0, z);
    return castOn(g);
  }

  /* ---------- 벤치 ---------- */
  function bench(x, z, ry) {
    var g = new T.Group();
    g.add(box(1.7, 0.09, 0.48, M.herring, 0, 0.45, 0));
    for (var i = 0; i < 4; i++) g.add(box(1.7, 0.06, 0.08, M.walnut, 0, 0.56 + i * 0.11, -0.2));
    [-0.7, 0.7].forEach(function (px) {
      g.add(box(0.07, 0.45, 0.44, M.black, px, 0.22, 0));
    });
    g.position.set(x, 0, z);
    g.rotation.y = ry || 0;
    return castOn(g);
  }

  /* =====================================================================
     씬 1 — 외관 (거리 · 쇼윈도)
     ===================================================================== */
  var STREET = { doorX: 0 };
  function buildStreet() {
    var sc = new T.Scene();
    if (envRT) sc.environment = envRT;
    sc.background = new T.Color(0xA9BACE);
    sc.fog = new T.Fog(0xC7C9C7, 34, 110);
    sc.add(new T.Mesh(new T.SphereGeometry(140, 24, 16), new T.MeshBasicMaterial({ map: TEX.sky, side: T.BackSide, fog: false })));

    sc.add(new T.HemisphereLight(0xDCE6F2, 0x8A8478, 1.0));
    var sun = new T.DirectionalLight(0xFFE2BE, 1.5);
    sun.position.set(-16, 14, 22);
    sun.castShadow = !MOB;
    if (!MOB) {
      sun.shadow.mapSize.set(1024, 1024);
      sun.shadow.camera.left = -18; sun.shadow.camera.right = 18;
      sun.shadow.camera.top = 18; sun.shadow.camera.bottom = -18;
      sun.shadow.camera.near = 1; sun.shadow.camera.far = 80;
      sun.shadow.bias = -0.0008;
    }
    sc.add(sun);
    var fill = new T.DirectionalLight(0xB9C8DC, 0.45);
    fill.position.set(16, 8, -10); sc.add(fill);

    /* ---- 바닥: 보도 · 연석 · 차도 · 건너편 ---- */
    var walk = plane(70, 9.6, M.stone, 0, 0, 4.8, -Math.PI / 2);
    walk.receiveShadow = !MOB; sc.add(walk);
    sc.add(box(70, 0.16, 0.24, M.concrete, 0, 0.08, 9.6));
    var road = plane(70, 9.6, M.asphalt, 0, -0.01, 14.4, -Math.PI / 2);
    road.receiveShadow = !MOB; sc.add(road);
    sc.add(plane(70, 4.2, M.stone, 0, 0.01, 21.4, -Math.PI / 2));
    sc.add(box(70, 0.16, 0.24, M.concrete, 0, 0.08, 19.3));
    for (var i = -8; i <= 8; i++) sc.add(box(2.8, 0.01, 0.12, M.paper, i * 4.2, 0.02, 14.6));
    sc.add(box(70, 0.012, 0.1, M.concrete, 0, 0.02, 10.2));

    /* ---- 건너편 건물 ---- */
    sc.add(plane(70, 14, M.city, 0, 7, 26.4, 0, Math.PI));
    sc.add(box(70, 0.3, 0.4, M.concrete, 0, 14.1, 26.2));

    /* ==== 영앤클래식 부티크 (외관) ==== */
    var FW = 7.0;                /* facade half width */
    var GH = 3.25;               /* 1층 유리 높이 */
    var SIGN_Y = 3.62;           /* 간판 중심 */
    /* 건물 본체 — 2~3층 매스 (1층은 유리 안쪽이 보이도록 비워 둡니다) */
    var body = box(FW * 2, 6.2, 9, M.plasterPlain, 0, 7.4, -4.5);
    body.castShadow = !MOB; body.receiveShadow = !MOB; sc.add(body);
    /* 가로 돌출 코니스 · 파라펫 */
    sc.add(box(FW * 2 + 0.6, 0.34, 0.7, M.ivory, 0, 10.55, 0.1));
    sc.add(box(FW * 2 + 0.3, 0.2, 0.5, M.ivory, 0, 4.52, 0.16));
    sc.add(box(FW * 2, 0.5, 0.4, M.ivory, 0, 10.95, -0.1));
    /* 1층 좌우 가벽(석재) — 쇼윈도 안쪽 공간을 만듭니다 */
    [-1, 1].forEach(function (s) {
      sc.add(box(2.8, 4.4, 2.6, M.ivory, s * 5.6, 2.2, -1.3));
      sc.add(box(0.46, 4.4, 0.5, M.plasterPlain, s * (FW - 0.02), 2.2, 0.02));
      sc.add(box(0.62, 0.16, 0.62, M.goldSoft, s * (FW - 0.02), 0.08, 0.06));
    });
    /* 1층 안쪽 마감 — 바닥 · 뒷벽 · 천장 */
    sc.add(plane(8.4, 2.4, M.marble, 0, 0.02, -1.2, -Math.PI / 2));
    sc.add(box(8.4, 3.3, 0.2, std({ color: 0xF6ECDC, roughness: 0.92 }), 0, 1.65, -2.5));
    sc.add(box(8.4, 0.2, 2.4, M.ivory, 0, 3.34, -1.3));
    /* 실내 벽 브랜드 레터링 */
    var inBrand = plane(3.6, 0.68, M.brandWall, 0, 2.82, -2.38);
    inBrand.userData.noShadow = 1; sc.add(inBrand);
    /* 상층 창문 2줄 */
    for (var row = 0; row < 2; row++) {
      for (var col = -2; col <= 2; col++) {
        var wx = col * 2.5, wy = 5.9 + row * 2.3;
        sc.add(box(1.32, 1.86, 0.12, M.navyDeep, wx, wy, 0.02));
        sc.add(plane(1.16, 1.7, M.glassDark, wx, wy, 0.09));
        sc.add(box(1.44, 0.08, 0.2, M.ivory, wx, wy + 1.0, 0.06));
        sc.add(box(0.08, 1.86, 0.16, M.ivory, wx, wy, 0.08));
      }
    }

    /* ---- 1층 유리 + 쇼윈도 2개 + 출입문 ---- */
    var glassY = GH / 2 + 0.1;
    /* 유리 안쪽 따뜻한 조명 */
    var inLight = new T.PointLight(0xFFE7C6, 5, 6, 2);
    inLight.position.set(-2.8, 2.4, -1.6); sc.add(inLight);
    var inLight2 = new T.PointLight(0xFFE7C6, 5, 6, 2);
    inLight2.position.set(2.8, 2.4, -1.6); sc.add(inLight2);
    /* 유리 */
    sc.add(plane(8.4, GH, M.glass, 0, glassY, 0.06));
    /* 창틀 (네이비) */
    sc.add(box(8.5, 0.12, 0.22, M.navyDeep, 0, GH + 0.14, 0.08));
    sc.add(box(8.5, 0.14, 0.22, M.navyDeep, 0, 0.14, 0.08));
    [-4.15, -1.45, 1.45, 4.15].forEach(function (x) {
      sc.add(box(0.1, GH, 0.2, M.navyDeep, x, glassY, 0.09));
    });
    /* 상단 간판 띠 */
    var sign = box(FW * 2 - 0.3, 1.06, 0.22, M.signBoard, 0, SIGN_Y, 0.12);
    sign.castShadow = !MOB; sc.add(sign);
    sc.add(box(FW * 2 - 0.1, 0.08, 0.34, M.goldSoft, 0, SIGN_Y + 0.56, 0.16));
    sc.add(box(FW * 2 - 0.1, 0.08, 0.34, M.goldSoft, 0, SIGN_Y - 0.56, 0.16));
    /* 간판 스포트 3개 */
    [-3.6, 0, 3.6].forEach(function (x) {
      sc.add(cyl(0.05, 0.05, 0.16, 8, M.navyDeep, x, SIGN_Y + 0.78, 0.34));
      sc.add(cyl(0.08, 0.06, 0.1, 10, M.lampWarm, x, SIGN_Y + 0.66, 0.34));
    });
    var signLight = new T.PointLight(0xFFE4B8, 10, 8, 2);
    signLight.position.set(0, SIGN_Y, 1.4); sc.add(signLight);

    /* ---- 출입문 (중앙, 황동 프레임 유리) ---- */
    var dx = STREET.doorX;
    /* 문 안쪽 현관벽 — 쇼윈도 연출과 분리 */
    sc.add(box(3.4, 3.2, 0.16, std({ color: 0xE8D9C2, roughness: 0.92 }), dx, 1.6, -1.75));
    sc.add(plane(1.8, 0.42, M.brandWall, dx, 2.52, -1.66));
    sc.add(plane(3.2, 1.0, M.marble, dx, 0.02, -0.9, -Math.PI / 2));
    /* 현관 안쪽 콘솔 · 화분 */
    sc.add(box(1.1, 0.76, 0.34, M.walnut, dx + 0.55, 0.38, -1.55));
    sc.add(cyl(0.11, 0.09, 0.3, 12, M.pot, dx - 0.6, 0.15, -1.5));
    var vestL = new T.PointLight(0xFFE3BE, 3.5, 4, 2);
    vestL.position.set(dx, 2.3, -1.2); sc.add(vestL);
    sc.add(box(2.44, 0.14, 0.34, M.navyDeep, dx, 2.92, 0.16));
    sc.add(box(0.12, 2.86, 0.26, M.navyDeep, dx - 1.2, 1.46, 0.16));
    sc.add(box(0.12, 2.86, 0.26, M.navyDeep, dx + 1.2, 1.46, 0.16));
    /* 도어 중간 레일 · 킥플레이트 (유리문으로 읽히게) */
    sc.add(box(2.28, 0.09, 0.14, M.navyDeep, dx, 2.42, 0.15));
    sc.add(box(2.28, 0.07, 0.14, M.navyDeep, dx, 0.72, 0.15));
    sc.add(box(2.24, 0.30, 0.1, M.brass, dx, 0.34, 0.15));
    sc.add(box(2.28, 0.28, 0.12, M.navyDeep, dx, 0.24, 0.14));
    sc.add(plane(2.28, 2.5, M.glassDark, dx, 1.62, 0.1));
    /* 손잡이 */
    sc.add(box(0.05, 0.9, 0.05, M.brass, dx - 0.15, 1.2, 0.28));
    sc.add(box(0.05, 0.9, 0.05, M.brass, dx + 0.15, 1.2, 0.28));
    /* 매트 */
    sc.add(box(2.0, 0.02, 1.0, M.woolNavy, dx, 0.012, 0.75));

    /* ---- 쇼윈도 연출 (좌: 여성 / 우: 남성) ---- */
    function windowDisplay(cx, lookId, itemId, formMat) {
      var g = new T.Group();
      /* 뒤판 */
      g.add(box(2.2, 2.5, 0.08, std({ color: 0xF7EFE2, roughness: 0.92 }), 0, 1.5, -2.3));
      /* 진열대 */
      g.add(box(2.0, 0.14, 1.1, std({ color: 0xEFE4D2, roughness: 0.9 }), 0.15, 0.07, -1.7));
      /* 쇼윈도 상단 조명 */
      for (var i = 0; i < 2; i++) {
        var l = box(0.28, 0.05, 0.12, M.lampWarm, -0.55 + i * 1.1, 2.96, -1.85);
        l.userData.noShadow = 1;
        g.add(l);
      }
      /* 룩북 액자 */
      var f = lookFrame(lookId, 1.02, { thin: true });
      f.position.set(-0.5, 1.66, -2.24);
      f.rotation.y = 0.06;
      g.add(f);
      /* 마네킹 */
      var form = dressForm(formMat, { coat: true });
      form.position.set(0.6, 0, -1.55);
      form.scale.set(0.92, 0.92, 0.92);
      g.add(form);
      /* 쇼윈도 스포트 */
      var wl = new T.PointLight(0xFFE9CC, 5, 4.5, 2);
      wl.position.set(-0.4, 2.5, -1.5);
      g.add(wl);
      /* 상품 카드 + 명패 */
      var card = itemCard(itemId, 0.32);
      card.position.set(-0.5, 0.62, -1.15);
      card.rotation.y = 0.12;
      g.add(card);
      g.add(box(0.36, 0.1, 0.02, std({ map: tex(plateCanvas(item(itemId).n), 1, 1) }), -0.5, 0.4, -1.12));
      g.position.set(cx, 0, 0);
      return castOn(g);
    }
    sc.add(windowDisplay(-2.8, 'f-trend-1', 'f_o10', M.woolCamel));
    sc.add(windowDisplay(2.8, 'm-cold-1', 'm_o6', M.woolNavy));

    /* ---- 입구 좌우 화분 · 벽 조명 ---- */
    sc.add(planter(-1.75, 0.72, 1.0));
    sc.add(planter(1.75, 0.72, 1.0));
    /* 보도 앞쪽 소품 — 화단 · 불라드 */
    sc.add(planter(-2.6, 4.2, 1.15));
    sc.add(planter(2.6, 4.2, 1.15));
    [-4.6, 4.6].forEach(function (x) {
      sc.add(cyl(0.09, 0.11, 0.86, 12, M.brass, x, 0.43, 3.6));
      sc.add(cyl(0.1, 0.1, 0.05, 12, M.lampWarm, x, 0.9, 3.6));
    });
    sc.add(bench(8.2, 5.0, 0.1));
    [-1.62, 1.62].forEach(function (x) {
      sc.add(box(0.12, 0.3, 0.1, M.brass, x, 2.5, 0.3));
      var b = cyl(0.07, 0.05, 0.16, 10, M.lampWarm, x, 2.72, 0.36);
      b.userData.noShadow = 1; sc.add(b);
    });
    var doorL = new T.PointLight(0xFFE6C2, 6, 6, 2); doorL.position.set(0, 2.4, 1.2); sc.add(doorL);

    /* ---- 입간판 ---- */
    (function () {
      var g = new T.Group();
      var b1 = box(0.8, 1.05, 0.04, M.aFrame, 0, 0.85, 0);
      b1.rotation.x = 0.14;
      g.add(b1);
      var b2 = box(0.8, 1.05, 0.04, M.navyDeep, 0, 0.85, -0.16);
      b2.rotation.x = -0.14;
      g.add(b2);
      [[-0.34, 0.12], [0.34, 0.12], [-0.34, -0.14], [0.34, -0.14]].forEach(function (p) {
        g.add(box(0.05, 1.0, 0.05, M.navyDeep, p[0], 0.5, p[1]));
      });
      g.position.set(-2.75, 0, 1.35);
      g.rotation.y = 0.28;
      sc.add(castOn(g));
    })();

    /* ---- 가로수 · 가로등 · 벤치 ---- */
    sc.add(topiary(-5.4, 6.4, 1.0));
    sc.add(topiary(5.4, 6.4, 1.0));
    sc.add(topiary(-10.6, 6.0, 1.1));
    sc.add(topiary(10.6, 6.0, 1.1));
    sc.add(tree(-16.5, 6.2, 1.0)); sc.add(tree(16.0, 6.0, 1.05));
    sc.add(lampPost(-7.4, 7.5)); sc.add(lampPost(7.4, 7.5));
    sc.add(lampPost(0, 19.6));

    /* ---- 옆 건물(좌우) ---- */
    [{ x: -11.8, w: 9.6, h: 11, c: 0xE6DED2 }, { x: 11.8, w: 9.6, h: 9.5, c: 0xDED6CB }].forEach(function (b) {
      var bd = box(b.w, b.h, 7, std({ color: b.c, roughness: 0.94 }), b.x, b.h / 2, -3.4);
      bd.castShadow = !MOB; sc.add(bd);
      for (var r = 0; r < 3; r++) for (var c2 = -1; c2 <= 1; c2++) {
        sc.add(box(1.2, 1.5, 0.1, M.navyDeep, b.x + c2 * 2.6, 3.1 + r * 2.4, 0.12));
        sc.add(plane(1.05, 1.36, M.glassDark, b.x + c2 * 2.6, 3.1 + r * 2.4, 0.18));
      }
    });

    return sc;
  }

  /* =====================================================================
     씬 2 — 부티크 내부
     ===================================================================== */
  var IH = 4.3;
  var IX1 = -10.5, IX2 = 10.5, IZ1 = -8.0, IZ2 = 7.6;
  var BLOCKS = [];

  /* =====================================================================
     공식 브랜드관 부스 — 부티크 안 남동쪽 (네이버 브랜드 커넥트 공식 스토어 4곳)
     ===================================================================== */
  var BRAND_BOOTH = { x: 6.2, z: 5.25 };
  function buildBrandBooth(sc) {
    var g = new T.Group();
    var totalProds = 0;
    HALL.forEach(function (b) { totalProds += b.products.length; });

    /* 바닥 플랫폼(대리석) + 네이비 러그 + 금장 라인 */
    g.add(box(4.8, 0.05, 1.7, M.marbleTop, 0, 0.025, 0));
    g.add(box(4.5, 0.02, 1.4, M.velvetNavy, 0, 0.055, 0.03));
    g.add(box(4.56, 0.012, 0.05, M.goldSoft, 0, 0.07, -0.68));

    /* 뒤판 (네이비 벽) + 걸래받이 + 금장 몰딩 */
    g.add(box(4.6, 2.5, 0.14, M.navy, 0, 1.42, 0.72));
    g.add(box(4.72, 0.18, 0.2, M.navyDeep, 0, 0.09, 0.72));
    g.add(box(4.72, 0.07, 0.24, M.goldSoft, 0, 2.7, 0.72));
    /* 좌우 황동 기둥 */
    [-2.3, 2.3].forEach(function (x) {
      g.add(cyl(0.05, 0.05, 2.68, 12, M.brass, x, 1.34, 0.72));
      g.add(box(0.14, 0.06, 0.14, M.goldSoft, x, 0.05, 0.72));
      g.add(box(0.14, 0.06, 0.14, M.goldSoft, x, 2.7, 0.72));
    });

    /* 상단 간판 — OFFICIAL BRAND HALL */
    var sign = box(4.5, 0.7, 0.1, M.brandBooth, 0, 3.08, 0.68);
    sign.userData.noShadow = 1;
    g.add(sign);
    g.add(box(4.6, 0.05, 0.16, M.goldSoft, 0, 3.45, 0.68));
    [-1.5, 1.5].forEach(function (x) {
      g.add(cyl(0.045, 0.045, 0.12, 8, M.navyDeep, x, 3.58, 0.82));
      var l = cyl(0.07, 0.055, 0.09, 10, M.lampWarm, x, 3.5, 0.82);
      l.userData.noShadow = 1; g.add(l);
    });

    /* 브랜드별 행거 스테이션 4곳 (명패 · 황동 레일 · 브랜드 카드) */
    var xs = [-1.65, -0.55, 0.55, 1.65];
    HALL.slice(0, 4).forEach(function (b, i) {
      var x = xs[i];
      g.add(box(1.02, 0.26, 0.03, std({ map: boothCanvasTex(function () { return brandPlateCanvas(b.name, BRAND_TAG[b.id] || '공식 브랜드 스토어'); }), roughness: 0.55 }), x, 2.34, 0.64));
      var rail = cyl(0.015, 0.015, 0.94, 8, M.brass, x, 1.98, 0.45);
      rail.rotation.z = Math.PI / 2;
      g.add(rail);
      [-0.42, 0.42].forEach(function (o) {
        g.add(cyl(0.012, 0.012, 0.26, 6, M.brass, x + o, 1.85, 0.6));
      });
      var cardMat = std({ map: boothCanvasTex(function () { return brandHangCanvas(b); }), roughness: 0.82 });
      var n = Math.max(1, b.products.length);
      var span = 0.68;
      for (var k = 0; k < n; k++) {
        var cx = x + (n === 1 ? 0 : -span / 2 + (span * k) / (n - 1));
        var card = box(0.3, 0.4, 0.025, cardMat, cx, 1.54, 0.45);
        card.rotation.y = (k % 2 ? -1 : 1) * 0.05;
        g.add(card);
        g.add(cyl(0.005, 0.005, 0.16, 6, M.brass, cx, 1.79, 0.45));
      }
      g.add(cyl(0.035, 0.035, 0.08, 8, M.black, x, 2.52, 0.55));
      var lens = cyl(0.04, 0.04, 0.02, 8, M.lampWarm, x, 2.47, 0.55);
      lens.userData.noShadow = 1; g.add(lens);
    });

    /* 앞쪽 안내 콘솔 (월넛 + 대리석 상판 + 안내 명패) */
    g.add(box(1.9, 0.78, 0.42, M.walnutBig, 0, 0.39, -0.52));
    g.add(box(2.0, 0.06, 0.5, M.marbleTop, 0, 0.81, -0.52));
    g.add(box(1.86, 0.03, 0.44, M.goldSoft, 0, 0.77, -0.52));
    var kioskMat = std({ map: boothCanvasTex(function () { return brandKioskCanvas(HALL.length, totalProds); }), roughness: 0.5, emissive: 0xffffff, emissiveIntensity: 0.32 });
    kioskMat.emissiveMap = kioskMat.map;
    var kiosk = box(1.6, 0.32, 0.03, kioskMat, 0, 0.44, -0.735);
    kiosk.userData.noShadow = 1;
    g.add(kiosk);

    g.position.set(BRAND_BOOTH.x, 0, BRAND_BOOTH.z);
    sc.add(castOn(g));

    /* 부스 전용 조명 */
    var bl = new T.PointLight(0xFFE9CC, 6, 7, 2);
    bl.position.set(BRAND_BOOTH.x, 2.55, BRAND_BOOTH.z - 1.75);
    sc.add(bl);

    BLOCKS.push({ x1: BRAND_BOOTH.x - 2.45, x2: BRAND_BOOTH.x + 2.45, z1: BRAND_BOOTH.z - 0.95, z2: BRAND_BOOTH.z + 0.95 });
  }

  function buildInside() {
    var sc = new T.Scene();
    if (envRT) sc.environment = envRT;
    sc.background = new T.Color(0xF2EDE4);
    sc.fog = new T.Fog(0xF1ECE2, 30, 90);

    /* ---- 조명 ---- */
    sc.add(new T.HemisphereLight(0xFFFAF2, 0xE4DACB, 1.02));
    var sun = new T.DirectionalLight(0xFFF2DF, 1.15);
    sun.position.set(2, 9, 16);
    sun.target.position.set(0, 1, -3);
    sun.castShadow = !MOB;
    if (!MOB) {
      sun.shadow.mapSize.set(1024, 1024);
      sun.shadow.camera.left = -13; sun.shadow.camera.right = 13;
      sun.shadow.camera.top = 13; sun.shadow.camera.bottom = -13;
      sun.shadow.camera.near = 1; sun.shadow.camera.far = 40;
      sun.shadow.bias = -0.0007;
    }
    sc.add(sun); sc.add(sun.target);

    /* ---- 바닥 (대리석) ---- */
    var fl = plane(IX2 - IX1, IZ2 - IZ1, M.marble, 0, 0, (IZ1 + IZ2) / 2, -Math.PI / 2);
    fl.receiveShadow = !MOB; sc.add(fl);
    /* 버건디 카펫 런웨이 + 샴페인 골드 테두리 */
    sc.add(plane(3.86, 13.7, std({ color: 0xD8B78A, roughness: 0.55, metalness: 0.4 }), 0, 0.004, -0.15, -Math.PI / 2));
    sc.add(plane(3.6, 13.44, M.runwayBurg, 0, 0.007, -0.15, -Math.PI / 2));
    [-1.74, 1.74].forEach(function (x) {
      sc.add(plane(0.07, 13.44, M.goldSoft, x, 0.011, -0.15, -Math.PI / 2));
    });

    /* ---- 천장 ---- */
    sc.add(plane(IX2 - IX1, IZ2 - IZ1, M.ivory, 0, IH, (IZ1 + IZ2) / 2, Math.PI / 2));
    sc.add(box(IX2 - IX1 - 1.2, 0.1, IZ2 - IZ1 - 1.2, M.plasterPlain, 0, IH + 0.06, (IZ1 + IZ2) / 2));
    /* 금장 몰딩 */
    [-1.2, 1.2].forEach(function (o) {
      sc.add(box(IX2 - IX1 - 0.6, 0.06, 0.06, M.goldSoft, 0, IH - 0.05, (IZ1 + IZ2) / 2 + o * 3.6));
    });
    /* 코브 조명 */
    sc.add(box(IX2 - IX1 - 0.9, 0.05, 0.08, M.lampSoft, 0, IH - 0.08, IZ1 + 0.5));
    sc.add(box(IX2 - IX1 - 0.9, 0.05, 0.08, M.lampSoft, 0, IH - 0.08, IZ2 - 0.5));

    /* ---- 벽 ---- */
    /* 동·서 벽 */
    sc.add(plane(IZ2 - IZ1, IH, M.plaster, IX1, IH / 2, (IZ1 + IZ2) / 2, 0, Math.PI / 2));
    sc.add(plane(IZ2 - IZ1, IH, M.plaster, IX2, IH / 2, (IZ1 + IZ2) / 2, 0, -Math.PI / 2));
    /* 북쪽 벽 — 네이비 (아우터 존) */
    var nw = plane(IX2 - IX1, IH, M.navy, 0, IH / 2, IZ1 + 0.02);
    nw.receiveShadow = !MOB; sc.add(nw);
    /* 브랜드 레터링 */
    var bw = plane(7.4, 1.39, M.brandWall, 0, 3.42, IZ1 + 0.06);
    bw.userData.noShadow = 1; sc.add(bw);
    /* 걸레받이 · 금장 레일 */
    sc.add(box(IX2 - IX1, 0.16, 0.1, M.navyDeep, 0, 0.08, IZ1 + 0.07));
    sc.add(box(0.1, 0.16, IZ2 - IZ1, M.navyDeep, IX1 + 0.02, 0.08, (IZ1 + IZ2) / 2));
    sc.add(box(0.1, 0.16, IZ2 - IZ1, M.navyDeep, IX2 - 0.02, 0.08, (IZ1 + IZ2) / 2));
    sc.add(box(IX2 - IX1, 0.04, 0.05, M.goldSoft, 0, 2.85, IZ1 + 0.06));

    /* ---- 북쪽 아우터 쇼케이스: 백라이트 니치 3개 ---- */
    var NICHE = [
      { x: -2.35, id: 'm_o6', k: 'MEN · COAT' },
      { x: 0, id: 'm_o9', k: 'MEN · PADDING' },
      { x: 2.35, id: 'f_o12', k: 'WOMEN · SHEARLING' }
    ];
    NICHE.forEach(function (n) {
      var g = new T.Group();
      var w = 1.62, h = 2.02, y0 = 0.62;
      /* 벽에 붙은 백라이트 라이트박스 (벽면 앞으로 튀어나오게) */
      g.add(box(w, h, 0.22, M.navyDeep, 0, y0 + h / 2, 0.11));
      g.add(plane(w - 0.14, h - 0.14, M.nicheBack, 0, y0 + h / 2, 0.23));
      g.add(box(w + 0.14, 0.07, 0.3, M.goldSoft, 0, y0 + h, 0.14));
      g.add(box(w + 0.14, 0.07, 0.3, M.goldSoft, 0, y0, 0.14));
      g.add(box(0.07, h, 0.3, M.goldSoft, -w / 2, y0 + h / 2, 0.14));
      g.add(box(0.07, h, 0.3, M.goldSoft, w / 2, y0 + h / 2, 0.14));
      /* 상품 카드 */
      var card = itemCard(n.id, 1.0);
      card.position.set(0, y0 + h / 2 + 0.02, 0.25);
      g.add(card);
      /* 명패 — 카드 아래 */
      g.add(box(1.0, 0.24, 0.02, std({ map: tex(plateCanvas(item(n.id).n, priceTier(item(n.id).p)), 1, 1) }), 0, y0 + h / 2 - 0.62, 0.26));
      g.position.set(n.x, 0, IZ1 + 0.1);
      sc.add(g);
      /* 니치 조명 */
      var nl = new T.PointLight(0xFFEDD2, 4.5, 4.5, 2);
      nl.position.set(n.x, 2.5, IZ1 + 1.0);
      sc.add(nl);
    });

    /* ---- 아우터 존 페데스탈 3개 ---- */
    NICHE.forEach(function (n, i) {
      var g = new T.Group();
      g.add(box(0.66, 0.9, 0.66, M.marbleTop, 0, 0.45, 0));
      g.add(box(0.72, 0.04, 0.72, M.goldSoft, 0, 0.92, 0));
      g.add(box(0.6, 0.06, 0.6, M.velvetNavy, 0, 0.95, 0));
      var card = itemCard(n.id, 0.42);
      card.position.set(0, 1.2, 0);
      card.rotation.x = -0.22;
      g.add(card);
      g.add(box(0.56, 0.14, 0.02, std({ map: tex(plateCanvas(item(n.id).n, priceTier(item(n.id).p)), 1, 1) }), 0, 0.62, 0.335));
      g.position.set(n.x, 0, -6.85);
      sc.add(castOn(g));
      BLOCKS.push({ x1: n.x - 0.4, x2: n.x + 0.4, z1: -7.25, z2: -6.45 });
    });

    /* ---- 북쪽 아우터 아치 진열대 2개 (딥네이비·샴페인 골드) ---- */
    [
      { x: -7.6, ids: ['f_o10', 'f_o7'] },
      { x: 7.6, ids: ['m_o11', 'm_o12'] }
    ].forEach(function (a) {
      var arch = archDisplay(2.7, 2.35);
      arch.position.set(a.x, 0, IZ1 + 0.14);
      sc.add(arch);
      /* 황동 레일 + 상품 카드 2장 */
      var rail = cyl(0.015, 0.015, 1.8, 8, M.brass, a.x, 2.04, IZ1 + 0.42);
      rail.rotation.z = Math.PI / 2; sc.add(rail);
      a.ids.forEach(function (id, i) {
        var cx = a.x - 0.47 + i * 0.94;
        var card = itemCard(id, 0.6);
        card.position.set(cx, 1.62, IZ1 + 0.44);
        sc.add(card);
        sc.add(cyl(0.005, 0.005, 0.16, 6, M.brass, cx, 1.99, IZ1 + 0.44));
        sc.add(box(0.62, 0.15, 0.02, std({ map: tex(plateCanvas(item(id).n, priceTier(item(id).p)), 1, 1) }), cx, 1.23, IZ1 + 0.45));
      });
      var al = new T.PointLight(0xFFE9CC, 5, 5.5, 2);
      al.position.set(a.x, 2.4, IZ1 + 1.2);
      sc.add(al);
    });

    /* 아우터 존 마네킹 2기 (니치 앞) — 실제 진열 상품 m_o6 카멜 울 코트 · m_o9 블랙 경량 패딩 */
    glbSceneMannequin(sc, { x: -1.45, z: -5.5, parts: [glbPartOfItem('m_o6'), { key: 'trousers', col: '차콜' }, { key: 'oxford', col: '블랙' }] });
    BLOCKS.push({ x1: -1.8, x2: -1.1, z1: -5.85, z2: -5.15 });
    glbSceneMannequin(sc, { x: 1.45, z: -5.5, parts: [glbPartOfItem('m_o9'), { key: 'trousers', col: '라이트그레이' }, { key: 'oxford', col: '블랙' }] });
    BLOCKS.push({ x1: 1.1, x2: 1.8, z1: -5.85, z2: -5.15 });

    /* ---- 여성 존 (서쪽) ---- */
    /* 코트 랙 */
    var wRack1 = apparelRack(['f_o4', 'f_o10', 'f_o5', 'f_o6', 'f_o2', 'f_o1', 'f_o9', 'f_o7'], 3.5);
    wRack1.position.set(-8.3, 0, -4.3); sc.add(castOn(wRack1));
    BLOCKS.push({ x1: -10.1, x2: -6.5, z1: -4.62, z2: -3.98 });
    /* 블라우스·셔츠 랙 */
    var wRack2 = apparelRack(['f_t1', 'f_t2', 'f_t8', 'f_t11', 'f_t12', 'f_t10', 'f_t3', 'f_t7'], 3.5);
    wRack2.position.set(-8.3, 0, -1.0); sc.add(castOn(wRack2));
    BLOCKS.push({ x1: -10.1, x2: -6.5, z1: -1.32, z2: -0.68 });
    /* 니트 랙 */
    var wRack3 = apparelRack(['f_t4', 'f_t5', 'f_t6', 'f_t9', 'f_t13'], 2.7);
    wRack3.position.set(-7.8, 0, 2.45);
    sc.add(castOn(wRack3));
    BLOCKS.push({ x1: -9.2, x2: -6.4, z1: 2.13, z2: 2.77 });
    /* 여성 좌표 테이블 */
    var wTable = foldTable(['f_b3', 'f_b1', 'f_b9'], 1.7, 0.9);
    wTable.position.set(-4.5, 0, -6.4);
    sc.add(wTable);
    BLOCKS.push({ x1: -5.4, x2: -3.6, z1: -6.9, z2: -5.9 });
    /* 여성 클래식 존 — 딥네이비·샴페인 골드 아치 진열대 2개 (서쪽 벽) */
    ['f-trend-1', 'f-cold-1'].forEach(function (id, i) {
      var zc = -2.7 + i * 2.6;
      var arch = archDisplay(2.5, 2.15);
      arch.position.set(IX1 + 0.1, 0, zc);
      arch.rotation.y = Math.PI / 2;
      sc.add(arch);
      var f = lookFrame(id, 1.55);
      f.position.set(IX1 + 0.26, 1.92, zc);
      f.rotation.y = Math.PI / 2;
      sc.add(f);
      /* 아치 머리 위 스포트 */
      sc.add(box(0.1, 0.05, 0.34, M.lampWarm, IX1 + 0.3, 3.74, zc));
    });
    /* 전신 거울 */
    (function () {
      var g = new T.Group();
      g.add(box(0.06, 2.2, 0.9, M.gold, 0, 1.2, 0));
      var mr = plane(0.78, 2.05, M.mirror, 0.04, 1.2, 0, 0, Math.PI / 2);
      mr.userData.noShadow = 1; g.add(mr);
      g.position.set(IX1 + 0.06, 0, 1.85);
      sc.add(castOn(g));
    })();
    /* 여성 신발 선반 (서쪽 벽) */
    (function () {
      var g = new T.Group();
      g.add(box(0.36, 0.05, 2.0, M.marbleTop, 0, 0.78, 0));
      g.add(box(0.32, 0.72, 1.9, M.walnut, 0, 0.37, 0));
      ['f_s1', 'f_s2', 'f_s5', 'f_s6'].forEach(function (id, i) {
        var card = itemCard(id, 0.34);
        card.position.set(0.06, 0.99, -0.66 + i * 0.44);
        card.rotation.y = Math.PI / 2;
        g.add(card);
      });
      g.position.set(IX1 + 0.22, 0, -6.0);
      sc.add(castOn(g));
    })();
    /* 여성 마네킹 — 초콜릿 브라운 벨티드 하프 코트(f_o10) */
    glbSceneMannequin(sc, { x: -9.4, z: 1.3, ry: 0.55, parts: [glbPartOfItem('f_o10'), { key: 'skirt', col: '블랙' }, { key: 'ankle-boot', col: '블랙' }] });
    BLOCKS.push({ x1: -9.75, x2: -9.05, z1: 0.95, z2: 1.65 });

    /* ---- 01 영·트렌디 존 (동쪽) — ⚡ young 신규 상품·룩북 중심으로 진열 ---- */
    /* 남성 영·트렌디 아우터 랙 (크롭 블루종·바시티·보머·숏 패딩) */
    var mRack1 = apparelRack(['m_o15', 'm_o16', 'm_o17', 'm_o18', 'm_o19', 'm_o13', 'm_o14', 'm_tr1'], 3.5);
    mRack1.position.set(8.3, 0, -4.3); sc.add(castOn(mRack1));
    BLOCKS.push({ x1: 6.5, x2: 10.1, z1: -4.62, z2: -3.98 });
    /* 남성 영·트렌디 니트·셔츠 랙 (하프집업 니트·데일리 셔츠·니트) */
    var mRack2 = apparelRack(['m_t14', 'm_t9', 'm_t12', 'm_t4', 'm_t5', 'm_tr2', 'm_t13', 'm_t10'], 3.5);
    mRack2.position.set(8.3, 0, -1.0); sc.add(castOn(mRack2));
    BLOCKS.push({ x1: 6.5, x2: 10.1, z1: -1.32, z2: -0.68 });
    /* 여성 영·트렌디 아우터 랙 (숏 블루종·스웻셔츠·숏 트위드·패딩) */
    var mRack3 = apparelRack(['f_o13', 'f_o14', 'f_o15', 'f_o16', 'f_o17', 'f_o18', 'f_o7', 'f_o8'], 2.7);
    mRack3.position.set(7.8, 0, 2.45);
    sc.add(castOn(mRack3));
    BLOCKS.push({ x1: 6.4, x2: 9.2, z1: 2.13, z2: 2.77 });
    /* 영·트렌디 데님·치노 테이블 */
    var mTable = foldTable(['m_b11', 'm_b10', 'm_b3'], 1.7, 0.9);
    mTable.position.set(4.5, 0, -6.4);
    sc.add(mTable);
    BLOCKS.push({ x1: 3.6, x2: 5.4, z1: -6.9, z2: -5.9 });
    /* 영·트렌디 존 — 딥네이비·샴페인 골드 아치 진열대 2개 (동쪽 벽) · ⚡ young 룩북 */
    ['m-young-3', 'm-young-2'].forEach(function (id, i) {
      var zc = -2.7 + i * 2.6;
      var arch = archDisplay(2.5, 2.15);
      arch.position.set(IX2 - 0.1, 0, zc);
      arch.rotation.y = -Math.PI / 2;
      sc.add(arch);
      var f = lookFrame(id, 1.55);
      f.position.set(IX2 - 0.26, 1.92, zc);
      f.rotation.y = -Math.PI / 2;
      sc.add(f);
      /* 아치 머리 위 스포트 */
      sc.add(box(0.1, 0.05, 0.34, M.lampWarm, IX2 - 0.3, 3.74, zc));
    });
    (function () {
      var g = new T.Group();
      g.add(box(0.06, 2.2, 0.9, M.gold, 0, 1.2, 0));
      var mr = plane(0.78, 2.05, M.mirror, -0.04, 1.2, 0, 0, -Math.PI / 2);
      mr.userData.noShadow = 1; g.add(mr);
      g.position.set(IX2 - 0.06, 0, 1.85);
      sc.add(castOn(g));
    })();
    (function () {
      var g = new T.Group();
      g.add(box(0.36, 0.05, 2.0, M.marbleTop, 0, 0.78, 0));
      g.add(box(0.32, 0.72, 1.9, M.walnut, 0, 0.37, 0));
      ['m_s8', 'm_s3', 'm_s4', 'm_s1'].forEach(function (id, i) {
        var card = itemCard(id, 0.34);
        card.position.set(-0.06, 0.99, -0.66 + i * 0.44);
        card.rotation.y = -Math.PI / 2;
        g.add(card);
      });
      g.position.set(IX2 - 0.22, 0, -6.0);
      sc.add(castOn(g));
    })();
    /* 영·트렌디 마네킹 — 블랙 보머 재킷 출근 캐주얼(m-young-8, m_o19) */
    glbSceneMannequin(sc, { x: 9.4, z: 1.3, ry: -0.55, parts: [glbPartOfItem('m_o19'), { key: 'trousers', col: '라이트그레이' }, { key: 'oxford', col: '블랙' }] });
    BLOCKS.push({ x1: 9.05, x2: 9.75, z1: 0.95, z2: 1.65 });

    /* ---- 중앙 메인 단상 (시즌 대표 코디 — 초콜릿 브라운 하프코트) ---- */
    (function () {
      var g = new T.Group();
      /* 버건디 원형 러그 + 샴페인 골드 링 + 2단 대리석 단상 */
      g.add(cyl(1.62, 1.62, 0.014, 48, M.velvetBurg, 0, 0.012, 0));
      var ring = new T.Mesh(new T.TorusGeometry(1.5, 0.032, 8, 52), M.gold);
      ring.rotation.x = Math.PI / 2; ring.position.y = 0.03; g.add(ring);
      g.add(cyl(1.08, 1.14, 0.15, 44, M.marbleTop, 0, 0.085, 0));
      g.add(cyl(1.1, 1.1, 0.03, 44, M.goldSoft, 0, 0.165, 0));
      g.add(cyl(0.88, 0.92, 0.15, 44, M.marbleTop, 0, 0.25, 0));
      g.add(cyl(0.9, 0.9, 0.025, 44, M.gold, 0, 0.335, 0));
      /* 시즌 대표 마네킹 — 시즌 대표 코디(m-trend-1) 아우터 m_o11 초콜릿 브라운 하프 코트 (실제 CC0 GLB) */
      /* 마네킹을 아치 중앙에서 살짝 오른쪽(+0.14)으로 두고, 왼쪽엔 착용 연출컷 액자와 배지를 나란히 세워 겹침을 없앰 */
      glbSceneMannequin(g, { x: 0.14, y: 0.35, z: 0.12, s: 1.14, parts: [glbPartOfItem('m_o11'), { key: 'trousers', col: '라이트그레이' }, { key: 'oxford', col: '블랙' }] });
      /* 뒤쪽 아치 백드롭 + 왼쪽에 나란히 건 시즌 룩 사진 액자·배지 */
      var arch = archDisplay(2.3, 1.85);
      arch.position.set(0, 0, -0.72);
      g.add(arch);
      var lf = lookFrame('m-trend-1', 0.64, { thin: true });
      lf.position.set(-0.60, 1.50, -0.66);
      g.add(lf);
      g.add(box(0.66, 0.165, 0.02, std({ map: tex(plateCanvas('SEASON LOOK', 'winter 2026'), 1, 1) }), -0.60, 1.12, -0.63));
      g.position.set(0, 0, 0.35);
      sc.add(castOn(g));
      BLOCKS.push({ x1: -1.45, x2: 1.45, z1: -0.8, z2: 1.75 });
    })();
    /* 스툴 2개 */
    var st1 = stool(-1.75, 0.95, M.velvetNavy); sc.add(st1);
    BLOCKS.push({ x1: -1.96, x2: -1.54, z1: 0.74, z2: 1.16 });
    var st2 = stool(1.75, 0.95, M.velvetNavy); sc.add(st2);
    BLOCKS.push({ x1: 1.54, x2: 1.96, z1: 0.74, z2: 1.16 });
    /* 신발 페데스탈 2개 (아일랜드 옆) */
    [{ x: -2.95, id: 'f_s1' }, { x: 2.95, id: 'm_s1' }].forEach(function (s) {
      var v = new T.Group();
      v.add(box(0.52, 0.62, 0.5, M.marbleTop, 0, 0.31, 0));
      v.add(box(0.58, 0.04, 0.56, M.goldSoft, 0, 0.64, 0));
      v.add(box(0.46, 0.03, 0.44, M.velvetNavy, 0, 0.665, 0));
      var card = itemCard(s.id, 0.32);
      card.position.set(0, 0.86, 0.02);
      card.rotation.x = -0.3;
      v.add(card);
      /* 진열대 위 실제 3D 신발 (여성 f_s1 누드 펌프스 · 남성 m_s1 브라운 로퍼) */
      glbShoesPair(v, s.id === 'f_s1' ? 'pump' : 'loafer', item(s.id).col || '', { y: 0.68, z: 0.04, s: 1.05 });
      v.add(box(0.42, 0.11, 0.02, std({ map: tex(plateCanvas(item(s.id).n), 1, 1) }), 0, 0.42, 0.26));
      v.position.set(s.x, 0, 0.55);
      sc.add(castOn(v));
      BLOCKS.push({ x1: s.x - 0.3, x2: s.x + 0.3, z1: 0.28, z2: 0.82 });
    });

    /* ---- 입구 · 로비 (남쪽) ---- */
    /* 웰컴 카운터 */
    (function () {
      var g = new T.Group();
      g.add(box(2.6, 1.0, 0.86, M.walnutBig, 0, 0.5, 0));
      g.add(box(2.72, 0.08, 0.98, M.marbleTop, 0, 1.04, 0));
      g.add(box(2.5, 0.03, 0.88, M.goldSoft, 0, 0.99, 0));
      /* 앞면 세로 몰딩 */
      for (var i = -1.2; i <= 1.21; i += 0.4) {
        g.add(box(0.03, 0.9, 0.04, M.goldSoft, i, 0.5, 0.44));
      }
      /* 황동 램프 */
      g.add(cyl(0.07, 0.09, 0.3, 12, M.brass, -0.85, 1.23, 0));
      var shade = cyl(0.14, 0.2, 0.24, 16, M.lampWarm, -0.85, 1.5, 0);
      shade.userData.noShadow = 1; g.add(shade);
      /* 룩북 한 권 + 명패 */
      g.add(box(0.42, 0.04, 0.3, M.ivory, 0.35, 1.1, 0.1));
      g.add(box(0.42, 0.04, 0.3, M.navyPlain, 0.37, 1.14, 0.08));
      var pl = plane(0.62, 0.15, std({ map: tex(plateCanvas('WELCOME', 'young & classic'), 1, 1) }), 0.75, 1.11, 0.42);
      pl.userData.noShadow = 1; g.add(pl);
      g.position.set(-5.6, 0, 5.0);
      g.rotation.y = Math.PI / 2;
      sc.add(castOn(g));
      BLOCKS.push({ x1: -6.15, x2: -5.05, z1: 3.7, z2: 6.3 });
      var wl = new T.PointLight(0xFFE6C4, 5, 5, 2); wl.position.set(-5.1, 1.9, 5.0); sc.add(wl);
    })();
    /* 시즌 룩북 이젤 */
    (function () {
      var g = new T.Group();
      var f = lookFrame('f-cold-1', 1.32);
      f.position.set(0, 1.5, 0.02);
      f.rotation.x = -0.06;
      g.add(f);
      g.add(box(1.36, 0.05, 0.6, M.walnut, 0, 0.42, 0.04));
      [-0.58, 0.58].forEach(function (x) {
        g.add(box(0.06, 1.4, 0.06, M.walnut, x, 0.7, 0.16));
        g.add(box(0.06, 1.4, 0.06, M.walnut, x, 0.7, -0.14));
      });
      g.add(box(1.2, 0.5, 0.05, std({ map: tex(lookbookHeaderCanvas(), 1, 1) }), 0, 1.95, 0.04));  /* 상단 헤더판 */
      g.position.set(-2.8, 0, 4.4);
      g.rotation.y = 0.5;
      sc.add(castOn(g));
      BLOCKS.push({ x1: -3.6, x2: -2.0, z1: 3.9, z2: 4.95 });
      var el = new T.PointLight(0xFFF0D8, 4, 4.5, 2); el.position.set(-2.8, 2.4, 3.5); sc.add(el);
    })();
    /* 로비 화분 · 우산꽂이 */
    sc.add(plant(-1.9, 6.6, 1.0, true)); BLOCKS.push({ x1: -2.2, x2: -1.6, z1: 6.3, z2: 6.9 });
    sc.add(plant(6.8, 6.4, 0.9, true)); BLOCKS.push({ x1: 6.55, x2: 7.05, z1: 6.15, z2: 6.65 });
    sc.add(plant(-8.9, 6.5, 0.85)); BLOCKS.push({ x1: -9.15, x2: -8.65, z1: 6.25, z2: 6.75 });
    (function () {
      var g = new T.Group();
      g.add(cyl(0.16, 0.18, 0.5, 14, M.brass, 0, 0.25, 0));
      for (var i = 0; i < 3; i++) g.add(cyl(0.014, 0.014, 0.9, 6, M.navyDeep, Math.cos(i * 2.1) * 0.05, 0.62, Math.sin(i * 2.1) * 0.05));
      g.position.set(-1.3, 0, 6.9);
      sc.add(castOn(g));
    })();

    /* ---- 남쪽 유리 외벽 (출입문) ---- */
    var gH = 3.1;
    sc.add(box(IX2 - IX1, 0.2, 0.2, M.navyDeep, 0, 0.1, IZ2 - 0.06));
    sc.add(box(IX2 - IX1, 0.14, 0.2, M.navyDeep, 0, gH + 0.06, IZ2 - 0.06));
    sc.add(plane(IX2 - IX1 - 0.1, gH, M.glass, 0, gH / 2, IZ2 - 0.03, 0, Math.PI));
    for (var gx = IX1 + 1.5; gx < IX2; gx += 1.6) sc.add(box(0.08, gH, 0.14, M.navyDeep, gx, gH / 2, IZ2 - 0.06));
    /* 출입문 (중앙) */
    sc.add(box(0.1, 2.9, 0.18, M.navyDeep, -1.2, 1.45, IZ2 - 0.06));
    sc.add(box(0.1, 2.9, 0.18, M.navyDeep, 1.2, 1.45, IZ2 - 0.06));
    sc.add(box(2.5, 0.12, 0.18, M.navyDeep, 0, 2.9, IZ2 - 0.06));
    sc.add(plane(2.26, 2.72, M.glassDark, 0, 1.42, IZ2 - 0.07, 0, Math.PI));
    sc.add(box(0.05, 0.86, 0.05, M.brass, -0.16, 1.2, IZ2 - 0.2));
    sc.add(box(0.05, 0.86, 0.05, M.brass, 0.16, 1.2, IZ2 - 0.2));
    /* 유리 너머 거리 (간단히) */
    sc.add(plane(50, 16, M.city, 0, 7, 17, 0, Math.PI));
    sc.add(plane(50, 10, M.stone, 0, -0.02, 11, -Math.PI / 2));
    sc.add(box(9, 9, 6, std({ color: 0xDFD8CC, roughness: 0.95 }), -16, 4.5, 13));
    sc.add(box(9, 11, 6, std({ color: 0xE7DFD3, roughness: 0.95 }), 16, 5.5, 13));

    /* ---- 조명 (샹들리에 2기 · 펜던트 · 스포트) ---- */
    [ { x: 0, z: 3.3, r: 0.56 }, { x: 0, z: 0.35, r: 0.56 } ].forEach(function (c) {
      var ch = chandelier(c.x, IH - 1.5, c.z, c.r);
      sc.add(ch);
      var cl = new T.PointLight(0xFFECCB, 14, 11, 2);
      cl.position.set(c.x, IH - 1.75, c.z);
      sc.add(cl);
    });
    var pend = [
      { x: -6.6, z: -2.6, r: 0.36, i: 7 },
      { x: 6.6, z: -2.6, r: 0.36, i: 7 },
      { x: 0, z: -2.9, r: 0.44, i: 12 }
    ];
    pend.forEach(function (p) {
      var pg = pendant(p.x, IH - 1.15, p.z, p.r);
      sc.add(pg);
      var pl2 = new T.PointLight(0xFFE8C8, p.i, 9, 2);
      pl2.position.set(p.x, IH - 1.35, p.z);
      sc.add(pl2);
    });
    /* 중앙 메인 단상 스포트라이트 */
    var pSpot = new T.SpotLight(0xFFF1DC, 26, 14, 0.42, 0.5, 1.3);
    pSpot.position.set(0, IH - 0.35, 0.35);
    pSpot.target.position.set(0, 0.8, 0.47);
    sc.add(pSpot); sc.add(pSpot.target);
    /* 트랙 스포트 (여성·남성 존) */
    [-8.3, 8.3].forEach(function (bx) {
      sc.add(box(0.1, 0.06, 4.6, M.black, bx, IH - 0.05, -2.6));
      for (var i = 0; i < 5; i++) {
        var z = -4.6 + i * 1.0;
        sc.add(cyl(0.06, 0.05, 0.12, 10, M.black, bx, IH - 0.14, z));
        var lens = cyl(0.045, 0.045, 0.02, 10, M.lampWarm, bx, IH - 0.21, z);
        lens.userData.noShadow = 1; sc.add(lens);
      }
    });
    /* 여성·남성 존 보조 조명 */
    [-7.2, 7.2].forEach(function (x) {
      var pl3 = new T.PointLight(0xFFF0DA, 7, 9, 2);
      pl3.position.set(x, 2.9, -4.0); sc.add(pl3);
    });
    var entryFill = new T.PointLight(0xFFF4E2, 6, 10, 2);
    entryFill.position.set(0, 3.0, 4.0); sc.add(entryFill);

    /* ---- 공식 브랜드관 부스 (남동쪽 코너) ---- */
    buildBrandBooth(sc);

    return sc;
  }

  /* =====================================================================
     구역 · 핫스팟
     ===================================================================== */
  var scenes = {}, cur = 'street';
  function sceneFor(name) {
    if (!scenes[name]) scenes[name] = (name === 'street' ? buildStreet() : buildInside());
    return scenes[name];
  }
  try {
    sceneFor('street');
  } catch (err) {
    if (window.console) console.error(err);
    fail(); return;
  }

  /* 외관(거리) — 페이지를 열면 부티크 앞에서 시작하고, 문을 열고 들어가면 입구 존으로 이어집니다. */
  var STREET_PRESET = { id: 'street', scene: 'street',
    pos: [-1.0, 1.7, 13.0], look: [0, 3.3, 0],
    mp: [0.0, 1.7, 15.4], mlook: [0, 3.9, 0] };
  /* 하단 원클릭 구역 점프 네비게이션 — 입구 · 01 영·트렌디 · 02 클래식 아우터 · 03 공식 브랜드관 */
  var ZONES = [
    { id: 'entry', n: '', label: '입구', scene: 'inside',
      pos: [0.3, 1.66, 6.4], look: [0, 1.5, 0.35],
      mp: [0.2, 1.62, 6.7], mlook: [0, 1.42, 0.6] },
    { id: 'young', n: '01', label: '영·트렌디', scene: 'inside',
      pos: [3.3, 1.6, 4.2], look: [9.4, 1.42, -2.6],
      mp: [3.4, 1.56, 4.4], mlook: [9.4, 1.38, -2.4] },
    { id: 'classic', n: '02', label: '클래식 아우터', scene: 'inside',
      /* 시즌 룩북 이젤 블록(x -3.6~-2.0 · z 3.9~4.95) 바깥 — 예전 z 4.2는 블록 안이라 걸어가기(이동)가 막혔습니다 */
      pos: [-3.4, 1.6, 3.32], look: [-9.4, 1.42, -2.6],
      mp: [-3.4, 1.56, 3.5], mlook: [-9.4, 1.38, -2.4] },
    { id: 'brand', n: '03', label: '공식 브랜드관', scene: 'inside',
      pos: [3.2, 1.6, 2.6], look: [6.2, 1.55, 5.85],
      mp: [1.7, 1.56, 0.3], mlook: [6.2, 1.5, 5.85] }
  ];
  var ZONE_ALIAS = { women: 'classic', men: 'young', outer: 'classic', acc: 'entry' };
  function zoneById(id) {
    id = ZONE_ALIAS[id] || id;
    if (id === 'street') return STREET_PRESET;
    for (var zi = 0; zi < ZONES.length; zi++) if (ZONES[zi].id === id) return ZONES[zi];
    return null;
  }

  var AFFIL = '이 링크는 네이버 쇼핑 커넥트·쿠팡 파트너스 활동의 일환으로, 구매가 이루어지면 일정액의 수수료를 제공받습니다.';

  function itemDef(id, kicker, note) {
    var it = item(id);
    return { k: kicker, t: it.n, price: priceTier(it.p), b: note, nv: it.nv, cp: it.cp, comp: '', tag: AFFIL };
  }
  function lookDef(id, kicker, lead) {
    var l = look(id);
    var names = [];
    var nv = '', cp = '';
    for (var i = 0; i < l.items.length; i++) {
      var it = item(l.items[i]);
      if (it.n) names.push(it.n);
      if (!nv && it.nv) nv = it.nv;
      if (!cp && it.cp) cp = it.cp;
    }
    return {
      k: kicker, t: l.t,
      price: '',
      b: (lead ? lead + ' ' : '') + (l.tip || l.reason || ''),
      nv: nv, cp: cp,
      comp: '<b>구성</b> ' + names.join(' · '),
      tag: AFFIL
    };
  }

  var HOTSPOTS = [
    /* ---------- 외관 ---------- */
    /* 거리 화면에서는 입장 버튼 1개만 노출합니다. 쇼윈도 마네킹·유리창 연출은 3D 외관에 그대로 남아 있습니다. */
    { scene: 'street', p: [0, 4.32, 0.25], k: 'ENTRANCE', t: '문을 열고 들어가기', hit: [[0, 1.45, 0.24, 2.5, 2.85, 0.52]],
      b: '황동 손잡이를 잡고 안으로 들어갑니다. 입구 로비에서 시즌 룩북을 먼저 볼 수 있어요.',
      go: 'entry', goLabel: '부티크 안으로 →' },

    /* ---------- 입구 ---------- */
    { scene: 'inside', p: [-5.6, 1.72, 5.0], k: 'WELCOME', t: '웰컴 카운터', hit: [[-5.6, 0.88, 5.0, 1.2, 1.85, 2.72]],
      b: '영앤클래식 3D 쇼룸에 오신 것을 환영합니다. 아래 원클릭 구역 점프 버튼으로 입구 · 01 영·트렌디 · 02 클래식 아우터 · 03 공식 브랜드관을 바로 오갈 수 있습니다. 진열된 코디·상품을 클릭하면 360° 뷰어에서 돌려보고 네이버·쿠팡 제휴 링크로 바로 이동할 수 있어요.',
      home: true, tag: '영앤클래식 · 중년들의 데일리 스타일 가이드' },
    { scene: 'inside', p: [-2.8, 2.3, 4.4], k: 'SEASON LOOKBOOK', t: '시즌 룩북', b: '', look: 'f-cold-1', hit: [[-2.8, 1.25, 4.4, 1.55, 2.3, 0.9, 0.5]],
      lead: '이번 겨울 여성 룩북입니다.' },
    { scene: 'inside', p: [0, 2.98, 7.45], k: 'EXIT', t: '거리로 나가기', b: '부티크 앞 거리(외관)로 돌아갑니다.', hit: [[0, 1.45, 7.47, 2.5, 2.9, 0.3]],
      go: 'street', goLabel: '거리로 →' },

    /* ---------- 여성 존 ---------- */
    { scene: 'inside', p: [-8.3, 1.94, -4.3], k: 'WOMEN · COAT', t: '여성 코트 랙', b: '', item: 'f_o4', hit: [[-8.3, 1.15, -4.3, 3.62, 1.6, 0.56]],
      note: '핸드메이드 카멜 코트. 겨울 출근과 모임을 한 벌로 잇는 가장 안정적인 조합입니다. 안에 검정 터틀넥을 받치면 색 대비로 얼굴이 맑아 보여요.' },
    { scene: 'inside', p: [-8.3, 1.94, -1.0], k: 'WOMEN · BLOUSE', t: '여성 블라우스 · 셔츠 랙', b: '', item: 'f_t1', hit: [[-8.3, 1.15, -1.0, 3.62, 1.6, 0.56]],
      note: '아이보리 실크 블라우스. 재킷 안에 받치면 목선이 정돈돼 보이고, 단독으로 입어도 격식이 살아 있습니다. 아래는 크림 슬랙스로 밝게 두세요.' },
    { scene: 'inside', p: [-7.8, 1.94, 2.45], k: 'WOMEN · KNIT', t: '여성 니트 랙', b: '', item: 'f_t6', hit: [[-7.8, 1.15, 2.45, 2.82, 1.6, 0.56]],
      note: '블랙 터틀넥 니트. 코트·재킷 안쪽 기본으로 가장 많이 쓰이는 한 장입니다. 목을 조이지 않는 것을 고르고, 하의는 네이비나 그레이로 결을 나눠 보세요.' },
    { scene: 'inside', p: [-10.24, 2.58, -2.7], k: 'CLASSIC · ARCH 01', t: '여성 룩북 액자', b: '', look: 'f-trend-1', hsLabel: '클래식 아치 01 · 360°', hit: [[-10.335, 1.7, -2.7, 0.39, 2.6, 2.3]],
      lead: '서쪽 아치 진열대의 룩북 01.' },
    { scene: 'inside', p: [-10.24, 2.58, -0.1], k: 'CLASSIC · ARCH 02', t: '여성 룩북 액자', b: '', look: 'f-cold-1', hsLabel: '클래식 아치 02 · 360°', hit: [[-10.335, 1.7, -0.1, 0.39, 2.6, 2.3]],
      lead: '서쪽 아치 진열대의 룩북 02.' },
    { scene: 'inside', p: [-4.5, 1.4, -6.4], k: 'WOMEN · SKIRT', t: '여성 스커트 · 슬랙스 테이블', b: '', item: 'f_b3', hit: [[-4.5, 0.68, -6.4, 1.86, 1.36, 1.06]],
      note: '블랙 미디 스커트. 무릎 아래로 떨어지는 길이가 가장 안정적입니다. 니트를 안에 넣고 벨트로 허리선만 잡아 주세요.' },
    { scene: 'inside', p: [-10.2, 1.26, -6.0], k: 'WOMEN · SHOES', t: '여성 슈즈 선반', b: '', item: 'f_s1', hit: [[-10.3, 0.7, -6.0, 0.44, 1.32, 2.16]],
      note: '누드 스터드 펌프스. 크림·베이지 팬츠와 이어지면 다리가 길어 보입니다. 겨울에는 블랙 앵클 부츠를 같은 자리에 두고 번갈아 신어 보세요.' },
    { scene: 'inside', p: [-9.4, 1.68, 1.3], k: 'FITTING', t: '여성 마네킹', b: '', item: 'f_o10', hit: [[-9.4, 1.05, 1.3, 1.0, 2.1, 1.0]],
      note: '초콜릿 브라운 벨티드 하프 코트. 벨트는 꽉 조이지 말고 살짝 묶어 허리선만 잡아 주세요. 크림 슬랙스로 아래를 밝게 두면 코트가 무겁지 않아 보입니다.' },

    /* ---------- 01 영·트렌디 존 (동쪽) ---------- */
    { scene: 'inside', p: [8.3, 1.94, -4.3], k: 'YOUNG · OUTER', t: '영·트렌디 아우터 랙', b: '', item: 'm_o15', hit: [[8.3, 1.15, -4.3, 3.62, 1.6, 0.56]],
      note: '차콜 크롭 블루종. 짧은 기장으로 다리선이 길어 보여요. 안에 하프집업 니트를 받치고 중청 와이드 데님으로 내려오면 한층 젊어 보입니다(m-young-1).' },
    { scene: 'inside', p: [8.3, 1.94, -1.0], k: 'YOUNG · KNIT', t: '영·트렌디 니트 랙', b: '', item: 'm_t14', hit: [[8.3, 1.15, -1.0, 3.62, 1.6, 0.56]],
      note: '오트밀 카라 하프집업 니트. 목을 잠그지 않아 편하고, 안에 화이트 티셔츠를 살짝 보이면 캐주얼해 보여요. 청바지·슬랙스 어디에나 어울립니다.' },
    { scene: 'inside', p: [7.8, 1.94, 2.45], k: 'YOUNG · OUTER', t: '영·트렌디 아우터 랙', b: '', item: 'f_o17', hit: [[7.8, 1.15, 2.45, 2.82, 1.6, 0.56]],
      note: '그레이 스웻셔츠. 부드러운 프렌치테리 소재로 편하게 입기 좋아요. 스트라이프 셔츠를 안에 레이어드하고 차콜 슬랙스로 마무리하면 깔끔한 캐주얼이 됩니다(f-young-3).' },
    { scene: 'inside', p: [10.24, 2.58, -2.7], k: 'YOUNG · ARCH 01', t: '영·트렌디 룩북 액자', b: '', look: 'm-young-3', hsLabel: '영·트렌디 아치 01 · 360°', hit: [[10.335, 1.7, -2.7, 0.39, 2.6, 2.3]],
      lead: '동쪽 아치 진열대의 ⚡ 영·트렌디 룩북 01.' },
    { scene: 'inside', p: [10.24, 2.58, -0.1], k: 'YOUNG · ARCH 02', t: '영·트렌디 룩북 액자', b: '', look: 'm-young-2', hsLabel: '영·트렌디 아치 02 · 360°', hit: [[10.335, 1.7, -0.1, 0.39, 2.6, 2.3]],
      lead: '동쪽 아치 진열대의 ⚡ 영·트렌디 룩북 02.' },
    { scene: 'inside', p: [4.5, 1.4, -6.4], k: 'YOUNG · DENIM', t: '영·트렌디 데님 테이블', b: '', item: 'm_b11', hit: [[4.5, 0.68, -6.4, 1.86, 1.36, 1.06]],
      note: '중청 와이드 데님. 일자로 떨어지는 핏이라 블루종·바시티 재킷과 잘 어울립니다. 밑단은 스니커즈 위에 살짝 걸치게 두세요.' },
    { scene: 'inside', p: [10.2, 1.26, -6.0], k: 'YOUNG · SHOES', t: '영·트렌디 스니커즈 선반', b: '', item: 'm_s8', hit: [[10.3, 0.7, -6.0, 0.44, 1.32, 2.16]],
      note: '그레이 레트로 러닝 스니커즈. 데님·조거 어디에나 맞는 데일리 스니커즈입니다. 양말은 톤을 맞춰 어수선해 보이지 않게 하세요.' },
    { scene: 'inside', p: [9.4, 1.68, 1.3], k: 'YOUNG · FITTING', t: '영·트렌디 마네킹', b: '', look: 'm-young-8', hsLabel: '블랙 보머 재킷 출근 캐주얼 · 360°', hit: [[9.4, 1.05, 1.3, 1.0, 2.1, 1.0]],
      lead: '동쪽 영·트렌디 존 마네킹의 ⚡ 코디입니다.' },

    /* ---------- 아우터 쇼케이스 ---------- */
    { scene: 'inside', p: [-2.35, 2.24, -7.8], k: 'SHOWCASE 01', t: '백라이트 니치', b: '', item: 'm_o6', hit: [[-2.35, 1.63, -7.8, 1.8, 2.2, 0.5], [-2.35, 0.9, -6.85, 0.82, 1.5, 0.82], [-1.45, 1.05, -5.5, 1.0, 2.1, 1.0]],
      note: '카멜 울 코트. 겨울 출근과 모임을 한 번에 해결하는 가장 안정적인 아우터입니다. 머플러는 한 번만 둘러 주세요.' },
    { scene: 'inside', p: [0, 2.24, -7.8], k: 'SHOWCASE 02', t: '백라이트 니치', b: '', item: 'm_o9', hit: [[0, 1.63, -7.8, 1.8, 2.2, 0.5], [0, 0.9, -6.85, 0.82, 1.5, 0.82], [1.45, 1.05, -5.5, 1.0, 2.1, 1.0]],
      note: '블랙 경량 패딩. 무겁지 않아 차 안에서도 부담이 없습니다. 니트 위에 입고 데님으로 내려오면 겨울 외출이 편해집니다.' },
    { scene: 'inside', p: [2.35, 2.24, -7.8], k: 'SHOWCASE 03', t: '백라이트 니치', b: '', item: 'f_o12', hit: [[2.35, 1.63, -7.8, 1.8, 2.2, 0.5], [2.35, 0.9, -6.85, 0.82, 1.5, 0.82]],
      note: '카멜 하프 무스탕. 한 벌로 분위기가 바뀌는 아우터입니다. 안에는 검정 터틀넥처럼 단순한 옷을 받쳐야 퍼 질감이 살아납니다.' },
    /* ---------- 중앙 메인 단상 (시즌 대표 코디) ---------- */
    { scene: 'inside', p: [0.14, 2.24, 0.47], k: 'SEASON LOOK', t: '시즌 대표 코디', b: '', look: 'm-trend-1', hsLabel: '시즌 대표 코디 · 360°', hit: [[0.14, 1.28, 0.47, 1.15, 2.35, 1.15], [0, 0.3, 0.35, 1.8, 0.55, 1.8], [-0.6, 1.5, -0.3, 0.78, 1.05, 0.32], [0, 1.55, -0.38, 2.2, 2.5, 0.28]],
      lead: '이번 겨울 중앙 메인 단상의 대표 코디입니다.' },

    /* ---------- 북쪽 아우터 아치 진열대 ---------- */
    { scene: 'inside', p: [-8.07, 2.04, -7.56], k: 'CLASSIC · ARCH', t: '', b: '', item: 'f_o10', hit: [[-8.07, 1.5, -7.56, 0.64, 1.15, 0.42]],
      note: '초콜릿 브라운 벨티드 하프 코트. 허리선을 잡아 주는 벨트로 단정하면서도 분위기가 살아납니다.' },
    { scene: 'inside', p: [-7.13, 2.04, -7.56], k: 'CLASSIC · ARCH', t: '', b: '', item: 'f_o7', hit: [[-7.13, 1.5, -7.56, 0.64, 1.15, 0.42]],
      note: '아이보리 경량 패딩. 가볍고 밝아 겨울 데일리로 편하게 입기 좋습니다.' },
    { scene: 'inside', p: [7.13, 2.04, -7.56], k: 'CLASSIC · ARCH', t: '', b: '', item: 'm_o11', hit: [[7.13, 1.5, -7.56, 0.64, 1.15, 0.42]],
      note: '초콜릿 브라운 하프 코트. 올겨울 남성 코트의 답입니다.' },
    { scene: 'inside', p: [8.07, 2.04, -7.56], k: 'CLASSIC · ARCH', t: '', b: '', item: 'm_o12', hit: [[8.07, 1.5, -7.56, 0.64, 1.15, 0.42]],
      note: '블랙 숏 퍼퍼 재킷. 가볍고 따뜻해 겨울 외출에 어울립니다.' },

    /* ---------- 슈즈 페데스탈 (왼쪽 f_s1 누드 스터드 펌프스 · 오른쪽 m_s1 브라운 페니 로퍼 — 받침대 진열과 같은 상품) ---------- */
    { scene: 'inside', p: [-2.95, 1.08, 0.55], k: 'ACC · SHOES', t: '신발 진열', b: '', item: 'f_s1', hit: [[-2.95, 0.66, 0.55, 0.7, 1.18, 0.68]],
      note: '누드 스터드 펌프스. 크림·베이지 팬츠와 이어지면 다리가 길어 보입니다. 굽이 5cm 안쪽이면 하루 종일 신어도 편합니다.' },
    { scene: 'inside', p: [2.95, 1.08, 0.55], k: 'ACC · SHOES', t: '신발 진열', b: '', item: 'm_s1', hit: [[2.95, 0.66, 0.55, 0.7, 1.18, 0.68]],
      note: '브라운 페니 로퍼. 셔츠와 슬랙스 사이를 자연스럽게 잇습니다. 벨트 색을 로퍼와 맞추면 색이 흩어지지 않아요.' },

    /* ---------- 공식 브랜드관 부스 ---------- */
    { scene: 'inside', p: [6.2, 3.58, 5.25], k: 'NAVER BRAND CONNECT', t: '공식 브랜드관 · 11개 상품', hit: [[6.2, 1.8, 5.25, 4.82, 3.4, 1.72]],
      b: '', mode: 'brand', keep: true, tag: BRAND_NOTE }
  ];

  HOTSPOTS.forEach(function (h) {
    if (h.look) {
      var d = lookDef(h.look, h.k, h.lead);
      h.t = d.t; h.b = (h.b ? h.b + ' ' : '') + d.b; h.nv = d.nv; h.cp = d.cp; h.comp = d.comp; h.tag = h.tag || d.tag; h.price = '';
      h.viewer = true;
    } else if (h.item) {
      var it = item(h.item);
      h.t = it.n;
      h.price = priceTier(it.p);
      h.nv = it.nv; h.cp = it.cp;
      h.tag = h.tag || AFFIL;
      h.comp = '';
      h.viewer = true;
      if (h.note) h.b = h.note;
    }
  });

  /* =====================================================================
     직접 터치(3D 탭) — 라벨(작은 글씨)이 아니라 옷·마네킹·행거·진열대·입구 문을
     손가락/마우스로 누르면 같은 핫스팟이 열리도록 보이지 않는 3D 프록시 상자를 둡니다.
     · 각 HOTSPOTS의 hit: [[cx, cy, cz, w, h, d, ry?], ...] (월드 좌표 · 옷 몸통 전체를 덮음)
     · 지금 보고 있는 씬(cur)의 프록시만 Raycaster로 검사하고, 레이가 만난 것 중 가장 가까운 것을 엽니다.
     · 카메라가 상자 안에 들어온 경우(벽에 바짝 붙음)는 건너뜁니다.
     ===================================================================== */
  var raycaster = new T.Raycaster();
  var pickNdc = new T.Vector2();
  var HITS = { street: [], inside: [] };
  HOTSPOTS.forEach(function (def) {
    if (!def.hit || !HITS[def.scene]) return;
    for (var hi = 0; hi < def.hit.length; hi++) {
      var hb = def.hit[hi];
      var px = new T.Mesh(new T.BoxGeometry(hb[3], hb[4], hb[5]), new T.MeshBasicMaterial({ visible: false }));
      px.position.set(hb[0], hb[1], hb[2]);
      if (hb[6]) px.rotation.y = hb[6];
      px.userData.def = def;
      px.updateMatrixWorld(true);
      px.userData.box = new T.Box3().setFromObject(px);
      HITS[def.scene].push(px);
    }
  });

  function pickHotspot(clientX, clientY) {
    var rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    if (clientX < rect.left || clientX > rect.right || clientY < rect.top || clientY > rect.bottom) return null;
    pickNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    pickNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    camera.updateMatrixWorld(true);
    raycaster.setFromCamera(pickNdc, camera);
    raycaster.far = (cur === 'street') ? 24 : 16;
    var list = HITS[cur] || [];
    if (!list.length) return null;
    var hits = raycaster.intersectObjects(list, false);
    for (var i = 0; i < hits.length; i++) {
      var o = hits[i].object;
      if (o.userData.box && o.userData.box.containsPoint(camera.position)) continue;
      if (hits[i].point.y < 0 || hits[i].point.y > 4.4) continue;
      return o.userData.def;
    }
    return null;
  }

  /* 라벨(DOM 버튼) 클릭과 3D 직접 터치가 똑같이 쓰는 실행 함수 */
  function triggerHotspot(def) {
    if (!def) return;
    if (def.go) { goZone(def.go); return; }
    if (def.mode === 'brand') { openBrandPanel(def.brandId); return; }
    if (def.look || def.item) { openViewer(def); return; }
    openInfo(def);
  }

  /* =====================================================================
     카메라 · 이동
     ===================================================================== */
  var yaw = 0, pitch = 0;
  var pos = new T.Vector3();
  var move = { x: 0, y: 0 };
  var keys = {};
  var tween = null;
  var curZone = 'street';

  function zonePreset(z) { return (W / H < 1 && z.mp) ? z.mp : z.pos; }
  function zoneLook(z) { return (W / H < 1 && z.mlook) ? z.mlook : z.look; }
  function yawPitchTo(from, to) {
    var dx = to[0] - from[0], dy = to[1] - from[1], dz = to[2] - from[2];
    var y = Math.atan2(-dx, -dz);
    var flat = Math.sqrt(dx * dx + dz * dz) || 0.001;
    return [y, Math.atan2(dy, flat)];
  }
  function applyPreset(z, instant) {
    var zp = zonePreset(z), zl = zoneLook(z);
    var yp = yawPitchTo(zp, zl);
    if (instant) {
      pos.set(zp[0], zp[1], zp[2]);
      yaw = yp[0]; pitch = yp[1];
      camera.position.copy(pos);
      camera.rotation.set(pitch, yaw, 0);
      tween = null;
      markDirty();
    } else {
      tween = { t: 0, dur: 0.95, p0: pos.clone(), p1: new T.Vector3(zp[0], zp[1], zp[2]),
        y0: yaw, y1: yp[0], r0: pitch, r1: yp[1] };
    }
  }

  var fade = doc.createElement('div');
  fade.style.cssText = 'position:fixed;inset:0;background:#F3EDE3;opacity:0;pointer-events:none;z-index:25;transition:opacity .26s ease';
  doc.getElementById('stage').appendChild(fade);

  function goZone(id) {
    try { bgmKick(); } catch (e) { }
    var z = zoneById(id);
    if (!z) return;
    curZone = id;
    syncZoneBar();
    closeInfo();
    if (z.scene !== cur) {
      fade.style.opacity = '1';
      setTimeout(function () {
        cur = z.scene;
        applyPreset(z, true);
        fade.style.opacity = '0';
      }, 230);
    } else {
      applyPreset(z, false);
    }
  }
  window.__go = goZone;
  window.__snap = function (id) {
    var z = zoneById(id);
    if (!z) return;
    curZone = id; cur = z.scene;
    applyPreset(z, true);
    syncZoneBar(); closeInfo();
  };
  window.__cam = function () {
    var v = new T.Vector3(); camera.getWorldDirection(v);
    return { pos: pos.toArray(), camPos: camera.position.toArray().map(function (a) { return +a.toFixed(2); }),
      yaw: yaw, pitch: pitch, dir: [+v.x.toFixed(2), +v.y.toFixed(2), +v.z.toFixed(2)], cur: cur, zone: curZone, fov: camera.fov };
  };

  /* ---------------- 조작 ---------------- */
  /* 드래그(둘러보기)와 탭(옷 직접 터치) 구분: 이동 < 10px · 450ms 미만이면 탭 */
  var TAP_PX = 10, TAP_MS = 450;
  function nowMs() { return (window.performance && performance.now) ? performance.now() : Date.now(); }
  function sceneModalOn() { return (bpEl && !bpEl.hidden) || (vmEl && !vmEl.hidden); }
  var drag = { on: false, id: null, x: 0, y: 0, sx: 0, sy: 0, t0: 0, dist: 0 };
  canvas.addEventListener('pointerdown', function (e) {
    drag.on = true; drag.id = e.pointerId; drag.x = e.clientX; drag.y = e.clientY;
    drag.sx = e.clientX; drag.sy = e.clientY; drag.t0 = nowMs(); drag.dist = 0;
    tween = null;
    if (canvas.setPointerCapture) canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', function (e) {
    if (!drag.on || e.pointerId !== drag.id) {
      /* 데스크톱 호버 — 옷·진열(3D 터치 대상) 위에 있으면 손가락 커서 */
      if (!drag.on && e.pointerType !== 'touch' && !sceneModalOn()) {
        var hoverCur = pickHotspot(e.clientX, e.clientY) ? 'pointer' : '';
        if (canvas.style.cursor !== hoverCur) canvas.style.cursor = hoverCur;
      }
      return;
    }
    var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    drag.dist += Math.sqrt(dx * dx + dy * dy);
    drag.x = e.clientX; drag.y = e.clientY;
    yaw -= dx * 0.0034;
    pitch = Math.max(-1.1, Math.min(1.1, pitch - dy * 0.0028));
    markDirty();
  });
  function endDrag(e) {
    if (drag.id !== null && e && e.pointerId !== drag.id) return;
    var wasOn = drag.on;
    drag.on = false; drag.id = null;
    if (!wasOn || !e || e.type === 'pointercancel') return;
    var dt = nowMs() - drag.t0;
    if (drag.dist >= TAP_PX || dt >= TAP_MS) return;   /* 드래그였으면 탭이 아님 */
    if (sceneModalOn()) return;
    var def = pickHotspot(e.clientX, e.clientY);
    if (def) triggerHotspot(def);
  }
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);

  var pad = doc.getElementById('pad');
  var stick = doc.getElementById('stick');
  var padOn = false, padId = null;
  function padMove(e) {
    var r = pad.getBoundingClientRect();
    var dx = (e.clientX - (r.left + r.width / 2)) / (r.width / 2);
    var dy = (e.clientY - (r.top + r.height / 2)) / (r.height / 2);
    var l = Math.sqrt(dx * dx + dy * dy);
    if (l > 1) { dx /= l; dy /= l; }
    move.x = dx; move.y = dy;
    stick.style.transform = 'translate(' + (dx * 24) + 'px,' + (dy * 24) + 'px)';
  }
  pad.addEventListener('pointerdown', function (e) {
    padOn = true; padId = e.pointerId;
    if (pad.setPointerCapture) pad.setPointerCapture(e.pointerId);
    padMove(e); e.preventDefault();
  });
  pad.addEventListener('pointermove', function (e) { if (padOn && e.pointerId === padId) { padMove(e); e.preventDefault(); } });
  function padEnd(e) {
    if (padId !== null && e && e.pointerId !== padId) return;
    padOn = false; padId = null; move.x = 0; move.y = 0;
    stick.style.transform = 'translate(0,0)';
  }
  pad.addEventListener('pointerup', padEnd);
  pad.addEventListener('pointercancel', padEnd);

  window.addEventListener('keydown', function (e) {
    var k = (e.key || '').toLowerCase();
    var modalOn = (bpEl && !bpEl.hidden) || (vmEl && !vmEl.hidden);
    if (!modalOn && ['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].indexOf(k) >= 0) {
      keys[k] = true; e.preventDefault();
    }
    if (k === 'escape') {
      if (vmEl && !vmEl.hidden) closeViewer();
      else if (bpEl && !bpEl.hidden) closeBrandPanel();
      else closeInfo();
    }
  });
  window.addEventListener('keyup', function (e) { keys[(e.key || '').toLowerCase()] = false; });

  function keyVector() {
    var f = 0, s = 0;
    if (keys.w || keys.arrowup) f += 1;
    if (keys.s || keys.arrowdown) f -= 1;
    if (keys.d || keys.arrowright) s += 1;
    if (keys.a || keys.arrowleft) s -= 1;
    return { f: f, s: s };
  }

  var WALK = {
    /* 거리 시작 카메라(데스크톱 z=13.0 · 모바일 z=15.4)를 포함해 첫 화면부터 앞으로 걸어 들어올 수 있게 z2=16.5 */
    street: { x1: -9.2, x2: 9.2, z1: 0.85, z2: 16.5 },
    inside: { x1: -10.1, x2: 10.1, z1: -7.4, z2: 7.2 }
  };
  var BLOCK = { street: [], inside: BLOCKS };
  var R = 0.3;

  function canStand(x, z) {
    var w = WALK[cur];
    if (x < w.x1 || x > w.x2 || z < w.z1 || z > w.z2) return false;
    var list = BLOCK[cur];
    for (var i = 0; i < list.length; i++) {
      var b = list[i];
      if (x > b.x1 - R && x < b.x2 + R && z > b.z1 - R && z < b.z2 + R) return false;
    }
    return true;
  }

  /* =====================================================================
     핫스팟 · 정보 카드
     ===================================================================== */
  var hsLayer = doc.getElementById('hs');
  var hsEls = [];
  HOTSPOTS.forEach(function (def) {
    var el = doc.createElement('button');
    el.className = 'hs' + (def.go ? ' hs-go' : '') + (def.mode === 'brand' ? ' hs-hall' : '');
    el.innerHTML = '<i></i><span></span>';
    el.querySelector('span').textContent = def.go ? def.goLabel : (def.hsLabel || def.t || '');
    el.addEventListener('click', function (ev) {
      ev.preventDefault();
      triggerHotspot(def);
    });
    hsLayer.appendChild(el);
    hsEls.push({ el: el, def: def });
  });
  /* 라벨 크기가 바뀌면(폰트 로딩·문구 변경) 다시 배치 */
  if (window.ResizeObserver) {
    try {
      var hsRO = new ResizeObserver(function () { markDirty(); });
      for (var hri = 0; hri < hsEls.length; hri++) hsRO.observe(hsEls[hri].el);
    } catch (e) { }
  }

  var infoEl = doc.getElementById('info');
  var infoK = doc.getElementById('infoK'), infoT = doc.getElementById('infoT'),
    infoP = doc.getElementById('infoP'), infoB = doc.getElementById('infoB'),
    infoC = doc.getElementById('infoC'), infoR = doc.getElementById('infoR'),
    infoTag = doc.getElementById('infoTag');
  var infoTimer = null;
  doc.getElementById('infoX').addEventListener('click', closeInfo);

  function openInfo(def) {
    infoK.textContent = def.k || '';
    infoT.textContent = def.t || '';
    infoP.innerHTML = def.price ? (def.price + (def.pnum ? ' · 약 ' + fmt(def.pnum) + '원' : '') +
      '<em>예상 가격대 · 실제 가격은 구매처 기준</em>') : '';
    infoP.style.display = def.price ? '' : 'none';
    infoB.textContent = def.b || '';
    infoC.innerHTML = def.comp || '';
    infoC.style.display = def.comp ? '' : 'none';
    infoR.textContent = '';
    if (def.nv) {
      var a = doc.createElement('a');
      a.className = 'p'; a.href = def.nv; a.target = '_blank'; a.rel = 'noopener noreferrer';
      a.textContent = def.nvLabel || '네이버에서 보기';
      infoR.appendChild(a);
    }
    if (def.cp) {
      var b = doc.createElement('a');
      b.className = 'c'; b.href = def.cp; b.target = '_blank'; b.rel = 'noopener noreferrer';
      b.textContent = def.cpLabel || '쿠팡에서 보기';
      infoR.appendChild(b);
    }
    if (def.go) {
      var gb = doc.createElement('button');
      gb.textContent = def.goLabel || '이동';
      gb.onclick = function () { goZone(def.go); };
      infoR.appendChild(gb);
    }
    var home = doc.createElement('a');
    home.href = LINK.home;
    home.textContent = '코디북 홈';
    infoR.appendChild(home);
    infoTag.textContent = def.tag || '';
    infoEl.classList.add('on');
    markDirty();
    if (infoTimer) clearTimeout(infoTimer);
    infoTimer = setTimeout(closeInfo, 13000);
  }
  function closeInfo() {
    if (!infoEl.classList.contains('on')) return;
    infoEl.classList.remove('on');
    if (infoTimer) { clearTimeout(infoTimer); infoTimer = null; }
    markDirty();
  }
  doc.getElementById('guideBtn').addEventListener('click', function () {
    openInfo({
      k: 'YOUNG & CLASSIC · 안내',
      t: '구매 링크 안내',
      b: '쇼룸에 진열된 상품과 코디는 영앤클래식 코디북에 실제로 연결된 상품입니다. 진열된 코디·상품을 클릭하면 360° 뷰어가 열리고, 그 안의 「네이버에서 보기」·「쿠팡에서 보기」를 누르면 그 상품의 제휴 링크로 이동합니다. 표시 가격은 앱과 같은 만 원 단위 예상 가격대이고, 실제 가격·재고는 구매처에서 확인하실 수 있습니다. 상단의 「공식 브랜드관」 버튼에서는 네이버 브랜드 커넥트 공식 스토어 4곳의 상품 11개(실제 할인가·제휴 링크)를 보실 수 있습니다.',
      tag: AFFIL,
      home: true
    });
  });

  /* =====================================================================
     공식 브랜드관 패널 — 4개 공식 스토어 · 11개 상품 · naver.me 제휴 링크
     · 상단 바 「공식 브랜드관」 버튼 · 3D 부스 핫스팟 · 구역 바 03에서 엽니다.
     · 브라우저 뒤로가기(popstate)·ESC·쇼룸으로·✕ 모두 패널을 닫습니다.
     ===================================================================== */
  var bpEl = doc.getElementById('bpanel');
  var bpBody = doc.getElementById('bpanelBody');
  var hallBtn = doc.getElementById('hallBtn');
  var bpLastFocus = null;

  function escHtml(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }
  function won(p) { return Number(p).toLocaleString('ko-KR') + '원'; }

  function brandProdHTML(b, p) {
    var off = p.off || (p.was > p.price ? Math.round((1 - p.price / p.was) * 100) : 0);
    return '<div class="bp-prod">' +
      '<div class="bp-pic"><img src="' + escHtml(p.img) + '?type=f500_500" alt="' + escHtml(p.name) + '" width="300" height="300" loading="lazy" decoding="async"></div>' +
      '<div class="bp-body">' +
        '<p class="bp-name">' + escHtml(p.name) + '</p>' +
        '<p class="bp-price">' +
          (off ? '<span class="bp-off">' + off + '%</span>' : '') +
          '<b>' + won(p.price) + '</b>' +
          (p.was > p.price ? '<del>' + won(p.was) + '</del>' : '') +
        '</p>' +
        '<p class="bp-meta"><span aria-hidden="true">★</span> ' + escHtml(p.rating) + ' · 리뷰 ' + escHtml(p.reviews) + '</p>' +
        '<div class="bp-btns">' +
          '<a class="bp-go" href="' + escHtml(p.url) + '" target="_blank" rel="noopener noreferrer" aria-label="' + escHtml(p.name) + ' 네이버 공식몰에서 보기">네이버 공식몰에서 보기 <span aria-hidden="true">↗</span></a>' +
        '</div>' +
      '</div>' +
    '</div>';
  }

  function brandCardHTML(b) {
    return '<article class="bp-brand" id="bp-brand-' + escHtml(b.id) + '" aria-labelledby="bph-' + escHtml(b.id) + '">' +
      '<div class="bp-bhead">' +
        '<div>' +
          '<p class="bp-bk">공식 브랜드 스토어</p>' +
          '<h2 id="bph-' + escHtml(b.id) + '">' + escHtml(b.name) + '</h2>' +
          '<p class="bp-bstyle">' + escHtml(b.style) + '</p>' +
        '</div>' +
      '</div>' +
      '<p class="bp-point">' + escHtml(b.point) + '</p>' +
      '<div class="bp-prods">' + b.products.map(function (p) { return brandProdHTML(b, p); }).join('') + '</div>' +
    '</article>';
  }

  function renderBrandPanel() {
    if (!bpBody || bpBody.getAttribute('data-done') === '1') return;
    var total = 0;
    HALL.forEach(function (b) { total += b.products.length; });
    bpBody.innerHTML =
      '<section class="bp-intro">' +
        '<p class="bp-eyebrow">NAVER BRAND CONNECT</p>' +
        '<h1>공식 브랜드관</h1>' +
        '<p class="bp-lede">50대 데일리·모임용 가성비 공식 브랜드관 — 네이버 브랜드 커넥트에서 쇼핑 커넥트가 진행 중인 공식 브랜드 스토어 ' + HALL.length + '곳의 대표 상품 ' + total + '개를 모았어요.</p>' +
        '<div class="bp-actions">' +
          '<button type="button" class="p" id="bpBooth">3D 부스로 이동</button>' +
          '<a class="s" href="../">코디북 홈</a>' +
        '</div>' +
      '</section>' +
      '<p class="bp-note">' + escHtml(BRAND_NOTE) + '</p>' +
      HALL.map(brandCardHTML).join('') +
      '<p class="bp-foot">표시된 가격은 2026.12.19 기준 네이버 할인가이며, 실제 판매가·재고·배송비는 이동한 네이버 페이지에서 확인해 주세요. 코디북 상단의 「브랜드관」 탭에서도 같은 상품을 보실 수 있습니다.</p>';
    bpBody.setAttribute('data-done', '1');
    var bb = doc.getElementById('bpBooth');
    if (bb) bb.addEventListener('click', function () {
      closeBrandPanel();
      setTimeout(function () { goZone('brand'); }, 50);
    });
  }

  function openBrandPanel(brandId) {
    if (!bpEl) return;
    renderBrandPanel();
    closeInfo();
    bpLastFocus = doc.activeElement;
    bpEl.hidden = false;
    bpEl.scrollTop = 0;
    if (brandId) {
      var target = doc.getElementById('bp-brand-' + brandId);
      if (target) setTimeout(function () {
        try { target.scrollIntoView({ block: 'start' }); } catch (e) { bpEl.scrollTop = target.offsetTop - 64; }
      }, 30);
    }
    try {
      var st = history.state;
      if (!(st && st.ycShowroom === 1 && st.panel === 'brand')) {
        history.pushState({ ycShowroom: 1, panel: 'brand' }, '');
      }
    } catch (e) { }
    markDirty();
  }

  function doCloseBrand() {
    if (!bpEl || bpEl.hidden) return;
    bpEl.hidden = true;
    if (bpLastFocus && bpLastFocus.focus) { try { bpLastFocus.focus(); } catch (e) { } }
    markDirty();
  }

  function closeBrandPanel() {
    if (!bpEl || bpEl.hidden) return;
    doCloseBrand();
    try {
      var st = history.state;
      if (st && st.ycShowroom === 1 && st.panel === 'brand') history.back();
    } catch (e) { }
  }

  try { history.replaceState({ ycShowroom: 1, panel: null }, ''); } catch (e) { }
  window.addEventListener('popstate', function (ev) {
    var st = ev.state;
    if (st && st.ycShowroom === 1 && st.panel === 'brand') {
      doCloseViewer();
      if (bpEl && bpEl.hidden) openBrandPanel();
    } else if (st && st.ycShowroom === 1 && st.panel === 'viewer') {
      doCloseBrand();
      if (vmEl && vmEl.hidden && lastViewerDef) openViewer(lastViewerDef, true);
    } else {
      doCloseBrand();
      doCloseViewer();
    }
  });
  if (hallBtn) hallBtn.addEventListener('click', function () { openBrandPanel(); });
  var bpBackBtn = doc.getElementById('bpanelBack');
  var bpXBtn = doc.getElementById('bpanelX');
  if (bpBackBtn) bpBackBtn.addEventListener('click', closeBrandPanel);
  if (bpXBtn) bpXBtn.addEventListener('click', closeBrandPanel);

  /* =====================================================================
     360° 뷰어 모달 — 진열된 코디·상품을 클릭하면 열리는 인터랙티브 3D 뷰어
     · Three.js 기본 도형으로 만든 마네킹(외부 CDN·GLB 로딩 없음) → 로딩 실패 없음.
     · WebGL을 못 열면 실제 착장 사진으로 자동 폴백합니다.
     · 네이버(naver.me)·쿠팡 실제 제휴 링크와 대가성 안내 문구를 함께 보여줍니다.
     ===================================================================== */
  var vmEl = doc.getElementById('vmodal');
  var vcCanvas = doc.getElementById('vc');
  var vFallback = doc.getElementById('vFallback');
  var vFallbackImg = doc.getElementById('vFallbackImg');
  var vHint = doc.getElementById('vHint');
  var vLinks = doc.getElementById('vLinks');
  var vK = doc.getElementById('vK'), vN = doc.getElementById('vN'), vP = doc.getElementById('vP');
  var vB = doc.getElementById('vB'), vC = doc.getElementById('vC'), vTag = doc.getElementById('vTag');
  var vAutoBtn = doc.getElementById('vAuto'), vLeftBtn = doc.getElementById('vLeft'), vRightBtn = doc.getElementById('vRight');
  var vmStage = doc.getElementById('vmStage');
  var vModeBox = doc.getElementById('vMode'), vMode3d = doc.getElementById('vMode3d'), vModePhoto = doc.getElementById('vModePhoto');
  var vPhoto = doc.getElementById('vPhoto'), vPhotoImg = doc.getElementById('vPhotoImg'), vNote = doc.getElementById('vNote');
  var lastViewerDef = null;
  var vRenderer = null, vScene = null, vCam = null, vSpin = null, vRaf = 0, vAuto = true;
  var vReady = false, vFailed = false, vTarget = 0, vDrag = null, vLastT = 0;
  var vToken = 0, vHasGLB = false, vPhotoMode = false, vPlaceholder = null;

  var VM_COL = {
    '카멜': 0xB98A56, '초콜릿 브라운': 0x4A3022, '브라운': 0x5A3A26, '네이비': 0x1E2A4A,
    '차콜': 0x34363C, '블랙': 0x1E1F24, '카키': 0xB2A17D, '연청': 0x9DB6D0, '중청': 0x5B7FA6,
    '아이보리': 0xEFE6D6, '크림': 0xEDE3D0,
    '베이지': 0xC8B393, '오트밀': 0xC9BBA2, '그레이': 0x8A8D93, '라이트그레이': 0xB9BBC0,
    '버건디': 0x6E2233, '로즈': 0xB76E79, '샴페인': 0xE3CFA6, '올리브': 0x5E6440,
    '인디고': 0x2C3E66, '다크인디고': 0x222C44, '스카이블루': 0x9CB7D4, '화이트': 0xF7F4EC,
    '실버': 0xC5C9CE, '누드': 0xD6B9A4, '로즈골드': 0xC99A82, '진주': 0xEDE7DD, '라벤더': 0xB7A7C9
  };

  function viewerColors(def) {
    var out = { coat: 0x4A3022, top: 0xE9DFCC, bottom: 0x34363C, shoes: 0x1E1F24, acc: 0x7A2438 };
    if (def.look) {
      var l = look(def.look);
      var ids = l.items || [];
      var c0 = item(ids[0]), c1 = item(ids[1]), c2 = item(ids[2]), c3 = item(ids[3]), c4 = item(ids[4]);
      if (VM_COL[c0.col] != null) out.coat = VM_COL[c0.col];
      if (VM_COL[c1.col] != null) out.top = VM_COL[c1.col];
      if (VM_COL[c2.col] != null) out.bottom = VM_COL[c2.col];
      if (VM_COL[c3.col] != null) out.shoes = VM_COL[c3.col];
      if (VM_COL[c4.col] != null) out.acc = VM_COL[c4.col];
    } else if (def.item) {
      var it = item(def.item);
      var hex = VM_COL[it.col] != null ? VM_COL[it.col] : out.coat;
      if (it.c === 'outer') out.coat = hex;
      else if (it.c === 'top') { out.top = hex; out.coat = 0x2A3450; }
      else if (it.c === 'bottom') { out.bottom = hex; }
      else if (it.c === 'shoes') out.shoes = hex;
      else out.acc = hex;
    }
    return out;
  }

  function makeViewerMannequin(c) {
    var g = new T.Group();
    var mCoat = std({ color: c.coat, roughness: 0.9 });
    var mTop = std({ color: c.top, roughness: 0.9 });
    var mBottom = std({ color: c.bottom, roughness: 0.92 });
    var mShoes = std({ color: c.shoes, roughness: 0.45, metalness: 0.15 });
    var mSkin = std({ color: 0xF2ECE2, roughness: 0.7 });
    /* 다리 · 바지 · 구두 */
    [-0.11, 0.11].forEach(function (x) {
      g.add(cyl(0.085, 0.07, 0.78, 14, mBottom, x, 0.55, 0));
      g.add(box(0.13, 0.085, 0.28, mShoes, x, 0.145, 0.05));
    });
    /* 안쪽 상의 · 코트 원피스형 아우터 */
    var torso = mesh(new T.CylinderGeometry(0.19, 0.26, 0.62, 24), mTop, 0, 1.2, 0);
    torso.scale.z = 0.62; g.add(torso);
    var coat = mesh(new T.CylinderGeometry(0.25, 0.34, 0.92, 26), mCoat, 0, 1.12, 0);
    coat.scale.z = 0.7; g.add(coat);
    var sh = mesh(new T.CylinderGeometry(0.27, 0.22, 0.16, 20), mCoat, 0, 1.58, 0);
    sh.scale.z = 0.62; g.add(sh);
    var colL = box(0.2, 0.1, 0.12, mCoat, -0.07, 1.67, 0.12); colL.rotation.z = 0.3; g.add(colL);
    var colR = box(0.2, 0.1, 0.12, mCoat, 0.07, 1.67, 0.12); colR.rotation.z = -0.3; g.add(colR);
    /* 소매 */
    [-1, 1].forEach(function (s) {
      var sleeve = mesh(new T.CylinderGeometry(0.078, 0.064, 0.74, 12), mCoat, s * 0.29, 1.2, 0.02);
      sleeve.rotation.z = s * 0.14; g.add(sleeve);
    });
    /* 목 · 머리 */
    g.add(cyl(0.055, 0.06, 0.12, 12, mSkin, 0, 1.73, 0));
    var head = mesh(new T.SphereGeometry(0.13, 18, 14), mSkin, 0, 1.92, 0);
    head.scale.set(0.92, 1.1, 0.95); g.add(head);
    /* 머플러(액세서리 색) */
    var scarf = new T.Mesh(new T.TorusGeometry(0.135, 0.056, 10, 22), std({ color: c.acc, roughness: 0.95 }));
    scarf.rotation.x = Math.PI / 2; scarf.position.set(0, 1.66, 0.02); g.add(scarf);
    /* 단추 */
    for (var b = 0; b < 3; b++) g.add(mesh(new T.SphereGeometry(0.017, 8, 6), M.brass, 0.02, 1.45 - b * 0.22, 0.238));
    return g;
  }

  function initViewer() {
    if (vReady) return true;
    if (vFailed) return false;
    try {
      if (!T || !vcCanvas) throw new Error('no three');
      vRenderer = new T.WebGLRenderer({ canvas: vcCanvas, antialias: true, alpha: true });
      vRenderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      if ('outputColorSpace' in vRenderer) vRenderer.outputColorSpace = T.SRGBColorSpace;
      vRenderer.toneMapping = T.ACESFilmicToneMapping;
      vRenderer.toneMappingExposure = 1.05;
      vScene = new T.Scene();
      if (envRT) vScene.environment = envRT;
      vCam = new T.PerspectiveCamera(34, 1, 0.1, 30);
      vCam.position.set(0, 1.42, 4.05);
      vCam.lookAt(0, 1.12, 0);
      vScene.add(new T.HemisphereLight(0xFFF8EC, 0xD8CBB8, 1.05));
      var key = new T.DirectionalLight(0xFFF1DC, 1.5); key.position.set(3, 5, 4); vScene.add(key);
      var rimL = new T.DirectionalLight(0xE4D8FF, 0.7); rimL.position.set(-4, 3, -3); vScene.add(rimL);
      var fill = new T.PointLight(0xFFE7C6, 6, 12, 2); fill.position.set(0, 3.2, 2.4); vScene.add(fill);
      vReady = true;
    } catch (e) { vFailed = true; vReady = false; }
    return vReady;
  }

  function resizeViewer() {
    if (!vRenderer || !vcCanvas) return;
    var stage = vcCanvas.parentNode;
    var w = stage ? stage.clientWidth : 360, h = stage ? stage.clientHeight : 360;
    if (!w || !h) return;
    vRenderer.setSize(w, h, false);
    if (vCam) { vCam.aspect = w / h; vCam.updateProjectionMatrix(); }
  }

  function stopViewerLoop() {
    if (vRaf) { cancelAnimationFrame(vRaf); vRaf = 0; }
    vLastT = 0;
  }

  function startViewerLoop() {
    stopViewerLoop();
    function step(now) {
      if (!vmEl || vmEl.hidden) { vRaf = 0; return; }
      var dt = vLastT ? Math.min(0.05, (now - vLastT) / 1000) : 0.016;
      vLastT = now;
      if (vSpin) {
        if (vAuto && !(vDrag && vDrag.on)) vTarget += dt * 0.55;
        if (vDrag && vDrag.on) vSpin.rotation.y = vTarget;
        else vSpin.rotation.y += (vTarget - vSpin.rotation.y) * Math.min(1, dt * 9);
      }
      if (vRenderer && vScene && vCam && !vPhotoMode) vRenderer.render(vScene, vCam);
      vRaf = requestAnimationFrame(step);
    }
    vRaf = requestAnimationFrame(step);
  }

  /* =====================================================================
     360° 뷰어 — [3D 모델 / 상품 사진·착용 연출컷] 전환 · 실제 CC0 GLB 아웃핏
     ===================================================================== */
  function viewerPhotoSrc(def) {
    var ph = def && def.look ? look(def.look).img : (def && def.item ? item(def.item).img : '');
    return ph ? '../' + ph : '';
  }
  function setViewerMode(mode) {
    vPhotoMode = (mode === 'photo');
    if (vmStage) vmStage.classList.toggle('photo', vPhotoMode);
    if (vPhoto) vPhoto.hidden = !vPhotoMode;
    if (vMode3d) vMode3d.setAttribute('aria-pressed', vPhotoMode ? 'false' : 'true');
    if (vModePhoto) vModePhoto.setAttribute('aria-pressed', vPhotoMode ? 'true' : 'false');
    if (vNote) vNote.hidden = vPhotoMode;
    if (vPhotoMode && vHint) vHint.classList.add('off');
  }
  function syncViewerMode() {
    if (vPhotoMode) { setViewerMode('photo'); return; }
    setViewerMode('3d');
  }
  function viewerHas3D(def) {
    var info = def.look ? glbPartsForLook(def.look) : (def.item ? glbPartsForItem(def.item) : { parts: [] });
    return !!(info.parts && info.parts.length && gltfLoader);
  }

  /* 뷰어 카메라 구도 — 코디(전신)는 기본, 단일 상품은 종류에 맞게 가까이/높이 조정 */
  function setViewerCamera(def) {
    if (!vCam) return;
    var cls = null;
    if (def && def.item) {
      var k = glbViewerKeyForItem(item(def.item));
      if (k && GLB_MODELS[k]) cls = GLB_MODELS[k].cls;
    }
    if (def && def.look) {
      /* 모바일(5:4 등 넓은 스테이지)에서는 같은 세로 화각에서 아래 컨트롤 버튼에 신발이 가리지 않도록 시선을 살짝 아래(0.90)로 */
      var wideLook = vCam.aspect > 1.1;
      vCam.position.set(0, 1.42, 4.05); vCam.lookAt(0, wideLook ? 0.90 : 1.12, 0);
    } else if (cls === 'prop') {
      vCam.position.set(0, 0.86, 2.05); vCam.lookAt(0, 0.40, 0);
    } else if (cls === 'shoes') {
      vCam.position.set(0, 0.80, 2.15); vCam.lookAt(0, 0.30, 0);
    } else if (cls === 'bottom') {
      vCam.position.set(0, 1.02, 3.35); vCam.lookAt(0, 0.82, 0);
    } else if (cls === 'top' || cls === 'outer') {
      vCam.position.set(0, 1.42, 3.55); vCam.lookAt(0, 1.20, 0);
    } else {
      vCam.position.set(0, 1.42, 4.05); vCam.lookAt(0, 1.12, 0);
    }
  }

  function buildViewerScene(def) {
    if (vSpin && vScene) { try { vScene.remove(vSpin); } catch (e) { } }
    vSpin = new T.Group();
    var c = viewerColors(def);
    var photo = def.look ? look(def.look).img : (def.item ? item(def.item).img : '');
    /* 원형 회전 단상 — 대리석 상판 + 골드 링 */
    vSpin.add(cyl(0.86, 0.9, 0.14, 40, M.marbleTop, 0, 0.07, 0));
    var rim = new T.Mesh(new T.TorusGeometry(0.88, 0.028, 8, 40), M.gold);
    rim.rotation.x = Math.PI / 2; rim.position.y = 0.145; vSpin.add(rim);
    /* GLB 로딩 전 임시 — 예전 마네킹을 잠시 보여 주고, 실제 모델이 도착하면 교체 */
    vPlaceholder = new T.Group();
    vPlaceholder.position.y = 0.145;
    var man = makeViewerMannequin(c);
    vPlaceholder.add(man);
    vSpin.add(vPlaceholder);
    /* 실제 CC0 GLB 아웃핏 — 아우터(또는 상품) + 하의 + 신발 (+ 가방·머플러 소품) */
    var modelGroup = new T.Group();
    modelGroup.position.y = 0.143;
    modelGroup.scale.setScalar(1.2);
    vSpin.add(modelGroup);
    vScene.add(vSpin);
    vTarget = 0.45; vSpin.rotation.y = vTarget;
    resizeViewer();
    vHasGLB = false;
    setViewerCamera(def);
    var token = ++vToken;
    var info = def.look ? glbPartsForLook(def.look) : (def.item ? glbPartsForItem(def.item) : { parts: [] });
    var parts = info.parts || [];
    if (vMode3d) vMode3d.disabled = !(parts.length && gltfLoader);
    if (parts.length && gltfLoader) {
      glbFill(modelGroup, parts, {
        token: token,
        done: function (ok) {
          if (token !== vToken) return;
          if (ok) {
            vHasGLB = true;
            if (vPlaceholder && vPlaceholder.parent) vSpin.remove(vPlaceholder);
            vPlaceholder = null;
            syncViewerMode();
            markDirty();
          } else {
            /* 모델을 불러오지 못하면 실제 사진으로 자동 전환 */
            setViewerMode('photo');
          }
        }
      });
    }
  }

  function showViewerFallback(def) {
    stopViewerLoop();
    if (vcCanvas) vcCanvas.hidden = true;
    if (vFallback) vFallback.hidden = false;
    var ph = def.look ? look(def.look).img : (def.item ? item(def.item).img : '');
    if (vFallbackImg) { vFallbackImg.src = ph ? '../' + ph : ''; vFallbackImg.alt = def.t || ''; }
  }

  function openViewer(def, fromHistory) {
    if (!def || !vmEl) return;
    lastViewerDef = def;
    closeInfo();
    if (vK) vK.textContent = def.k || 'YOUNG & CLASSIC';
    if (vN) vN.textContent = def.t || '';
    if (vP) {
      vP.innerHTML = def.price ? (def.price + '<em>예상 가격대 · 실제 가격은 구매처 기준</em>') : '';
      vP.style.display = def.price ? '' : 'none';
    }
    if (vB) vB.textContent = def.b || '';
    if (vC) { vC.innerHTML = def.comp || ''; vC.style.display = def.comp ? '' : 'none'; }
    if (vLinks) {
      vLinks.innerHTML = '';
      if (def.nv) {
        var a = doc.createElement('a');
        a.className = 'p'; a.href = def.nv; a.target = '_blank'; a.rel = 'noopener noreferrer';
        a.textContent = '네이버에서 보기 ↗';
        vLinks.appendChild(a);
      }
      if (def.cp) {
        var b = doc.createElement('a');
        b.className = 'c'; b.href = def.cp; b.target = '_blank'; b.rel = 'noopener noreferrer';
        b.textContent = '쿠팡에서 보기 ↗';
        vLinks.appendChild(b);
      }
    }
    if (vTag) vTag.textContent = def.tag || AFFIL;
    vmEl.hidden = false;
    vmEl.scrollTop = 0;
    if (vHint) vHint.classList.remove('off');
    if (vAutoBtn) vAutoBtn.setAttribute('aria-pressed', vAuto ? 'true' : 'false');
    /* 사진 탭 라벨(단품=상품 사진, 코디=착용 연출컷) + 초기 보기 방식(모든 항목 3D 모델 먼저 — 사진은 탭으로 전환) */
    var photoLabel = def.look ? '착용 연출컷' : '상품 사진';
    if (vModePhoto) vModePhoto.textContent = photoLabel;
    var pSrc = viewerPhotoSrc(def);
    if (vPhotoImg) { if (pSrc) vPhotoImg.src = pSrc; vPhotoImg.alt = (def.t ? def.t + ' ' : '') + photoLabel; }
    setViewerMode('3d');
    var ok = initViewer();
    if (ok) {
      try {
        buildViewerScene(def);
        vcCanvas.hidden = false;
        if (vFallback) vFallback.hidden = true;
        if (vModeBox) vModeBox.hidden = false;
        /* 모든 항목을 3D 모델로 먼저 엽니다. GLB를 전혀 쓸 수 없을 때만 사진으로 대체 */
        if (!(gltfLoader && viewerHas3D(def))) setViewerMode('photo');
        startViewerLoop();
      } catch (e) { ok = false; }
    }
    if (!ok) { if (vModeBox) vModeBox.hidden = true; showViewerFallback(def); }
    if (!fromHistory) {
      try {
        var st = history.state;
        if (!(st && st.ycShowroom === 1 && st.panel === 'viewer')) history.pushState({ ycShowroom: 1, panel: 'viewer' }, '');
      } catch (e) { }
    }
    markDirty();
  }

  function doCloseViewer() {
    if (!vmEl || vmEl.hidden) return;
    vmEl.hidden = true;
    stopViewerLoop();
    if (vDrag) vDrag.on = false;
    markDirty();
  }

  function closeViewer(fromHistory) {
    if (!vmEl || vmEl.hidden) return;
    doCloseViewer();
    if (!fromHistory) {
      try {
        var st = history.state;
        if (st && st.ycShowroom === 1 && st.panel === 'viewer') history.back();
      } catch (e) { }
    }
  }

  if (vcCanvas) {
    vcCanvas.addEventListener('pointerdown', function (e) {
      vDrag = { on: true, id: e.pointerId, x: e.clientX };
      if (vcCanvas.setPointerCapture) vcCanvas.setPointerCapture(e.pointerId);
      if (vHint) vHint.classList.add('off');
      e.preventDefault();
    });
    vcCanvas.addEventListener('pointermove', function (e) {
      if (!vDrag || !vDrag.on || e.pointerId !== vDrag.id) return;
      var dx = e.clientX - vDrag.x; vDrag.x = e.clientX;
      vTarget += dx * 0.012;
    });
    function vEnd(e) { if (vDrag && e && e.pointerId !== vDrag.id) return; if (vDrag) vDrag.on = false; }
    vcCanvas.addEventListener('pointerup', vEnd);
    vcCanvas.addEventListener('pointercancel', vEnd);
  }
  if (vLeftBtn) vLeftBtn.addEventListener('click', function () { vTarget -= Math.PI / 4; if (vHint) vHint.classList.add('off'); });
  if (vRightBtn) vRightBtn.addEventListener('click', function () { vTarget += Math.PI / 4; if (vHint) vHint.classList.add('off'); });
  if (vAutoBtn) vAutoBtn.addEventListener('click', function () {
    vAuto = !vAuto;
    vAutoBtn.setAttribute('aria-pressed', vAuto ? 'true' : 'false');
    if (vHint) vHint.classList.add('off');
  });
  var vmBack = doc.getElementById('vmodalBack'), vmX = doc.getElementById('vmodalX');
  if (vmBack) vmBack.addEventListener('click', function () { closeViewer(); });
  if (vmX) vmX.addEventListener('click', function () { closeViewer(); });
  /* [3D 모델 / 상품 사진·착용 연출컷] 전환 */
  if (vMode3d) vMode3d.addEventListener('click', function () {
    if (vMode3d.disabled) return;
    setViewerMode('3d');
    if (vHasGLB && vPlaceholder && vSpin && vPlaceholder.parent) { vSpin.remove(vPlaceholder); vPlaceholder = null; }
  });
  if (vModePhoto) vModePhoto.addEventListener('click', function () { setViewerMode('photo'); });

  /* =====================================================================
     구역 바
     ===================================================================== */
  var zoneIn = doc.getElementById('zoneIn');
  ZONES.forEach(function (z) {
    var b = doc.createElement('button');
    b.dataset.zone = z.id;
    b.innerHTML = '<small>' + z.n + '</small>' + z.label;
    b.addEventListener('click', function () { goZone(z.id); });
    zoneIn.appendChild(b);
  });
  function syncZoneBar() {
    Array.prototype.forEach.call(zoneIn.children, function (b) {
      b.classList.toggle('on', b.dataset.zone === curZone);
      if (b.dataset.zone === curZone && b.scrollIntoView) {
        try { b.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' }); } catch (e) { }
      }
    });
  }

  /* =====================================================================
     루프
     ===================================================================== */
  var last = 0, tmpV = new T.Vector3(), tmpW = new T.Vector3();
  var LABEL_GAP = 10;   /* 라벨 아래 끝과 진열 상단(o.def.p) 사이 간격(px) */

  function update(dt) {
    var moved = false;
    if ((bpEl && !bpEl.hidden) || (vmEl && !vmEl.hidden)) return false;
    if (tween) {
      tween.t += dt;
      var k = Math.min(1, tween.t / tween.dur);
      var e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      pos.lerpVectors(tween.p0, tween.p1, e);
      var dy = tween.y1 - tween.y0;
      while (dy > Math.PI) dy -= Math.PI * 2;
      while (dy < -Math.PI) dy += Math.PI * 2;
      yaw = tween.y0 + dy * e;
      pitch = tween.r0 + (tween.r1 - tween.r0) * e;
      if (k >= 1) tween = null;
      moved = true;
    } else {
      var kf = keyVector();
      var f = (padOn ? -move.y : 0) + kf.f;
      var s = (padOn ? move.x : 0) + kf.s;
      var len = Math.sqrt(f * f + s * s);
      if (len > 1) { f /= len; s /= len; }
      if (len > 0.02) {
        var speed = 2.5, sn = Math.sin(yaw), cs = Math.cos(yaw);
        var nx = pos.x + (-sn * f + cs * s) * speed * dt;
        var nz = pos.z + (-cs * f - sn * s) * speed * dt;
        if (canStand(nx, pos.z)) pos.x = nx;
        if (canStand(pos.x, nz)) pos.z = nz;
        moved = true;
      }
    }
    camera.position.copy(pos);
    camera.rotation.set(pitch, yaw, 0);
    return moved;
  }

  /* 라벨 가림 판정 — 카메라에서 라벨 앵커(진열 상단)로 가는 시선이 다른 진열(프록시)에 먼저 막히면
     그 라벨은 숨깁니다(뒤쪽 랙 라벨이 앞쪽 옷 사진 위에 겹쳐 보이지 않도록). */
  var occRay = new T.Raycaster();
  function labelOccluded(def) {
    var list = HITS[cur] || [];
    if (!list.length) return false;
    tmpW.fromArray(def.p).sub(camera.position);
    var d = tmpW.length();
    if (d < 0.05) return false;
    tmpW.multiplyScalar(1 / d);
    occRay.set(camera.position, tmpW);
    occRay.far = d - 0.3;
    var hits = occRay.intersectObjects(list, false);
    for (var i = 0; i < hits.length; i++) {
      if (hits[i].object.userData.def === def) continue;
      return true;
    }
    return false;
  }

  function placeHotspots() {
    camera.updateMatrixWorld(true);
    camera.matrixWorldInverse.copy(camera.matrixWorld).invert();
    var narrow = W < 600, pad = 6;
    var cand = [];
    for (var i = 0; i < hsEls.length; i++) {
      var o = hsEls[i], el = o.el;
      if (o.def.scene !== cur) { if (el.style.display !== 'none') el.style.display = 'none'; continue; }
      /* 라벨의 실제 너비·높이를 재어 둡니다(잘림 방지·겹침 판정에 사용) */
      if (el.style.display !== 'none') {
        var wNow = el.offsetWidth, hNow = el.offsetHeight;
        if (wNow) el._w = wNow;
        if (hNow) el._h = hNow;
      } else if (!el._w) {
        el.style.visibility = 'hidden'; el.style.display = '';
        el._w = el.offsetWidth || 110; el._h = el.offsetHeight || 30;
        el.style.display = 'none'; el.style.visibility = '';
      }
      tmpV.fromArray(o.def.p);
      var dist = tmpW.copy(tmpV).sub(pos).length();
      /* 앞쪽 진열에 가려진 뒤쪽 라벨은 표시하지 않습니다 */
      if (labelOccluded(o.def)) {
        if (el.style.display !== 'none') el.style.display = 'none';
        continue;
      }
      tmpV.project(camera);
      var maxD = (cur === 'street') ? 18 : 9.5;
      if (tmpV.z > 1 || tmpV.z < -1 || dist > maxD || Math.abs(tmpV.x) > (narrow ? 0.72 : 0.88) || Math.abs(tmpV.y) > 0.9) {
        if (el.style.display !== 'none') el.style.display = 'none';
        continue;
      }
      var sx = (tmpV.x * 0.5 + 0.5) * W, sy = (-tmpV.y * 0.5 + 0.5) * H;
      var lw = Math.min(el._w || 110, W - pad * 2), lh = el._h || 30;
      /* 라벨은 옷·마네킹 몸통 위가 아니라 "상단 위쪽"에 뜨게 — 앵커 점(o.def.p = 진열 상단)에서
         위로 LABEL_GAP 만큼 띄운 자리에 라벨의 아래 끝을 맞춥니다(아래 몸통은 그대로 보이고 터치됨). */
      var topSafe = MOB ? 68 : 64;
      var cy = sy - LABEL_GAP - lh / 2;
      if (cy - lh / 2 < topSafe) cy = topSafe + lh / 2;   /* 상단 바에 가리지 않도록 */
      /* 모바일 등 좁은 화면에서 라벨이 화면 밖으로 잘리지 않도록 좌우 여백 안으로 붙입니다(여유분 포함) */
      var half = lw / 2 + 6;
      if (sx < half + pad) sx = half + pad;
      if (sx > W - half - pad) sx = W - half - pad;
      cand.push({ el: el, def: o.def, dist: dist, x: sx, y: cy, w: lw, h: lh });
    }
    cand.sort(function (a, b) { return a.dist - b.dist; });
    var shown = 0, boxes = [];
    for (var j = 0; j < cand.length; j++) {
      var c = cand[j];
      var keep = c.def.go || c.def.keep || shown < 3;
      if (keep) {
        for (var k2 = 0; k2 < boxes.length; k2++) {
          var b = boxes[k2];
          /* 라벨 실제 크기 기준으로 겹치는지 판정 */
          if (Math.abs(c.x - b.x) < (c.w + b.w) / 2 + 6 && Math.abs(c.y - b.y) < (c.h + b.h) / 2 + 4) { keep = false; break; }
        }
      }
      if (!keep) { c.el.style.display = 'none'; continue; }
      shown++;
      boxes.push(c);
      if (c.el.style.display === 'none') c.el.style.display = '';
      c.el.style.transform = 'translate(-50%,-50%) translate(' + c.x.toFixed(1) + 'px,' + c.y.toFixed(1) + 'px)';
      c.el.style.opacity = c.dist > 7 ? '0.6' : '1';
    }
  }

  function tick(now) {
    var dt = last ? Math.min(0.1, (now - last) / 1000) : 0.016;
    last = now;
    var moved = update(dt);
    if (moved || dirty) {
      placeHotspots();
      renderer.render(sceneFor(cur), camera);
      dirty = false;
    }
    requestAnimationFrame(tick);
  }

  function onResize() {
    W = window.innerWidth; H = window.innerHeight;
    camera.aspect = W / H;
    camera.fov = (W / H < 1) ? 70 : 60;
    camera.updateProjectionMatrix();
    renderer.setSize(W, H, false);
    if (vmEl && !vmEl.hidden) resizeViewer();
    markDirty();
  }
  window.addEventListener('resize', onResize);
  window.addEventListener('orientationchange', function () { setTimeout(onResize, 220); });

  /* =====================================================================
     시작
     ===================================================================== */
  syncZoneBar();
  applyPreset(STREET_PRESET, true);
  renderer.render(sceneFor(cur), camera);
  try { performance.mark('first-frame'); } catch (e) { }
  requestAnimationFrame(tick);

  setTimeout(function () {
    if (bootEl) bootEl.classList.add('gone');
    setTimeout(function () { if (bootEl && bootEl.parentNode) bootEl.parentNode.removeChild(bootEl); }, 700);
  }, 240);

  var hint = doc.getElementById('hint');
  setTimeout(function () { if (hint) hint.classList.add('off'); }, 8000);

  setTimeout(function () {
    if (curZone === 'street' && !infoEl.classList.contains('on') && W >= 600) {
      var it = item('m_o6');
      openInfo({
        k: 'YOUNG & CLASSIC · 3D SHOWROOM',
        t: '영앤클래식 3D 쇼룸',
        b: '부티크 앞 거리에서 문을 열고 들어가 입구 · 01 영·트렌디 · 02 클래식 아우터 · 03 공식 브랜드관을 둘러보세요. 화면을 드래그하거나 WASD·조이스틱으로 걸어 다니고, 아래 원클릭 구역 점프 버튼으로 바로 이동할 수 있습니다. 진열된 코디를 클릭하면 360° 뷰어가 열립니다. 아래 링크는 오늘의 대표 상품 「' + it.n + '」의 네이버·쿠팡 제휴 링크입니다.',
        nv: it.nv, cp: it.cp,
        nvLabel: it.n + ' 네이버에서 보기', cpLabel: it.n + ' 쿠팡에서 보기',
        tag: AFFIL
      });
    }
  }, 1300);

  try {
    var q = new URLSearchParams(location.search).get('zone');
    if (q) goZone(q);
  } catch (e) { }

  /* 웹폰트가 늦게 와도 간판 글씨가 제 모양이 되도록 한 번 다시 그림 */
  try {
    if (doc.fonts && doc.fonts.ready) {
      doc.fonts.ready.then(function () {
        try {
          TEX.sign.image = signCanvas(); TEX.sign.needsUpdate = true;
          TEX.brandWall.image = brandWallCanvas(); TEX.brandWall.needsUpdate = true;
          TEX.aFrame.image = aFrameCanvas(); TEX.aFrame.needsUpdate = true;
          TEX.brandBooth.image = brandBoothSignCanvas(); TEX.brandBooth.needsUpdate = true;
          for (var bt = 0; bt < boothTex.length; bt++) {
            boothTex[bt].t.image = boothTex[bt].make(); boothTex[bt].t.needsUpdate = true;
          }
          markDirty();
        } catch (e) { }
      });
    }
  } catch (e) { }

  /* 로컬 QA 전용(주소에 ?glbtest=1 을 붙였을 때만) — 코디·상품 뷰어를 직접 열어 봅니다 */
  try {
    if (/[?&]glbtest=1/.test(location.search)) {
      window.__ycTest = {
        look: function (id) { var d = lookDef(id, 'YOUNG & CLASSIC', ''); d.look = id; d.t = look(id).t; openViewer(d); return d.t; },
        item: function (id) { var d = itemDef(id, 'YOUNG & CLASSIC', ''); d.item = id; openViewer(d); return d.t; },
        front: function (a) { vAuto = false; vTarget = (a == null ? 0.22 : a); if (vAutoBtn) vAutoBtn.setAttribute('aria-pressed', 'false'); if (vHint) vHint.classList.add('off'); },
        close: function () { doCloseViewer(); }
      };
    }
  } catch (e) { }
})();
