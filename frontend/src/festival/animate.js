// Keep simulation time independent of time spent in a background tab.
export function animate(images, observed, resize, render, reset) {
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  let ready = false, disposed = false, frame, last;
  function tick(now) {
    if (now - last >= 30) {
      render(Math.min(0.06, (now - last) / 1000), false);
      last = now;
    }
    frame = requestAnimationFrame(tick);
  }
  function refresh() {
    cancelAnimationFrame(frame);
    reset?.();
    if (!ready || document.hidden || disposed) return;
    if (!resize()) return;
    render(0, motion.matches);
    last = performance.now();
    if (!motion.matches) frame = requestAnimationFrame(tick);
  }
  const observer = new ResizeObserver(refresh);
  observed.forEach(el => observer.observe(el));
  document.addEventListener("visibilitychange", refresh);
  motion.addEventListener("change", refresh);
  window.addEventListener("resize", refresh);
  Promise.all(Object.values(images).map(img => img.decode())).then(() => {
    if (disposed) return;
    ready = true;
    refresh();
  }, () => {}); // Missing decorative artwork leaves the interface usable.
  return () => {
    disposed = true;
    cancelAnimationFrame(frame);
    observer.disconnect();
    document.removeEventListener("visibilitychange", refresh);
    motion.removeEventListener("change", refresh);
    window.removeEventListener("resize", refresh);
  };
}
