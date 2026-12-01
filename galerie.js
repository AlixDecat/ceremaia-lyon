/* ============================================================
   Reportage photo (summer-school.html)
   1. Les photos apparaissent en douceur au défilement.
   2. Un clic ouvre la visionneuse : flèches, clavier, balayage.
   Aucune bibliothèque externe. Sans JavaScript, les photos
   restent visibles avec leur légende.
   ============================================================ */
(function () {
    var reduit = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var each = function (liste, fn) { Array.prototype.forEach.call(liste, fn); };

    // 1. Apparition au défilement (désactivée si « animations réduites »)
    function apparition() {
        var els = document.querySelectorAll('.rp-reveal');
        if (!els.length || reduit || !('IntersectionObserver' in window)) return;
        document.documentElement.classList.add('rp-anim');

        // Petit décalage en cascade dans chaque mosaïque
        each(document.querySelectorAll('.rp-mosaique'), function (m) {
            each(m.querySelectorAll('.rp-reveal'), function (el, i) {
                el.style.setProperty('--i', i % 4);
            });
        });

        var io = new IntersectionObserver(function (entrees) {
            entrees.forEach(function (e) {
                if (!e.isIntersecting) return;
                e.target.classList.add('is-visible');
                io.unobserve(e.target);
            });
        }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
        each(els, function (el) { io.observe(el); });
    }

    // 2. Visionneuse (élément <dialog> natif : focus et touche Échap gérés par le navigateur)
    function visionneuse() {
        var dlg = document.querySelector('.rp-visionneuse');
        if (!dlg || typeof dlg.showModal !== 'function') return;

        var img = dlg.querySelector('.rp-v-cadre img');
        var legende = dlg.querySelector('.rp-v-legende');
        var compteur = dlg.querySelector('.rp-v-compteur');
        var serie = [], index = 0, declencheur = null, ignorerClic = false;

        function source(bouton) {
            var v = bouton.querySelector('img');
            return bouton.getAttribute('data-grand') || v.currentSrc || v.src;
        }

        function afficher(i) {
            index = (i + serie.length) % serie.length;
            var b = serie[index];
            var fig = b.closest('figure');
            var cap = fig && fig.querySelector('figcaption');

            img.classList.add('is-chargement');
            img.onload = function () { img.classList.remove('is-chargement'); };
            img.src = source(b);
            img.alt = b.querySelector('img').alt;
            legende.textContent = cap ? cap.textContent.trim() : '';
            compteur.textContent = (index + 1) + ' / ' + serie.length;

            // Précharge la photo suivante
            if (serie.length > 1) { new Image().src = source(serie[(index + 1) % serie.length]); }
        }

        document.addEventListener('click', function (e) {
            var b = e.target.closest('.rp-open');
            if (!b) return;
            // La série = les photos de la même édition
            var edition = b.closest('.rp-edition') || document;
            serie = Array.prototype.slice.call(edition.querySelectorAll('.rp-open'));
            declencheur = b;
            afficher(serie.indexOf(b));
            dlg.showModal();
        });

        dlg.querySelector('.rp-v-prec').addEventListener('click', function () { afficher(index - 1); });
        dlg.querySelector('.rp-v-suiv').addEventListener('click', function () { afficher(index + 1); });
        dlg.querySelector('.rp-v-fermer').addEventListener('click', function () { dlg.close(); });

        dlg.addEventListener('keydown', function (e) {
            if (e.key === 'ArrowLeft')  { afficher(index - 1); e.preventDefault(); }
            if (e.key === 'ArrowRight') { afficher(index + 1); e.preventDefault(); }
        });

        // Clic sur le fond sombre (hors photo et boutons) : ferme
        dlg.addEventListener('click', function (e) {
            if (ignorerClic) { ignorerClic = false; return; }
            if (e.target === dlg || e.target.classList.contains('rp-v-cadre') || e.target.classList.contains('rp-v-figure')) dlg.close();
        });

        // Balayage au doigt : gauche = suivante, droite = précédente
        var x0 = null;
        dlg.addEventListener('pointerdown', function (e) { x0 = e.clientX; ignorerClic = false; });
        dlg.addEventListener('pointerup', function (e) {
            if (x0 === null) return;
            var dx = e.clientX - x0;
            x0 = null;
            if (Math.abs(dx) > 50) {
                ignorerClic = true;
                afficher(dx < 0 ? index + 1 : index - 1);
            }
        });

        dlg.addEventListener('close', function () {
            img.removeAttribute('src');
            if (declencheur) declencheur.focus();
        });
    }

    function start() {
        apparition();
        visionneuse();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', start);
    } else {
        start();
    }
})();
