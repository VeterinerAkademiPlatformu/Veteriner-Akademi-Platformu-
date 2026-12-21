// Otomatik yapılandırma: repoya eklenen konu JS dosyasını bulur,
// ders klasörüne taşır, gömülü görselleri assets/images altına çıkarır,
// eksik alanları doldurur ve topics/manifest.json listesini günceller.
// GitHub Actions her push'ta çalıştırır; değişiklikleri kendisi commit eder.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import vm from "node:vm";

const root = process.cwd();
const IGNORE_DIRS = new Set([".git", "node_modules", "js", "css", "assets", "scripts", ".github", "_site"]);
const MANIFEST = path.join(root, "topics", "manifest.json");

function slugify(text) {
  const map = { "ı": "i", "ş": "s", "ğ": "g", "ü": "u", "ö": "o", "ç": "c",
                "İ": "i", "I": "i", "Ş": "s", "Ğ": "g", "Ü": "u", "Ö": "o", "Ç": "c" };
  return String(text || "")
    .replace(/[ışğüöçİIŞĞÜÖÇ]/g, (c) => map[c] || c)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 70) || "konu";
}
function rel(p) { return path.relative(root, p).split(path.sep).join("/"); }
function walk(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (!IGNORE_DIRS.has(entry.name)) walk(path.join(dir, entry.name), out);
    } else if (/\.(js|json)$/i.test(entry.name)) {
      out.push(path.join(dir, entry.name));
    }
  }
  return out;
}

// Yanlış klasöre yüklenmiş görselleri yerine taşı:
// konu dosyalarının assets/images/... diye aradığı bir dosya
// assets/image, images, kök vb. yanlış bir yerdeyse assets/images altına al.
function fixMisplacedImages() {
  const targetDir = path.join(root, "assets", "images");
  const referenced = new Set();
  const collectRefs = (dir) => {
    if (!fs.existsSync(dir)) return;
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, entry.name);
      if (entry.isDirectory()) collectRefs(p);
      else if (/\.js$/i.test(entry.name)) {
        const code = fs.readFileSync(p, "utf8");
        for (const m of code.matchAll(/assets\/images\/([A-Za-z0-9._-]+)/g)) {
          referenced.add(m[1]);
        }
      }
    }
  };
  collectRefs(path.join(root, "topics"));
  collectRefs(path.join(root, "js"));
  if (!referenced.size) return;

  const skipDirs = new Set([".git", ".github", "node_modules", "_site"]);
  const visitedDirs = [];
  let moved = 0;
  const scan = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        if (skipDirs.has(entry.name)) continue;
        if (rel(p) === "assets/images") continue;
        scan(p);
        visitedDirs.push(p);
      } else if (referenced.has(entry.name)) {
        const dest = path.join(targetDir, entry.name);
        if (path.resolve(p) === path.resolve(dest)) continue;
        fs.mkdirSync(targetDir, { recursive: true });
        if (fs.existsSync(dest)) fs.unlinkSync(p);
        else fs.renameSync(p, dest);
        moved++;
      }
    }
  };
  scan(root);
  for (const dir of visitedDirs) {
    try {
      if (fs.existsSync(dir) && fs.readdirSync(dir).length === 0) fs.rmdirSync(dir);
    } catch {}
  }
  if (moved) console.log("Yanlış klasördeki " + moved + " görsel assets/images altına taşındı.");
}

