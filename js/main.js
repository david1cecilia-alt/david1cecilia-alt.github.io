/* Portfolio · comportamiento común a todas las páginas. Sin dependencias.
   Idioma, cabecera y menú, intro, galería 3D con el scroll, frase escrita,
   inclinación 3D de tarjetas, aparición al hacer scroll, copiar email y formulario. */
(function () {
  'use strict';

  var root = document.documentElement;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var EMAIL = 'david1cecilia@gmail.com';

  /* ---------- Idioma ---------- */
  var STR = {
    es: {
      copy: 'Copiar email', copied: 'Copiado ✓', selected: 'Seleccionado',
      menu: 'Abrir menú', menuClose: 'Cerrar menú',
      subject: 'Contacto desde tu portfolio',
      typed: ['construyo apps con bases de datos, APIs e IA', 'aprendo construyendo: termino y publico', 'me interesa cómo se mueven y se protegen los datos', 'disponible para trabajar en España y fuera']
    },
    en: {
      copy: 'Copy email', copied: 'Copied ✓', selected: 'Selected',
      menu: 'Open menu', menuClose: 'Close menu',
      subject: 'Contact from your portfolio',
      typed: ['I build apps with databases, APIs and AI', 'I learn by building: I finish and ship', 'I care about how data moves and stays safe', 'open to work in Spain and abroad']
    }
  };
  function lang() { return root.getAttribute('data-lang') === 'en' ? 'en' : 'es'; }

  function applyAttrs(l) {
    ['label', 'alt', 'placeholder', 'content', 'title'].forEach(function (a) {
      var real = a === 'label' ? 'aria-label' : a;
      document.querySelectorAll('[data-en-' + a + ']').forEach(function (el) {
        if (!el.hasAttribute('data-es-' + a)) el.setAttribute('data-es-' + a, el.getAttribute(real) || '');
        el.setAttribute(real, el.getAttribute('data-' + l + '-' + a));
      });
    });
    if (document.body.hasAttribute('data-en-title')) {
      if (!document.body.hasAttribute('data-es-title')) document.body.setAttribute('data-es-title', document.title);
      document.title = document.body.getAttribute('data-' + l + '-title');
    }
  }

  function setLang(l, remember) {
    root.setAttribute('data-lang', l);
    root.setAttribute('lang', l);
    document.querySelectorAll('.lang button').forEach(function (b) {
      b.setAttribute('aria-pressed', b.getAttribute('data-lang') === l ? 'true' : 'false');
    });
    applyAttrs(l);
    document.querySelectorAll('[data-copy]').forEach(function (b) { b.querySelector('.copy-label').textContent = STR[l].copy; });
    var mb = document.querySelector('.menu-btn');
    if (mb) mb.setAttribute('aria-label', top && top.classList.contains('open') ? STR[l].menuClose : STR[l].menu);
    if (remember) {
      try { localStorage.setItem('lang', l); } catch (e) { /* sin almacenamiento */ }
      try { var u = new URL(location.href); u.searchParams.set('lang', l); history.replaceState(null, '', u); } catch (e) { /* antiguos */ }
    }
    restartTyped();
  }
  document.querySelectorAll('.lang button').forEach(function (b) {
    b.addEventListener('click', function () { setLang(b.getAttribute('data-lang'), true); });
  });

  /* ---------- Cabecera y menú móvil ---------- */
  var top = document.querySelector('.top');
  var lastY = window.scrollY;
  function onScrollHeader() {
    var y = window.scrollY;
    top.classList.toggle('scrolled', y > 40);
    if (!top.classList.contains('open')) top.classList.toggle('hide', y > 400 && y > lastY + 4);
    if (y < lastY - 4) top.classList.remove('hide');
    lastY = y;
  }
  window.addEventListener('scroll', onScrollHeader, { passive: true });
  onScrollHeader();

  var menuBtn = document.querySelector('.menu-btn');
  function setMenu(open) {
    top.classList.toggle('open', open);
    menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    menuBtn.setAttribute('aria-label', open ? STR[lang()].menuClose : STR[lang()].menu);
    menuBtn.textContent = open ? '✕' : '☰';
    root.style.overflow = open ? 'hidden' : '';
  }
  if (menuBtn) {
    menuBtn.addEventListener('click', function () { setMenu(!top.classList.contains('open')); });
    top.querySelectorAll('nav a').forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && top.classList.contains('open')) { setMenu(false); menuBtn.focus(); } });
  }

  /* ---------- Intro (una vez por sesión) ---------- */
  var intro = document.querySelector('.intro');
  if (intro && !root.classList.contains('seen')) {
    var finish = function () {
      if (intro.classList.contains('done')) return;
      intro.classList.add('done');
      try { sessionStorage.setItem('introSeen', '1'); } catch (e) { /* nada */ }
      setTimeout(function () { intro.hidden = true; }, 1200);
    };
    if (reduce) { finish(); } else {
      setTimeout(finish, 2000);
      intro.addEventListener('click', finish);
      document.addEventListener('keydown', finish, { once: true });
    }
  }

  /* ---------- Portada: galería 3D que avanza con el scroll ---------- */
  var hero = document.querySelector('.hero');
  if (hero) {
    var gcards = [].slice.call(hero.querySelectorAll('.g-card')).map(function (el) {
      return { el: el, z0: parseFloat(getComputedStyle(el).getPropertyValue('--z0')) || 0 };
    });
    var ticking = false;
    var updateHero = function () {
      ticking = false;
      var r = hero.getBoundingClientRect();
      var span = hero.offsetHeight - window.innerHeight;
      var p = span > 0 ? Math.min(1, Math.max(0, -r.top / span)) : 0;
      hero.style.setProperty('--p', p.toFixed(4));
      gcards.forEach(function (c) {
        var z = c.z0 + p * 1500;
        var o = z > 650 ? Math.max(0, (900 - z) / 250) : (z < -1500 ? Math.max(0, 1 - (-1500 - z) / 600) : 1);
        c.el.style.opacity = o.toFixed(3);
      });
    };
    if (!reduce) {
      window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(updateHero); } }, { passive: true });
      window.addEventListener('resize', updateHero);
    }
    updateHero();
  }

  /* ---------- Frase que se escribe sola ---------- */
  var typedEl = document.getElementById('typed-text');
  var typedTimer = 0;
  function restartTyped() {
    if (!typedEl) return;
    clearTimeout(typedTimer);
    var phrases = STR[lang()].typed;
    if (reduce) { typedEl.textContent = phrases[0]; return; }
    var p = 0, i = 0, del = false;
    typedEl.textContent = '';
    (function tick() {
      var full = phrases[p];
      if (!del) {
        typedEl.textContent = full.slice(0, ++i);
        if (i === full.length) { del = true; typedTimer = setTimeout(tick, 2200); return; }
        typedTimer = setTimeout(tick, 38 + Math.random() * 40);
      } else {
        typedEl.textContent = full.slice(0, --i);
        if (i === 0) { del = false; p = (p + 1) % phrases.length; typedTimer = setTimeout(tick, 350); return; }
        typedTimer = setTimeout(tick, 18);
      }
    })();
  }

  /* ---------- Fondos dither ---------- */
  if (window.initDither) {
    document.querySelectorAll('canvas[data-dither]').forEach(function (cv) {
      var o = {};
      try { o = JSON.parse(cv.getAttribute('data-dither') || '{}'); } catch (e) { o = {}; }
      window.initDither(cv, o);
    });
  }

  /* ---------- Inclinación 3D al pasar el ratón ---------- */
  if (finePointer && !reduce) {
    document.querySelectorAll('[data-tilt]').forEach(function (el) {
      var target = el.querySelector('.stack3d') || el;
      var max = parseFloat(el.getAttribute('data-tilt')) || 8;
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        var x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        target.style.setProperty('--ty', ((x - 0.5) * max * 2).toFixed(2) + 'deg');
        target.style.setProperty('--tx', ((0.5 - y) * max * 2).toFixed(2) + 'deg');
        el.style.setProperty('--mx', (x * 100).toFixed(1) + '%');
        el.style.setProperty('--my', (y * 100).toFixed(1) + '%');
      });
      el.addEventListener('pointerleave', function () {
        target.style.setProperty('--tx', '0deg'); target.style.setProperty('--ty', '0deg');
      });
    });
  }

  /* ---------- Aparición al hacer scroll ---------- */
  var reveals = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0.1 });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add('in'); });
  }

  /* ---------- Copiar email ---------- */
  document.querySelectorAll('[data-copy]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var label = btn.querySelector('.copy-label');
      var s = STR[lang()];
      var done = function (t) { label.textContent = t; setTimeout(function () { label.textContent = STR[lang()].copy; }, 1800); };
      try { navigator.clipboard.writeText(EMAIL).then(function () { done(s.copied); }, function () { done(EMAIL); }); }
      catch (e) { done(EMAIL); }
    });
  });

  /* ---------- Formulario de contacto: abre el correo con el mensaje ya escrito ---------- */
  var form = document.getElementById('contact-form');
  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!form.reportValidity()) return;
      var name = form.elements.name.value.trim();
      var msg = form.elements.message.value.trim();
      var subject = STR[lang()].subject + (name ? ' · ' + name : '');
      var body = msg + (name ? '\n\n— ' + name : '');
      window.location.href = 'mailto:' + EMAIL + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
    });
  }

  setLang(lang(), false);
})();
