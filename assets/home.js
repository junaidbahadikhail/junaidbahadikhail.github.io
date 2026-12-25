/* Home page behaviour. Words, prices and links work without this file; it adds the live
   reconciliation and loads the 3D scene last. The work stack is in deck.js. No tracking, no outside requests. */
(function () {
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var all = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduce = matchMedia("(prefers-reduced-motion: reduce)");
  var stage = $(".stage"), scene = null, tags = all(".stage-tag");

  /* ---------- find the difference ---------- */
  var box = $(".diff");
  if (box) {
    var out = $("output", box), hint = $(".hint", box), say = $(".sr-status", box), btns = all("button", box);
    var left = 28208999, done = 0, raf = 0;               /* whole cents, so the sum is exact */
    var money = function (c) {
      var s = (Math.abs(c) / 100).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
      return (c < 0 ? "\u2212$" : "$") + s;
    };
    var roll = function (from, to) {
      cancelAnimationFrame(raf);
      if (reduce.matches) { out.textContent = money(to); return; }
      var t0 = null;
      raf = requestAnimationFrame(function step(t) {
        if (t0 === null) t0 = t;
        var p = Math.min((t - t0) / 700, 1), e = 1 - Math.pow(1 - p, 4);
        out.textContent = money(p < 1 ? Math.round(from + (to - from) * e) : to);
        if (p < 1) raf = requestAnimationFrame(step);
      });
    };
    var find = function (k) {
      var b = btns[k]; if (!b || b.getAttribute("aria-disabled") === "true") return;
      var amt = +b.getAttribute("data-cents"), from = left;
      left -= amt; done++; box.classList.add("started");
      b.setAttribute("aria-disabled", "true");
      b.textContent = b.getAttribute("data-cause");
      var n = document.createElement("b"); n.textContent = (amt > 0 ? "+" : "") + money(amt); b.appendChild(n);
      roll(from, left);
      if (left === 0) {
        box.classList.add("done");
        hint.innerHTML = 'Every cent has a cause. <a href="work/stock-ledger-tieout/index.html">See how it was done</a>';
      } else hint.textContent = "Found " + done + " of 3. Keep going until it reaches zero.";
      say.textContent = b.getAttribute("data-cause") + ", " + money(amt) + ". Unexplained is now " + money(left) + ".";
      if (scene) { scene.find(k); point(k, amt); }
    };
    /* the reason, right above the carton: on a phone the total can be below the screen */
    var tag = null, point = function (k, amt) {
      if (!tag) { tag = document.createElement("p"); tag.className = "stage-tag cause"; tag.setAttribute("aria-hidden", "true"); tag.setAttribute("data-at", "0"); stage.appendChild(tag); tags.push(tag); }
      tag.textContent = btns[k].getAttribute("data-cause");
      var n = document.createElement("b"); n.textContent = (amt > 0 ? "+" : "") + money(amt) + (left === 0 ? ", all explained" : ", " + (3 - done) + " to go"); tag.appendChild(n);
      tag.setAttribute("data-xyz", scene.above(k));
    };
    btns.forEach(function (b, k) { b.addEventListener("click", function () { find(k); }); });
    box.hidden = false;
  }

  /* ---------- read one month of the gap ---------- */
  var mon = $(".month"), slide = mon && $("input", mon), mtag = null;
  var readMonth = function (k) {
    var c = +slide.getAttribute("data-cents").split(",")[k], amt = "$" + (Math.abs(c) / 100).toLocaleString("en-US", { minimumFractionDigits: 2 });
    slide.value = k + 1; $("label span", mon).textContent = "Month " + (k + 1); var out = $("output", mon), way = document.createElement("small"); out.textContent = amt + " "; way.textContent = c > 0 ? "too high" : "too low"; out.appendChild(way);
    slide.setAttribute("aria-valuetext", "Month " + (k + 1) + ": " + amt + (c > 0 ? " too high" : " too low"));
    if (!scene) return;
    if (!mtag) { mtag = document.createElement("p"); mtag.className = "stage-tag cause"; mtag.setAttribute("aria-hidden", "true"); mtag.setAttribute("data-at", "1"); stage.appendChild(mtag); tags.push(mtag); }
    mtag.textContent = "Month " + (k + 1); var n = document.createElement("b"); n.textContent = amt + (c > 0 ? " too high" : " too low"); mtag.appendChild(n);
    mtag.setAttribute("data-xyz", scene.month(k));
  };
  if (mon) { mon.hidden = false; slide.addEventListener("input", function () { readMonth(slide.value - 1); }); }

  /* ---------- the 3D scene, last ---------- */
  function poster() {
    if (!stage) return;
    document.body.classList.add("no3d");
    if ($(".poster", stage)) return;
    var i = new Image(); i.className = "poster"; i.alt = ""; i.src = matchMedia("(max-width: 859px) and (min-height: 500px), (max-width: 599px)").matches ? "img/stockroom-m.webp" : "img/stockroom.webp";
    stage.insertBefore(i, stage.firstChild);
  }
  function load() {
    var c = navigator.connection || {};
    if (c.saveData || /(^|-)2g$/.test(c.effectiveType || "")) { poster(); return; }
    var test = document.createElement("canvas"), gl = null;
    try { gl = test.getContext("webgl2"); } catch (e) {}
    if (!gl) { poster(); return; }
    var lose = gl.getExtension("WEBGL_lose_context"); if (lose) lose.loseContext();
    import("./home3d.js").then(function (m) {
      scene = m.start({
        stage: stage, canvas: $("canvas", stage), chapters: all(".chapter"), labels: tags, pauseBtn: $(".pause"),
        onFind: function (k) { if (btns) btns[k].click(); },
        onMonth: readMonth,
        onReady: function () { stage.classList.add("live"); },
        onLost: poster, onBack: function () { document.body.classList.remove("no3d"); }   /* the graphics card can reset mid-visit */
      });
      if (btns) btns.forEach(function (b, k) { if (b.getAttribute("aria-disabled") === "true") scene.find(k); });
      window.__cartons = scene;
    }).catch(function () { poster(); });
  }
  if (stage) {
    var idle = window.requestIdleCallback || function (f) { return setTimeout(f, 200); };
    if (document.readyState === "complete") idle(load); else addEventListener("load", function () { idle(load, { timeout: 1500 }); });
  }
})();
