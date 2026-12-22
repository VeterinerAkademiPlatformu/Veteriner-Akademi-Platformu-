// Yardım katmanı: sol menüde Nasıl Kullanılır (animasyon), SSS ve
// İletişim; ilk açılışta ana aramanın yanında tanıtım baloncuğu;
// hoca isimlerinin gizlenmesi.
// İletişim e-postası tanımlanırsa bildirimler tek dokunuşla
// e-posta olarak hazırlanır; boşsa bildirim metni kopyalanır.
(function () {
  "use strict";
  if (window.__VM_HELP_INFO__) return;
  window.__VM_HELP_INFO__ = true;

  var CONTACT_EMAIL = "veterinerakademiletisim@gmail.com";
  var BUBBLE_KEY = "vm-yardim-balonu-v1";
  var STEP_MS = 2200; // 6 sahne x 2,2 sn = 13,2 sn

  // ---------- stiller ----------
  var style = document.createElement("style");
  style.textContent = [
    "#vmhi-menu{margin-top:22px;border-top:1px solid var(--line,#ddd2bd);padding-top:16px}",
    "#vmhi-menu h3{margin:0 2px 10px;font-size:13px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:var(--primary,#1e5c46)}",
    ".vmhi-menu-btn{display:flex;width:100%;align-items:center;gap:12px;border:1.5px solid var(--line,#ddd2bd);background:#fff;border-radius:18px;padding:13px 15px;margin-bottom:9px;font:inherit;font-weight:800;color:var(--primary-dark,#123c2e);cursor:pointer;text-align:left;transition:border-color .15s,background .15s}",
    ".vmhi-menu-btn:hover{border-color:var(--accent,#e8a13a);background:var(--cream,#fff8ea)}",
    ".vmhi-menu-btn .vmhi-ico{font-size:19px;line-height:1}",
    ".vmhi-menu-btn .vmhi-sub{display:block;font-size:13px;font-weight:600;color:var(--muted,#7a6a55);margin-top:2px}",
    ".vmhi-menu-btn .vmhi-grow{flex:1;min-width:0}",
    "#vmhi-backdrop{position:fixed;inset:0;z-index:9990;background:rgba(10,26,19,.62);display:none;overflow-y:auto;padding:14px 10px calc(18px + env(safe-area-inset-bottom,0px))}",
    "#vmhi-backdrop.vmhi-open{display:block}",
    "#vmhi-card{max-width:640px;margin:0 auto;background:var(--surface,#fffdf7);color:var(--ink,#2b2118);border-radius:28px;border:2px solid var(--accent,#e8a13a);box-shadow:0 30px 80px rgba(0,0,0,.45);padding:20px 18px 22px}",
    ".vmhi-head{display:flex;align-items:center;gap:12px}",
    ".vmhi-head h2{flex:1;margin:0;font-size:24px;color:var(--primary-dark,#123c2e)}",
    ".vmhi-close{border:0;border-radius:999px;background:var(--surface-2,#f3e9d2);width:40px;height:40px;font-size:18px;font-weight:800;cursor:pointer;color:var(--ink,#2b2118)}",
    ".vmhi-tabs{display:flex;gap:8px;margin:16px 0 18px;flex-wrap:wrap}",
    ".vmhi-tab{flex:1;border-radius:999px;border:1.5px solid var(--line,#ddd2bd);background:#fff;padding:10px 8px;font:inherit;font-weight:800;font-size:14.5px;color:var(--primary-dark,#123c2e);cursor:pointer;white-space:nowrap}",
    ".vmhi-tab-on{background:var(--primary,#1e5c46);border-color:var(--primary,#1e5c46);color:#fff}",
    ".vmhi-pane{display:none}.vmhi-pane-on{display:block}",
    ".vmhi-lead{margin:0 0 14px;line-height:1.6;color:var(--muted,#7a6a55);font-weight:600}",
    // animasyon sahnesi
    ".vmhi-stage{position:relative;height:340px;border-radius:24px;overflow:hidden;background:linear-gradient(160deg,#1e5c46,#123c2e 60%,#0a241b);border:2px solid var(--accent,#e8a13a)}",
    ".vmhi-scene{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:22px;opacity:0;pointer-events:none;transition:opacity .35s}",
    ".vmhi-scene-on{opacity:1}",
    ".vmhi-phone{width:min(300px,86%);background:var(--surface,#fffdf7);border-radius:22px;padding:16px;box-shadow:0 18px 44px rgba(0,0,0,.4);text-align:left}",
    ".vmhi-phone h4{margin:0 0 10px;font-size:17px;color:var(--primary-dark,#123c2e)}",
    ".vmhi-search{display:flex;align-items:center;gap:8px;border:2px solid var(--accent,#e8a13a);background:var(--cream,#fff8ea);border-radius:999px;padding:10px 14px;font-weight:700}",
    ".vmhi-typed{display:inline-block;overflow:hidden;white-space:nowrap;max-width:0}",
    ".vmhi-scene-on .vmhi-typed{animation:vmhi-type 1.1s steps(8) .35s forwards}",
    "@keyframes vmhi-type{to{max-width:90px}}",
    ".vmhi-result{margin-top:12px;border:1.5px solid var(--line,#ddd2bd);border-radius:16px;padding:11px 13px;font-weight:800;color:var(--primary-dark,#123c2e);opacity:0;transform:translateY(8px)}",
    ".vmhi-result small{display:block;font-weight:600;color:var(--muted,#7a6a55);margin-top:2px}",
    ".vmhi-scene-on .vmhi-result{animation:vmhi-rise .45s ease 1.45s forwards}",
    "@keyframes vmhi-rise{to{opacity:1;transform:none}}",
    ".vmhi-line{height:11px;border-radius:999px;background:var(--surface-2,#f3e9d2);margin:9px 0}",
    ".vmhi-line-short{width:62%}",
    ".vmhi-note-text{font-size:16.5px;line-height:1.65;margin:0}",
    ".vmhi-mark{background:var(--accent,#e8a13a);border-radius:5px;padding:0 4px;font-weight:800;color:#2b1d05}",
    ".vmhi-tap{position:relative;display:inline-block}",
    ".vmhi-tap::after{content:'';position:absolute;left:50%;top:50%;width:14px;height:14px;border-radius:999px;border:3px solid var(--primary,#1e5c46);transform:translate(-50%,-50%) scale(.4);opacity:0}",
    ".vmhi-scene-on .vmhi-tap::after{animation:vmhi-tap 1.1s ease .5s infinite}",
    "@keyframes vmhi-tap{0%{opacity:.95;transform:translate(-50%,-50%) scale(.4)}100%{opacity:0;transform:translate(-50%,-50%) scale(2.6)}}",
    ".vmhi-pop{margin-top:12px;border:2px solid var(--accent,#e8a13a);border-radius:16px;padding:11px 13px;background:#fff;opacity:0;transform:translateY(10px) scale(.97)}",
    ".vmhi-scene-on .vmhi-pop{animation:vmhi-rise .45s ease .8s forwards}",
    ".vmhi-pop b{color:var(--primary-dark,#123c2e)}",
    ".vmhi-field{margin-top:8px;border:1.5px solid var(--line,#ddd2bd);background:var(--cream,#fff8ea);border-radius:12px;padding:8px 11px;font-size:14.5px}",
    ".vmhi-chips{display:flex;gap:7px;margin-top:9px;flex-wrap:wrap}",
    ".vmhi-chip{border:1.5px solid var(--line,#ddd2bd);border-radius:999px;padding:5px 11px;font-size:13px;font-weight:800;color:var(--primary-dark,#123c2e);background:var(--cream,#fff8ea)}",
    ".vmhi-chip-on{background:var(--accent,#e8a13a);border-color:var(--accent,#e8a13a);color:#2b1d05}",
    ".vmhi-btn{display:inline-block;margin-top:11px;border-radius:999px;background:var(--primary,#1e5c46);color:#fff;font-weight:800;padding:9px 16px;font-size:14.5px}",
    ".vmhi-btn-accent{background:var(--accent,#e8a13a);color:#2b1d05}",
    ".vmhi-card-row{border:1.5px solid var(--line,#ddd2bd);border-radius:16px;padding:11px 13px;margin-top:10px;background:#fff}",
    ".vmhi-card-row b{color:var(--primary-dark,#123c2e)}",
    ".vmhi-card-row small{display:block;color:var(--muted,#7a6a55);font-weight:600;margin-top:2px;line-height:1.45}",
    ".vmhi-badge{display:inline-block;margin-top:7px;border-radius:999px;background:var(--accent-soft,#f7e3c2);border:1.5px solid var(--accent,#e8a13a);color:#7a4d05;font-size:12.5px;font-weight:800;padding:3px 10px}",
    ".vmhi-flash{perspective:700px}",
    ".vmhi-flash-inner{position:relative;min-height:132px;transform-style:preserve-3d}",
    ".vmhi-scene-on .vmhi-flash-inner{animation:vmhi-flip 1.5s ease 1s forwards}",
    "@keyframes vmhi-flip{to{transform:rotateY(180deg)}}",
    ".vmhi-face{position:absolute;inset:0;backface-visibility:hidden;-webkit-backface-visibility:hidden;border:2px solid var(--accent,#e8a13a);border-radius:18px;background:var(--cream,#fff8ea);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;padding:14px;text-align:center}",
    ".vmhi-face-back{transform:rotateY(180deg);background:#fff;border-color:var(--primary,#1e5c46)}",
    ".vmhi-face .vmhi-big{font-size:21px;font-weight:800;color:var(--primary-dark,#123c2e)}",
    ".vmhi-caption{min-height:52px;margin:14px 2px 0;font-size:16.5px;font-weight:700;line-height:1.5;color:var(--primary-dark,#123c2e);text-align:center}",
    ".vmhi-progress{height:8px;border-radius:999px;background:var(--surface-2,#f3e9d2);overflow:hidden;margin-top:10px}",
    ".vmhi-progress-bar{height:100%;width:0;background:var(--accent,#e8a13a);border-radius:999px}",
    ".vmhi-controls{display:flex;align-items:center;justify-content:center;gap:10px;margin-top:14px;flex-wrap:wrap}",
    ".vmhi-ctl{border:0;border-radius:999px;background:var(--primary,#1e5c46);color:#fff;font:inherit;font-weight:800;padding:11px 20px;cursor:pointer}",
    ".vmhi-ctl-ghost{background:#fff;color:var(--primary-dark,#123c2e);border:1.5px solid var(--line,#ddd2bd)}",
    ".vmhi-dots{display:flex;gap:7px;justify-content:center;margin-top:13px}",
    ".vmhi-dot{width:11px;height:11px;border-radius:999px;border:0;background:var(--line,#ddd2bd);cursor:pointer;padding:0}",
    ".vmhi-dot-on{background:var(--accent,#e8a13a);transform:scale(1.25)}",
    ".vmhi-steps{margin:18px 0 0;padding-left:22px;line-height:1.65;font-weight:600;color:var(--ink,#2b2118)}",
    ".vmhi-steps li{margin-bottom:7px}",
    // SSS
    ".vmhi-faq{border:1.5px solid var(--line,#ddd2bd);border-radius:18px;background:#fff;margin-bottom:10px;overflow:hidden}",
    ".vmhi-faq summary{cursor:pointer;font-weight:800;color:var(--primary-dark,#123c2e);padding:15px 17px;list-style:none}",
    ".vmhi-faq summary::-webkit-details-marker{display:none}",
    ".vmhi-faq summary::after{content:'▾';float:right;color:var(--accent,#e8a13a)}",
    ".vmhi-faq[open] summary::after{content:'▴'}",
    ".vmhi-faq p{margin:0;padding:0 17px 16px;line-height:1.65;color:var(--ink,#2b2118)}",
    // iletişim
    ".vmhi-label{display:block;font-size:12px;font-weight:800;letter-spacing:.04em;text-transform:uppercase;color:var(--primary-dark,#123c2e);margin:16px 2px 7px}",
    ".vmhi-input,.vmhi-textarea{width:100%;box-sizing:border-box;border:1.5px solid var(--line,#ddd2bd);border-radius:14px;background:var(--cream,#fff8ea);color:var(--ink,#2b2118);padding:11px 13px;font:inherit;font-size:16px;outline:none}",
    ".vmhi-textarea{min-height:104px;resize:vertical;line-height:1.5}",
    ".vmhi-input:focus,.vmhi-textarea:focus{border-color:var(--accent,#e8a13a)}",
    ".vmhi-kind{display:flex;gap:8px;flex-wrap:wrap}",
    ".vmhi-kind button{border-radius:999px;border:1.5px solid var(--line,#ddd2bd);background:var(--cream,#fff8ea);padding:9px 15px;font:inherit;font-weight:800;color:var(--primary-dark,#123c2e);cursor:pointer}",
    ".vmhi-kind button.vmhi-kind-on{background:var(--accent,#e8a13a);border-color:var(--accent,#e8a13a);color:#2b1d05}",
    ".vmhi-legal{margin-top:18px;border:1.5px solid var(--line,#ddd2bd);background:var(--cream,#fff8ea);border-radius:18px;padding:15px 17px;line-height:1.65;font-size:14.5px}",
    ".vmhi-legal b{color:var(--primary-dark,#123c2e)}",
    ".vmhi-actions{display:flex;gap:10px;margin-top:16px;flex-wrap:wrap}",
    ".vmhi-actions .vmhi-ctl{flex:1;min-width:170px}",
    ".vmhi-msg{margin:12px 2px 0;font-weight:700;color:var(--primary,#1e5c46);line-height:1.5}",
    // ilk açılış baloncuğu
    "#vmhi-bubble{position:fixed;z-index:9980;width:min(320px,calc(100vw - 28px));background:#fffdf7;color:#2b2118;border:2px solid var(--accent,#e8a13a);border-radius:20px;box-shadow:0 18px 46px rgba(0,0,0,.38);padding:15px 16px 14px;animation:vmhi-bob 2.2s ease-in-out infinite}",
    "@keyframes vmhi-bob{0%,100%{transform:translateY(0)}50%{transform:translateY(-5px)}}",
    "#vmhi-bubble::after{content:'';position:absolute;left:44px;bottom:-11px;width:18px;height:18px;background:#fffdf7;border-right:2px solid var(--accent,#e8a13a);border-bottom:2px solid var(--accent,#e8a13a);transform:rotate(45deg)}",
    "#vmhi-bubble.vmhi-below::after{bottom:auto;top:-11px;transform:rotate(225deg)}",
    "#vmhi-bubble p{margin:0 26px 10px 0;font-weight:800;line-height:1.45;color:#123c2e}",
    "#vmhi-bubble .vmhi-bubble-btn{border:0;border-radius:999px;background:var(--primary,#1e5c46);color:#fff;font:inherit;font-weight:800;padding:10px 16px;cursor:pointer}",
    "#vmhi-bubble .vmhi-bubble-x{position:absolute;top:8px;right:8px;border:0;background:transparent;font-size:17px;font-weight:800;color:#7a6a55;cursor:pointer;padding:4px 7px}",
    "@media (prefers-reduced-motion:reduce){#vmhi-bubble{animation:none}.vmhi-scene{transition:none}}"
  ].join("\n");
  document.head.appendChild(style);

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function all(sel, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(sel));
  }

  // ---------- hoca isimlerini gizle ----------
  function scrubAuthors() {
    var topics = window.__VM_TOPICS__ || [];
    topics.forEach(function (t) {
      if (!t) return;
      [t.author, t.authorSub].forEach(function (name) {
        name = String(name || "").trim();
        if (name && typeof t.source === "string" && t.source.indexOf(name) >= 0) {
          t.source = t.source.split(name).join("")
            .replace(/\s*[·\-–—]\s*$/g, "").replace(/^\s*[·\-–—]\s*/g, "")
            .replace(/\s{2,}/g, " ").trim();
        }
      });
      t.author = "";
      t.authorSub = "";
    });
    // Konu ve sunum kapağında başlığın altındaki yazar satırı.
    all("article h1").forEach(function (h1) {
      var p = h1.nextElementSibling;
      if (p && p.tagName === "P" && !p.querySelector("[data-word-btn]") &&
          p.textContent.trim().length < 170) {
        p.style.display = "none";
      }
    });
    // Kaynaksız kalan boş kaynak satırı.
    var note = document.getElementById("konu-not");
    if (note) {
      all("p", note).forEach(function (p) {
        if (!p.textContent.trim() && p.className.indexOf("border-t") >= 0) {
          p.style.display = "none";
        }
      });
    }
  }

  // ---------- animasyon sahneleri ----------
  var SCENES = [
    {
      caption: "1. Aradığın kelimeyi ya da konuyu ana aramaya yaz.",
      html: '<div class="vmhi-phone"><h4>Ne arıyorsun?</h4>' +
        '<div class="vmhi-search">🔎 <span class="vmhi-typed">apoptin</span></div>' +
        '<div class="vmhi-result">Tavuk Enfeksiyöz Anemisi<small>Kanatlı Hastalıkları · Etken bölümüne git</small></div></div>'
    },
    {
      caption: "2. Konuyu aç; notu bölüm bölüm oku, sunum moduyla slayt gibi de gezebilirsin.",
      html: '<div class="vmhi-phone"><h4>1. Etken</h4>' +
        '<p class="vmhi-note-text">Apoptin, enfekte hücrede <span class="vmhi-mark">apoptozu</span> başlatır.</p>' +
        '<div class="vmhi-line"></div><div class="vmhi-line vmhi-line-short"></div>' +
        '<div class="vmhi-line"></div><span class="vmhi-btn">🎞️ Sunum modu</span></div>'
    },
    {
      caption: "3. Bir kelimeye bas; kendi açıklamanı yaz ya da “Açıklama yok / Sonra yazarım”ı işaretle.",
      html: '<div class="vmhi-phone"><p class="vmhi-note-text">' +
        '<span class="vmhi-tap"><span class="vmhi-mark">Apoptin</span></span> hücreyi öldüren proteindir.</p>' +
        '<div class="vmhi-pop"><b>Açıklaman</b>' +
        '<div class="vmhi-field">hücreyi öldüren protein</div>' +
        '<div class="vmhi-chips"><span class="vmhi-chip">Açıklama yok</span>' +
        '<span class="vmhi-chip vmhi-chip-on">Sonra yazarım</span></div>' +
        '<span class="vmhi-btn">Not defterine ekle</span></div></div>'
    },
    {
      caption: "4. İfade için kelimeye uzun basıp sürükle; cümle için “Cümle seç”i kullan.",
      html: '<div class="vmhi-phone"><h4>İfade seç</h4>' +
        '<p class="vmhi-note-text"><span class="vmhi-mark">hücreyi öldüren protein</span> olarak bilinir.</p>' +
        '<div class="vmhi-pop"><b>Seçilen ifade</b>' +
        '<div class="vmhi-field">hücreyi öldüren protein</div>' +
        '<span class="vmhi-btn">Not defterine ekle</span></div></div>'
    },
    {
      caption: "5. Eklediklerin not defterinde birikir; açıklaması eksik olanlar rozetle işaretlenir.",
      html: '<div class="vmhi-phone"><h4>📓 Not Defteri</h4>' +
        '<div class="vmhi-card-row"><b>apoptin</b><small>Notum: hücreyi öldüren protein</small></div>' +
        '<div class="vmhi-card-row"><b>kapsid</b><small>Etken bölümü</small>' +
        '<span class="vmhi-badge">⏳ Açıklama bekliyor</span></div></div>'
    },
    {
      caption: "6. Tekrar modunda kartları çevir, bildiklerini işaretle; uygulama sıradakini planlasın.",
      html: '<div class="vmhi-phone"><h4>🔁 Tekrar Modu</h4>' +
        '<div class="vmhi-flash"><div class="vmhi-flash-inner">' +
        '<div class="vmhi-face"><span class="vmhi-big">apoptin</span><small>çevirmek için dokun</small></div>' +
        '<div class="vmhi-face vmhi-face-back"><b>hücreyi öldüren protein</b>' +
        '<span class="vmhi-btn vmhi-btn-accent">Biliyorum ✓</span></div>' +
        '</div></div></div>'
    }
  ];

  var FAQS = [
    ["Bu uygulamayı kimler kullanabilir?",
     "Sadece yönetici tarafından onaylanmış hesaplar girebilir; misafir girişi kapalıdır. Onayın bekliyorsa giriş ekranındaki “Onay durumunu yenile” düğmesini kullanman yeterli."],
    ["Kelime, ifade ve cümle nasıl eklenir?",
     "Kelimeye basınca açılan baloncuktan ekleyebilirsin; istersen kendi açıklamanı da yazarsın. İfade seçmek için ilk kelimeye uzun basıp son kelimeye kadar sürükle. Cümle eklemek için konu içindeki “Cümle seç” düğmesini kullan."],
    ["“Açıklama yok” ve “Sonra yazarım” ne demek?",
     "Açıklama yazmak istemiyorsan “Açıklama yok” işaretli kalır ve kayıt öyle eklenir. “Sonra yazarım”ı işaretlersen kart not defterinde “⏳ Açıklama bekliyor” rozeti alır; açıklamayı sonra defterden ya da kelimenin baloncuğundan tamamlayabilirsin."],
    ["Tekrar kartları nasıl çalışır?",
     "Not defterine eklediklerin tekrar kartına dönüşür. Tekrar modunda kartın ön yüzünü görür, çevirip cevabı kontrol edersin. “Biliyorum” dediklerin daha ileri tarihe, bilemediklerin yakına planlanır."],
    ["Notlarım kaybolur mu? Telefon değiştirirsem ne olur?",
     "Notların, yıldızların ve ilerlemen hesabında saklanır. Aynı Google hesabıyla giriş yaptığında başka cihazda da karşına çıkar."],
    ["Yanlış bir bilgi görürsem ne yapayım?",
     "İletişim bölümünden “Yanlış bilgi”yi seçip ders, konu ve bölümü yazarak bildir. Ne kadar net yazarsan düzeltmesi o kadar hızlı olur."],
    ["Bir içeriğin telif hakkına sahip olduğumu düşünüyorsam?",
     "İletişim bölümünden “Telif bildirimi”ni seçip hangi ders notundan söz ettiğini ve hak sahipliğini kısaca yaz. Bildirim incelenip içerik kaldırılabilir."],
    ["Bu uygulama üniversitenin resmî uygulaması mı?",
     "Hayır. Hatay Mustafa Kemal Üniversitesi Veteriner Fakültesi öğrencileri tarafından kodlanmıştır; resmî bir üniversite uygulaması değildir. İçerikler eğitim amaçlıdır, klinik kararların yerini tutmaz."]
  ];

  // ---------- yardım penceresi ----------
  var backdrop = null, panes = {}, tabs = {}, titleEl = null;
  var anim = { step: 0, playing: false, timer: null, startedAt: 0, elapsed: 0 };
  var sceneEls = [], dotEls = [], captionEl = null, barEl = null, playBtn = null;
  var contactEls = null;

  function buildModal() {
    if (backdrop) return;
    backdrop = el("div");
    backdrop.id = "vmhi-backdrop";
    backdrop.setAttribute("role", "dialog");
    backdrop.setAttribute("aria-modal", "true");
    backdrop.setAttribute("aria-label", "Yardım");
    var card = el("div");
    card.id = "vmhi-card";

    var head = el("div", "vmhi-head");
    titleEl = el("h2", null, "Nasıl Kullanılır");
    var close = el("button", "vmhi-close", "✕");
    close.type = "button";
    close.setAttribute("aria-label", "Kapat");
    close.addEventListener("click", closeModal);
    head.appendChild(titleEl);
    head.appendChild(close);
    card.appendChild(head);

    var tabRow = el("div", "vmhi-tabs");
    [["nasil", "▶ Nasıl Kullanılır"], ["sss", "❓ SSS"], ["iletisim", "✉️ İletişim"]]
      .forEach(function (pair) {
        var b = el("button", "vmhi-tab", pair[1]);
        b.type = "button";
        b.addEventListener("click", function () { showPane(pair[0]); });
        tabs[pair[0]] = b;
        tabRow.appendChild(b);
      });
    card.appendChild(tabRow);

    panes.nasil = buildHowPane();
    panes.sss = buildFaqPane();
    panes.iletisim = buildContactPane();
    Object.keys(panes).forEach(function (k) { card.appendChild(panes[k]); });

    backdrop.appendChild(card);
    backdrop.addEventListener("click", function (e) {
      if (e.target === backdrop) closeModal();
    });
    document.body.appendChild(backdrop);
  }

  function buildHowPane() {
    var pane = el("div", "vmhi-pane");
    pane.appendChild(el("p", "vmhi-lead",
      "13 saniyelik kısa animasyonla uygulamanın temel akışı:"));
    var stage = el("div", "vmhi-stage");
    SCENES.forEach(function (scene) {
      var s = el("div", "vmhi-scene");
      s.innerHTML = scene.html;
      sceneEls.push(s);
      stage.appendChild(s);
    });
    pane.appendChild(stage);
    captionEl = el("p", "vmhi-caption");
    pane.appendChild(captionEl);
    var progress = el("div", "vmhi-progress");
    barEl = el("div", "vmhi-progress-bar");
    progress.appendChild(barEl);
    pane.appendChild(progress);
    var controls = el("div", "vmhi-controls");
    playBtn = el("button", "vmhi-ctl", "⏸ Duraklat");
    playBtn.type = "button";
    playBtn.addEventListener("click", togglePlay);
    var restart = el("button", "vmhi-ctl vmhi-ctl-ghost", "↻ Baştan");
    restart.type = "button";
    restart.addEventListener("click", function () { goStep(0, true); });
    controls.appendChild(playBtn);
    controls.appendChild(restart);
    pane.appendChild(controls);
    var dots = el("div", "vmhi-dots");
    SCENES.forEach(function (_, i) {
      var d = el("button", "vmhi-dot");
      d.type = "button";
      d.setAttribute("aria-label", (i + 1) + ". sahne");
      d.addEventListener("click", function () { goStep(i, anim.playing); });
      dotEls.push(d);
      dots.appendChild(d);
    });
    pane.appendChild(dots);

    var steps = el("ol", "vmhi-steps");
    [
      "Ana aramadan kelimeyi ya da konuyu bul.",
      "Notu oku; istersen sunum modunda slayt gibi gez.",
      "Kelimeye basıp kendi açıklamanla not defterine ekle.",
      "İfade için uzun basıp sürükle, cümle için “Cümle seç”i kullan.",
      "Not defterinde biriktir; “sonra yazarım” dediklerini tamamla.",
      "Tekrar modunda kartlarla pekiştir."
    ].forEach(function (text) { steps.appendChild(el("li", null, text)); });
    pane.appendChild(steps);
    return pane;
  }

  function buildFaqPane() {
    var pane = el("div", "vmhi-pane");
    pane.appendChild(el("p", "vmhi-lead", "Sıkça sorulan sorular:"));
    FAQS.forEach(function (pair) {
      var d = el("details", "vmhi-faq");
      d.appendChild(el("summary", null, pair[0]));
      d.appendChild(el("p", null, pair[1]));
      pane.appendChild(d);
    });
    return pane;
  }

  function currentTopicText() {
    var h1 = document.querySelector("#konu-not h1");
    var chip = document.querySelector("#konu-not > span");
    if (!h1) return "";
    return [chip ? chip.textContent.trim() : "", h1.textContent.trim()]
      .filter(Boolean).join(" · ");
  }

  function buildContactPane() {
    var pane = el("div", "vmhi-pane");
    var lead = el("p", "vmhi-lead");
    lead.innerHTML = "Yanlış bir bilgi, telif hakkı olduğunu düşündüğün bir " +
      "içerik ya da bir önerin varsa buradan bildirim hazırlayabilirsin. " +
      "Doğrudan yazmak istersen: " +
      '<a href="mailto:' + CONTACT_EMAIL + '" style="color:var(--primary,#1e5c46);font-weight:800">' +
      CONTACT_EMAIL + "</a>";
    pane.appendChild(lead);

    pane.appendChild(el("span", "vmhi-label", "Bildirim türü"));
    var kindRow = el("div", "vmhi-kind");
    var kind = "Yanlış bilgi";
    var kindBtns = {};
    ["Yanlış bilgi", "Telif bildirimi", "Öneri / Diğer"].forEach(function (name) {
      var b = el("button", name === kind ? "vmhi-kind-on" : "", name);
      b.type = "button";
      b.addEventListener("click", function () {
        kind = name;
        Object.keys(kindBtns).forEach(function (k) {
          kindBtns[k].classList.toggle("vmhi-kind-on", k === name);
        });
      });
      kindBtns[name] = b;
      kindRow.appendChild(b);
    });
    pane.appendChild(kindRow);

    pane.appendChild(el("span", "vmhi-label", "Ders / konu"));
    var topic = el("input", "vmhi-input");
    topic.type = "text";
    topic.placeholder = "örn. Kanatlı Hastalıkları · Tavuk Enfeksiyöz Anemisi";
    pane.appendChild(topic);

    pane.appendChild(el("span", "vmhi-label", "Açıklama"));
    var desc = el("textarea", "vmhi-textarea");
    desc.placeholder = "Yanlışlığın ya da telif iddianın ne olduğunu, " +
      "hangi bölümde geçtiğini kısaca yaz…";
    pane.appendChild(desc);

    pane.appendChild(el("span", "vmhi-label", "Sana dönüş için e-postan (isteğe bağlı)"));
    var mail = el("input", "vmhi-input");
    mail.type = "email";
    mail.placeholder = "ornek@eposta.com";
    pane.appendChild(mail);

    var legal = el("div", "vmhi-legal");
    legal.innerHTML = "<b>Yasal uyarı:</b> Bu uygulama Hatay Mustafa Kemal " +
      "Üniversitesi Veteriner Fakültesi öğrencileri tarafından kodlanmıştır; " +
      "resmî bir üniversite uygulaması değildir. İçerikler yalnızca eğitim " +
      "amaçlıdır. Bir ders notunun telif hakkına sahip olduğunuzu " +
      "düşünüyorsanız, içeriğin kaldırılması için lütfen " +
      '<a href="mailto:' + CONTACT_EMAIL + '" style="color:var(--primary,#1e5c46);font-weight:800">' +
      CONTACT_EMAIL + "</a> adresinden bizimle iletişime " +
      "geçin; bildiriminiz incelenip gerekli işlem yapılır.";
    pane.appendChild(legal);

    var actions = el("div", "vmhi-actions");
    var copyBtn = el("button", "vmhi-ctl vmhi-ctl-ghost", "📋 Bildirim metnini kopyala");
    copyBtn.type = "button";
    actions.appendChild(copyBtn);
    var sendBtn = null;
    if (CONTACT_EMAIL) {
      sendBtn = el("button", "vmhi-ctl", "✉️ E-posta ile gönder");
      sendBtn.type = "button";
      actions.appendChild(sendBtn);
    }
    pane.appendChild(actions);
    var msg = el("p", "vmhi-msg");
    pane.appendChild(msg);

    function reportText() {
      var lines = [
        "Veteriner Akademi bildirimi",
        "Tür: " + kind,
        "Ders / konu: " + (topic.value.trim() || "(belirtilmedi)"),
        "Açıklama: " + (desc.value.trim() || "(belirtilmedi)")
      ];
      if (mail.value.trim()) lines.push("Dönüş e-postası: " + mail.value.trim());
      return lines.join("\n");
    }
    function valid() {
      if (desc.value.trim()) return true;
      msg.textContent = "Önce açıklama alanına bildirimin ne olduğunu yaz.";
      desc.focus();
      return false;
    }
    copyBtn.addEventListener("click", function () {
      if (!valid()) return;
      var text = reportText();
      function done() {
        msg.textContent = CONTACT_EMAIL
          ? "Bildirim metni kopyalandı."
          : "Bildirim metni kopyalandı; uygulama yöneticisine iletebilirsin.";
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done).catch(function () {
          fallbackCopy(text); done();
        });
      } else {
        fallbackCopy(text); done();
      }
    });
    if (sendBtn) {
      sendBtn.addEventListener("click", function () {
        if (!valid()) return;
        var subject = "Veteriner Akademi · " + kind +
          (topic.value.trim() ? " · " + topic.value.trim() : "");
        location.href = "mailto:" + CONTACT_EMAIL +
          "?subject=" + encodeURIComponent(subject) +
          "&body=" + encodeURIComponent(reportText());
      });
    }
    contactEls = { topic: topic, msg: msg };
    return pane;
  }

  function fallbackCopy(text) {
    var ta = el("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand("copy"); } catch (e) {}
    ta.remove();
  }

  var TITLES = { nasil: "Nasıl Kullanılır", sss: "Sıkça Sorulan Sorular", iletisim: "İletişim" };
  function showPane(name) {
    Object.keys(panes).forEach(function (k) {
      panes[k].classList.toggle("vmhi-pane-on", k === name);
      tabs[k].classList.toggle("vmhi-tab-on", k === name);
    });
    titleEl.textContent = TITLES[name];
    if (name === "nasil") goStep(0, true);
    else stopAnim();
    if (name === "iletisim" && contactEls && !contactEls.topic.value) {
      contactEls.topic.value = currentTopicText();
    }
  }
  function openModal(name) {
    buildModal();
    backdrop.classList.add("vmhi-open");
    backdrop.scrollTop = 0;
    showPane(name || "nasil");
  }
  function closeModal() {
    if (!backdrop) return;
    backdrop.classList.remove("vmhi-open");
    stopAnim();
  }
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") closeModal();
  });

  // ---------- animasyon oynatıcı ----------
  function renderStep() {
    sceneEls.forEach(function (s, i) {
      s.classList.toggle("vmhi-scene-on", i === anim.step);
    });
    dotEls.forEach(function (d, i) {
      d.classList.toggle("vmhi-dot-on", i === anim.step);
    });
    captionEl.textContent = SCENES[anim.step].caption;
    updateBar();
    playBtn.textContent = anim.playing ? "⏸ Duraklat"
      : (anim.step === SCENES.length - 1 && anim.elapsed >= STEP_MS
        ? "↻ Tekrar izle" : "▶ Oynat");
  }
  function updateBar() {
    var total = SCENES.length * STEP_MS;
    var done = anim.step * STEP_MS + Math.min(anim.elapsed, STEP_MS);
    barEl.style.width = Math.min(100, done / total * 100) + "%";
  }
  function tick() {
    if (!anim.playing) return;
    anim.elapsed = Date.now() - anim.startedAt;
    if (anim.elapsed >= STEP_MS) {
      if (anim.step >= SCENES.length - 1) {
        anim.elapsed = STEP_MS;
        anim.playing = false;
        renderStep();
        return;
      }
      anim.step += 1;
      anim.elapsed = 0;
      anim.startedAt = Date.now();
      renderStep();
    } else {
      updateBar();
    }
    anim.timer = setTimeout(tick, 90);
  }
  function goStep(step, play) {
    clearTimeout(anim.timer);
    anim.step = step;
    anim.elapsed = 0;
    anim.startedAt = Date.now();
    anim.playing = !!play &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    renderStep();
    if (anim.playing) anim.timer = setTimeout(tick, 90);
  }
  function stopAnim() {
    clearTimeout(anim.timer);
    if (anim.playing) {
      anim.elapsed = Date.now() - anim.startedAt;
      anim.playing = false;
      if (playBtn) renderStep();
    }
  }
  function togglePlay() {
    if (anim.playing) { stopAnim(); return; }
    if (anim.step === SCENES.length - 1 && anim.elapsed >= STEP_MS) {
      goStep(0, true);
      return;
    }
    anim.playing = true;
    anim.startedAt = Date.now() - anim.elapsed;
    renderStep();
    anim.timer = setTimeout(tick, 90);
  }

  // ---------- sol menü bölümü ----------
  function ensureMenu() {
    var aside = document.querySelector(".pc-menu aside");
    if (!aside) return;
    var section = document.getElementById("vmhi-menu");
    if (!section) {
      section = el("div");
      section.id = "vmhi-menu";
      section.appendChild(el("h3", null, "Yardım"));
      [
        ["▶️", "Nasıl Kullanılır", "13 saniyelik animasyon", "nasil"],
        ["❓", "Sıkça Sorulan Sorular", "Hesap, kartlar, telif…", "sss"],
        ["✉️", "İletişim", "Yanlış bilgi / telif bildirimi", "iletisim"]
      ].forEach(function (item) {
        var b = el("button", "vmhi-menu-btn");
        b.type = "button";
        var ico = el("span", "vmhi-ico", item[0]);
        var grow = el("span", "vmhi-grow");
        grow.appendChild(document.createTextNode(item[1]));
        grow.appendChild(el("span", "vmhi-sub", item[2]));
        b.appendChild(ico);
        b.appendChild(grow);
        b.appendChild(el("span", null, "›"));
        b.addEventListener("click", function () { openModal(item[3]); });
        section.appendChild(b);
      });
    }
    var footer = document.getElementById("vm-menu-footer");
    if (section.parentNode !== aside) {
      if (footer && footer.parentNode === aside) aside.insertBefore(section, footer);
      else aside.appendChild(section);
    } else if (footer && footer.parentNode === aside &&
        section.nextElementSibling !== footer) {
      aside.insertBefore(section, footer);
    }
  }

  // ---------- ilk açılış baloncuğu ----------
  var bubble = null;
  function bubbleSeen() {
    try { return !!localStorage.getItem(BUBBLE_KEY); } catch (e) { return true; }
  }
  function markBubbleSeen() {
    try { localStorage.setItem(BUBBLE_KEY, "1"); } catch (e) {}
    if (bubble) { bubble.remove(); bubble = null; }
  }
  function ensureBubble() {
    if (bubbleSeen()) return;
    var input = document.querySelector('input[aria-label="Ders notunda ara"]');
    var boot = document.getElementById("vm-boot");
    // Menü ya da liste sayfası açıkken baloncuk üstlerine binmesin.
    if (document.querySelector('[aria-label="Ders menüsü"][aria-modal="true"]') ||
        document.querySelector("#vmhi-course.vmhi-course-open")) {
      if (bubble) bubble.style.display = "none";
      return;
    }
    if (!input || (boot && boot.offsetParent !== null &&
        getComputedStyle(boot).display !== "none")) {
      if (bubble) bubble.style.display = "none";
      return;
    }
    if (!bubble) {
      bubble = el("div");
      bubble.id = "vmhi-bubble";
      bubble.setAttribute("role", "note");
      var x = el("button", "vmhi-bubble-x", "✕");
      x.type = "button";
      x.setAttribute("aria-label", "Baloncuğu kapat");
      x.addEventListener("click", markBubbleSeen);
      var p = el("p", null, "👋 İlk kez mi buradasın? Bu uygulamayı nasıl kullanabilirim diyorsan:");
      var btn = el("button", "vmhi-bubble-btn", "▶ 13 saniyelik animasyonu izle");
      btn.type = "button";
      btn.addEventListener("click", function () {
        markBubbleSeen();
        openModal("nasil");
      });
      bubble.appendChild(x);
      bubble.appendChild(p);
      bubble.appendChild(btn);
      document.body.appendChild(bubble);
    }
    var r = input.getBoundingClientRect();
    if (r.width === 0 || r.bottom < 0 || r.top > window.innerHeight) {
      bubble.style.display = "none";
      return;
    }
    bubble.style.display = "";
    var bw = Math.min(320, window.innerWidth - 28);
    var left = Math.max(14, Math.min(r.left, window.innerWidth - bw - 14));
    bubble.style.left = left + "px";
    var bh = bubble.offsetHeight || 130;
    if (r.top - bh - 18 > 8) {
      bubble.classList.remove("vmhi-below");
      bubble.style.top = (r.top - bh - 16) + "px";
    } else {
      bubble.classList.add("vmhi-below");
      bubble.style.top = (r.bottom + 16) + "px";
    }
  }
  window.addEventListener("scroll", ensureBubble, true);
  window.addEventListener("resize", ensureBubble);

  // ---------- gözlemci ----------
  var scheduled = false;
  function enhanceAll() {
    scheduled = false;
    try { scrubAuthors(); } catch (e) {}
    try { ensureMenu(); } catch (e) {}
    try { ensureBubble(); } catch (e) {}
  }
  function schedule() {
    if (scheduled) return;
    scheduled = true;
    setTimeout(enhanceAll, 200);
  }
  new MutationObserver(schedule).observe(document.documentElement, {
    childList: true, subtree: true
  });
  setInterval(enhanceAll, 900);
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", schedule);
  } else {
    schedule();
  }
})();

