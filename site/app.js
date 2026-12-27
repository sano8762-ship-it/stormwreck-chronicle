import { createBook } from "./book.js";
import { numeral, parseChronicle } from "./parse.js";

const $ = id => document.getElementById(id);
const read = async (path, kind) => {
  const response = await fetch(path, { cache: "no-cache" });
  if (!response.ok) throw new Error(`${path} ${response.status}`);
  return response[kind]();
};

// 建立元素：文字一律當文字放，不當 HTML。
function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (key === "text") node.textContent = value;
    else if (key.startsWith("on")) node.addEventListener(key.slice(2), value);
    else node.setAttribute(key, value);
  }
  node.append(...children.filter(Boolean));
  return node;
}

// ── 魔法陣：同一個數字永遠畫出同一個陣，新章節會自動有自己的 ──
const NS = "http://www.w3.org/2000/svg";
const RUNES = ["M2 0V14M2 3L8 0", "M2 0V14L8 10", "M5 0V14M1 4L9 10", "M1 0L9 14M9 0L1 14", "M2 14V0L8 5L2 8", "M5 0V14M0 3L5 7L10 3", "M1 0V14M9 0V14M1 5L9 9", "M5 0L10 7L5 14L0 7Z", "M2 0V14M2 0L8 4M2 6L8 10"];
const STARS = [[6, 2], [5, 2], [8, 3], [7, 3], [9, 3], [8, 2], [7, 2], [10, 3], [12, 5]];

function circle(seed, center = "") {
  let state = (seed + 1) * 2654435761 >>> 0;
  const rnd = n => { state = (Math.imul(state ^ (state >>> 15), 2246822519) + 1013904223) >>> 0; return state % n; };
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("viewBox", "-100 -100 200 200");
  svg.setAttribute("class", "circle");
  svg.setAttribute("aria-hidden", "true");
  const add = (tag, cls, attrs) => {
    const node = document.createElementNS(NS, tag);
    if (cls) node.setAttribute("class", cls);
    for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
    svg.append(node);
    return node;
  };
  const at = (r, turn) => [r * Math.sin(turn * 2 * Math.PI), -r * Math.cos(turn * 2 * Math.PI)].map(v => v.toFixed(1));
  const ring = (r, cls) => add("circle", cls, { r });
  const [points, step] = STARS[seed % STARS.length];

  ring(98, "a"); ring(94, "a"); ring(74, "a");
  const runes = 14 + rnd(5);
  for (let i = 0; i < runes; i++) {
    add("path", "a", { d: RUNES[rnd(RUNES.length)], transform: `rotate(${(i * 360 / runes).toFixed(1)}) translate(-3.6 -89.4) scale(.72)` });
  }
  let d = "";
  const seen = new Set();
  for (let start = 0; start < points; start++) {
    if (seen.has(start)) continue;
    let i = start;
    d += "M" + at(74, i / points);
    do { seen.add(i); i = (i + step) % points; d += "L" + at(74, i / points); } while (i !== start);
  }
  add("path", "b", { d });
  for (let i = 0; i < points; i++) {
    const [cx, cy] = at(74, i / points);
    add("circle", "b", { cx, cy, r: 3.4 });
  }
  add("circle", "a", { r: 31, style: center ? "fill:var(--paper)" : "" });
  ring(27, "a");
  if (center) add("text", "", { "font-size": [0, 28, 21, 15, 12][Math.min(center.length, 4)], y: 1 }).textContent = center;
  else {
    const inner = 3 + rnd(4);
    add("path", "b", { d: "M" + Array.from({ length: inner }, (_, i) => at(27, i / inner)).join("L") + "Z" });
    ring(7, "b");
  }
  return svg;
}

const still = () => !globalThis.matchMedia || matchMedia("(prefers-reduced-motion: reduce)").matches;

// ── 對話框 ──
function zoom(src, alt, caption = "") {
  $("lightbox-img").src = src;
  $("lightbox-img").alt = alt;
  $("lightbox-cap").textContent = caption;
  $("lightbox").showModal();
}
$("open-party").addEventListener("click", () => $("party").showModal());
$("open-people").addEventListener("click", () => $("people").showModal());
for (const dialog of document.querySelectorAll("dialog")) {
  dialog.addEventListener("click", event => {
    const box = dialog.getBoundingClientRect();
    const inside = event.clientX >= box.left && event.clientX <= box.right && event.clientY >= box.top && event.clientY <= box.bottom;
    const outside = event.target === dialog && (dialog.id === "lightbox" || !inside);
    if (outside || event.target.closest("[data-close]")) dialog.close();
  });
}

