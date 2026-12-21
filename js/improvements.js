// İyileştirmeler: önbellek kaydı, okuma ilerlemesi, yukarı dön,
// kaldığın yerden devam baloncuğu.
(function () {
  "use strict";
  if ("serviceWorker" in navigator) {
    window.addEventListener("load", function () {
      navigator.serviceWorker.register("sw.js").catch(function () {});
    });
  }

  var style = document.createElement("style");
  style.textContent = [
    "#vm-progress{position:fixed;top:0;left:0;height:3px;width:0;z-index:9996;background:var(--accent,#e8a13a);transition:width .12s linear;pointer-events:none}",
    "#vm-top-btn{position:fixed;left:16px;bottom:calc(16px + env(safe-area-inset-bottom,0px));z-index:9995;display:none;width:46px;height:46px;border-radius:999px;border:2px solid var(--accent,#e8a13a);background:var(--primary-dark,#123c2e);color:#fff8ea;font-size:20px;font-weight:900;cursor:pointer;box-shadow:0 10px 26px rgba(0,0,0,.35)}",
    "#vm-resume{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(76px + env(safe-area-inset-bottom,0px));z-index:9995;display:none;align-items:center;gap:8px;border-radius:999px;border:2px solid var(--accent,#e8a13a);background:var(--primary-dark,#123c2e);color:#fff8ea;padding:11px 18px;font:inherit;font-weight:800;cursor:pointer;box-shadow:0 12px 30px rgba(0,0,0,.4);max-width:92vw}",
    "body.vmr-reading-fs #vm-top-btn,body.vmr-reading-fs #vm-resume,body.vmr-presenting #vm-top-btn,body.vmr-presenting #vm-resume{display:none!important}"
  ].join("\n");
  document.head.appendChild(style);

  var bar = document.createElement("div"); bar.id = "vm-progress";
  var topBtn = document.createElement("button");
  topBtn.id = "vm-top-btn"; topBtn.type = "button";
  topBtn.textContent = "↑"; topBtn.setAttribute("aria-label", "Yukarı dön");
  topBtn.addEventListener("click", function () {
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
  var resume = document.createElement("button");
  resume.id = "vm-resume"; resume.type = "button";
  resume.textContent = "↩ Kaldığın yerden devam";
  var resumeY = 0;
  resume.addEventListener("click", function () {
    resume.style.display = "none";
    window.scrollTo({ top: resumeY, behavior: "smooth" });
  });
  function mount() {
    if (!document.body) return;
    [bar, topBtn, resume].forEach(function (el) {
      if (!document.body.contains(el)) document.body.appendChild(el);
    });
  }
  if (document.body) mount();
  else document.addEventListener("DOMContentLoaded", mount);

  var KEY = "vm-okuma-konumu-v1";
  function topicTitle() {
    var note = document.getElementById("konu-not");
    if (!note) return "";
    var h = document.querySelector("main h1, main h2");
    return h ? h.textContent.trim().slice(0, 120) : "";
  }
  var saveTimer = 0;
  function onScroll() {
    var max = document.documentElement.scrollHeight - window.innerHeight;
    var pct = max > 0 ? Math.min(100, window.scrollY / max * 100) : 0;
    bar.style.width = pct + "%";
    topBtn.style.display = window.scrollY > 900 ? "block" : "none";
    if (window.scrollY > 400) resume.style.display = "none";
    clearTimeout(saveTimer);
    saveTimer = setTimeout(function () {
      var t = topicTitle();
      if (!t || window.scrollY < 400) return;
      try {
        localStorage.setItem(KEY, JSON.stringify(
          { title: t, y: Math.round(window.scrollY), at: Date.now() }));
      } catch (e) {}
    }, 350);
  }
  window.addEventListener("scroll", onScroll, { passive: true });

  // Konu açıldığında kayıtlı konum aynı konuya aitse baloncuğu göster.
  var shownFor = "";
  setInterval(function () {
    mount();
    var t = topicTitle();
    if (!t || t === shownFor || window.scrollY > 300) return;
    try {
      var saved = JSON.parse(localStorage.getItem(KEY) || "null");
      if (saved && saved.title === t && saved.y > 800) {
        resumeY = saved.y;
        resume.style.display = "inline-flex";
        shownFor = t;
        setTimeout(function () { resume.style.display = "none"; }, 12000);
      }
    } catch (e) {}
  }, 1200);
})();
