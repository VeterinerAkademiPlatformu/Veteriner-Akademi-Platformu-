// İyileştirmeler: önbellek kaydı, okuma ilerlemesi ve
// kaldığın yere OTOMATİK dönme. Buton çıkmaz: konu açılınca
// ekran kendiliğinden kaldığın bölüme/konuma iner.
(function () {
  "use strict";
  if ("serviceWorker" in navigator) {
    window.addEventListener("load", function () {
      navigator.serviceWorker.register("sw.js").catch(function () {});
    });
  }
  try { history.scrollRestoration = "manual"; } catch (e) {}

  var style = document.createElement("style");
  style.textContent =
    "#vm-progress{position:fixed;top:0;left:0;height:3px;width:0;" +
    "z-index:9996;background:var(--accent,#e8a13a);" +
    "transition:width .12s linear;pointer-events:none}";
  document.head.appendChild(style);

  var bar = document.createElement("div"); bar.id = "vm-progress";
  function mount() {
    if (document.body && !document.body.contains(bar)) {
      document.body.appendChild(bar);
    }
  }
  if (document.body) mount();
  else document.addEventListener("DOMContentLoaded", mount);

  var LEGACY_KEY = "vm-okuma-konumu-v1";
  var MAP_KEY = "vm-okuma-konumlari-v2";
  function clean(s) {
    return String(s || "").replace(/\s+/g, " ").trim();
  }
  function topicInfo() {
    var note = document.getElementById("konu-not");
    if (!note) return null;
    var h1 = note.querySelector("h1");
    var title = h1 ? clean(h1.textContent) : "";
    if (!title) return null;
    var chip = note.querySelector(":scope > span");
    var course = chip ? clean(chip.textContent) : "";
    return { note: note, title: title, course: course,
      key: course + "|" + title };
  }
  function readMap() {
    try {
      var m = JSON.parse(localStorage.getItem(MAP_KEY) || "{}");
      return m && typeof m === "object" ? m : {};
    } catch (e) { return {}; }
  }
  function savedFor(info) {
    var m = readMap();
    if (m[info.key]) return m[info.key];
    try {
      var legacy = JSON.parse(localStorage.getItem(LEGACY_KEY) || "null");
      if (legacy && legacy.title === info.title) return legacy;
    } catch (e) {}
    return null;
  }
  function writeSaved(info, entry) {
    var m = readMap();
    m[info.key] = entry;
    var keys = Object.keys(m);
    if (keys.length > 80) {
      keys.sort(function (a, b) {
        return (m[a].at || 0) - (m[b].at || 0);
      });
      keys.slice(0, keys.length - 80).forEach(function (k) {
        delete m[k];
      });
    }
    try {
      localStorage.setItem(MAP_KEY, JSON.stringify(m));
      localStorage.setItem(LEGACY_KEY, JSON.stringify(
        { title: info.title, y: entry.y, at: entry.at }));
    } catch (e) {}
  }

  var currentKey = "";
  var decisionDone = true;
  var userMoved = false;
  var autoSaved = null;
  var autoUntil = 0;
  var lastAutoY = null;
  var maxY = 0;
  var saveTimer = 0;

  function anchorOf(info) {
    var sections = info.note.querySelectorAll(
      'section[id^="konu-bolum-"]');
    var chosen = -1, offset = Math.round(window.scrollY);
    for (var i = 0; i < sections.length; i++) {
      var rect = sections[i].getBoundingClientRect();
      if (rect.top <= 140) {
        chosen = i;
        offset = Math.round(-rect.top);
      } else break;
    }
    return { section: chosen, offset: offset };
  }
  function savePosition() {
    var info = topicInfo();
    if (!info || info.key !== currentKey) return;
    if (!decisionDone && !userMoved) return;
    if (Date.now() < autoUntil && !userMoved && lastAutoY === null) return;
    var y = Math.round(window.scrollY);
    var existing = savedFor(info);
    /* Konu yeni açıldı, henüz inilmedi/okunmadıysa tepedeki
       konum, kayıtlı derin konumun üstüne yazılmaz. */
    if (y < 160 && existing && existing.y > 240 && maxY < 400) return;
    var a = anchorOf(info);
    writeSaved(info, { title: info.title, course: info.course,
      y: y, section: a.section, offset: a.offset, at: Date.now() });
  }
  function scheduleSave() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(savePosition, 250);
  }
  function targetY(info, saved) {
    if (saved && typeof saved.section === "number" &&
        saved.section >= 0) {
      var el = document.getElementById(
        "konu-bolum-" + saved.section);
      if (el && info.note.contains(el)) {
        return Math.max(0, Math.round(
          el.getBoundingClientRect().top + window.scrollY +
          (saved.offset || 0)));
      }
    }
    return Math.max(0, Math.round((saved && saved.y) || 0));
  }
  function applyAuto() {
    if (userMoved || !autoSaved) return;
    var info = topicInfo();
    if (!info || info.key !== currentKey) return;
    if (lastAutoY !== null &&
        Math.abs(window.scrollY - lastAutoY) > 160) {
      userMoved = true; autoSaved = null; autoUntil = 0;
      return;
    }
    lastAutoY = targetY(info, autoSaved);
    window.scrollTo(0, lastAutoY);
  }
  function decide() {
    if (decisionDone) return;
    var info = topicInfo();
    if (!info || info.key !== currentKey) return;
    decisionDone = true;
    /* Arama/yer imi ile belirli bölüme gelindiyse ekran zaten
       aşağıdadır; otomatik dönme onu ezmez. */
    if (userMoved || !autoSaved || !(autoSaved.y > 240) ||
        window.scrollY >= 160) {
      autoSaved = null;
      scheduleSave();
      return;
    }
    autoUntil = Date.now() + 2600;
    [0, 350, 900, 1700].forEach(function (delay) {
      setTimeout(applyAuto, delay);
    });
    setTimeout(function () {
      autoSaved = null;
      savePosition();
    }, 2700);
  }
  function watchTopic() {
    mount();
    var info = topicInfo();
    var key = info ? info.key : "";
    if (key === currentKey) return;
    currentKey = key;
    decisionDone = !key;
    userMoved = false;
    autoSaved = info ? savedFor(info) : null;
    autoUntil = 0;
    lastAutoY = null;
    maxY = Math.round(window.scrollY);
    if (key) setTimeout(decide, 650);
  }
  setInterval(watchTopic, 300);
  watchTopic();

  /* Kullanıcı dokunur/kaydırırsa otomatik iniş iptal olur,
     ekran kullanıcının bıraktığı yerde kalır. */
  ["pointerdown", "touchstart", "wheel", "keydown"].forEach(
    function (type) {
      window.addEventListener(type, function () {
        if (!currentKey) return;
        if (!decisionDone || Date.now() < autoUntil) {
          userMoved = true;
          autoSaved = null;
          autoUntil = 0;
          decisionDone = true;
        }
      }, { passive: true, capture: true });
    });

  window.addEventListener("scroll", function () {
    var max = document.documentElement.scrollHeight -
      window.innerHeight;
    var pct = max > 0 ?
      Math.min(100, window.scrollY / max * 100) : 0;
    bar.style.width = pct + "%";
    if (window.scrollY > maxY) maxY = Math.round(window.scrollY);
    scheduleSave();
  }, { passive: true });
  window.addEventListener("pagehide", savePosition);
  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState === "hidden") savePosition();
  });
})();


