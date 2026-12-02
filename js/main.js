/* Portfolio · comportamiento: idioma, cabecera, frase escrita, tarjetas flotantes,
   aparición al hacer scroll, filtros, panel de ficha y copiar email. Sin dependencias. */
(function () {
  'use strict';

  var root = document.documentElement;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Idioma ---------- */
  var STR = {
    es: {
      title: 'David Cecilia Iglesias · Portfolio',
      desc: 'Portfolio de David Cecilia Iglesias, desarrollador de aplicaciones multiplataforma en formación: proyectos en TypeScript, React Native, Java y SQL, con foco en ciberseguridad e IA.',
      copy: 'Copiar email', copied: 'Copiado', selected: 'Seleccionado',
      close: 'Cerrar ficha',
      typed: ['construyo apps con bases de datos, APIs e IA', 'aprendo construyendo: termino y publico', 'me interesa cómo se mueven y se protegen los datos', 'disponible para trabajar en España y fuera']
    },
    en: {
      title: 'David Cecilia Iglesias · Portfolio',
      desc: 'Portfolio of David Cecilia Iglesias, cross-platform application developer in training: projects in TypeScript, React Native, Java and SQL, with a focus on cybersecurity and AI.',
      copy: 'Copy email', copied: 'Copied', selected: 'Selected',
      close: 'Close details',
      typed: ['I build apps with databases, APIs and AI', 'I learn by building: I finish and ship', 'I care about how data moves and stays safe', 'open to work in Spain and abroad']
    }
  };

  function lang() { return root.getAttribute('data-lang') === 'en' ? 'en' : 'es'; }

  function applyAttrs(l) {
    document.querySelectorAll('[data-en-label]').forEach(function (el) {
      if (!el.hasAttribute('data-es-label')) el.setAttribute('data-es-label', el.getAttribute('aria-label') || '');
      el.setAttribute('aria-label', el.getAttribute('data-' + l + '-label'));
    });
    document.querySelectorAll('[data-en-alt]').forEach(function (el) {
      if (!el.hasAttribute('data-es-alt')) el.setAttribute('data-es-alt', el.getAttribute('alt') || '');
      el.setAttribute('alt', el.getAttribute('data-' + l + '-alt'));
    });
  }

  function setLang(l, remember) {
    root.setAttribute('data-lang', l);
    root.setAttribute('lang', l);
    document.title = STR[l].title;
    var meta = document.querySelector('meta[name="description"]');
    if (meta) meta.setAttribute('content', STR[l].desc);
    document.querySelectorAll('.lang button').forEach(function (b) {
      b.setAttribute('aria-pressed', b.getAttribute('data-lang') === l ? 'true' : 'false');
    });
    applyAttrs(l);
    var copyBtn = document.getElementById('copy-email');
    if (copyBtn) copyBtn.textContent = STR[l].copy;
    var close = document.querySelector('.sheet-close');
    if (close) close.setAttribute('aria-label', STR[l].close);
    if (remember) {
      try { localStorage.setItem('lang', l); } catch (e) { /* sin almacenamiento: no pasa nada */ }
      try {
        var url = new URL(window.location.href);
        url.searchParams.set('lang', l);
        history.replaceState(null, '', url);
      } catch (e) { /* navegadores antiguos */ }
    }
    restartTyped();
  }

  document.querySelectorAll('.lang button').forEach(function (b) {
    b.addEventListener('click', function () { setLang(b.getAttribute('data-lang'), true); });
  });

  /* ---------- Cabecera ---------- */
  var top = document.querySelector('.top');
  var hero = document.querySelector('.hero');
  function onScroll() {
    var limit = hero ? hero.offsetHeight - 80 : 40;
    top.classList.toggle('scrolled', window.scrollY > limit);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- Frase que se escribe sola ---------- */
  var typedEl = document.getElementById('typed-text');
  var typedTimer = 0;
  function restartTyped() {
    if (!typedEl) return;
    clearTimeout(typedTimer);
    var phrases = STR[lang()].typed;
    if (reduce) { typedEl.textContent = phrases[0]; return; }
    var p = 0, i = 0, deleting = false;
    typedEl.textContent = '';
    (function tick() {
      var full = phrases[p];
      if (!deleting) {
        i++;
        typedEl.textContent = full.slice(0, i);
        if (i === full.length) { deleting = true; typedTimer = setTimeout(tick, 2200); return; }
        typedTimer = setTimeout(tick, 38 + Math.random() * 40);
      } else {
        i--;
        typedEl.textContent = full.slice(0, i);
        if (i === 0) { deleting = false; p = (p + 1) % phrases.length; typedTimer = setTimeout(tick, 350); return; }
        typedTimer = setTimeout(tick, 18);
      }
    })();
  }

  /* ---------- Fondos dither ---------- */
  if (window.initDither) {
    window.initDither(document.getElementById('hero-dither'), { cell: 7, focusX: 0.5, focusY: -0.1 });
    window.initDither(document.getElementById('contact-dither'), { cell: 8, focusX: 0.75, focusY: 0.2, interactive: false });
  }

  /* ---------- Tarjetas flotantes con parallax ---------- */
  var stage = document.querySelector('.float-stage');
  if (stage && hero && !reduce) {
    var fcards = stage.querySelectorAll('.fcard');
    hero.addEventListener('pointermove', function (e) {
      var r = hero.getBoundingClientRect();
      var x = (e.clientX - r.left) / r.width - 0.5;
      var y = (e.clientY - r.top) / r.height - 0.5;
      fcards.forEach(function (c) {
        var d = parseFloat(c.getAttribute('data-depth') || '1');
        c.style.setProperty('--px', (-x * 26 * d).toFixed(1) + 'px');
        c.style.setProperty('--py', (-y * 20 * d).toFixed(1) + 'px');
      });
    });
    hero.addEventListener('pointerleave', function () {
      fcards.forEach(function (c) { c.style.setProperty('--px', '0px'); c.style.setProperty('--py', '0px'); });
    });
  }

  /* ---------- Aparición al hacer scroll ---------- */
  var reveals = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add('in'); });
  }

  /* ---------- Filtros ---------- */
  var buttons = document.querySelectorAll('.filters button');
  var cards = document.querySelectorAll('#project-list .card');
  var empty = document.getElementById('empty-filter');
  buttons.forEach(function (b) {
    b.addEventListener('click', function () {
      var f = b.getAttribute('data-f');
      buttons.forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      var shown = 0;
      cards.forEach(function (c) {
        var tags = (c.getAttribute('data-tags') || '').split(' ');
        var on = f === 'all' || tags.indexOf(f) !== -1;
        c.hidden = !on;
        if (on) shown++;
      });
      empty.hidden = shown !== 0;
    });
  });

  /* ---------- Panel de ficha ---------- */
  var sheet = document.getElementById('sheet');
  var sheetTitle = document.getElementById('sheet-title');
  var sheetBody = document.getElementById('sheet-body');
  var lastFocus = null;

  function openSheet(card) {
    if (!sheet || typeof sheet.showModal !== 'function') return false;
    var title = card.querySelector('h3');
    var detail = card.querySelector('.detail');
    if (!title || !detail) return false;
    sheetTitle.innerHTML = title.innerHTML; // contenido propio de la página, no de terceros
    sheetBody.innerHTML = detail.innerHTML;
    applyAttrs(lang());
    lastFocus = document.activeElement;
    sheet.showModal();
    sheet.scrollTop = 0;
    root.style.overflow = 'hidden';
    return true;
  }
  if (sheet) {
    sheet.addEventListener('close', function () {
      root.style.overflow = '';
      sheetBody.innerHTML = '';
      if (lastFocus && lastFocus.focus) lastFocus.focus();
    });
    sheet.addEventListener('click', function (e) { if (e.target === sheet) sheet.close(); }); // clic en el fondo
    sheet.querySelector('.sheet-close').addEventListener('click', function () { sheet.close(); });
  }
  document.querySelectorAll('#project-list .open').forEach(function (a) {
    a.addEventListener('click', function (e) {
      if (openSheet(a.closest('.card'))) e.preventDefault(); // sin <dialog>: el enlace lleva al repo
    });
  });

  /* ---------- Copiar email ---------- */
  var copyBtn = document.getElementById('copy-email');
  var email = document.getElementById('email');
  if (copyBtn && email) {
    copyBtn.addEventListener('click', function () {
      var text = email.textContent.trim();
      var s = STR[lang()];
      function selectIt() {
        var r = document.createRange(); r.selectNodeContents(email);
        var sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(r);
        copyBtn.textContent = s.selected;
      }
      try {
        navigator.clipboard.writeText(text).then(function () {
          copyBtn.textContent = s.copied;
          setTimeout(function () { copyBtn.textContent = STR[lang()].copy; }, 1800);
        }, selectIt);
      } catch (e) { selectIt(); }
    });
  }

  setLang(lang(), false);
})();
