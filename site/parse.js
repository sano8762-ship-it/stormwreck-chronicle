// 把團錄的 Markdown 變成資料。格式和《風暴殘骸島_團錄.md》一樣：
//   ## 第一團（2026-12-12）   一場團務
//   ### 上島                  一章
//   一般段落                  內文
//   > 一句話                  引文
//   ![圖說](images/x.webp)    插圖，可以放在章裡任何地方
const DIGITS = ["", "一", "二", "三", "四", "五", "六", "七", "八", "九"];

export function numeral(n) {
  if (n < 10) return DIGITS[n];
  if (n < 100) return (n < 20 ? "" : DIGITS[Math.floor(n / 10)]) + "十" + DIGITS[n % 10];
  const rest = n % 100;
  return DIGITS[Math.floor(n / 100)] + "百" + (rest === 0 ? "" : rest < 10 ? "零" + DIGITS[rest] : (rest < 20 ? "一" : "") + numeral(rest));
}

export function parseChronicle(text) {
  const sessions = [];
  let session = null;
  let chapter = null;
  let count = 0;
  for (const raw of text.replace(/^\uFEFF/, "").split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || /^# /.test(line)) continue;
    let m;
    if ((m = line.match(/^## +(.+)$/))) {
      const parts = m[1].match(/^(.*?)\s*[（(](.+?)[）)]\s*$/);
      session = { name: parts ? parts[1] : m[1], date: parts ? parts[2] : "", notes: [], chapters: [] };
      sessions.push(session);
      chapter = null;
    } else if ((m = line.match(/^### +(.+)$/)) && session) {
      count += 1;
      chapter = { id: `s${sessions.length}-${session.chapters.length + 1}`, numeral: numeral(count), title: m[1], blocks: [] };
      session.chapters.push(chapter);
    } else if (chapter && (m = line.match(/^!\[(.*?)\]\((.+?)\)$/))) {
      chapter.blocks.push({ type: "image", caption: m[1], src: m[2] });
    } else if (chapter && (m = line.match(/^> *(.+)$/))) {
      chapter.blocks.push({ type: "quote", text: m[1] });
    } else if (chapter) {
      chapter.blocks.push({ type: "text", text: line });
    } else if (session) {
      session.notes.push(line);
    }
  }
  return sessions.filter(s => s.chapters.length > 0);
}
