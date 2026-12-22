// İyileştirmeler: önbellek kaydı, okuma ilerlemesi,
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
    "#vm-resume{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(76px + env(safe-area-inset-bottom,0px));z-index:9995;display:none;align-items:center;gap:8px;border-radius:999px;border:2px solid var(--accent,#e8a13a);background:var(--primary-dark,#123c2e);color:#fff8ea;padding:11px 18px;font:inherit;font-weight:800;cursor:pointer;box-shadow:0 12px 30px rgba(0,0,0,.4);max-width:92vw}",
    "body.vmr-reading-fs #vm-resume,body.vmr-presenting #vm-resume{display:none!important}"
  ].join("\n");
  document.head.appendChild(style);

  var bar = document.createElement("div"); bar.id = "vm-progress";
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
    [bar, resume].forEach(function (el) {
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


// Telefon menüsü + sunum üst düğmeleri:
// - Menü açıkken aside aşağıdan açılan sayfaya çevrilir
//   (.vm-menu-sheet), dışarı basınca kapanır, tutamaçtan
//   aşağı sürükleyince de kapanır.
// - Sunumda Çık/Menü/Araçlar düğmeleri simgeye çevrilir,
//   başlık ortada tek satıra sığdırılır.
(function () {
  "use strict";
  if (window.__VM_MENU_SHEET__) return;
  window.__VM_MENU_SHEET__ = true;

  var mq = window.matchMedia("(max-width: 1023px)");

  /* Sunum modu tam ekran açmaz; okuma tam ekranı etkilenmez */
  try {
    var origFS = Element.prototype.requestFullscreen;
    if (origFS && !Element.prototype.__vmFsPatched) {
      Element.prototype.__vmFsPatched = true;
      Element.prototype.requestFullscreen = function () {
        if (document.querySelector("[data-pres-slide-area]")) {
          return Promise.resolve();
        }
        return origFS.apply(this, arguments);
      };
    }
  } catch (e) {}

  function aside() { return document.querySelector(".pc-menu aside"); }
  function wrapper(a) { return a && a.closest ? a.closest(".pc-menu") : null; }
  function clean(s) { return (s || "").replace(/\s+/g, " ").trim(); }

  function rectOpen(a) {
    if (!a || !mq.matches) return false;
    var cs = window.getComputedStyle(a);
    if (cs.display === "none" || cs.visibility === "hidden" ||
        parseFloat(cs.opacity) === 0) return false;
    var r = a.getBoundingClientRect();
    return r.width > 40 && r.height > 40 &&
      r.right > 8 && r.left < window.innerWidth - 8 &&
      r.bottom > 8 && r.top < window.innerHeight - 8;
  }
  function signature(a) {
    var w = wrapper(a);
    return [a ? a.className : "", w ? w.className : "",
      a ? a.getAttribute("style") || "" : "",
      w ? w.getAttribute("style") || "" : "",
      a ? a.getAttribute("aria-hidden") || "" : ""].join("|");
  }

  var open = false, sig = "", dragging = false;
  function setOpen(v, a) {
    open = v;
    if (document.body) {
      document.body.classList.toggle("vm-menu-sheet-open", v);
    }
    if (a) a.classList.toggle("vm-menu-sheet", v);
    if (v && a) { ensureHandle(a); sig = signature(a); }
  }

  function probe() {
    if (dragging) return;
    var a = aside();
    if (!a || !mq.matches) {
      if (open) setOpen(false, a);
      return;
    }
    if (!open) {
      if (rectOpen(a)) setOpen(true, a);
      return;
    }
    /* Uygulama menüyü kendi kapattıysa sınıf/stil değişir;
       sayfa görünümünü bir an kaldırıp gerçek duruma bak. */
    if (signature(a) !== sig) {
      a.classList.remove("vm-menu-sheet");
      if (rectOpen(a)) {
        a.classList.add("vm-menu-sheet");
        sig = signature(a);
      } else {
        setOpen(false, a);
      }
    }
  }

  function findClose(a) {
    var btns = a.querySelectorAll("button");
    var i, b, label, text;
    for (i = 0; i < btns.length; i++) {
      b = btns[i];
      label = clean(b.getAttribute("aria-label") || b.title || "");
      text = clean(b.textContent);
      if (/kapat|close/i.test(label) || /^[×✕✖]$/.test(text)) return b;
    }
    /* Etiket yoksa: üstte, sağda duran küçük simge düğmesi (✕) */
    var ar = a.getBoundingClientRect(), best = null, bestScore = -1;
    for (i = 0; i < btns.length; i++) {
      b = btns[i];
      if (clean(b.textContent)) continue;
      var r = b.getBoundingClientRect();
      if (r.width < 24 || r.width > 52 || r.height < 24 || r.height > 52) {
        continue;
      }
      if (r.top - ar.top > 90) continue;
      var score = r.right - r.top;
      if (score > bestScore) { bestScore = score; best = b; }
    }
    return best;
  }
  function findToggle() {
    var btns = document.querySelectorAll("button");
    for (var i = 0; i < btns.length; i++) {
      var b = btns[i];
      if (b.closest && b.closest(".pc-menu aside")) continue;
      var label = clean(b.getAttribute("aria-label") || "");
      if (/menü|menu/i.test(label)) return b;
    }
    return null;
  }
  function closeMenu() {
    var a = aside();
    if (!a) { open = false; return; }
    var btn = findClose(a);
    setOpen(false, a);
    a.style.removeProperty("transform");
    a.style.removeProperty("transition");
    a.style.transform = "";
    if (btn) { btn.click(); return; }
    var t = findToggle();
    if (t) { t.click(); return; }
    document.dispatchEvent(new KeyboardEvent("keydown",
      { key: "Escape", bubbles: true }));
  }

  function ensureHandle(a) {
    if (a.querySelector(":scope > .vm-menu-handle")) return;
    var h = document.createElement("div");
    h.className = "vm-menu-handle";
    h.setAttribute("aria-hidden", "true");
    a.insertBefore(h, a.firstChild);

    var startY = null, dy = 0, startT = 0, suppressClickUntil = 0;

    function applyDrag(v) {
      dy = Math.max(0, v);
      a.style.setProperty("transition", "none", "important");
      a.style.setProperty("transform",
        "translateY(" + dy + "px)", "important");
    }
    function finishDrag() {
      var velocity = dy / Math.max(1, Date.now() - startT);
      dragging = false;
      if (dy > 10) suppressClickUntil = Date.now() + 350;
      if (dy > 80 || (dy > 36 && velocity > 0.55)) {
        a.style.setProperty("transition",
          "transform .32s ease-in", "important");
        a.style.setProperty("transform", "translateY(105%)", "important");
        setTimeout(function () { closeMenu(); }, 320);
      } else if (dy > 0) {
        a.style.setProperty("transition",
          "transform .25s ease", "important");
        a.style.setProperty("transform", "translateY(0)", "important");
        setTimeout(function () {
          a.style.removeProperty("transition");
          a.style.removeProperty("transform");
          if (open) sig = signature(a);
        }, 260);
      }
      dy = 0;
    }

    /* Tutamaç ve üst başlık alanı: işaretçi ile sürükle */
    function down(e) {
      startY = e.clientY; dy = 0; startT = Date.now();
      dragging = true;
      try { e.currentTarget.setPointerCapture(e.pointerId); } catch (err) {}
    }
    function move(e) {
      if (startY === null) return;
      applyDrag(e.clientY - startY);
    }
    function end() {
      if (startY === null) return;
      startY = null;
      finishDrag();
    }
    h.addEventListener("pointerdown", down);
    h.addEventListener("pointermove", move);
    h.addEventListener("pointerup", end);
    h.addEventListener("pointercancel", end);
    a.addEventListener("pointerdown", function (e) {
      if (e.target === h) return;
      if (e.target.closest && e.target.closest("button")) return;
      var r = a.getBoundingClientRect();
      if (e.clientY - r.top > 110) return;
      down(e);
    });
    a.addEventListener("pointermove", move);
    a.addEventListener("pointerup", end);
    a.addEventListener("pointercancel", end);

    /* Sayfanın her yerinden: içerik en üstteyken aşağı çekince
       içerik değil sayfanın kendisi sürüklenir. İçerik
       kaydırılabiliyorsa önce o kayar, tepeye gelince
       çekmeye devam edersen sayfa kapanmaya gider. */
    var tY = null, tActive = false;
    a.addEventListener("touchstart", function (e) {
      if (e.touches.length !== 1) { tY = null; return; }
      tY = e.touches[0].clientY;
      tActive = false;
      dy = 0; startT = Date.now();
    }, { passive: true });
    a.addEventListener("touchmove", function (e) {
      if (tY === null || e.touches.length !== 1) return;
      var delta = e.touches[0].clientY - tY;
      if (!tActive) {
        if (delta > 6 && a.scrollTop <= 0) {
          tActive = true;
          dragging = true;
          tY = e.touches[0].clientY;
          startT = Date.now();
        } else {
          return;
        }
      }
      e.preventDefault();
      applyDrag(e.touches[0].clientY - tY);
    }, { passive: false });
    function touchEnd() {
      if (tY === null) return;
      tY = null;
      if (tActive) { tActive = false; finishDrag(); }
    }
    a.addEventListener("touchend", touchEnd);
    a.addEventListener("touchcancel", touchEnd);

    /* Sürükledikten sonra alttaki satır yanlışlıkla açılmasın */
    a.addEventListener("click", function (e) {
      if (Date.now() < suppressClickUntil) {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
      }
    }, true);
  }

  /* Menü dışına (solundaki boşluk dahil) basınca kapat;
     alttaki düğme de tetiklenmesin. Liste sayfası ve
     pencereler menünün üstündeyken onlara dokunma. */
  document.addEventListener("click", function (e) {
    var a = aside();
    if (!a) return;
    if (!open) {
      if (rectOpen(a)) setOpen(true, a);
      else return;
    }
    if (a.contains(e.target)) return;
    if (e.target.closest &&
        e.target.closest("#vmhi-course,#vmhi-overlay,[data-popover]")) {
      return;
    }
    e.preventDefault();
    e.stopPropagation();
    e.stopImmediatePropagation();
    closeMenu();
  }, true);

  /* ---------- Sunum üst düğmeleri ---------- */
  var ICONS = { "Çık": "✕", "Menü": "☰", "Araçlar": "⚙" };
  function annotatePres() {
    var stage = document.querySelector("[data-pres-slide-area]");
    if (!stage) return;
    var root = (stage.closest && stage.closest("main")) ||
      stage.parentElement;
    if (!root) return;
    var found = [];
    var btns = root.querySelectorAll("button");
    for (var i = 0; i < btns.length; i++) {
      var b = btns[i];
      if (stage.contains(b)) continue;
      var label = clean(b.getAttribute("aria-label") || "");
      var text = clean(b.textContent);
      var key = null;
      for (var k in ICONS) {
        if (text === k || label === k ||
            (text.indexOf(k) === 0 && text.length <= k.length + 3)) {
          key = k; break;
        }
      }
      if (key) {
        b.classList.add("vm-pres-icon-btn");
        b.setAttribute("data-vm-icon", ICONS[key]);
        b.setAttribute("aria-label", key);
        b.title = key;
        found.push(b);
      } else if (/ara|search/i.test(label)) {
        b.classList.add("vm-pres-icon-btn");
        if (!b.querySelector("svg")) {
          b.setAttribute("data-vm-icon", "⌕");
        }
        b.title = label;
        found.push(b);
      }
    }
    if (!found.length) return;
    var top = found[0];
    while (top && top !== root) {
      var all = true;
      for (var j = 0; j < found.length; j++) {
        if (!top.contains(found[j])) { all = false; break; }
      }
      if (all && !top.contains(stage)) break;
      top = top.parentElement;
    }
    if (!top || top === root || top.contains(stage)) return;
    top.classList.add("vm-pres-topbar");
    var titles = top.querySelectorAll("p,div,span");
    for (var t = 0; t < titles.length; t++) {
      var el = titles[t];
      if (!el.querySelector("button") && clean(el.textContent)) {
        el.classList.add("vm-pres-title");
      }
    }
  }

  function annotateMenuButton() {
    if (!mq.matches) return;
    var btns = document.querySelectorAll("button");
    for (var i = 0; i < btns.length; i++) {
      var b = btns[i];
      if (b.classList.contains("vm-menu-fab")) continue;
      if (b.closest && (b.closest(".pc-menu aside") ||
          b.closest("#vmhi-course") || b.closest(".vm-pres-topbar"))) {
        continue;
      }
      var label = clean(b.getAttribute("aria-label") || "");
      if (clean(b.textContent) === "Menü" ||
          /menüyü aç|menü$/i.test(label)) {
        var main = b.closest ? b.closest("main") : null;
        if (main && main.querySelector("[data-pres-slide-area]")) continue;
        b.classList.add("vm-menu-fab");
      }
    }
  }

  var ICON_ONLY = { "Başlıklar": 1, "Cümle seç": 1, "Tam ekran": 1 };
  function annotateIconButtons() {
    if (!mq.matches) return;
    if (document.querySelector("[data-pres-slide-area]") &&
        document.fullscreenElement && document.exitFullscreen) {
      document.exitFullscreen().catch(function () {});
    }
    var btns = document.querySelectorAll("button");
    for (var i = 0; i < btns.length; i++) {
      var b = btns[i];
      var t = clean(b.textContent);
      if (!ICON_ONLY[t]) continue;
      if (b.closest && (b.closest(".pc-menu aside") ||
          b.closest("#vmhi-course"))) continue;
      if (!b.getAttribute("aria-label")) b.setAttribute("aria-label", t);
      b.classList.add("vm-icon-only");
    }
    var fab = document.querySelector(".vm-menu-fab");
    if (fab && !fab.getAttribute("aria-label")) {
      fab.setAttribute("aria-label", "Menü");
    }
  }

  var scheduled = false;
  function schedule() {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(function () {
      scheduled = false;
      try { probe(); } catch (e) {}
      try { annotatePres(); } catch (e) {}
      try { annotateMenuButton(); } catch (e) {}
      try { annotateIconButtons(); } catch (e) {}
    });
  }
  if (window.MutationObserver) {
    new MutationObserver(schedule).observe(document.documentElement, {
      subtree: true, childList: true,
      attributes: true, attributeFilter: ["class", "style", "aria-hidden"]
    });
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest ? e.target.closest("button") : null;
    if (!b || (b.closest && b.closest(".pc-menu aside"))) return;
    var label = clean(b.getAttribute("aria-label") || "");
    if (clean(b.textContent) === "Menü" || /menü|menu/i.test(label)) {
      [60, 180, 400, 800].forEach(function (ms) {
        setTimeout(schedule, ms);
      });
    }
  });
  setInterval(schedule, 250);
  schedule();
})();
