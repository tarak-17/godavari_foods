import { animate } from "./animate";
import { useEffect, useRef } from "react";
import { base, load } from "./art";
import { useFestival } from "./context";

const { sin, cos, PI, min, max } = Math;
const clamp = (v, a, b) => min(b, max(a, v));

export function Thoranalu() {
  const canvas = useRef(null);
  const { enabled } = useFestival();
  useEffect(() => {
    if (enabled) return mountLeaves(canvas.current);
  }, [enabled]);
  return enabled ? <canvas ref={canvas} className="sf-thoranalu" aria-hidden="true" /> : null;
}

export function HomeKites() {
  const canvas = useRef(null);
  const handle = useRef(null);
  const { enabled } = useFestival();
  useEffect(() => {
    if (enabled) return mountKites(canvas.current, handle.current);
  }, [enabled]);
  return enabled ? (
    <>
      <canvas ref={canvas} className="sf-sky" aria-hidden="true" />
      <button ref={handle} hidden className="sf-kite" type="button"
        title="Drag to cut kite strings"
        aria-label="Fly the orange kite with arrow keys. Press Escape to place it." />
    </>
  ) : null;
}

function fit(el, w, h) {
  let d = min(2, devicePixelRatio);
  el.width = w * d;
  el.height = h * d;
  let ctx = el.getContext("2d");
  ctx.scale(d, d);
  return ctx;
}

function mountLeaves(tying) {
  const images = { child: load(base + "child.webp"), leaves: load(base + "leaves.webp") };
  const logo = tying.previousElementSibling;
  const links = tying.nextElementSibling;
  const row = tying.parentElement;
  let width, height, g, t = 0;
  function resize() {
    const left = logo.getBoundingClientRect().right + 4;
    const gap = links.getBoundingClientRect().left - left - 4;
    width = min(gap, 155);
    height = row.clientHeight;
    tying.hidden = width < 18;
    if (tying.hidden || !height) return false;
    tying.style.left = left - row.getBoundingClientRect().left + (gap - width) / 2 + "px";
    tying.style.width = width + "px";
    g = fit(tying, width, height);
    return true;
  }
  function tie() {
    g.clearRect(0, 0, width, height);
    const poses = [0, 1, 0, 1, 2, 1, 2, 1];
    const pose = poses[Math.floor(t / 0.48) % poses.length];
    const h = min(height * 0.92, width * 1.68),
      w = h / 2;
    const y = height - h - 1 - (pose === 1 ? 2 : 0);
    const x = [0, 0.05, 0.08][pose] * w;
    const hand = x + w * [0.61, 0.59, 0.61][pose];
    const length = width - hand;
    const loose = pose === 0 ? 6 : pose === 1 ? 3 : 0;
    const depth = min(24, max(10, length * 0.27));
    // Draw the falling curve of the leaves between the child's fingers and the hook.
    for (let i = 0; i < length; i += 1) {
      let u = i / length,
        offset = sin(u * PI) * (5 + loose + sin(t * 2)) + (y + 3) * (1 - u) + 2;
      g.drawImage(
        images.leaves,
        u * images.leaves.width,
        0,
        (images.leaves.width * 1.25) / length,
        724,
        hand + i,
        offset - depth * 0.25,
        1.3,
        depth,
      );
    }
    g.drawImage(images.child, pose * 256, 0, 256, 512, x, y, w, h);
  }

  return animate(images, [...row.children, row].filter(el => el !== tying), resize, (dt, still) => {
    t = still ? 2 : t + dt;
    tie();
  });
}

const positionKey = "godavari:kite-position";

function readPosition() {
  try {
    const point = JSON.parse(localStorage.getItem(positionKey));
    if ([point.x, point.y].every(v => Number.isFinite(v) && v >= 0 && v <= 100)) return point;
  } catch { /* Storage may be unavailable. */ }
  return null;
}

// The nearest clear point lies on a viewport or expanded control edge.
function nearest(x, y, bounds, controls) {
  const { left, right, top, bottom } = bounds;
  x = clamp(x, left, right);
  y = clamp(y, top, bottom);
  const clear = (a, b) => !controls.some(r =>
    a > r.left && a < r.right && b > r.top && b < r.bottom);
  if (clear(x, y)) return { x, y };
  let best = { x, y }, distance = Infinity;
  const xs = [x, left, right], ys = [y, top, bottom];
  for (const r of controls) {
    xs.push(r.left, r.right);
    ys.push(r.top, r.bottom);
  }
  for (const a of xs) {
    if (a < left || a > right) continue;
    for (const b of ys) {
      if (b < top || b > bottom) continue;
      const d = (a - x) ** 2 + (b - y) ** 2;
      if (d < distance && clear(a, b)) {
        best = { x: a, y: b };
        distance = d;
      }
    }
  }
  return best;
}

