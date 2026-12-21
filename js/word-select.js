// Kelime / ifade / cümle seçiminde açıklama sorma katmanı.
// - Kelimeye basınca baloncukta açıklama alanı çıkar:
//   yazarsan açıklamayla, "Açıklama yok" işaretliyse açıklamasız,
//   "Sonra yazarım" işaretliyse açıklama bekleyen olarak eklenir.
// - Kelimeye uzun basarsan ifade seçimi başlar; sürükle ya da
//   son kelimeye bas, ifade açıklama alanıyla not defterine gider.
// - Cümle seçiminde alt çubukta da aynı açıklama alanı çıkar.
// Durum, kelime/ifade kaydında context alanına "aciklama:yok|sonra|var"
// olarak yazılır; cümlede context navigasyonda kullanıldığı için
// durum KV'de saklanır. Açıklama bekleyen kartlar defterde rozet alır.
(function () {
  "use strict";
  if (window.__VM_WORD_SELECT__) return;
  window.__VM_WORD_SELECT__ = true;

  var baseFetch = window.fetch.bind(window);
  var pending = null; // {kind,text,userNote,status,at}
  var statusMap = null;
  var statusMapPromise = null;

  // ---------- stiller ----------
  var style = document.createElement("style");
  style.textContent = [
    ".vmws-panel{margin-top:10px;text-align:left}",
    ".vmws-label{display:block;font-size:12px;font-weight:800;letter-spacing:.04em;text-transform:uppercase;color:var(--primary-dark,#123c2e);margin:0 2px 6px}",
    ".vmws-textarea{width:100%;box-sizing:border-box;border:1.5px solid var(--line,#ddd2bd);border-radius:14px;background:var(--cream,#fff8ea);color:var(--ink,#2b2118);padding:10px 12px;font:inherit;font-size:16px;line-height:1.45;resize:vertical;min-height:58px;outline:none}",
    ".vmws-textarea:focus{border-color:var(--accent,#e8a13a)}",
    ".vmws-chips{display:flex;flex-wrap:wrap;gap:8px;margin-top:8px}",
    ".vmws-chip{border-radius:999px;border:1.5px solid var(--line,#ddd2bd);background:var(--cream,#fff8ea);color:var(--primary-dark,#123c2e);font-weight:700;font-size:14px;padding:7px 14px;cursor:pointer;font-family:inherit}",
    ".vmws-chip-on{background:var(--accent,#e8a13a);border-color:var(--accent,#e8a13a);color:#2b1d05}",
    ".vmws-chip-dim{opacity:.45}",
    ".vmws-msg{margin:4px 2px 0;font-size:14px;font-weight:600;color:var(--muted,#7a6a55);line-height:1.45}",
    ".vmws-save{margin-top:10px;width:100%;border:0;border-radius:999px;background:var(--primary,#1e5c46);color:#fff;font-weight:800;font-size:15px;padding:11px 18px;cursor:pointer;font-family:inherit}",
    ".vmws-save:disabled{opacity:.55}",
    "[data-popover]{width:min(330px,calc(100vw - 16px))!important}",
    ".vmr-sentence-bar .vmws-panel{flex:1 1 100%;margin-top:2px}",
    "[data-word-btn]{-webkit-touch-callout:none;-webkit-user-select:none;user-select:none;touch-action:manipulation}",
    "body.vmws-phrasing [data-word-btn]{touch-action:none}",
    ".vmws-sel{background:var(--accent,#e8a13a)!important;color:#2b1d05!important;border-radius:4px}",
    "#vmws-backdrop{position:fixed;inset:0;z-index:9998;background:rgba(18,30,24,.45);display:none}",
    "#vmws-sheet{position:fixed;left:0;right:0;bottom:0;z-index:9999;display:none;background:var(--surface,#fffdf7);border-top:2px solid var(--accent,#e8a13a);border-radius:24px 24px 0 0;padding:16px 16px calc(16px + env(safe-area-inset-bottom,0px));box-shadow:0 -18px 50px rgba(0,0,0,.35);max-height:86dvh;overflow-y:auto}",
    "#vmws-sheet.vmws-open,#vmws-backdrop.vmws-open{display:block}",
    ".vmws-sheet-inner{max-width:640px;margin:0 auto}",
    ".vmws-phrase-input{width:100%;box-sizing:border-box;border:1.5px solid var(--line,#ddd2bd);border-radius:14px;background:var(--cream,#fff8ea);color:var(--ink,#2b2118);padding:11px 13px;font:inherit;font-size:17px;font-weight:700;outline:none}",
    ".vmws-phrase-input:focus{border-color:var(--accent,#e8a13a)}",
    ".vmws-meta{margin:8px 2px 0;font-size:13px;font-weight:700;color:var(--primary,#1e5c46)}",
    ".vmws-actions{display:flex;gap:10px;margin-top:14px}",
    ".vmws-btn{flex:1;border-radius:999px;padding:13px 18px;font-weight:800;font-size:16px;cursor:pointer;font-family:inherit;border:1.5px solid var(--line,#ddd2bd);background:#fff;color:var(--primary-dark,#123c2e)}",
    ".vmws-btn-primary{flex:1.6;border:0;background:var(--primary,#1e5c46);color:#fff}",
    ".vmws-btn:disabled{opacity:.55}",
    "#vmws-hint{position:fixed;left:50%;width:max-content;transform:translateX(-50%);bottom:calc(18px + env(safe-area-inset-bottom,0px));z-index:9998;display:none;align-items:center;gap:12px;background:var(--primary-dark,#123c2e);color:#fff8ea;border:2px solid var(--accent,#e8a13a);border-radius:999px;padding:10px 10px 10px 18px;font-weight:800;box-shadow:0 10px 30px rgba(0,0,0,.4);max-width:calc(100vw - 24px)}",
    "#vmws-hint.vmws-open{display:flex}",
    "#vmws-hint button{border:0;border-radius:999px;background:var(--accent,#e8a13a);color:#2b1d05;font-weight:800;padding:7px 14px;cursor:pointer;font-family:inherit}",
    "#vmws-toast{position:fixed;left:50%;width:max-content;transform:translateX(-50%) translateY(16px);bottom:calc(22px + env(safe-area-inset-bottom,0px));z-index:10001;background:var(--primary-dark,#123c2e);color:#fff8ea;border-radius:999px;padding:12px 20px;font-weight:800;box-shadow:0 12px 34px rgba(0,0,0,.4);opacity:0;pointer-events:none;transition:opacity .18s,transform .18s;max-width:calc(100vw - 32px);text-align:center}",
    "#vmws-toast.vmws-open{opacity:1;transform:translateX(-50%) translateY(0)}",
    ".vmws-badge{display:inline-flex;margin:10px 14px 14px;border-radius:999px;background:var(--accent-soft,#f7e3c2);border:1.5px solid var(--accent,#e8a13a);color:#7a4d05;font-size:13px;font-weight:800;padding:5px 12px}"
  ].join("\n");
  document.head.appendChild(style);

  // ---------- yardımcılar ----------
  function all(sel, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(sel));
  }
  function norm(s) {
    return String(s || "").toLocaleLowerCase("tr-TR")
      .replace(/[^\p{L}\p{N}]+/gu, " ").replace(/\s+/g, " ").trim();
  }
  var toastEl = null, toastTimer = null;
  function toast(msg) {
    if (!toastEl) {
      toastEl = document.createElement("div");
      toastEl.id = "vmws-toast";
      toastEl.setAttribute("role", "status");
      document.body.appendChild(toastEl);
    }
    toastEl.textContent = msg;
    toastEl.classList.add("vmws-open");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toastEl.classList.remove("vmws-open");
    }, 2800);
  }
  function actionsFetch(action, args) {
    return baseFetch("actions", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action: action, args: args })
    }).then(function (r) { return r.json(); });
  }
  function listRecords() {
    return actionsFetch("records.list", { collection: "not_defteri" })
      .then(function (j) {
        if (!j || j.error) throw new Error((j && j.error) || "liste yok");
        return (j.data && j.data.records) || [];
      });
  }
  function statusFromContext(ctx) {
    if (typeof ctx === "string" && ctx.indexOf("aciklama:") === 0) {
      return ctx.slice("aciklama:".length);
    }
    return "";
  }
  function loadStatusMap() {
    if (statusMap) return Promise.resolve(statusMap);
    if (statusMapPromise) return statusMapPromise;
    if (!window.__VM_KV__) { statusMap = {}; return Promise.resolve(statusMap); }
    statusMapPromise = window.__VM_KV__.get("aciklama-durumu-v1")
      .then(function (v) {
        statusMap = (v && typeof v === "object" && !Array.isArray(v)) ? v : {};
        return statusMap;
      })
      .catch(function () { statusMap = {}; return statusMap; });
    return statusMapPromise;
  }
  function saveStatus(id, status) {
    if (!id) return;
    loadStatusMap().then(function (map) {
      if (status === "sonra") map[id] = "sonra";
      else delete map[id];
      if (window.__VM_KV__) {
        window.__VM_KV__.set("aciklama-durumu-v1", map).catch(function () {});
      }
    });
  }

  // ---------- açıklama paneli ----------
  function makePanel(placeholder) {
    var el = document.createElement("div");
    el.className = "vmws-panel";
    var label = document.createElement("span");
    label.className = "vmws-label";
    label.textContent = "Açıklaman";
    var ta = document.createElement("textarea");
    ta.className = "vmws-textarea";
    ta.rows = 2;
    ta.placeholder = placeholder ||
      "Kendi cümlelerinle yaz… (örn. apoptin = hücreyi öldüren protein)";
    ta.setAttribute("aria-label", "Açıklaman");
    var chips = document.createElement("div");
    chips.className = "vmws-chips";
    var mode = "yok";
    var chipBtns = {};
    [["yok", "Açıklama yok"], ["sonra", "Sonra yazarım"]].forEach(function (pair) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "vmws-chip";
      b.textContent = pair[1];
      b.setAttribute("aria-pressed", "false");
      b.addEventListener("click", function () {
        if (ta.value.trim()) {
          toast("Açıklama yazılıyken işaretlenemez; önce metni sil.");
          return;
        }
        mode = pair[0];
        refresh();
      });
      chipBtns[pair[0]] = b;
      chips.appendChild(b);
    });
    var msg = document.createElement("div");
    msg.className = "vmws-msg";
    msg.style.display = "none";
    var saveBtn = document.createElement("button");
    saveBtn.type = "button";
    saveBtn.className = "vmws-save";
    saveBtn.textContent = "Açıklamayı kaydet";
    saveBtn.style.display = "none";
    el.appendChild(label);
    el.appendChild(ta);
    el.appendChild(chips);
    el.appendChild(msg);
    el.appendChild(saveBtn);
    function refresh() {
      var has = !!ta.value.trim();
      Object.keys(chipBtns).forEach(function (k) {
        var on = !has && mode === k;
        chipBtns[k].classList.toggle("vmws-chip-on", on);
        chipBtns[k].classList.toggle("vmws-chip-dim", has);
        chipBtns[k].setAttribute("aria-pressed", on ? "true" : "false");
      });
    }
    ta.addEventListener("input", refresh);
    refresh();
    return {
      el: el,
      textarea: ta,
      saveBtn: saveBtn,
      get: function () {
        var note = ta.value.trim();
        return { userNote: note, status: note ? "var" : mode };
      },
      setValue: function (note, status) {
        ta.value = note || "";
        mode = status === "sonra" ? "sonra" : "yok";
        refresh();
      },
      reset: function () { ta.value = ""; mode = "yok"; refresh(); },
      setMessage: function (text) {
        msg.textContent = text || "";
        msg.style.display = text ? "" : "none";
      }
    };
  }

  // Klavye açılınca baloncuk/çubuk/sayfa klavyenin üstünde kalsın.
  function keyboardHeight() {
    var vv = window.visualViewport;
    if (!vv) return 0;
    return Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
  }
  function adjustForKeyboard() {
    var kb = keyboardHeight();
    var pop = document.querySelector("[data-popover]");
    if (pop && pop.dataset.vmwsKb === "1") {
      pop.style.bottom = (kb + 8) + "px";
      pop.style.maxHeight = Math.max(180,
        (window.visualViewport ? window.visualViewport.height : window.innerHeight) - 16) + "px";
    }
    var bar = document.querySelector(".vmr-sentence-bar");
    if (bar && bar.dataset.vmwsKb === "1") {
      bar.style.transform = kb ? "translateY(-" + kb + "px)" : "";
    }
    var sheet = document.getElementById("vmws-sheet");
    if (sheet && sheet.classList.contains("vmws-open")) {
      sheet.style.bottom = kb + "px";
    }
  }
  if (window.visualViewport) {
    window.visualViewport.addEventListener("resize", adjustForKeyboard);
    window.visualViewport.addEventListener("scroll", adjustForKeyboard);
  }
  // Baloncuk, açıklama yazarken klavye resize/scroll'uyla kapanmasın.
  // Bu dinleyiciler uygulamadan önce kayıtlı olduğu için önce çalışır.
  function typingInPopover() {
    var a = document.activeElement;
    return !!(a && a.classList && a.classList.contains("vmws-textarea") &&
      a.closest && a.closest("[data-popover]"));
  }
  window.addEventListener("resize", function (e) {
    if (typingInPopover()) e.stopImmediatePropagation();
  }, true);
  window.addEventListener("scroll", function (e) {
    if (typingInPopover()) e.stopImmediatePropagation();
  }, true);

  function bindPopoverKeyboard(pop, panel) {
    panel.textarea.addEventListener("focus", function () {
      if (pop.dataset.vmwsOrigStyle === undefined) {
        pop.dataset.vmwsOrigStyle = pop.getAttribute("style") || "";
      }
      pop.dataset.vmwsKb = "1";
      pop.style.position = "fixed";
      pop.style.left = "8px";
      pop.style.right = "8px";
      pop.style.top = "auto";
      pop.style.transform = "none";
      pop.style.width = "auto";
      adjustForKeyboard();
      setTimeout(adjustForKeyboard, 320);
    });
    panel.textarea.addEventListener("blur", function () {
      setTimeout(function () {
        if (!pop.isConnected) return;
        if (pop.contains(document.activeElement)) return;
        pop.dataset.vmwsKb = "";
        pop.setAttribute("style", pop.dataset.vmwsOrigStyle || "");
      }, 160);
    });
  }

  // ---------- fetch yakalama: açıklamayı kayda işle ----------
  window.fetch = function (input, init) {
    var url = typeof input === "string" ? input : (input && input.url) || "";
    var isActions = /(^|\/)actions(\?|$)/.test(url);
    if (!isActions || !init || !init.body) return baseFetch(input, init);
    var payload;
    try { payload = JSON.parse(init.body); } catch (e) {
      return baseFetch(input, init);
    }
    var action = payload.action || "";
    var args = payload.args || {};
    var sentenceStatus = null;
    if (action === "records.create" && args.collection === "not_defteri" &&
        pending && Date.now() - pending.at < 60000 && args.value &&
        args.value.kind === pending.kind &&
        norm(args.value.text) === norm(pending.text)) {
      args.value.userNote = pending.userNote;
      if (pending.kind === "word") {
        args.value.context = "aciklama:" + pending.status;
      } else if (pending.status === "sonra") {
        sentenceStatus = "sonra";
      }
      pending = null;
      init = Object.assign({}, init, { body: JSON.stringify(payload) });
    } else if (action === "records.replace" &&
        args.collection === "not_defteri" && args.value) {
      // Defterden not düzenlenince açıklama durumu da güncellensin.
      var st = statusFromContext(args.value.context);
      if (st) {
        args.value.context = "aciklama:" +
          (String(args.value.userNote || "").trim() ? "var" : "yok");
        init = Object.assign({}, init, { body: JSON.stringify(payload) });
      } else if (args.value.kind === "sentence" &&
          String(args.value.userNote || "").trim()) {
        saveStatus(args.id, "var");
      }
    }
    var result = baseFetch(input, init);
    if (sentenceStatus) {
      result = result.then(function (resp) {
        try {
          resp.clone().json().then(function (j) {
            if (j && j.data && j.data.id) saveStatus(j.data.id, sentenceStatus);
          }).catch(function () {});
        } catch (e) {}
        return resp;
      });
    }
    return result;
  };

  // ---------- kelime baloncuğu ----------
  function currentTopicTitle() {
    var h1 = document.querySelector("#konu-not h1");
    return h1 ? h1.textContent.trim() : "";
  }
  function enhancePopover() {
    var pop = document.querySelector("[data-popover]");
    if (!pop || pop.dataset.vmws) return;
    var title = pop.querySelector("p");
    if (!title) return;
    pop.dataset.vmws = "1";
    var word = title.textContent.trim();
    var btns = all("button", pop);
    var addBtn = null, alreadyBtn = null;
    btns.forEach(function (b) {
      var t = b.textContent || "";
      if (t.indexOf("Not defterine ekle") >= 0) addBtn = b;
      if (t.indexOf("Zaten not defterinde") >= 0) alreadyBtn = b;
    });
    var panel = makePanel();
    title.parentNode.insertBefore(panel.el, title.nextSibling);
    bindPopoverKeyboard(pop, panel);
    if (addBtn) {
      addBtn.addEventListener("click", function () {
        var v = panel.get();
        pending = { kind: "word", text: word, userNote: v.userNote,
          status: v.status, at: Date.now() };
      }, true);
      return;
    }
    if (alreadyBtn) {
      panel.textarea.disabled = true;
      panel.setMessage("Açıklaman yükleniyor…");
      listRecords().then(function (recs) {
        if (!pop.isConnected) return;
        var topicTitle = norm(currentTopicTitle());
        var matches = recs.filter(function (r) {
          return r.value && r.value.kind === "word" &&
            norm(r.value.text) === norm(word) &&
            !String(r.value.context || "").startsWith("gorsel:");
        });
        var rec = matches.filter(function (r) {
          return norm(r.value.topic) === topicTitle;
        })[0] || matches[0] || null;
        panel.textarea.disabled = false;
        if (!rec) {
          panel.setMessage("Açıklamanı not defterinden düzenleyebilirsin.");
          return;
        }
        panel.setMessage("");
        panel.setValue(rec.value.userNote || "",
          statusFromContext(rec.value.context));
        panel.saveBtn.style.display = "";
        panel.saveBtn.addEventListener("click", function () {
          var v = panel.get();
          var value = Object.assign({}, rec.value, {
            userNote: v.userNote,
            context: "aciklama:" + v.status
          });
          panel.saveBtn.disabled = true;
          panel.saveBtn.textContent = "Kaydediliyor…";
          actionsFetch("records.replace", {
            collection: "not_defteri", id: rec.id, value: value
          }).then(function (j) {
            if (!j || j.error) throw new Error((j && j.error) || "hata");
            rec.value = value;
            toast("Açıklama kaydedildi: " + word);
          }).catch(function () {
            toast("Açıklama kaydedilemedi. Tekrar dene.");
          }).then(function () {
            panel.saveBtn.disabled = false;
            panel.saveBtn.textContent = "Açıklamayı kaydet";
          });
        });
      }).catch(function () {
        if (!pop.isConnected) return;
        panel.textarea.disabled = false;
        panel.setMessage("Açıklamanı not defterinden düzenleyebilirsin.");
      });
    }
  }

  // ---------- cümle seçim çubuğu ----------
  function enhanceSentenceBar() {
    var bar = document.querySelector(".vmr-sentence-bar");
    if (!bar) {
      bar = all("div.fixed").filter(function (el) {
        var t = el.textContent || "";
        return t.indexOf("Bir cümleye bas") >= 0 ||
          t.indexOf("Cümleyi not defterine ekle") >= 0;
      })[0] || null;
    }
    if (!bar) return;
    var inner = bar.firstElementChild;
    if (!inner) return;
    var addBtn = all("button", bar).filter(function (b) {
      return (b.textContent || "").indexOf("Cümleyi not defterine ekle") >= 0;
    })[0] || null;
    var panel = bar._vmwsPanel || null;
    if (!addBtn) {
      if (panel) { panel.el.remove(); bar._vmwsPanel = null; }
      bar.dataset.vmwsSentence = "";
      return;
    }
    var p = inner.querySelector("p:not(.vmws-msg)");
    var sentence = p ? p.textContent.trim() : "";
    if (!panel) {
      panel = makePanel("Bu cümle için kendi notunu yaz…");
      bar._vmwsPanel = panel;
      inner.insertBefore(panel.el, inner.firstChild);
      panel.textarea.addEventListener("focus", function () {
        bar.dataset.vmwsKb = "1";
        adjustForKeyboard();
        setTimeout(adjustForKeyboard, 320);
      });
      panel.textarea.addEventListener("blur", function () {
        setTimeout(function () {
          bar.dataset.vmwsKb = "";
          bar.style.transform = "";
        }, 160);
      });
    }
    if (bar.dataset.vmwsSentence !== sentence) {
      bar.dataset.vmwsSentence = sentence;
      panel.reset();
    }
    if (!addBtn.dataset.vmws) {
      addBtn.dataset.vmws = "1";
      addBtn.addEventListener("click", function () {
        var v = panel.get();
        pending = { kind: "sentence", text: bar.dataset.vmwsSentence || "",
          userNote: v.userNote, status: v.status, at: Date.now() };
      }, true);
    }
  }

  // ---------- ifade seçimi (uzun bas) ----------
  var phrase = null; // {block,words,anchor,current,dragging,waiting,meta}
  var downInfo = null;
  var longTimer = null;
  var suppressClickUntil = 0;
  var sheet = null, backdrop = null, hint = null;
  var sheetEls = null;

  function blockOf(btn) {
    return btn.closest("li,p,h1,h2,figcaption,td,th") || btn.parentElement;
  }
  function metaOf(btn) {
    var article = document.getElementById("konu-not");
    var h1 = article ? article.querySelector("h1") : null;
    var topicTitle = h1 ? h1.textContent.trim() : "";
    var topics = window.__VM_TOPICS__ || [];
    var topic = topics.filter(function (t) {
      return norm(t.title) === norm(topicTitle);
    })[0] || null;
    var course = topic ? topic.course : "";
    if (!course && article) {
      var chip = article.querySelector(":scope > span");
      course = chip ? chip.textContent.trim() : "";
    }
    var sec = btn.closest('section[id^="konu-bolum-"]');
    var section = "Giriş", sectionIndex = -1;
    if (sec) {
      sectionIndex = parseInt(sec.id.replace("konu-bolum-", ""), 10);
      var h2 = sec.querySelector("h2");
      section = h2 ? h2.textContent.trim().replace(/^\d+\s*/, "") : "";
      if (topic && topic.sections && topic.sections[sectionIndex]) {
        section = topic.sections[sectionIndex][0];
      }
    } else if (btn.closest("h1")) {
      section = "Başlık";
    }
    return { course: course, topic: topic ? topic.title : topicTitle,
      section: section, sectionIndex: sectionIndex };
  }
  function paintPhrase() {
    if (!phrase) return;
    var lo = Math.min(phrase.anchor, phrase.current);
    var hi = Math.max(phrase.anchor, phrase.current);
    phrase.words.forEach(function (w, i) {
      w.classList.toggle("vmws-sel", i >= lo && i <= hi);
    });
  }
  function clearPhrase() {
    if (phrase) {
      phrase.words.forEach(function (w) { w.classList.remove("vmws-sel"); });
    }
    phrase = null;
    document.body.classList.remove("vmws-phrasing");
    if (hint) hint.classList.remove("vmws-open");
  }
  function phraseText() {
    var lo = Math.min(phrase.anchor, phrase.current);
    var hi = Math.max(phrase.anchor, phrase.current);
    return phrase.words.slice(lo, hi + 1).map(function (w) {
      return w.textContent.trim();
    }).join(" ").replace(/\s+/g, " ")
      .replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "").trim();
  }
  function ensureHint() {
    if (hint) return hint;
    hint = document.createElement("div");
    hint.id = "vmws-hint";
    var span = document.createElement("span");
    span.textContent = "İfadenin son kelimesine bas";
    var cancel = document.createElement("button");
    cancel.type = "button";
    cancel.textContent = "Vazgeç";
    cancel.addEventListener("click", clearPhrase);
    hint.appendChild(span);
    hint.appendChild(cancel);
    document.body.appendChild(hint);
    return hint;
  }
  function startPhrase(btn) {
    var block = blockOf(btn);
    var words = all("[data-word-btn]", block);
    var idx = words.indexOf(btn);
    if (idx < 0) return;
    phrase = { block: block, words: words, anchor: idx, current: idx,
      dragging: true, waiting: false, meta: metaOf(btn) };
    document.body.classList.add("vmws-phrasing");
    if (window.getSelection) window.getSelection().removeAllRanges();
    paintPhrase();
    if (navigator.vibrate) navigator.vibrate(15);
  }
  function finishPhrase() {
    if (!phrase) return;
    document.body.classList.remove("vmws-phrasing");
    if (Math.abs(phrase.current - phrase.anchor) >= 1) {
      openSheet(phraseText(), phrase.meta);
    } else {
      phrase.waiting = true;
      phrase.dragging = false;
      ensureHint().classList.add("vmws-open");
    }
  }
  function wordBtnFromEvent(e) {
    var t = e.target;
    if (!t || !t.closest) return null;
    var btn = t.closest("[data-word-btn]");
    if (!btn) return null;
    var article = document.getElementById("konu-not");
    if (!article || !article.contains(btn)) return null;
    if (document.body.classList.contains("vmr-selecting")) return null;
    if (document.body.classList.contains("vmr-reading-fs")) return null;
    return btn;
  }
  document.addEventListener("pointerdown", function (e) {
    if (sheet && sheet.classList.contains("vmws-open")) return;
    var btn = wordBtnFromEvent(e);
    if (!btn) return;
    if (phrase && phrase.waiting) {
      suppressClickUntil = Date.now() + 600;
      if (blockOf(btn) !== phrase.block) {
        toast("İfadeyi aynı madde içinde seç.");
        return;
      }
      var idx = phrase.words.indexOf(btn);
      if (idx < 0 || idx === phrase.anchor) { clearPhrase(); return; }
      phrase.current = idx;
      paintPhrase();
      finishPhrase();
      return;
    }
    downInfo = { btn: btn, x: e.clientX, y: e.clientY };
    clearTimeout(longTimer);
    longTimer = setTimeout(function () {
      if (downInfo && downInfo.btn === btn) {
        suppressClickUntil = Date.now() + 800;
        startPhrase(btn);
      }
    }, 380);
  }, true);
  document.addEventListener("pointermove", function (e) {
    if (phrase && phrase.dragging) {
      var el = document.elementFromPoint(e.clientX, e.clientY);
      var btn = el && el.closest ? el.closest("[data-word-btn]") : null;
      if (btn && blockOf(btn) === phrase.block) {
        var idx = phrase.words.indexOf(btn);
        if (idx >= 0 && idx !== phrase.current) {
          phrase.current = idx;
          paintPhrase();
        }
      }
      return;
    }
    if (downInfo) {
      var dx = e.clientX - downInfo.x, dy = e.clientY - downInfo.y;
      if (dx * dx + dy * dy > 144) {
        clearTimeout(longTimer);
        downInfo = null;
      }
    }
  }, true);
  function endPointer() {
    clearTimeout(longTimer);
    downInfo = null;
    if (phrase && phrase.dragging) {
      phrase.dragging = false;
      suppressClickUntil = Date.now() + 600;
      finishPhrase();
    }
  }
  document.addEventListener("pointerup", endPointer, true);
  document.addEventListener("pointercancel", function () {
    clearTimeout(longTimer);
    downInfo = null;
    if (phrase && phrase.dragging) {
      // Kaydırma devraldıysa seçim bekleme kipinde kalsın.
      phrase.dragging = false;
      finishPhrase();
    }
  }, true);
  document.addEventListener("click", function (e) {
    if (Date.now() < suppressClickUntil && wordBtnFromEvent(e)) {
      e.preventDefault();
      e.stopPropagation();
    }
  }, true);
  document.addEventListener("contextmenu", function (e) {
    if (wordBtnFromEvent(e)) e.preventDefault();
  }, true);
  document.addEventListener("selectstart", function (e) {
    if (wordBtnFromEvent(e)) e.preventDefault();
  }, true);
  document.addEventListener("touchmove", function (e) {
    if (phrase && phrase.dragging) e.preventDefault();
  }, { passive: false, capture: true });
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    if (sheet && sheet.classList.contains("vmws-open")) closeSheet();
    else if (phrase) clearPhrase();
  });

  // ---------- ifade sayfası ----------
  function ensureSheet() {
    if (sheet) return;
    backdrop = document.createElement("div");
    backdrop.id = "vmws-backdrop";
    backdrop.addEventListener("click", closeSheet);
    sheet = document.createElement("div");
    sheet.id = "vmws-sheet";
    sheet.setAttribute("role", "dialog");
    sheet.setAttribute("aria-label", "İfadeyi not defterine ekle");
    var inner = document.createElement("div");
    inner.className = "vmws-sheet-inner";
    var label = document.createElement("span");
    label.className = "vmws-label";
    label.textContent = "Seçilen ifade";
    var input = document.createElement("input");
    input.className = "vmws-phrase-input";
    input.type = "text";
    input.setAttribute("aria-label", "Seçilen ifade");
    var meta = document.createElement("p");
    meta.className = "vmws-meta";
    var panel = makePanel();
    var actions = document.createElement("div");
    actions.className = "vmws-actions";
    var cancel = document.createElement("button");
    cancel.type = "button";
    cancel.className = "vmws-btn";
    cancel.textContent = "Vazgeç";
    cancel.addEventListener("click", closeSheet);
    var add = document.createElement("button");
    add.type = "button";
    add.className = "vmws-btn vmws-btn-primary";
    add.textContent = "Not defterine ekle";
    add.addEventListener("click", addPhrase);
    actions.appendChild(cancel);
    actions.appendChild(add);
    inner.appendChild(label);
    inner.appendChild(input);
    inner.appendChild(meta);
    inner.appendChild(panel.el);
    inner.appendChild(actions);
    sheet.appendChild(inner);
    document.body.appendChild(backdrop);
    document.body.appendChild(sheet);
    sheetEls = { input: input, meta: meta, panel: panel, add: add, metaData: null };
  }
  function openSheet(text, meta) {
    ensureSheet();
    if (hint) hint.classList.remove("vmws-open");
    sheetEls.input.value = text;
    sheetEls.metaData = meta;
    sheetEls.meta.textContent = [meta.course, meta.topic,
      meta.sectionIndex >= 0 ? (meta.sectionIndex + 1) + ". " + meta.section
        : meta.section].filter(Boolean).join(" · ");
    sheetEls.panel.reset();
    sheetEls.add.disabled = false;
    sheetEls.add.textContent = "Not defterine ekle";
    backdrop.classList.add("vmws-open");
    sheet.classList.add("vmws-open");
    sheet.style.bottom = keyboardHeight() + "px";
  }
  function closeSheet() {
    if (!sheet) return;
    backdrop.classList.remove("vmws-open");
    sheet.classList.remove("vmws-open");
    sheet.style.bottom = "";
    clearPhrase();
  }
  function addPhrase() {
    var text = sheetEls.input.value.trim().replace(/\s+/g, " ");
    if (!text) { toast("İfade boş olamaz."); return; }
    var meta = sheetEls.metaData || {};
    var v = sheetEls.panel.get();
    sheetEls.add.disabled = true;
    sheetEls.add.textContent = "Ekleniyor…";
    listRecords().then(function (recs) {
      var dup = recs.some(function (r) {
        return r.value && r.value.kind === "word" &&
          norm(r.value.text) === norm(text) &&
          norm(r.value.course) === norm(meta.course) &&
          norm(r.value.topic) === norm(meta.topic) &&
          !String(r.value.context || "").startsWith("gorsel:");
      });
      if (dup) {
        toast("Zaten not defterinde: " + text);
        closeSheet();
        return null;
      }
      return actionsFetch("records.create", {
        collection: "not_defteri",
        value: {
          kind: "word", word: text, text: text,
          course: meta.course || "", topic: meta.topic || "",
          section: meta.section || "Giriş",
          sectionIndex: typeof meta.sectionIndex === "number"
            ? meta.sectionIndex : -1,
          context: "aciklama:" + v.status,
          sentence: "", userNote: v.userNote,
          reviewLevel: 0, nextReviewAt: ""
        },
        idempotency_key: "ifade-" + Date.now() + "-" +
          Math.random().toString(36).slice(2)
      });
    }).then(function (j) {
      if (!j) return;
      if (j.error) throw new Error(j.error);
      toast("Not defterine eklendi: " + text);
      closeSheet();
    }).catch(function () {
      toast("İfade eklenemedi. Tekrar dene.");
      sheetEls.add.disabled = false;
      sheetEls.add.textContent = "Not defterine ekle";
    });
  }

  // ---------- defterde "açıklama bekliyor" rozeti ----------
  var lastBadgeSig = "";
  function enhanceNotebook() {
    var cards = all('[id^="defter-"]');
    if (!cards.length) { lastBadgeSig = ""; return; }
    cards.forEach(function (card) {
      var badge = card.querySelector(".vmws-badge");
      if (badge && (card.textContent || "").indexOf("Notum") >= 0) {
        badge.remove();
      }
    });
    var sig = cards.map(function (c) { return c.id; }).join(",");
    if (sig === lastBadgeSig) return;
    lastBadgeSig = sig;
    Promise.all([listRecords(), loadStatusMap()]).then(function (res) {
      var byId = {};
      res[0].forEach(function (r) { byId[r.id] = r.value || {}; });
      var map = res[1] || {};
      cards.forEach(function (card) {
        if (!card.isConnected) return;
        var id = card.id.replace(/^defter-/, "");
        var value = byId[id];
        if (!value) return;
        var status = statusFromContext(value.context) || map[id] || "";
        var old = card.querySelector(".vmws-badge");
        if (status === "sonra" && !String(value.userNote || "").trim()) {
          if (!old) {
            var badge = document.createElement("span");
            badge.className = "vmws-badge";
            badge.textContent = "⏳ Açıklama bekliyor";
            card.appendChild(badge);
          }
        } else if (old) {
          old.remove();
        }
      });
    }).catch(function () { lastBadgeSig = ""; });
  }

  // ---------- ipucu metni + gözlemci ----------
  function enhanceHint() {
    all("#konu-not p").forEach(function (p) {
      if (p.dataset.vmwsHint) return;
      var t = p.textContent || "";
      if (t.indexOf("Bir kelimeye bas") >= 0 &&
          t.indexOf("uzun bas") < 0) {
        p.dataset.vmwsHint = "1";
        p.appendChild(document.createTextNode(
          " İfade seçmek için kelimeye uzun bas."));
      }
    });
  }
  var scheduled = false;
  function enhanceAll() {
    scheduled = false;
    try { enhancePopover(); } catch (e) {}
    try { enhanceSentenceBar(); } catch (e) {}
    try { enhanceNotebook(); } catch (e) {}
    try { enhanceHint(); } catch (e) {}
  }
  function schedule() {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(enhanceAll);
  }
  new MutationObserver(schedule).observe(document.documentElement, {
    childList: true, subtree: true
  });
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", schedule);
  } else {
    schedule();
  }
})();
