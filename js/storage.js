// Kayıt katmanı: uygulamanın eski "actions" isteklerini yakalayıp
// Firestore'a (giriş yapılmışsa) ya da localStorage'a (yerel mod) yazar.
(function () {
  var params = new URLSearchParams(location.search);
  var cfg = window.__VM_FIREBASE_CONFIG__ || {};
  var localMode = params.get("local") === "1" || !cfg.apiKey || !cfg.projectId;
  var LS_KEYS = ["vm-ilerleme-v1", "vm-bugun-v1", "vm-tts-rate"];
  var fb = null; // {auth, db, user, mods}
  var authReady = null;

  function lsGet(key, fallback) {
    try { var v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; }
    catch (e) { return fallback; }
  }
  function lsSet(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) {}
  }

  // ---------- Yerel mod kayıtları ----------
  function localRecords() { return lsGet("vm-records-v1", {}); }
  function saveLocalRecords(r) { lsSet("vm-records-v1", r); }
  function publicRecord(r) { return { id: r.id, value: r.value, created_at: r.created_at }; }

  var localAdapter = {
    list: function (collection) {
      return Promise.resolve((localRecords()[collection] || []).map(publicRecord));
    },
    create: function (collection, value, idem) {
      var all = localRecords(); var arr = all[collection] || (all[collection] = []);
      if (idem) {
        var found = arr.find(function (r) { return r._idem === idem; });
        if (found) return Promise.resolve(publicRecord(found));
      }
      var rec = {
        id: "r" + Date.now().toString(36) + Math.random().toString(36).slice(2, 9),
        value: value, created_at: new Date().toISOString(), _idem: idem || null
      };
      arr.push(rec); saveLocalRecords(all);
      return Promise.resolve(publicRecord(rec));
    },
    replace: function (collection, id, value) {
      var all = localRecords(); var arr = all[collection] || (all[collection] = []);
      var rec = arr.find(function (r) { return r.id === id; });
      if (rec) { rec.value = value; }
      else { rec = { id: id, value: value, created_at: new Date().toISOString(), _idem: null }; arr.push(rec); }
      saveLocalRecords(all);
      return Promise.resolve(publicRecord(rec));
    },
    remove: function (collection, id) {
      var all = localRecords();
      all[collection] = (all[collection] || []).filter(function (r) { return r.id !== id; });
      saveLocalRecords(all);
      return Promise.resolve({});
    },
    kvGet: function (key) {
      var kv = lsGet("vm-kv-v1", {});
      return Promise.resolve(key in kv ? kv[key] : null);
    },
    kvSet: function (key, value) {
      var kv = lsGet("vm-kv-v1", {}); kv[key] = value; lsSet("vm-kv-v1", kv);
      return Promise.resolve();
    }
  };

  // ---------- Firestore kayıtları ----------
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

  function adapter() { return localMode ? localAdapter : firestoreAdapter; }

  // ---------- fetch yakalama ----------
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
    if (action === "records.list") run = adapter().list(args.collection);
    else if (action === "records.create") run = adapter().create(args.collection, args.value, args.idempotency_key);
    else if (action === "records.replace") run = adapter().replace(args.collection, args.id, args.value);
    else if (action === "records.delete") run = adapter().remove(args.collection, args.id);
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
    if (localMode || LS_KEYS.indexOf(key) < 0 || !fb || !fb.user) return;
    clearTimeout(syncTimers[key]);
    syncTimers[key] = setTimeout(function () {
      var parsed;
      try { parsed = JSON.parse(value); } catch (e) { parsed = value; }
      firestoreAdapter.kvSet("ls:" + key, parsed).catch(function () {});
    }, 600);
  };

  function pullLocalStorageSync() {
    if (localMode) return Promise.resolve();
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
    if (localMode) {
      return Promise.resolve({ local: true, displayName: "Yerel mod", email: "" });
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
    if (localMode) return Promise.resolve({ local: true, displayName: "Yerel mod" });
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
    if (localMode || !fb) return Promise.resolve();
    return fb.mods.signOut(fb.auth);
  }

  window.__VM_STORAGE__ = {
    localMode: localMode,
    init: init,
    signIn: signIn,
    signOut: signOut,
    pullLocalStorageSync: pullLocalStorageSync,
    user: function () { return fb ? fb.user : null; }
  };
  window.__VM_KV__ = {
    get: function (key) { return adapter().kvGet(key); },
    set: function (key, value) { return adapter().kvSet(key, value); }
  };
})();
