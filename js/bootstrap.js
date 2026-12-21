// Başlatıcı: giriş -> senkron -> konuları yükle -> uygulamayı aç.
(function () {
  "use strict";
  var topics = [];
  window.__VM_REGISTER_TOPIC__ = function (t) { topics.push(t); };

  var bootEl = document.getElementById("vm-boot");
  var statusEl = document.getElementById("vm-boot-status");
  var loginBtn = document.getElementById("vm-login-btn");
  var errorEl = document.getElementById("vm-boot-error");
  var localLink = document.getElementById("vm-local-link");

  function setStatus(text) { if (statusEl) statusEl.textContent = text; }
  function showError(err) {
    console.error(err);
    if (errorEl) {
      errorEl.style.display = "block";
      errorEl.textContent = "Bir sorun oluştu: " + ((err && err.message) || err) +
        " Sayfayı yenilemeyi dene.";
    }
    setStatus("");
    if (loginBtn) loginBtn.style.display = "none";
  }

  function loadScript(src) {
    return new Promise(function (resolve, reject) {
      var s = document.createElement("script");
      s.src = src;
      s.async = false;
      s.onload = resolve;
      s.onerror = function () { reject(new Error(src + " yüklenemedi")); };
      document.head.appendChild(s);
    });
  }

  function loadCustomTopics() {
    if (!window.__VM_KV__) return Promise.resolve();
    return window.__VM_KV__.get("ozel-konular-index").then(function (index) {
      if (!Array.isArray(index) || !index.length) return null;
      return Promise.all(index.map(function (id) {
        return window.__VM_KV__.get("ozel-konu-" + id).catch(function () { return null; });
      })).then(function (custom) {
        custom.forEach(function (t) {
          if (t && t.id && t.title && t.course) topics.push(t);
        });
      });
    }).catch(function () {});
  }

  function buildGlobals() {
    var seen = {};
    topics = topics.filter(function (t) {
      if (!t || !t.id || seen[t.id]) return false;
      seen[t.id] = true;
      return true;
    });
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

  function showUserChip(user) {
    var chip = document.createElement("div");
    chip.id = "vm-user-chip";
    chip.style.cssText = "position:fixed;left:12px;bottom:calc(12px + env(safe-area-inset-bottom,0px));" +
      "z-index:9996;display:flex;align-items:center;gap:8px;background:rgba(18,60,46,.92);color:#fff8ea;" +
      "border:1px solid rgba(232,161,58,.6);border-radius:999px;padding:6px 8px 6px 14px;" +
      "font-size:13px;font-weight:700;box-shadow:0 8px 24px rgba(0,0,0,.35);max-width:70vw";
    var name = document.createElement("span");
    name.style.cssText = "overflow:hidden;text-overflow:ellipsis;white-space:nowrap";
    name.textContent = user.local ? "Yerel mod" : (user.displayName || user.email || "Hesabım");
    chip.appendChild(name);
    if (!user.local) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.textContent = "Çıkış";
      btn.style.cssText = "background:#e8a13a;color:#2b1d05;border:0;border-radius:999px;" +
        "padding:5px 12px;font-weight:800;cursor:pointer;font:inherit";
      btn.addEventListener("click", function () {
        window.__VM_STORAGE__.signOut().then(function () { location.reload(); });
      });
      chip.appendChild(btn);
    }
    document.body.appendChild(chip);
  }

  function startApp(user) {
    setStatus("Konular yükleniyor…");
    if (loginBtn) loginBtn.style.display = "none";
    if (localLink) localLink.style.display = "none";
    return window.__VM_STORAGE__.pullLocalStorageSync()
      .then(function () {
        return fetch("topics/manifest.json").then(function (r) {
          if (!r.ok) throw new Error("topics/manifest.json bulunamadı");
          return r.json();
        });
      })
      .then(function (manifest) {
        return Promise.all(manifest.map(loadScript));
      })
      .then(loadCustomTopics)
      .then(function () {
        if (!topics.length) throw new Error("Hiç konu yüklenemedi");
        buildGlobals();
        setStatus("Uygulama açılıyor…");
        return import("./app.js");
      })
      .then(function () {
        if (bootEl) bootEl.style.display = "none";
        showUserChip(user);
      });
  }

  setStatus(window.__VM_STORAGE__.localMode ? "Yerel modda açılıyor…" : "Oturum kontrol ediliyor…");
  window.__VM_STORAGE__.init().then(function (user) {
    if (user) return startApp(user);
    setStatus("İlerlemenin hesabında saklanması için giriş yap.");
    if (loginBtn) {
      loginBtn.style.display = "inline-flex";
      loginBtn.addEventListener("click", function () {
        loginBtn.disabled = true;
        setStatus("Google giriş penceresi açılıyor…");
        window.__VM_STORAGE__.signIn().then(function (u) {
          if (u) return startApp(u);
          setStatus("Yönlendiriliyorsun…");
        }).catch(function (err) {
          loginBtn.disabled = false;
          showError(err);
          if (loginBtn) loginBtn.style.display = "inline-flex";
        });
      });
    }
    if (localLink) localLink.style.display = "block";
  }).catch(showError);
})();
