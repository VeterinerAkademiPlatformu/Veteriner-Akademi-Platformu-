// Mobil okuma katmanı: sunum DOM'unu işaretler, CSS telefonda
// kartı ekranı dolduran okuma yüzeyine çevirir. Normal konu
// notunda ayrıca sadece notların kaldığı tam ekran okuma modu var.
(function () {
  "use strict";
  var scheduled = false;
  var readingFs = false;
  var actualFsSeen = false;
  var exitBubble = null;
  var restoreTimers = [];

  function add(el, cls) {
    if (el && el.classList && !el.classList.contains(cls)) el.classList.add(cls);
  }
  function all(sel, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(sel));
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
    if (readingFs || !document.getElementById("konu-not")) return;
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
    btn.innerHTML = '<svg aria-hidden="true" width="16" height="16" ' +
      'viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
      'stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M8 3H5a2 2 0 0 0-2 2v3"/><path d="M21 8V5a2 2 0 0 0-2-2h-3"/>' +
      '<path d="M3 16v3a2 2 0 0 0 2 2h3"/><path d="M16 21h3a2 2 0 0 0 2-2v-3"/>' +
      '</svg><span>' +
      (kind === "desktop" ? "Tam ekran oku" : "Tam ekran") + "</span>";
    btn.addEventListener("click", enterReadingFullscreen);
    return btn;
  }
  function ensureReadingButtons(note, presenting) {
    var sticky = document.querySelector("[data-safe-area-sticky-top]");
    var mobile = document.querySelector(".vmr-reading-enter-mobile");
    if (note && !presenting && sticky) {
      add(sticky, "vmr-reading-topbar");
      if (!mobile) mobile = makeEnterButton("mobile");
      if (mobile.parentElement !== sticky) {
        sticky.insertBefore(mobile, sticky.firstChild);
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
    if (note && !presenting) {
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

    if ((!note || presenting) && readingFs) exitReadingFullscreen(false);
  }
  function annotateNote(note) {
    if (note) {
      all('section[id^="konu-bolum-"]', note).forEach(function (sec) {
        var divs = all(":scope > div", sec);
        if (divs[0]) add(divs[0], "vmr-section-actions");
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

  function annotate() {
    scheduled = false;

    var sentenceBtns = all(
      'button[aria-label="Cümle seç"],button[aria-label="Cümle seçimini bitir"]'
    );
    sentenceBtns.forEach(function (b) { add(b, "vmr-sentence-btn"); });
    document.body.classList.toggle(
      "vmr-selecting",
      sentenceBtns.some(function (b) {
        return b.getAttribute("aria-label") === "Cümle seçimini bitir";
      })
    );
    all('button[aria-label="Başlık listesini aç"]').forEach(function (b) {
      add(b, "vmr-headings-btn");
    });

    var stage = document.querySelector("[data-pres-slide-area]");
    var note = document.getElementById("konu-not");
    document.body.classList.toggle("vmr-presenting", !!stage);
    ensureReadingButtons(note, !!stage);
    annotateNote(note);
    if (!stage) return;

    var root = stage.closest ? stage.closest("main") : null;
    if (!root) root = stage.parentElement;
    add(root, "vmr-root");
    add(stage, "vmr-stage");
    if (root && root.parentElement) add(root.parentElement, "vmr-shell");

    var top = root ? root.firstElementChild : null;
    add(top, "vmr-topbar");
    if (top) {
      add(top.querySelector("p"), "vmr-top-title");
      all("button", top).forEach(function (b) { add(b, "vmr-top-btn"); });
    }

    var progress = root
      ? root.querySelector('[role="progressbar"][aria-label="Sunum ilerlemesi"]')
      : null;
    add(progress, "vmr-progress");
    var bottom = progress ? progress.nextElementSibling : null;
    add(bottom, "vmr-bottombar");
    if (bottom) {
      all("button", bottom).forEach(function (b) { add(b, "vmr-bottom-btn"); });
    }

    var card = stage.querySelector("article");
    add(card, "vmr-card");
    if (!card) return;
    card.classList.remove("vmr-centered", "vmr-text", "vmr-image");

    var first = card.firstElementChild;
    var inner = first ? first.firstElementChild : null;
    var scaled = !!(
      inner && inner.style && /scale\(/.test(inner.style.transform || "")
    );

    if (scaled && first.querySelector("h1")) {
      add(card, "vmr-centered");
      add(first, "vmr-centered-scroll");
      add(inner, "vmr-centered-inner");
      first.classList.toggle(
        "vmr-fits",
        inner.scrollHeight <= first.clientHeight + 2
      );
    } else if (card.querySelector("figure") && !card.querySelector("ul.note-list")) {
      add(card, "vmr-image");
    } else {
      add(card, "vmr-text");
    }

    var heading = card.querySelector("h1");
    add(heading, "vmr-heading");
    if (heading && heading.nextElementSibling) {
      add(heading.nextElementSibling, "vmr-meta");
    }

    var list = card.querySelector("ul.note-list");
    if (list && list.parentElement && list.parentElement.parentElement) {
      var scrollInner = list.parentElement;
      var scroller = scrollInner.parentElement;
      add(scrollInner, "vmr-scroll-inner");
      add(scroller, "vmr-scroll");
      scrollInner.classList.toggle(
        "vmr-fits",
        scrollInner.scrollHeight <= scroller.clientHeight + 2
      );
      var split = scroller.parentElement;
      if (split && split.style && split.style.gridTemplateColumns) {
        add(split, "vmr-split");
      }
    }

    all("figure", card).forEach(function (fig) {
      add(fig, "vmr-figure");
      if (fig.parentElement && fig.parentElement !== card) {
        add(fig.parentElement, "vmr-image-wrap");
      }
    });

    all(
      'button[aria-label^="Önceki slayt (kenar)"],' +
      'button[aria-label^="Sonraki slayt (kenar)"]',
      stage
    ).forEach(function (b) { add(b, "vmr-edge-btn"); });
  }

  function schedule() {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(annotate);
  }

  new MutationObserver(schedule).observe(document.documentElement, {
    childList: true,
    subtree: true
  });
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
