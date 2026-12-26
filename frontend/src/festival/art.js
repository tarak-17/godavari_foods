export const base = import.meta.env.BASE_URL + "sankranthi/";
export const quiet = () =>
  matchMedia("(prefers-reduced-motion: reduce)").matches;
export function load(src) {
  const img = new Image();
  img.src = src;
  return img;
}
export function sparkle(x, y, host = document.body) {
  if (quiet()) return;
  for (let i = 0; i < 13; i++) {
    let a = i * 2.4,
      s = document.createElement("span");
    s.className = "sf-star";
    s.textContent = "✦";
    s.style.cssText = "left:" + x + "px;top:" + y + "px";
    host.append(s);
    s.animate(
      [
        { transform: "scale(.2)" },
        { opacity: 1, offset: 0.25 },
        {
          opacity: 0,
          transform:
            "translate(" +
            Math.cos(a) * 85 +
            "px," +
            Math.sin(a) * 68 +
            "px) rotate(120deg) scale(.5)",
        },
      ],
      { duration: 600 + i * 15, easing: "ease-out" },
    ).onfinish = () => s.remove();
  }
}
export function fly(url, start) {
  const cart = [...document.querySelectorAll("[data-sf-cart]")].find(
    (el) => el.offsetWidth,
  );
  if (!cart || !url || !start || !Element.prototype.animate) return;
  if (quiet()) return;
  const end = cart.getBoundingClientRect(),
    x = start.x + start.width / 2,
    y = start.y + start.height / 2,
    dx = end.x + end.width * 0.25 - x,
    dy = end.y + end.height * 0.35 - y;
  const f = document.createElement("img");
  f.className = "sf-flight";
  f.alt = "";
  f.src = url;
  f.style.cssText =
    "left:" + (x - 33) + "px;top:" + (y - 33) + "px;width:66px;height:66px";
  document.body.append(f);
  f.animate(
    [
      { transform: "scale(.7)" },
      {
        transform:
          "translate(" + dx * 0.3 + "px," + (dy * 0.59 - 30) + "px) scale(1.1)",
        offset: 0.5,
      },
      { transform: "translate(" + dx + "px," + dy + "px) scale(.25)" },
    ],
    { duration: 620, easing: "ease-in-out" },
  ).onfinish = () => {
    f.remove();
    sparkle(x + dx, y + dy);

  };
}
