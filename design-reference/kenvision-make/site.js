/* Kenvision shared behaviour: sticky header, mobile menu, scroll reveals, counters, patterns. */
(function () {
  'use strict';
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var first = true;
  function init() {
    var root = document.getElementById('dc-root');
    if (!root) return;
    decorate(root);
    if (first) { first = false; root.addEventListener('dc:render', function () { decorate(root, true); }); reveal(root); }
  }

  function decorate(root, again) {

    // Header: shadow on scroll + mobile menu toggle
    var header = root.querySelector('.kv-header');
    if (header) {
      var onScroll = function () { header.classList.toggle('is-scrolled', window.scrollY > 8); };
      if (!again) window.addEventListener('scroll', function () { var h = root.querySelector('.kv-header'); if (h) h.classList.toggle('is-scrolled', window.scrollY > 8); }, { passive: true });
      onScroll();
      var btn = header.querySelector('.kv-menu-btn');
      if (btn) btn.addEventListener('click', function () {
        var open = header.classList.toggle('menu-open');
        btn.setAttribute('aria-expanded', String(open));
      });
    }

    // Patterns on dark bands and light grey sections
    Array.prototype.forEach.call(root.querySelectorAll('section, aside.side'), function (el) {
      var bg = (el.getAttribute('style') || '').toLowerCase();
      if (/#12163a|#141a3d/.test(bg) || el.matches('aside.side')) el.classList.add('kv-dots');
      else if (/#f5f6fa/.test(bg)) el.classList.add('kv-grid');
    });
    var heroVideo = root.querySelector('section video');
    if (heroVideo) heroVideo.parentElement.classList.add('kv-scan');

    // Hero text: animate in on load (first section's text column)
    var firstSec = again ? null : root.querySelector('section');
    if (firstSec) {
      var h1 = firstSec.querySelector('h1');
      if (h1 && h1.parentElement) h1.parentElement.classList.add('kv-hero-in');
    }

    // Cards lift on hover
    Array.prototype.forEach.call(root.querySelectorAll('a[style*="border-radius"], .card, .disc > a'), function (el) {
      if (el.closest('.kv-header') || el.classList.contains('btn')) return;
      var st = el.getAttribute('style') || '';
      if (el.classList.contains('card') || /border:1px solid|box-shadow|background:#12163a/i.test(st)) el.classList.add('kv-lift');
    });

  }

  function reveal(root) {
    if (reduce || !('IntersectionObserver' in window)) return;

    // Scroll reveal: section headings, cards and grid items (not the first/hero section, not the chrome)
    var targets = [];
    Array.prototype.forEach.call(root.querySelectorAll('section'), function (sec, i) {
      if (i === 0 || sec.closest('header, footer')) return;
      Array.prototype.forEach.call(sec.querySelectorAll('h2, .eyebrow, .card, .irow, .row, .disc > a, [style*="display:grid"] > *, [style*="display: grid"] > *, details, figure'), function (el) {
        if (targets.indexOf(el) === -1 && !el.closest('.kv-ticker')) targets.push(el);
      });
    });
    Array.prototype.forEach.call(root.querySelectorAll('main > *, main section, main .card'), function (el) {
      if (targets.indexOf(el) === -1) targets.push(el);
    });
    var vh = window.innerHeight;
    targets.forEach(function (el) {
      if (el.getBoundingClientRect().top < vh * 0.92) return; // already in view: leave visible
      el.classList.add('kv-reveal');
      var sibs = el.parentElement ? Array.prototype.indexOf.call(el.parentElement.children, el) : 0;
      el.style.transitionDelay = Math.min(sibs, 5) * 70 + 'ms';
    });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.classList.add('is-in'); io.unobserve(e.target);
        countUp(e.target);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    Array.prototype.forEach.call(root.querySelectorAll('.kv-reveal'), function (el) { io.observe(el); });

    // Count-up numbers ("100+", "7", "70–85%") inside revealed blocks
    function countUp(scope) {
      Array.prototype.forEach.call(scope.querySelectorAll('.h'), function (el) {
        if (el.dataset.counted) return;
        var m = /^(\d{1,4})(\+|%)?$/.exec(el.textContent.trim());
        if (!m || el.textContent.trim().length > 5 || /^0\d/.test(m[1])) return;
        el.dataset.counted = '1';
        var end = +m[1], suffix = m[2] || '', t0 = null;
        function step(t) {
          if (!t0) t0 = t;
          var p = Math.min(1, (t - t0) / 1200), eased = 1 - Math.pow(1 - p, 3);
          el.textContent = Math.round(end * eased) + suffix;
          if (p < 1) requestAnimationFrame(step);
        }
        requestAnimationFrame(step);
      });
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
