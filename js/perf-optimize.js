// Performans: görselleri hepsini birden çözme.
// Ekrana yaklaşan görselin gerçek kaynağı o anda verilir;
// uzaktakiler hafif bir yer tutucuyla bekler.
(function () {
  "use strict";
  var PLACEHOLDER = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==";
  var io = ("IntersectionObserver" in window)
    ? new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (!en.isIntersecting) return;
          var img = en.target;
          var real = img.getAttribute("data-vm-src");
          if (real) { img.src = real; img.removeAttribute("data-vm-src"); }
          io.unobserve(img);
        });
      }, { rootMargin: "600px 0px" })
    : null;

  function prepare(img) {
    if (!img || img.dataset.vmLazyDone) return;
    var src = img.getAttribute("src") || "";
    // Logo/ikon ve zaten hafif görselleri elleme.
    if (!src || src.indexOf("assets/icon") >= 0) return;
    img.loading = "lazy";
    img.decoding = "async";
    img.dataset.vmLazyDone = "1";
    if (!io) return;
    // Ekrana yakınsa hiç bekletme.
    var r = img.getBoundingClientRect();
    if (r.top < window.innerHeight + 600 && r.bottom > -600) return;
    img.setAttribute("data-vm-src", src);
    img.src = PLACEHOLDER;
    io.observe(img);
  }

  function scan(root) {
    if (!root) return;
    if (root.tagName === "IMG") prepare(root);
    if (root.querySelectorAll) root.querySelectorAll("img").forEach(prepare);
  }

  var mo = new MutationObserver(function (muts) {
    muts.forEach(function (m) {
      m.addedNodes.forEach(function (n) { if (n.nodeType === 1) scan(n); });
    });
  });
  function start() {
    scan(document.body);
    mo.observe(document.body, { childList: true, subtree: true });
  }
  if (document.body) start();
  else document.addEventListener("DOMContentLoaded", start);
})();
