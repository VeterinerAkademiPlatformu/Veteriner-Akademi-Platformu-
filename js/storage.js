// Kayıt katmanı: giriş, yönetici onayı, Firestore kayıtları ve
// site içi Konu Ekle ile yayınlanan paylaşılan konular.
// Misafir / yerel mod yoktur; sadece onaylı hesaplar içeri girer.
(function () {
  var cfg = window.__VM_FIREBASE_CONFIG__ || {};
  var LS_KEYS = ["vm-ilerleme-v1", "vm-bugun-v1", "vm-tts-rate"];
  var fb = null; // {auth, db, user, mods}
  var authReady = null;

  // ---------- Firestore kayıtları (kullanıcının kendi verisi) ----------
  function sanitizeId(id) {
    return String(id).replace(/[^A-Za-z0-9_-]/g, "_").slice(0, 180) || ("r" + Date.now());
  }
  function userCol(collection) {
    var m = fb.mods;
    return m.collection(fb.db, "users", fb.user.uid, collection);
  }
  function docToRecord(d) {
    var data = d.data() || {};
    var value = null;
    try { value = JSON.parse(data.valueJson || "null"); } catch (e) {}
    return { id: d.id, value: value, created_at: data.created_at || "" };
  }
  var firestoreAdapter = {
    list: function (collection) {
      return fb.mods.getDocs(userCol(collection)).then(function (snap) {
        return snap.docs.map(docToRecord);
      });
    },
    create: function (collection, value, idem) {
      var m = fb.mods;
      var ref = idem ? m.doc(userCol(collection), sanitizeId(idem)) : m.doc(userCol(collection));
      return m.getDoc(ref).then(function (snap) {
        if (snap.exists()) return docToRecord(snap);
        var now = new Date().toISOString();
        return m.setDoc(ref, {
          valueJson: JSON.stringify(value), created_at: now, updated_at: now
        }).then(function () { return { id: ref.id, value: value, created_at: now }; });
      });
    },
    replace: function (collection, id, value) {
      var m = fb.mods;
      var ref = m.doc(userCol(collection), sanitizeId(id));
      return m.getDoc(ref).then(function (snap) {
        var created = snap.exists() ? (snap.data().created_at || new Date().toISOString())
                                    : new Date().toISOString();
        return m.setDoc(ref, {
          valueJson: JSON.stringify(value), created_at: created,
          updated_at: new Date().toISOString()
        }).then(function () { return { id: ref.id, value: value, created_at: created }; });
      });
    },
    remove: function (collection, id) {
      var m = fb.mods;
      return m.deleteDoc(m.doc(userCol(collection), sanitizeId(id))).then(function () { return {}; });
    },
    kvGet: function (key) {
      var m = fb.mods;
      var ref = m.doc(fb.db, "users", fb.user.uid, "kv", sanitizeId(key));
      return m.getDoc(ref).then(function (snap) {
        if (!snap.exists()) return null;
        try { return JSON.parse(snap.data().valueJson || "null"); } catch (e) { return null; }
      });
    },
    kvSet: function (key, value) {
      var m = fb.mods;
      var ref = m.doc(fb.db, "users", fb.user.uid, "kv", sanitizeId(key));
      return m.setDoc(ref, {
        valueJson: JSON.stringify(value), updated_at: new Date().toISOString()
      });
    }
  };

  // ---------- fetch yakalama (uygulamanın eski actions istekleri) ----------
  var nativeFetch = window.fetch.bind(window);
  window.fetch = function (input, init) {
    var url = typeof input === "string" ? input : (input && input.url) || "";
    var isActions = /(^|\/)actions(\?|$)/.test(url);
    if (!isActions || !init || !init.body) return nativeFetch(input, init);
    var payload;
    try { payload = JSON.parse(init.body); } catch (e) { return nativeFetch(input, init); }
    var action = payload.action || "";
    var args = payload.args || {};
    var run;
    if (action === "records.list") run = firestoreAdapter.list(args.collection);
    else if (action === "records.create") run = firestoreAdapter.create(args.collection, args.value, args.idempotency_key);
    else if (action === "records.replace") run = firestoreAdapter.replace(args.collection, args.id, args.value);
    else if (action === "records.delete") run = firestoreAdapter.remove(args.collection, args.id);
    else return nativeFetch(input, init);
    return run.then(function (data) {
      var body = action === "records.list" ? { data: { records: data } } : { data: data };
      return new Response(JSON.stringify(body), {
        status: 200, headers: { "content-type": "application/json" }
      });
    }).catch(function (err) {
      return new Response(JSON.stringify({ error: (err && err.message) || "Kayıt işlemi başarısız." }), {
        status: 500, headers: { "content-type": "application/json" }
      });
    });
  };

  // ---------- localStorage senkronu (ilerleme vb.) ----------
  var syncTimers = {};
  var nativeSetItem = localStorage.setItem.bind(localStorage);
  localStorage.setItem = function (key, value) {
    nativeSetItem(key, value);
    if (LS_KEYS.indexOf(key) < 0 || !fb || !fb.user) return;
    if (window.__VM_ACCESS__ && !window.__VM_ACCESS__.approved) return;
    clearTimeout(syncTimers[key]);
    syncTimers[key] = setTimeout(function () {
      var parsed;
      try { parsed = JSON.parse(value); } catch (e) { parsed = value; }
      firestoreAdapter.kvSet("ls:" + key, parsed).catch(function () {});
    }, 600);
  };

  function pullLocalStorageSync() {
    if (!fb || !fb.user) return Promise.resolve();
    return Promise.all(LS_KEYS.map(function (key) {
      return firestoreAdapter.kvGet("ls:" + key).then(function (remote) {
        if (remote !== null && remote !== undefined) {
          nativeSetItem(key, typeof remote === "string" ? remote : JSON.stringify(remote));
        } else {
          var local = localStorage.getItem(key);
          if (local) {
            var parsed;
            try { parsed = JSON.parse(local); } catch (e) { parsed = local; }
            return firestoreAdapter.kvSet("ls:" + key, parsed).catch(function () {});
          }
        }
      }).catch(function () {});
    }));
  }

  // ---------- Firebase başlatma / giriş ----------
  function init() {
    if (!cfg.apiKey || !cfg.projectId) {
      return Promise.reject(new Error("Firebase yapılandırması eksik (js/firebase-config.js)."));
    }
    if (authReady) return authReady;
    var base = "https://www.gstatic.com/firebasejs/10.12.5/";
    authReady = Promise.all([
      import(base + "firebase-app.js"),
      import(base + "firebase-auth.js"),
      import(base + "firebase-firestore.js")
    ]).then(function (mods) {
      var appMod = mods[0], authMod = mods[1], fsMod = mods[2];
      var app = appMod.initializeApp(cfg);
      var auth = authMod.getAuth(app);
      var db = fsMod.getFirestore(app);
      if (fsMod.enableIndexedDbPersistence) {
        fsMod.enableIndexedDbPersistence(db).catch(function () {});
      }
      fb = {
        auth: auth, db: db, user: null,
        mods: Object.assign({}, authMod, fsMod)
      };
      return authMod.getRedirectResult(auth).catch(function () { return null; }).then(function () {
        return new Promise(function (resolve) {
          var done = false;
          authMod.onAuthStateChanged(auth, function (user) {
            fb.user = user;
            if (!done) { done = true; resolve(user); }
          });
        });
      });
    });
    return authReady;
  }

  function signIn() {
    var m = fb.mods;
    var provider = new m.GoogleAuthProvider();
    provider.setCustomParameters({ prompt: "select_account" });
    return m.signInWithPopup(fb.auth, provider).then(function (cred) {
      fb.user = cred.user;
      return cred.user;
    }).catch(function (err) {
      if (err && (err.code === "auth/popup-blocked" || err.code === "auth/popup-closed-by-user" ||
                  err.code === "auth/cancelled-popup-request")) {
        return m.signInWithRedirect(fb.auth, provider).then(function () { return null; });
      }
      throw err;
    });
  }

  function signOut() {
    if (!fb) return Promise.resolve();
    return fb.mods.signOut(fb.auth);
  }

  // ---------- Yönetici onayı ----------
  function userInfo(user) {
    return {
      name: user.displayName || "",
      email: user.email || "",
      photoURL: user.photoURL || ""
    };
  }

  function checkAccess(user) {
    var m = fb.mods;
    function safeGet(ref) {
      return m.getDoc(ref).catch(function () { return null; });
    }
    // config/bootstrap okunamıyorsa kurallar güncellenmemiş demektir;
    // hatayı yukarı fırlat ki ekranda anlaşılır mesaj gösterilsin.
    return m.getDoc(m.doc(fb.db, "config", "bootstrap")).then(function (bootSnap) {
      return Promise.all([
        safeGet(m.doc(fb.db, "admins", user.uid)),
        safeGet(m.doc(fb.db, "approvedUsers", user.uid)),
        safeGet(m.doc(fb.db, "accessRequests", user.uid))
      ]).then(function (snaps) {
        var bootstrap = bootSnap.exists() ? bootSnap.data() : null;
        var needsSetup = !bootstrap;
        var isAdmin = !!((bootstrap && bootstrap.adminUid === user.uid) ||
          (snaps[0] && snaps[0].exists()));
        var approved = isAdmin || !!(snaps[1] && snaps[1].exists());
        var request = snaps[2] && snaps[2].exists() ? snaps[2].data() : null;
        var access = {
          user: user,
          needsSetup: needsSetup,
          isAdmin: isAdmin,
          approved: approved,
          status: approved ? "approved"
            : needsSetup ? "setup"
            : (request && request.status === "rejected") ? "rejected"
            : "pending"
        };
        // Eski kurulumda bootstrap'a yazılmış yönetici adı/e-postası
        // varsa yönetici girişinde temizle (kimse görmesin).
        if (isAdmin && bootstrap && (bootstrap.adminName || bootstrap.adminEmail) &&
            m.updateDoc && m.deleteField) {
          m.updateDoc(m.doc(fb.db, "config", "bootstrap"), {
            adminName: m.deleteField(), adminEmail: m.deleteField()
          }).catch(function () {});
        }
        if (approved || needsSetup || access.status === "rejected") return access;
        // Onaysız kullanıcı: onay isteğini otomatik oluştur/güncelle.
        var now = new Date().toISOString();
        var data = Object.assign(userInfo(user), {
          status: "pending",
          createdAt: (request && request.createdAt) || now,
          updatedAt: now
        });
        return m.setDoc(m.doc(fb.db, "accessRequests", user.uid), data)
          .then(function () { return access; })
          .catch(function () { return access; });
      });
    });
  }

  function setupAdmin(user) {
    var m = fb.mods;
    var now = new Date().toISOString();
    var info = userInfo(user);
    // config/bootstrap giriş yapan herkesçe okunabildiği için buraya
    // yöneticinin adı/e-postası yazılmaz, sadece uid durur.
    return m.setDoc(m.doc(fb.db, "config", "bootstrap"), {
      adminUid: user.uid, createdAt: now
    }).then(function () {
      return m.setDoc(m.doc(fb.db, "admins", user.uid),
        Object.assign({}, info, { createdAt: now }));
    }).then(function () {
      return m.setDoc(m.doc(fb.db, "approvedUsers", user.uid),
        Object.assign({}, info, { approvedAt: now, approvedBy: user.uid }));
    }).then(function () {
      return m.deleteDoc(m.doc(fb.db, "accessRequests", user.uid)).catch(function () {});
    });
  }

  function listAccessRequests() {
    var m = fb.mods;
    return m.getDocs(m.collection(fb.db, "accessRequests")).then(function (snap) {
      return snap.docs.map(function (d) {
        return Object.assign({ uid: d.id }, d.data());
      }).filter(function (r) { return r.status === "pending"; })
        .sort(function (a, b) {
          var ao = typeof a.order === "number" ? a.order : 1000;
          var bo = typeof b.order === "number" ? b.order : 1000;
          if (ao !== bo) return ao - bo;
          return String(a.createdAt || "").localeCompare(String(b.createdAt || ""));
        });
    });
  }

  function listApprovedUsers() {
    var m = fb.mods;
    return m.getDocs(m.collection(fb.db, "approvedUsers")).then(function (snap) {
      return snap.docs.map(function (d) {
        return Object.assign({ uid: d.id }, d.data());
      }).sort(function (a, b) {
        return String(a.name || a.email || "").localeCompare(
          String(b.name || b.email || ""), "tr");
      });
    });
  }

  function approveRequest(req) {
    var m = fb.mods;
    var now = new Date().toISOString();
    return m.setDoc(m.doc(fb.db, "approvedUsers", req.uid), {
      name: req.name || "", email: req.email || "", photoURL: req.photoURL || "",
      approvedAt: now, approvedBy: fb.user ? fb.user.uid : ""
    }).then(function () {
      return m.deleteDoc(m.doc(fb.db, "accessRequests", req.uid));
    });
  }

  function rejectRequest(req) {
    var m = fb.mods;
    return m.setDoc(m.doc(fb.db, "accessRequests", req.uid), {
      status: "rejected", rejectedAt: new Date().toISOString()
    }, { merge: true });
  }

  // ---------- Paylaşılan konular (Konu Ekle) ----------
  function hashString(str) {
    var h = 5381;
    for (var i = 0; i < str.length; i++) {
      h = ((h << 5) + h + str.charCodeAt(i)) >>> 0;
    }
    return h.toString(36);
  }

  function compressDataUrl(dataUrl) {
    if (dataUrl.length <= 650000) return Promise.resolve(dataUrl);
    if (/^data:image\/svg/i.test(dataUrl)) {
      return Promise.reject(new Error("Bir SVG görsel çok büyük; küçültüp tekrar dene."));
    }
    return new Promise(function (resolve, reject) {
      var img = new Image();
      img.onload = function () {
        function render(max, quality) {
          var scale = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
          var canvas = document.createElement("canvas");
          canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
          canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
          var ctx = canvas.getContext("2d");
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          return canvas.toDataURL("image/jpeg", quality);
        }
        var out = render(1400, 0.78);
        if (out.length > 650000) out = render(1000, 0.62);
        if (out.length > 900000) {
          reject(new Error("Bir görsel sıkıştırılsa bile çok büyük kaldı."));
        } else resolve(out);
      };
      img.onerror = function () { reject(new Error("Bir görsel okunamadı.")); };
      img.src = dataUrl;
    });
  }

  function saveSharedTopic(topic) {
    var m = fb.mods;
    var clone = JSON.parse(JSON.stringify(topic));
    var jobs = [];
    var n = 0;
    Object.keys(clone.images || {}).forEach(function (heading) {
      (clone.images[heading] || []).forEach(function (im) {
        if (!im || typeof im.src !== "string" || im.src.indexOf("data:") !== 0) return;
        n++;
        var imageId = sanitizeId(clone.id) + "__" + n + "__" + hashString(im.src);
        jobs.push({ id: imageId, dataUrl: im.src });
        im.src = "firestore-image:" + imageId;
      });
    });
    var chain = Promise.resolve();
    jobs.forEach(function (job) {
      chain = chain.then(function () {
        return compressDataUrl(job.dataUrl).then(function (dataUrl) {
          return m.setDoc(m.doc(fb.db, "sharedTopicImages", job.id), {
            topicId: clone.id, dataUrl: dataUrl,
            updatedAt: new Date().toISOString()
          });
        });
      });
    });
    return chain.then(function () {
      var topicJson = JSON.stringify(clone);
      if (topicJson.length > 900000) {
        throw new Error("Konu metni çok büyük (" + Math.round(topicJson.length / 1024) +
          " KB). Bölümleri sadeleştirip tekrar dene.");
      }
      var ref = m.doc(fb.db, "sharedTopics", sanitizeId(clone.id));
      return m.getDoc(ref).then(function (snap) {
        var now = new Date().toISOString();
        return m.setDoc(ref, {
          topicJson: topicJson,
          course: clone.course || "",
          title: clone.title || "",
          order: typeof clone.order === "number" ? clone.order : null,
          createdAt: snap.exists() ? (snap.data().createdAt || now) : now,
          updatedAt: now,
          createdBy: fb.user ? fb.user.uid : ""
        });
      });
    }).then(function () { return clone; });
  }

  function loadSharedTopics() {
    var m = fb.mods;
    return m.getDocs(m.collection(fb.db, "sharedTopics")).then(function (snap) {
      var docs = snap.docs.map(function (d) { return d.data(); })
        .sort(function (a, b) {
          return String(a.createdAt || "").localeCompare(String(b.createdAt || ""));
        });
      var topics = [];
      var imageIds = [];
      docs.forEach(function (data) {
        var topic = null;
        try { topic = JSON.parse(data.topicJson || "null"); } catch (e) {}
        if (!topic || !topic.id) return;
        topics.push(topic);
        Object.keys(topic.images || {}).forEach(function (heading) {
          (topic.images[heading] || []).forEach(function (im) {
            if (im && typeof im.src === "string" &&
                im.src.indexOf("firestore-image:") === 0) {
              imageIds.push(im.src.slice("firestore-image:".length));
            }
          });
        });
      });
      if (!imageIds.length) return topics;
      return Promise.all(imageIds.map(function (id) {
        return m.getDoc(m.doc(fb.db, "sharedTopicImages", id))
          .then(function (s) { return [id, s.exists() ? s.data().dataUrl : null]; })
          .catch(function () { return [id, null]; });
      })).then(function (pairs) {
        var byId = {};
        pairs.forEach(function (p) { byId[p[0]] = p[1]; });
        topics.forEach(function (topic) {
          Object.keys(topic.images || {}).forEach(function (heading) {
            (topic.images[heading] || []).forEach(function (im) {
              if (im && typeof im.src === "string" &&
                  im.src.indexOf("firestore-image:") === 0) {
                im.src = byId[im.src.slice("firestore-image:".length)] || "assets/icon.svg";
              }
            });
          });
        });
        return topics;
      });
    });
  }

  function listSharedTopics() {
    var m = fb.mods;
    return m.getDocs(m.collection(fb.db, "sharedTopics")).then(function (snap) {
      return snap.docs.map(function (d) {
        var data = d.data();
        return {
          id: d.id, title: data.title || d.id, course: data.course || "",
          createdAt: data.createdAt || ""
        };
      }).sort(function (a, b) {
        return String(a.createdAt).localeCompare(String(b.createdAt));
      });
    });
  }

  function deleteSharedTopic(topicId) {
    var m = fb.mods;
    var q = m.query(m.collection(fb.db, "sharedTopicImages"),
      m.where("topicId", "==", topicId));
    return m.getDocs(q).then(function (snap) {
      return Promise.all(snap.docs.map(function (d) { return m.deleteDoc(d.ref); }));
    }).then(function () {
      return m.deleteDoc(m.doc(fb.db, "sharedTopics", sanitizeId(topicId)));
    });
  }

  // GitHub token: sadece giriş yapan yöneticinin kendi özel alanında saklanır.
  // Firestore kuralları users/{uid}/... alanını yalnızca o kullanıcıya açar.
  function githubTokenRef() {
    var m = fb.mods;
    return m.doc(fb.db, "users", fb.user.uid, "private", "githubToken");
  }
  function saveGithubToken(token) {
    var m = fb.mods;
    return m.setDoc(githubTokenRef(), {
      token: String(token || "").trim(),
      updatedAt: new Date().toISOString()
    }).then(function () { return true; });
  }
  function loadGithubToken() {
    var m = fb.mods;
    return m.getDoc(githubTokenRef()).then(function (snap) {
      if (!snap.exists()) return "";
      return String((snap.data() || {}).token || "").trim();
    });
  }
  function deleteGithubToken() {
    var m = fb.mods;
    return m.deleteDoc(githubTokenRef()).then(function () { return true; });
  }

  window.__VM_STORAGE__ = {
    localMode: false,
    init: init,
    signIn: signIn,
    signOut: signOut,
    pullLocalStorageSync: pullLocalStorageSync,
    checkAccess: checkAccess,
    setupAdmin: setupAdmin,
    listAccessRequests: listAccessRequests,
    listApprovedUsers: listApprovedUsers,
    approveRequest: approveRequest,
    rejectRequest: rejectRequest,
    saveSharedTopic: saveSharedTopic,
    loadSharedTopics: loadSharedTopics,
    listSharedTopics: listSharedTopics,
    deleteSharedTopic: deleteSharedTopic,
    saveGithubToken: saveGithubToken,
    loadGithubToken: loadGithubToken,
    deleteGithubToken: deleteGithubToken,
    user: function () { return fb ? fb.user : null; }
  };
  window.__VM_KV__ = {
    get: function (key) { return firestoreAdapter.kvGet(key); },
    set: function (key, value) { return firestoreAdapter.kvSet(key, value); }
  };
})();
