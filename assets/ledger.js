/* The balance bar: counts the figures on this page and checks each one names its source.
   A figure is any element marked class="f". Its source is in data-src. No tracking, no network. */
(function () {
  var figs = document.querySelectorAll(".f");
  var sourced = 0;
  figs.forEach(function (el) {
    var s = el.getAttribute("data-src");
    if (s) { sourced++; el.title = "Source: " + s; }
  });
  var open = figs.length - sourced;
  var bar = document.querySelector(".bar");
  if (!bar) return;
  bar.querySelector(".count").textContent = figs.length;
  bar.querySelector(".open").textContent = open;
  var ok = bar.querySelector(".ok");
  ok.textContent = open === 0 ? "BALANCED" : "CHECK";
  if (open) ok.classList.add("off");
})();

/* Work page filter: chips show or hide cards by maker. Without JavaScript every card stays visible. */
(function () {
  var box = document.querySelector(".chips");
  if (!box) return;
  box.hidden = false;
  var cards = document.querySelectorAll("[data-maker]");
  var out = document.querySelector(".shown");
  function show(key) {
    var n = 0;
    cards.forEach(function (c) {
      var on = key === "all" || c.getAttribute("data-maker") === key;
      c.hidden = !on;
      if (on) n++;
    });
    box.querySelectorAll("button").forEach(function (b) {
      b.setAttribute("aria-pressed", b.getAttribute("data-filter") === key ? "true" : "false");
    });
    if (out) out.textContent = "Showing " + n + " of " + cards.length + " projects";
  }
  box.addEventListener("click", function (e) {
    var b = e.target.closest("button[data-filter]");
    if (b) show(b.getAttribute("data-filter"));
  });
  show("all");
})();

/* Motion: sections slide up as they come into view, and big figures count up to their value.
   Nothing moves for visitors who ask their system for less motion, and without JavaScript
   everything is simply visible. The final text of every figure is exactly what is in the page. */
(function () {
  if (!window.matchMedia || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  if (!("IntersectionObserver" in window)) return;
  var root = document.documentElement;
  root.classList.add("motion");

  var sel = ".code, .tile, .card, .svc2 li, .band-top, .steps li, .ledger tbody tr, .contact, .shot, " +
            ".prose, .strip, .job, .svc, .slot, .player, .work-grid .card, .hero2-fig";
  var items = Array.prototype.slice.call(document.querySelectorAll(sel)).filter(function (el) {
    return !el.closest(".rise") && !el.classList.contains("rise");
  });
  items.forEach(function (el) { el.classList.add("reveal"); });

  /* stagger siblings in the same row so a grid fills in left to right */
  items.forEach(function (el) {
    var sibs = el.parentElement ? Array.prototype.filter.call(el.parentElement.children, function (c) {
      return c.classList.contains("reveal");
    }) : [];
    var i = sibs.indexOf(el);
    if (i > 0) el.style.transitionDelay = Math.min(i, 6) * 70 + "ms";
  });

  function countUp(el) {
    if (el.dataset.counted) return;
    el.dataset.counted = "1";
    var node = el.firstChild;
    if (!node || node.nodeType !== 3) return;
    var m = node.nodeValue.match(/^(\$?)([\d,]+)(\.\d+)?(.*)$/);
    if (!m) return;
    var whole = parseInt(m[2].replace(/,/g, ""), 10);
    if (!isFinite(whole) || whole < 10) return;
    var original = node.nodeValue;
    var dec = m[3] ? m[3].length - 1 : 0;
    var target = parseFloat(m[2].replace(/,/g, "") + (m[3] || ""));
    var t0 = null, dur = 1100;
    el.setAttribute("aria-label", el.textContent);
    function fmt(v) {
      return m[1] + v.toLocaleString("en-US", { minimumFractionDigits: dec, maximumFractionDigits: dec }) + m[4];
    }
    function step(ts) {
      if (t0 === null) t0 = ts;
      var p = Math.min((ts - t0) / dur, 1);
      var e = 1 - Math.pow(1 - p, 3);
      node.nodeValue = p < 1 ? fmt(target * e) : original;
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (!en.isIntersecting) return;
      en.target.classList.add("in");
      en.target.querySelectorAll(".ledger .fig .f, .band-fig .f, .tally .f").forEach(countUp);
      if (en.target.matches(".tally .f, .band-fig .big .f")) countUp(en.target);
      io.unobserve(en.target);
    });
  }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
  items.forEach(function (el) { io.observe(el); });
  document.querySelectorAll(".tally, .band-fig").forEach(function (el) { io.observe(el); });
})();

/* Hero stage: the image tilts toward the pointer and a soft light follows it.
   On touch screens and for reduced-motion visitors it stays still (touch: a slow float). */