// Menü sayfaları: sol menüde Dersler, Sunum, Çalışma ve Araçlar
// başlıklarına basınca alt menü açılmak yerine sayfada liste açılır.
// Telefonda tek sıra, PC'de iki sütun; her satırda başlık, altında
// kısa açıklama ve sağda ok olur. Satıra basınca menüdeki asıl
// düğme tetiklenir, uygulama davranışı aynen korunur.
(function () {
  "use strict";
  if (window.__VM_COURSE_GRID__) return;
  window.__VM_COURSE_GRID__ = true;

  var DESCS = {
    "İlerleme Haritası": ["🗺️", "Konu konu ne kadar çalıştığını gör"],
    "Boşluk Doldurma": ["✏️", "Kritik kelimeleri boş bırakılmış metinle tekrar et"],
    "İki Konuyu Karşılaştır": ["⚖️", "İki konuyu yan yana koy, farkları gör"],
    "Vaka Modu": ["🩺", "Vakayı oku, tanıyı adım adım bul"],
    "Quiz Modu": ["❓", "Konu sorularıyla kendini test et"],
    "Ayırıcı Tanı": ["🔍", "Belirtiden olası hastalıklara git"],
    "Konu Özeti": ["📄", "Konunun kritik maddelerini tek sayfada gör"],
    "Görselden Tanıma Kartları": ["🖼️", "Fotoğrafa bak, ne olduğunu söyle"],
    "Şemada Kendini Test Et": ["🧩", "Şema üzerindeki etiketleri tahmin et"],
    "Yanlışlarım": ["❌", "Yanlış yaptığın soruları tekrar çöz"],
    "Yıldızlılar": ["⭐", "Yıldızladığın cümle ve kelimeler"],
    "Sınav Geri Sayımı ve Plan": ["📅", "Sınav tarihleri ve çalışma planın"],
    "Çalışma Sayacı": ["⏱️", "25 dakikalık odak sayacı"],
    "Özet Çıktısı (Yazdır / PDF)": ["🖨️", "Yazdır ya da PDF olarak kaydet"],
    "Uygulama Gibi Kullan": ["📱", "Ana ekrana ekleyip uygulama gibi aç"],
    "Görsel Galerisi": ["🖼️", "Bütün konu görselleri bir arada"],
    "Kısaltmalar Sözlüğü": ["🔤", "Kısaltmaların açılımı"],
    "En Çok Geçen Terimler": ["📊", "Notlarda en sık geçen kelimeler"],
    "Doz Hesaplayıcı": ["💊", "Ağırlığa göre ilaç dozu hesapla"],
    "Normal Değerler": ["🧪", "Türlere göre laboratuvar değerleri"],
    "İçerik Kontrolü": ["✅", "Konulardaki eksik ve hataları denetle"]
  };

  /* Hangi araç hangi bölümde: geri tuşu, aracın bölüm listesine
     dönsün diye. origin, kullanıcının en son hangi listeden
     geldiğini tutar; geri tuşu ona göre davranır. */
  var GROUPS = {
    "Çalışma": ["İlerleme Haritası", "Boşluk Doldurma",
      "İki Konuyu Karşılaştır", "Vaka Modu", "Quiz Modu",
      "Ayırıcı Tanı", "Konu Özeti", "Görselden Tanıma Kartları",
      "Şemada Kendini Test Et", "Yanlışlarım", "Yıldızlılar",
      "Sınav Geri Sayımı ve Plan", "Çalışma Sayacı"],
    "Araçlar": ["Özet Çıktısı (Yazdır / PDF)", "Uygulama Gibi Kullan",
      "Görsel Galerisi", "Kısaltmalar Sözlüğü",
      "En Çok Geçen Terimler", "Doz Hesaplayıcı", "Normal Değerler",
      "İçerik Kontrolü"]
  };
  function groupOf(label) {
    for (var g in GROUPS) {
      if (GROUPS[g].indexOf(label) >= 0) return g;
    }
    return "";
  }
  var origin = null;

  var style = document.createElement("style");
  style.textContent = [
    /* Alt menü yok artık: başlık okları hep sağı gösterir. */
    ".pc-menu aside button[aria-expanded] > svg:last-child{",
    "  transform:rotate(-90deg) !important}",
    /* Alt menü kapları sol menüde hiç görünmez; listeler sayfa
       olarak açılır. Kaplar DOM'da durur, içindeki asıl düğmeler
       programla tıklanmaya devam eder. */
    /* Yalnızca alt menü kapları: ızgara kapları ve Sunum listesi.
       Sunum kapalıyken sonraki kutu Dersler bölümüdür, o gizlenmez. */
    ".pc-menu aside button[aria-expanded] + div[class*=\'grid-rows-\']{",
    "  display:none !important}",
    ".pc-menu aside button[aria-expanded] + div.fade-in{",
    "  display:none !important}",
    "#vmhi-course{position:fixed;inset:0;z-index:45;display:none;overflow-y:auto;",
    "  background:linear-gradient(165deg,var(--cream,#fff8ea),var(--surface,#fffdf7) 55%)}",
    "#vmhi-course.vmhi-course-open{display:block}",
    "body:has(#vmhi-course.vmhi-course-open) #vmhi-bubble{display:none !important}",
    "@media (min-width:1024px){#vmhi-course{left:288px}}",
    "@media (min-width:1280px){#vmhi-course{left:304px}}",
    ".vmhi-course-head{position:sticky;top:0;z-index:2;display:flex;align-items:center;gap:10px;",
    "  padding:calc(12px + env(safe-area-inset-top,0px)) clamp(14px,3vw,34px) 10px;",
    "  background:color-mix(in srgb,var(--surface,#fffdf7) 88%,transparent);",
    "  backdrop-filter:blur(10px);border-bottom:1px solid var(--line,#ddd2bd)}",
    ".vmhi-course-close{border:0;border-radius:999px;background:var(--surface-2,#f3e9d2);",
    "  width:38px;height:38px;font-size:17px;font-weight:800;cursor:pointer;",
    "  color:var(--ink,#2b2118);flex-shrink:0}",
    ".vmhi-course-titles{flex:1;min-width:0}",
    ".vmhi-course-titles h2{margin:0;font-size:clamp(18px,2.4vw,24px);line-height:1.2;",
    "  color:var(--primary-dark,#123c2e);overflow-wrap:anywhere}",
    ".vmhi-course-titles p{margin:2px 0 0;font-weight:700;font-size:12.5px;",
    "  color:var(--muted,#7a6a55)}",
    ".vmhi-course-search{width:min(260px,40vw);box-sizing:border-box;",
    "  border:1.5px solid var(--line,#ddd2bd);border-radius:999px;",
    "  background:var(--cream,#fff8ea);color:var(--ink,#2b2118);",
    "  padding:8px 14px;font:inherit;font-size:16px;outline:none}",
    ".vmhi-course-search:focus{border-color:var(--accent,#e8a13a)}",
    /* Liste: telefonda tek sıra, PC'de iki sütun. */
    ".vmhi-course-grid{display:grid;gap:9px;max-width:980px;margin:0 auto;",
    "  padding:14px clamp(14px,3vw,34px) calc(26px + env(safe-area-inset-bottom,0px));",
    "  grid-template-columns:minmax(0,1fr)}",
    "@media (min-width:1024px){.vmhi-course-grid{",
    "  grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;padding-top:20px}}",
    ".vmhi-row-card{display:flex;align-items:center;gap:11px;width:100%;",
    "  box-sizing:border-box;text-align:left;border:1.5px solid var(--line,#ddd2bd);",
    "  background:var(--surface,#fffdf7);border-radius:16px;padding:11px 13px;",
    "  font:inherit;cursor:pointer;box-shadow:0 3px 10px rgba(43,33,24,.05);",
    "  transition:border-color .15s,transform .12s,background .15s}",
    ".vmhi-row-card:hover{border-color:var(--accent,#e8a13a);background:var(--cream,#fff8ea)}",
    ".vmhi-row-card:active{transform:scale(.985)}",
    ".vmhi-row-ico{display:inline-flex;align-items:center;justify-content:center;",
    "  width:34px;height:34px;border-radius:11px;flex-shrink:0;font-size:16px;",
    "  background:var(--surface-2,#f3e9d2);color:var(--primary-dark,#123c2e);font-weight:800}",
    ".vmhi-row-num{background:var(--primary,#1e5c46);color:#fff8ea;font-size:13.5px}",
    ".vmhi-row-text{flex:1;min-width:0}",
    ".vmhi-row-title{display:block;font-weight:800;line-height:1.3;",
    "  color:var(--primary-dark,#123c2e);font-size:14.5px;overflow-wrap:anywhere}",
    "@media (min-width:1024px){.vmhi-row-title{font-size:15.5px}}",
    ".vmhi-row-desc{display:block;margin-top:1px;font-size:12.5px;line-height:1.45;",
    "  color:var(--muted,#7a6a55);display:-webkit-box;-webkit-line-clamp:2;",
    "  -webkit-box-orient:vertical;overflow:hidden}",
    ".vmhi-row-badge{flex-shrink:0;border-radius:999px;background:var(--primary,#1e5c46);",
    "  color:#fff;font-size:12px;font-weight:800;padding:2px 9px}",
    ".vmhi-row-arrow{flex-shrink:0;font-size:19px;font-weight:800;",
    "  color:var(--muted,#7a6a55);line-height:1}",
    ".vmhi-row-all{border:2px solid var(--accent,#e8a13a);background:var(--accent-soft,#f7e3c2)}",
    ".vmhi-course-empty{grid-column:1/-1;text-align:center;font-weight:700;",
    "  color:var(--muted,#7a6a55);padding:30px 10px}"
  ].join("\n");
  document.head.appendChild(style);

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function norm(s) {
    return String(s || "").toLocaleLowerCase("tr").replace(/\s+/g, " ").trim();
  }
  function topicsOf(course) {
    return (window.__VM_TOPICS__ || []).filter(function (t) {
      return t && t.course === course;
    });
  }
  function courseNames() {
    var seen = [], map = {};
    (window.__VM_TOPICS__ || []).forEach(function (t) {
      if (t && t.course && !map[t.course]) { map[t.course] = true; seen.push(t.course); }
    });
    return seen;
  }
  function cleanIntro(topic) {
    return String(topic.intro || "")
      .replace(/\*\*([^*]+)\*\*/g, "$1")
      .replace(/\s+/g, " ").trim();
  }

  var overlay = null, gridEl = null, titleEl = null, subEl = null,
      searchEl = null, backBtn = null;
  var state = { page: "", section: "", course: "", mode: "ders",
      headerBtn: null, homeBtn: null };
  var bypass = false;

  function build() {
    if (overlay) return;
    overlay = el("div");
    overlay.id = "vmhi-course";
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-label", "Menü sayfası");
    var head = el("div", "vmhi-course-head");
    backBtn = el("button", "vmhi-course-close", "✕");
    backBtn.type = "button";
    backBtn.setAttribute("aria-label", "Kapat");
    backBtn.addEventListener("click", function () {
      if (state.page === "topics") {
        openCourses(state.mode, state.headerBtn, state.homeBtn);
      } else if (state.homeBtn) {
        /* Liste, bir ekranın geri tuşuyla açıldı: buradan geri,
           aramaya (ana ekrana) gider. */
        var hb = state.homeBtn;
        state.homeBtn = null;
        origin = null;
        closeCourse();
        clickOriginal(hb);
      } else closeCourse();
    });
    var titles = el("div", "vmhi-course-titles");
    titleEl = el("h2");
    subEl = el("p");
    titles.appendChild(titleEl);
    titles.appendChild(subEl);
    searchEl = el("input", "vmhi-course-search");
    searchEl.type = "search";
    searchEl.placeholder = "Ara…";
    searchEl.setAttribute("aria-label", "Listede ara");
    searchEl.addEventListener("input", function () { render(searchEl.value); });
    head.appendChild(backBtn);
    head.appendChild(titles);
    head.appendChild(searchEl);
    gridEl = el("div", "vmhi-course-grid");
    overlay.appendChild(head);
    overlay.appendChild(gridEl);
    document.body.appendChild(overlay);
  }
  function showPage() {
    build();
    backBtn.textContent =
      (state.page === "topics" || state.homeBtn) ? "←" : "✕";
    backBtn.setAttribute("aria-label",
      state.page === "topics" ? "Derslere dön"
        : state.homeBtn ? "Aramaya dön" : "Kapat");
    searchEl.value = "";
    render("");
    overlay.classList.add("vmhi-course-open");
    overlay.scrollTop = 0;
  }
  function closeCourse() {
    if (overlay) overlay.classList.remove("vmhi-course-open");
  }
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") closeCourse();
  });

  function rowCard(item) {
    var card = el("button", "vmhi-row-card" + (item.all ? " vmhi-row-all" : ""));
    card.type = "button";
    card.appendChild(el("span",
      "vmhi-row-ico" + (item.num ? " vmhi-row-num" : ""), item.icon));
    var text = el("span", "vmhi-row-text");
    text.appendChild(el("span", "vmhi-row-title", item.title));
    if (item.desc) text.appendChild(el("span", "vmhi-row-desc", item.desc));
    card.appendChild(text);
    if (item.badge) card.appendChild(el("span", "vmhi-row-badge", item.badge));
    card.appendChild(el("span", "vmhi-row-arrow", "›"));
    card.addEventListener("click", item.onClick);
    return card;
  }
  function renderList(items, filter) {
    var q = norm(filter);
    gridEl.innerHTML = "";
    var shown = 0;
    items.forEach(function (item) {
      if (q && norm(item.title + " " + (item.desc || "")).indexOf(q) < 0) return;
      shown++;
      gridEl.appendChild(rowCard(item));
    });
    if (!shown) {
      gridEl.appendChild(el("p", "vmhi-course-empty", "Aramaya uyan bir şey yok."));
    }
  }
  function render(filter) {
    if (state.page === "courses") renderCourses(filter);
    else if (state.page === "topics") renderTopics(filter);
    else if (state.page === "section") renderSection(filter);
  }

  // ---------- dersler / sunum: önce ders listesi ----------
  function openCourses(mode, headerBtn, homeBtn) {
    build();
    state = { page: "courses", section: "", course: "",
              mode: mode, headerBtn: headerBtn, homeBtn: homeBtn || null };
    titleEl.textContent = mode === "sunum" ? "Sunum" : "Dersler";
    subEl.textContent = mode === "sunum"
      ? "Önce ders, sonra konu seç" : "Ders seç, konuları gör";
    showPage();
  }
  function renderCourses(filter) {
    var items = courseNames().map(function (course, i) {
      var topics = topicsOf(course);
      var first = topics.slice(0, 3).map(function (t) { return t.title; }).join(" · ");
      return {
        icon: String(i + 1), num: true, title: course,
        desc: topics.length + " konu" + (first ? " · " + first : ""),
        onClick: function () { openTopics(course); }
      };
    });
    renderList(items, filter);
  }
  function openTopics(course, homeBtn) {
    build();
    if (homeBtn !== undefined) state.homeBtn = homeBtn;
    state.page = "topics";
    state.course = course;
    titleEl.textContent = course;
    subEl.textContent = topicsOf(course).length + " konu" +
      (state.mode === "sunum" ? "  ·  sunum için konu seç" : "  ·  baştan itibaren");
    showPage();
  }
  function renderTopics(filter) {
    var items = [];
    if (state.mode === "sunum" && !norm(filter)) {
      items.push({
        icon: "🎞️", title: "Tüm konular", all: true,
        desc: "Dersi baştan sunumda aç",
        onClick: function () {
          origin = { kind: "topics", course: state.course, mode: state.mode };
          openSunum(null);
        }
      });
    }
    topicsOf(state.course).forEach(function (topic, i) {
      var sections = (topic.sections || []).length;
      var desc = cleanIntro(topic);
      items.push({
        icon: String(i + 1), num: true, title: topic.title,
        desc: (desc ? desc + " " : "") +
          "(" + (sections ? sections + " bölüm" : "konuyu aç") +
          (state.mode === "sunum" ? ", sunumda aç" : "") + ")",
        onClick: function () {
          origin = { kind: "topics", course: state.course, mode: state.mode };
          if (state.mode === "sunum") openSunum(topic);
          else openDers(topic);
        }
      });
    });
    renderList(items, filter);
  }

  // ---------- çalışma / araçlar: bölüm listesi ----------
  function sectionItems(headerBtn) {
    if (!headerBtn) return [];
    var box = headerBtn.parentElement;
    if (!box) return [];
    var btns = box.querySelectorAll("button");
    var items = [];
    for (var i = 0; i < btns.length; i++) {
      if (btns[i] === headerBtn) continue;
      var spans = btns[i].querySelectorAll("span");
      var label = spans.length ? spans[0].textContent.trim()
        : btns[i].textContent.replace(/\s+/g, " ").trim();
      var badge = "";
      if (spans.length > 1 && /^\d+$/.test(spans[1].textContent.trim())) {
        badge = spans[1].textContent.trim();
      }
      if (label) items.push({ label: label, badge: badge, btn: btns[i] });
    }
    return items;
  }
  function openSection(section, headerBtn, homeBtn) {
    build();
    state = { page: "section", section: section, course: "",
              mode: "ders", headerBtn: headerBtn, homeBtn: homeBtn || null };
    titleEl.textContent = section;
    subEl.textContent = section === "Çalışma"
      ? "Çalışma araçları" : "Yardımcı araçlar";
    showPage();
  }
  function renderSection(filter) {
    var items = sectionItems(state.headerBtn).map(function (it) {
      var info = DESCS[it.label] || ["•", ""];
      return {
        icon: info[0], title: it.label, desc: info[1], badge: it.badge,
        onClick: function () {
          origin = { kind: "section", section: state.section };
          closeCourse();
          clickOriginal(it.btn);
        }
      };
    });
    renderList(items, filter);
  }

  // ---------- asıl düğmeleri tetikleme ----------
  function asideButtons() {
    var aside = document.querySelector(".pc-menu aside");
    return aside ? Array.prototype.slice.call(aside.querySelectorAll("button")) : [];
  }
  function buttonHasTitle(btn, title) {
    var spans = btn.querySelectorAll("span");
    for (var i = 0; i < spans.length; i++) {
      if (spans[i].textContent.trim() === title) return true;
    }
    return btn.textContent.replace(/\s+/g, " ").trim().indexOf(title) === 0;
  }
  function findCourseButton(course, ders) {
    var btns = asideButtons();
    for (var i = 0; i < btns.length; i++) {
      if (btns[i].textContent.replace(/\s+/g, " ").trim() !== course) continue;
      if (ders === btns[i].hasAttribute("aria-expanded")) return btns[i];
    }
    return null;
  }
  function findTopicButton(title, requireDefa) {
    var scopes = [];
    var courseBtn = findCourseButton(state.course, true);
    if (courseBtn && courseBtn.parentElement) scopes.push(courseBtn.parentElement);
    var aside = document.querySelector(".pc-menu aside");
    if (aside) scopes.push(aside);
    for (var s = 0; s < scopes.length; s++) {
      var btns = scopes[s].querySelectorAll("button");
      for (var i = 0; i < btns.length; i++) {
        var hasDefa = btns[i].textContent.indexOf("defa") >= 0;
        if (requireDefa !== hasDefa) continue;
        if (buttonHasTitle(btns[i], title)) return btns[i];
      }
    }
    return null;
  }
  function clickOriginal(btn) {
    bypass = true;
    btn.click();
    bypass = false;
  }
  function openDers(topic) {
    var btn = findTopicButton(topic.title, true);
    closeCourse();
    if (btn) { clickOriginal(btn); return; }
    var courseBtn = findCourseButton(state.course, true);
    if (courseBtn) clickOriginal(courseBtn);
    setTimeout(function () {
      var retry = findTopicButton(topic.title, true);
      if (retry) clickOriginal(retry);
    }, 350);
  }
  function sunumSelectedCourse() {
    var aside = document.querySelector(".pc-menu aside");
    if (!aside) return "";
    var ps = aside.querySelectorAll("p");
    for (var i = 0; i < ps.length; i++) {
      var t = ps[i].textContent.replace(/\s+/g, " ").trim();
      if (t.indexOf("2. Konu seç") === 0) {
        return t.replace(/^2\. Konu seç\s*·\s*/, "");
      }
    }
    return "";
  }
  function openSunum(topic) {
    closeCourse();
    var wanted = topic ? topic.title : "Tüm konular";
    function pressTopic() {
      var btn = findTopicButton(wanted, false);
      if (btn) clickOriginal(btn);
    }
    function pressCourseThenTopic() {
      var courseBtn = findCourseButton(state.course, false);
      if (courseBtn) clickOriginal(courseBtn);
      setTimeout(pressTopic, 300);
    }
    var selected = sunumSelectedCourse();
    if (selected === state.course) { pressTopic(); return; }
    if (selected) {
      // Başka ders seçili: önce ders listesine dön.
      var btns = asideButtons();
      for (var i = 0; i < btns.length; i++) {
        if (btns[i].textContent.replace(/\s+/g, " ").trim() === "Derslere dön") {
          clickOriginal(btns[i]);
          break;
        }
      }
      setTimeout(pressCourseThenTopic, 200);
      return;
    }
    // Sunum bölümünü aç, dersi seç, konu düğmesi belirince bas.
    if (state.headerBtn &&
        state.headerBtn.getAttribute("aria-expanded") !== "true") {
      clickOriginal(state.headerBtn);
    }
    setTimeout(pressCourseThenTopic, 120);
  }

  /* ---------- geri tuşu: geldiğin listeye dön ---------- */
  var BACK_LABELS = ["Aramaya dön", "Araçlara dön",
                     "Çalışmaya dön", "Konulara dön"];
  function headerButtonFor(name) {
    var btns = asideButtons();
    for (var i = 0; i < btns.length; i++) {
      var t = btns[i].textContent.replace(/\s+/g, " ").trim();
      if (t === name) return btns[i];
      if (name === "Sunum" && btns[i].hasAttribute("aria-expanded") &&
          t.indexOf("Sunum") === 0) return btns[i];
    }
    return null;
  }
  /* Geri düğmesi şu an hangi listeye dönmeli? Araç ekranı bölüm
     listesine, konu ekranı dersin konu listesine döner. İkisi de
     değilse null: düğme eskisi gibi aramaya gider. */
  function backTarget(btn) {
    if (!btn.closest) return null;
    var main = btn.closest("main");
    if (!main) return null;
    var note = main.querySelector("#konu-not");
    if (note) {
      var titleEl2 = note.querySelector("h1");
      if (!titleEl2) return null;
      var title = titleEl2.textContent.replace(/\s+/g, " ").trim();
      var topics = window.__VM_TOPICS__ || [];
      for (var i = 0; i < topics.length; i++) {
        if (topics[i] && topics[i].title === title) {
          var mode = (origin && origin.kind === "topics" &&
                      origin.course === topics[i].course)
            ? (origin.mode || "ders") : "ders";
          return { course: topics[i].course, mode: mode,
                   label: "Konulara dön" };
        }
      }
      return null;
    }
    var h1 = main.querySelector("h1");
    if (!h1) return null;
    var group = groupOf(h1.textContent.replace(/\s+/g, " ").trim());
    if (!group) return null;
    return { section: group,
             label: group === "Araçlar" ? "Araçlara dön" : "Çalışmaya dön" };
  }
  function relabelBackButtons() {
    var btns = document.querySelectorAll("main button");
    for (var i = 0; i < btns.length; i++) {
      var text = btns[i].textContent.replace(/\s+/g, " ").trim();
      if (BACK_LABELS.indexOf(text) < 0) continue;
      var target = backTarget(btns[i]);
      var label = target ? target.label : "Aramaya dön";
      if (text === label) continue;
      var nodes = btns[i].childNodes;
      for (var j = 0; j < nodes.length; j++) {
        if (nodes[j].nodeType === 3 &&
            BACK_LABELS.indexOf(nodes[j].nodeValue.trim()) >= 0) {
          nodes[j].nodeValue = " " + label;
        }
      }
      btns[i].setAttribute("aria-label", label);
    }
  }
  var relabelQueued = false;
  function queueRelabel() {
    if (relabelQueued) return;
    relabelQueued = true;
    requestAnimationFrame(function () {
      relabelQueued = false;
      relabelBackButtons();
    });
  }
  new MutationObserver(queueRelabel).observe(document.body, {
    childList: true, subtree: true
  });
  relabelBackButtons();

  // Mobil alt çubuk için açık gezinme arayüzü.
  // Gizlenmiş React menü düğmelerine programatik click göndermek yerine
  // aynı liste ekranlarını doğrudan açar; eski menü akışı korunur.
  window.__VM_NAV__ = {
    openCourses: function (mode) {
      var name = mode === "sunum" ? "Sunum" : "Dersler";
      openCourses(mode === "sunum" ? "sunum" : "ders", headerButtonFor(name), null);
    },
    openSection: function (section) {
      openSection(section, headerButtonFor(section), null);
    }
  };

  // Menü başlığına basışı yakala: alt menü yerine sayfa aç.
  document.addEventListener("click", function (e) {
    if (bypass) return;
    var btn = e.target && e.target.closest ? e.target.closest("button") : null;
    if (!btn) return;
    var text = btn.textContent.replace(/\s+/g, " ").trim();
    function stop() {
      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation();
    }
    /* Geri düğmesi: köken listesine dön, aramaya değil. */
    if (BACK_LABELS.indexOf(text) >= 0 && !btn.closest("#vmhi-course")) {
      var target = backTarget(btn);
      if (!target) { origin = null; return; }
      stop();
      if (target.section) {
        openSection(target.section, headerButtonFor(target.section), btn);
      } else {
        state.mode = target.mode;
        state.headerBtn =
          headerButtonFor(target.mode === "sunum" ? "Sunum" : "Dersler");
        openTopics(target.course, btn);
      }
      return;
    }
    /* Liste dışından bir araca girilirse de kökeni bil. */
    if (!btn.closest("#vmhi-course") && !btn.closest("main") &&
        groupOf(text)) {
      origin = { kind: "section", section: groupOf(text) };
    }
    if (!btn.closest(".pc-menu aside")) return;
    if (btn.closest("#vmhi-menu") || btn.closest("#vm-menu-footer")) return;
    if (text === "Dersler") { stop(); openCourses("ders", btn); return; }
    if (text === "Çalışma" || text === "Araçlar") {
      stop(); openSection(text, btn); return;
    }
    if (btn.hasAttribute("aria-expanded") && text.indexOf("Sunum") === 0) {
      stop(); openCourses("sunum", btn); return;
    }
    // Alt menü bir şekilde açıksa ders düğmesi de sayfaya gitsin.
    if (courseNames().indexOf(text) >= 0) {
      stop();
      state.headerBtn = null;
      origin = null;
      openTopics(text, null);
      state.mode = btn.hasAttribute("aria-expanded") ? "ders" : "sunum";
      titleEl.textContent = text;
      subEl.textContent = topicsOf(text).length + " konu";
      render("");
    }
  }, true);
})();


