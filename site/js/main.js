// Tout le dessin (nuages, pointillés, avion en papier) est en CSS et SVG : la page marche sans JavaScript.
// Le script ajoute les petits plus : le mode nuit, l'avion qu'on relance d'un clic, les nuages qui suivent
// un peu la souris, le parcours qui se trace quand on y arrive, le bouton « Copier l'adresse ».
(function () {
  'use strict';

  var root = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var sky = document.querySelector('.sky');
  var route = document.querySelector('.route');

  // ---------- Mode nuit ----------

  var toggle = document.querySelector('.theme');
  var themeColor = document.querySelector('meta[name="theme-color"]');
  var fadeTimer = 0;

  function setTheme(night, animate) {
    if (animate) {
      root.classList.add('theme-anim');
      clearTimeout(fadeTimer);
      fadeTimer = setTimeout(function () { root.classList.remove('theme-anim'); }, 700);
    }
    if (night) root.dataset.theme = 'night';
    else delete root.dataset.theme;
    toggle.setAttribute('aria-pressed', String(night));
    if (themeColor) themeColor.content = night ? '#0b1030' : '#dcecff';
  }

  if (toggle) {
    toggle.hidden = false;
    setTheme(root.dataset.theme === 'night', false);
    toggle.addEventListener('click', function () {
      var night = root.dataset.theme !== 'night';
      setTheme(night, !reduce);
      try { localStorage.setItem('theme', night ? 'night' : 'day'); } catch (e) { /* choix non retenu, tant pis */ }
    });
  }

  // ---------- L'avion : un clic le relance, « Remonter » aussi ----------

  function replay() {
    if (!sky || reduce) return;
    sky.classList.remove('play');
    void sky.offsetWidth; // le navigateur oublie les animations avant qu'on les relance
    sky.classList.add('play');
  }

  var plane = document.querySelector('.route .plane');
  if (plane) plane.addEventListener('click', replay);
  var up = document.querySelector('.up');
  if (up) up.addEventListener('click', function () { setTimeout(replay, 450); });

  // ---------- Les nuages et les étoiles suivent un peu la souris ----------

  if (sky && route && !reduce && window.matchMedia('(pointer: fine)').matches) {
    var target = { x: 0, y: 0 };
    var pos = { x: 0, y: 0 };
    var raf = 0;
    var step = function () {
      pos.x += (target.x - pos.x) * 0.08;
      pos.y += (target.y - pos.y) * 0.08;
      route.style.setProperty('--mx', pos.x.toFixed(3));
      route.style.setProperty('--my', pos.y.toFixed(3));
      var moving = Math.abs(target.x - pos.x) + Math.abs(target.y - pos.y) > 0.002;
      raf = moving ? requestAnimationFrame(step) : 0;
    };
    var aim = function (x, y) {
      target.x = x;
      target.y = y;
      if (!raf) raf = requestAnimationFrame(step);
    };
    sky.addEventListener('pointermove', function (e) {
      var r = sky.getBoundingClientRect();
      aim((e.clientX - r.left) / r.width - 0.5, (e.clientY - r.top) / r.height - 0.5);
    });
    sky.addEventListener('pointerleave', function () { aim(0, 0); });
  }

  // ---------- Parcours : les pointillés se tracent quand on y arrive ----------

  var timeline = document.querySelector('.timeline');
  if (timeline && !reduce && 'IntersectionObserver' in window) {
    timeline.classList.add('wait');
    var seen = new IntersectionObserver(function (entries) {
      if (!entries[0].isIntersecting) return;
      timeline.classList.remove('wait');
      timeline.classList.add('in');
      seen.disconnect();
    }, { threshold: 0.3 });
    seen.observe(timeline);
  }

  // ---------- Copier l'adresse : un petit avion part avec elle ----------

  var copy = document.querySelector('.copy');

  function toss() {
    if (reduce) return;
    var ns = 'http://www.w3.org/2000/svg';
    var svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('class', 'toss');
    svg.setAttribute('viewBox', '-16 -12 36 24');
    svg.setAttribute('aria-hidden', 'true');
    [['wing', 'M-14 -9 L18 0 L-14 9 L-8 0 Z'], ['fold', 'M-8 0 L18 0']].forEach(function (p) {
      var path = document.createElementNS(ns, 'path');
      path.setAttribute('class', p[0]);
      path.setAttribute('d', p[1]);
      svg.appendChild(path);
    });
    copy.parentNode.appendChild(svg);
    svg.addEventListener('animationend', function () { svg.remove(); });
  }

  if (copy && navigator.clipboard && window.isSecureContext) {
    var label = copy.textContent;
    copy.hidden = false;
    copy.addEventListener('click', function () {
      navigator.clipboard.writeText('igor.belyaev1899@gmail.com').then(function () {
        copy.textContent = 'Adresse copiée';
        toss();
      }, function () {
        copy.textContent = 'Copie impossible';
      }).then(function () {
        setTimeout(function () { copy.textContent = label; }, 2000);
      });
    });
  }
})();
