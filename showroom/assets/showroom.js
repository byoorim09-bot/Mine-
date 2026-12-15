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
    var m = new T.MeshStandardMaterial({ color: fallbackColor || 0xF3EDE1, roughness: 0.86, metalness: 0.02 });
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
  TEX.aFrame = tex(aFrameCanvas(), 1, 1);
  TEX.mat = tex(matCanvas(), 1, 1);
  TEX.woolCream = tex(woolCanvas('#EFE6D6'), 2, 2);
  TEX.woolNavy = tex(woolCanvas('#2A3450'), 2, 2);
  TEX.woolCamel = tex(woolCanvas('#C0A379'), 2, 2);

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
    card: std({ color: 0xFFFDF8, roughness: 0.82 }),
    cardEdge: std({ color: 0xE7DCC8, roughness: 0.7 }),
    mat: std({ map: TEX.mat, roughness: 0.85 }),
    signBoard: std({ map: TEX.sign, roughness: 0.45, emissive: 0xffffff, emissiveIntensity: 0.85, emissiveMap: TEX.sign }),
    brandWall: std({ map: TEX.brandWall, transparent: true, roughness: 0.7, emissive: 0xffffff, emissiveIntensity: 0.5, emissiveMap: TEX.brandWall, depthWrite: false }),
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

  /* ---------- 상품 카드 (흰 매트 + 사진) ---------- */
  function itemCard(id, w) {
    var it = item(id);
    var g = new T.Group();
    var h = w;
    g.add(box(w + 0.022, h + 0.022, 0.012, M.goldSoft, 0, 0, -0.004));
    g.add(box(w + 0.012, h + 0.012, 0.012, M.card, 0, 0, 0.002));
    var p = plane(w, h, imgMat(it.img), 0, 0, 0.011);
    p.userData.noShadow = 1;
    g.add(p);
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

  /* ---------- 의류 랙 (황동 레일 + 상품 카드) ---------- */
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
    /* 상품 카드 */
    var n = ids.length;
    var span = len - 0.42;
    for (var i = 0; i < n; i++) {
      var x = n === 1 ? 0 : -span / 2 + (span * i) / (n - 1);
      var card = itemCard(ids[i], opts.cardW || 0.34);
      card.position.set(x, top - 0.36, 0.02);
      card.rotation.y = (i % 2 ? -1 : 1) * 0.02;
      g.add(card);
      /* 옷걸이 */
      var hook = cyl(0.006, 0.006, 0.1, 6, M.brass, x, top - 0.13, 0.03);
      g.add(hook);
      var bar = box(0.22, 0.008, 0.008, M.brass, x, top - 0.18, 0.03);
      g.add(bar);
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
    /* 중앙 러너 (울) */
    sc.add(plane(3.4, 12.4, M.woolCream, 0, 0.006, -0.6, -Math.PI / 2));
    sc.add(plane(3.8, 12.8, std({ color: 0xCBB89C, roughness: 0.9 }), 0, 0.004, -0.6, -Math.PI / 2));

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

    /* ---- 아우터 존 가운데 낮은 진열대 (접힌 니트) ---- */
    (function () {
      var g = new T.Group();
      g.add(cyl(0.34, 0.38, 0.56, 20, M.walnut, 0, 0.28, 0));
      g.add(cyl(0.62, 0.62, 0.07, 26, M.marbleTop, 0, 0.62, 0));
      g.add(cyl(0.62, 0.6, 0.03, 26, M.goldSoft, 0, 0.575, 0));
      var cols = ['#D8C7AE', '#2A3450', '#4A3324'];
      for (var i = 0; i < 3; i++) {
        var a = i * 2.1;
        for (var j = 0; j < 2 + i; j++) {
          g.add(box(0.36, 0.055, 0.3, std({ color: cols[i], roughness: 0.95 }),
            Math.cos(a) * 0.28, 0.71 + j * 0.058, Math.sin(a) * 0.28));
        }
      }
      var card = itemCard('m_t6', 0.24);
      card.position.set(0, 0.9, 0.34);
      card.rotation.x = -0.32;
      g.add(card);
      g.position.set(0, 0, -4.6);
      sc.add(castOn(g));
      BLOCKS.push({ x1: -0.66, x2: 0.66, z1: -5.26, z2: -3.94 });
    })();
    /* 아우터 존 마네킹 2기 (니치 앞) */
    var of1 = dressForm(M.woolCamel, { coat: true });
    of1.position.set(-1.45, 0, -5.5); sc.add(castOn(of1));
    BLOCKS.push({ x1: -1.8, x2: -1.1, z1: -5.85, z2: -5.15 });
    var of2 = dressForm(M.woolNavy, { coat: true });
    of2.position.set(1.45, 0, -5.5); sc.add(castOn(of2));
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
    /* 여성 룩북 액자 2개 (서쪽 벽) */
    ['f-trend-1', 'f-cold-1'].forEach(function (id, i) {
      var f = lookFrame(id, 1.7);
      f.position.set(IX1 + 0.08, 2.05, -2.6 + i * 2.4);
      f.rotation.y = Math.PI / 2;
      sc.add(f);
      /* 액자 조명 */
      sc.add(box(0.1, 0.05, 0.4, M.lampWarm, IX1 + 0.2, 3.06, -2.6 + i * 2.4));
    });
    /* 전신 거울 */
    (function () {
      var g = new T.Group();
      g.add(box(0.06, 2.2, 0.9, M.gold, 0, 1.2, 0));
      var mr = plane(0.78, 2.05, M.mirror, 0.04, 1.2, 0, 0, Math.PI / 2);
      mr.userData.noShadow = 1; g.add(mr);
      g.position.set(IX1 + 0.06, 0, 1.4);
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
    /* 여성 마네킹 */
    var wf = dressForm(M.woolCamel, { coat: true });
    wf.position.set(-9.4, 0, 1.3); sc.add(castOn(wf));
    BLOCKS.push({ x1: -9.75, x2: -9.05, z1: 0.95, z2: 1.65 });

    /* ---- 남성 존 (동쪽) ---- */
    var mRack1 = apparelRack(['m_t1', 'm_t2', 'm_t3', 'm_t11', 'm_t12', 'm_t4', 'm_t5', 'm_t6'], 3.5);
    mRack1.position.set(8.3, 0, -4.3); sc.add(castOn(mRack1));
    BLOCKS.push({ x1: 6.5, x2: 10.1, z1: -4.62, z2: -3.98 });
    var mRack2 = apparelRack(['m_t5', 'm_t6', 'm_t10', 'm_t13', 'm_t7', 'm_t9', 'm_t8', 'm_tr2'], 3.5);
    mRack2.position.set(8.3, 0, -1.0); sc.add(castOn(mRack2));
    BLOCKS.push({ x1: 6.5, x2: 10.1, z1: -1.32, z2: -0.68 });
    var mRack3 = apparelRack(['m_o4', 'm_o5', 'm_o7', 'm_o11', 'm_o8', 'm_o6', 'm_o3', 'm_o2'], 2.7);
    mRack3.position.set(7.8, 0, 2.45);
    sc.add(castOn(mRack3));
    BLOCKS.push({ x1: 6.4, x2: 9.2, z1: 2.13, z2: 2.77 });
    var mTable = foldTable(['m_b1', 'm_b2', 'm_b3'], 1.7, 0.9);
    mTable.position.set(4.5, 0, -6.4);
    sc.add(mTable);
    BLOCKS.push({ x1: 3.6, x2: 5.4, z1: -6.9, z2: -5.9 });
    ['m-cold-1', 'm-trend-1'].forEach(function (id, i) {
      var f = lookFrame(id, 1.7);
      f.position.set(IX2 - 0.08, 2.05, -2.6 + i * 2.4);
      f.rotation.y = -Math.PI / 2;
      sc.add(f);
      sc.add(box(0.1, 0.05, 0.4, M.lampWarm, IX2 - 0.2, 3.06, -2.6 + i * 2.4));
    });
    (function () {
      var g = new T.Group();
      g.add(box(0.06, 2.2, 0.9, M.gold, 0, 1.2, 0));
      var mr = plane(0.78, 2.05, M.mirror, -0.04, 1.2, 0, 0, -Math.PI / 2);
      mr.userData.noShadow = 1; g.add(mr);
      g.position.set(IX2 - 0.06, 0, 1.4);
      sc.add(castOn(g));
    })();
    (function () {
      var g = new T.Group();
      g.add(box(0.36, 0.05, 2.0, M.marbleTop, 0, 0.78, 0));
      g.add(box(0.32, 0.72, 1.9, M.walnut, 0, 0.37, 0));
      ['m_s1', 'm_s3', 'm_s2', 'm_s6'].forEach(function (id, i) {
        var card = itemCard(id, 0.34);
        card.position.set(-0.06, 0.99, -0.66 + i * 0.44);
        card.rotation.y = -Math.PI / 2;
        g.add(card);
      });
      g.position.set(IX2 - 0.22, 0, -6.0);
      sc.add(castOn(g));
    })();
    var mf = dressForm(M.woolNavy, { coat: true });
    mf.position.set(9.4, 0, 1.3); sc.add(castOn(mf));
    BLOCKS.push({ x1: 9.05, x2: 9.75, z1: 0.95, z2: 1.65 });

    /* ---- 액세서리 라운지 (중앙) ---- */
    (function () {
      var g = new T.Group();
      /* 월넛 베이스 + 대리석 상판 */
      g.add(box(2.3, 0.7, 1.0, M.walnutBig, 0, 0.37, 0));
      g.add(box(2.42, 0.07, 1.12, M.marbleTop, 0, 0.75, 0));
      g.add(box(2.3, 0.03, 1.0, M.goldSoft, 0, 0.71, 0));
      /* 유리 캐노피 */
      g.add(box(2.26, 0.5, 0.96, M.glassCase, 0, 1.02, 0));
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (s) {
        g.add(cyl(0.014, 0.014, 0.52, 8, M.brass, s[0] * 1.1, 1.02, s[1] * 0.45));
      });
      g.add(box(2.36, 0.03, 1.04, M.brass, 0, 1.3, 0));
      /* 가방 카드 */
      var b1 = itemCard('f_a1', 0.42);
      b1.position.set(-0.62, 0.98, 0.06); b1.rotation.x = -0.2; g.add(b1);
      var b2 = itemCard('m_a4', 0.42);
      b2.position.set(-0.1, 0.98, 0.06); b2.rotation.x = -0.2; g.add(b2);
      /* 워치 트레이 */
      g.add(box(0.34, 0.05, 0.24, M.velvetNavy, 0.38, 0.82, 0.08));
      var w1 = itemCard('m_a2', 0.2);
      w1.position.set(0.33, 0.94, 0.08); w1.rotation.x = -0.3; g.add(w1);
      var w2 = itemCard('f_a6', 0.2);
      w2.position.set(0.54, 0.94, 0.08); w2.rotation.x = -0.3; g.add(w2);
      /* 스카프 */
      g.add(box(0.4, 0.1, 0.26, std({ color: 0xC0A379, roughness: 0.95 }), 0.86, 0.84, 0.02));
      var sc2 = itemCard('f_a4', 0.22);
      sc2.position.set(0.86, 0.96, 0.14); sc2.rotation.x = -0.35; g.add(sc2);
      /* 명패 */
      g.add(box(0.7, 0.16, 0.02, std({ map: tex(plateCanvas('ACC · LOUNGE', 'bags · watches'), 1, 1) }), 0, 0.56, 0.51));
      g.position.set(0, 0, -0.3);
      sc.add(castOn(g));
      BLOCKS.push({ x1: -1.28, x2: 1.28, z1: -0.88, z2: 0.28 });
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

    /* ---- 조명 (펜던트 · 스포트) ---- */
    var pend = [
      { x: 0, z: 5.4, r: 0.42, i: 11 },
      { x: 0, z: -2.6, r: 0.5, i: 14 },
      { x: -6.6, z: -2.6, r: 0.36, i: 7 },
      { x: 6.6, z: -2.6, r: 0.36, i: 7 },
      { x: 0, z: 1.6, r: 0.34, i: 8 }
    ];
    pend.forEach(function (p) {
      var pg = pendant(p.x, IH - 1.15, p.z, p.r);
      sc.add(pg);
      var pl2 = new T.PointLight(0xFFE8C8, p.i, 9, 2);
      pl2.position.set(p.x, IH - 1.35, p.z);
      sc.add(pl2);
    });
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

  var ZONES = [
    { id: 'street', n: '01', label: '외관 · 쇼윈도', scene: 'street',
      pos: [-1.0, 1.7, 13.0], look: [0, 3.3, 0],
      mp: [0.0, 1.7, 15.4], mlook: [0, 3.9, 0] },
    { id: 'entry', n: '02', label: '입구 · 로비', scene: 'inside',
      pos: [2.4, 1.62, 6.7], look: [-3.4, 1.45, 2.0],
      mp: [1.7, 1.6, 6.9], mlook: [-3.0, 1.42, 2.1] },
    { id: 'women', n: '03', label: '여성 클래식', scene: 'inside',
      pos: [-3.3, 1.6, 4.3], look: [-9.4, 1.42, -2.6],
      mp: [-3.4, 1.56, 4.4], mlook: [-9.4, 1.38, -2.4] },
    { id: 'men', n: '04', label: '남성 클래식', scene: 'inside',
      pos: [3.3, 1.6, 4.3], look: [9.4, 1.42, -2.6],
      mp: [3.4, 1.56, 4.4], mlook: [9.4, 1.38, -2.4] },
    { id: 'outer', n: '05', label: '아우터 · 니트', scene: 'inside',
      pos: [0, 1.62, -1.3], look: [0, 1.6, -7.4],
      mp: [0, 1.58, 0.9], mlook: [0, 1.56, -7.2] },
    { id: 'acc', n: '06', label: '백 · 슈즈 · 워치', scene: 'inside',
      pos: [0, 1.56, 3.3], look: [0, 1.02, -0.2],
      mp: [0, 1.52, 3.6], mlook: [0, 1.0, -0.1] }
  ];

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
    { scene: 'street', p: [-0.6, 3.62, 0.4], k: 'YOUNG & CLASSIC', t: '영앤클래식 부티크',
      b: '중년의 격을 아는 옷, 영앤클래식의 3D 쇼룸입니다. 쇼윈도 앞에서 문을 열고 들어가 여성·남성 클래식 존과 아우터 쇼케이스, 액세서리 라운지까지 걸어서 둘러보세요.',
      tag: '코디·상품·가격은 영앤클래식 코디북의 실제 데이터입니다.', home: true },
    { scene: 'street', p: [-2.8, 1.8, 0.3], k: 'WINDOW · WOMEN', t: '겨울 쇼윈도 — 여성',
      b: '', look: 'f-trend-1' },
    { scene: 'street', p: [2.8, 1.8, 0.3], k: 'WINDOW · MEN', t: '겨울 쇼윈도 — 남성',
      b: '', look: 'm-cold-1' },
    { scene: 'street', p: [0, 1.5, 0.55], k: 'ENTRANCE', t: '문을 열고 들어가기',
      b: '황동 손잡이를 잡고 안으로 들어갑니다. 입구 로비에서 시즌 룩북을 먼저 볼 수 있어요.',
      go: 'entry', goLabel: '부티크 안으로 →' },

    /* ---------- 입구 ---------- */
    { scene: 'inside', p: [-5.4, 1.35, 5.0], k: 'WELCOME', t: '웰컴 카운터',
      b: '영앤클래식 3D 쇼룸에 오신 것을 환영합니다. 코디는 앱에서 날씨·기분·상황 네 가지만 고르면 세 가지로 골라 드리고, 마음에 드는 옷은 여기서 바로 네이버·쿠팡으로 이어집니다.',
      home: true, tag: '영앤클래식 · 중년들의 데일리 스타일 가이드' },
    { scene: 'inside', p: [-2.8, 1.7, 4.4], k: 'SEASON LOOKBOOK', t: '시즌 룩북', b: '', look: 'f-cold-1',
      lead: '이번 겨울 여성 룩북입니다.' },
    { scene: 'inside', p: [-0.1, 1.45, 7.3], k: 'EXIT', t: '거리로 나가기', b: '부티크 앞 거리(외관)로 돌아갑니다.',
      go: 'street', goLabel: '거리로 →' },

    /* ---------- 여성 존 ---------- */
    { scene: 'inside', p: [-8.3, 1.55, -3.95], k: 'WOMEN · COAT', t: '여성 코트 랙', b: '', item: 'f_o4',
      note: '핸드메이드 카멜 코트. 겨울 출근과 모임을 한 벌로 잇는 가장 안정적인 조합입니다. 안에 검정 터틀넥을 받치면 색 대비로 얼굴이 맑아 보여요.' },
    { scene: 'inside', p: [-8.3, 1.55, -0.65], k: 'WOMEN · BLOUSE', t: '여성 블라우스 · 셔츠 랙', b: '', item: 'f_t1',
      note: '아이보리 실크 블라우스. 재킷 안에 받치면 목선이 정돈돼 보이고, 단독으로 입어도 격식이 살아 있습니다. 아래는 크림 슬랙스로 밝게 두세요.' },
    { scene: 'inside', p: [-6.6, 1.55, 2.15], k: 'WOMEN · KNIT', t: '여성 니트 랙', b: '', item: 'f_t6',
      note: '블랙 터틀넥 니트. 코트·재킷 안쪽 기본으로 가장 많이 쓰이는 한 장입니다. 목을 조이지 않는 것을 고르고, 하의는 네이비나 그레이로 결을 나눠 보세요.' },
    { scene: 'inside', p: [-10.32, 2.05, -2.6], k: 'LOOKBOOK', t: '여성 룩북 액자', b: '', look: 'f-trend-1',
      lead: '벽면 룩북 01.' },
    { scene: 'inside', p: [-10.32, 2.05, -0.2], k: 'LOOKBOOK', t: '여성 룩북 액자', b: '', look: 'f-cold-1',
      lead: '벽면 룩북 02.' },
    { scene: 'inside', p: [-4.5, 1.0, -6.35], k: 'WOMEN · SKIRT', t: '여성 스커트 · 슬랙스 테이블', b: '', item: 'f_b3',
      note: '블랙 미디 스커트. 무릎 아래로 떨어지는 길이가 가장 안정적입니다. 니트를 안에 넣고 벨트로 허리선만 잡아 주세요.' },
    { scene: 'inside', p: [-10.0, 0.95, -6.0], k: 'WOMEN · SHOES', t: '여성 슈즈 선반', b: '', item: 'f_s1',
      note: '누드 스터드 펌프스. 크림·베이지 팬츠와 이어지면 다리가 길어 보입니다. 겨울에는 블랙 앵클 부츠를 같은 자리에 두고 번갈아 신어 보세요.' },
    { scene: 'inside', p: [-9.4, 1.35, 1.3], k: 'FITTING', t: '여성 마네킹', b: '', item: 'f_o10',
      note: '초콜릿 브라운 벨티드 하프 코트. 벨트는 꽉 조이지 말고 살짝 묶어 허리선만 잡아 주세요. 크림 슬랙스로 아래를 밝게 두면 코트가 무겁지 않아 보입니다.' },

    /* ---------- 남성 존 ---------- */
    { scene: 'inside', p: [8.3, 1.55, -3.95], k: 'MEN · SHIRT', t: '남성 셔츠 · 니트 랙', b: '', item: 'm_t2',
      note: '화이트 코튼 셔츠. 세미정장의 기본입니다. 블레이저 안에 받칠 때는 목이 편한 것을 고르고, 소매는 손목뼈가 살짝 보이게 두세요.' },
    { scene: 'inside', p: [8.3, 1.55, -0.65], k: 'MEN · KNIT', t: '남성 니트 랙', b: '', item: 'm_t5',
      note: '차콜 케이블 니트. 코트 안에 받치면 겨울 출근이 가장 단정해집니다. 같은 차콜 코트와 붙이면 어두워 보이니 슬랙스는 네이비로 달리하세요.' },
    { scene: 'inside', p: [6.6, 1.55, 2.15], k: 'MEN · BLAZER', t: '남성 블레이저 · 코트 랙', b: '', item: 'm_o5',
      note: '네이비 블레이저. 경조사와 출근을 함께 해결하는 기본입니다. 단추는 위에서 두 번째까지만 채우면 편하면서도 단정해 보여요.' },
    { scene: 'inside', p: [10.32, 2.05, -2.6], k: 'LOOKBOOK', t: '남성 룩북 액자', b: '', look: 'm-cold-1',
      lead: '벽면 룩북 01.' },
    { scene: 'inside', p: [10.32, 2.05, -0.2], k: 'LOOKBOOK', t: '남성 룩북 액자', b: '', look: 'm-trend-1',
      lead: '벽면 룩북 02.' },
    { scene: 'inside', p: [4.5, 1.0, -6.35], k: 'MEN · SLACKS', t: '남성 슬랙스 테이블', b: '', item: 'm_b1',
      note: '네이비 울 슬랙스. 재킷과 코트 어디에나 맞는 하의입니다. 밑단은 신발 위에 살짝 걸치게, 허리선을 올려 입으면 키가 커 보입니다.' },
    { scene: 'inside', p: [10.0, 0.95, -6.0], k: 'MEN · SHOES', t: '남성 구두 선반', b: '', item: 'm_s3',
      note: '블랙 더비 슈즈. 세미정장에 가장 무난한 구두입니다. 로퍼와 번갈아 신으면 같은 코디도 분위기가 달라집니다.' },
    { scene: 'inside', p: [9.4, 1.35, 1.3], k: 'FITTING', t: '남성 마네킹', b: '', item: 'm_o11',
      note: '초콜릿 브라운 하프 코트. 올겨울 남성 코트의 답입니다. 안에 블랙 터틀넥을 받치고, 슬랙스는 라이트 그레이로 밝게 두면 코트가 무겁지 않습니다.' },

    /* ---------- 아우터 쇼케이스 ---------- */
    { scene: 'inside', p: [-2.35, 1.85, -7.5], k: 'SHOWCASE 01', t: '백라이트 니치', b: '', item: 'm_o6',
      note: '카멜 울 코트. 겨울 출근과 모임을 한 번에 해결하는 가장 안정적인 아우터입니다. 머플러는 한 번만 둘러 주세요.' },
    { scene: 'inside', p: [0, 1.85, -7.5], k: 'SHOWCASE 02', t: '백라이트 니치', b: '', item: 'm_o9',
      note: '블랙 경량 패딩. 무겁지 않아 차 안에서도 부담이 없습니다. 니트 위에 입고 데님으로 내려오면 겨울 외출이 편해집니다.' },
    { scene: 'inside', p: [2.35, 1.85, -7.5], k: 'SHOWCASE 03', t: '백라이트 니치', b: '', item: 'f_o12',
      note: '카멜 하프 무스탕. 한 벌로 분위기가 바뀌는 아우터입니다. 안에는 검정 터틀넥처럼 단순한 옷을 받쳐야 퍼 질감이 살아납니다.' },
    { scene: 'inside', p: [0, 1.15, -4.6], k: 'KNIT TABLE', t: '니트 진열 테이블', b: '', look: 'm-trend-1',
      lead: '이번 주 진열 코디.' },

    /* ---------- 액세서리 라운지 ---------- */
    { scene: 'inside', p: [-0.9, 1.52, -0.3], k: 'ACC · BAG', t: '가방 진열', b: '', item: 'f_a1',
      note: '베이지 레더 토트백. 크림·카멜 코트와 자연스럽게 이어집니다. 어깨에 걸 수 있는 스트랩이 있는 것을 고르면 출퇴근이 편해요.' },
    { scene: 'inside', p: [-0.25, 1.28, -0.3], k: 'ACC · BAG', t: '가방 진열', b: '', item: 'm_a4',
      note: '브라운 레더 브리프백. 세미정장에 맞는 크기입니다. 서류와 노트북이 들어가는지 확인하고, 코트 색과 너무 가깝지 않게 고르세요.' },
    { scene: 'inside', p: [0.42, 1.5, -0.3], k: 'ACC · WATCH', t: '워치 트레이', b: '', item: 'm_a2',
      note: '실버 클래식 워치. 블레이저 소매 아래에서 은은하게 보이는 정도가 좋습니다. 손목이 가는 편이면 케이스 38~40mm가 자연스러워요.' },
    { scene: 'inside', p: [0.92, 1.28, -0.3], k: 'ACC · SCARF', t: '머플러 · 스카프', b: '', item: 'f_a4',
      note: '카멜 캐시미어 머플러. 카멜 코트와는 한 톤 밝게, 차콜 코트와는 색 대비를 살려 목에 두르세요.' },
    { scene: 'inside', p: [-2.95, 1.05, 0.55], k: 'ACC · SHOES', t: '신발 진열', b: '', item: 'f_s5',
      note: '블랙 앵클 부츠. 겨울 여성 코디의 마무리입니다. 굽이 5cm 안쪽이면 하루 종일 신어도 편합니다.' },
    { scene: 'inside', p: [2.95, 1.05, 0.55], k: 'ACC · SHOES', t: '신발 진열', b: '', item: 'm_s1',
      note: '브라운 페니 로퍼. 셔츠와 슬랙스 사이를 자연스럽게 잇습니다. 벨트 색을 로퍼와 맞추면 색이 흩어지지 않아요.' }
  ];

  HOTSPOTS.forEach(function (h) {
    if (h.look && !h.b) {
      var d = lookDef(h.look, h.k, h.lead);
      h.t = d.t; h.b = d.b; h.nv = d.nv; h.cp = d.cp; h.comp = d.comp; h.tag = h.tag || d.tag; h.price = '';
    } else if (h.item) {
      var it = item(h.item);
      h.t = it.n;
      h.price = priceTier(it.p);
      h.nv = it.nv; h.cp = it.cp;
      h.tag = h.tag || AFFIL;
      h.comp = '';
      if (h.note) h.b = h.note;
    }
  });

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
    var z = null;
    for (var i = 0; i < ZONES.length; i++) if (ZONES[i].id === id) z = ZONES[i];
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
    for (var i = 0; i < ZONES.length; i++) {
      if (ZONES[i].id === id) {
        curZone = id; cur = ZONES[i].scene;
        applyPreset(ZONES[i], true);
        syncZoneBar(); closeInfo();
      }
    }
  };
  window.__cam = function () {
    var v = new T.Vector3(); camera.getWorldDirection(v);
    return { pos: pos.toArray(), camPos: camera.position.toArray().map(function (a) { return +a.toFixed(2); }),
      yaw: yaw, pitch: pitch, dir: [+v.x.toFixed(2), +v.y.toFixed(2), +v.z.toFixed(2)], cur: cur, zone: curZone, fov: camera.fov };
  };

  /* ---------------- 조작 ---------------- */
  var drag = { on: false, id: null, x: 0, y: 0 };
  canvas.addEventListener('pointerdown', function (e) {
    drag.on = true; drag.id = e.pointerId; drag.x = e.clientX; drag.y = e.clientY;
    tween = null;
    if (canvas.setPointerCapture) canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', function (e) {
    if (!drag.on || e.pointerId !== drag.id) return;
    var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    drag.x = e.clientX; drag.y = e.clientY;
    yaw -= dx * 0.0034;
    pitch = Math.max(-1.1, Math.min(1.1, pitch - dy * 0.0028));
    markDirty();
  });
  function endDrag(e) {
    if (drag.id !== null && e && e.pointerId !== drag.id) return;
    drag.on = false; drag.id = null;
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
    if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].indexOf(k) >= 0) {
      keys[k] = true; e.preventDefault();
    }
    if (k === 'escape') closeInfo();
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
    street: { x1: -9.2, x2: 9.2, z1: 0.85, z2: 8.8 },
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
    el.className = 'hs' + (def.go ? ' hs-go' : '');
    el.innerHTML = '<i></i><span></span>';
    el.querySelector('span').textContent = def.go ? def.goLabel : (def.t || '');
    el.addEventListener('click', function (ev) {
      ev.preventDefault();
      if (def.go) { goZone(def.go); return; }
      openInfo(def);
    });
    hsLayer.appendChild(el);
    hsEls.push({ el: el, def: def });
  });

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
      a.textContent = '네이버에서 보기';
      infoR.appendChild(a);
    }
    if (def.cp) {
      var b = doc.createElement('a');
      b.className = 'c'; b.href = def.cp; b.target = '_blank'; b.rel = 'noopener noreferrer';
      b.textContent = '쿠팡에서 보기';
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
      b: '쇼룸에 진열된 상품과 코디는 영앤클래식 코디북에 실제로 연결된 상품입니다. 카드의 「네이버에서 보기」·「쿠팡에서 보기」를 누르면 그 상품의 제휴 링크로 이동합니다. 표시 가격은 앱과 같은 만 원 단위 예상 가격대이고, 실제 가격·재고는 구매처에서 확인하실 수 있습니다.',
      tag: AFFIL,
      home: true
    });
  });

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

  function update(dt) {
    var moved = false;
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

  function placeHotspots() {
    camera.updateMatrixWorld(true);
    camera.matrixWorldInverse.copy(camera.matrixWorld).invert();
    var cand = [];
    for (var i = 0; i < hsEls.length; i++) {
      var o = hsEls[i], el = o.el;
      if (o.def.scene !== cur) { if (el.style.display !== 'none') el.style.display = 'none'; continue; }
      tmpV.fromArray(o.def.p);
      var dist = tmpW.copy(tmpV).sub(pos).length();
      tmpV.project(camera);
      var maxD = (cur === 'street') ? 18 : 9.5;
      if (tmpV.z > 1 || tmpV.z < -1 || dist > maxD || Math.abs(tmpV.x) > (W < 600 ? 0.72 : 0.88) || Math.abs(tmpV.y) > 0.9) {
        if (el.style.display !== 'none') el.style.display = 'none';
        continue;
      }
      cand.push({ el: el, def: o.def, dist: dist, x: (tmpV.x * 0.5 + 0.5) * W, y: (-tmpV.y * 0.5 + 0.5) * H });
    }
    cand.sort(function (a, b) { return a.dist - b.dist; });
    var shown = 0, px = [], py = [];
    for (var j = 0; j < cand.length; j++) {
      var c = cand[j];
      var keep = c.def.go || shown < 3;
      if (keep) {
        for (var k2 = 0; k2 < px.length; k2++) {
          if (Math.abs(c.x - px[k2]) < (W < 600 ? 112 : 180) && Math.abs(c.y - py[k2]) < 38) { keep = false; break; }
        }
      }
      if (!keep) { c.el.style.display = 'none'; continue; }
      shown++;
      px.push(c.x); py.push(c.y);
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
    markDirty();
  }
  window.addEventListener('resize', onResize);
  window.addEventListener('orientationchange', function () { setTimeout(onResize, 220); });

  /* =====================================================================
     시작
     ===================================================================== */
  syncZoneBar();
  applyPreset(ZONES[0], true);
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
        b: '부티크 앞 거리에서 문을 열고 들어가 여성·남성 클래식 존과 아우터 쇼케이스, 액세서리 라운지까지 걸어서 둘러보세요. 화면을 드래그하거나 조이스틱으로 이동하고, 아래 구역 버튼으로 바로 이동할 수 있습니다.',
        nv: it.nv, cp: it.cp,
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
          markDirty();
        } catch (e) { }
      });
    }
  } catch (e) { }
})();