// Mobil düzen: menü ve okuma yazıları telefonda küçülür (PC aynı kalır);
// ana sayfada arama üstte dengeli durur, "Sınav ekle" ana sayfadan kalkar
// (sol menüde var), eklenmiş sınavlar altta uyarı olarak görünür.
(function () {
  "use strict";
  if (window.__VM_MOBILE_LAYOUT__) return;
  window.__VM_MOBILE_LAYOUT__ = true;

  var style = document.createElement("style");
  style.textContent = [
    /* Sınav ekleme ana sayfada yok; sınav yoksa alan da yok. */
    ".vmhi-exam-add{display:none !important}",
    ".vmhi-home-exams-empty{display:none !important}",
    ".vmhi-exam-warn{font-weight:800;color:var(--cream,#fff8ea);font-size:14px;",
    "  margin:0 2px 8px;letter-spacing:.01em}",
    "@media (max-width:1023px){",
    ".pc-menu aside{padding-top:16px;padding-left:16px;padding-right:16px;font-size:14px}",
    ".pc-menu aside button{font-size:14px}",
    ".pc-menu aside button[class*='rounded-2xl']{padding:10px 12px}",
    ".pc-menu aside [class*='text-[13px]']{font-size:12px}",
    ".pc-menu aside [class*='text-sm']{font-size:13px}",
    ".pc-menu aside button svg{width:16px;height:16px}",
    ".vmhi-menu-btn{padding:10px 12px;gap:9px;font-size:14px;border-radius:15px}",
    ".vmhi-menu-btn .vmhi-ico{font-size:16px}",
    ".vmhi-menu-btn .vmhi-sub{font-size:12px}",
    "#vmhi-menu h3{font-size:12px}",
    ".vm-mf-btn{padding:8px 12px;font-size:14px;margin-bottom:6px;border-radius:14px}",
    "#vm-mf-name{font-size:13px}",
    "#vm-mf-signout{font-size:12.5px;padding:5px 12px}",
    ".vmhi-topic-card{padding:13px 14px;border-radius:17px}",
    ".vmhi-topic-title{font-size:14.5px}",
    ".fs-small{--note-fs:14px}",
    ".fs-normal{--note-fs:15px}",
    ".fs-large{--note-fs:17px}",
    "#konu-not{padding:16px;border-radius:22px}",
    "#konu-not h1{font-size:24px}",
    "#konu-not h2{font-size:19px}",
    "#konu-not h3{font-size:16.5px}",
    "main.vmhi-home{justify-content:flex-start !important;",
    "  padding-top:clamp(46px,10vh,92px)}",
    "main.vmhi-home .vmhi-home-title{font-size:30px}",
    "main.vmhi-home .vmhi-home-search{margin-top:16px}",
    "main.vmhi-home .vmhi-home-search input{padding-top:12px;padding-bottom:12px;",
    "  font-size:16px}",
    "main.vmhi-home .vmhi-home-exams{order:99;margin-top:auto;",
    "  padding-top:24px;padding-bottom:calc(8px + env(safe-area-inset-bottom,0px))}",
    ".vmhi-home-exams button[aria-label*='sınav planını aç']{padding:10px 12px;",
    "  border-radius:16px}",
    ".vmhi-home-exams [role='status']{font-size:16px !important}",
    "main.vmhi-searching{padding-top:10px}",
    "main.vmhi-searching .vmhi-home-exams{display:none !important}",
    "}"
  ].join("\n");
  document.head.appendChild(style);

  function ensureHome() {
    var h1s = document.querySelectorAll("h1");
    var title = null;
    for (var i = 0; i < h1s.length; i++) {
      if (h1s[i].textContent.trim() === "Ne arıyorsun?") { title = h1s[i]; break; }
    }
    if (!title) return;
    var main = title.closest("main");
    if (!main) return;
    main.classList.add("vmhi-home");
    title.classList.add("vmhi-home-title");
    var searchWrap = main.querySelector("input[aria-label='Ders notunda ara']");
    if (searchWrap) {
      var wrap = searchWrap.closest("div");
      if (wrap && wrap.parentElement === main) wrap.classList.add("vmhi-home-search");
      else if (searchWrap.parentElement &&
               searchWrap.parentElement.parentElement === main) {
        searchWrap.parentElement.classList.add("vmhi-home-search");
      }
    }
    // Sınav alanı ana sayfanın ilk bloğu.
    var examDiv = main.children[0];
    if (!examDiv || examDiv.contains(title)) return;
    var cards = examDiv.querySelectorAll("button[aria-label*='sınav planını aç']");
    var btns = examDiv.querySelectorAll("button");
    var hasExamUi = cards.length > 0;
    for (var j = 0; j < btns.length; j++) {
      if (btns[j].textContent.replace(/\s+/g, " ").trim() === "Sınav ekle") {
        btns[j].classList.add("vmhi-exam-add");
        hasExamUi = true;
      }
    }
    if (!hasExamUi) return;
    examDiv.classList.add("vmhi-home-exams");
    examDiv.classList.toggle("vmhi-home-exams-empty", cards.length === 0);
    if (cards.length && !examDiv.querySelector(".vmhi-exam-warn")) {
      var warn = document.createElement("p");
      warn.className = "vmhi-exam-warn";
      warn.textContent = "⚠️ Yaklaşan sınavlar";
      examDiv.insertBefore(warn, examDiv.firstChild);
    }
    // Arama yapılırken uyarı gizlenir; yoksa düzen değişince
    // aramanın üstüne çıkar. Satır içi stil, React sınıfı
    // yenilese de silinmez.
    var searching = !!(searchWrap && searchWrap.value.trim());
    main.classList.toggle("vmhi-searching", searching);
    examDiv.style.display = searching ? "none" : "";
    if (searchWrap && !searchWrap.dataset.vmhiSearchBound) {
      searchWrap.dataset.vmhiSearchBound = "1";
      searchWrap.addEventListener("input", ensureHome);
    }
  }
  // React ana sayfa sınıfını yenileyince eklediğimiz sınıflar silinir;
  // değişikliği görür görmez (ekrana çizilmeden) geri koy.
  var queued = false;
  function queueEnsure() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(function () { queued = false; ensureHome(); });
  }
  new MutationObserver(function (records) {
    for (var i = 0; i < records.length; i++) {
      if (records[i].target && records[i].target.tagName === "MAIN") {
        queueEnsure();
        return;
      }
    }
  }).observe(document.body, {
    attributes: true, subtree: true, attributeFilter: ["class"]
  });
  setInterval(ensureHome, 500);
  ensureHome();
})();