(function () {
  var stage = document.querySelector("[data-stage]");
  if (!stage) return;
  var img = stage.querySelector(".stage-img");
  if (img) {
    var ph = stage.querySelector(".stage-ph");
    var ready = function () { if (ph) ph.hidden = true; };
    if (img.complete && img.naturalWidth) ready(); else img.addEventListener("load", ready);
  }
  var still = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (still) return;
  var tilt = stage.querySelector(".stage-tilt");
  var fine = window.matchMedia && window.matchMedia("(pointer: fine)").matches;
  if (!fine) { stage.classList.add("idle"); return; }
  var raf = null;
  stage.addEventListener("pointermove", function (e) {
    var r = tilt.getBoundingClientRect();
    var x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    if (raf) cancelAnimationFrame(raf);
    raf = requestAnimationFrame(function () {
      tilt.style.transform = "rotateY(" + ((x - 0.5) * 10).toFixed(2) + "deg) rotateX(" + ((0.5 - y) * 8).toFixed(2) + "deg)";
      tilt.style.setProperty("--mx", (x * 100).toFixed(1) + "%");
      tilt.style.setProperty("--my", (y * 100).toFixed(1) + "%");
      if (img && img.isConnected) img.style.transform = "scale(1.06) translate(" + ((0.5 - x) * 14).toFixed(1) + "px," + ((0.5 - y) * 10).toFixed(1) + "px)";
    });
  });
  stage.addEventListener("pointerleave", function () {
    tilt.style.transform = "";
    if (img && img.isConnected) img.style.transform = "";
  });
})();

/* Service finder: pick a problem, see the service that fits. Without JavaScript every panel shows. */
(function () {
  var box = document.querySelector("[data-finder]");
  if (!box) return;
  var tabs = Array.prototype.slice.call(box.querySelectorAll('[role="tab"]'));
  var panels = Array.prototype.slice.call(box.querySelectorAll('[role="tabpanel"]'));
  var fine = window.matchMedia && window.matchMedia("(pointer: fine)").matches;
  box.classList.add("is-js");
  function show(i, focus) {
    tabs.forEach(function (t, j) {
      var on = i === j;
      t.setAttribute("aria-selected", on ? "true" : "false");
      t.tabIndex = on ? 0 : -1;
      panels[j].classList.toggle("on", on);
      panels[j].hidden = !on;
    });
    if (focus) tabs[i].focus();
    var strip = tabs[i].parentNode;
    if (strip.scrollWidth > strip.clientWidth) strip.scrollLeft = tabs[i].offsetLeft - tabs[0].offsetLeft - 12;
  }
  tabs.forEach(function (t, i) {
    t.addEventListener("click", function () { box.classList.add("touched"); show(i, false); });
    t.addEventListener("mouseenter", function () { if (fine) { box.classList.add("touched"); show(i, false); } });
    t.addEventListener("keydown", function (e) {
      var n = tabs.length, k = e.key, j = null;
      if (k === "ArrowDown" || k === "ArrowRight") j = (i + 1) % n;
      if (k === "ArrowUp" || k === "ArrowLeft") j = (i - 1 + n) % n;
      if (k === "Home") j = 0;
      if (k === "End") j = n - 1;
      if (j !== null) { e.preventDefault(); box.classList.add("touched"); show(j, true); }
    });
  });
  show(0, false);
})();

/* Brief builder: writes the brief as you type and opens your own email app. Nothing is sent from the site. */
(function () {
  var box = document.querySelector("[data-brief]");
  if (!box) return;
  var form = box.querySelector("form");
  var out = box.querySelector("[data-brief-text]");
  var copyBtn = box.querySelector("[data-brief-copy]");
  var to = form.getAttribute("action").replace("mailto:", "");
  function picked() {
    return Array.prototype.slice.call(form.querySelectorAll('input[name="svc"]:checked')).map(function (c) { return c.value; });
  }
  function val(n) { return (form.elements[n].value || "").trim(); }
  function text() {
    var s = picked();
    return "Hi Junaid,\n\n" +
      "We need: " + (s.length ? s.join(", ") : "(not picked yet)") + "\n" +
      "What is going wrong today: " + (val("problem") || "-") + "\n" +
      "What we use today: " + (val("tools") || "-") + "\n" +
      "When we need it: " + (val("when") || "-") + "\n";
  }
  function subject() {
    var s = picked();
    return "Quillfield Studio brief: " + (s.length ? s.join(", ") : "new project");
  }
  function render() { out.textContent = text(); }
  form.addEventListener("input", render);
  form.addEventListener("change", render);
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    window.location.href = "mailto:" + to + "?subject=" + encodeURIComponent(subject()) + "&body=" + encodeURIComponent(text());
  });
  copyBtn.addEventListener("click", function () {
    var t = subject() + "\n\n" + text();
    var done = function () { copyBtn.textContent = "Copied"; setTimeout(function () { copyBtn.textContent = "Copy the brief"; }, 1800); };
    if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(t).then(done, function () {}); return; }
    var a = document.createElement("textarea");
    a.value = t; document.body.appendChild(a); a.select();
    try { document.execCommand("copy"); done(); } catch (x) {}
    a.remove();
  });
  render();
})();

