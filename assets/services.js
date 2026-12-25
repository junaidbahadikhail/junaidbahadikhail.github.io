/* Services page: the 900 cartons from Home stand beside the text and rebuild for each service.
   Wide screens only. Phones, data saver and browsers without 3D show a still picture in each part instead.
   Words, prices and links work without this file. No tracking, no outside requests. */
(function () {
  var pin = document.querySelector(".svc-pin"), root = document.documentElement;
  if (!pin) return;
  var wide = matchMedia("(min-width: 1240px)"), SHAPES = [0, 2, 3, 4, 5, 6], started = false;   /* stock room, two equal books, the checked line, a web page, a video, a house */
  var all = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };
  function still() { root.classList.remove("s3d"); }

  function load() {
    if (started || !wide.matches) return;
    var c = navigator.connection || {};
    if (c.saveData || /(^|-)2g$/.test(c.effectiveType || "")) { still(); return; }
    var gl = null;
    try { gl = document.createElement("canvas").getContext("webgl2"); } catch (e) {}
    if (!gl) { still(); return; }
    var lose = gl.getExtension("WEBGL_lose_context"); if (lose) lose.loseContext();
    started = true; root.classList.add("s3d");
    import("./home3d.js").then(function (m) {
      var scene = m.start({
        stage: pin, canvas: pin.querySelector("canvas"), chapters: all(".svc-part"), labels: all(".svc-pin .stage-tag"), pauseBtn: pin.querySelector(".pause"),
        plan: SHAPES, side: true,
        onReady: function () { pin.classList.add("live"); }, onLost: still, onBack: function () { root.classList.add("s3d"); }
      });
      /* point at a service, or tab to it, and the cartons build its shape */
      all(".toc a").forEach(function (a, k) {
        ["pointerenter", "focus"].forEach(function (t) { a.addEventListener(t, function (e) { if (e.pointerType !== "touch") scene.show(SHAPES[k]); }); });
        ["pointerleave", "blur"].forEach(function (t) { a.addEventListener(t, function () { scene.show(-1); }); });
      });
      window.__cartons = scene;
    }).catch(still);
  }
  var idle = window.requestIdleCallback || function (f) { return setTimeout(f, 200); };
  if (document.readyState === "complete") idle(load); else addEventListener("load", function () { idle(load, { timeout: 1500 }); });
  wide.addEventListener("change", load);
})();