function mountKites(sky, handle) {
  const images = { kite: load(base + "kite.webp") };
  const hero = document.querySelector("main > section");
  const p = { x: 0, y: 0 };
  let anchor = readPosition();
  function obstacles() {
    const pad = s / 2 + 5;
    return Array.from(document.querySelectorAll(
      "a,button,input,select,textarea,summary,[role=button],[role=link],label,[contenteditable=true],[tabindex]"
    )).filter(el => el !== handle).map(el => el.getBoundingClientRect())
      .filter(r => r.width && r.height && r.bottom > 0 && r.top < H)
      .map(r => ({left:r.left-pad, right:r.right+pad, top:r.top-pad, bottom:r.bottom+pad}));
  }
  function safePoint(x, y, controls) {
    const pad = s / 2 + 5;
    return nearest(x, y, {
      left: pad, right: W - pad, top: height + pad, bottom: H - pad - (small ? 65 : 0),
    }, controls);
  }
  function place() {
    const point = safePoint(p.x, p.y, obstacles());
    anchor = { x: 100 * point.x / W, y: 100 * point.y / H };
    try { localStorage.setItem(positionKey, JSON.stringify(anchor)); } catch { /* Session only. */ }
    end();
  }
  const others = [{ hue: 157 }, { hue: 303 }, { hue: 77 }];
  let W, H, s, c, small, height, pointer, t = 0, keys = false;
  function resize() {
    W = document.documentElement.clientWidth;
    H = innerHeight;
    small = W < 768;
    height = small ? 64 : 80;
    s = small ? 43 : clamp(W * 0.043, 46, 66);
    handle.style.width = handle.style.height = s + "px";
    c = fit(sky, W, H);
    return true;
  }
  function kite(x, y, size, angle, hue, falling = false) {
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    c.strokeStyle = "#cb8b38ba";
    c.lineWidth = 0.9;
    c.beginPath();
    c.moveTo(0, size * 0.43);
    c.bezierCurveTo(
      0,
      size * 0.84,
      -size * 0.58,
      size * 0.9,
      -size * 0.31 + sin(t * 4 + x * 0.005) * size * 0.21,
      size * 1.42,
    );
    c.stroke();
    if (hue) c.filter = "hue-rotate(" + hue + "deg)";
    c.drawImage(images.kite, -size / 2, -size / 2, size, size);
    c.restore();
    if (!falling) {
      c.strokeStyle = "#98662499";
      c.beginPath();
      c.moveTo(x, y);
      c.quadraticCurveTo(
        x - 10,
        y + size * 1.62,
        x - size * 2.4,
        y + size * 2.65,
      );
      c.stroke();
    }
  }
  function gap(x, y, a, b, u, v) {
    let dx = u - a,
      dy = v - b,
      l = clamp(((x - a) * dx + (y - b) * dy) / (dx * dx + dy * dy || 1), 0, 1);
    return Math.hypot(x - a - l * dx, y - b - l * dy);
  }
  let prev;
  function fly(dt, still) {
    t += dt;
    c.clearRect(0, 0, W, H);
    if (still) {
      handle.hidden = true;
      return;
    }
    handle.hidden = false;
    const active = pointer != null || keys;
    const fraction = clamp(
      scrollY / max(1, (hero?.offsetHeight || H) * 0.9),
      0,
      1,
    );
    const homeX =
      W -
      s * 0.75 -
      (1 - fraction) * W * (small ? 0.065 : 0.115) +
      sin(t * 0.89) * s * 0.1;
    let homeY =
      height + (H - height) * (0.163 + fraction * 0.16) + cos(t * 0.85) * 10;
    // On narrow layouts the first screen is mostly copy. Start in the top gutter.
    if (W < 1024) {
      homeY = fraction * homeY + (1 - fraction) * (height + 36 + 5 * cos(t));
    }
    const controls = active ? [] : obstacles();
    if (!active) {
      const target = anchor
        ? safePoint(anchor.x * W / 100, anchor.y * H / 100, controls)
        : safePoint(homeX, homeY, controls);
      const k = p.x && dt ? 1 - Math.exp(-dt * 8) : 1;
      p.x += (target.x + (anchor ? 3 * sin(t * 1.2) : 0) - p.x) * k;
      p.y += (target.y + (anchor ? 3 * cos(t * 1.6) : 0) - p.y) * k;
    }
    handle.style.transform =
      "translate3d(" + (p.x - s / 2) + "px," + (p.y - s / 2) + "px,0)";
    // Yield the whole hit area to the shop if it would overlap a control.
    const under = controls.some(r => p.x > r.left + 4 && p.x < r.right - 4 &&
      p.y > r.top + 4 && p.y < r.bottom - 4);
    handle.style.pointerEvents = under ? "none" : "auto";
    others.forEach((o, i) => {
      c.globalAlpha = 1;
      const size = s * [0.65, 0.56, 0.52][i];
      const x0 = (small ? [0.38, 0.14, 0.92] : [0.55, 0.035, 0.96])[i] * W;
      const x1 = [0.045, 0.945, 0.03][i] * W;
      let x = clamp(
        x0 + (x1 - x0) * fraction + sin(t * 0.56 + i * 2) * s * 0.28,
        size * 0.6,
        W - size * 0.6,
      );
      let y =
        height +
        (H - height) *
          ([0.104, 0.55, 0.64][i] + 0.032 * sin(t * 0.91 + i * 4)) +
        12 * sin(scrollY * 0.004 + i);
      if (W < 1024 && i === 0) {
        y = fraction * y + (1 - fraction) * (height + 27 + 6 * sin(t));
      }
      if (o.cut != null) {
        const a = t - o.cut;
        if (a > 6) {
          o.cut = null;
          o.arrival = t;
          return;
        }
        // Linear air resistance brings the descent to terminal velocity.
        x = o.x + sin(a * 3.5) * s * 0.92 + a * (o.x < W / 2 ? 16 : -16);
        y =
          o.y +
          H * 0.21 * (a - 0.42 * (1 - Math.exp(-a * 2.4))) +
          6 * (1 - Math.exp(-a * 2)) * sin(a * 5);
        kite(x, y, size, sin(a * 3.6) * 0.91 + a * 0.47, o.hue, true);
        return;
      }
      if (active && prev) {
        for (let j = 0; j <= 12; j++) {
          let l = j / 12;
          if (
            gap(
              x - 20 * l * (1 - l) - 2.4 * size * l * l,
              y + 3.24 * size * l * (1 - l) + 2.65 * size * l * l,
              prev.x,
              prev.y,
              p.x,
              p.y,
            ) <
            s * 0.42
          ) {
            Object.assign(o, { cut: t, x, y });
            break;
          }
        }
      }
      c.globalAlpha = (active ? 1 : 0.78) * clamp((t - (o.arrival ?? -1)) * 2, 0, 1);
      kite(x, y, size, 0.25 * sin(i + t * 1.4) + 0.26, o.hue);
    });
    prev = active ? { ...p } : null;
    c.globalAlpha = under ? 0.28 : active ? 1 : 1 - fraction * 0.17;
    kite(p.x, p.y, s, 0.2 + 0.2 * sin(t * 1.48), 0);
    c.globalAlpha = 1;
  }

  function move(e) {
    if (pointer !== e.pointerId) return;
    p.x = clamp(e.clientX, 5, W - 5);
    p.y = clamp(e.clientY, 5, H - 5);
  }
  function end() {
    const id = pointer;
    pointer = null;
    keys = false;
    prev = null;
    if (id != null && handle.hasPointerCapture(id)) handle.releasePointerCapture(id);
  }
  function down(e) {
    if (!e.isPrimary || e.button !== 0 || pointer != null) return;
    handle.setPointerCapture(e.pointerId);
    pointer = e.pointerId;
    prev = { ...p };
    move(e);
  }
  function up(e) {
    if (pointer !== e.pointerId) return;
    // Include even a fast swipe completed between two frames.
    move(e);
    fly(0, false);
    place();
    handle.style.pointerEvents = "none";
  }
  function key(e) {
    if (e.key === "Escape" && keys) return place();
    if (pointer != null || !e.key.startsWith("Arrow")) return;
    e.preventDefault();
    keys = true;
    prev ??= { ...p };
    p.x = clamp(p.x + 20 * ((e.key === "ArrowRight") - (e.key === "ArrowLeft")), 0, W);
    p.y = clamp(p.y + 20 * ((e.key === "ArrowDown") - (e.key === "ArrowUp")), 0, H);
  }
  const events = { pointerdown: down, pointermove: move, pointerup: up,
    pointercancel: end, lostpointercapture: end, keydown: key, blur: () => keys ? place() : end() };
  const stop = animate(images, [], resize, fly, end);
  for (const [type, fn] of Object.entries(events)) handle.addEventListener(type, fn);
  return () => {
    stop();
    end();
    for (const [type, fn] of Object.entries(events)) handle.removeEventListener(type, fn);
  };
}
