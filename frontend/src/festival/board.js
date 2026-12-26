import { sparkle } from "./art";
function mat() {
  return (
    '<div class="gunda"><div class="gtitle"><span lang="te">గుండాట</span>GUNDATA</div><div class="cloth" aria-hidden="true">' +
    [3, 6, 2, 5, 1, 4]
      .map(
        (n) =>
          '<div class="square s' +
          n +
          '" data-cell="' +
          n +
          '"><strong>' +
          n +
          "</strong></div>",
      )
      .join("") +
    '</div><div class="gmessage" aria-live="polite">Happy Sankranthi!</div></div>'
  );
}
// A repeatable visual sequence per order, independent of the payment amount.
function orderRandom(orderId) {
  let state = 17;
  for (const ch of String(orderId)) state = Math.imul(state, 31) + ch.charCodeAt(0);
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let n = Math.imul(state ^ (state >>> 15), state | 1);
    n ^= n + Math.imul(n ^ (n >>> 7), n | 61);
    return ((n ^ (n >>> 14)) >>> 0) / 4294967296;
  };
}

export function startRoll(host, amount, orderId, complete) {
  const random = orderRandom(orderId);
  const num = 1 + Math.floor(random() * 6);
  host.innerHTML = mat();
  const root = host.firstChild,
    field = root.querySelector(".cloth"),
    msg = root.querySelector(".gmessage"),
    target = root.querySelector(".s" + num);
  const controller = new AbortController(),
    signal = controller.signal;
  let done = false,
    timeout,
    token,
    animation;
  function stop() {
    done = true;
    controller.abort();
    clearTimeout(timeout);
    animation?.cancel();
    token?.remove();
    host.replaceChildren();
  }
  const finish = () => {
    if (done) return;
    stop();
    complete(num);
  };
  const before = host.getBoundingClientRect(),
    start = { x: before.left + before.width / 2, y: before.bottom };
  const dest = target.getBoundingClientRect(),
    endX = dest.left + dest.width * 0.5,
    endY = dest.top + dest.height * 0.77;
  token = document.createElement("span");
  token.className = "totalToken";
  token.textContent = "₹" + amount.toLocaleString("en-IN");
  host.append(token);
  let x = start.x - endX,
    y = start.y - endY;
  token.style.position = "absolute";
  token.style.left = endX - before.left + "px";
  token.style.top = endY - before.top + "px";
  const pose = (a, b, r, s) =>
    "translate(-50%,-50%) translate(" +
    a +
    "px," +
    b +
    "px) rotate(" +
    r +
    "deg) scale(" +
    s +
    ")";
  const height = Math.min(innerHeight * 0.18, 130);
  animation = token.animate(
    [
      { transform: pose(x, y, -12, 0.45), opacity: 0 },
      {
        transform: pose(x * 0.95, y * 0.95 - 12, 0, 1.06),
        opacity: 1,
        offset: 0.13,
      },
      { transform: pose(0.55 * x, 0.48 * y - height, 10, 1.35), offset: 0.52 },
      { transform: pose(0, 0, -5, 0.93), offset: 0.85 },
      { transform: pose(0, -11, -4, 1.03), offset: 0.93 },
      { transform: pose(0, 0, -4, 1) },
    ],
    { duration: 1480, easing: "ease-in-out", fill: "forwards" },
  );
  msg.textContent = "Your total · ₹" + amount.toLocaleString("en-IN");
  const trail = [...field.children].sort(
    (a, b) => a.dataset.cell - b.dataset.cell,
  );
  for (let i = 0; i < num; i++)
    trail[i].animate(
      [
        { backgroundColor: "#ffd65f00" },
        { backgroundColor: "#ffd65f80" },
        { backgroundColor: "#ffd65f00" },
      ],
      { delay: 240 + (850 * i) / num, duration: 390 },
    );
  timeout = setTimeout(() => finish(), 9500);
  animation.onfinish = () => {
    if (done) return;
    target.classList.add("landed");
    animation.cancel();
    target.append(token);
    token.style.cssText =
      "position:absolute;top:77%;left:50%;transform:translate(-50%,-50%) rotate(-4deg)";
    const mark = token.getBoundingClientRect();
    sparkle(
      mark.left + mark.width / 2,
      mark.top + mark.height / 2,
      host.closest("dialog"),
    );
    msg.textContent =
      "₹" +
      amount.toLocaleString("en-IN") +
      "  ·  Square " +
      num +
      "  ·  Total unchanged";
    clearTimeout(timeout);
    rollSix(field, num, msg, signal, random, () => {
      finish();
    });
    timeout = setTimeout(() => finish(), 10000);
  };
  return stop;
}

