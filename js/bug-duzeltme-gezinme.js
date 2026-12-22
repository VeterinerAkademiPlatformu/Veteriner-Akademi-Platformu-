// Veteriner Akademi - gezinme bug duzeltme yamasi
// Bug 1: Yenileyince "kaldigin yer aciliyor" derken arkada Ana Sayfa gorunuyor.
// Bug 2: Menuden geri donunce konu aciliyor ama altta Menu secili kaliyor.
// Cozum: Konu ekrani gorunur oldugu anda alt menude Dersler secili yapilir;
//        yenilemede konu acilana kadar ana sayfa flasi overlay ile gizlenir.
// Kullanim: index.html icinde </body> oncesine:
//   <script src="bug-duzeltme-gezinme.js"></script>
(function () {
  var NAV_LABELS = ['Ana Sayfa', 'Dersler', 'Çalışma', 'Menü'];
  var ACTIVE_CLASSES = ['active', 'is-active', 'selected', 'current', 'aktif'];

  function navButtons() {
    var els = Array.prototype.slice.call(
      document.querySelectorAll('button, a, [role="button"], .nav-item, .tab, li')
    );
    var found = {};
    els.forEach(function (el) {
      var t = (el.textContent || '').replace(/\s+/g, ' ').trim();
      NAV_LABELS.forEach(function (label) {
        if (t === label || t.endsWith(' ' + label)) {
          // Ayni etikette birden cok eleman varsa en alttakini (alt menu) sec
          var r = el.getBoundingClientRect();
          if (!found[label] || r.top > found[label].getBoundingClientRect().top) {
            found[label] = el;
          }
        }
      });
    });
    return found;
  }

  function setActiveTab(label) {
    var btns = navButtons();
    if (!btns[label]) return;
    Object.keys(btns).forEach(function (key) {
      var el = btns[key];
      var on = key === label;
      ACTIVE_CLASSES.forEach(function (c) { el.classList.toggle(c, on); });
      if (on) el.setAttribute('aria-current', 'page');
      else el.removeAttribute('aria-current');
      el.dataset.vmActive = on ? '1' : '0';
      // Siniflar ise yaramazsa gorsel senkron icin yedek stil
      el.style.background = on ? 'rgba(245,179,1,.16)' : 'transparent';
      el.style.color = on ? '#f5b301' : '';
      el.style.borderRadius = '999px';
    });
  }
  window.VMSyncNav = setActiveTab;

  function isVisible(el) {
    if (!el) return false;
    var r = el.getBoundingClientRect();
    var st = window.getComputedStyle(el);
    return r.width > 0 && r.height > 0 && st.display !== 'none' && st.visibility !== 'hidden';
  }

  function topicVisible() {
    var markers = ['Önceki ekrana dön', 'Tam ekranda oku'];
    var els = document.querySelectorAll('button, a, div, span');
    for (var i = 0; i < els.length; i++) {
      var t = (els[i].textContent || '').trim();
      if (markers.indexOf(t) !== -1 && isVisible(els[i])) return true;
    }
    return false;
  }

  var lastTopicState = null;
  function sync() {
    var tv = topicVisible();
    if (tv) {
      setActiveTab('Dersler');
      hideResumeOverlay();
    }
    lastTopicState = tv;
  }

  // --- Bug 1: yenilemede ana sayfa flasini gizle ---
  var overlay = null;
  function showResumeOverlay() {
    if (overlay) return;
    overlay = document.createElement('div');
    overlay.id = 'vm-resume-overlay';
    overlay.textContent = 'Kaldığın yer açılıyor…';
    overlay.style.cssText =
      'position:fixed;inset:0;z-index:99999;display:flex;align-items:center;' +
      'justify-content:center;background:#12291c;color:#f5e9d3;' +
      'font:600 18px system-ui,sans-serif;';
    document.body.appendChild(overlay);
    // Konu 3 saniyede acilmazsa overlay kalksin, kullanici kilitli kalmasin
    setTimeout(hideResumeOverlay, 3000);
  }
  function hideResumeOverlay() {
    if (overlay && overlay.parentNode) overlay.parentNode.removeChild(overlay);
    overlay = null;
  }

  function hasResumeState() {
    try {
      var s = JSON.parse(localStorage.getItem('vm_lessons_state_v1') || 'null');
      return !!(s && s.topicId);
    } catch (e) { return false; }
  }

  function init() {
    if (hasResumeState() && !topicVisible()) showResumeOverlay();
    sync();
    var mo = new MutationObserver(function () { sync(); });
    mo.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'style'] });
    // Geri tusu / popstate sonrasi da senkronla
    window.addEventListener('popstate', function () { setTimeout(sync, 50); });
    document.addEventListener('click', function () { setTimeout(sync, 50); }, true);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
