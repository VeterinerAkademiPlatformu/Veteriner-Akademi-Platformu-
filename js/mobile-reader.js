// Mobil okuma katmanı: okuma DOM'unu işaretler, CSS telefonda
// kartı ekranı dolduran okuma yüzeyine çevirir. Normal konu
// notunda ayrıca sadece notların kaldığı tam ekran okuma modu var.
(function () {
  "use strict";
  var scheduled = false;
  var readingFs = false;
  var actualFsSeen = false;
  var exitBubble = null;
  var restoreTimers = [];
  var selectingKey = "";
  var lastSentenceExitAt = 0;

  function add(el, cls) {
    if (el && el.classList && !el.classList.contains(cls)) el.classList.add(cls);
  }
  function all(sel, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(sel));
  }
  function visible(el) {
    if (!el) return false;
    var cs = window.getComputedStyle(el);
    if (cs.display === "none" || cs.visibility === "hidden" ||
        parseFloat(cs.opacity) === 0) return false;
    var r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  }
  /* Üstte başka bir sayfa/katman açıkken konu düğmeleri sızmaz.
     Çalışma sayfası, Dersler listesi, menü sayfası, yardım ve
     yönetim panelleri ile ifade sayfası sayfa katmanıdır;
     içindekiler, görsel büyütme ve sunum panelleri diyalogdur. */
  function pageOverlayOpen() {
    return !!document.querySelector(
      ".vm-study-page.vm-open, #vmhi-course.vmhi-course-open, " +
      "#vmhi-backdrop.vmhi-open, .vm-panel-overlay.vm-open, " +
      "#vmws-sheet.vmws-open") ||
      document.body.classList.contains("vm-menu-sheet-open");
  }
  function modalOpen() {
    return !!document.querySelector(
      'div[role="dialog"][aria-modal="true"]');
  }
  function topicActive() {
    var note = document.getElementById("konu-not");
    return !!note && visible(note) && !pageOverlayOpen() && !modalOpen();
  }
  function presActive() {
    return !!document.querySelector("[data-pres-slide-area]") &&
      !pageOverlayOpen() && !modalOpen();
  }
  function isPhoneLike() {
    var coarse = window.matchMedia &&
      window.matchMedia("(pointer: coarse)").matches;
    var minSide = Math.min(
      (window.screen && screen.width) || window.innerWidth,
      (window.screen && screen.height) || window.innerHeight
    );
    return window.innerWidth < 768 || (coarse && minSide <= 600);
  }
  function lockPortrait() {
    if (!isPhoneLike()) return;
    try {
      var p = screen.orientation && screen.orientation.lock
        ? screen.orientation.lock("portrait") : null;
      if (p && p.catch) p.catch(function () {});
    } catch (e) {}
  }
  function unlockOrientation() {
    try {
      if (screen.orientation && screen.orientation.unlock) {
        screen.orientation.unlock();
      }
    } catch (e) {}
  }

  // ---------- Tam ekran okuma ----------
  function captureAnchor() {

    var note = document.getElementById("konu-not");
    if (!note) return null;
    var chosen = note;
    var top = note.getBoundingClientRect().top;
    var sections = all('section[id^="konu-bolum-"]', note);
    for (var i = 0; i < sections.length; i++) {
      var rect = sections[i].getBoundingClientRect();
      if (rect.top <= 120 && rect.bottom > 120) {
        chosen = sections[i];
        top = rect.top;
        break;
      }
      if (rect.top > 120) break;
    }
    return { id: chosen.id, top: top };
  }
  function restoreAnchor(anchor) {
    if (!anchor) return;
    restoreTimers.forEach(function (t) { clearTimeout(t); });
    restoreTimers = [0, 80, 220].map(function (delay) {
      return setTimeout(function () {
        var el = document.getElementById(anchor.id);
        if (!el) return;
        var delta = el.getBoundingClientRect().top - anchor.top;
        if (Math.abs(delta) > 1) window.scrollBy(0, delta);
      }, delay);
    });
  }
  function ensureExitBubble() {
    if (exitBubble && document.body.contains(exitBubble)) return exitBubble;
    exitBubble = document.createElement("button");
    exitBubble.id = "vmr-reading-exit";
    exitBubble.type = "button";
    exitBubble.setAttribute("aria-label", "Tam ekran okuma modundan çık");
    exitBubble.innerHTML = '<span aria-hidden="true">✕</span>' +
      '<span>Tam ekrandan çık</span>';
    exitBubble.addEventListener("click", function () {
      exitReadingFullscreen(false);
    });
    document.body.appendChild(exitBubble);
    return exitBubble;
  }
  function enterReadingFullscreen() {
    if (readingFs || !topicActive()) return;
    var anchor = captureAnchor();
    readingFs = true;
    actualFsSeen = !!document.fullscreenElement;
    document.body.classList.add("vmr-reading-fs");
    ensureExitBubble();

    var root = document.documentElement;
    var req = null;
    try {
      req = root.requestFullscreen
        ? root.requestFullscreen({ navigationUI: "hide" }) : null;
    } catch (e) { req = null; }
    if (req && req.catch) {
      req = req.catch(function () {
        try { return root.requestFullscreen(); } catch (e) { return null; }
      });
    }
    Promise.resolve(req).then(function () {
      if (document.fullscreenElement) {
        actualFsSeen = true;
        lockPortrait();
      }
      restoreAnchor(anchor);
    }).catch(function () { restoreAnchor(anchor); });
    restoreAnchor(anchor);
  }
  function exitReadingFullscreen(skipFullscreenExit) {
    if (!readingFs) {
      document.body.classList.remove("vmr-reading-fs");
      return;
    }
    var anchor = captureAnchor();
    readingFs = false;
    actualFsSeen = false;
    document.body.classList.remove("vmr-reading-fs");
    unlockOrientation();
    if (!skipFullscreenExit && document.fullscreenElement &&
        document.exitFullscreen) {
      document.exitFullscreen().catch(function () {});
    }
    restoreAnchor(anchor);
  }
  document.addEventListener("fullscreenchange", function () {
    if (!readingFs) return;
    if (document.fullscreenElement) {
      actualFsSeen = true;
      lockPortrait();
      schedule();
    } else if (actualFsSeen) {
      // Geri tuşu / Esc / sistem hareketiyle çıkıldıysa
      // sade okuma görünümünü de kapat.
      exitReadingFullscreen(true);
    }
  });
  document.addEventListener("click", function (e) {
    if (readingFs && e.target && e.target.closest &&
        e.target.closest("#vm-timer-bubble")) {
      exitReadingFullscreen(false);
    }
  }, true);

  function makeEnterButton(kind) {
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "vmr-reading-enter vmr-reading-enter-" + kind;
    btn.setAttribute("aria-label", "Tam ekran okuma moduna gir");
    btn.innerHTML = '<svg aria-hidden="true" width="20" height="20" ' +
      'viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
      'stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M8 3H5a2 2 0 0 0-2 2v3"/><path d="M21 8V5a2 2 0 0 0-2-2h-3"/>' +
      '<path d="M3 16v3a2 2 0 0 0 2 2h3"/><path d="M16 21h3a2 2 0 0 0 2-2v-3"/>' +
      '</svg><span>' +
      "Tam ekranda oku" + "</span>";
    btn.addEventListener("click", enterReadingFullscreen);
    return btn;
  }
  function ensureReadingButtons(note, active) {
    var sticky = document.querySelector("[data-safe-area-sticky-top]");
    var mobile = document.querySelector(".vmr-reading-enter-mobile");
    if (note && active) {
      if (sticky) add(sticky, "vmr-reading-topbar");
      if (!mobile) mobile = makeEnterButton("mobile");
      if (mobile.parentElement !== document.body) {
        document.body.appendChild(mobile);
      }
    } else {
      if (mobile) mobile.remove();
      if (sticky) sticky.classList.remove("vmr-reading-topbar");
    }

    var row = null;
    if (note) {
      for (var i = 0; i < note.children.length; i++) {
        if (note.children[i].classList &&
            note.children[i].classList.contains("vmr-reading-enter-row")) {
          row = note.children[i];
          break;
        }
      }
    }
    if (note) {
      if (!row) {
        row = document.createElement("div");
        row.className = "vmr-reading-enter-row";
        row.appendChild(makeEnterButton("desktop"));
        note.insertBefore(row, note.firstChild);
      } else {
        if (!row.querySelector(".vmr-reading-enter-desktop")) {
          row.appendChild(makeEnterButton("desktop"));
        }
        if (note.firstChild !== row) note.insertBefore(row, note.firstChild);
      }
    } else if (row) {
      row.remove();
    }

  }
  function annotateNote(note) {
    if (note) {
      /* Bölümün ilk div'i eylem satırı değil, bölüm metninin
         kendisidir. Eski sürüm onu eylem sanıp tam ekranda
         gizliyordu; sınıf kalmışsa temizle, bir daha ekleme. */
      all(".vmr-section-actions", note).forEach(function (el) {
        el.classList.remove("vmr-section-actions");
      });
    }
    all('button[aria-label="Geri baloncuğunu kapat, burada kal"]')
      .forEach(function (b) { add(b.parentElement, "vmr-back-bubble"); });
    var pop = document.querySelector("[data-popover]");
    if (pop) add(pop.parentElement, "vmr-word-popover");
    all("div.fixed").forEach(function (el) {
      var text = el.textContent || "";
      if (text.indexOf("Bir cümleye bas") >= 0 ||
          text.indexOf("Cümleyi not defterine ekle") >= 0) {
        add(el, "vmr-sentence-bar");
      }
    });
  }

  var ICON_LIST = '<svg aria-hidden="true" width="24" height="24" ' +
    'viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
    'stroke-width="2.4" stroke-linecap="round">' +
    '<path d="M9 6h11"/><path d="M9 12h11"/><path d="M9 18h11"/>' +
    '<circle cx="4.5" cy="6" r="1.15" fill="currentColor" stroke="none"/>' +
    '<circle cx="4.5" cy="12" r="1.15" fill="currentColor" stroke="none"/>' +
    '<circle cx="4.5" cy="18" r="1.15" fill="currentColor" stroke="none"/>' +
    '</svg>';
  var ICON_SENTENCE = '<svg aria-hidden="true" width="24" height="24" ' +
    'viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
    'stroke-width="2.4" stroke-linecap="round">' +
    '<path d="M4 5h16"/><path d="M4 19h10"/>' +
    '<rect x="3" y="9.5" width="18" height="5" rx="2.5" ' +
    'fill="currentColor" stroke="none" opacity="0.32"/>' +
    '<path d="M5.5 12h13"/></svg>';
  function bubbleIcon(b, svg) {
    add(b, "vm-bubble-btn");
    b.classList.remove("vm-icon-only", "vm-icon-headings",
      "vm-icon-sentence");
    /* Düğmenin yazı düğümü silinmez: o düğüm uygulamanın
       (React) düğümü. Silinirse cümle modu açılınca uygulama
       simgeyi değiştirirken o düğümü yerinde bulamayıp hata
       veriyor, ekran boşalıp yeşil zemin kalıyordu. Yazı,
       CSS'te font-size:0 ile zaten görünmez. */
    var holder = b.querySelector(".vm-bubble-icon");
    if (!holder) {
      holder = document.createElement("span");
      holder.className = "vm-bubble-icon";
      holder.setAttribute("aria-hidden", "true");
      holder.innerHTML = svg;
      b.appendChild(holder);
    }
  }

  function annotate() {
    scheduled = false;

    var sentenceBtns = all(
      'button[aria-label="Cümle seç"],button[aria-label="Cümle seçimini bitir"]'
    );
    sentenceBtns.forEach(function (b) {
      add(b, "vmr-sentence-btn");
      bubbleIcon(b, ICON_SENTENCE);
      b.classList.toggle("vm-bubble-active",
        b.getAttribute("aria-label") === "Cümle seçimini bitir");
    });
    var selecting = sentenceBtns.some(function (b) {
      return b.getAttribute("aria-label") === "Cümle seçimini bitir";
    });
    document.body.classList.toggle("vmr-selecting", selecting);
    all('button[aria-label="Başlık listesini aç"]').forEach(function (b) {
      add(b, "vmr-headings-btn");
      bubbleIcon(b, ICON_LIST);
    });

    var note = document.getElementById("konu-not");
    var pageOverlay = pageOverlayOpen();
    var modal = modalOpen();
    var active = !!note && visible(note) && !pageOverlay && !modal;
    var pres = !!document.querySelector("[data-pres-slide-area]") &&
      !pageOverlay && !modal;
    document.body.classList.toggle("vmr-topic-active", active);
    document.body.classList.toggle("vmr-pres-active", pres);
    document.body.classList.toggle("vmr-overlay-open", pageOverlay || modal);
    document.body.classList.toggle("vm-toc-open",
      !!document.querySelector(
        'div[role="dialog"][aria-label="Konu başlıkları"]'));

    /* Cümle seçimi sadece konu/sunum ekranında yaşar: üstte başka
       sayfa açılırsa, konu kapanırsa ya da konu değişirse biter.
       İçindekiler/görsel diyaloğu seçimi bitirmez, sadece gizler. */
    if (selecting) {
      var h1 = note ? note.querySelector("h1") : null;
      var key = h1 ? h1.textContent.replace(/\s+/g, " ").trim() : "";
      var stale = pageOverlay || (!note && !pres) ||
        (key && selectingKey && key !== selectingKey);
      if (key && !selectingKey) selectingKey = key;
      if (stale && Date.now() - lastSentenceExitAt > 800) {
        lastSentenceExitAt = Date.now();
        selectingKey = "";
        sentenceBtns.forEach(function (b) {
          if (b.getAttribute("aria-label") ===
              "Cümle seçimini bitir") b.click();
        });
      }
    } else {
      selectingKey = "";
    }

    ensureReadingButtons(note, active);
    annotateNote(note);
    if (readingFs && !active) exitReadingFullscreen(false);
  }

  function schedule() {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(annotate);
  }

  new MutationObserver(schedule).observe(document.documentElement, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ["class", "style", "aria-hidden"]
  });
  /* Sınıfla açılan katmanlar gözlemciye her zaman düşmeyebilir. */
  setInterval(schedule, 500);
  window.addEventListener("resize", schedule, { passive: true });
  window.addEventListener("orientationchange", function () {
    setTimeout(schedule, 90);
  }, { passive: true });

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", schedule);
  } else {
    schedule();
  }
})();