// Konu dosyasını çalıştırıp içindeki konu nesnesini yakala.
// Desteklenen biçimler:
//   window.__VM_REGISTER_TOPIC__({ ... })
//   const topic = { ... }  (window.__VM_TOPIC__ = topic da olur)
//   export default { ... } / module.exports = { ... }
//   düz JSON nesnesi
function parseTopics(file) {
  const code = fs.readFileSync(file, "utf8");
  if (/\.json$/i.test(file)) {
    try {
      const data = JSON.parse(code);
      if (data && (data.title || data.sections)) return [data];
    } catch {}
    return null;
  }
  if (!/__VM_REGISTER_TOPIC__|__VM_TOPIC__|export\s+default|module\.exports/.test(code)) return null;
  const captured = [];
  const sandbox = { console };
  sandbox.window = sandbox;
  sandbox.__VM_REGISTER_TOPIC__ = (t) => captured.push(t);
  sandbox.module = { exports: {} };
  sandbox.exports = sandbox.module.exports;
  const transformed = code
    .replace(/export\s+default\s+/, "module.exports = ")
    .replace(/^\s*export\s+(?=(const|let|var|function)\s)/gm, "");
  vm.runInNewContext(transformed, sandbox, { timeout: 2000, filename: rel(file) });
  if (captured.length) return captured;
  if (sandbox.__VM_TOPIC__) return [sandbox.__VM_TOPIC__];
  const exp = sandbox.module.exports;
  if (exp && (exp.title || exp.sections)) return [exp];
  return null;
}

function firstSentence(text, max = 220) {
  const clean = String(text || "").replace(/\s+/g, " ").trim();
  const m = clean.match(/^.*?[.!?](\s|$)/);
  const s = (m ? m[0] : clean).trim();
  return s.length > max ? s.slice(0, max - 1).trim() + "…" : s;
}
function headingKeywords(heading) {
  return String(heading || "")
    .split(/[^A-Za-zÇĞİÖŞÜçğıöşü0-9]+/)
    .filter((w) => w.length > 3)
    .map((w) => w.toLocaleLowerCase("tr"))
    .slice(0, 6);
}

function normalizeSections(raw, title) {
  const list = Array.isArray(raw) ? raw : [];
  const sections = [];
  for (const sec of list) {
    let heading, summary, text, kw;
    if (Array.isArray(sec)) {
      [heading, summary, text, kw] = sec;
    } else if (sec && typeof sec === "object") {
      heading = sec.heading || sec.title || sec.baslik || sec.başlık;
      summary = sec.summary || sec.ozet || sec.özet;
      text = sec.text || sec.metin || sec.body || sec.icerik || sec.içerik;
      kw = sec.keywords || sec.anahtarKelimeler;
    } else if (typeof sec === "string") {
      heading = title; text = sec;
    }
    heading = String(heading || "").trim();
    text = String(text || "").trim();
    if (!heading && !text) continue;
    if (!heading) heading = title;
    if (!text) text = String(summary || "").trim();
    summary = String(summary || "").trim() || firstSentence(text);
    kw = (Array.isArray(kw) ? kw : String(kw || "").split(","))
      .map((k) => String(k).trim()).filter(Boolean);
    if (!kw.length) kw = headingKeywords(heading);
    sections.push([heading, summary, text, kw]);
  }
  return sections;
}

// Görseli dosyaya çıkar: data URL ise çöz, yanındaki dosya ise kopyala.
function materializeImage(src, topicId, sourceDir) {
  const dataUrl = String(src).match(/^data:image\/([a-zA-Z0-9.+-]+);base64,(.+)$/s);
  if (dataUrl) {
    let ext = dataUrl[1].toLowerCase().replace("jpeg", "jpg").replace("svg+xml", "svg");
    if (!["jpg", "png", "webp", "gif", "svg", "avif"].includes(ext)) ext = "jpg";
    const buf = Buffer.from(dataUrl[2], "base64");
    const hash = crypto.createHash("sha1").update(buf).digest("hex").slice(0, 16);
    const name = `${topicId}-${hash}.${ext}`;
    const dest = path.join(root, "assets", "images", name);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    if (!fs.existsSync(dest)) fs.writeFileSync(dest, buf);
    return `assets/images/${name}`;
  }
  if (/^(https?:)?\/\//.test(src) || src.startsWith("assets/")) return src;
  // Konu dosyasının yanında duran görsel dosyası
  for (const base of [sourceDir, root]) {
    const candidate = path.join(base, src);
    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
      const buf = fs.readFileSync(candidate);
      const hash = crypto.createHash("sha1").update(buf).digest("hex").slice(0, 16);
      const ext = path.extname(candidate).slice(1).toLowerCase() || "jpg";
      const name = `${topicId}-${hash}.${ext}`;
      const dest = path.join(root, "assets", "images", name);
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      if (!fs.existsSync(dest)) fs.writeFileSync(dest, buf);
      if (rel(candidate) !== `assets/images/${name}`) fs.unlinkSync(candidate);
      return `assets/images/${name}`;
    }
  }
  return src;
}