// Gece modu düzeltmesi: gece sınıfı uygulamanın iç kutusunda durur;
// yardım penceresi, liste sayfaları, konu ekleme ve kelime sayfası
// gibi gövde üstünde açılan yüzeyler değişkenleri göremez, açık
// renk kalırdı. Gece açıkken bu yüzeylere gece değişkenleri verilir,
// sabit beyaz zeminler koyulaşır. Gündüz hiçbir kural çalışmaz.
(function () {
  "use strict";
  if (window.__VM_NIGHT_FIX__) return;
  window.__VM_NIGHT_FIX__ = true;

  var style = document.createElement("style");
  style.textContent = [
    /* Gövde üstündeki yüzeylere gece değişkenleri. */
    "body:has(.night-mode) :is(#vmhi-backdrop,#vmhi-bubble,#vmhi-course," +
      ".vm-panel-overlay,#vmws-sheet){",
    "  --bg:#0d1511;--surface:#1b241f;--surface-2:#2a352e;--ink:#f2ead8;",
    "  --muted:#c4b69c;--line:#3d4a40;--primary:#3a9a73;",
    "  --primary-dark:#a9dcc4;--accent:#e8a13a;--accent-soft:#4a3a1c;",
    "  --cream:#2a352e;color-scheme:dark}",
    /* Sabit beyaz zeminler koyulaşır. */
    "body:has(.night-mode) :is(.vmhi-tab,.vmhi-pop,.vmhi-card-row," +
      ".vmhi-face-back,.vmhi-ctl-ghost,.vmhi-faq,.vmws-btn){" +
      "background:#222b25}",
    /* Seçili sekme ve ana düğme renkleri korunur. */
    "body:has(.night-mode) .vmhi-tab-on{" +
      "background:var(--primary);color:#fff}",
    "body:has(.night-mode) .vmws-btn-primary{" +
      "background:var(--primary);color:#fff}",
    /* Yardım baloncuğu sabit açık renkliydi. */
    "body:has(.night-mode) #vmhi-bubble{background:#1b241f;color:#f2ead8}",
    "body:has(.night-mode) #vmhi-bubble::after{background:#1b241f}",
    "body:has(.night-mode) #vmhi-bubble p{color:#a9dcc4}",
    "body:has(.night-mode) #vmhi-bubble .vmhi-bubble-x{color:#c4b69c}",
    /* Rozet ve uyarı yazıları koyu zeminde okunur. */
    "body:has(.night-mode) :is(.vmhi-badge,.vmws-badge){color:#f2c14e}",
    "body:has(.night-mode) :is(.vm-tp-warn,.vm-panel-btn-danger," +
      ".vm-panel-msg-err,.vm-gh-no){color:#f2a583}",
    /* Uygulama içinde krem zeminli ek düğmeler. */
    ".night-mode :is(.vm-enh-btn,.vm-enh-chip,.vm-enh-input," +
      "#vm-mf-approvals,#vm-mf-users,.vmhi-menu-btn){background:#2a352e}",
    ".night-mode .vmhi-menu-btn:hover{background:#33413a}",
    ".night-mode :is(.vm-enh-btn-primary,.vm-enh-chip-on){" +
      "background:var(--accent);color:#2b1d05}",
    ".night-mode .vmr-reading-enter{background:#2a352e;color:#f2ead8}",
    /* Çıkış düğmesi: açık yeşil zemin üstünde açık yazı kalmasın. */
    ".night-mode #vm-mf-signout{background:#123c2e}"
  ].join("\n");
  document.head.appendChild(style);
})();


