// 翻頁：一次只顯示一頁。紙從右下角掀起來，沿著一條斜線往左翻；往回翻就是同一個動作倒著做。
const MARGIN = 26;    // 紙邊和陰影超出頁面的寬度
const DURATION = 850; // 翻一頁的毫秒數
const LIFT = 0.3;     // 剛掀起來時的斜度
const ABOVE = 260;    // 翻起來的紙角可以高出頁面多少

const ease = t => t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
const polygon = (points, dx, dy) => points.length < 3 ? "polygon(0 0, 0 0, 0 0)" : `polygon(${points.map(([x, y]) => `${(x + dx).toFixed(1)}px ${(y + dy).toFixed(1)}px`).join(", ")})`;

// 翻起來的紙只留在書上的部分（x >= 0）。
const onBook = points => points.flatMap((a, i) => {
  const b = points[(i + 1) % points.length];
  const out = a[0] >= 0 ? [a] : [];
  if (a[0] * b[0] < 0) out.push([0, a[1] + (b[1] - a[1]) * a[0] / (a[0] - b[0])]);
  return out;
});

// 折線：t 從 0（還沒翻）到 1（翻完）。
export function foldAt(t, width, middle, reach) {
  const angle = LIFT * (1 - t);
  const start = width + MARGIN + reach * Math.tan(LIFT);
  const x = start + (-MARGIN - 1 - start) * t;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const distance = ([px, py]) => (px - x) * cos + (py - middle) * sin; // 正的在折線右邊
  const mirror = point => { const s = distance(point); return [point[0] - 2 * s * cos, point[1] - 2 * s * sin]; };
  const cut = (points, side) => points.flatMap((a, i) => {
    const b = points[(i + 1) % points.length];
    const da = distance(a) * side;
    const db = distance(b) * side;
    const out = da >= 0 ? [a] : [];
    if (da * db < 0) out.push([a[0] + (b[0] - a[0]) * da / (da - db), a[1] + (b[1] - a[1]) * da / (da - db)]);
    return out;
  });
  return { x, angle, mirror, left: points => cut(points, -1), right: points => cut(points, 1) };
}

export function createBook(stage, still) {
  let finish = null;

  function part(name) {
    const node = document.createElement("i");
    node.className = name;
    return node;
  }

  // 把 from 換成 to。to 從頂端開始看；from 留在讀者原本看到的位置翻走。
  function turn(from, to, forward, animate) {
    finish?.();
    const top = stage.getBoundingClientRect().top + scrollY - (parseFloat(getComputedStyle(stage).scrollMarginTop) || 0);
    const target = Math.max(0, Math.min(scrollY, top));
    const offset = target - scrollY;
    const oldHeight = from.offsetHeight + offset;
    to.hidden = false;
    if (!animate || still()) {
      from.hidden = true;
      scrollTo({ top: target, behavior: "instant" });
      return Promise.resolve();
    }
    from.classList.add("leaving");
    from.style.top = `${offset}px`;
    stage.style.minHeight = `${Math.min(oldHeight, innerHeight)}px`;
    scrollTo({ top: target, behavior: "instant" });

    const lifted = forward ? from : to; // 被掀起來的那一頁
    const shift = forward ? offset : 0;
    const width = stage.clientWidth;
    const height = lifted.offsetHeight + shift;
    const seen = innerHeight - stage.getBoundingClientRect().top; // 畫面底部在書上的位置
    const middle = seen / 2;
    const box = part("turning");
    box.style.top = `${-ABOVE}px`;
    box.style.height = `${Math.min(height, seen + 120) + MARGIN + ABOVE}px`;
    const [shades, under, edge, flap, back] = ["shades", "fold-shadow", "edge-shadow", "flap", "flap-back"].map(part);
    flap.append(back);
    shades.append(under, edge);
    box.append(shades, flap);
    shades.style.top = `${ABOVE - MARGIN}px`;
    stage.append(box);
    lifted.classList.add("lifted");

    const whole = [[-MARGIN, shift - MARGIN], [width + MARGIN, shift - MARGIN], [width + MARGIN, height + MARGIN], [-MARGIN, height + MARGIN]];
    const sheet = [[0, shift], [width, shift], [width, height], [0, height]];
    const draw = t => {
      const fold = foldAt(t, width, middle, seen / 2 + MARGIN);
      const strength = Math.min(1, t * 6, (1 - t) * 6);
      const place = (node, [px, py], angle, down = MARGIN) => { node.style.transform = `translate(${(px + MARGIN).toFixed(1)}px, ${(py + down).toFixed(1)}px) rotate(${angle.toFixed(4)}rad)`; };
      lifted.style.clipPath = polygon(fold.left(whole), 0, -shift);
      flap.style.clipPath = polygon(onBook(fold.right(sheet).map(fold.mirror)), MARGIN, ABOVE);
      place(back, [fold.x, middle], fold.angle, ABOVE);
      place(under, [fold.x, middle], fold.angle);
      place(edge, fold.mirror([width, middle]), 2 * fold.angle + Math.PI);
      under.style.opacity = edge.style.opacity = strength;
    };

    return new Promise(resolve => {
      let done = false;
      let began = 0;
      finish = () => {
        if (done) return;
        done = true;
        finish = null;
        clearTimeout(fallback);
        box.remove();
        from.hidden = true;
        from.classList.remove("leaving");
        lifted.classList.remove("lifted");
        lifted.style.clipPath = from.style.top = stage.style.minHeight = "";
        resolve();
      };
      const fallback = setTimeout(() => finish?.(), DURATION + 900);
      const frame = now => {
        if (done) return;
        began ||= now;
        const t = Math.min(1, (now - began) / DURATION);
        draw(forward ? ease(t) : 1 - ease(t));
        if (t < 1) requestAnimationFrame(frame); else finish();
      };
      draw(forward ? 0 : 1);
      requestAnimationFrame(frame);
    });
  }

  return { turn, settle: () => finish?.() };
}