// 圖片偶爾會沒載到，隔一下再試，最多兩次。
document.addEventListener("error", event => {
  const img = event.target;
  const tries = Number(img.dataset?.tries || 0);
  if (img.tagName !== "IMG" || tries >= 2) return;
  img.dataset.tries = tries + 1;
  setTimeout(() => { img.src = `${img.getAttribute("src").split("?")[0]}?again=${tries + 1}`; }, 800 * (tries + 1));
}, true);

// ── 畫面 ──
function drawCharacters({ party, people }) {
  const face = (person, index, tag) => person.image
    ? el("button", { type: "button", class: tag, "aria-label": `放大${person.name}`, onclick: () => zoom(person.full || person.image, person.alt || person.name, person.name) }, el("img", { src: person.image, alt: person.alt || person.name, loading: "lazy" }))
    : el("div", { class: `${tag} ${index % 2 ? "ice" : "fire"}` }, circle(index + 3, person.name[0]));
  const list = (people, dialog, draw) => people.map((person, i) => {
    const card = draw(person, i);
    if (person.mark !== false) cast.push({ name: person.name, short: person.name.split(/[・·]/)[0], card, dialog });
    return card;
  });
  $("party-list").append(...list(party, "party", (person, i) => el("article", {},
    face(person, i, "face"),
    el("p", { class: "meta-line", text: person.meta }),
    el("h3", { text: person.name }),
    el("p", { text: person.detail }))));
  $("people-list").append(...list(people, "people", (person, i) => el("article", {},
    face(person, i + 20, "mark"),
    el("div", {},
      el("p", { class: "meta-line", text: person.role }),
      el("h3", { text: person.name }),
      el("p", { text: person.detail }),
      person.relationship && el("p", { class: "rel", text: person.relationship }),
      person.tag && el("span", { class: "tag", text: person.tag })))));
}

// 章裡第一次提到的人名畫上墨線，按了打開那個人的資料。characters.json 裡 "mark": false 的不畫。
let cast = [];
function withNames(text, seen, first) {
  const parts = [];
  let rest = text;
  while (rest) {
    let hit = null;
    for (const person of cast) {
      if (seen.has(person)) continue;
      const at = rest.indexOf(person.short, first && rest === text ? 1 : 0); // 開頭的大字不拆
      if (at >= 0 && (!hit || at < hit.at)) hit = { at, person };
    }
    if (!hit) break;
    const { at, person } = hit;
    seen.add(person);
    parts.push(rest.slice(0, at), el("button", { type: "button", class: "name", title: `看${person.name}的資料`, text: person.short, onclick: () => showPerson(person) }));
    rest = rest.slice(at + person.short.length);
  }
  return [...parts, rest];
}
function showPerson({ card, dialog }) {
  $(dialog).showModal();
  card.scrollIntoView({ block: "center", behavior: "instant" });
  card.classList.remove("found");
  void card.offsetWidth;
  card.classList.add("found");
}

function drawBlock(block, seen, first) {
  if (block.type === "quote") return el("blockquote", { text: block.text });
  if (block.type === "image") {
    return el("figure", { class: "plate" },
      el("button", { type: "button", "aria-label": `放大插圖：${block.caption}`, onclick: () => zoom(block.src, block.alt || block.caption, block.caption) },
        el("img", { src: block.src, alt: block.alt || block.caption, loading: "lazy", decoding: "async" })),
      el("figcaption", { text: block.caption }));
  }
  return el("p", {}, ...(seen instanceof Set ? withNames(block.text, seen, first) : [block.text]));
}

function drawSketch([name, caption] = []) {
  if (!name) return null;
  return el("figure", { class: "sketch" }, el("img", { src: `images/sketch/${name}.svg`, alt: "", width: 300, height: 200, loading: "lazy", decoding: "async" }), caption && el("figcaption", { text: caption }));
}

