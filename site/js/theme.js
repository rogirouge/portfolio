// Chargé dans <head>, avant le premier affichage : si le visiteur avait choisi la nuit,
// la page s'ouvre directement de nuit, sans éclair blanc.
(function () {
  'use strict';
  try {
    if (localStorage.getItem('theme') === 'night') document.documentElement.dataset.theme = 'night';
  } catch (e) {
    // stockage indisponible (navigation privée stricte) : la page reste de jour
  }
})();
