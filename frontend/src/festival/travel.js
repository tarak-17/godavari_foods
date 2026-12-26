import { load, base, quiet } from "./art";
const art = {};
export function preload() {
  for (const key of ["cart", "road", "walk"])
    art[key] ??= load(base + key + ".webp");
}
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
export function travel(film, photos, navigateCart) {
  const cv = film.querySelector("canvas"),
    c = cv.getContext("2d"),
    skip = film.querySelector("button"),
    bar = film.querySelector("i");
  const items = photos.slice(-4).map(load);
  if (!c || !film.showModal || quiet()) {
    navigateCart();
    return;
  }
  let raf,
    done = false;
  function finish(navigate = true) {
    if (done) return;
    done = true;
    cancelAnimationFrame(raf);
    clearTimeout(fallback);
    film.close();
    if (navigate) {
      navigateCart();
      window.scrollTo(0, 0);
    }
  }
  const leave = () => finish(false);
  film.showModal();
  skip.focus();
  skip.onclick = () => finish();
  film.oncancel = (e) => {
    e.preventDefault();
    finish();
  };
  const fallback = setTimeout(() => finish(), 5600);
  let start;
  const duration = 4100;
  function draw(now) {
    if (
      !art.walk.naturalWidth ||
      !art.road.naturalWidth ||
      !art.cart.naturalWidth
    ) {
      raf = requestAnimationFrame(tick);
      return;
    }
    start ??= now;
    const p = clamp01((now - start) / duration),
      t = p * duration * 0.001;
    if (p >= 1 || quiet()) {
      finish();
      return;
    }
    bar.style.transform = "scaleX(" + p + ")";
    const w = innerWidth,
      h = innerHeight,
      d = Math.min(1.5, devicePixelRatio, 2000 / w);
    if (cv.width !== Math.round(w * d) || cv.height !== Math.round(h * d)) {
      cv.width = Math.round(w * d);
      cv.height = Math.round(h * d);
    }
    c.setTransform(d, 0, 0, d, 0, 0);
    const bg = art.road,
      bh = Math.max(h, w * 0.51),
      bw = (bh * bg.width) / bg.height,
      by = (h - bh) * 0.5;
    const horizon = Math.min(h * 0.89, by + bh * 0.833);
    const scale =
      Math.min(w * 0.00138, h * 0.00153) * (1 + 0.085 * sin(p * PI));
    const off = (bw - w) * (0.27 + 0.44 * p);
    c.drawImage(bg, -off, by, bw, bh);
    let g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, "#001710aa");
    g.addColorStop(0.39, "#15130909");
    g.addColorStop(0.8, "#0000");
    g.addColorStop(1, "#29140280");
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    fog(c, w * 0.75, h * 0.25, h * 0.6, "255,177,52", 0.13 + 0.06 * sin(t * 4));
    const x =
      w *
      (0.37 + p * 0.23 - 0.73 * Math.pow(1 - p, 10) + 0.64 * Math.pow(p, 11));
    const stride = t * 1.36,
      step = Math.floor(stride * 9) % 9;
    c.save();
    c.translate(x, horizon);
    c.scale(scale, scale);
    c.translate(-307, -240);
    oval(c, 296, 240, 285, 15, "#44210745");
    oval(c, 105, 240, 76, 8, "#25100266");
    oval(c, 408, 238, 158, 9, "#32190051");
    // Each cel contains a complete pose. Align the hooves to the road.
    drawFrame(c, art.walk, 3, 3, step, 222, 1, 389, 259);
    c.strokeStyle = "#532e11";
    c.lineWidth = 9;
    c.beginPath();
    c.moveTo(185, 129);
    c.lineTo(487, 77);
    c.stroke();
    c.strokeStyle = "#da9437";
    c.lineWidth = 3;
    c.stroke();
    c.save();
    c.translate(0, sin(t * 17) * 1.5);
    items.forEach((id, j) => {
      const pic = id;
      if (!pic.naturalWidth) return;
      c.save();
      c.translate(
        111 + (j - (items.length - 1) / 2) * 41,
        53 + sin(j * 6 + t * 11) * 2,
      );
      c.rotate(j % 2 ? 0.08 : -0.09);
      c.beginPath();
      c.roundRect(-32, -34, 64, 79, 6);
      c.fillStyle = "#f8d981";
      c.fill();
      c.clip();
      c.drawImage(pic, -29, -30, 58, 66);
      c.restore();
    });
    const cartImg = art.cart;
    c.drawImage(
      cartImg,
      0,
      0,
      cartImg.width * 0.447,
      cartImg.height,
      0,
      0,
      224,
      240,
    );
    c.restore();
    c.save();
    c.translate(111, 167);
    c.rotate((stride * 191) / 71);
    c.beginPath();
    c.arc(0, 0, 71, 0, PI * 2);
    c.clip();
    c.drawImage(cartImg, -111, -167, 500, 240);
    c.restore();
    for (let j = 0; j < 95; j++) {
      const age = (t * 1.27 + j * 0.618) % 1;
      const origin = [103, 292, 449][j % 3];
      fog(
        c,
        origin - age * 155 + sin(j * 8) * 18,
        242 - age * (40 + sin(j * 72) * 25),
        5 + age * 24,
        "255,191,111",
        0.24 * (1 - age),
      );
    }
    c.restore();
    for (let j = 0; j < 62; j++) {
      const xx = ((j * 0.618 + 5 - t * (0.06 + 0.025 * (j % 4))) % 1) * w,
        yy = (0.25 + 0.72 * ((j * 0.372) % 1)) * h + 16 * sin(t * 2 + j);
      oval(
        c,
        xx,
        yy,
        1.4,
        1,
        "rgba(255,235,158," + (0.35 + 0.32 * cos(j + t * 3)) + ")",
      );
    }
    // Close grasses move faster than the distant palms.
    c.lineCap = "round";
    for (let j = 0; j < 65; j++) {
      const q = (j * 0.516 + 5 - t * 0.39) % 1,
        xx = q * w,
        sz = h * (0.02 + 0.068 * (sin(j * 3.82) * 0.5 + 0.5));
      c.strokeStyle = j % 2 ? "#74652685" : "#e6b64a81";
      c.lineWidth = 3 + (j % 5);
      c.beginPath();
      c.moveTo(xx, h + 10);
      c.quadraticCurveTo(xx + 23, h - sz * 0.9, xx + 36, h - sz);
      c.stroke();
    }
    film.style.opacity = String(clamp01((1 - p) * 11));
    raf = requestAnimationFrame(tick);
  }
  function tick(now) {
    try {
      draw(now);
    } catch (error) {
      console.warn("Skipping cart animation", error);
      finish();
    }
  }
  film.style.opacity = "1";
  raf = requestAnimationFrame(tick);
  return leave;
}
function drawFrame(c, img, cols, rows, n, x, y, w, h) {
  if (!img.naturalWidth) return;
  let a = img.naturalWidth / cols,
    b = img.naturalHeight / rows;
  c.drawImage(img, (n % cols) * a, Math.floor(n / cols) * b, a, b, x, y, w, h);
}