// 每一章是一頁。
function drawStory(sessions, { frontispiece, sketches = {}, plates = {} }) {
  const chapters = sessions.flatMap(session => session.chapters);
  // 翻開封面後的扉頁，只有一張圖，不算頁碼。
  if (frontispiece) {
    const [src, caption, alt] = frontispiece;
    const page = el("section", { class: "page sheet paper frontispiece", id: "leaf", "aria-label": "扉頁" }, drawBlock({ type: "image", src, caption, alt }));
    page.hidden = true;
    $("sealed").before(page);
    pages.push({ id: "leaf", el: page, title: "扉頁", front: true });
  }
  const stains = ["ring", "", "blot", ""];
  for (const [i, chapter] of chapters.entries()) {
    const session = sessions.find(one => one.chapters.includes(chapter));
    const seen = new Set();
    const [src, caption, alt] = plates[chapter.title] || [];
    const prose = chapter.blocks.map((block, k) => drawBlock(block, seen, k === 0));
    // 有插圖的章，手繪小圖往後放到內文中間，不和插圖擠在一起。
    prose.splice(src ? Math.max(1, Math.floor(prose.length / 2)) : 0, 0, drawSketch(sketches[chapter.title]));
    const starts = session.chapters[0] === chapter;
    const page = el("section", { class: `page sheet paper ${i % 2 ? "ice" : "fire"}`, id: chapter.id, "aria-labelledby": `${chapter.id}-t` },
      starts
        ? el("header", { class: "sheet-head" }, el("h2", { text: session.name }), session.date && el("time", { text: session.date }))
        : el("p", { class: "running", text: [session.name, session.date].filter(Boolean).join("　") }),
      ...(starts ? session.notes.map(note => el("p", { class: "sheet-note", text: note })) : []),
      el("div", { class: "chapter" },
        el("header", { class: "chapter-head" },
          el("div", { class: "sigil" }, circle(i, chapter.numeral)),
          el("div", {}, el("p", { text: `第${chapter.numeral}章` }), el("h3", { id: `${chapter.id}-t`, tabindex: "-1", text: chapter.title }))),
        el("div", { class: "prose" },
          src && drawBlock({ type: "image", src, caption: caption || chapter.title, alt }),
          ...prose)),
      i === chapters.length - 1 && el("div", { class: "next" }, el("p", { text: `第${numeral(chapters.length + 1)}章還沒寫` }), el("p", { text: "我們還在島上。" })),
      stains[i % 4] && el("img", { class: `stain ${stains[i % 4]}`, src: `images/${stains[i % 4]}.webp`, alt: "", loading: "lazy" }));
    page.hidden = true;
    $("sealed").before(page);
    pages.push({ id: chapter.id, el: page, title: chapter.title, label: `第${chapter.numeral}章　${chapter.title}` });
  }

  $("toc").append(...sessions.flatMap(session => [
    el("p", { text: session.name }),
    el("ol", {}, ...session.chapters.map(chapter => el("li", {}, el("a", { href: `#${chapter.id}` }, el("b", { text: chapter.numeral }), el("span", { text: chapter.title }))))),
  ]));
  $("chapter-select").append(el("option", { value: "", text: "封面" }), ...(frontispiece ? [el("option", { value: "leaf", text: "扉頁" })] : []), ...sessions.map(session => {
    const group = el("optgroup", { label: session.name });
    group.append(...session.chapters.map(chapter => el("option", { value: chapter.id, text: `第${chapter.numeral}章　${chapter.title}` })));
    return group;
  }));
  const last = sessions.at(-1);
  $("meta").textContent = `${sessions.length} 場團務，${chapters.length} 章${last.date ? `，寫到 ${last.date}` : ""}`;

  // 人物資料加上出現的章節，按了翻到那一頁。
  for (const person of cast) {
    const found = chapters.filter(chapter => chapter.blocks.some(block => block.text?.includes(person.short)));
    if (found.length === 0) continue;
    (person.card.querySelector(":scope > div:not(.face, .mark)") || person.card).append(el("p", { class: "where" }, "出現在第 ",
      ...found.flatMap((chapter, k) => [k > 0 && "、", el("a", { href: `#${chapter.id}`, "aria-label": `翻到第${chapter.numeral}章`, text: chapter.numeral })]), " 章"));
  }
}

// ── 翻頁 ── pages 依序是每一章、最後的蠟封頁；打開蠟封後，後面才會多出秘密的內容頁。
const pages = [];
const book = createBook($("story"), still);
let now = -1; // -1 是封面

function addFolios() {
  pages.filter(page => !page.front).forEach((page, i) => {
    page.el.querySelector(":scope > .folio")?.remove();
    page.el.append(el("footer", { class: "folio", text: String(i + 1) }));
  });
}

