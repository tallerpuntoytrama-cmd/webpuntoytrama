/* Punto y Trama — interacción progresiva.
   Menú móvil y prellenado de consulta.
   No se envía nada a servicios externos: los enlaces abren WhatsApp o el correo. */

(function () {
  'use strict';
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* ------------------------------------------------------------- menú ---- */
  var menu = document.querySelector('.menu-toggle');
  var nav = document.querySelector('#navigation');
  if (menu && nav) {
    var closeMenu = function () {
      nav.classList.remove('is-open');
      menu.setAttribute('aria-expanded', 'false');
    };
    menu.addEventListener('click', function () {
      var open = menu.getAttribute('aria-expanded') !== 'true';
      menu.setAttribute('aria-expanded', String(open));
      nav.classList.toggle('is-open', open);
    });
    nav.addEventListener('click', function (event) {
      if (event.target.closest('a')) closeMenu();
    });
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
        closeMenu();
        menu.focus();
      }
    });
    window.addEventListener('resize', function () {
      if (window.innerWidth > 760) closeMenu();
    });
  }

  /* --------------------------------------------- prellenado de consulta --- */
  var select = document.querySelector('#interest');
  var contact = document.querySelector('#contact-whatsapp');
  if (select && contact) {
    var messages = {
      general: 'Hola, quiero conocer Punto y Trama. ¿Me orientan sobre sus propuestas?',
      birthday: 'Hola, me interesa organizar un cumpleaños artístico en Punto y Trama. ¿Me cuentan las propuestas y qué incluyen?',
      workshops: 'Hola, me interesa Cerámica & Vino en Punto y Trama. ¿Me cuentan sobre el próximo encuentro?'
    };
    var update = function () {
      var value = select.value;
      var message = messages[value] ||
        'Hola, me interesa el taller de ' + value + ' en Punto y Trama. ¿Me cuentan sobre los grupos y cómo coordinar la primera clase gratuita?';
      contact.href = 'https://wa.me/5491154906108?text=' + encodeURIComponent(message);
      /* Evento local de clic (sin seguimiento remoto). */
      contact.dataset.messageReady = 'true';
    };
    select.addEventListener('change', update);
    update();
  }

  /* -------------------------------------------- entrada con movimiento ---- */
  /* Una sola animación por elemento, sólo opacity/transform y una curva
     ease-out larga: lo que se mueve queda en el compositor. */
  var EASE = 'cubic-bezier(.16,1,.3,1)';
  var running = [];
  var seen = new WeakSet();

  function animateEntrance(el, delay) {
    if (reduceMotion.matches || !el.animate || seen.has(el)) return;
    seen.add(el);
    var isTitle = el.matches('h1, h2, h3');
    var isPhoto = el.matches('figure, .photo-pair, .print, .event-arch');
    var lift = isTitle ? 6 : (isPhoto ? 14 : 10);
    var duration = isTitle ? 620 : (isPhoto ? 680 : 560);
    el.style.willChange = 'transform, opacity';
    var anim = el.animate(
      [
        { opacity: 0, transform: 'translate3d(0,' + lift + 'px,0)' },
        { opacity: 1, transform: 'translate3d(0,0,0)' }
      ],
      { duration: duration, delay: delay || 0, easing: EASE, fill: 'backwards' }
    );
    running.push(anim);
    anim.finished.then(function () {
      el.style.willChange = '';
      var i = running.indexOf(anim);
      if (i > -1) running.splice(i, 1);
    }).catch(function () {});
  }

  if ('IntersectionObserver' in window && Element.prototype.animate) {
    var targets = document.querySelectorAll(
      '.section-lead > h2, .section-lead > p, .print, .ws, .ws-print, .poster-stage, .ws-body-grid > *, .practical-grid > *, .related-grid > li, .contact-strip-grid > *, .learning-grid > div, .team-heading, .person, .birthday-grid > *, .ink-grid > *, .event-grid > *, .contact-grid > *'
    );
    var observer = new IntersectionObserver(function (entries) {
      var visible = entries.filter(function (entry) { return entry.isIntersecting; });
      visible.forEach(function (entry) { observer.unobserve(entry.target); });
      if (!visible.length) return;
      requestAnimationFrame(function () {
        visible.forEach(function (entry, index) {
          animateEntrance(entry.target, Math.min(index * 40, 120));
        });
      });
    }, { threshold: 0, rootMargin: '0px 0px 12% 0px' });
    targets.forEach(function (el) {
      if (el.getBoundingClientRect().top >= window.innerHeight * .85) observer.observe(el);
    });
    /* El H1 y la foto del hero se pintan de inmediato: son el LCP.
       El resto de la apertura entra con un desplazamiento mínimo. */
    document.querySelectorAll('.hero-copy .hero-intro, .hero-copy .hero-actions, .hero-copy .hero-benefit').forEach(function (el, index) {
      animateEntrance(el, index * 60);
    });
    reduceMotion.addEventListener('change', function (event) {
      if (event.matches) running.slice().forEach(function (a) { a.cancel(); });
    });
  }
})();
