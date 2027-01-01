/* Blog post and project pages: copy buttons, current section in the contents, back to top.
   The page is complete without it. */
(function () {
  "use strict";

  /* ---------- copy code ---------- */
  document.querySelectorAll(".cds-snippet").forEach(function (snippet) {
    var button = snippet.querySelector(".cds-snippet__copy");
    var status = snippet.querySelector(".cds-snippet__status");
    var timer;
    if (!navigator.clipboard) return; // only available over https and on localhost
    button.hidden = false;
    button.addEventListener("click", function () {
      navigator.clipboard.writeText(snippet.querySelector("code").textContent.replace(/\n$/, "")).then(function () {
        status.textContent = button.dataset.copied;
        clearTimeout(timer);
        timer = setTimeout(function () { status.textContent = ""; }, 2000);
      });
    });
  });

  /* ---------- contents ---------- */
  var contents = document.getElementById("contents");
  var aside = document.querySelector(".cds-article__aside");
  var small = window.matchMedia("(max-width: 991.98px)");
  var sections = [];
  var current = null;

  if (contents) {
    sections = Array.from(contents.querySelectorAll("a")).map(function (link) {
      return { link: link, heading: document.getElementById(decodeURIComponent(link.hash.slice(1))) };
    }).filter(function (s) { return s.heading; });

    // Folds on small screens only; next to the text it is always open.
    var adapt = function () {
      contents.open = !small.matches;
      contents.querySelector("summary").tabIndex = small.matches ? 0 : -1;
    };
    small.addEventListener("change", adapt);
    adapt();
  }

  function markSection() {
    var next = sections[0];
    sections.forEach(function (s) { if (s.heading.getBoundingClientRect().top < 120) next = s; });
    if (!next || next === current) return;
    if (current) current.link.removeAttribute("aria-current");
    next.link.setAttribute("aria-current", "true");
    current = next;
    // Keep it in view when the contents are taller than the screen.
    var top = next.link.offsetTop, bottom = top + next.link.offsetHeight;
    if (top < aside.scrollTop || bottom > aside.scrollTop + aside.clientHeight) aside.scrollTop = top - aside.clientHeight / 2;
  }

  /* ---------- back to top: on pages over three screens long, after the first screen ---------- */
  var toTop = document.querySelector(".cds-back-to-top");
  function showToTop() {
    var long = document.documentElement.scrollHeight > 3 * window.innerHeight;
    toTop.classList.toggle("is-visible", long && window.scrollY > window.innerHeight);
  }

  var waiting = false;
  function update() { waiting = false; markSection(); showToTop(); }
  function request() { if (!waiting) { waiting = true; requestAnimationFrame(update); } }
  window.addEventListener("scroll", request, { passive: true });
  window.addEventListener("resize", request);
  update();
})();