function show(index, { push = true, animate = true } = {}) {
  if (index < -1 || index >= pages.length || index === now) return;
  book.settle();
  const from = pages[now];
  const to = pages[index];
  const forward = index > now;
  now = index;
  if (push && !to?.secret) {
    try { history.pushState(null, "", to ? `#${to.id}` : location.pathname + location.search); } catch { /* 不能改網址的地方就不改 */ }
  }
  document.title = to ? `${to.secret ? $("sealed-title").textContent : to.title}｜風暴殘骸島 團錄` : "風暴殘骸島 團錄";
  $("front").hidden = Boolean(to);
  $("reader").hidden = !to;
  let turned = Promise.resolve();
  if (from && to) turned = book.turn(from.el, to.el, forward, animate);
  else {
    if (from) from.el.hidden = true;
    if (to) to.el.hidden = false;
    scrollTo({ top: 0, behavior: "instant" });
  }
  mark(to);
  turned.then(() => { if (from?.secret && !pages[now]?.secret) closeSecret(); });
  for (const near of [pages[index - 1], to, pages[index + 1]]) near?.el.querySelectorAll("img").forEach(img => { img.loading = "eager"; });
  if (to && (document.activeElement === document.body || from?.el.contains(document.activeElement))) to.el.querySelector("[tabindex='-1']")?.focus({ preventScroll: true });
}
let closeSecret = () => {};

function mark(page) {
  const id = page?.secret ? "sealed" : page?.id ?? "";
  $("progress").style.transform = `scaleX(${(now + 1) / pages.length})`;
  $("chapter-select").value = id;
  for (const link of document.querySelectorAll("#toc a, #toc-sealed")) {
    if (link.hash !== `#${id}`) { link.removeAttribute("aria-current"); continue; }
    link.setAttribute("aria-current", "page");
    // 只捲目錄本身。
    const list = $("toc");
    const box = list.getBoundingClientRect();
    const item = link.getBoundingClientRect();
    if (!list.contains(link)) continue;
    if (item.top < box.top) list.scrollTop -= box.top - item.top + item.height;
    else if (item.bottom > box.bottom) list.scrollTop += item.bottom - box.bottom + item.height;
  }
  for (const button of document.querySelectorAll(".rail button, .mobile-nav button")) {
    const step = Number(button.dataset.turn);
    const other = pages[now + step];
    button.disabled = step > 0 && !other;
    button.setAttribute("aria-label", `${step < 0 ? "上一頁" : "下一頁"}：${other?.title ?? (step < 0 ? "封面" : "沒有了")}`);
  }
}

const indexOf = hash => pages.findIndex(page => !page.secret && page.id === hash.replace("#", ""));
// 封面先翻開，再到第一頁。
function openCover() {
  if (still()) return show(0);
  if ($("cover").classList.contains("open")) return;
  $("cover").classList.add("open");
  setTimeout(() => { if (now < 0) show(0); $("cover").classList.remove("open"); }, 700);
}
function step(by) {
  if (now < 0) { if (by > 0) openCover(); return; }
  show(now + by);
}

function setUpTurning() {
  history.scrollRestoration = "manual";
  $("open-book").addEventListener("click", openCover);
  document.addEventListener("click", event => {
    const button = event.target.closest("[data-turn]");
    if (button) return step(Number(button.dataset.turn));
    const link = event.target.closest("a[href^='#']");
    if (!link || event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    link.closest("dialog")?.close();
    show(indexOf(link.hash));
  });
  $("chapter-select").addEventListener("change", event => show(indexOf(event.target.value)));
  addEventListener("popstate", () => show(indexOf(location.hash), { push: false }));
  addEventListener("keydown", event => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || document.querySelector("dialog[open]") || event.target.closest?.("select, input")) return;
    if (event.key === "ArrowRight") step(1);
    else if (event.key === "ArrowLeft") step(-1);
  });
  // 手機：往左滑是下一頁，往右滑是上一頁。
  let start = null;
  addEventListener("touchstart", event => {
    const { clientX: x, clientY: y } = event.touches[0];
    const busy = event.touches.length > 1 || document.querySelector("dialog[open]") || event.target.closest?.("select, input");
    start = busy || x < 20 || x > innerWidth - 20 ? null : { x, y, time: event.timeStamp };
  }, { passive: true });
  addEventListener("touchend", event => {
    if (!start) return;
    const dx = event.changedTouches[0].clientX - start.x;
    const dy = event.changedTouches[0].clientY - start.y;
    const quick = event.timeStamp - start.time < 700;
    start = null;
    if (quick && Math.abs(dx) > 55 && Math.abs(dx) > 1.8 * Math.abs(dy) && String(getSelection()) === "") step(dx < 0 ? 1 : -1);
  }, { passive: true });
  show(indexOf(location.hash), { push: false, animate: false });
}

