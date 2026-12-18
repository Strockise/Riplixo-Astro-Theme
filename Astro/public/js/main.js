/* Smooth scrolling (Lenis), number counters and the home "day" balance ticker. Same code as the original design. */
document.addEventListener("DOMContentLoaded", function () {
  if (!window.Lenis || !window.gsap || !window.ScrollTrigger) return;
  gsap.matchMedia().add("(prefers-reduced-motion: no-preference)", function () {
    var lenis = new Lenis({ lerp: 0.1, smoothWheel: true, wheelMultiplier: 1 });
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add(function (time) { lenis.raf(time * 1000); });
    gsap.ticker.lagSmoothing(0);
  });
});

document.addEventListener("DOMContentLoaded", function () {
  if (!window.gsap || !window.ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);
  gsap.matchMedia().add("(prefers-reduced-motion: no-preference)", function () {
    gsap.utils.toArray("[data-counter='counter']").forEach(function (el) {
      gsap.from(el, { textContent: 0, snap: { textContent: 1 }, duration: 1.8, ease: "power2.out", immediateRender: false, scrollTrigger: { trigger: el, start: "top 88%", once: true } });
    });
    gsap.utils.toArray("[data-counter='decimal']").forEach(function (el) {
      gsap.from(el, { textContent: 0, snap: { textContent: 0.1 }, duration: 1.8, ease: "power2.out", immediateRender: false, scrollTrigger: { trigger: el, start: "top 88%", once: true } });
    });
  });
});

document.addEventListener("DOMContentLoaded", function () {
  if (!window.gsap || !window.ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);
  var box = document.querySelector(".home-day-amt");
  var rows = gsap.utils.toArray(".home-day-ev");
  if (!box || rows.length < 2) return;
  var spans = gsap.utils.toArray(".home-day-swap", box);
  var vals = spans.map(function (s) { return parseFloat(s.textContent.replace(/[^0-9.\-]/g, "")) || 0; });
  var n = Math.min(vals.length, rows.length);
  var state = { v: vals[0] }, tween;
  function paint() {
    var txt = "$" + Math.round(state.v).toLocaleString("en-US");
    for (var i = 0; i < spans.length; i++) spans[i].textContent = txt;
  }
  gsap.matchMedia().add({ motion: "(prefers-reduced-motion: no-preference)", reduce: "(prefers-reduced-motion: reduce)" }, function (ctx) {
    var dur = ctx.conditions.motion ? 0.9 : 0;
    function go(i) {
      if (tween) tween.kill();
      tween = gsap.to(state, { v: vals[i], duration: dur, ease: "power2.out", onUpdate: paint, onComplete: paint });
    }
    for (var i = 1; i < n; i++) {
      (function (i) {
        ScrollTrigger.create({ trigger: rows[i], start: "top 55%", onEnter: function () { go(i); }, onLeaveBack: function () { go(i - 1); } });
      })(i);
    }
  });
});
