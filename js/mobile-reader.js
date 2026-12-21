// Mobil okuma katmanı: sunum DOM'unu işaretler, CSS telefonda
// kartı ekranı dolduran okuma yüzeyine çevirir.
(function () {
  "use strict";
  var scheduled = false;

  function add(el, cls) {
    if (el && el.classList && !el.classList.contains(cls)) el.classList.add(cls);
  }
  function all(sel, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(sel));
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
    document.body.classList.toggle("vmr-presenting", !!stage);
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