function normalizeImages(raw, sections, topicId, sourceDir) {
  const images = {};
  const add = (heading, img) => {
    if (!img) return;
    const item = typeof img === "string" ? { src: img } : { ...img };
    if (!item.src) return;
    item.src = materializeImage(item.src, topicId, sourceDir);
    item.id = item.id || `${topicId}-gorsel-${Object.values(images).flat().length + 1}`;
    item.caption = String(item.caption || item.altYazi || item.altyazı || "").trim();
    delete item.section; delete item.heading; delete item.altYazi; delete item.altyazı;
    const key = heading && sections.some((s) => s[0] === heading)
      ? heading : (sections[0] ? sections[0][0] : heading || "Görseller");
    (images[key] = images[key] || []).push(item);
  };
  if (Array.isArray(raw)) {
    for (const img of raw) add(img && (img.section || img.heading), img);
  } else if (raw && typeof raw === "object") {
    for (const [heading, list] of Object.entries(raw)) {
      for (const img of Array.isArray(list) ? list : [list]) add(heading, img);
    }
  }
  return images;
}

function normalizeTopic(raw, sourceFile) {
  const fileTitle = path.basename(sourceFile).replace(/\.(js|json)$/i, "").replace(/[-_]+/g, " ");
  const title = String(raw.title || raw.baslik || raw.başlık || fileTitle).trim();
  const course = String(raw.course || raw.ders || "Genel").trim() || "Genel";
  const id = slugify(raw.id || title);
  const sections = normalizeSections(raw.sections || raw.bolumler || raw.bölümler, title);
  if (!sections.length) throw new Error("bölüm (sections) bulunamadı");
  const images = normalizeImages(raw.images || raw.gorseller || raw.görseller,
    sections, id, path.dirname(sourceFile));
  const sectionKeywords = {};
  for (const sec of sections) if (sec[3].length) sectionKeywords[sec[0]] = sec[3];
  const keywords = [...new Set([
    ...(Array.isArray(raw.keywords) ? raw.keywords : []),
    ...sections.flatMap((s) => s[3])
  ].map((k) => String(k).trim()).filter(Boolean))].slice(0, 60);
  return {
    id,
    course,
    title,
    author: String(raw.author || raw.hoca || "").trim(),
    authorSub: String(raw.authorSub || raw.hocaAlt || "").trim(),
    intro: String(raw.intro || raw.tanitim || raw.tanıtım || "").trim()
      || (sections[0] ? sections[0][1] : ""),
    source: String(raw.source || raw.kaynak || "").trim(),
    sections,
    images,
    callouts: raw.callouts && typeof raw.callouts === "object" ? raw.callouts : {},
    keywords,
    sectionKeywords,
    cases: Array.isArray(raw.cases) ? raw.cases : [],
    quiz: Array.isArray(raw.quiz) ? raw.quiz : []
  };
}

fixMisplacedImages();

// ---------- Ana akış ----------
let manifest = [];
try { manifest = JSON.parse(fs.readFileSync(MANIFEST, "utf8")); } catch {}
if (!Array.isArray(manifest)) manifest = [];
const manifestSet = new Set(manifest);

const candidates = walk(root).filter((f) => rel(f) !== "topics/manifest.json");
let changed = false;

