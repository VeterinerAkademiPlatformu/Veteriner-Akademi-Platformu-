// Veteriner Akademi - Dersler gezinme durumu yamasi
// Amac: Menuye basip tekrar Dersler'e girince acik konu kapanmasin,
// kullanici kaldigi ders/konu/bolum/kaydirma konumuna donsun.
// Kullanim: index.html icinde bu dosyayi yukle, sonra:
//  - Konu acilirken:        VMNav.setTopic(dersAdi, konuId)
//  - Bolum degisirken:      VMNav.setSection(bolumIndex)
//  - Kaydirirken (throttle):VMNav.setScroll(window.scrollY)
//  - Dersler butonunda:     const s = VMNav.get();
//                           if (s && s.topicId) { konuyu ac; bolume git; scroll'u geri yukle; }
//                           else { ders listesini ac; }
//  - Konu icindeki geri/breadcrumb ile listeye donulurken: VMNav.clear()
(function () {
  var KEY = 'vm_lessons_state_v1';
  var state = null;
  try { state = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { state = null; }
  var saveTimer = null;
  function save() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(function () {
      try {
        if (state) localStorage.setItem(KEY, JSON.stringify(state));
        else localStorage.removeItem(KEY);
      } catch (e) {}
    }, 150);
  }
  function ensure() {
    if (!state) state = { view: 'list', course: null, topicId: null, sectionIndex: 0, scrollY: 0, updatedAt: Date.now() };
    return state;
  }
  window.VMNav = {
    get: function () { return state; },
    setCourse: function (course) {
      var s = ensure(); s.view = 'course'; s.course = course; s.topicId = null;
      s.sectionIndex = 0; s.scrollY = 0; s.updatedAt = Date.now(); save();
    },
    setTopic: function (course, topicId) {
      var s = ensure(); s.view = 'topic'; s.course = course; s.topicId = topicId;
      s.sectionIndex = 0; s.scrollY = 0; s.updatedAt = Date.now(); save();
    },
    setSection: function (i) {
      if (!state || state.view !== 'topic') return;
      state.sectionIndex = i; state.updatedAt = Date.now(); save();
    },
    setScroll: function (y) {
      if (!state || state.view !== 'topic') return;
      state.scrollY = y; state.updatedAt = Date.now(); save();
    },
    clear: function () { state = null; save(); }
  };
  // Sayfa kapanirken/yuklenirken son konumu kaybetme
  window.addEventListener('beforeunload', function () {
    try {
      if (state) localStorage.setItem(KEY, JSON.stringify(state));
    } catch (e) {}
  });
})();
