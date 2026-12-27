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
      el("p", { class: "rel", text: person.relationship }),
      el("span", { class: "tag", text: person.tag })))));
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
      el("button", { type: "button", "aria-label": `放大插圖：${block.caption}`, onclick: () => zoom(block.src, block.caption, block.caption) },
        el("img", { src: block.src, alt: block.caption, loading: "lazy", decoding: "async" })),
      el("figcaption", { text: block.caption }));
  }
  return el("p", {}, ...(seen instanceof Set ? withNames(block.text, seen, first) : [block.text]));
}

function drawSketch([name, caption] = []) {
  if (!name) return null;
  return el("figure", { class: "sketch" }, el("img", { src: `images/sketch/${name}.svg`, alt: "", width: 300, height: 200, loading: "lazy", decoding: "async" }), caption && el("figcaption", { text: caption }));
}

function drawStory(sessions, { sketches = {}, plates = {} }) {
  const chapters = sessions.flatMap(session => session.chapters);
  const order = new Map(chapters.map((chapter, i) => [chapter, i]));
  $("story").replaceChildren(...sessions.map((session, s) => el("section", { class: "sheet paper", "aria-labelledby": `session-${s + 1}` },
    el("header", { class: "sheet-head" }, el("h2", { id: `session-${s + 1}`, text: session.name }), session.date && el("time", { text: session.date })),
    ...session.notes.map(note => el("p", { class: "sheet-note", text: note })),
    ...session.chapters.map(chapter => {
      const i = order.get(chapter);
      const seen = new Set();
      const [src, caption] = plates[chapter.title] || [];
      const body = chapter.blocks.map((block, k) => drawBlock(block, seen, k === 0));
      if (src) body.splice(1, 0, drawBlock({ type: "image", src, caption: caption || chapter.title }));
      return el("section", { class: `chapter ${i % 2 ? "ice" : "fire"}`, id: chapter.id, "aria-labelledby": `${chapter.id}-t` },
        el("header", { class: "chapter-head" },
          el("div", { class: "sigil" }, circle(i, chapter.numeral)),
          el("div", {}, el("p", { text: `第${chapter.numeral}章` }), el("h3", { id: `${chapter.id}-t`, text: chapter.title }))),
        el("div", { class: "prose" }, drawSketch(sketches[chapter.title]), ...body));
    }),
    s === sessions.length - 1 && el("footer", { class: "next" }, el("p", { text: `第${numeral(chapters.length + 1)}章還沒寫` }), el("p", { text: "他們還在島上。" })),
    el("img", { class: "stain", src: `images/${s % 2 ? "blot" : "ring"}.webp`, alt: "", loading: "lazy" }))));

  $("toc").append(...sessions.flatMap(session => [
    el("p", { text: session.name }),
    el("ol", {}, ...session.chapters.map(chapter => el("li", {}, el("a", { href: `#${chapter.id}` }, el("b", { text: chapter.numeral }), el("span", { text: chapter.title }))))),
  ]));
  $("chapter-select").append(...sessions.map(session => {
    const group = el("optgroup", { label: session.name });
    group.append(...session.chapters.map(chapter => el("option", { value: chapter.id, text: `第${chapter.numeral}章　${chapter.title}` })));
    return group;
  }));
  const last = sessions.at(-1);
  $("meta").textContent = `${sessions.length} 場團務，${chapters.length} 章${last.date ? `，寫到 ${last.date}` : ""}`;
}