for (const file of candidates) {
  const fileRel = rel(file);
  const inTopics = fileRel.startsWith("topics/");
  const code = fs.readFileSync(file, "utf8");
  const hasEmbedded = /data:image\//.test(code);
  // Zaten yerinde ve manifest'te olan konulara dokunma.
  if (inTopics && manifestSet.has(fileRel) && !hasEmbedded) continue;

  let topics;
  try {
    topics = parseTopics(file);
  } catch (err) {
    console.log(`::warning file=${fileRel}::Konu dosyası okunamadı: ${err.message}`);
    continue;
  }
  if (!topics) continue; // konu dosyası değil, olduğu gibi bırak

  let ok = true;
  for (const raw of topics) {
    try {
      const topic = normalizeTopic(raw, file);
      const targetRel = `topics/${slugify(topic.course)}/${topic.id}.js`;
      const target = path.join(root, targetRel);
      fs.mkdirSync(path.dirname(target), { recursive: true });
      const content =
        `// ${topic.course} > ${topic.title}\n` +
        `// Otomatik yapılandırıldı; elle düzenleme yapma, yeni JS atman yeterli.\n` +
        `window.__VM_REGISTER_TOPIC__(${JSON.stringify(topic, null, 1)});\n`;
      if (!fs.existsSync(target) || fs.readFileSync(target, "utf8") !== content) {
        fs.writeFileSync(target, content);
        changed = true;
        console.log(`Konu yapılandırıldı: ${fileRel} -> ${targetRel}`);
      }
      // Aynı id'li eski kopya başka klasördeyse kaldır (ders değişmiş olabilir).
      for (const other of walk(path.join(root, "topics"))) {
        if (rel(other) === targetRel) continue;
        try {
          const existing = parseTopics(other);
          if (existing && existing.some((t) => slugify(t.id || t.title) === topic.id)) {
            fs.unlinkSync(other);
            changed = true;
            console.log(`Eski kopya kaldırıldı: ${rel(other)}`);
          }
        } catch {}
      }
    } catch (err) {
      ok = false;
      console.log(`::warning file=${fileRel}::Konu yapılandırılamadı: ${err.message}`);
    }
  }
  if (ok && !fileRel.startsWith("topics/")) {
    fs.unlinkSync(file);
    changed = true;
    console.log(`Kaynak dosya taşındı, silindi: ${fileRel}`);
  } else if (ok && inTopics) {
    // topics/ altında ama yanlış yerdeyse (örn. topics/konu.js) hedefe taşındı;
    // orijinali, hedef dosyanın kendisi değilse sil.
    const stillTopic = topics.some((raw) => {
      const t = normalizeTopicDry(raw);
      return t && fileRel !== `topics/${slugify(t.course)}/${t.id}.js`;
    });
    if (stillTopic && fs.existsSync(file)) {
      fs.unlinkSync(file);
      changed = true;
      console.log(`Kaynak dosya taşındı, silindi: ${fileRel}`);
    }
  }
}
function normalizeTopicDry(raw) {
  try {
    return {
      id: slugify(raw.id || raw.title || ""),
      course: String(raw.course || raw.ders || "Genel")
    };
  } catch { return null; }
}

// Manifest: olmayan dosyaları çıkar, listede olmayan konuları ekle.
const topicFiles = walk(path.join(root, "topics"))
  .map(rel)
  .filter((f) => f.endsWith(".js"))
  .sort();
let next = manifest.filter((f) => topicFiles.includes(f));
for (const f of topicFiles) {
  if (next.includes(f)) continue;
  const folder = f.split("/").slice(0, 2).join("/");
  let insertAt = -1;
  next.forEach((entry, i) => {
    if (entry.startsWith(folder + "/")) insertAt = i;
  });
  if (insertAt >= 0) next.splice(insertAt + 1, 0, f);
  else next.push(f);
  console.log(`Manifest'e eklendi: ${f}`);
}
const manifestContent = JSON.stringify(next, null, 1) + "\n";
if (!fs.existsSync(MANIFEST) || fs.readFileSync(MANIFEST, "utf8") !== manifestContent) {
  fs.mkdirSync(path.dirname(MANIFEST), { recursive: true });
  fs.writeFileSync(MANIFEST, manifestContent);
  changed = true;
  console.log("Manifest güncellendi.");
}
console.log(changed ? "Otomatik yapılandırma tamam." : "Yapılacak bir şey yok, her şey zaten yapılandırılmış.");
