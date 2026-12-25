/* Rack builder: the form, the parts list and the quote request. All of it works without 3D; rack3d.js adds the picture.
   Nothing is sent anywhere. No tracking, no outside requests. */
(function () {
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var all = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var form = $("#rack"), stage = $(".rb-stage"); if (!form) return;
  var empty = new Set(), apart = false, scene = null, mark = null;
  document.documentElement.classList.add("js");

  function read() {
    var v = function (n) { var i = form.elements[n]; return i.value; };
    return { bays: +v("bays"), levels: +v("levels"), per: +v("per"), rows: +v("rows"), lh: +v("lh"), finish: v("finish"), ceiling: +v("ceiling"), empty: empty, apart: apart };
  }
  /* the same sizes as in rack3d.js, in centimetres so the sums are exact */
  function count(o) {
    var clear = o.per === 2 ? 190 : 280, lh = Math.round(o.lh * 100), W = o.bays * clear + (o.bays + 1) * 10, D = o.rows * 100 + (o.rows - 1) * 20;
    return { W: W, D: D, tall: o.levels * lh + 15, top: (o.levels + 1) * lh - 30, frames: o.rows * (o.bays + 1), beams: o.rows * o.bays * o.levels * 2, plates: o.rows * (o.bays + 1) * 2, spacers: o.rows === 2 ? (o.bays + 1) * 2 : 0, places: o.rows * o.bays * (o.levels + 1) * o.per };
  }
  function ids(o) {
    var out = []; for (var r = 0; r < o.rows; r++) for (var b = 0; b < o.bays; b++) for (var l = 0; l <= o.levels; l++) for (var q = 0; q < o.per; q++) out.push([r, b, l, q].join("."));
    return out;
  }
  var m = function (cm) { return (cm / 100).toFixed(2).replace(/0$/, ""); };
  var some = function (n, one, many) { return n + " " + (n === 1 ? one : many); };

  function show() {
    var o = read(), c = count(o), here = ids(o), on = here.filter(function (i) { return !empty.has(i); }).length, over = c.top - Math.round(o.ceiling * 100);
    var put = function (k, t) { all('[data-out="' + k + '"]').forEach(function (e) { e.textContent = t; }); };
    put("size", m(c.W) + " × " + m(c.D) + " m"); put("tall", m(c.tall) + " m"); put("area", (c.W * c.D / 10000).toFixed(1) + " m²"); put("places", c.places); put("ceiling", o.ceiling.toFixed(1) + " m");
    put("w", m(c.W) + " m"); put("h", m(c.tall) + " m"); put("d", m(c.D) + " m"); put("c", "Ceiling " + o.ceiling.toFixed(1) + " m");
    ["frames", "beams", "plates", "spacers"].forEach(function (k) { put(k, c[k]); }); put("pallets", on + " of " + c.places);
    $('[data-part="spacers"]').parentNode.hidden = !c.spacers;
    if (!c.spacers && mark === "spacers") light(null);
    var warn = $(".rb-fit"); warn.classList.toggle("over", over > 0);
    $("p", warn).textContent = over > 0 ? "Too high. The top load is " + m(over) + " m above the ceiling." : over === 0 ? "The top load just touches the ceiling." : "It fits, with " + m(-over) + " m to spare above the top load.";
    $("button", warn).hidden = over <= 0;
    var fill = on === 0 ? "none" : on === c.places ? "full" : on === c.places / 2 && here.every(function (i, k) { return empty.has(i) === (k % 2 === 1); }) ? "half" : "";
    all('input[name="fill"]').forEach(function (i) { i.checked = i.value === fill; i.disabled = apart; });
    $("#ask").value = "Please send me a quote for this rack.\n\n" + some(o.bays, "bay", "bays") + ", " + some(o.levels, "beam level", "beam levels") + ", " + (o.rows === 2 ? "two rows back to back" : "one row") + "\n" + o.per + " pallets side by side in each bay, " + o.lh.toFixed(1) + " m between levels, " + o.finish +
      "\nSize: " + m(c.W) + " m wide, " + m(c.D) + " m deep, " + m(c.tall) + " m high\nPallet places: " + c.places + "\nParts: " + c.frames + " frames, " + c.beams + " beams, " + c.plates + " floor plates" + (c.spacers ? ", " + c.spacers + " row spacers" : "") + "\nCeiling: " + o.ceiling.toFixed(1) + " m" + (over > 0 ? "\nNote: too high for this ceiling by " + m(over) + " m" : "");
    $(".rb-copied").textContent = "";
    if (scene) scene.set(o);
  }
  function light(k) { mark = k; all("[data-part]").forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-part") === k); }); if (scene) scene.mark(k); }

  form.addEventListener("input", function (e) {
    if (e.target.name === "fill") { empty.clear(); if (e.target.value !== "full") ids(read()).forEach(function (i, k) { if (e.target.value === "none" || k % 2) empty.add(i); }); }
    show();
  });
  form.addEventListener("submit", function (e) { e.preventDefault(); });
  $(".rb-fit button").addEventListener("click", function () {
    var pick = function (n, v) { form.elements[n].value = v; }, o = read(), hs = ["1.8", "1.5", "1.2"], best = null;
    /* keep as many levels as the ceiling allows, then the most height between them */
    for (var l = o.levels; l > 0 && !best; l--) for (var k = 0; k < 3 && !best; k++) if (+hs[k] <= o.lh && (l + 1) * Math.round(hs[k] * 100) - 30 <= Math.round(o.ceiling * 100)) best = [l, hs[k]];
    if (best) { pick("levels", best[0]); pick("lh", best[1]); show(); $(".rb-fit").focus(); }
  });
  all("[data-part]").forEach(function (b) {
    var k = b.getAttribute("data-part");
    b.addEventListener("click", function () { light(mark === k ? null : k); });
    b.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse" && scene) scene.mark(k); });
    b.addEventListener("pointerleave", function (e) { if (e.pointerType === "mouse" && scene) scene.mark(mark); });
  });
  all("[data-view]").forEach(function (b) { b.addEventListener("click", function () { if (scene) scene.view(+b.getAttribute("data-view")); }); });
  $(".rb-apart").addEventListener("click", function () { apart = !apart; this.setAttribute("aria-pressed", apart); this.textContent = apart ? "Put it together" : "Take it apart"; show(); });
  $(".rb-copy").addEventListener("click", function () {
    var t = $("#ask"), say = $(".rb-copied"), ok = function () { say.textContent = "Copied. In a real shop this would go to the seller."; };
    var old = function () { t.focus(); t.select(); try { if (document.execCommand("copy")) return ok(); } catch (e) {} say.textContent = "Select the text and copy it."; };
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(t.value).then(ok, old); else old();
  });
  form.hidden = false; show();

  /* ---------- the 3D picture, last ---------- */
  function still() { stage.classList.add("still"); stage.classList.remove("live"); }
  function load() {
    var c = navigator.connection || {}, gl = null;
    if (c.saveData || /(^|-)2g$/.test(c.effectiveType || "")) return still();
    try { gl = document.createElement("canvas").getContext("webgl2"); } catch (e) {}
    if (!gl) return still();
    var lose = gl.getExtension("WEBGL_lose_context"); if (lose) lose.loseContext();
    import("./rack3d.js").then(function (x) {
      var tags = {}; all(".rb-stage [data-tag]").forEach(function (t) { tags[t.getAttribute("data-tag")] = t; });
      scene = x.start({
        stage: stage, canvas: $("canvas", stage), tags: tags, state: read(),
        onToggle: function (id) { if (empty.has(id)) empty.delete(id); else empty.add(id); show(); },
        onReady: function () { stage.classList.add("live"); }, onLost: still, onBack: function () { stage.classList.remove("still"); stage.classList.add("live"); }
      });
      if (mark) scene.mark(mark);
      window.__rack = scene;
    }).catch(still);
  }
  var idle = window.requestIdleCallback || function (f) { return setTimeout(f, 200); };
  if (document.readyState === "complete") idle(load); else addEventListener("load", function () { idle(load, { timeout: 1500 }); });
})();