// 讀者按了才載入曲子。site.json 沒填 bgm 時整個播放器不出現。
function setUpBgm({ bgm, bgmLoopStart = 0, bgmLoopEnd = 0 }) {
  if (!bgm) return;
  const box = $("bgm");
  const toggle = $("bgm-toggle");
  const volume = $("bgm-volume");
  let player = null;
  box.hidden = false;
  try { volume.value = localStorage.getItem("wreck-bgm-volume") ?? 0.5; } catch { /* 不給存就用預設 */ }
  volume.addEventListener("input", () => {
    if (player) player.gain.gain.value = Number(volume.value);
    try { localStorage.setItem("wreck-bgm-volume", volume.value); } catch { /* 同上 */ }
  });
  const show = on => { box.classList.toggle("on", on); toggle.setAttribute("aria-label", on ? "暫停音樂" : "播放音樂"); };
  toggle.addEventListener("click", async () => {
    if (player) return player.context.state === "running" ? player.context.suspend() : player.context.resume();
    toggle.disabled = true;
    const context = new AudioContext();
    try {
      await context.resume();
      const gain = new GainNode(context, { gain: Number(volume.value) });
      const buffer = await context.decodeAudioData(await read(bgm, "arrayBuffer"));
      const source = new AudioBufferSourceNode(context, { buffer, loop: true, loopStart: bgmLoopStart, loopEnd: bgmLoopEnd });
      source.connect(gain).connect(context.destination);
      source.start();
      player = { context, gain };
      context.onstatechange = () => show(context.state === "running");
      toggle.title = "";
      show(true);
    } catch {
      context.close();
      toggle.setAttribute("aria-label", "音樂沒有載到，再按一次試試");
      toggle.title = "音樂沒有載到，再按一次試試";
    }
    toggle.disabled = false;
  });
}

// 不公開的區域。content/secrets.md 存在才會有蠟封頁；看過提醒、按了打開，內容才放進書裡。翻走或重新整理就會再封起來。
async function setUpSealed() {
  const text = await read("content/secrets.md", "text").catch(() => "");
  const title = text.match(/^# +(.+)$/m)?.[1];
  const entries = parseChronicle(text);
  if (!title || entries.length === 0) return;
  for (const id of ["sealed-title", "warn-title", "toc-sealed"]) $(id).textContent = title;
  $("warn-text").textContent = text.slice(0, text.search(/^## /m)).split(/\r?\n/).filter(line => line.trim() && !line.startsWith("#")).join("");
  $("toc-sealed").hidden = false;
  $("chapter-select").append(el("option", { value: "sealed", text: title }));
  pages.push({ id: "sealed", el: $("sealed"), title });
  const first = pages.length;
  const button = $("open-sealed");
  closeSecret = () => {
    for (const page of pages.splice(first)) page.el.remove();
    $("flap").classList.remove("broken");
    addFolios();
    mark(pages[now]);
  };
  const open = () => {
    button.disabled = false;
    if (now !== first - 1 || pages.length > first) return $("flap").classList.remove("broken");
    for (const entry of entries) {
      const page = el("section", { class: "page sheet paper secret" },
        el("header", { class: "sheet-head" }, el("h3", { tabindex: "-1", text: entry.name }), entry.date && el("time", { text: entry.date })),
        ...entry.notes.map(note => el("p", { class: "sheet-note", text: note })),
        el("div", { class: "chapter" }, ...entry.chapters.flatMap(part => [el("h4", { text: part.title }), el("div", { class: "prose" }, ...part.blocks.map(block => drawBlock(block)))])));
      page.hidden = true;
      $("story").append(page);
      pages.push({ el: page, title: entry.name, secret: true });
    }
    addFolios();
    show(first);
  };
  button.addEventListener("click", () => $("warn").showModal());
  // 蠟封先裂開，再翻到裡面。
  $("warn-open").addEventListener("click", () => {
    $("warn").close();
    $("flap").classList.add("broken");
    if (still()) return open();
    button.disabled = true;
    setTimeout(open, 750);
  });
}

$("hero-circle").append(circle(8));
if (location.hash.length > 1) $("front").hidden = true; // 網址指到某一頁時，不先閃出封面

try {
  const [text, site, characters] = await Promise.all([read("content/chronicle.md", "text"), read("content/site.json", "json"), read("content/characters.json", "json")]);
  const sessions = parseChronicle(text);
  $("state").textContent = site.status || "";
  if (site.cover) Object.assign(document.querySelector("#cover .lid"), { src: site.cover, alt: site.coverAlt || "" });
  drawCharacters(characters);
  drawStory(sessions, site);
  await setUpSealed();
  addFolios();
  $("loading").remove();
  setUpTurning();
  setUpBgm(site);
} catch (error) {
  console.error(error);
  const loading = $("loading");
  if (loading) loading.textContent = "團錄沒有讀到，請重新整理一次。";
}
