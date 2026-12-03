/* Fondo dither: tramado ordenado Bayer 4x4 con píxeles cuadrados grandes,
   masas tipo nube que se desplazan despacio y un foco que sigue al ratón.
   Basado en la receta "dither-background" (MengTo/Skills), adaptado a la paleta
   naranja fuego / obsidiana y limitado al elemento que lo contiene. */
(function () {
  'use strict';

  var BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(function (v) { return (v + 0.5) / 16; });

  // De obsidiana a naranja fuego y un brillo melocotón muy escaso.
  var PALETTES = {
    obsidian: [[18, 18, 18], [28, 22, 20], [48, 28, 22], [96, 40, 24], [170, 64, 34], [228, 87, 46], [246, 180, 143]],
    fire: [[228, 87, 46], [214, 78, 40], [196, 68, 34], [160, 54, 28], [110, 38, 22], [48, 22, 16], [18, 18, 18]]
  };
  function toRgb(list) { return list.map(function (c) { return 'rgb(' + c[0] + ',' + c[1] + ',' + c[2] + ')'; }); }

  function smoothstep(a, b, v) { var t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); }
  function hash(x, y) { var v = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123; return v - Math.floor(v); }
  function vnoise(x, y) {
    var ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
    var ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
    var a = hash(ix, iy), b = hash(ix + 1, iy), c = hash(ix, iy + 1), d = hash(ix + 1, iy + 1);
    return a * (1 - ux) * (1 - uy) + b * ux * (1 - uy) + c * (1 - ux) * uy + d * ux * uy;
  }
  function fbm(x, y) {
    var v = 0, amp = 0.5, f = 1;
    for (var o = 0; o < 4; o++) { v += vnoise(x * f, y * f) * amp; f *= 2.02; amp *= 0.5; }
    return v;
  }

  /**
   * initDither(canvas, opts) -> function stop()
   * opts.cell: tamaño de celda en px (por defecto 7)
   * opts.focusX / focusY: centro de la masa principal, de -1 a 1 (por defecto 0.45, -0.05)
   * opts.interactive: el foco sigue al ratón (por defecto true)
   * opts.palette: 'obsidian' (por defecto) o 'fire'
   * opts.mass: cuánto pesan las nubes de color de fondo (1 por defecto; menos = más color base)
   * opts.glow / opts.glowR: intensidad y radio del foco del ratón (0.35 y 0.38 por defecto)
   */
  function initDither(canvas, opts) {
    opts = opts || {};
    if (!canvas || !canvas.getContext) return function () {};
    var ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return function () {};

    var host = canvas.parentElement;
    var PALETTE = toRgb(PALETTES[opts.palette] || PALETTES.obsidian);
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var cell = opts.cell || 7;
    var focusX = opts.focusX != null ? opts.focusX : 0.45;
    var focusY = opts.focusY != null ? opts.focusY : -0.05;
    var interactive = opts.interactive !== false && !reduce;
    var mass = opts.mass != null ? opts.mass : 1;
    var glowK = opts.glow != null ? opts.glow : 0.35, glowR = opts.glowR || 0.38;
    var w = 1, h = 1, cols = 1, rows = 1, raf = 0, visible = true, last = 0;
    var mx = 9, my = 9, tmx = 9, tmy = 9; // ratón fuera por defecto

    function resize() {
      var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      w = Math.max(1, host.clientWidth); h = Math.max(1, host.clientHeight);
      canvas.width = Math.floor(w * dpr); canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cols = Math.ceil(w / cell); rows = Math.ceil(h / cell);
    }

    function field(x, y, t) {
      var nx = (x / cols - 0.5) * 2, ny = (y / rows - 0.5) * 2;
      var aspect = w / h;
      var dx = (nx - focusX) * aspect * 0.55, dy = ny - focusY;
      var dist = Math.sqrt(dx * dx + dy * dy * 1.1);
      var vignette = 1 - smoothstep(0.15, 1.25, dist);
      var drift = reduce ? 0 : t * 0.05;
      var wave = Math.sin(nx * 2.6 + ny * 1.3 + drift) * 0.16 + Math.sin(nx * -1.5 + ny * 3.6 - drift * 0.8) * 0.12;
      var cloud = fbm(nx * 1.4 + drift * 0.18, ny * 1.4 - drift * 0.09);
      var ridge = smoothstep(0.42, 0.95, cloud + wave);
      var glow = 0;
      if (interactive) {
        var gx = (nx - mx) * aspect * 0.55, gy = ny - my;
        glow = smoothstep(glowR, 0, Math.sqrt(gx * gx + gy * gy)) * glowK;
      }
      return Math.max(0, Math.min(1, (ridge * vignette * 0.95 + vignette * 0.12) * mass + glow));
    }

    function draw(t) {
      ctx.fillStyle = PALETTE[0];
      ctx.fillRect(0, 0, w, h);
      var n = PALETTE.length;
      for (var y = 0; y < rows; y++) {
        for (var x = 0; x < cols; x++) {
          var b = field(x, y, t);
          var th = BAYER[(y & 3) * 4 + (x & 3)];
          var i = Math.floor(Math.max(0, Math.min(0.999, b + (th - 0.5) * 0.22)) * n);
          if (i === 0) continue;
          ctx.fillStyle = PALETTE[i];
          ctx.fillRect(x * cell, y * cell, cell - 1, cell - 1);
        }
      }
    }

    function frame(now) {
      raf = 0;
      if (!visible) return;
      if (now - last >= 50) { // ~20 fps: suficiente para una deriva lenta
        last = now;
        mx += (tmx - mx) * 0.12; my += (tmy - my) * 0.12;
        draw(now / 1000);
      }
      raf = requestAnimationFrame(frame);
    }
    function start() { if (!reduce && !raf) raf = requestAnimationFrame(frame); }
    function stop() { if (raf) cancelAnimationFrame(raf); raf = 0; }

    function onMove(e) {
      var r = host.getBoundingClientRect();
      tmx = ((e.clientX - r.left) / r.width - 0.5) * 2;
      tmy = ((e.clientY - r.top) / r.height - 0.5) * 2;
    }
    function onLeave() { tmx = 9; tmy = 9; }
    function onResize() { resize(); draw(performance.now() / 1000); }

    resize();
    draw(0);
    window.addEventListener('resize', onResize);
    if (interactive) { host.addEventListener('pointermove', onMove); host.addEventListener('pointerleave', onLeave); }

    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (entries) {
        visible = entries[0].isIntersecting;
        if (visible) start(); else stop();
      });
      io.observe(host);
    } else {
      start();
    }

    return function () {
      stop();
      window.removeEventListener('resize', onResize);
      host.removeEventListener('pointermove', onMove);
      host.removeEventListener('pointerleave', onLeave);
    };
  }

  window.initDither = initDither;
})();