// Telefon menüsü:
// - Menü açıkken aside tam sayfa olur (.vm-menu-sheet).
//   Dışarı basınca kapanma yok; kapanma alt çubuktan olur.
(function () {
  "use strict";
  if (window.__VM_MENU_SHEET__) return;
  window.__VM_MENU_SHEET__ = true;

  var mq = window.matchMedia("(max-width: 1023px)");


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

  var open = false, sig = "";
  function setOpen(v, a) {
    open = v;
    if (document.body) {
      document.body.classList.toggle("vm-menu-sheet-open", v);
    }
    if (a) a.classList.toggle("vm-menu-sheet", v);
    if (v && a) { ensureHandle(a); sig = signature(a); }
  }

  function probe() {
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
  /* Çarpı düğmesi işaretlenir ama CSS ile gizlenir;
     alt çubuk menüyü kapatırken onu tetikler. */
  function ensureHandle(a) {
    var c = findClose(a);
    if (c) c.classList.add("vm-menu-close");
  }


  function annotateMenuButton() {
    if (!mq.matches) return;
    var btns = document.querySelectorAll("button");
    for (var i = 0; i < btns.length; i++) {
      var b = btns[i];
      if (b.classList.contains("vm-menu-fab")) continue;
      if (b.closest && (b.closest(".pc-menu aside") ||
          b.closest("#vmhi-course") ||
          b.closest(".vm-bottombar") || b.closest(".vm-study-page"))) {
        continue;
      }
      var label = clean(b.getAttribute("aria-label") || "");
      if (clean(b.textContent) === "Menü" ||
          /menüyü aç|menü$/i.test(label)) {
        b.classList.add("vm-menu-fab");
      }
    }
  }

  function annotateIconButtons() {
    if (!mq.matches) return;
    var searchInput = document.querySelector(
      'input[placeholder*="apoptin"]');
    /* Liste sayfası kapanınca DOM'da kalır; açık sınıfına bakılır,
       yoksa ana sayfa bir daha hiç algılanmaz. Çalışma sayfası ve
       konu notu açıkken de ana sayfa kilidi çalışmaz; yoksa arama
       sonuçları ve listeler kaydırılamaz. */
    var home = !!searchInput &&
      !clean(searchInput.value) &&
      !document.querySelector("#vmhi-course.vmhi-course-open") &&
      !document.querySelector(".vm-study-page.vm-open") &&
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
   Dörtlü: Ana Sayfa, Dersler, Çalışma, Menü.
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
    /* Önce hedefi aç, sonra menüyü kapat. Tersi olunca menü
       kapanırken aside düğmeleri DOM'dan kalkıyor, tıklama
       boşa düşüp ana sayfada kalınıyordu. */
    var b = asideButton(label);
    if (b) {
      b.click();
      if (menuOpen()) setTimeout(closeMenu, 80);
      return;
    }
    /* Aside yoksa menüyü açıp düğme belirince bas. */
    openMenu();
    setTimeout(function () {
      var b2 = asideButton(label);
      if (b2) b2.click();
      setTimeout(closeMenu, 80);
    }, 350);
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
    study: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none"/></svg>',
    menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg>'
  };
  var ITEMS = [
    { id: "home", label: "Ana Sayfa", icon: ICON.home },
    { id: "lessons", label: "Dersler", icon: ICON.book },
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
  /* Konu notu acik mi? Aciksa Dersler listeye degil konuya doner. */
  function topicOpen() { return !!document.querySelector("#konu-not"); }
  /* --- Gecmis yigini duzeltmesi ---
     Menu/Dersler gecisleri yeni sayfa degil; uygulama her geciste
     history.pushState atarsa geri dugmesi o kadar cok basmak
     gerekiyordu. Sekme gecisinde push, replace'e cevrilir:
     kayit cogalmaz, vmNav da ilerlemez. */
  var suppressPushUntil = 0;
  var origPushState = window.history.pushState.bind(window.history);
  window.history.pushState = function (state, title, url) {
    if (Date.now() < suppressPushUntil) {
      try {
        var cur = window.history.state;
        if (state && cur && typeof state.vmNav === "number" &&
            typeof cur.vmNav === "number") {
          state = Object.assign({}, state, { vmNav: cur.vmNav });
        }
      } catch (e) {}
      return window.history.replaceState(state, title, url);
    }
    return origPushState(state, title, url);
  };
  function noNewHistory() { suppressPushUntil = Date.now() + 700; }
  function curNav() {
    var st = window.history.state;
    return st && typeof st.vmNav === "number" ? st.vmNav : null;
  }
  /* Konu hangi gecmis kaydinda acildi, hatirla. Geri dugmesi
     arada biriken kayitlari tek seferde atlasin. */
  var topicNav = null, topicTitle = "";
  function trackTopic() {
    var el = document.querySelector("#konu-not");
    if (!el) { topicNav = null; topicTitle = ""; return; }
    var h = el.querySelector("h1,h2");
    var t = h ? clean(h.textContent) : "";
    if (topicNav === null) { topicNav = curNav(); topicTitle = t; }
    else if (t && topicTitle && t !== topicTitle) {
      topicNav = curNav(); topicTitle = t;
    }
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest ? e.target.closest("button") : null;
    if (!b || clean(b.textContent) !== "Önceki ekrana dön") return;
    if (!topicOpen()) return;
    var cur = curNav();
    if (cur === null || topicNav === null || cur <= topicNav) return;
    e.preventDefault();
    e.stopPropagation();
    e.stopImmediatePropagation();
    window.history.go(-(cur - topicNav + 1));
  }, true);
  function closeCourse() {
    if (window.__VM_CLOSE_COURSE__) window.__VM_CLOSE_COURSE__();
  }
  /* Katmandan araca girilirken, geri dönüşte bu sayfanın yeniden
     açılması için dönülen geçmiş sırasına kayıt bırakılır. */
  function rememberReturn(desc) {
    var st = window.__VM_OVERLAY_RETURN__ ||
      (window.__VM_OVERLAY_RETURN__ = {});
    var s = window.history.state;
    if (!s || typeof s.vmNav !== "number") return;
    Object.keys(st).forEach(function (k) {
      if (Number(k) > s.vmNav) delete st[k];
    });
    st[s.vmNav] = desc;
  }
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
      if (target) rememberReturn({ kind: "study" });
      closePage();
      closeCourse();
      if (target) target.click();
    });
    document.body.appendChild(page);
  }
  /* Geri düğmesi bu sayfadan gelindiyse sayfayı geri açar. */
  window.__VM_OPEN_STUDY_PAGE__ = function () {
    if (!mq.matches) return;
    if (!page) buildPage();
    page.classList.add("vm-open");
    setActive(2);
  };
  function go(i) {
    var id = ITEMS[i].id;
    /* Arama kutusu odaklıyken alt menüden gidilirse klavye
       açık kalmasın. */
    if (document.activeElement &&
        document.activeElement.blur) document.activeElement.blur();
    if (id === "study") {
      if (page && page.classList.contains("vm-open")) {
        closePage(); return;
      }
      closeCourse();
      if (!page) buildPage();
      page.scrollTop = 0;
      requestAnimationFrame(function () {
        page.classList.add("vm-open");
        if (menuOpen()) setTimeout(closeMenu, 60);
      });
      setActive(i); return;
    }
    closePage();
    if (id === "home") {
      closeMenu();
      closeCourse();
      try {
        localStorage.removeItem("vm-last-page-v2");
        sessionStorage.removeItem("vm-last-page");
      } catch (e) {}
      window.__VM_OVERLAY_RETURN__ = {};
      var st = window.history.state;
      var nav = st && typeof st.vmNav === "number" ? st.vmNav : 0;
      if (nav > 0) window.history.go(-nav);
      else window.scrollTo({ top: 0, behavior: "smooth" });
    } else if (id === "lessons") {
      if (topicOpen() || menuOpen()) noNewHistory();
      if (topicOpen()) {
        /* Acik konu var: liste acma, menuyu/liste katmanini kapatip
           konuyu goster. Konudan geri ile cikilirsa #konu-not kalkar,
           o zaman Dersler normal listeyi acar. */
        closeCourse();
        closeMenu();
      } else {
        openGroup("Dersler");
      }
    } else if (id === "menu") {
      noNewHistory();
      /* Dersler listesi Çalışma sayfasının altında açık kalmış
         olabilir; kapatılmazsa menünün üstünde o görünür. */
      var courseOpen = document.querySelector(
        "#vmhi-course.vmhi-course-open");
      if (courseOpen) {
        closeCourse();
        if (!menuOpen()) openMenu();
      } else if (menuOpen()) closeMenu();
      else openMenu();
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
    trackTopic();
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
    /* Kapalı liste sayfası DOM'da durur; yalnızca açıkken sayılır. */
    var course = document.querySelector("#vmhi-course.vmhi-course-open");
    if (page && page.classList.contains("vm-open")) {
      if (active !== 2) setActive(2);
    } else if (course) {
      var title = course.querySelector("h1,h2");
      var t = title ? clean(title.textContent) : "";
      var want = (t === "Çalışma" || t === "Araçlar") ? 2 : 1;
      if (active !== want) setActive(want);
    } else if (menuOpen()) {
      if (active !== 3) setActive(3);
    } else if (topicOpen()) {
      if (active !== 1) setActive(1);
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
