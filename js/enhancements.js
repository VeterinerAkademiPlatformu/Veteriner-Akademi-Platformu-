// Ek özellikler: Bugün görevleri, çalışma sayacı + baloncuk,
// sunumda tam ekran/dik + geri tuşu davranışı, menü yüklenme animasyonu.
(function () {
  "use strict";

  // ---------- Ortak stiller ----------
  var style = document.createElement("style");
  style.textContent = [
    ".vm-enh-card{background:var(--surface);border:1px solid var(--line);border-radius:20px;padding:16px;box-shadow:0 6px 24px rgba(0,0,0,.18)}",
    ".vm-enh-btn{display:inline-flex;align-items:center;gap:6px;border-radius:999px;border:1px solid var(--line);background:var(--cream);color:var(--primary-dark);font-weight:700;padding:8px 16px;cursor:pointer;transition:transform .12s,background .12s}",
    ".vm-enh-btn:active{transform:scale(.96)}",
    ".vm-enh-btn-primary{background:var(--accent);border-color:var(--accent);color:#2b1d05}",
    ".vm-enh-chip{border-radius:999px;border:1.5px solid var(--line);background:var(--cream);color:var(--primary-dark);font-weight:700;padding:7px 14px;cursor:pointer}",
    ".vm-enh-chip-on{background:var(--accent);border-color:var(--accent);color:#2b1d05}",
    ".vm-enh-input{width:100%;border:1.5px solid var(--line);border-radius:14px;background:var(--cream);color:var(--ink);padding:10px 14px;font:inherit}",
    ".vm-enh-check{width:26px;height:26px;flex-shrink:0;border-radius:8px;border:2px solid var(--accent);background:transparent;cursor:pointer;display:flex;align-items:center;justify-content:center;color:#2b1d05;font-weight:900;font-size:16px;line-height:1}",
    ".vm-enh-check-on{background:var(--accent)}",
    ".vm-enh-done{opacity:.55;text-decoration:line-through}",
    "#vm-loading{position:fixed;inset:0;z-index:9998;display:flex;align-items:center;justify-content:center;background:rgba(18,60,46,.28);backdrop-filter:blur(2px);opacity:0;pointer-events:none;transition:opacity .18s}",
    "#vm-loading.vm-show{opacity:1}",
    ".vm-spinner{width:44px;height:44px;border-radius:50%;border:5px solid rgba(255,248,234,.35);border-top-color:var(--accent);animation:vm-spin .8s linear infinite}",
    "@keyframes vm-spin{to{transform:rotate(360deg)}}",
    "#vm-timer-bubble{position:fixed;right:16px;bottom:calc(16px + env(safe-area-inset-bottom,0px));z-index:9997;display:none;align-items:center;gap:8px;background:var(--primary-dark);color:#fff8ea;border:2px solid var(--accent);border-radius:999px;padding:10px 18px;font-weight:800;font-size:17px;box-shadow:0 10px 30px rgba(0,0,0,.4);cursor:pointer;font-variant-numeric:tabular-nums}",
    "#vm-timer-bubble.vm-show{display:inline-flex}",
    "#vm-timer-bubble.vm-done{animation:vm-pulse 1s ease-in-out infinite;background:var(--accent);color:#2b1d05}",
    "@keyframes vm-pulse{0%,100%{transform:scale(1)}50%{transform:scale(1.08)}}",
    "[data-pres-slide-area] figure figcaption{font-size:15px!important;padding:12px 16px!important}"
  ].join("\n");
  document.head.appendChild(style);

  function elFactory(h) {
    return function (type, props) {
      var children = Array.prototype.slice.call(arguments, 2);
      var p = Object.assign({}, props || {});
      if (children.length === 1) p.children = children[0];
      else if (children.length > 1) p.children = children;
      return h(type, p);
    };
  }
  function todayKey() {
    var d = new Date();
    var m = String(d.getMonth() + 1).padStart(2, "0");
    var day = String(d.getDate()).padStart(2, "0");
    return d.getFullYear() + "-" + m + "-" + day;
  }
  function fmtTime(sec) {
    sec = Math.max(0, Math.ceil(sec));
    var m = Math.floor(sec / 60), s = sec % 60;
    return String(m).padStart(2, "0") + ":" + String(s).padStart(2, "0");
  }

  // ---------- Menü yüklenme animasyonu ----------
  var loadingEl = null, loadingTimer = null;
  function showLoading(ms) {
    if (!loadingEl) {
      loadingEl = document.createElement("div");
      loadingEl.id = "vm-loading";
      loadingEl.innerHTML = '<div style="display:flex;flex-direction:column;align-items:center;gap:14px">' +
        '<div class="vm-spinner"></div>' +
        '<div style="color:#fff8ea;font-weight:800;text-shadow:0 2px 8px rgba(0,0,0,.5)">Yükleniyor…</div></div>';
      document.body.appendChild(loadingEl);
    }
    loadingEl.classList.add("vm-show");
    clearTimeout(loadingTimer);
    loadingTimer = setTimeout(function () { loadingEl.classList.remove("vm-show"); }, ms || 650);
  }
  document.addEventListener("click", function (e) {
    var btn = e.target && e.target.closest ? e.target.closest("button") : null;
    if (!btn) return;
    if (btn.closest("[data-pres-slide-area]")) return;
    if (btn.closest("aside") || btn.closest("[data-nav-scroll]") || btn.closest("nav")) {
      showLoading(650);
    }
  }, true);

  // ---------- Sunum: tam ekran + dik + geri tuşu ----------
  var guardActive = false, guardNav = null, intentionalExit = false;
  function unlockOrientation() {
    try { if (screen.orientation && screen.orientation.unlock) screen.orientation.unlock(); } catch (e) {}
  }
  function lockPortrait() {
    var coarse = window.matchMedia && window.matchMedia("(pointer: coarse)").matches;
    var minSide = Math.min(
      (window.screen && screen.width) || window.innerWidth,
      (window.screen && screen.height) || window.innerHeight
    );
    if (!(window.innerWidth < 768 || (coarse && minSide <= 600))) return;
    try {
      var p = screen.orientation && screen.orientation.lock
        ? screen.orientation.lock("portrait") : null;
      if (p && p.catch) p.catch(function () {});
    } catch (e) {}
  }
  window.__VM_PRES_ENTER__ = function () {
    intentionalExit = false;
    if (document.fullscreenElement) { lockPortrait(); return; }
    var root = document.documentElement;
    var req = root.requestFullscreen
      ? root.requestFullscreen({ navigationUI: "hide" }).catch(function () {
          return root.requestFullscreen();
        })
      : Promise.reject(new Error("fullscreen yok"));
    req.then(function () { lockPortrait(); }).catch(function () {});
  };
  window.__VM_PRES_GUARD__ = function () {
    try {
      guardNav = history.state && typeof history.state.vmNav === "number" ? history.state.vmNav : null;
      history.pushState({ vmNav: guardNav, vmPresGuard: true }, "");
      guardActive = true;
    } catch (e) {}
  };
  window.__VM_PRES_EXIT__ = function () {
    intentionalExit = true;
    unlockOrientation();
    if (document.fullscreenElement && document.exitFullscreen) {
      document.exitFullscreen().catch(function () {});
    }
  };
  window.addEventListener("popstate", function (e) {
    if (!guardActive) return;
    if (e.state && e.state.vmPresGuard) return; // menüden sunuma dönüş, uygulama halletsin
    if (!e.state || e.state.vmNav !== guardNav) return;
    guardActive = false;
    e.stopImmediatePropagation();
    if (intentionalExit) {
      intentionalExit = false;
      setTimeout(function () { history.back(); }, 0);
      return;
    }
    if (document.fullscreenElement) {
      // Geri tuşu önce tam ekrandan çıkarır, sunum açık kalır.
      unlockOrientation();
      document.exitFullscreen().catch(function () {});
      return;
    }
    // Tam ekran zaten kapalıysa geri tuşu sunumdan çıkarır.
    setTimeout(function () { history.back(); }, 0);
  }, true);
  document.addEventListener("fullscreenchange", function () {
    if (!document.fullscreenElement) unlockOrientation();
  });

  // ---------- Çalışma sayacı (global durum + baloncuk) ----------
  var timer = {
    durationMin: 25, remainingSec: 25 * 60, running: false,
    topicId: null, topicTitle: "", completed: false,
    endAt: null, interval: null, onComplete: null,
    pendingComplete: false, listeners: []
  };
  function timerSave() {
    try {
      localStorage.setItem("vm-timer-v1", JSON.stringify({
        durationMin: timer.durationMin, remainingSec: timer.remainingSec,
        running: timer.running, endAt: timer.endAt,
        topicId: timer.topicId, topicTitle: timer.topicTitle,
        completed: timer.completed
      }));
    } catch (e) {}
  }
  function timerRestore() {
    try {
      var raw = localStorage.getItem("vm-timer-v1");
      if (!raw) return;
      var t = JSON.parse(raw);
      timer.durationMin = t.durationMin || 25;
      timer.remainingSec = t.remainingSec != null ? t.remainingSec : timer.durationMin * 60;
      timer.topicId = t.topicId || null;
      timer.topicTitle = t.topicTitle || "";
      timer.completed = !!t.completed;
      if (t.running && t.endAt) {
        var left = Math.round((t.endAt - Date.now()) / 1000);
        if (left > 0) {
          timer.remainingSec = left;
          timerStart(true);
        } else {
          timer.remainingSec = 0;
          timer.completed = true;
          timer.pendingComplete = true;
        }
      }
    } catch (e) {}
  }
  function timerNotify() {
    timer.listeners.slice().forEach(function (fn) { try { fn(); } catch (e) {} });
    updateBubble();
    timerSave();
  }
  function timerTick() {
    if (!timer.running) return;
    timer.remainingSec = Math.max(0, Math.round((timer.endAt - Date.now()) / 1000));
    if (timer.remainingSec <= 0) {
      timer.running = false;
      clearInterval(timer.interval);
      timer.completed = true;
      if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
      if (window.Notification && Notification.permission === "granted") {
        try { new Notification("Süre doldu 🎉", { body: (timer.topicTitle || "Konu") + " çalışman tamamlandı." }); } catch (e) {}
      }
      if (timer.onComplete && timer.topicId) timer.onComplete(timer.topicId);
      else timer.pendingComplete = true;
    }
    timerNotify();
  }
  function timerStart(resume) {
    if (timer.remainingSec <= 0) timer.remainingSec = timer.durationMin * 60;
    timer.completed = false;
    timer.running = true;
    timer.endAt = Date.now() + timer.remainingSec * 1000;
    clearInterval(timer.interval);
    timer.interval = setInterval(timerTick, 250);
    if (!resume) timerNotify();
  }
  function timerPause() {
    if (timer.running) {
      timer.remainingSec = Math.max(0, Math.round((timer.endAt - Date.now()) / 1000));
    }
    timer.running = false;
    clearInterval(timer.interval);
    timerNotify();
  }
  function timerReset() {
    timer.running = false;
    clearInterval(timer.interval);
    timer.remainingSec = timer.durationMin * 60;
    timer.completed = false;
    timer.pendingComplete = false;
    timerNotify();
  }
  function timerSetDuration(min) {
    timer.durationMin = Math.min(180, Math.max(1, Math.round(min) || 25));
    timer.running = false;
    clearInterval(timer.interval);
    timer.remainingSec = timer.durationMin * 60;
    timer.completed = false;
    timerNotify();
  }
  window.__VM_TIMER_SET__ = function (min) { timerSetDuration(min); };

  var bubbleEl = null;
  function updateBubble() {
    if (!bubbleEl) {
      if (!document.body) return;
      bubbleEl = document.createElement("button");
      bubbleEl.id = "vm-timer-bubble";
      bubbleEl.type = "button";
      bubbleEl.title = "Çalışma sayacına git";
      bubbleEl.addEventListener("click", function () {
        var btns = document.querySelectorAll("button");
        for (var i = 0; i < btns.length; i++) {
          if (btns[i].textContent && btns[i].textContent.indexOf("Çalışma Sayacı") >= 0) {
            btns[i].click();
            return;
          }
        }
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
      document.body.appendChild(bubbleEl);
    }
    var active = timer.running || timer.completed ||
      timer.remainingSec < timer.durationMin * 60;
    bubbleEl.classList.toggle("vm-show", !!active);
    bubbleEl.classList.toggle("vm-done", !!timer.completed);
    bubbleEl.textContent = timer.completed
      ? "🎉 Süre doldu"
      : (timer.running ? "⏳ " : "⏸ ") + fmtTime(timer.remainingSec);
  }
  timerRestore();
  if (document.body) updateBubble();
  else document.addEventListener("DOMContentLoaded", updateBubble);

  function TimerPage(props) {
    var React = props.React, el = elFactory(props.h);
    var force = React.useState(0);
    React.useEffect(function () {
      var fn = function () { force[1](function (x) { return x + 1; }); };
      timer.listeners.push(fn);
      return function () {
        timer.listeners = timer.listeners.filter(function (f) { return f !== fn; });
      };
    }, []);
    // Konu bilgisini global sayaca işle
    var topic = props.topics.find(function (t) { return t.id === props.topicId; }) || props.topics[0];
    if (topic) {
      timer.topicId = topic.id;
      timer.topicTitle = topic.title;
      timer.onComplete = props.onComplete;
      if (timer.pendingComplete && timer.completed) {
        timer.pendingComplete = false;
        props.onComplete(topic.id);
      }
    }
    var presets = [5, 10, 15, 25, 40, 50, 60];
    var pct = timer.durationMin > 0
      ? Math.round(100 * (1 - timer.remainingSec / (timer.durationMin * 60))) : 0;
    return el("div", { style: { display: "flex", flexDirection: "column", gap: 16 } },
      el("div", { className: "vm-enh-card", style: { textAlign: "center" } },
        el("div", { style: { fontWeight: 800, color: "var(--muted)", fontSize: 13, letterSpacing: ".04em" } },
          "ODAK SÜRESİ"),
        el("div", {
          style: {
            fontSize: "clamp(56px,14vw,92px)", fontWeight: 900, lineHeight: 1.1,
            color: "var(--primary-dark)", fontVariantNumeric: "tabular-nums"
          }
        }, fmtTime(timer.remainingSec)),
        el("div", {
          style: {
            height: 10, borderRadius: 999, background: "var(--surface-2)",
            overflow: "hidden", margin: "10px 0 16px"
          }
        }, el("div", {
          style: {
            height: "100%", width: pct + "%", background: "var(--accent)",
            borderRadius: 999, transition: "width .3s"
          }
        })),
        timer.completed
          ? el("p", { style: { fontWeight: 800, color: "var(--primary)", margin: "0 0 12px" } },
              "🎉 Süre doldu, çalışma konunun sayacına işlendi.")
          : null,
        el("div", { style: { display: "flex", gap: 10, justifyContent: "center", flexWrap: "wrap" } },
          timer.running
            ? el("button", { className: "vm-enh-btn vm-enh-btn-primary", onClick: timerPause }, "⏸ Duraklat")
            : el("button", { className: "vm-enh-btn vm-enh-btn-primary", onClick: function () { timerStart(false); } },
                timer.remainingSec < timer.durationMin * 60 && timer.remainingSec > 0 ? "▶ Devam et" : "▶ Başla"),
          el("button", { className: "vm-enh-btn", onClick: timerReset }, "↺ Sıfırla"),
          topic ? el("button", {
            className: "vm-enh-btn",
            onClick: function () { props.openTopic(topic.id); }
          }, "Konuyu aç") : null
        ),
        el("p", { style: { color: "var(--muted)", fontSize: 13, margin: "14px 0 0" } },
          "Sayaç başka sayfaya geçsen de köşedeki baloncukta çalışmaya devam eder.")
      ),
      el("div", { className: "vm-enh-card" },
        el("div", { style: { fontWeight: 800, color: "var(--primary-dark)", marginBottom: 10 } }, "Süre seç"),
        el("div", { style: { display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 14 } },
          presets.map(function (m) {
            return el("button", {
              key: m,
              className: "vm-enh-chip" + (timer.durationMin === m ? " vm-enh-chip-on" : ""),
              onClick: function () { timerSetDuration(m); }
            }, m + " dk");
          })
        ),
        el("label", { style: { display: "block", fontWeight: 700, color: "var(--primary-dark)", marginBottom: 6 } },
          "Kendi süren: " + timer.durationMin + " dakika"),
        el("input", {
          type: "range", min: 1, max: 120, value: timer.durationMin,
          style: { width: "100%", accentColor: "var(--accent)" },
          onChange: function (e) { timerSetDuration(Number(e.target.value)); }
        })
      ),
      el("div", { className: "vm-enh-card" },
        el("div", { style: { fontWeight: 800, color: "var(--primary-dark)", marginBottom: 10 } },
          "Hangi konuya işlensin?"),
        el("select", {
          className: "vm-enh-input",
          value: topic ? topic.id : "",
          onChange: function (e) { props.setTopic(e.target.value); }
        }, props.courses.map(function (c) {
          return el("optgroup", { key: c.course, label: c.course },
            c.topics.map(function (t) {
              return el("option", { key: t.id, value: t.id }, t.title);
            }));
        })),
        topic ? el("p", { style: { color: "var(--muted)", fontSize: 13, margin: "10px 0 0" } },
          "Bu konuyu şu ana kadar " + props.studiedCount(topic.id) + " defa çalıştın.") : null,
        (window.Notification && Notification.permission === "default")
          ? el("button", {
              className: "vm-enh-btn", style: { marginTop: 12 },
              onClick: function () { Notification.requestPermission(); }
            }, "🔔 Süre bitince bildir")
          : null
      )
    );
  }
  window.__VM_TIMER_RENDER__ = function (props) {
    return props.h(TimerPage, props);
  };

  // ---------- Bugün Ne Çalışayım? ----------
  var CATALOG = [
    { type: "quiz", label: "Quiz sorusu çöz", icon: "❓", unit: "soru", counts: [5, 10, 20], tool: "quiz" },
    { type: "vaka", label: "Vaka çöz", icon: "🩺", unit: "vaka", counts: [3, 5, 10], tool: "vaka" },
    { type: "bosluk", label: "Boşluk doldurma", icon: "✍️", unit: "konu", counts: [1, 2, 3], tool: "bosluk" },
    { type: "gorsel", label: "Görselden tanıma kartı", icon: "🖼️", unit: "kart", counts: [5, 10, 20], tool: "gorsel-kartlar" },
    { type: "konu", label: "Konu oku", icon: "📖", needsTopic: true },
    { type: "ozet", label: "Konu özeti çıkar", icon: "📝", needsTopic: true, tool: "ozet" },
    { type: "sure", label: "Odak süresi çalış", icon: "⏳", unit: "dakika", counts: [15, 25, 40, 60], tool: "sayac" },
    { type: "ozel", label: "Kendi görevim", icon: "⭐", custom: true }
  ];

  function TodayPage(props) {
    var React = props.React, el = elFactory(props.h);
    var date = todayKey();
    var kvKey = "bugun-gorevler-" + date;
    var tasksState = React.useState(null);
    var tasks = tasksState[0], setTasks = tasksState[1];
    var typeState = React.useState("quiz");
    var countState = React.useState(10);
    var topicState = React.useState(props.topics[0] ? props.topics[0].id : "");
    var customState = React.useState("");

    React.useEffect(function () {
      var alive = true;
      window.__VM_KV__.get(kvKey).then(function (v) {
        if (alive) setTasks(Array.isArray(v) ? v : []);
      }).catch(function () { if (alive) setTasks([]); });
      return function () { alive = false; };
    }, [kvKey]);

    function save(next) {
      setTasks(next);
      window.__VM_KV__.set(kvKey, next).catch(function () {});
    }
    var cat = CATALOG.find(function (c) { return c.type === typeState[0]; }) || CATALOG[0];

    function addTask() {
      var title, detail = "";
      var topic = props.topics.find(function (t) { return t.id === topicState[0]; });
      if (cat.custom) {
        title = customState[0].trim();
        if (!title) return;
      } else if (cat.needsTopic) {
        if (!topic) return;
        title = cat.label + ": " + topic.title;
        detail = topic.course;
      } else {
        title = countState[0] + " " + cat.unit + " · " + cat.label;
      }
      var task = {
        id: "g" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
        type: cat.type, title: title, detail: detail,
        tool: cat.tool || null,
        topicId: cat.needsTopic && topic ? topic.id : null,
        count: cat.counts ? countState[0] : null,
        done: false
      };
      save((tasks || []).concat([task]));
      customState[1]("");
    }
    function startTask(task) {
      if (task.type === "konu" && task.topicId) { props.openTopic(task.topicId); return; }
      if (task.type === "sure" && task.count) window.__VM_TIMER_SET__(task.count);
      if (task.tool) props.openTool(task.tool);
      else if (task.topicId) props.openTopic(task.topicId);
    }

    var list = tasks || [];
    var doneCount = list.filter(function (t) { return t.done; }).length;
    var sugg = props.suggestions || [];
    var suggDone = sugg.filter(function (s) { return props.doneKeys.indexOf(s.key) >= 0; }).length;
    var totalAll = list.length + sugg.length;
    var doneAll = doneCount + suggDone;
    var pct = totalAll ? Math.round(100 * doneAll / totalAll) : 0;

    return el("div", { style: { display: "flex", flexDirection: "column", gap: 16 } },
      el("div", { className: "vm-enh-card" },
        el("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 10, flexWrap: "wrap" } },
          el("strong", { style: { color: "var(--primary-dark)", fontSize: 17 } }, "Bugünün ilerlemesi"),
          el("span", { style: { color: "var(--muted)", fontWeight: 700 } },
            totalAll ? doneAll + "/" + totalAll + " tamamlandı" : "Henüz görev yok")
        ),
        el("div", {
          style: { height: 10, borderRadius: 999, background: "var(--surface-2)", overflow: "hidden", marginTop: 10 }
        }, el("div", {
          style: { height: "100%", width: pct + "%", background: "var(--accent)", borderRadius: 999, transition: "width .3s" }
        }))
      ),

      el("div", null,
        el("h3", { style: { color: "var(--primary-dark)", margin: "4px 0 10px", fontSize: 18 } }, "🎯 Bugünkü görevlerim"),
        tasks === null
          ? el("p", { style: { color: "var(--muted)" } }, "Görevler yükleniyor…")
          : list.length === 0
            ? el("p", { style: { color: "var(--muted)", margin: 0 } },
                "Henüz görev eklemedin. Aşağıdan kendine hedef seç, gün içinde işaretleyerek ilerle.")
            : el("div", { style: { display: "flex", flexDirection: "column", gap: 10 } },
                list.map(function (task) {
                  var c = CATALOG.find(function (x) { return x.type === task.type; });
                  return el("div", {
                    key: task.id, className: "vm-enh-card",
                    style: { display: "flex", gap: 12, alignItems: "flex-start", padding: 14 }
                  },
                    el("button", {
                      className: "vm-enh-check" + (task.done ? " vm-enh-check-on" : ""),
                      "aria-label": task.done ? "Yapılmadı işaretle" : "Yapıldı işaretle",
                      onClick: function () {
                        save(list.map(function (t) {
                          return t.id === task.id ? Object.assign({}, t, { done: !t.done }) : t;
                        }));
                      }
                    }, task.done ? "✓" : ""),
                    el("div", { style: { flex: 1, minWidth: 0 } },
                      el("div", {
                        className: task.done ? "vm-enh-done" : "",
                        style: { fontWeight: 800, color: "var(--primary-dark)" }
                      }, (c ? c.icon + " " : "") + task.title),
                      task.detail
                        ? el("div", { style: { color: "var(--muted)", fontSize: 13, marginTop: 2 } }, task.detail)
                        : null
                    ),
                    (task.tool || task.topicId)
                      ? el("button", {
                          className: "vm-enh-btn vm-enh-btn-primary",
                          onClick: function () { startTask(task); }
                        }, "Başla")
                      : null,
                    el("button", {
                      className: "vm-enh-btn", "aria-label": "Görevi sil",
                      style: { padding: "8px 12px" },
                      onClick: function () {
                        save(list.filter(function (t) { return t.id !== task.id; }));
                      }
                    }, "✕")
                  );
                })
              )
      ),

      el("div", { className: "vm-enh-card" },
        el("h3", { style: { color: "var(--primary-dark)", margin: "0 0 12px", fontSize: 18 } }, "➕ Görev ekle"),
        el("div", { style: { display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 14 } },
          CATALOG.map(function (c) {
            return el("button", {
              key: c.type,
              className: "vm-enh-chip" + (typeState[0] === c.type ? " vm-enh-chip-on" : ""),
              onClick: function () {
                typeState[1](c.type);
                if (c.counts) countState[1](c.counts[Math.min(1, c.counts.length - 1)]);
              }
            }, c.icon + " " + c.label);
          })
        ),
        cat.counts
          ? el("div", { style: { display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 14, alignItems: "center" } },
              el("span", { style: { fontWeight: 700, color: "var(--primary-dark)" } }, "Hedef:"),
              cat.counts.map(function (n) {
                return el("button", {
                  key: n,
                  className: "vm-enh-chip" + (countState[0] === n ? " vm-enh-chip-on" : ""),
                  onClick: function () { countState[1](n); }
                }, n + " " + cat.unit);
              })
            )
          : null,
        cat.needsTopic
          ? el("select", {
              className: "vm-enh-input", style: { marginBottom: 14 },
              value: topicState[0],
              onChange: function (e) { topicState[1](e.target.value); }
            }, props.courses.map(function (c) {
              return el("optgroup", { key: c.course, label: c.course },
                c.topics.map(function (t) {
                  return el("option", { key: t.id, value: t.id }, t.title);
                }));
            }))
          : null,
        cat.custom
          ? el("input", {
              className: "vm-enh-input", style: { marginBottom: 14 },
              placeholder: "örn. CIA slaytlarını tekrar et",
              value: customState[0],
              onChange: function (e) { customState[1](e.target.value); },
              onKeyDown: function (e) { if (e.key === "Enter") addTask(); }
            })
          : null,
        el("button", { className: "vm-enh-btn vm-enh-btn-primary", onClick: addTask }, "Görevi ekle")
      ),

      sugg.length
        ? el("div", null,
            el("h3", { style: { color: "var(--primary-dark)", margin: "4px 0 10px", fontSize: 18 } },
              "💡 Uygulamanın önerileri"),
            el("div", { style: { display: "flex", flexDirection: "column", gap: 10 } },
              sugg.map(function (s) {
                var done = props.doneKeys.indexOf(s.key) >= 0;
                return el("div", {
                  key: s.key, className: "vm-enh-card",
                  style: { display: "flex", gap: 12, alignItems: "flex-start", padding: 14 }
                },
                  el("button", {
                    className: "vm-enh-check" + (done ? " vm-enh-check-on" : ""),
                    "aria-label": done ? "Yapılmadı işaretle" : "Yapıldı işaretle",
                    onClick: function () { props.toggleDone(s.key); }
                  }, done ? "✓" : ""),
                  el("div", { style: { flex: 1, minWidth: 0 } },
                    el("div", {
                      className: done ? "vm-enh-done" : "",
                      style: { fontWeight: 800, color: "var(--primary-dark)" }
                    }, (s.icon ? s.icon + " " : "") + s.title),
                    s.detail
                      ? el("div", { style: { color: "var(--muted)", fontSize: 13, marginTop: 2 } }, s.detail)
                      : null
                  ),
                  el("button", {
                    className: "vm-enh-btn",
                    onClick: function () { s.go(); }
                  }, s.label || "Başla")
                );
              })
            )
          )
        : null
    );
  }
  window.__VM_TODAY_RENDER__ = function (props) {
    return props.h(TodayPage, props);
  };
})();