function followReading() {
  const sections = [...document.querySelectorAll(".chapter")];
  const links = new Map([...document.querySelectorAll("#toc a")].map(a => [a.hash.slice(1), a]));
  const list = $("toc");
  let active = "";
  let queued = false;
  const update = () => {
    queued = false;
    const height = document.documentElement.scrollHeight - innerHeight;
    $("progress").style.transform = `scaleX(${height > 0 ? Math.min(1, Math.max(0, scrollY / height)) : 0})`;
    const line = innerHeight * .35;
    let current = sections[0];
    for (const section of sections) if (section.getBoundingClientRect().top <= line) current = section;
    if (height > 0 && scrollY >= height - 2) current = sections.at(-1);
    if (current.id === active) return;
    links.get(active)?.removeAttribute("aria-current");
    active = current.id;
    const link = links.get(active);
    link.setAttribute("aria-current", "location");
    $("chapter-select").value = active;
    // 只捲目錄本身，不動內文。
    const box = list.getBoundingClientRect();
    const item = link.getBoundingClientRect();
    if (item.top < box.top) list.scrollTop -= box.top - item.top + item.height;
    else if (item.bottom > box.bottom) list.scrollTop += item.bottom - box.bottom + item.height;
  };
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(update); } };
  addEventListener("scroll", queue, { passive: true });
  addEventListener("resize", queue);
  $("chapter-select").addEventListener("change", event => $(event.target.value)?.scrollIntoView());
  update();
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
      show(true);
    } catch { context.close(); }
    toggle.disabled = false;
  });
}

// 不公開的區域。content/secrets.md 存在才會出現；看過提醒、按了打開，內容才放進頁面。重新整理就會再關上。
async function setUpSealed() {
  const text = await read("content/secrets.md", "text").catch(() => "");
  const title = text.match(/^# +(.+)$/m)?.[1];
  const entries = parseChronicle(text);
  if (!title || entries.length === 0) return;
  const warning = text.slice(0, text.search(/^## /m)).split(/\r?\n/).filter(line => line.trim() && !line.startsWith("#")).join("");
  const body = $("sealed-body");
  const button = $("open-sealed");
  for (const id of ["sealed-title", "warn-title", "toc-sealed"]) $(id).textContent = title;
  $("warn-text").textContent = warning;
  $("sealed").hidden = $("toc-sealed").hidden = false;
  const close = () => {
    body.replaceChildren();
    $("flap").classList.remove("broken");
    body.hidden = true;
    button.textContent = "打開";
    button.setAttribute("aria-expanded", "false");
  };
  button.addEventListener("click", () => { if (body.hidden) $("warn").showModal(); else close(); });
  // 蠟封先裂開，再把內容放進來。
  $("warn-open").addEventListener("click", () => {
    $("warn").close();
    $("flap").classList.add("broken");
    if (still()) return open();
    button.disabled = true;
    setTimeout(() => { button.disabled = false; open(); }, 800);
  });
  const open = () => {
    body.replaceChildren(...entries.map(entry => el("article", { class: "sheet paper secret" },
      el("header", { class: "sheet-head" }, el("h3", { text: entry.name }), entry.date && el("time", { text: entry.date })),
      ...entry.notes.map(note => el("p", { class: "sheet-note", text: note })),
      ...entry.chapters.flatMap(part => [el("h4", { text: part.title }), el("div", { class: "prose" }, ...part.blocks.map(block => drawBlock(block)))]))));
    body.hidden = false;
    button.textContent = "收起來";
    button.setAttribute("aria-expanded", "true");
    body.focus({ preventScroll: true });
    body.scrollIntoView();
  };
}

$("hero-circle").append(circle(8));

// 封面翻開，再走到第一章。
$("open-book").addEventListener("click", () => {
  const go = () => document.querySelector(".chapter")?.closest(".sheet").scrollIntoView();
  if (still()) return go();
  $("cover").classList.add("open");
  setTimeout(go, 750);
  setTimeout(() => $("cover").classList.remove("open"), 2200);
});

try {
  const [text, site, characters] = await Promise.all([read("content/chronicle.md", "text"), read("content/site.json", "json"), read("content/characters.json", "json")]);
  const sessions = parseChronicle(text);
  $("state").textContent = site.status || "";
  if (site.cover) $("cover").replaceChildren(el("button", { type: "button", "aria-label": "放大封面", onclick: () => zoom(site.cover, site.coverAlt) }, el("img", { src: site.cover, alt: site.coverAlt })));
  drawCharacters(characters);
  drawStory(sessions, site);
  followReading();
  setUpBgm(site);
  await setUpSealed();
  if (location.hash) $(location.hash.slice(1))?.scrollIntoView({ behavior: "instant" });
} catch (error) {
  console.error(error);
  const loading = $("loading");
  if (loading) loading.textContent = "團錄沒有讀到，請重新整理一次。";
}
