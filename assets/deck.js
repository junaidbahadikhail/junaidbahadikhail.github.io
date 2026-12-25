/* "Selected work", on the home page and the Projects page: a stack you scroll through on wide
   screens, a row you swipe on phones. Links and words work without this file. No outside requests. */
(function () {
  var deck = document.querySelector(".deck");
  if (!deck) return;
  var all = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var make = function (tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
  var reduce = matchMedia("(prefers-reduced-motion: reduce)");
  var list = deck.querySelector("ul"), items = all("li", deck), last = items.length - 1, index = deck.querySelector(".deck-index");
  var sheets = items.map(function (li) { return li.querySelector(".sheet"); }), tabs = [];
  var sides = sheets.map(function (s) { return s.appendChild(make("span", "side")); });   /* the side of each carton */
  var now = -1, aim = -1, queued = 0, stacked = false;
  var fan = deck.classList.contains("first") ? 0 : 1, since = 0;   /* at the top of a page the stack fans out once */
  deck.style.setProperty("--n", last);

  /* arrows and "3 of 8" */
  var nav = make("div", "deck-nav"), count = make("p", "count"), say = make("p", "deck-say");
  nav.setAttribute("role", "group"); nav.setAttribute("aria-label", "Step through the projects"); say.setAttribute("role", "status");
  var arrow = function (sign, name, by) {
    var b = make("button", "", sign); b.type = "button"; b.setAttribute("aria-label", name);
    b.addEventListener("click", function () {
      var i = (aim < 0 ? now : aim) + by;
      if (i < 0 || i > last) return;
      go(i); say.textContent = items[i].getAttribute("data-name") + ", " + (i + 1) + " of " + items.length;
    });
    nav.appendChild(b); return b;
  };
  var prev = arrow("\u2190", "Previous project", -1), next = arrow("\u2192", "Next project", 1);
  nav.appendChild(count); nav.appendChild(say);
  list.parentNode.insertBefore(nav, list.nextSibling);

  items.forEach(function (li, i) {
    var b = make("button", "", li.getAttribute("data-name")); b.type = "button";
    b.addEventListener("click", function () { go(i); });
    index.appendChild(b); tabs.push(b);
    /* pointing at a picture lights up its name, and the other way round */
    [[sheets[i], b], [b, li]].forEach(function (p) {
      p[0].addEventListener("pointerenter", function () { p[1].classList.add("peek"); });
      p[0].addEventListener("pointerleave", function () { p[1].classList.remove("peek"); });
    });
    /* a picture that is not selected yet comes to the front first; the selected one opens */
    sheets[i].addEventListener("click", function (e) {
      if (i === now || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      e.preventDefault(); go(i);
    });
    /* by keyboard: show the project that has the focus, after the browser has done its own scrolling */
    li.querySelector(".cap a").addEventListener("focus", function () {
      if (stacked && this.matches(":focus-visible")) requestAnimationFrame(function () { go(i, true); });
    });
  });

  var span = function () { return deck.offsetHeight - innerHeight; };
  var left = function (i) { return items[i].offsetLeft - items[0].offsetLeft; };
  function go(i, jump) {
    var how = jump || reduce.matches ? "instant" : "smooth";
    aim = i;
    if (stacked) scrollTo({ top: deck.getBoundingClientRect().top + scrollY + span() * i / last, behavior: how });
    else list.scrollTo({ left: left(i), behavior: how });
    queue();
  }
  function select(i) {
    if (i === aim) aim = -1;
    if (i === now) return;
    now = i;
    items.forEach(function (li, k) { li.classList.toggle("now", k === i); });
    tabs.forEach(function (b, k) { if (k === i) b.setAttribute("aria-current", "true"); else b.removeAttribute("aria-current"); });
    count.innerHTML = "<b>" + (i + 1) + "</b> of " + items.length;
    prev.setAttribute("aria-disabled", i === 0); next.setAttribute("aria-disabled", i === last);
  }
  function draw() {
    queued = 0;
    if (!stacked) {
      var best = 0;
      items.forEach(function (li, i) { if (Math.abs(left(i) - list.scrollLeft) < Math.abs(left(best) - list.scrollLeft)) best = i; });
      select(best); return;
    }
    var pos = Math.min(1, Math.max(0, -deck.getBoundingClientRect().top / span())) * last;
    /* rest on each project, move between them */
    var base = Math.floor(pos), f = Math.min(1, Math.max(0, (pos - base - 0.2) / 0.6)); f = f * f * (3 - 2 * f);
    var p = base + f, out = 1;
    if (fan < 1) {
      var t = performance.now(); if (!since) since = t;
      fan = scrollY > 40 ? 1 : Math.min(1, (t - since) / 900); out = 1 - Math.pow(1 - fan, 4);
      if (fan < 1) queue();
    }
    sheets.forEach(function (el, i) {
      var d = i > p ? (i - p) * out : i - p, a = Math.min(1, Math.abs(d));
      var x = d >= 0 ? d * 12 + a * 17 : d * 84, y = d >= 0 ? -d * 9.5 - a * 6 : -d * 34, z = d >= 0 ? -a * 60 - d * 95 : -d * 200;
      el.style.transform = "perspective(1700px) translate3d(" + x + "%," + y + "%," + z + "px) rotateY(" + (-13 - a * 21) + "deg)";
      sides[i].style.transform = "scaleX(" + Math.tan((13 + a * 21) * Math.PI / 180).toFixed(3) + ")";
      el.style.opacity = d < 0 ? Math.max(0, 1 + d * 1.8) : 1;
      el.style.zIndex = 100 - i; el.style.visibility = d <= -0.56 ? "hidden" : "visible";
    });
    index.style.setProperty("--p", p.toFixed(3));
    select(Math.round(p));
  }
  function queue() { if (!queued) queued = requestAnimationFrame(draw); }
  function mode() {
    stacked = innerWidth >= 860 && innerHeight >= 560 && !reduce.matches;
    deck.classList.toggle("d3", stacked);
    if (!stacked) sheets.concat(sides).forEach(function (el) { el.removeAttribute("style"); });
    aim = -1; queue();
  }
  /* a visitor who scrolls by hand decides where to go, not the last button pressed */
  ["wheel", "touchstart", "keydown"].forEach(function (t) { addEventListener(t, function (e) {
    if (e.key !== "Enter" && e.key !== " " && !nav.contains(e.target)) aim = -1;
  }, { passive: true }); });
  addEventListener("scroll", queue, { passive: true }); list.addEventListener("scroll", queue, { passive: true });
  addEventListener("resize", mode); reduce.addEventListener("change", mode);
  deck.classList.add("on"); mode();

  /* fetch the pictures a little before the stack arrives: the two in front first, then the rest */
  var pics = all("img", deck), wait = 2, asked = false;
  function fetchPics() {
    if (asked) return; asked = true;
    pics.slice(0, 2).forEach(function (i) {
      var then = function () { if (--wait === 0) pics.slice(2).forEach(function (p) { p.loading = "eager"; }); };
      if (i.complete && i.naturalWidth) then();
      else { i.addEventListener("load", then, { once: true }); i.addEventListener("error", then, { once: true }); i.loading = "eager"; }
    });
  }
  all('a[href="#work"]').forEach(function (a) { a.addEventListener("pointerdown", fetchPics); });
  if ("IntersectionObserver" in window) {
    var near = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { near.disconnect(); fetchPics(); } }, { rootMargin: "160% 0px" });
    near.observe(deck);
  } else fetchPics();
})();