/* Service rows: on a desktop pointer, a picture of the proof follows the cursor. */
(function () {
  var rows = document.querySelectorAll("[data-preview]");
  if (!rows.length || !window.matchMedia) return;
  if (!window.matchMedia("(pointer: fine)").matches || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var tip = document.createElement("div");
  tip.className = "svc-preview";
  tip.setAttribute("aria-hidden", "true");
  var im = document.createElement("img");
  im.alt = "";
  tip.appendChild(im);
  document.body.appendChild(tip);
  var raf = null;
  Array.prototype.forEach.call(rows, function (a) {
    a.addEventListener("mouseenter", function () { im.src = a.getAttribute("data-preview"); tip.classList.add("on"); });
    a.addEventListener("mouseleave", function () { tip.classList.remove("on"); });
    a.addEventListener("mousemove", function (e) {
      if (raf) cancelAnimationFrame(raf);
      raf = requestAnimationFrame(function () {
        tip.style.transform = "translate(" + (e.clientX + 28) + "px," + (e.clientY - 90) + "px) rotate(-2deg)";
      });
    });
  });
})();

/* v12 motion: letter rise on the name, scroll reveals, magnetic main button. Off when the user asks for reduced motion. */
(function () {
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce || !('IntersectionObserver' in window)) return;
  document.documentElement.classList.add('js-motion');
  var i = 0;
  document.querySelectorAll('[data-letters]').forEach(function (el) {
    var text = el.textContent;
    el.setAttribute('aria-label', text);
    el.textContent = '';
    text.split('').forEach(function (c) {
      var s = document.createElement('span');
      s.className = 'ch';
      s.setAttribute('aria-hidden', 'true');
      s.textContent = c;
      s.style.animationDelay = (0.05 + i * 0.045) + 's';
      i++;
      el.appendChild(s);
    });
  });
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    });
  }, { rootMargin: '0px 0px -8% 0px' });
  document.querySelectorAll('.reveal').forEach(function (el, n) {
    el.style.transitionDelay = Math.min(n % 7, 6) * 0.05 + 's';
    io.observe(el);
  });
  document.querySelectorAll('.magnetic').forEach(function (b) {
    b.addEventListener('pointermove', function (ev) {
      var r = b.getBoundingClientRect();
      var x = (ev.clientX - r.left - r.width / 2) * 0.18;
      var y = (ev.clientY - r.top - r.height / 2) * 0.28;
      b.style.transform = 'translate(' + x + 'px,' + y + 'px)';
    });
    b.addEventListener('pointerleave', function () { b.style.transform = ''; });
  });
})();

/* v15 plans: billing period switch. Without JavaScript all three prices show on each card. */
(function () {
  var box = document.querySelector(".plans");
  if (!box) return;
  var group = box.querySelector(".period");
  box.classList.add("js");
  group.hidden = false;
  group.addEventListener("click", function (e) {
    var b = e.target.closest("button[data-set]");
    if (!b) return;
    box.setAttribute("data-period", b.getAttribute("data-set"));
    group.querySelectorAll("button").forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
  });
})();

/* v16 region prices. Order: ?region=pk|intl link, then the visitor's last choice, then the time zone
   (Asia/Karachi shows rupees, anywhere else US dollars). Without JavaScript the rupee prices show. */
(function () {
  var root = document.documentElement, KEY = "qs-region";
  var q = (location.search.match(/[?&]region=(pk|intl)\b/) || [])[1];
  var saved = null, tz = "";
  try { saved = localStorage.getItem(KEY); } catch (e) {}
  try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch (e) {}
  var region = q || saved || (tz && tz !== "Asia/Karachi" ? "intl" : "pk");
  function set(r, remember) {
    root.setAttribute("data-region", r);
    document.querySelectorAll(".region button[data-region-set]").forEach(function (b) {
      b.setAttribute("aria-pressed", b.getAttribute("data-region-set") === r ? "true" : "false");
    });
    if (remember) { try { localStorage.setItem(KEY, r); } catch (e) {} }
  }
  set(region, !!q);
  document.querySelectorAll(".region").forEach(function (g) {
    g.hidden = false;
    g.addEventListener("click", function (e) {
      var b = e.target.closest("button[data-region-set]");
      if (b) set(b.getAttribute("data-region-set"), true);
    });
  });
})();
