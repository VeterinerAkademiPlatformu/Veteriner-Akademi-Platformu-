// Sol menüde Yardım altında yönetim + hesap bölümü
// (Konu Ekle, Dosya Yükle, onaylar, kullanıcılar, çıkış) ve
// site içi Konu Ekle paneli.
// Konu Ekle: hazır JS dosyası seçilir; ders, konu, bölümler, görseller,
// özetler, quiz ve vakalar otomatik işlenip yayınlanır. Yayınla denince
// konu JS'i GitHub repo'suna otomatik commit edilir; bot görselleri ve
// manifest'i düzenler. GitHub token Firebase'de yöneticinin özel alanında
// saklanır. Konu ayrıca anında görünmesi için Firestore'a da
// kaydedilir ve onaylı bütün kullanıcılara görünür.
(function () {
  "use strict";

  var style = document.createElement("style");
  style.textContent = [
    /* Sabit değil: Yardım bölümünün altında, menüyle birlikte kayar. */
    "#vm-menu-footer{position:static;width:auto;box-sizing:border-box;" +
      "margin:22px 0 0;padding:16px 0 calc(6px + env(safe-area-inset-bottom,0px));" +
      "background:transparent;border-top:1px solid var(--line)}",
    ".vm-mf-head{margin:0 2px 10px;font-size:13px;font-weight:800;" +
      "letter-spacing:.06em;text-transform:uppercase;color:var(--primary)}",
    ".vm-mf-btn{display:flex;width:100%;align-items:center;justify-content:flex-start;gap:12px;" +
      "border-radius:18px;padding:13px 15px;font-weight:800;cursor:pointer;font:inherit;" +
      "margin-bottom:9px;text-align:left;transition:transform .12s}",
    ".vm-mf-btn:active{transform:scale(.97)}",
    ".vm-mf-ico{font-size:18px;line-height:1;flex-shrink:0}",
    ".vm-mf-grow{flex:1;min-width:0}",
    ".vm-mf-chev{font-size:18px;line-height:1;opacity:.55;flex-shrink:0}",
    "#vm-mf-add,#vm-mf-upload{background:var(--accent);border:1.5px solid #c9821e;color:#2b1d05}",
    "#vm-mf-approvals,#vm-mf-users{background:#fff;border:1.5px solid var(--line);color:var(--primary-dark)}",
    ".vm-user-avatar{width:38px;height:38px;border-radius:999px;object-fit:cover;flex-shrink:0}",
    ".vm-user-initial{display:flex;align-items:center;justify-content:center;background:var(--primary);color:#fff8ea;font-weight:800;font-size:16px}",
    "#vm-us-search{width:100%;box-sizing:border-box;border:1.5px solid var(--line);border-radius:999px;background:var(--cream);color:var(--ink);padding:11px 16px;font:inherit;font-size:16px;outline:none;margin-bottom:14px}",
    ".vm-mf-badge{background:#b43c28;color:#fff;border-radius:999px;padding:1px 9px;font-size:13px}",
    "#vm-mf-user{display:flex;align-items:center;gap:10px;margin-top:14px;" +
      "padding:14px 2px 2px;border-top:1px solid var(--line)}",
    "#vm-mf-initial{width:34px;height:34px;border-radius:999px;background:var(--primary);" +
      "color:#fff8ea;display:flex;align-items:center;justify-content:center;" +
      "font-weight:900;font-size:15px;flex-shrink:0}",
    "#vm-mf-name{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;" +
      "font-weight:800;color:var(--primary-dark);font-size:14px}",
    "#vm-mf-signout{background:var(--primary-dark);color:#fff8ea;border:0;border-radius:999px;" +
      "padding:6px 14px;font-weight:800;cursor:pointer;font:inherit;font-size:13px}",
    ".vm-panel-overlay{position:fixed;inset:0;z-index:9999;display:none;background:rgba(10,30,22,.55);" +
      "backdrop-filter:blur(3px);overflow-y:auto;padding:18px 12px calc(28px + env(safe-area-inset-bottom,0px))}",
    ".vm-panel-overlay.vm-open{display:block}",
    ".vm-panel-card{max-width:720px;margin:0 auto;background:var(--surface);color:var(--ink);" +
      "border:1px solid var(--line);border-radius:24px;padding:22px;box-shadow:0 24px 60px rgba(0,0,0,.45)}",
    ".vm-panel-card h2{margin:0;color:var(--primary-dark);font-size:24px}",
    ".vm-panel-sub{color:var(--muted);margin:6px 0 18px;line-height:1.55}",
    ".vm-panel-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px}",
    ".vm-panel-close{border:0;background:var(--surface-2);color:var(--ink);border-radius:999px;" +
      "width:38px;height:38px;font-size:17px;font-weight:900;cursor:pointer;flex-shrink:0}",
    "#vm-tp-drop{display:block;border:2px dashed var(--accent);border-radius:20px;background:var(--cream);" +
      "padding:30px 18px;text-align:center;cursor:pointer;line-height:1.55}",
    "#vm-tp-drop.vm-drag{background:var(--accent-soft)}",
    "#vm-tp-drop strong{color:var(--primary-dark);font-size:17px}",
    ".vm-tp-preview{margin-top:16px;border:1.5px solid var(--line);border-radius:18px;" +
      "background:var(--cream);padding:16px;line-height:1.55}",
    ".vm-tp-chips{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}",
    ".vm-tp-chip{background:var(--accent-soft);color:var(--primary-dark);border-radius:999px;" +
      "padding:4px 12px;font-weight:800;font-size:13px}",
    ".vm-tp-warn{color:#9a3b1e;font-weight:700;margin-top:8px}",
    ".vm-panel-btn{display:inline-flex;align-items:center;gap:6px;border-radius:999px;" +
      "border:1px solid var(--line);background:var(--cream);color:var(--primary-dark);" +
      "font-weight:800;padding:10px 20px;cursor:pointer;font:inherit}",
    ".vm-panel-btn:active{transform:scale(.96)}",
    ".vm-panel-btn:disabled{opacity:.5;cursor:default}",
    ".vm-panel-btn-primary{background:var(--accent);border-color:var(--accent);color:#2b1d05}",
    ".vm-panel-btn-danger{color:#9a3b1e}",
    ".vm-panel-actions{display:flex;gap:10px;flex-wrap:wrap;margin-top:18px}",
    ".vm-panel-msg{display:none;margin-top:16px;border-radius:16px;padding:13px 16px;line-height:1.55;font-weight:600}",
    ".vm-panel-msg-ok{display:block;background:rgba(30,92,70,.14);border:1px solid var(--primary);color:var(--primary-dark)}",
    ".vm-panel-msg-err{display:block;background:rgba(180,60,40,.12);border:1px solid #b43c28;color:#9a3b1e}",
    ".vm-panel-list{margin-top:20px}",
    ".vm-panel-list h3{color:var(--primary-dark);margin:0 0 10px}",
    ".vm-panel-item{display:flex;align-items:center;gap:10px;border:1px solid var(--line);" +
      "border-radius:16px;background:var(--cream);padding:11px 14px;margin-bottom:8px}",
    ".vm-panel-item-main{flex:1;min-width:0;line-height:1.4}",
    ".vm-panel-item-main small{color:var(--muted);display:block;overflow:hidden;" +
      "text-overflow:ellipsis;white-space:nowrap}",
    ".vm-gh-box{border:1.5px solid var(--line);border-radius:18px;background:var(--cream);" +
      "padding:14px 16px;margin-bottom:16px;line-height:1.5}",
    ".vm-gh-box p{margin:6px 0;color:var(--muted);font-size:14px}",
    ".vm-gh-box small{color:var(--muted);display:block;margin-top:8px;line-height:1.45}",
    ".vm-gh-row{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}",
    ".vm-gh-row input{flex:1;min-width:220px;border:1.5px solid var(--line);border-radius:999px;" +
      "padding:10px 16px;font:inherit;background:var(--surface);color:var(--ink)}",
    "#vm-gh-status{font-weight:800;font-size:13px}",
    ".vm-gh-ok{color:var(--primary)}",
    ".vm-gh-no{color:#9a3b1e}",
    ".vm-up-drop{display:block;border:2px dashed var(--accent);" +
      "border-radius:20px;background:var(--cream);padding:26px 18px;" +
      "text-align:center;cursor:pointer;line-height:1.55}",
    ".vm-up-drop strong{color:var(--primary-dark);font-size:17px}",
    ".vm-up-row{display:flex;gap:8px;align-items:center;flex-wrap:wrap;" +
      "border:1.5px solid var(--line);border-radius:14px;" +
      "background:var(--cream);padding:9px 11px;margin-top:8px}",
    ".vm-up-path{flex:1 1 150px;min-width:0;border:0;background:transparent;" +
      "color:var(--ink);font:inherit;font-weight:700;font-size:14px;" +
      "outline:none}",
    ".vm-up-size{color:var(--muted);font-size:12.5px;font-weight:700;" +
      "white-space:nowrap}",
    ".vm-up-status{font-size:13px;font-weight:800;flex:1 1 100%;" +
      "overflow-wrap:anywhere}",
    ".vm-up-remove{border:0;background:transparent;color:var(--muted);" +
      "font-size:16px;font-weight:900;cursor:pointer;padding:2px 4px}"
  ].join("\n");
  document.head.appendChild(style);

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }
  function slugify(s) {
    var map = { "ç": "c", "ğ": "g", "ı": "i", "ö": "o", "ş": "s", "ü": "u",
      "Ç": "c", "Ğ": "g", "İ": "i", "Ö": "o", "Ş": "s", "Ü": "u" };
    return String(s || "").replace(/[çğışöüÇĞİÖŞÜ]/g, function (c) { return map[c] || c; })
      .toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "konu";
  }
  function firstSentence(text, max) {
    max = max || 220;
    var clean = String(text || "").replace(/\s+/g, " ").trim();
    var m = clean.match(/^.*?[.!?](\s|$)/);
    var s = (m ? m[0] : clean).trim();
    return s.length > max ? s.slice(0, max - 1).trim() + "…" : s;
  }
  function headingKeywords(heading) {
    return String(heading || "").split(/[^A-Za-zÇĞİÖŞÜçğıöşü0-9]+/)
      .filter(function (w) { return w.length > 3; })
      .map(function (w) { return w.toLocaleLowerCase("tr"); }).slice(0, 6);
  }

  // ---------- Konu dosyasını okuma / normalleştirme ----------
  function extractRegisterArgs(code) {
    var out = [];
    var marker = "__VM_REGISTER_TOPIC__";
    var i = 0;
    while (true) {
      var at = code.indexOf(marker, i);
      if (at < 0) break;
      var open = code.indexOf("(", at + marker.length);
      if (open < 0) break;
      var depth = 0, inStr = null, escaped = false, end = -1;
      for (var j = open; j < code.length; j++) {
        var c = code[j];
        if (inStr) {
          if (escaped) escaped = false;
          else if (c === "\\") escaped = true;
          else if (c === inStr) inStr = null;
        } else if (c === '"' || c === "'" || c === "`") inStr = c;
        else if (c === "(" || c === "[" || c === "{") depth++;
        else if (c === ")" || c === "]" || c === "}") {
          depth--;
          if (depth === 0) { end = j; break; }
        }
      }
      if (end < 0) break;
      var inner = code.slice(open + 1, end).trim();
      try { out.push(JSON.parse(inner)); } catch (e) { return null; }
      i = end + 1;
    }
    return out.length ? out : null;
  }

  function parseTopicCode(code, filename) {
    var trimmed = String(code || "").trim();
    if (/\.json$/i.test(filename || "") || trimmed[0] === "{" || trimmed[0] === "[") {
      try {
        var data = JSON.parse(trimmed);
        if (Array.isArray(data)) return data;
        if (data && Array.isArray(data.topics)) return data.topics;
        if (data) return [data];
      } catch (e) { /* JS olarak dene */ }
    }
    var extracted = extractRegisterArgs(trimmed);
    if (extracted) return extracted;
    // Son çare: dosyayı yalıtılmış sahte window ile çalıştır.
    var captured = [];
    var fakeWindow = {
      __VM_REGISTER_TOPIC__: function (t) { captured.push(t); }
    };
    var moduleObj = { exports: {} };
    var transformed = trimmed
      .replace(/export\s+default\s+/, "module.exports = ")
      .replace(/^\s*export\s+(?=(const|let|var|function)\s)/gm, "");
    var fn = new Function("window", "module", "exports", "console", transformed);
    fn(fakeWindow, moduleObj, moduleObj.exports, console);
    if (captured.length) return captured;
    if (fakeWindow.__VM_TOPIC__) return [fakeWindow.__VM_TOPIC__];
    var exp = moduleObj.exports;
    if (Array.isArray(exp)) return exp;
    if (exp && (exp.title || exp.sections || exp.baslik)) return [exp];
    throw new Error("Dosyada konu bulunamadı. Dosyanın konu JS'i olduğundan emin ol.");
  }

  function normalizeSections(raw, title) {
    var list = Array.isArray(raw) ? raw : [];
    var sections = [];
    list.forEach(function (sec) {
      var heading, summary, text, kw;
      if (Array.isArray(sec)) {
        heading = sec[0]; summary = sec[1]; text = sec[2]; kw = sec[3];
      } else if (sec && typeof sec === "object") {
        heading = sec.heading || sec.title || sec.baslik || sec["başlık"];
        summary = sec.summary || sec.ozet || sec["özet"];
        text = sec.text || sec.metin || sec.body || sec.icerik || sec["içerik"];
        kw = sec.keywords || sec.anahtarKelimeler;
      } else if (typeof sec === "string") {
        heading = title; text = sec;
      }
      heading = String(heading || "").trim();
      text = String(text || "").trim();
      if (!heading && !text) return;
      if (!heading) heading = title;
      if (!text) text = String(summary || "").trim();
      summary = String(summary || "").trim() || firstSentence(text);
      kw = (Array.isArray(kw) ? kw : String(kw || "").split(","))
        .map(function (k) { return String(k).trim(); }).filter(Boolean);
      if (!kw.length) kw = headingKeywords(heading);
      sections.push([heading, summary, text, kw]);
    });
    return sections;
  }

  function normalizeImages(raw) {
    var images = {};
    function add(heading, item) {
      if (!heading || !item) return;
      var im = typeof item === "string" ? { src: item } : item;
      var src = im.src || im.url || im.path || im.dosya;
      if (!src) return;
      if (!images[heading]) images[heading] = [];
      images[heading].push({
        id: im.id || ("img-" + headingKeywords(heading).join("-") + "-" + images[heading].length),
        src: String(src),
        crop: im.crop || null,
        caption: String(im.caption || im.altYazi || im["altyazı"] || heading)
      });
    }
    if (Array.isArray(raw)) {
      raw.forEach(function (item) {
        if (item && typeof item === "object") {
          add(item.heading || item.section || item.bolum || item["bölüm"], item);
        }
      });
    } else if (raw && typeof raw === "object") {
      Object.keys(raw).forEach(function (heading) {
        var v = raw[heading];
        if (Array.isArray(v)) v.forEach(function (item) { add(heading, item); });
        else add(heading, v);
      });
    }
    return images;
  }

  function normalizeQuestions(raw, topicId) {
    if (!Array.isArray(raw)) return [];
    return raw.filter(function (q) {
      return q && q.question && Array.isArray(q.options) && q.options.length >= 2;
    }).map(function (q, i) {
      var out = {
        topicId: topicId,
        question: String(q.question),
        options: q.options.map(String),
        answer: typeof q.answer === "number" ? q.answer : 0,
        explanation: String(q.explanation || ""),
        sectionIndex: typeof q.sectionIndex === "number" ? q.sectionIndex : 0
      };
      if (q.scenario) out.scenario = String(q.scenario);
      return out;
    });
  }

  function autoQuiz(topic) {
    var secs = topic.sections.filter(function (s) { return s[1]; });
    if (secs.length < 3) return [];
    return topic.sections.map(function (sec, i) {
      var correct = firstSentence(sec[1], 160);
      var others = [];
      for (var k = 1; others.length < 3 && k <= topic.sections.length; k++) {
        var cand = firstSentence(topic.sections[(i + k) % topic.sections.length][1], 160);
        if (cand && cand !== correct && others.indexOf(cand) < 0) others.push(cand);
      }
      if (others.length < 2) return null;
      var pos = i % (others.length + 1);
      var options = others.slice();
      options.splice(pos, 0, correct);
      return {
        topicId: topic.id,
        question: "“" + sec[0] + "” bölümünde anlatılan ana fikir hangisidir?",
        options: options,
        answer: pos,
        explanation: sec[1],
        sectionIndex: i
      };
    }).filter(Boolean);
  }

  function normalizeTopic(raw) {
    if (!raw || typeof raw !== "object") throw new Error("Konu verisi okunamadı.");
    var title = String(raw.title || raw.baslik || raw["başlık"] || raw.konu || "").trim();
    var course = String(raw.course || raw.ders || raw.courseName || "").trim();
    if (!title) throw new Error("Konu başlığı bulunamadı.");
    if (!course) throw new Error("“" + title + "” için ders adı bulunamadı.");
    var sections = normalizeSections(
      raw.sections || raw.bolumler || raw["bölümler"], title);
    if (!sections.length) throw new Error("“" + title + "” içinde bölüm bulunamadı.");
    var id = String(raw.id || slugify(title)).trim();
    var keywords = (Array.isArray(raw.keywords || raw.anahtarKelimeler)
      ? (raw.keywords || raw.anahtarKelimeler)
      : String(raw.keywords || "").split(","))
      .map(function (k) { return String(k).trim(); }).filter(Boolean);
    if (!keywords.length) {
      sections.forEach(function (sec) { keywords = keywords.concat(sec[3]); });
    }
    var sectionKeywords = {};
    sections.forEach(function (sec) {
      if (sec[3].length) sectionKeywords[sec[0]] = sec[3];
    });
    var topic = {
      id: id,
      order: (typeof raw.order === "number" ? raw.order
        : typeof raw.sira === "number" ? raw.sira
        : typeof raw["sıra"] === "number" ? raw["sıra"] : null),
      course: course,
      title: title,
      author: String(raw.author || raw.yazar || ""),
      authorSub: String(raw.authorSub || ""),
      intro: String(raw.intro || raw.ozet || raw["özet"] || raw.summary || "").trim() ||
        firstSentence(sections[0][1] || sections[0][2]),
      source: String(raw.source || raw.kaynak || ""),
      sections: sections,
      images: normalizeImages(raw.images || raw.gorseller || raw["görseller"]),
      callouts: raw.callouts && typeof raw.callouts === "object" ? raw.callouts : {},
      keywords: keywords,
      sectionKeywords: sectionKeywords,
      cases: normalizeQuestions(raw.cases || raw.vakalar, id),
      quiz: normalizeQuestions(raw.quiz || raw.sorular || raw.questions, id)
    };
    topic._autoQuiz = false;
    if (!topic.quiz.length) {
      topic.quiz = autoQuiz(topic);
      topic._autoQuiz = topic.quiz.length > 0;
    }
    return topic;
  }

  function countImages(topic) {
    return Object.keys(topic.images).reduce(function (n, h) {
      return n + topic.images[h].length;
    }, 0);
  }

  // ---------- Konu Ekle paneli ----------
  var overlay = null;
  var parsedTopics = [];
  var lastSource = { code: "", name: "" };

  // ---------- GitHub otomatik commit ----------
  var GH_OWNER = "VeterinerAkademiPlatformu";
  var GH_REPO = "Veteriner-Akademi-Platformu-";
  var GH_TOKEN_KEY = "vm-github-token";
  var GH_BRANCH_KEY = "vm-github-branch";

  var ghTokenMemory = "";
  var ghTokenRevision = 0;
  var ghWriteVerified = false;
  function ghToken() {
    if (ghTokenMemory) return ghTokenMemory;
    try { return (localStorage.getItem(GH_TOKEN_KEY) || "").trim(); }
    catch (e) { return ""; }
  }
  function setGhToken(token, writeVerified) {
    ghTokenMemory = String(token || "").trim();
    ghTokenRevision += 1;
    ghWriteVerified = !!writeVerified;
    try {
      if (ghTokenMemory) localStorage.setItem(GH_TOKEN_KEY, ghTokenMemory);
      else localStorage.removeItem(GH_TOKEN_KEY);
    } catch (e) {}
    updateGhStatus();
    return ghTokenMemory;
  }
  function syncGithubToken() {
    var storage = window.__VM_STORAGE__;
    if (!storage || !storage.loadGithubToken) {
      updateGhStatus();
      return Promise.resolve(ghToken());
    }
    var revisionAtStart = ghTokenRevision;
    return storage.loadGithubToken().then(function (token) {
      if (revisionAtStart !== ghTokenRevision) return ghToken();
      if (token) return setGhToken(token);
      var local = ghToken();
      if (local && storage.saveGithubToken) {
        return storage.saveGithubToken(local).then(function () {
          updateGhStatus();
          return local;
        });
      }
      updateGhStatus();
      return "";
    }).catch(function () {
      updateGhStatus();
      return ghToken();
    });
  }
  function updateGhStatus() {
    if (!overlay) return;
    var el = overlay.querySelector("#vm-gh-status");
    if (!el) return;
    if (ghToken()) {
      el.textContent = ghWriteVerified
        ? "● bağlı · yazma izni doğrulandı"
        : "● bağlı · izin test edilmedi";
      el.className = "vm-gh-ok";
    } else {
      el.textContent = "● bağlı değil";
      el.className = "vm-gh-no";
    }
  }
  function utf8Base64(str) {
    var bytes = new TextEncoder().encode(str);
    var bin = "";
    var chunk = 0x8000;
    for (var i = 0; i < bytes.length; i += chunk) {
      bin += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
    }
    return btoa(bin);
  }
  function ghFetch(path, options, tokenOverride) {
    options = options || {};
    options.headers = Object.assign({
      "Authorization": "Bearer " + (tokenOverride || ghToken()),
      "Accept": "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28"
    }, options.headers || {});
    return fetch("https://api.github.com" + path, options).then(function (r) {
      return r.text().then(function (text) {
        var data = null;
        try { data = text ? JSON.parse(text) : null; } catch (e) {}
        if (!r.ok) {
          var err = new Error((data && data.message) || ("GitHub hatası: " + r.status));
          err.status = r.status;
          err.data = data;
          try {
            err.acceptedPermissions =
              r.headers.get("x-accepted-github-permissions") || "";
          } catch (e) { err.acceptedPermissions = ""; }
          throw err;
        }
        return data;
      });
    });
  }
  function testGithubToken(token) {
    return ghFetch("/repos/" + GH_OWNER + "/" + GH_REPO, {}, token)
      .then(function (repo) {
        var branch = (repo && repo.default_branch) || "main";
        var probePath = "/repos/" + GH_OWNER + "/" + GH_REPO +
          "/contents/topics/.vm-token-izin-testi";
        return ghFetch(probePath, {
          method: "PUT",
          body: JSON.stringify({ message: "Token izin testi", branch: branch })
        }, token).then(function () {
          return branch;
        }).catch(function (err) {
          if (err.status === 422) return branch;
          throw err;
        });
      });
  }
  function ghBranch() {
    var cached = "";
    try { cached = localStorage.getItem(GH_BRANCH_KEY) || ""; } catch (e) {}
    if (cached) return Promise.resolve(cached);
    return ghFetch("/repos/" + GH_OWNER + "/" + GH_REPO).then(function (repo) {
      var branch = (repo && repo.default_branch) || "main";
      try { localStorage.setItem(GH_BRANCH_KEY, branch); } catch (e) {}
      return branch;
    });
  }
  function ghCommitFile(path, content, message) {
    return ghBranch().then(function (branch) {
      var apiPath = "/repos/" + GH_OWNER + "/" + GH_REPO + "/contents/" +
        path.split("/").map(encodeURIComponent).join("/");
      function getSha() {
        return ghFetch(apiPath + "?ref=" + encodeURIComponent(branch))
          .then(function (data) { return data && data.sha ? data.sha : null; })
          .catch(function (err) {
            if (err.status === 404) return null;
            throw err;
          });
      }
      function put(sha) {
        var body = { message: message, content: utf8Base64(content), branch: branch };
        if (sha) body.sha = sha;
        return ghFetch(apiPath, { method: "PUT", body: JSON.stringify(body) });
      }
      return getSha().then(put).catch(function (err) {
        if (err.status === 409 || err.status === 422) {
          return getSha().then(put);
        }
        throw err;
      }).then(function (data) {
        return {
          path: path,
          branch: branch,
          commitUrl: data && data.commit ? data.commit.html_url : "",
          fileUrl: data && data.content ? data.content.html_url : ""
        };
      });
    });
  }
  function topicFileContent(topic) {
    if (parsedTopics.length === 1 && lastSource.code) return lastSource.code;
    var clean = JSON.parse(JSON.stringify(topic));
    delete clean._autoQuiz;
    return "// " + topic.course + " > " + topic.title + "\n" +
      "window.__VM_REGISTER_TOPIC__(" + JSON.stringify(clean, null, 1) + ");\n";
  }
  function ghCommitTopic(topic) {
    var path = "topics/" + slugify(topic.course) + "/" + slugify(topic.id) + ".js";
    return ghCommitFile(path, topicFileContent(topic),
      "Konu Ekle: " + topic.title);
  }

  function mountOverlay() {
    if (overlay) return overlay;
    overlay = document.createElement("div");
    overlay.className = "vm-panel-overlay";
    overlay.id = "vm-topic-overlay";
    overlay.innerHTML =
      '<div class="vm-panel-card">' +
        '<div class="vm-panel-head"><h2>➕ Konu Ekle</h2>' +
        '<button type="button" class="vm-panel-close" id="vm-tp-close" aria-label="Kapat">✕</button></div>' +
        '<p class="vm-panel-sub">Hazır konu <b>JS dosyasını</b> seç ya da sürükleyip bırak. ' +
        'Ders, konu, bölümler, görseller, özetler, quiz ve vakalar otomatik işlenir. ' +
        '<b>Yayınla</b> deyince konu GitHub repo\'suna otomatik commit edilir; ' +
        'bot görselleri çıkarıp manifest\'i ve sırayı düzenler. Yeni dersse otomatik açılır.</p>' +
        '<div class="vm-gh-box">' +
          '<div><b>🐙 GitHub otomatik commit</b> <span id="vm-gh-status"></span></div>' +
          '<p>Token Firebase\'de sadece senin hesabının okuyabildiği özel alanda saklanır; ' +
          'başka cihazda giriş yapınca otomatik gelir. Repo\'ya yazılmaz.</p>' +
          '<div class="vm-gh-row">' +
            '<input id="vm-gh-token" type="password" autocomplete="off" ' +
            'placeholder="GitHub token (github_pat_...)">' +
            '<button type="button" class="vm-panel-btn vm-panel-btn-primary" id="vm-gh-save">Bağlan</button>' +
            '<button type="button" class="vm-panel-btn" id="vm-gh-clear">Sil</button>' +
          '</div>' +
          '<small>Token oluşturma: GitHub → Settings → Developer settings → ' +
          'Fine-grained tokens → sadece bu repo → Repository permissions → ' +
          'Contents: <b>Read and write</b>.</small>' +
        '</div>' +
        '<label id="vm-tp-drop">' +
          '<strong>📄 JS dosyasını buraya bırak</strong><br>' +
          '<span style="color:var(--muted)">ya da seçmek için tıkla</span>' +
          '<input type="file" id="vm-tp-file" accept=".js,.json,text/javascript,application/json" ' +
          'style="display:none">' +
        '</label>' +
        '<div id="vm-tp-preview"></div>' +
        '<div class="vm-panel-actions">' +
          '<button type="button" class="vm-panel-btn vm-panel-btn-primary" id="vm-tp-publish" disabled>' +
          '🚀 Yayınla + GitHub\'a commit et</button>' +
        '</div>' +
        '<div class="vm-panel-msg" id="vm-tp-msg"></div>' +
        '<div class="vm-panel-list" id="vm-tp-mine-wrap" style="display:none">' +
          '<h3>Yayınladığın konular</h3><div id="vm-tp-mine"></div>' +
        '</div>' +
      '</div>';
    document.body.appendChild(overlay);

    overlay.addEventListener("click", function (e) {
      if (e.target === overlay) closePanel();
    });
    overlay.querySelector("#vm-tp-close").addEventListener("click", closePanel);
    var input = overlay.querySelector("#vm-tp-file");
    var drop = overlay.querySelector("#vm-tp-drop");
    input.addEventListener("change", function () {
      if (input.files && input.files[0]) handleFile(input.files[0]);
      input.value = "";
    });
    ["dragenter", "dragover"].forEach(function (ev) {
      drop.addEventListener(ev, function (e) {
        e.preventDefault(); drop.classList.add("vm-drag");
      });
    });
    ["dragleave", "drop"].forEach(function (ev) {
      drop.addEventListener(ev, function (e) {
        e.preventDefault(); drop.classList.remove("vm-drag");
      });
    });
    drop.addEventListener("drop", function (e) {
      var f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      if (f) handleFile(f);
    });
    overlay.querySelector("#vm-tp-publish").addEventListener("click", publish);
    overlay.querySelector("#vm-gh-save").addEventListener("click", function () {
      var input = overlay.querySelector("#vm-gh-token");
      var token = (input.value || "").trim();
      if (!token) {
        showMsg("Önce GitHub token\'ını yapıştır.", false);
        return;
      }
      showMsg("Token GitHub tarafında test ediliyor…", true);
      testGithubToken(token).then(function (branch) {
        setGhToken(token, true);
        try { localStorage.setItem(GH_BRANCH_KEY, branch); } catch (e) {}
        input.value = "";
        showMsg("✅ Yazma izni doğrulandı. Token Firebase alanına kaydediliyor…", true);
        var storage = window.__VM_STORAGE__;
        if (!storage || !storage.saveGithubToken) {
          showMsg("✅ GitHub bağlandı, yazma izni doğrulandı.", true);
          return null;
        }
        return storage.saveGithubToken(token).then(function () {
          updateGhStatus();
          showMsg("✅ GitHub bağlandı, yazma izni doğrulandı ve token " +
            "Firebase alanına kaydedildi. Artık Yayınla deyince konu " +
            "repoya otomatik commit edilir.", true);
        }).catch(function (err) {
          showMsg("Token doğrulandı ama Firebase alanına kaydedilemedi: " +
            esc(err.message || err), false);
        });
      }).catch(function (err) {
        var detail = esc(err.message || err);
        if (err.acceptedPermissions) {
          detail += " · GitHub tarafının istediği izin: " +
            esc(err.acceptedPermissions);
        }
        showMsg("Token bağlanmadı: " + detail + ". Token oluştururken " +
          "Resource owner olarak " + GH_OWNER + ", Repository access " +
          "olarak Only select repositories ve " + GH_REPO + " repo seçimi, " +
          "ayrıca Contents: Read and write seçili olmalı.", false);
      });
    });
    overlay.querySelector("#vm-gh-clear").addEventListener("click", function () {
      setGhToken("");
      try { localStorage.removeItem(GH_BRANCH_KEY); } catch (e) {}
      var storage = window.__VM_STORAGE__;
      if (!storage || !storage.deleteGithubToken) {
        showMsg("GitHub bağlantısı bu tarayıcıdan silindi.", true);
        return;
      }
      storage.deleteGithubToken().then(function () {
        showMsg("GitHub token Firebase\'den ve bu tarayıcıdan silindi.", true);
      }).catch(function (err) {
        showMsg("Token bu tarayıcıdan silindi ama Firebase\'den silinemedi: " +
          esc(err.message || err), false);
      });
    });
    updateGhStatus();
    return overlay;
  }

  function showMsg(html, ok) {
    var msg = overlay.querySelector("#vm-tp-msg");
    msg.className = "vm-panel-msg " + (ok ? "vm-panel-msg-ok" : "vm-panel-msg-err");
    msg.innerHTML = html;
  }
  function clearMsg() {
    var msg = overlay.querySelector("#vm-tp-msg");
    msg.className = "vm-panel-msg";
    msg.innerHTML = "";
  }

  function handleFile(file) {
    clearMsg();
    parsedTopics = [];
    overlay.querySelector("#vm-tp-publish").disabled = true;
    overlay.querySelector("#vm-tp-preview").innerHTML =
      '<div class="vm-tp-preview">Dosya okunuyor…</div>';
    file.text().then(function (code) {
      lastSource = { code: code, name: file.name };
      var rawList = parseTopicCode(code, file.name);
      parsedTopics = rawList.map(normalizeTopic);
      renderPreview();
      overlay.querySelector("#vm-tp-publish").disabled = false;
    }).catch(function (err) {
      overlay.querySelector("#vm-tp-preview").innerHTML = "";
      showMsg("Dosya işlenemedi: " + esc(err.message || err), false);
    });
  }

  function renderPreview() {
    var html = parsedTopics.map(function (t) {
      var warns = [];
      if (t._autoQuiz) warns.push("Quiz yoktu; bölüm özetlerinden otomatik quiz üretildi.");
      if (!t.cases.length) warns.push("Vaka yok; dosyanın içinde vaka bulunamadı.");
      if (!countImages(t)) warns.push("Görsel yok.");
      var pathImages = Object.keys(t.images).some(function (h) {
        return t.images[h].some(function (im) {
          return im.src && im.src.indexOf("data:") !== 0 &&
            !/^https?:\/\//i.test(im.src);
        });
      });
      if (pathImages) {
        warns.push("Bazı görseller dosya yolu kullanıyor; o dosyalar repoda " +
          "yoksa görünmez. Gömülü görselli JS en güvenlisi.");
      }
      if (window.__VM_TOPIC_MAP__ && window.__VM_TOPIC_MAP__[t.id]) {
        warns.push("Aynı kimlikli konu zaten var; yayınlayınca yerinde güncellenir, sırası değişmez.");
      }
      return '<div class="vm-tp-preview">' +
        '<div style="color:var(--muted);font-weight:800;font-size:13px;text-transform:uppercase">' +
          esc(t.course) + '</div>' +
        '<div style="font-size:20px;font-weight:800;color:var(--primary-dark)">' +
          esc(t.title) + '</div>' +
        (t.intro ? '<div style="margin-top:6px">' + esc(firstSentence(t.intro, 200)) + '</div>' : '') +
        '<div class="vm-tp-chips">' +
          '<span class="vm-tp-chip">' + t.sections.length + ' bölüm</span>' +
          '<span class="vm-tp-chip">' + countImages(t) + ' görsel</span>' +
          '<span class="vm-tp-chip">' + t.quiz.length + ' quiz sorusu</span>' +
          '<span class="vm-tp-chip">' + t.cases.length + ' vaka</span>' +
          '<span class="vm-tp-chip">özet hazır</span>' +
          (typeof t.order === "number"
            ? '<span class="vm-tp-chip">sıra ' + t.order + '</span>' : "") +
        '</div>' +
        warns.map(function (w) {
          return '<div class="vm-tp-warn">⚠️ ' + esc(w) + '</div>';
        }).join("") +
      '</div>';
    }).join("");
    overlay.querySelector("#vm-tp-preview").innerHTML = html;
  }

  function publish() {
    if (!parsedTopics.length) return;
    if (!ghToken()) {
      showMsg("🐙 GitHub token Firebase\'den alınıyor…", true);
      syncGithubToken().then(function (token) {
        if (token) {
          publish();
        } else {
          showMsg("🐙 Önce yukarıdan GitHub token\'ını bağla. " +
            "Token olmadan konu repo\'ya otomatik commit edilemez.", false);
          var tokenInput = overlay.querySelector("#vm-gh-token");
          if (tokenInput) tokenInput.focus();
        }
      });
      return;
    }
    var btn = overlay.querySelector("#vm-tp-publish");
    btn.disabled = true;
    btn.textContent = "GitHub'a commit ediliyor…";
    clearMsg();
    var commitResults = [];
    var chain = Promise.resolve();
    parsedTopics.forEach(function (t) {
      chain = chain.then(function () {
        return ghCommitTopic(t).then(function (result) {
          commitResults.push(result);
        });
      });
    });
    chain.then(function () {
      btn.textContent = "Anında görünmesi için yayınlanıyor…";
      var saveChain = Promise.resolve();
      parsedTopics.forEach(function (t) {
        var clean = JSON.parse(JSON.stringify(t));
        delete clean._autoQuiz;
        saveChain = saveChain.then(function () {
          return window.__VM_STORAGE__.saveSharedTopic(clean);
        });
      });
      return saveChain.then(function () { return true; })
        .catch(function () { return false; });
    }).then(function (instantOk) {
      btn.disabled = false;
      btn.textContent = "🚀 Yayınla + GitHub'a commit et";
      var links = commitResults.map(function (r) {
        var label = esc(r.path);
        return r.commitUrl
          ? '<a href="' + esc(r.commitUrl) + '" target="_blank" rel="noopener">' + label + '</a>'
          : label;
      }).join("<br>");
      showMsg("✅ GitHub'a otomatik commit edildi:<br>" + links +
        "<br>Bot görselleri çıkarıp manifest'i ve konu sırasını düzenleyecek." +
        (instantOk
          ? "<br>Konu ayrıca anında görünmesi için yayınlandı."
          : "<br>Anlık yayın tamamlanamadı; bot ve site yayını bitince konu görünür.") +
        '<br><button type="button" class="vm-panel-btn vm-panel-btn-primary" ' +
        'onclick="location.reload()" style="margin-top:10px">' +
        'Sayfayı yenile ve konuyu gör</button>', true);
      loadMine();
    }).catch(function (err) {
      btn.disabled = false;
      btn.textContent = "🚀 Yayınla + GitHub'a commit et";
      var hint = "";
      if (err.status === 401) hint = " Token geçersiz veya süresi dolmuş olabilir.";
      else if (err.status === 403) hint = " Token'ın bu repo için Contents: Read and write izni olmalı.";
      else if (err.status === 404) hint = " Repo veya branch bulunamadı; token'ın bu repo'ya erişimi olmalı.";
      showMsg("GitHub'a commit edilemedi: " + esc(err.message || err) + hint, false);
    });
  }

  function loadMine() {
    if (!window.__VM_STORAGE__.listSharedTopics) return;
    window.__VM_STORAGE__.listSharedTopics().then(function (list) {
      var wrap = overlay.querySelector("#vm-tp-mine-wrap");
      var box = overlay.querySelector("#vm-tp-mine");
      if (!list.length) { wrap.style.display = "none"; box.innerHTML = ""; return; }
      box.innerHTML = "";
      list.forEach(function (item) {
        var row = document.createElement("div");
        row.className = "vm-panel-item";
        row.innerHTML = '<div class="vm-panel-item-main"><b></b><small></small></div>' +
          '<button type="button" class="vm-panel-btn vm-panel-btn-danger">Sil</button>';
        row.querySelector("b").textContent = item.title;
        row.querySelector("small").textContent = item.course;
        row.querySelector("button").addEventListener("click", function () {
          if (!confirm('"' + item.title + '" silinsin mi?')) return;
          window.__VM_STORAGE__.deleteSharedTopic(item.id).then(function () {
            showMsg("Konu silindi. Sayfayı yenileyince listeden kalkar.", true);
            loadMine();
          }).catch(function (err) {
            showMsg("Silinemedi: " + esc(err.message || err), false);
          });
        });
        box.appendChild(row);
      });
      wrap.style.display = "block";
    }).catch(function () {});
  }

  function openPanel() {
    mountOverlay();
    overlay.classList.add("vm-open");
    overlay.scrollTop = 0;
    syncGithubToken();
    loadMine();
  }
  function closePanel() {
    if (overlay) overlay.classList.remove("vm-open");
  }

  // ---------- Onay paneli ----------
  var approvalsOverlay = null;
  function mountApprovals() {
    if (approvalsOverlay) return approvalsOverlay;
    approvalsOverlay = document.createElement("div");
    approvalsOverlay.className = "vm-panel-overlay";
    approvalsOverlay.innerHTML =
      '<div class="vm-panel-card">' +
        '<div class="vm-panel-head"><h2>👥 Kullanıcı Onayları</h2>' +
        '<button type="button" class="vm-panel-close" aria-label="Kapat">✕</button></div>' +
        '<p class="vm-panel-sub">Google ile giriş yapanlar burada onay bekler. ' +
        'Onayladığın kullanıcı siteye girebilir; reddettiğin giremez.</p>' +
        '<div id="vm-ap-list">Yükleniyor…</div>' +
        '<div class="vm-panel-msg" id="vm-ap-msg"></div>' +
      '</div>';
    document.body.appendChild(approvalsOverlay);
    approvalsOverlay.addEventListener("click", function (e) {
      if (e.target === approvalsOverlay) approvalsOverlay.classList.remove("vm-open");
    });
    approvalsOverlay.querySelector(".vm-panel-close").addEventListener("click", function () {
      approvalsOverlay.classList.remove("vm-open");
    });
    return approvalsOverlay;
  }

  function refreshApprovals() {
    var box = approvalsOverlay.querySelector("#vm-ap-list");
    box.textContent = "Yükleniyor…";
    window.__VM_STORAGE__.listAccessRequests().then(function (list) {
      updateBadge(list.length);
      if (!list.length) {
        box.innerHTML = '<div class="vm-tp-preview">Onay bekleyen kullanıcı yok. 🎉</div>';
        return;
      }
      box.innerHTML = "";
      list.forEach(function (req) {
        var row = document.createElement("div");
        row.className = "vm-panel-item";
        row.innerHTML = '<div class="vm-panel-item-main"><b></b><small></small></div>' +
          '<button type="button" class="vm-panel-btn vm-panel-btn-primary">Onayla</button>' +
          '<button type="button" class="vm-panel-btn vm-panel-btn-danger">Reddet</button>';
        row.querySelector("b").textContent = req.name || "(isim yok)";
        row.querySelector("small").textContent = req.email || "";
        var btns = row.querySelectorAll("button");
        btns[0].addEventListener("click", function () {
          btns[0].disabled = btns[1].disabled = true;
          window.__VM_STORAGE__.approveRequest(req).then(refreshApprovals);
        });
        btns[1].addEventListener("click", function () {
          if (!confirm((req.name || req.email) + " reddedilsin mi?")) return;
          btns[0].disabled = btns[1].disabled = true;
          window.__VM_STORAGE__.rejectRequest(req).then(refreshApprovals);
        });
        box.appendChild(row);
      });
    }).catch(function (err) {
      box.innerHTML = "";
      var msg = approvalsOverlay.querySelector("#vm-ap-msg");
      msg.className = "vm-panel-msg vm-panel-msg-err";
      msg.textContent = "İstekler alınamadı: " + (err.message || err);
    });
  }

  function openApprovals() {
    mountApprovals();
    approvalsOverlay.classList.add("vm-open");
    approvalsOverlay.scrollTop = 0;
    refreshApprovals();
  }

  // ---------- Kullanıcılar listesi ----------
  var usersOverlay = null;
  var usersCache = [];
  function mountUsers() {
    if (usersOverlay) return usersOverlay;
    usersOverlay = document.createElement("div");
    usersOverlay.className = "vm-panel-overlay";
    usersOverlay.innerHTML =
      '<div class="vm-panel-card">' +
        '<div class="vm-panel-head"><h2>🧑‍🤝‍🧑 Kullanıcılar</h2>' +
        '<button type="button" class="vm-panel-close" aria-label="Kapat">✕</button></div>' +
        '<p class="vm-panel-sub" id="vm-us-sub">Onaylı kullanıcılar yükleniyor…</p>' +
        '<input id="vm-us-search" type="search" placeholder="İsim ya da e-posta ara…" ' +
        'aria-label="Kullanıcı ara">' +
        '<div id="vm-us-list">Yükleniyor…</div>' +
        '<div class="vm-panel-msg" id="vm-us-msg"></div>' +
      '</div>';
    document.body.appendChild(usersOverlay);
    usersOverlay.addEventListener("click", function (e) {
      if (e.target === usersOverlay) usersOverlay.classList.remove("vm-open");
    });
    usersOverlay.querySelector(".vm-panel-close").addEventListener("click", function () {
      usersOverlay.classList.remove("vm-open");
    });
    usersOverlay.querySelector("#vm-us-search").addEventListener("input", function (e) {
      renderUsers(e.target.value);
    });
    return usersOverlay;
  }
  function renderUsers(filter) {
    var box = usersOverlay.querySelector("#vm-us-list");
    var q = String(filter || "").toLocaleLowerCase("tr").trim();
    var list = usersCache.filter(function (u) {
      if (!q) return true;
      return String(u.name || "").toLocaleLowerCase("tr").indexOf(q) >= 0 ||
        String(u.email || "").toLocaleLowerCase("tr").indexOf(q) >= 0;
    });
    if (!list.length) {
      box.innerHTML = '<div class="vm-tp-preview">' +
        (usersCache.length ? "Aramaya uyan kullanıcı yok." : "Onaylı kullanıcı yok.") + '</div>';
      return;
    }
    box.innerHTML = "";
    list.forEach(function (u) {
      var row = document.createElement("div");
      row.className = "vm-panel-item";
      var name = u.name || "(isim yok)";
      var when = "";
      if (u.approvedAt) {
        var d = new Date(u.approvedAt);
        if (!isNaN(d)) when = d.toLocaleDateString("tr-TR");
      }
      row.innerHTML =
        (u.photoURL
          ? '<img class="vm-user-avatar" alt="" referrerpolicy="no-referrer">'
          : '<span class="vm-user-avatar vm-user-initial"></span>') +
        '<div class="vm-panel-item-main"><b></b><small></small></div>' +
        (when ? '<small style="color:var(--muted);font-weight:700;flex-shrink:0"></small>' : '');
      var avatar = row.querySelector(".vm-user-avatar");
      if (u.photoURL) avatar.src = u.photoURL;
      else avatar.textContent = name.trim().charAt(0).toLocaleUpperCase("tr") || "?";
      row.querySelector("b").textContent = name;
      row.querySelector(".vm-panel-item-main small").textContent = u.email || "";
      if (when) row.lastElementChild.textContent = when;
      box.appendChild(row);
    });
  }
  function refreshUsers() {
    var box = usersOverlay.querySelector("#vm-us-list");
    var sub = usersOverlay.querySelector("#vm-us-sub");
    var msg = usersOverlay.querySelector("#vm-us-msg");
    box.textContent = "Yükleniyor…";
    msg.className = "vm-panel-msg";
    msg.textContent = "";
    if (!window.__VM_STORAGE__.listApprovedUsers) {
      box.innerHTML = "";
      msg.className = "vm-panel-msg vm-panel-msg-err";
      msg.textContent = "Kullanıcı listesi bu sürümde yok; sayfayı yenileyip tekrar dene.";
      return;
    }
    window.__VM_STORAGE__.listApprovedUsers().then(function (list) {
      usersCache = list;
      sub.textContent = list.length + " onaylı kullanıcı";
      renderUsers(usersOverlay.querySelector("#vm-us-search").value);
    }).catch(function (err) {
      box.innerHTML = "";
      sub.textContent = "Onaylı kullanıcılar";
      msg.className = "vm-panel-msg vm-panel-msg-err";
      msg.textContent = "Kullanıcı listesi alınamadı: " + (err.message || err) +
        " (Firestore kurallarında approvedUsers koleksiyonunu yöneticinin " +
        "listeleyebilmesi gerekir.)";
    });
  }
  function openUsers() {
    mountUsers();
    usersOverlay.classList.add("vm-open");
    usersOverlay.scrollTop = 0;
    refreshUsers();
  }

  // ---------- Sol menü altlığı ----------
  var footer = null;
  var badgeEl = null;
  var lastBadgeCheck = 0;

  function updateBadge(count) {
    if (!badgeEl) return;
    badgeEl.textContent = count;
    badgeEl.style.display = count > 0 ? "inline-block" : "none";
  }


  // ---------- Dosya Yükle (yalnızca admin) ----------
  // Asistanın gönderdiği zip ya da tek dosyalar seçilir; zip
  // tarayıcıda açılır, her dosya içindeki yoluyla GitHub'a commit
  // edilir. Tek dosyada yol tahmin edilir, elle düzeltilebilir.
  var uploadOverlay = null;
  var uploadEntries = [];

  function bytesBase64(bytes) {
    var bin = "";
    var chunk = 0x8000;
    for (var i = 0; i < bytes.length; i += chunk) {
      bin += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
    }
    return btoa(bin);
  }

  function ghCommitBytes(path, bytes, message) {
    return ghBranch().then(function (branch) {
      var apiPath = "/repos/" + GH_OWNER + "/" + GH_REPO + "/contents/" +
        path.split("/").map(encodeURIComponent).join("/");
      function getSha() {
        return ghFetch(apiPath + "?ref=" + encodeURIComponent(branch))
          .then(function (data) { return data && data.sha ? data.sha : null; })
          .catch(function (err) {
            if (err.status === 404) return null;
            throw err;
          });
      }
      function put(sha) {
        var body = { message: message, content: bytesBase64(bytes), branch: branch };
        if (sha) body.sha = sha;
        return ghFetch(apiPath, { method: "PUT", body: JSON.stringify(body) });
      }
      return getSha().then(put).catch(function (err) {
        if (err.status === 409 || err.status === 422) return getSha().then(put);
        throw err;
      });
    });
  }


  /* Bütün dosyalar tek commit: her dosya ayrı commit olursa
     her biri ayrı Pages yayını başlatır, ortadakiler iptal
     olup ünleme düşer. Blob + tree + tek commit ile tek
     yayın olur. */
  function ghCommitMany(entries, message) {
    var byPath = {};
    entries.forEach(function (entry) { byPath[entry.path] = entry; });
    var list = Object.keys(byPath).map(function (path) {
      return byPath[path];
    });
    return ghBranch().then(function (branch) {
      var repoPath = "/repos/" + GH_OWNER + "/" + GH_REPO;
      var refPath = repoPath + "/git/ref/heads/" +
        branch.split("/").map(encodeURIComponent).join("/");
      var refsPath = repoPath + "/git/refs/heads/" +
        branch.split("/").map(encodeURIComponent).join("/");
      var blobs = [];
      var chain = Promise.resolve();
      list.forEach(function (entry) {
        chain = chain.then(function () {
          return ghFetch(repoPath + "/git/blobs", {
            method: "POST",
            body: JSON.stringify({
              content: bytesBase64(entry.bytes),
              encoding: "base64"
            })
          }).then(function (blob) {
            blobs.push({
              path: entry.path,
              mode: "100644",
              type: "blob",
              sha: blob.sha
            });
          });
        });
      });
      function attempt(retriesLeft) {
        return ghFetch(refPath).then(function (ref) {
          var headSha = ref && ref.object ? ref.object.sha : "";
          return ghFetch(repoPath + "/git/commits/" + headSha)
            .then(function (head) {
              return ghFetch(repoPath + "/git/trees", {
                method: "POST",
                body: JSON.stringify({
                  base_tree: head.tree.sha,
                  tree: blobs
                })
              });
            }).then(function (tree) {
              return ghFetch(repoPath + "/git/commits", {
                method: "POST",
                body: JSON.stringify({
                  message: message,
                  tree: tree.sha,
                  parents: [headSha]
                })
              });
            }).then(function (commit) {
              return ghFetch(refsPath, {
                method: "PATCH",
                body: JSON.stringify({ sha: commit.sha, force: false })
              }).then(function () { return commit; });
            });
        }).catch(function (err) {
          /* Bu sırada başka commit geldiyse yeni başın üstüne
             bir kez daha dene; bloblar hazır, tekrar yüklenmez. */
          if (retriesLeft > 0 &&
              (err.status === 409 || err.status === 422)) {
            return attempt(retriesLeft - 1);
          }
          throw err;
        });
      }
      return chain.then(function () { return attempt(1); });
    });
  }

  function cleanPath(path) {
    var p = String(path || "").replace(/\\/g, "/").trim();
    p = p.replace(/^\.?\/+/, "");
    var parts = p.split("/").filter(function (s) { return s && s !== "."; });
    if (parts.indexOf("..") !== -1) return "";
    return parts.join("/");
  }

  function guessPath(name) {
    var lower = name.toLowerCase();
    if (lower === "index.html") return "index.html";
    if (/\.js$/.test(lower)) return "js/" + name;
    if (/\.css$/.test(lower)) return "css/" + name;
    if (/\.(png|jpe?g|webp|gif|svg)$/.test(lower)) {
      return "assets/images/" + name;
    }
    return name;
  }

  function inflateRaw(bytes) {
    if (typeof DecompressionStream === "undefined") {
      return Promise.reject(new Error(
        "Bu tarayıcı zip açamıyor; dosyaları tek tek seç."));
    }
    var stream = new Blob([bytes]).stream()
      .pipeThrough(new DecompressionStream("deflate-raw"));
    return new Response(stream).arrayBuffer()
      .then(function (buf) { return new Uint8Array(buf); });
  }

  function readZip(buffer) {
    var view = new DataView(buffer);
    var all = new Uint8Array(buffer);
    var eocd = -1;
    for (var i = buffer.byteLength - 22; i >= 0; i--) {
      if (view.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
    }
    if (eocd === -1) return Promise.reject(new Error("Zip okunamadı."));
    var count = view.getUint16(eocd + 10, true);
    var offset = view.getUint32(eocd + 16, true);
    var items = [];
    for (var n = 0; n < count; n++) {
      if (view.getUint32(offset, true) !== 0x02014b50) break;
      var method = view.getUint16(offset + 10, true);
      var compSize = view.getUint32(offset + 20, true);
      var nameLen = view.getUint16(offset + 28, true);
      var extraLen = view.getUint16(offset + 30, true);
      var commentLen = view.getUint16(offset + 32, true);
      var localOffset = view.getUint32(offset + 42, true);
      var nameBytes = all.subarray(offset + 46, offset + 46 + nameLen);
      var name = new TextDecoder("utf-8").decode(nameBytes);
      offset += 46 + nameLen + extraLen + commentLen;
      if (!name || /\/$/.test(name)) continue;
      if (name.indexOf("__MACOSX/") === 0) continue;
      if (/(^|\/)\.DS_Store$/.test(name)) continue;
      items.push({ name: name, method: method, compSize: compSize,
        localOffset: localOffset });
    }
    // Her şey tek klasörün içindeyse o klasörü at.
    if (items.length && items.every(function (it) {
      return it.name.indexOf("/") !== -1;
    })) {
      var first = items[0].name.split("/")[0];
      if (items.every(function (it) {
        return it.name.split("/")[0] === first;
      })) {
        items.forEach(function (it) {
          it.name = it.name.slice(first.length + 1);
        });
      }
    }
    var entries = [];
    var chain = Promise.resolve();
    items.forEach(function (it) {
      chain = chain.then(function () {
        var lo = it.localOffset;
        var lNameLen = view.getUint16(lo + 26, true);
        var lExtraLen = view.getUint16(lo + 28, true);
        var start = lo + 30 + lNameLen + lExtraLen;
        var comp = all.subarray(start, start + it.compSize);
        var dataPromise = it.method === 0
          ? Promise.resolve(new Uint8Array(comp))
          : inflateRaw(comp);
        return dataPromise.then(function (bytes) {
          var path = cleanPath(it.name);
          if (path) entries.push({ path: path, bytes: bytes, status: "" });
        });
      });
    });
    return chain.then(function () { return entries; });
  }

  function renderUploadList() {
    var box = uploadOverlay.querySelector("#vm-up-list");
    var btn = uploadOverlay.querySelector("#vm-up-commit");
    box.innerHTML = "";
    uploadEntries.forEach(function (entry, index) {
      var row = document.createElement("div");
      row.className = "vm-up-row";
      var input = document.createElement("input");
      input.className = "vm-up-path";
      input.value = entry.path;
      input.setAttribute("aria-label", "Dosya yolu");
      input.addEventListener("input", function () {
        entry.path = input.value;
      });
      var size = document.createElement("span");
      size.className = "vm-up-size";
      size.textContent = Math.max(1, Math.round(entry.bytes.length / 1024)) + " KB";
      var status = document.createElement("span");
      status.className = "vm-up-status";
      status.textContent = entry.status;
      entry._statusEl = status;
      var remove = document.createElement("button");
      remove.type = "button";
      remove.className = "vm-up-remove";
      remove.textContent = "✕";
      remove.setAttribute("aria-label", "Listeden çıkar");
      remove.addEventListener("click", function () {
        uploadEntries.splice(index, 1);
        renderUploadList();
      });
      row.appendChild(input);
      row.appendChild(size);
      row.appendChild(status);
      row.appendChild(remove);
      box.appendChild(row);
    });
    btn.disabled = !uploadEntries.length;
  }

  function uploadMsg(text, ok) {
    var el = uploadOverlay.querySelector("#vm-up-msg");
    el.textContent = text;
    el.className = "vm-panel-msg " + (ok ? "vm-panel-msg-ok" : "vm-panel-msg-err");
  }

  function handleUploadFiles(files) {
    var list = Array.prototype.slice.call(files || []);
    if (!list.length) return;
    var chain = Promise.resolve();
    list.forEach(function (file) {
      chain = chain.then(function () {
        return file.arrayBuffer().then(function (buffer) {
          if (/\.zip$/i.test(file.name)) {
            return readZip(buffer).then(function (entries) {
              uploadEntries = uploadEntries.concat(entries);
            });
          }
          uploadEntries.push({
            path: guessPath(file.name),
            bytes: new Uint8Array(buffer),
            status: ""
          });
        });
      });
    });
    chain.then(function () {
      renderUploadList();
      if (uploadEntries.length) {
        uploadMsg(uploadEntries.length +
          " dosya hazır. Yolları kontrol edip yükle düğmesine bas.", true);
      }
    }).catch(function (err) {
      uploadMsg("Dosya okunamadı: " + (err && err.message ? err.message : err), false);
    });
  }

  function commitUpload() {
    var access = window.__VM_ACCESS__;
    if (!access || !access.isAdmin) return;
    var btn = uploadOverlay.querySelector("#vm-up-commit");
    btn.disabled = true;
    syncGithubToken().then(function () {
      if (!ghToken()) {
        uploadMsg("GitHub bağlı değil. Önce Konu Ekle panelinden token ile bağlan.", false);
        btn.disabled = false;
        return;
      }
      var valid = [];
      uploadEntries.forEach(function (entry) {
        var path = cleanPath(entry.path);
        if (!path) {
          entry.status = "✗ yol geçersiz";
          if (entry._statusEl) entry._statusEl.textContent = entry.status;
          return;
        }
        entry.path = path;
        entry.status = "yükleniyor…";
        if (entry._statusEl) entry._statusEl.textContent = entry.status;
        valid.push(entry);
      });
      if (!valid.length) {
        btn.disabled = false;
        uploadMsg("Yüklenecek geçerli dosya yok.", false);
        return;
      }
      var names = valid.map(function (entry) { return entry.path; });
      var message = "Dosya Yükle: " + (names.length <= 3
        ? names.join(", ")
        : names.slice(0, 3).join(", ") + " +" +
          (names.length - 3) + " dosya");
      return ghCommitMany(valid, message).then(function () {
        valid.forEach(function (entry) {
          entry.status = "✓ yüklendi";
          if (entry._statusEl) entry._statusEl.textContent = entry.status;
        });
        btn.disabled = false;
        if (valid.length === uploadEntries.length) {
          uploadMsg("✅ " + valid.length + " dosya tek commit ile " +
            "yüklendi. Actions'ta tek yayın görünür; yeşil olunca " +
            "sayfayı yenile.", true);
        } else {
          uploadMsg(valid.length + "/" + uploadEntries.length +
            " dosya tek commit ile yüklendi. Kalanların yanında " +
            "sebebi yazıyor.", false);
        }
      }).catch(function (err) {
        valid.forEach(function (entry) {
          entry.status = "✗ " +
            (err && err.message ? err.message : "hata");
          if (entry._statusEl) entry._statusEl.textContent = entry.status;
        });
        btn.disabled = false;
        var hint = "";
        if (err && /Resource not accessible/i.test(err.message || "") &&
            valid.some(function (e) {
              return e.path.indexOf(".github/workflows/") === 0;
            })) {
          hint = " Workflow dosyası için token'da Workflows:" +
            " Read and write izni de olmalı.";
        }
        uploadMsg("Yükleme olmadı: " +
          (err && err.message ? err.message : err) + hint, false);
      });
    });
  }

  function mountUpload() {
    if (uploadOverlay) return uploadOverlay;
    uploadOverlay = document.createElement("div");
    uploadOverlay.className = "vm-panel-overlay";
    uploadOverlay.innerHTML =
      '<div class="vm-panel-card">' +
        '<div class="vm-panel-head"><h2>📤 Dosya Yükle</h2>' +
        '<button type="button" class="vm-panel-close" aria-label="Kapat">✕</button></div>' +
        '<p class="vm-panel-sub">Gönderilen <b>zip</b> dosyasını seç; içindeki ' +
        'dosyalar yollarına otomatik commit edilir, GitHub\'a girmen gerekmez. ' +
        'Tek tek dosya da seçebilirsin; yolu tahmin edilir, gerekirse düzeltirsin.</p>' +
        '<label class="vm-up-drop">' +
          '<strong>📦 Zip ya da dosyaları seç</strong><br>' +
          '<span style="color:var(--muted)">seçmek için tıkla</span>' +
          '<input type="file" id="vm-up-file" multiple style="display:none">' +
        '</label>' +
        '<div id="vm-up-list"></div>' +
        '<div class="vm-panel-actions">' +
          '<button type="button" class="vm-panel-btn vm-panel-btn-primary" ' +
          'id="vm-up-commit" disabled>🚀 GitHub\'a yükle</button>' +
        '</div>' +
        '<div class="vm-panel-msg" id="vm-up-msg"></div>' +
      '</div>';
    document.body.appendChild(uploadOverlay);
    uploadOverlay.addEventListener("click", function (e) {
      if (e.target === uploadOverlay) uploadOverlay.classList.remove("vm-open");
    });
    uploadOverlay.querySelector(".vm-panel-close")
      .addEventListener("click", function () {
        uploadOverlay.classList.remove("vm-open");
      });
    uploadOverlay.querySelector("#vm-up-file")
      .addEventListener("change", function (e) {
        handleUploadFiles(e.target.files);
        e.target.value = "";
      });
    uploadOverlay.querySelector("#vm-up-commit")
      .addEventListener("click", commitUpload);
    return uploadOverlay;
  }

  function openUpload() {
    var access = window.__VM_ACCESS__;
    if (!access || !access.isAdmin) return;
    mountUpload();
    uploadOverlay.classList.add("vm-open");
    uploadOverlay.scrollTop = 0;
    syncGithubToken();
  }

  function buildFooter() {
    footer = document.createElement("div");
    footer.id = "vm-menu-footer";
    footer.innerHTML =
      '<h3 class="vm-mf-head" id="vm-mf-admin-head">Yönetim</h3>' +
      '<button type="button" class="vm-mf-btn" id="vm-mf-add">' +
      '<span class="vm-mf-ico">➕</span><span class="vm-mf-grow">Konu Ekle</span>' +
      '<span class="vm-mf-chev">›</span></button>' +
      '<button type="button" class="vm-mf-btn" id="vm-mf-upload">' +
      '<span class="vm-mf-ico">📤</span><span class="vm-mf-grow">Dosya Yükle</span>' +
      '<span class="vm-mf-chev">›</span></button>' +
      '<button type="button" class="vm-mf-btn" id="vm-mf-approvals">' +
      '<span class="vm-mf-ico">👥</span><span class="vm-mf-grow">Kullanıcı Onayları</span>' +
      '<span class="vm-mf-badge" style="display:none">0</span>' +
      '<span class="vm-mf-chev">›</span></button>' +
      '<button type="button" class="vm-mf-btn" id="vm-mf-users">' +
      '<span class="vm-mf-ico">🧑‍🤝‍🧑</span><span class="vm-mf-grow">Kullanıcılar</span>' +
      '<span class="vm-mf-chev">›</span></button>' +
      '<div id="vm-mf-user"><span id="vm-mf-initial"></span>' +
      '<span id="vm-mf-name"></span>' +
      '<button type="button" id="vm-mf-signout">Çıkış</button></div>';
    badgeEl = footer.querySelector(".vm-mf-badge");
    footer.querySelector("#vm-mf-add").addEventListener("click", openPanel);
    footer.querySelector("#vm-mf-upload").addEventListener("click", openUpload);
    footer.querySelector("#vm-mf-approvals").addEventListener("click", openApprovals);
    footer.querySelector("#vm-mf-users").addEventListener("click", openUsers);
    footer.querySelector("#vm-mf-signout").addEventListener("click", function () {
      window.__VM_STORAGE__.signOut().then(function () { location.reload(); });
    });
    return footer;
  }

  function ensureFooter() {
    var access = window.__VM_ACCESS__;
    if (!access || !access.approved) return;
    var aside = document.querySelector(".pc-menu aside");
    if (!aside) return;
    if (!footer) buildFooter();
    if (footer.parentNode !== aside || aside.lastElementChild !== footer) {
      aside.appendChild(footer);
    }
    var user = access.user || {};
    var nameEl = footer.querySelector("#vm-mf-name");
    var name = user.displayName || user.email || "Hesabım";
    if (nameEl.textContent !== name) nameEl.textContent = name;
    var initialEl = footer.querySelector("#vm-mf-initial");
    var initial = name.trim().charAt(0).toLocaleUpperCase("tr-TR");
    if (initialEl.textContent !== initial) initialEl.textContent = initial;
    footer.querySelector("#vm-mf-admin-head").style.display =
      access.isAdmin ? "block" : "none";
    footer.querySelector("#vm-mf-add").style.display = access.isAdmin ? "flex" : "none";
    footer.querySelector("#vm-mf-upload").style.display = access.isAdmin ? "flex" : "none";
    footer.querySelector("#vm-mf-approvals").style.display = access.isAdmin ? "flex" : "none";
    footer.querySelector("#vm-mf-users").style.display = access.isAdmin ? "flex" : "none";
    // Bölüm artık akışta; menünün altında sadece nefes boşluğu kalsın.
    var pad = "calc(18px + env(safe-area-inset-bottom,0px))";
    if (aside.style.paddingBottom !== pad) aside.style.paddingBottom = pad;
    if (access.isAdmin && Date.now() - lastBadgeCheck > 20000) {
      lastBadgeCheck = Date.now();
      window.__VM_STORAGE__.listAccessRequests()
        .then(function (list) { updateBadge(list.length); })
        .catch(function () {});
    }
  }

  setInterval(ensureFooter, 600);
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    closePanel();
    if (approvalsOverlay) approvalsOverlay.classList.remove("vm-open");
    if (uploadOverlay) uploadOverlay.classList.remove("vm-open");
    if (usersOverlay) usersOverlay.classList.remove("vm-open");
  });

  window.__VM_TOPIC_PANEL__ = {
    open: openPanel,
    close: closePanel,
    openApprovals: openApprovals,
    openUsers: openUsers,
    _parse: parseTopicCode,
    _normalize: normalizeTopic
  };
})();
