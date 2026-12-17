// Fade blocks in as they enter the viewport (skipped for reduced motion).
(function () {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return
  document.documentElement.classList.add('js')
  var els = document.querySelectorAll('.cs-item, .cs-ch, .cs-nums > div, .cs-list li, .dgm, .cs-lead')
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target) } })
  }, { rootMargin: '0px 0px -8% 0px' })
  els.forEach(function (el) { el.classList.add('rv-on'); io.observe(el) })
})()
