/* Video cards: a.reel links to an MP4. With this script the video opens in a player on the page;
   without it the link opens the file. Nothing loads until a visitor presses play. */
(function () {
  var links = Array.prototype.slice.call(document.querySelectorAll("a.reel"));

  /* only one video plays at a time */
  document.addEventListener("play", function (e) {
    document.querySelectorAll("video").forEach(function (v) { if (v !== e.target) v.pause(); });
  }, true);

  if (!links.length || !window.HTMLDialogElement) return;
  var box = document.createElement("dialog"), at = 0;
  box.className = "screen";
  box.setAttribute("aria-labelledby", "screen-t");
  box.innerHTML = '<video controls playsinline></video><div class="screen-side"><h2 id="screen-t"></h2><p class="screen-p"></p><p class="screen-m"></p>' +
    '<div class="screen-go"><button type="button" data-go="-1">Previous</button><button type="button" data-go="1">Next</button><button type="button" class="screen-x">Close</button></div></div>';
  document.body.appendChild(box);
  var v = box.querySelector("video");

  function show(i) {
    at = (i + links.length) % links.length;
    var a = links[at], card = a.closest("li"), img = a.querySelector("img");
    box.querySelector("h2").textContent = card.querySelector("h3, h4").textContent;
    box.querySelector(".screen-p").textContent = (card.querySelector("p") || {}).textContent || "";
    box.querySelector(".screen-m").textContent = a.getAttribute("data-note") || "";
    v.poster = img.currentSrc || img.src;
    v.src = a.href;
    var p = v.play();
    if (p) p.catch(function () { /* the visitor can press play */ });
  }
  links.forEach(function (a, i) {
    a.addEventListener("click", function (e) {
      if (e.ctrlKey || e.metaKey || e.shiftKey || e.button) return;
      e.preventDefault();
      box.showModal();
      show(i);
    });
  });
  box.addEventListener("click", function (e) {
    var go = e.target.closest("[data-go]");
    if (go) show(at + Number(go.getAttribute("data-go")));
    else if (e.target === box || e.target.closest(".screen-x")) box.close();
  });
  box.addEventListener("keydown", function (e) {
    if (e.target === v) return; /* there the arrows move through the video */
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") { e.preventDefault(); show(at + (e.key === "ArrowRight" ? 1 : -1)); }
  });
  box.addEventListener("close", function () {
    v.pause(); v.removeAttribute("src"); v.load();
    links[at].focus({ preventScroll: true });
  });
})();
