// Tout le dessin (nuages, pointillés, avion en papier) est en CSS et SVG : la page marche sans JavaScript.
// Le script n'ajoute qu'un bouton « Copier l'adresse », là où le presse-papiers est disponible.
(function () {
  'use strict';

  var copy = document.querySelector('.copy');
  if (!copy || !navigator.clipboard || !window.isSecureContext) return;

  var label = copy.textContent;
  copy.hidden = false;
  copy.addEventListener('click', function () {
    navigator.clipboard.writeText('igor.belyaev1899@gmail.com').then(function () {
      copy.textContent = 'Adresse copiée';
    }, function () {
      copy.textContent = 'Copie impossible';
    }).then(function () {
      setTimeout(function () { copy.textContent = label; }, 2000);
    });
  });
})();
