// Başlatıcı: giriş -> yönetici onayı -> senkron -> konuları yükle -> uygulamayı aç.
// Misafir girişi yoktur; sadece onaylı hesaplar içeri girer.
(function () {
  "use strict";
  var topics = [];
  window.__VM_REGISTER_TOPIC__ = function (t) { topics.push(t); };

  var bootEl = document.getElementById("vm-boot");
  var statusEl = document.getElementById("vm-boot-status");
  var loginBtn = document.getElementById("vm-login-btn");
  var setupBtn = document.getElementById("vm-setup-btn");
  var refreshBtn = document.getElementById("vm-refresh-btn");
  var signoutBtn = document.getElementById("vm-signout-btn");
  var errorEl = document.getElementById("vm-boot-error");
  var allBtns = [loginBtn, setupBtn, refreshBtn, signoutBtn];
  // Daha önce onaylanmış kullanıcı: bekleme ekranı küçücük (index'teki
  // satır içi kod sınıfı ekledi), konular da onay kontrolüyle aynı
  // anda yüklenmeye başlar.
  var returning = false;
  try { returning = !!localStorage.getItem("vm-approved"); } catch (e) {}
  function showFullBoot() {
    document.documentElement.classList.remove("vm-returning");
  }

  function setLoading(on) {
    if (bootEl) bootEl.classList.toggle("vm-loading", !!on);
  }
  function setStatus(text) { if (statusEl) statusEl.textContent = text; }
  function showButtons(btns) {
    allBtns.forEach(function (b) {
      if (b) b.style.display = btns.indexOf(b) >= 0 ? "inline-flex" : "none";
    });
  }
  function showError(err) {
    console.error(err);
    showFullBoot();
    setLoading(false);
    var msg = (err && err.message) || String(err);
    if ((err && err.code === "permission-denied") || /permission/i.test(msg)) {
      msg = "Firestore kuralları güncel değil gibi görünüyor. " +
        "firestore.rules dosyasının içeriğini Firebase Console > " +
        "Firestore Database > Kurallar sekmesine yapıştırıp yayınla, " +
        "sonra bu sayfayı yenile.";
    }
    if (errorEl) {
      errorEl.style.display = "block";
      errorEl.textContent = "Bir sorun oluştu: " + msg;
    }
    setStatus("");
    showButtons([refreshBtn, signoutBtn]);
  }

  function loadScript(src) {
    return new Promise(function (resolve, reject) {
      var s = document.createElement("script");
      s.src = src + (src.indexOf("?") < 0 ? "?v=va13" : "");
      s.async = false;
      s.onload = resolve;
      s.onerror = function () { reject(new Error(src + " yüklenemedi")); };
      document.head.appendChild(s);
    });
  }

  function buildGlobals() {
    topics.forEach(function (t) {
      t.images = t.images || {};
      t.callouts = t.callouts || {};
      t.sections = t.sections || [];
      t.keywords = t.keywords || [];
      t.cases = t.cases || [];
      t.quiz = t.quiz || [];
    });
    window.__VM_TOPICS__ = topics;
    window.__VM_TOPIC_MAP__ = {};
    topics.forEach(function (t) { window.__VM_TOPIC_MAP__[t.id] = t; });

    var courses = [];
    var byCourse = {};
    topics.forEach(function (t) {
      if (!byCourse[t.course]) {
        byCourse[t.course] = { course: t.course, topics: [] };
        courses.push(byCourse[t.course]);
      }
      byCourse[t.course].topics.push({ id: t.id, title: t.title });
    });
    window.__VM_COURSES__ = courses;

    window.__VM_KEYWORDS__ = {};
    window.__VM_SECTION_KEYWORDS__ = {};
    topics.forEach(function (t) {
      var kw = t.keywords.slice();
      if (!kw.length) {
        t.sections.forEach(function (sec) {
          (sec[3] || []).forEach(function (k) { kw.push(k); });
        });
      }
      window.__VM_KEYWORDS__[t.id] = kw;
      var sk = t.sectionKeywords || {};
      Object.keys(sk).forEach(function (sec) {
        window.__VM_SECTION_KEYWORDS__[t.id + "|" + sec] = sk[sec];
      });
    });

    window.__VM_CASES__ = [];
    window.__VM_QUIZ__ = [];
    topics.forEach(function (t) {
      t.cases.forEach(function (c) { window.__VM_CASES__.push(c); });
      t.quiz.forEach(function (q) { window.__VM_QUIZ__.push(q); });
    });

    // Arama/bilgi kayıtları: her konu + her bölüm için bir kayıt.
    function recId(title) {
      return title.toLocaleLowerCase("tr").replace(/[^a-zçğıöşü0-9]+/gi, "-");
    }
    var seed = [];
    topics.forEach(function (t) {
      seed.push({
        id: recId(t.title),
        title: t.title,
        category: t.course,
        keywords: (t.keywords || []).concat([t.course]),
        summary: t.intro || "",
        sections: t.sections.map(function (sec) {
          return { heading: sec[0], text: sec[1] || "" };
        }).concat(t.source ? [{ heading: "Kaynak", text: t.source }] : [])
      });
      t.sections.forEach(function (sec) {
        seed.push({
          id: recId(t.title + ": " + sec[0]),
          title: t.title + ": " + sec[0],
          category: t.course,
          keywords: (sec[3] || []).concat(t.keywords || []),
          summary: sec[1] || "",
          sections: [{ heading: sec[0], text: sec[2] || sec[1] || "" }]
        });
      });
    });
    window.__VM_SEED_RECORDS__ = seed;
  }

  var manifestTopicsP = null;
  function loadManifestTopics() {
    if (manifestTopicsP) return manifestTopicsP;
    manifestTopicsP = fetch("topics/manifest.json?v=va13").then(function (r) {
      if (!r.ok) throw new Error("topics/manifest.json bulunamadı");
      return r.json();
    }).then(function (manifest) {
      var done = 0;
      function batch(i) {
        if (i >= manifest.length) return Promise.resolve();
        var slice = manifest.slice(i, i + 6);
        return Promise.all(slice.map(loadScript)).then(function () {
          done += slice.length;
          if (!returning) {
            setStatus("Konular yükleniyor… " + done + "/" + manifest.length);
          }
          return new Promise(function (r) { setTimeout(r, 0); });
        }).then(function () { return batch(i + 6); });
      }
      return batch(0);
    });
    return manifestTopicsP;
  }

  function loadSharedAndLegacy() {
    // Konu Ekle ile yayınlanan konular: yenisi dersin sonuna eklenir,
    // aynı id'li konu varsa yerinde güncellenir (sıra bozulmaz).
    // Eski panelden hesabına kaydettiğin konular da kaybolmasın diye
    // ayrıca yüklenir.
    var sharedP = window.__VM_STORAGE__.loadSharedTopics()
      .catch(function () { return []; });
    var legacyP = Promise.resolve([]);
    if (window.__VM_KV__) {
      legacyP = window.__VM_KV__.get("ozel-konular-index")
        .then(function (index) {
          index = Array.isArray(index) ? index : [];
          return Promise.all(index.map(function (id) {
            return window.__VM_KV__.get("ozel-konu-" + id)
              .catch(function () { return null; });
          }));
        })
        .then(function (list) {
          return list.filter(function (t) {
            return t && t.id && t.title && t.course &&
              Array.isArray(t.sections);
          });
        })
        .catch(function () { return []; });
    }
    return Promise.all([sharedP, legacyP]);
  }

  function startApp(access) {
    window.__VM_ACCESS__ = access;
    setLoading(true);
    showButtons([]);
    setStatus(returning ? "Kaldığın yerden açılıyor…" : "Konular yükleniyor…");
    // Hepsi aynı anda: yerel senkron, dosya konuları, paylaşılan konular.
    // Eskiden sırayla bekleniyordu, açılış o yüzden uzuyordu.
    var syncP = window.__VM_STORAGE__.pullLocalStorageSync()
      .catch(function () {});
    return Promise.all([syncP, loadManifestTopics(), loadSharedAndLegacy()])
      .then(function (all) {
        var pair = all[2];
        function mergeTopic(t, replaceExisting) {
          var idx = topics.findIndex(function (x) { return x.id === t.id; });
          if (idx >= 0) {
            if (replaceExisting) {
              // Firestore kopyasında görsel gelmemişse (yer tutucu/logo),
              // dosya konusundaki sağlam görseli koru; ezme.
              var old = topics[idx];
              Object.keys(t.images || {}).forEach(function (heading) {
                (t.images[heading] || []).forEach(function (im, i) {
                  var src = (im && im.src) || "";
                  var missing = !src || src === "assets/icon.svg" ||
                    src.indexOf("firestore-image:") === 0 ||
                    src.indexOf("G%C3%B6rsel") >= 0;
                  if (!missing) return;
                  var olds = (old.images && old.images[heading]) || [];
                  var match = null;
                  olds.forEach(function (o) {
                    if (o && ((im.id && o.id === im.id) ||
                        (im.caption && o.caption === im.caption))) match = o;
                  });
                  if (!match) match = olds[i] || null;
                  if (match && match.src &&
                      match.src.indexOf("firestore-image:") !== 0 &&
                      match.src !== "assets/icon.svg") {
                    im.src = match.src;
                  }
                });
              });
              topics[idx] = t;
            }
            return;
          }
          if (typeof t.order === "number") {
            var insertAt = topics.findIndex(function (x) {
              return x.course === t.course &&
                (typeof x.order !== "number" || x.order > t.order);
            });
            if (insertAt >= 0) {
              topics.splice(insertAt, 0, t);
              return;
            }
          }
          topics.push(t);
        }
        (pair[0] || []).forEach(function (t) { mergeTopic(t, true); });
        (pair[1] || []).forEach(function (t) { mergeTopic(t, false); });
        if (!topics.length) throw new Error("Hiç konu yüklenemedi");
        buildGlobals();
        setStatus("Uygulama açılıyor…");
        return import("./app.js?v=va18");
      })
      .then(function () {
        /* Kaldigin yer acilacaksa perdeyi konu gelmeden kaldirma;
           yoksa arkada bir an ana sayfa gorunuyordu. */
        var hasLast = false;
        try { hasLast = !!localStorage.getItem("vm-last-page-v2"); }
        catch (e) {}
        if (!hasLast || document.querySelector("#konu-not")) return null;
        return new Promise(function (resolve) {
          var t0 = Date.now();
          var iv = setInterval(function () {
            if (document.querySelector("#konu-not") ||
                Date.now() - t0 > 2500) {
              clearInterval(iv); resolve();
            }
          }, 80);
        });
      })
      .then(function () {
        setLoading(false);
        if (bootEl) bootEl.style.display = "none";
      });
  }

  function handleUser(user) {
    if (!user) {
      showFullBoot();
      setLoading(false);
      if (errorEl) errorEl.style.display = "none";
      setStatus("Devam etmek için Google hesabınla giriş yap.");
      showButtons([loginBtn]);
      return Promise.resolve();
    }
    setLoading(true);
    showButtons([]);
    if (errorEl) errorEl.style.display = "none";
    setStatus(returning ? "Kaldığın yerden açılıyor…"
                        : "Onay durumun kontrol ediliyor…");
    return window.__VM_STORAGE__.checkAccess(user).then(function (access) {
      window.__VM_ACCESS__ = access;
      var who = user.displayName || user.email || "Hesabın";
      if (access.approved) return startApp(access);
      showFullBoot();
      setLoading(false);
      if (access.status === "setup") {
        setStatus("İlk kurulum: henüz yönetici tanımlı değil. " +
          who + " hesabını yönetici yaparsan kullanıcı onayları ve " +
          "konu ekleme bu hesapta olur.");
        showButtons([setupBtn, signoutBtn]);
      } else if (access.status === "rejected") {
        setStatus("⛔ " + who + " için giriş isteği yönetici tarafından " +
          "onaylanmadı. Yanlış hesapla girdiysen farklı hesapla dene.");
        showButtons([signoutBtn]);
      } else {
        setStatus("⏳ Onayın bekleniyor. " + who +
          " hesabının isteği yöneticiye iletildi; onaylanınca buradan " +
          "yenilemen yeterli.");
        showButtons([refreshBtn, signoutBtn]);
      }
      return null;
    });
  }

  if (loginBtn) {
    loginBtn.addEventListener("click", function () {
      loginBtn.disabled = true;
      setLoading(true);
      showButtons([]);
      setStatus("Google giriş penceresi açılıyor…");
      window.__VM_STORAGE__.signIn().then(function (u) {
        loginBtn.disabled = false;
        if (u) return handleUser(u);
        setStatus("Yönlendiriliyorsun…");
      }).catch(function (err) {
        loginBtn.disabled = false;
        showError(err);
        showButtons([loginBtn]);
      });
    });
  }
  if (setupBtn) {
    setupBtn.addEventListener("click", function () {
      var user = window.__VM_STORAGE__.user();
      if (!user) return;
      setupBtn.disabled = true;
      setLoading(true);
      showButtons([]);
      setStatus("Yönetici hesabı oluşturuluyor…");
      window.__VM_STORAGE__.setupAdmin(user).then(function () {
        setupBtn.disabled = false;
        return handleUser(user);
      }).catch(function (err) {
        setupBtn.disabled = false;
        showError(err);
      });
    });
  }
  if (refreshBtn) {
    refreshBtn.addEventListener("click", function () {
      var user = window.__VM_STORAGE__.user();
      if (user) handleUser(user).catch(showError);
      else location.reload();
    });
  }
  if (signoutBtn) {
    signoutBtn.addEventListener("click", function () {
      window.__VM_STORAGE__.signOut().then(function () { location.reload(); });
    });
  }

  setLoading(true);
  setStatus(returning ? "Kaldığın yerden açılıyor…"
                      : "Oturum kontrol ediliyor…");
  if (returning) loadManifestTopics().catch(function () {});
  window.__VM_STORAGE__.init()
    .then(handleUser)
    .catch(showError);
})();
