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

  // ---------- Galerie des schémas : défilement, compteur, vue en grand ----------

  var gallery = document.querySelector('.gallery');
  if (gallery) {
    var track = gallery.querySelector('.g-track');
    var items = Array.prototype.slice.call(track.querySelectorAll('.g-item'));
    var bar = gallery.querySelector('.g-bar');
    var count = gallery.querySelector('.g-count');
    var prev = gallery.querySelector('.g-prev');
    var next = gallery.querySelector('.g-next');
    var current = 0;

    var nearest = function () {
      var best = 0;
      items.forEach(function (item, k) {
        if (Math.abs(item.offsetLeft - track.scrollLeft) < Math.abs(items[best].offsetLeft - track.scrollLeft)) best = k;
      });
      // tout au bout de la bande, la dernière vignette compte comme affichée
      if (track.scrollLeft + track.clientWidth >= track.scrollWidth - 2) best = items.length - 1;
      return best;
    };
    var update = function () {
      current = nearest();
      count.textContent = (current + 1) + ' / ' + items.length;
      prev.disabled = current === 0;
      next.disabled = current === items.length - 1;
    };
    var go = function (k) {
      k = Math.max(0, Math.min(items.length - 1, k));
      track.scrollTo({ left: items[k].offsetLeft, behavior: reduce ? 'auto' : 'smooth' });
    };

    bar.hidden = false;
    prev.addEventListener('click', function () { go(current - 1); });
    next.addEventListener('click', function () { go(current + 1); });
    track.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { e.preventDefault(); go(current + 1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); go(current - 1); }
    });
    track.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    update();

    // vue en grand ; sans <dialog>, le lien ouvre simplement l'image
    var box = document.querySelector('.lightbox');
    if (box && typeof box.showModal === 'function') {
      var big = box.querySelector('img');
      var caption = box.querySelector('figcaption');
      var at = 0;
      var open = function (k) {
        at = (k + items.length) % items.length;
        var item = items[at];
        big.src = item.querySelector('.g-open').getAttribute('href');
        big.alt = item.querySelector('img').alt;
        caption.replaceChildren.apply(caption, Array.prototype.map.call(item.querySelector('figcaption').childNodes, function (n) { return n.cloneNode(true); }));
        if (!box.open) box.showModal();
      };
      items.forEach(function (item, k) {
        item.querySelector('.g-open').addEventListener('click', function (e) {
          e.preventDefault();
          open(k);
        });
      });
      box.querySelector('.lb-close').addEventListener('click', function () { box.close(); });
      box.querySelector('.lb-prev').addEventListener('click', function () { open(at - 1); });
      box.querySelector('.lb-next').addEventListener('click', function () { open(at + 1); });
      box.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowRight') open(at + 1);
        if (e.key === 'ArrowLeft') open(at - 1);
      });
      // un clic à côté du schéma (sur le fond) ferme la vue
      box.addEventListener('click', function (e) { if (e.target === box) box.close(); });
      // en refermant, on se place sur la même vignette dans la bande
      box.addEventListener('close', function () { go(at); });
    }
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
