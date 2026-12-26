import { animate } from "./animate";
import { base, load } from "./art";

export function mountWagon(canvas, photos) {
  const cart = load(base + "cart.webp");
  const walk = load(base + "walk.webp");
  const items = photos.slice(-3).map(load);
  const link = canvas.closest("[data-sf-cart]");
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  canvas.width = 340;
  canvas.height = 163;
  let stride = 0, time = 0;

  function draw(dt, still) {
    time += dt;
    const speed = link?.matches(":hover") ? 1.35 : 1;
    if (!still) stride += dt * speed * (1 + .12 * Math.sin(time * 1.2));
    const phase = still ? 0 : stride;
    const pose = Math.floor(phase * 9) % 9;
    const fw = walk.naturalWidth / 3, fh = walk.naturalHeight / 3;
    const breath = still ? 0 : 2 * Math.sin(time * 3);
    ctx.setTransform(0.5, 0, 0, 0.5, 0, 0);
    ctx.clearRect(0, 0, 680, 326);
    // Track the team within the icon, keeping the wheel and hooves grounded.
    ctx.translate(32 + 28 * Math.sin(phase * 1.1), 40);
    for (const [x, width, alpha] of [[306, 293, .13], [111, 73, .27], [410, 155, .22]]) {
      ctx.beginPath();
      ctx.ellipse(x, 240, width, 10, 0, 0, 2 * Math.PI);
      ctx.fillStyle = `rgba(70,43,15,${alpha})`;
      ctx.fill();
    }
    ctx.drawImage(walk, (pose % 3) * fw, Math.floor(pose / 3) * fh, fw, fh,
      222, 1 - breath, 389, 259 + breath);
    ctx.strokeStyle = "#86501e";
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(185, 129);
    ctx.lineTo(487, 77 - breath);
    ctx.stroke();
    items.forEach((img, i) => {
      if (img.naturalWidth) ctx.drawImage(img, 76 + (i - (items.length - 1) / 2) * 50, 4, 70, 80);
    });
    ctx.drawImage(cart, 0, 0, cart.width * .447, cart.height, 0, 0, 224, 240);
    ctx.save();
    ctx.translate(111, 167);
    ctx.rotate(phase * 191 / 71);
    ctx.beginPath();
    ctx.arc(0, 0, 71, 0, 2 * Math.PI);
    ctx.clip();
    ctx.drawImage(cart, -111, -167, 500, 240);
    ctx.restore();
    if (still) return;
    for (let i = 0; i < 12; i++) {
      const age = (phase * 2 + i * .618) % 1;
      ctx.beginPath();
      ctx.arc((i % 2 ? 305 : 465) - age * 75, 239 - age * (18 + i * 2),
        4 + age * 8, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(191,131,54,${.36 * (1 - age)})`;
      ctx.fill();
    }
  }
  return animate({ cart, walk }, [canvas], () => canvas.offsetWidth > 0, draw);
}
