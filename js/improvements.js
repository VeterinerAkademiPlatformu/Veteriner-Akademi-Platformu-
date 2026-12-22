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

  /* Menü ayrı tam sayfa: tutamaç ve sürükleme yok,
     içinde normal kaydırma çalışır. Sadece kapatma
     simgesi işaretlenir, sağ üstte sabit durur. */
  function ensureHandle(a) {
    var c = findClose(a);
    if (c) c.classList.add("vm-menu-close");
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
          b.closest("#vmhi-course") || b.closest(".vm-pres-topbar") ||
          b.closest(".vm-bottombar") || b.closest(".vm-study-page"))) {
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

  var ICON_ONLY = {
    "Başlıklar": "vm-icon-headings",
    "Cümle seç": "vm-icon-sentence",
    "Tam ekran": "vm-icon-full"
  };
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
      b.classList.add(ICON_ONLY[t]);
    }
    var searchInput = document.querySelector(
      'input[placeholder*="apoptin"]');
    /* Liste sayfası kapanınca DOM'da kalır; açık sınıfına bakılır,
       yoksa ana sayfa bir daha hiç algılanmaz. Çalışma sayfası,
       sunum ve konu notu açıkken de ana sayfa kilidi çalışmaz;
       yoksa arama sonuçları ve listeler kaydırılamaz. */
    var home = !!searchInput &&
      !clean(searchInput.value) &&
      !document.querySelector("#vmhi-course.vmhi-course-open") &&
      !document.querySelector(".vm-study-page.vm-open") &&
      !document.querySelector("[data-pres-slide-area]") &&
      !document.querySelector("#konu-not") &&
      !(document.body &&
        document.body.classList.contains("vm-menu-sheet-open"));
    if (home && document.body &&
        document.body.innerText &&
        document.body.innerText.indexOf("sonuç bulundu") >= 0) {
      home = false;
    }
    if (document.body) {
      var wasHome = document.body.classList.contains("vm-home");
      document.body.classList.toggle("vm-home", home);
      if (home && !wasHome) {
        if (document.scrollingElement) {
          document.scrollingElement.scrollTop = 0;
        }
        var scrollers = document.querySelectorAll(".pc-main,main");
        for (var m = 0; m < scrollers.length; m++) {
          scrollers[m].scrollTop = 0;
        }
      }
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


/* ---------- Alt çubuk (sadece mobil) ----------
   Beşli: Ana Sayfa, Dersler, Sunum, Çalışma, Menü.
   Çalışma, Çalışma+Araçlar gruplarını tek sayfada toplar.
   PC'de çubuk oluşmaz, sol menü aynen kalır. */
(function () {
  "use strict";
  if (window.__VM_BOTTOMBAR__) return;
  window.__VM_BOTTOMBAR__ = true;
  var mq = window.matchMedia("(max-width: 1023px)");
  function clean(s) { return (s || "").replace(/\s+/g, " ").trim(); }
  function aside() { return document.querySelector(".pc-menu aside"); }
  function asideButton(label) {
    var a = aside(); if (!a) return null;
    var btns = a.querySelectorAll("button");
    for (var i = 0; i < btns.length; i++) {
      if (clean(btns[i].textContent).indexOf(label) === 0) return btns[i];
    }
    return null;
  }
  function menuOpen() {
    return document.body &&
      document.body.classList.contains("vm-menu-sheet-open");
  }
  function openMenu() {
    if (menuOpen()) return;
    var fab = document.querySelector(".vm-menu-fab");
    if (!fab) {
      var btns = document.querySelectorAll("button");
      for (var i = 0; i < btns.length; i++) {
        var b = btns[i];
        if (b.closest && b.closest(".pc-menu aside")) continue;
        if (/menüyü aç/i.test(b.getAttribute("aria-label") || "")) {
          fab = b; break;
        }
      }
    }
    if (fab) fab.click();
  }
  function closeMenu() {
    var a = aside(); if (!a) return;
    var btns = a.querySelectorAll("button");
    for (var i = 0; i < btns.length; i++) {
      if (/menüyü kapat/i.test(
          btns[i].getAttribute("aria-label") || "")) {
        btns[i].click(); return;
      }
    }
  }
  function openGroup(label) {
    // Öncelik: help-info.js tarafından sağlanan doğrudan gezinme API'si.
    // Böylece gizli aside düğmelerine click göndermeye gerek kalmaz.
    var nav = window.__VM_NAV__;
    if (nav && typeof nav.openCourses === "function") {
      nav.openCourses(label.indexOf("Sunum") === 0 ? "sunum" : "ders");
      return;
    }
    // Eski sürümle uyumluluk için güvenli geri dönüş.
    var wasOpen = menuOpen();
    if (wasOpen) closeMenu();
    setTimeout(function () {
      var b = asideButton(label);
      if (b) b.click();
    }, wasOpen ? 120 : 0);
  }
  function cleanMenu() {
    var a = aside(); if (!a) return;
    /* Alt çubukta olanlar menüde durmaz. İlk eşleşme değil,
       bütün düğmeler taranır; React sınıfı yenilese de
       sync aralıklı çalıştığı için kalıntı geri gelmez. */
    var btns = a.querySelectorAll("button");
    for (var i = 0; i < btns.length; i++) {
      var b = btns[i];
      var text = clean(b.textContent);
      if (text.indexOf("Bugün Ne Çalışayım?") === 0) {
        b.classList.add("vm-menu-dup");
      } else if (text.indexOf("Sunum") === 0 &&
                 b.hasAttribute("aria-expanded")) {
        b.classList.add("vm-menu-dup");
        var sib = b.nextElementSibling;
        if (sib && clean(sib.textContent).indexOf("Ders seç") >= 0) {
          sib.classList.add("vm-menu-dup");
        }
      } else if (text === "Dersler" || text === "Çalışma" ||
                 text === "Araçlar") {
        var target = (b.parentElement && b.parentElement !== a)
          ? b.parentElement : b;
        target.classList.add("vm-menu-dup");
      }
    }
  }

  var ICON = {
    home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M9.5 21v-6h5v6"/></svg>',
    book: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 6c-2-1.5-4.5-2-8-2v14c3.5 0 6 .5 8 2 2-1.5 4.5-2 8-2V4c-3.5 0-6 .5-8 2Z"/><path d="M12 6v14"/></svg>',
    pres: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="12" rx="2"/><path d="M12 16v3M8.5 21 12 19l3.5 2"/><path d="m10 8 4 2-4 2Z" fill="currentColor" stroke="none"/></svg>',
    study: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none"/></svg>',
    menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg>'
  };
  var ITEMS = [
    { id: "home", label: "Ana Sayfa", icon: ICON.home },
    { id: "lessons", label: "Dersler", icon: ICON.book },
    { id: "pres", label: "Sunum", icon: ICON.pres },
    { id: "study", label: "Çalışma", icon: ICON.study },
    { id: "menu", label: "Menü", icon: ICON.menu }
  ];
  var STUDY = ["Bugün Ne Çalışayım?", "İlerleme Haritası",
    "Boşluk Doldurma", "İki Konuyu Karşılaştır", "Vaka Modu",
    "Quiz Modu", "Ayırıcı Tanı", "Konu Özeti",
    "Görselden Tanıma Kartları", "Şemada Kendini Test Et",
    "Yanlışlarım", "Yıldızlılar", "Sınav Geri Sayımı ve Plan",
    "Çalışma Sayacı"];
  var TOOLS = ["Özet Çıktısı (Yazdır / PDF)", "Uygulama Gibi Kullan",
    "Görsel Galerisi", "Kısaltmalar Sözlüğü",
    "En Çok Geçen Terimler", "Doz Hesaplayıcı", "Normal Değerler",
    "İçerik Kontrolü"];

  var bar = null, page = null, active = 0;
  function setActive(i) {
    active = i;
    if (!bar) return;
    var btns = bar.querySelectorAll("button");
    for (var k = 0; k < btns.length; k++) {
      btns[k].classList.toggle("vm-bb-active", k === i);
      if (k === i) btns[k].setAttribute("aria-current", "page");
      else btns[k].removeAttribute("aria-current");
    }
    var pill = bar.querySelector(".vm-bb-pill");
    if (pill) pill.style.transform = "translateX(" + (i * 100) + "%)";
  }
  function closePage() { if (page) page.classList.remove("vm-open"); }
  function buildPage() {
    page = document.createElement("div");
    page.className = "vm-study-page";
    var html = "<h2>Çalışma ve Araçlar</h2>" +
      '<p class="vm-sp-sub">Tekrar, test ve hesap araçları tek sayfada.</p>';
    html += "<h3>Çalışma</h3>";
    STUDY.forEach(function (label) {
      html += '<button type="button" class="vm-sp-item" data-label="' +
        label + '">' + label + "</button>";
    });
    html += "<h3>Araçlar</h3>";
    TOOLS.forEach(function (label) {
      html += '<button type="button" class="vm-sp-item" data-label="' +
        label + '">' + label + "</button>";
    });
    page.innerHTML = html;
    page.addEventListener("click", function (e) {
      var b = e.target.closest ? e.target.closest(".vm-sp-item") : null;
      if (!b) return;
      var target = asideButton(b.getAttribute("data-label"));
      closePage();
      if (target) target.click();
    });
    document.body.appendChild(page);
  }
  function go(i) {
    var id = ITEMS[i].id;
    if (id === "study") {
      if (page && page.classList.contains("vm-open")) {
        closePage(); return;
      }
      closeMenu();
      if (!page) buildPage();
      page.scrollTop = 0;
      requestAnimationFrame(function () {
        page.classList.add("vm-open");
      });
      setActive(i); return;
    }
    closePage();
    if (id === "home") {
      closeMenu();
      var courseClose = document.querySelector(
        "#vmhi-course.vmhi-course-open .vmhi-course-close");
      if (courseClose) courseClose.click();
      var st = window.history.state;
      var nav = st && typeof st.vmNav === "number" ? st.vmNav : 0;
      if (nav > 0) window.history.go(-nav);
      else window.scrollTo({ top: 0, behavior: "smooth" });
    } else if (id === "lessons") {
      openGroup("Dersler");
    } else if (id === "pres") {
      openGroup("Sunum");
    } else if (id === "menu") {
      if (menuOpen()) closeMenu(); else openMenu();
    }
    setActive(i);
  }
  function build() {
    if (bar || !document.body) return;
    bar = document.createElement("nav");
    bar.className = "vm-bottombar";
    bar.setAttribute("aria-label", "Ana gezinme");
    var pill = document.createElement("div");
    pill.className = "vm-bb-pill";
    bar.appendChild(pill);
    ITEMS.forEach(function (item, i) {
      var b = document.createElement("button");
      b.type = "button";
      b.innerHTML = item.icon + "<span>" + item.label + "</span>";
      b.addEventListener("click", function () { go(i); });
      bar.appendChild(b);
    });
    document.body.appendChild(bar);
    setActive(0);
  }
  function sync() {
    if (!mq.matches) return;
    build();
    cleanMenu();
    if (bar) {
      var btns = bar.querySelectorAll("button");
      for (var k = 0; k < btns.length; k++) {
        btns[k].classList.remove("vm-menu-fab");
      }
    }
    document.body.classList.toggle("vm-fullscreen",
      !!document.fullscreenElement);
    /* Kapalı liste sayfası DOM'da durur; yalnızca açıkken sayılır.
       Konu listesinde başlık ders adıdır, alt yazıdaki "sunum"
       sözcüğü hangi sekmede olunduğunu söyler. */
    var course = document.querySelector("#vmhi-course.vmhi-course-open");
    if (page && page.classList.contains("vm-open")) {
      if (active !== 3) setActive(3);
    } else if (course) {
      var title = course.querySelector("h1,h2");
      var t = title ? clean(title.textContent) : "";
      var sub = course.querySelector(".vmhi-course-titles p");
      var st = sub ? clean(sub.textContent) : "";
      var want = (t === "Çalışma" || t === "Araçlar") ? 3
        : (t === "Sunum" || st.indexOf("sunum") >= 0) ? 2 : 1;
      if (active !== want) setActive(want);
    } else if (document.querySelector("[data-pres-slide-area]") &&
        !menuOpen()) {
      if (active !== 2) setActive(2);
    } else if (menuOpen()) {
      if (active !== 4) setActive(4);
    } else if (document.body.classList.contains("vm-home")) {
      if (active !== 0) setActive(0);
    }
  }
  document.addEventListener("fullscreenchange", function () {
    try { sync(); } catch (e) {}
  });
  if (window.MutationObserver) {
    var scheduled = false;
    new MutationObserver(function () {
      if (scheduled) return;
      scheduled = true;
      requestAnimationFrame(function () {
        scheduled = false;
        try { sync(); } catch (e) {}
      });
    }).observe(document.documentElement,
      { subtree: true, childList: true,
        attributes: true, attributeFilter: ["class"] });
  }
  /* Sınıf değişimiyle açılan sayfalar (liste, menü, tam ekran)
     gözlemciye her zaman düşmez; aralıklı denetim vurguyu ve
     menü temizliğini güncel tutar. */
  setInterval(function () { try { sync(); } catch (e) {} }, 400);
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", sync);
  } else sync();
})();
