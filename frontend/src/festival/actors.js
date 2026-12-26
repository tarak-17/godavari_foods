import { quiet, load, base, sparkle } from "./art";
const { sin, cos, PI } = Math,
  clamp01 = (x) => Math.max(0, Math.min(1, x));
function fog(ctx, x, y, r, rgb, alpha) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, "rgba(" + rgb + "," + clamp01(alpha) + ")");
  g.addColorStop(1, "rgba(" + rgb + ",0)");
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}
function oval(c, x, y, rx, ry, col, a = 0) {
  c.beginPath();
  c.ellipse(x, y, rx, ry, a, 0, PI * 2);
  c.fillStyle = col;
  c.fill();
}
function drawFrame(c, img, cols, rows, n, x, y, w, h) {
  if (!img.naturalWidth) return;
  let a = img.naturalWidth / cols,
    b = img.naturalHeight / rows;
  c.drawImage(img, (n % cols) * a, Math.floor(n / cols) * b, a, b, x, y, w, h);
}
export function mountActor(host, kind) {
  const art = {};
  const source = { birds: "spar", lady: "draw", fire: "fire" }[kind];
  let dispose;
  function festivalActor(selector, label, w, h, paint) {
    if (selector !== "." + kind) return;
    const button = host,
      cv = document.createElement("canvas");
    art[source] = load(base + source + ".webp");
    button.setAttribute("aria-label", label);
    button.title = label;
    cv.width = w * 2;
    cv.height = h * 2;
    button.append(cv);
    const c = cv.getContext("2d");
    c.scale(2, 2);
    let time = 0,
      until = -5,
      hover = false,
      visible = false,
      mouse = 0.5,
      raf,
      last = 0,
      force = true;
    function motion(now) {
      if (!visible) return;
      if (force || now - last >= 32) {
        time += Math.min(0.055, (now - last) * 0.001);
        last = now;
        const still = quiet();
        c.clearRect(0, 0, w, h);
        paint(
          c,
          still ? 0 : time,
          !still && (hover || time < until),
          mouse,
          still,
        );
        force = false;
      }
      if (!quiet()) raf = requestAnimationFrame(motion);
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) button.classList.add("sf-visible");
      cancelAnimationFrame(raf);
      if (visible) {
        last = performance.now();
        force = true;
        motion(last);
      }
    });
    observer.observe(button);
    art[source].onload = () => {
      force = true;
      if (visible && quiet()) motion(performance.now());
    };
    dispose = () => {
      visible = false;
      observer.disconnect();
      cancelAnimationFrame(raf);
      button.replaceChildren();
      art[source].onload = null;
      button.onclick =
        button.onpointermove =
        button.onpointerenter =
        button.onpointerleave =
          null;
    };
    button.onpointerenter = (e) => {
      if (e.pointerType === "mouse") hover = true;
    };
    button.onpointerleave = () => (hover = false);
    button.onpointermove = (e) => {
      let rect = button.getBoundingClientRect();
      mouse = clamp01((e.clientX - rect.left) / rect.width);
    };
    button.onclick = () => {
      until = time + 2.6;
      if (!quiet()) {
        let r = button.getBoundingClientRect();
        sparkle(r.left + r.width / 2, r.top + r.height * 0.6);
      }
    };
  }
  let phase = 0,
    lastBird = 0,
    leap = 0,
    wasHot = false;
  festivalActor(
    ".birds",
    "Kodi Pandem · Tap for a high jump",
    340,
    200,
    (c, t, hot, m, still) => {
      if (hot && !wasHot) phase = 0.34;
      let dt = Math.max(0, t - lastBird);
      lastBird = t;
      phase = (phase + dt / (hot ? 1.42 : 3.15)) % 1;
      leap += (Number(hot) - leap) * Math.min(1, dt * 8);
      wasHot = hot;
      const f = still ? 0.05 : phase;
      const frames = [
        0, 1, 0, 1, 2, 2, 3, 4, 5, 6, 7, 8, 9, 8, 9, 10, 11, 1, 0, 0,
      ];
      const pos = [
        0.06, 0.12, 0.17, 0.22, 0.28, 0.34, 0.4, 0.45, 0.49, 0.54, 0.59, 0.63,
        0.68, 0.71, 0.74, 0.79, 0.84, 0.89, 0.96, 1,
      ];
      for (let j = 0; j < 2; j++) {
        const delay = j ? 0.021 : 0,
          p = (f + 1 - delay) % 1,
          i = frames[pos.findIndex((x) => p < x)],
          v = clamp01((p - 0.45) / 0.35),
          air = 4 * v * (1 - v);
        const x =
          79 + 26 * air + 3 * sin(p * PI * 4) + (hot ? (m - 0.5) * 8 : 0);
        c.save();
        if (j) {
          c.translate(340, 0);
          c.scale(-1, 1);
          c.filter = "saturate(0.26) brightness(1.36) contrast(1.12)";
        }
        oval(
          c,
          x,
          179,
          63 - 18 * air,
          6,
          "rgba(77,48,17," + (0.18 - 0.1 * air) + ")",
        );
        let ground = [
          0.885, 0.88, 0.88, 0.88, 0.9, 0.9, 0.83, 0.82, 0.86, 0.82, 0.91, 0.93,
        ][i];
        drawFrame(
          c,
          art.spar,
          4,
          3,
          i,
          x - 72,
          181 - ground * 144 - air * (26 + 26 * leap),
          144,
          144,
        );
        c.restore();
      }
      if (still) return;
      const a = clamp01((f - 0.455) * 2);
      for (let j = 0; j < 28; j++) {
        const r = ((j * 7) % 17) / 17;
        if (a > 0 && a < 1)
          fog(
            c,
            170 + sin(j * 19) * (38 + 105 * a),
            179 - 42 * a * r,
            7 + 22 * a,
            "186,121,45",
            0.14 * sin(a * PI) * (1 + leap),
          );
      }
      if (f > 0.56) {
        const u = clamp01((f - 0.56) / 0.43);
        for (let j = 0; j < (hot ? 19 : 5); j++) {
          let a = sin(j * 12.38),
            x = 170 + u * 158 * a,
            y = 104 - 31 * leap - u * (100 + sin(j) * 100) + u * u * 240;
          c.save();
          c.translate(x, y);
          c.rotate(j + 7 * u);
          c.globalAlpha = 1 - u;
          oval(c, 0, 0, 6, 1.6, j % 2 ? "#a05928" : "#57412c");
          c.restore();
        }
      }
    },
  );
  festivalActor(
    ".lady",
    "Muggu · Tap to scatter flower petals",
    175,
    160,
    (c, t, hot, m, still) => {
      const seq = [0, 0, 1, 2, 3, 4, 5, 0],
        i = seq[Math.floor(t * 3.2) % seq.length];
      drawFrame(c, art.draw, 3, 2, i, 9, 0, 156, 156);
      if (still) return;
      for (let j = 0; j < (hot ? 62 : 16); j++) {
        const a = (j * 0.618 + t * 0.43) % 1,
          theta = j * 2.4,
          r = hot ? 76 : 56;
        const x =
            85 + cos(theta) * r * (0.7 + 0.3 * a) + (hot ? (m - 0.5) * 14 : 0),
          y = 135 + sin(theta) * 16 - a * (hot ? 58 : 11);
        c.globalAlpha = sin(a * PI);
        oval(
          c,
          x,
          y,
          hot ? 3.5 : 1.6,
          hot ? 1.8 : 1,
          ["#ea9234", "#db3464", "#edb419"][j % 3],
          theta + t * 3,
        );
      }
      c.globalAlpha = 1;
    },
  );
  festivalActor(
    ".fire",
    "Bhogi · Tap for sparks",
    160,
    200,
    (c, t, hot, m, still) => {
      drawFrame(c, art.fire, 1, 1, 0, 14, 41, 132, 157);
      if (still) return;
      c.globalCompositeOperation = "screen";
      fog(c, 78, 122, 80, "255,125,15", 0.24 + 0.08 * sin(18 * t));
      for (let j = 0; j < 75; j++) {
        const p = (j * 0.618 + t * (0.6 + (j % 6) * 0.08)) % 1;
        const x =
            80 +
            sin(j * 5.1) * 31 * (1 - p) +
            sin(6 * t + p * 7 + j) * 7 +
            (hot ? (m - 0.5) * 42 * p : 0),
          y = 151 - p * (hot ? 142 : 105);
        fog(c, x, y, 14 * (1 - p) + 2, "255,95,8", 0.6 * (1 - p));
        if (hot || j % 3 === 0)
          oval(c, x + sin(j) * p * 45, y - 13, 1, 2, "#ffcf4c");
      }
      c.globalCompositeOperation = "source-over";
    },
  );
  return dispose;
}