// Yenileyince kaldığın sayfada kal: bulunulan sayfa sekme
// oturumunda saklanır; yenilemede uygulama açılınca o sayfa
// arka planda geri açılır, giriş/ana sayfa görünmez. Sekme
// kapatılınca kayıt silinir, site ana sayfadan açılır.
(function () {
  "use strict";
  if (window.__VM_RESTORE_PAGE__) return;
  window.__VM_RESTORE_PAGE__ = true;

  var KEY = "vm-last-page";
  var saved = null;
  try { saved = JSON.parse(sessionStorage.getItem(KEY) || "null"); }
  catch (e) { saved = null; }
  var restoring = !!(saved && saved.kind && saved.kind !== "home");
  var restoreDeadline = Date.now() + 9000;
  var cover = null;

  function clean(s) {
    return String(s || "").replace(/\s+/g, " ").trim();
  }
  function save(entry) {
    try {
      if (!entry || entry.kind === "home") sessionStorage.removeItem(KEY);
      else sessionStorage.setItem(KEY, JSON.stringify(entry));
    } catch (e) {}
  }
  function topicByTitle(title) {
    var topics = window.__VM_TOPICS__ || [];
    for (var i = 0; i < topics.length; i++) {
      if (topics[i] && topics[i].title === title) return topics[i];
    }
    return null;
  }

  function showCover() {
    if (cover || !document.body) return;
    cover = document.createElement("div");
    cover.id = "vmhi-restore-cover";
    cover.style.cssText = "position:fixed;inset:0;z-index:9995;" +
      "background:#123c2e;color:#fff8ea;display:flex;" +
      "align-items:center;justify-content:center;font-weight:800;" +
      "font-size:17px;font-family:inherit";
    cover.textContent = "Kaldığın yer açılıyor…";
    document.body.appendChild(cover);
  }
  function hideCover() {
    if (cover && cover.parentNode) cover.parentNode.removeChild(cover);
    cover = null;
  }
  if (restoring) showCover();

  function detect() {
    var list = document.querySelector("#vmhi-course.vmhi-course-open");
    if (list) {
      var titleEl = list.querySelector(".vmhi-course-titles h2");
      var subEl = list.querySelector(".vmhi-course-titles p");
      var title = titleEl ? clean(titleEl.textContent) : "";
      if (!title) return null;
      return { kind: "list", title: title,
        mode: subEl && subEl.textContent.indexOf("sunum") >= 0
          ? "sunum" : "ders" };
    }
    var main = document.querySelector("main");
    if (!main) return null;
    if (document.querySelector("[data-pres-slide-area]")) {
      var spans = main.querySelectorAll("span, h1, h2");
      for (var i = 0; i < spans.length; i++) {
        var topic = topicByTitle(clean(spans[i].textContent));
        if (topic) {
          return { kind: "sunum", title: topic.title, course: topic.course };
        }
      }
      return null;
    }
    var note = main.querySelector("#konu-not");
    if (note) {
      var h1 = note.querySelector("h1");
      var title2 = h1 ? clean(h1.textContent) : "";
      if (!title2) return null;
      var found = topicByTitle(title2);
      return { kind: "topic", title: title2,
        course: found ? found.course : "",
        y: Math.round(window.scrollY || 0) };
    }
    var head = main.querySelector("h1");
    var headText = head ? clean(head.textContent) : "";
    if (!headText || headText === "Ne arıyorsun?") return { kind: "home" };
    return { kind: "screen", title: headText };
  }

  function asideButton(label) {
    var aside = document.querySelector(".pc-menu aside");
    if (!aside) return null;
    var btns = aside.querySelectorAll("button");
    var starts = null;
    for (var i = 0; i < btns.length; i++) {
      var text = clean(btns[i].textContent);
      if (text === label) return btns[i];
      var spans = btns[i].querySelectorAll("span");
      if (spans.length && clean(spans[0].textContent) === label) {
        return btns[i];
      }
      if (!starts && text.indexOf(label) === 0) starts = btns[i];
    }
    return starts;
  }
  function rowButton(title) {
    var rows = document.querySelectorAll("#vmhi-course .vmhi-row-card");
    for (var i = 0; i < rows.length; i++) {
      var el = rows[i].querySelector(".vmhi-row-title");
      if (el && clean(el.textContent) === title) return rows[i];
    }
    return null;
  }
  function waitFor(fn, timeout) {
    return new Promise(function (resolve) {
      var started = Date.now();
      (function poll() {
        var value = null;
        try { value = fn(); } catch (e) {}
        if (value) { resolve(value); return; }
        if (Date.now() - started > timeout) { resolve(null); return; }
        setTimeout(poll, 150);
      })();
    });
  }
  function clickRow(title) {
    return waitFor(function () { return rowButton(title); }, 3000)
      .then(function (btn) { if (btn) btn.click(); return !!btn; });
  }
  function openList(headerLabel, course, topicTitle) {
    var header = asideButton(headerLabel);
    if (!header) return Promise.resolve(false);
    header.click();
    var chain = Promise.resolve(true);
    if (course) {
      chain = chain.then(function () { return clickRow(course); });
    }
    if (topicTitle) {
      chain = chain.then(function () { return clickRow(topicTitle); });
    }
    return chain;
  }

  function restore() {
    if (!saved) return Promise.resolve(false);
    if (saved.kind === "list") {
      if (["Dersler", "Sunum", "Çalışma", "Araçlar"].indexOf(saved.title) >= 0) {
        return openList(saved.title, "", "");
      }
      return openList(saved.mode === "sunum" ? "Sunum" : "Dersler",
        saved.title, "");
    }
    if (saved.kind === "topic") {
      return openList("Dersler", saved.course, saved.title)
        .then(function (ok) {
          if (ok && saved.y) {
            setTimeout(function () { window.scrollTo(0, saved.y); }, 700);
          }
          return ok;
        });
    }
    if (saved.kind === "sunum") {
      return openList("Sunum", saved.course, saved.title);
    }
    if (saved.kind === "screen") {
      var btn = asideButton(saved.title.replace(/\?$/, ""));
      if (btn) { btn.click(); return Promise.resolve(true); }
      return Promise.resolve(false);
    }
    return Promise.resolve(false);
  }

  function reached() {
    var now = detect();
    if (!now || !saved) return false;
    if (now.kind !== saved.kind) {
      // Sunum yerine konu notu açıldıysa da kabul et.
      if (!(saved.kind === "sunum" && now.kind === "topic" &&
            now.title === saved.title)) return false;
    }
    return now.title === saved.title;
  }

  var restoreStarted = false;
  setInterval(function () {
    if (restoring) {
      if (Date.now() > restoreDeadline) {
        restoring = false;
        hideCover();
        return;
      }
      if (restoreStarted) {
        if (reached()) { restoring = false; hideCover(); }
        return;
      }
      // Uygulama açıldı mı? Ana ekran başlığı belirdiyse başla.
      var main = document.querySelector("main");
      var boot = document.getElementById("vm-boot");
      var bootGone = !boot || boot.style.display === "none";
      if (main && bootGone && asideButton("Dersler")) {
        restoreStarted = true;
        restore().then(function () {
          setTimeout(function () {
            if (restoring && reached()) {
              restoring = false;
              hideCover();
            }
          }, 600);
        });
      }
      return;
    }
    var entry = detect();
    if (entry) save(entry);
  }, 700);
})();