function facePips(value) {
  const dots = ["", "5", "19", "159", "1379", "13579", "134679"][value];
  return [...dots]
    .map(
      (d) =>
        '<i style="grid-area:' +
        Math.ceil(d / 3) +
        "/" +
        (((d - 1) % 3) + 1) +
        '"></i>',
    )
    .join("");
}
function dieMarkup(value) {
  // Opposing faces always add to seven.
  let others = [1, 2, 3].filter((v) => v !== value && v !== 7 - value);
  return [value, others[0], others[1], 7 - value, 7 - others[0], 7 - others[1]]
    .map(
      (v, i) =>
        '<span class="pipFace pip' +
        v +
        '" style="transform:' +
        [
          "rotateY(0deg)",
          "rotateY(90deg)",
          "rotateX(90deg)",
          "rotateY(180deg)",
          "rotateY(-90deg)",
          "rotateX(-90deg)",
        ][i] +
        ' translateZ(calc(var(--side) * .49))">' +
        facePips(v) +
        "</span>",
    )
    .join("");
}
function rollSix(field, num, msg, signal, random, finish) {
  const later = (fn, ms) => {
    let id = setTimeout(fn, ms);
    signal.addEventListener("abort", () => clearTimeout(id), { once: true });
  };
  const tray = document.createElement("div");
  tray.className = "diceTray";
  field.append(tray);
  tray.innerHTML = '<div class="shaker"><div><b>✦</b></div></div>';
  signal.addEventListener("abort", () => tray.remove(), { once: true });
  msg.textContent = "Shake, shake…";
  const cup = tray.firstElementChild;
  cup.animate(
    [
      [0, -85, -30, 0],
      [0, -12, 8, 1],
      [-24, 0, -17, 1],
      [27, -9, 16, 1],
      [-24, 0, -18, 1],
      [24, -6, 16, 1],
      [-20, -4, -18, 1],
      [14, 0, 12, 1],
      [0, 0, 0, 1],
      [0, -15, -5, 1],
      [-23, -84, -35, 1],
      [-43, -150, -55, 0],
    ].map(([x, y, a, opacity]) => ({
      transform: "translate(" + x + "px," + y + "px) rotate(" + a + "deg)",
      opacity,
    })),
    { duration: 1670, fill: "both" },
  );
  const values = [num, num, num];
  while (values.length < 6) {
    const face = 1 + Math.floor(random() * 5);
    values.push(face >= num ? face + 1 : face);
  }
  for (let i = values.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [values[i], values[j]] = [values[j], values[i]];
  }
  const rolls = [];
  const points = [
    [0.105, 0.2],
    [0.88, 0.17],
    [0.13, 0.48],
    [0.895, 0.49],
    [0.095, 0.81],
    [0.895, 0.81],
  ];
  later(() => {
    msg.textContent = "Rolling six dice…";
    points.forEach(([x, y], i) => {
      const die = document.createElement("div");
      die.className = "rollingCube";
      die.innerHTML = '<div class="cube3d">' + dieMarkup(values[i]) + "</div>";
      tray.append(die);
      // Jitter six separate landing zones so the dice cannot stack.
      const dx = (x - 0.5 + (random() - .5) * .045) * tray.clientWidth,
        dy = (y - 0.5 + (random() - .5) * .09) * tray.clientHeight;
      const length = 1150 + random() * 360, delay = 60 * i + random() * 45;
      const spin = () => (random() < .5 ? -1 : 1) * 360 * (1 + Math.floor(random() * 3));
      const pitch = spin(), yaw = spin(), turn = spin();
      const tilt = random() * 28 - 14, arc = (random() - .5) * 65;
      const bounce = .75 + random() * .55;
      const path = [],
        turns = [];
      for (let j = 0; j <= 60; j++) {
        const u = j / 60,
          progress = 1 - (1 - u) ** 2;
        const height = bounce * (
          u < 0.54
            ? Math.sin((u / 0.54) * Math.PI) * 51
            : u < 0.84
              ? Math.sin(((u - 0.54) / 0.3) * Math.PI) * 18
              : Math.sin(((u - 0.84) / 0.16) * Math.PI) * 5);
        const rx = -14 + (1 - progress) * pitch,
          ry = 16 + (1 - progress) * yaw,
          rz = tilt + (1 - progress) * turn;
        path.push({
          transform:
            "translate(" +
            (dx * progress + arc * Math.sin(u * Math.PI)) +
            "px," +
            (dy * progress - height) +
            "px) scale(" +
            (1 + height / 230) +
            ")",
          opacity: Math.min(1, u * 12),
        });
        turns.push({
          transform:
            "rotateZ(" +
            rz +
            "deg) rotateX(" +
            rx +
            "deg) rotateY(" +
            ry +
            "deg)",
        });
      }
      rolls.push(
        die.animate(path, { duration: length, delay, fill: "both" }).finished,
      );
      rolls.push(
        die.firstChild.animate(turns, { duration: length, delay, fill: "both" })
          .finished,
      );
      if (values[i] === num) die.dataset.match = "yes";
    });
    Promise.all(rolls)
      .then(reveal)
      .catch(() => {});
  }, 1310);
  function reveal() {
    if (signal.aborted) return;
    tray.classList.add("matches");
    msg.textContent = "Three matches on " + num + "! Happy Sankranthi!";
    tray.querySelectorAll("[data-match]").forEach((d) => {
      const r = d.getBoundingClientRect();
      sparkle(r.x + r.width / 2, r.y + r.height / 2, field.closest("dialog"));
    });
    later(finish, 1760);
  }
}
export function petals(stage) {
  for (let i = 0; i < 104; i++) {
    const p = document.createElement("i"),
      side = i % 2 ? 1 : -1;
    p.className = "petalWin";
    stage.append(p);
    p.style.background = [
      "#efaa2b",
      "#e76328",
      "#e0b454",
      "#1c9773",
      "#c93a40",
    ][i % 5];
    p.style.left = side === 1 ? "2%" : "98%";
    const distance =
        (0.11 + ((i * 0.618) % 1) * 0.81) * stage.clientWidth * side,
      high = 150 + ((i * 47) % 260);
    const path = [];
    for (let j = 0; j <= 36; j++) {
      const u = j / 36;
      path.push({
        transform:
          "translate(" +
          distance * u +
          "px," +
          (390 * u * u - high * 3.1 * u * (1 - u)) +
          "px) rotate(" +
          (i + u * 720) +
          "deg) rotateX(" +
          (u * 790 + i) +
          "deg)",
        opacity: Math.min(1, u * 20, (1 - u) * 4),
      });
    }
    p.animate(path, {
      duration: 1820 + (i % 11) * 100,
      delay: (i % 16) * 36,
      fill: "both",
    }).onfinish = () => p.remove();
  }
}
