import { clamp, reduceMotion } from "./env";
import { Slicer } from "./slicer";

/** Headings arrive as two halves and snap together. */
function initHeadings() {
  if (reduceMotion) return;
  document.querySelectorAll<HTMLElement>("[data-slice]").forEach((el) => {
    const html = el.innerHTML;
    el.innerHTML = `<span class="sl"><span>${html}</span><span aria-hidden="true">${html}</span></span>`;
  });
}

function initReveal() {
  const items = document.querySelectorAll<HTMLElement>(".sl, [data-rise]");
  const io = new IntersectionObserver(
    (entries) => entries.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.classList.add("in");
      io.unobserve(e.target);
    }),
    { rootMargin: "0px 0px -12% 0px" },
  );
  items.forEach((el) => io.observe(el));
  window.clearTimeout((window as unknown as { __revealFallback?: number }).__revealFallback);
}

/** Band edges lean with scroll speed, and the nav hides on the way down. */
function initScroll() {
  const nav = document.querySelector<HTMLElement>(".nav");
  const bands = new Set<HTMLElement>();
  const io = new IntersectionObserver((es) => es.forEach((e) => (e.isIntersecting ? bands.add(e.target as HTMLElement) : bands.delete(e.target as HTMLElement))));
  document.querySelectorAll<HTMLElement>(".band:not(.flat)").forEach((b) => io.observe(b));
  let last = scrollY;
  let sk = -2;
  let running = false;
  const step = () => {
    const v = scrollY - last;
    last = scrollY;
    const target = -2 + clamp(v * 0.05, -1.3, 1.3);
    sk += (target - sk) * 0.14;
    bands.forEach((b) => b.style.setProperty("--sk", `${sk.toFixed(3)}deg`));
    if (Math.abs(sk + 2) < 0.004 && v === 0) running = false;
    else requestAnimationFrame(step);
  };
  let navY = scrollY;
  addEventListener("scroll", () => {
    if (nav && Math.abs(scrollY - navY) > 6) {
      nav.classList.toggle("up", scrollY > navY && scrollY > 260 && !nav.contains(document.activeElement));
      navY = scrollY;
    }
    if (!running && !reduceMotion) {
      running = true;
      requestAnimationFrame(step);
    }
  }, { passive: true });
  nav?.addEventListener("focusin", () => nav.classList.remove("up"));
}

/** Mascot: watches the pointer, leans in, and splits along whatever line you swipe. */
function initMascots() {
  document.querySelectorAll<HTMLElement>("[data-mascot]").forEach((root) => {
    const [a, b] = Array.from(root.querySelectorAll<HTMLElement>(".mascot__half"));
    if (reduceMotion || !a || !b) return;
    let tx = 0, ty = 0, x = 0, y = 0, raf = 0, busy = false;
    const set = (k: string, v: string) => root.style.setProperty(k, v);
    const loop = () => {
      x += (tx - x) * 0.12;
      y += (ty - y) * 0.12;
      set("--tx", x.toFixed(3));
      set("--ty", y.toFixed(3));
      set("--ex", `${(2.4 - x * 2.6).toFixed(2)}px`);
      set("--ey", `${(2.4 - y * 1.6).toFixed(2)}px`);
      set("--lx", (x * 27).toFixed(1));
      set("--ly", (y * 6).toFixed(1));
      raf = Math.abs(tx - x) + Math.abs(ty - y) > 0.002 ? requestAnimationFrame(loop) : 0;
    };
    const visible = { on: true };
    new IntersectionObserver(([e]) => (visible.on = e.isIntersecting)).observe(root);
    addEventListener("pointermove", (e) => {
      if (!visible.on) return;
      const r = root.getBoundingClientRect();
      tx = clamp((e.clientX - (r.left + r.width / 2)) / (innerWidth * 0.45), -1, 1);
      ty = clamp((e.clientY - (r.top + r.height * 0.44)) / (innerHeight * 0.5), -1, 1);
      if (!raf) raf = requestAnimationFrame(loop);
    }, { passive: true });

    const split = (ang: number, dist: number) => {
      const r = root.getBoundingClientRect();
      const cos = Math.cos(ang), sin = Math.sin(ang);
      const L = r.width * 2;
      const c = (s: number, n: number) => `${(r.width / 2 + cos * s - sin * n).toFixed(1)}px ${(r.height / 2 + sin * s + cos * n).toFixed(1)}px`;
      a.style.clipPath = `polygon(${c(-L, -L)}, ${c(L, -L)}, ${c(L, 0.5)}, ${c(-L, 0.5)})`;
      b.style.clipPath = `polygon(${c(-L, 0)}, ${c(L, 0)}, ${c(L, L)}, ${c(-L, L)})`;
      const m = (k: number) => `translate(${(cos * dist * k + sin * dist * 0.45 * k).toFixed(1)}px, ${(sin * dist * k - cos * dist * 0.45 * k).toFixed(1)}px)`;
      a.style.transitionDuration = b.style.transitionDuration = "0.16s";
      a.style.transform = m(1);
      b.style.transform = m(-1);
    };
    const join = () => {
      a.style.transitionDuration = b.style.transitionDuration = "";
      a.style.transform = b.style.transform = "";
    };
    const cut = (ang: number) => {
      if (busy) return;
      busy = true;
      split(ang, root.clientWidth * 0.11);
      window.setTimeout(join, 330);
      window.setTimeout(() => (busy = false), 900);
    };
    root.addEventListener("click", () => cut(-0.35));
    let lp: { x: number; y: number; t: number } | null = null;
    root.addEventListener("pointermove", (e) => {
      const now = performance.now();
      if (lp && now - lp.t < 60) {
        const dx = e.clientX - lp.x, dy = e.clientY - lp.y;
        if (Math.hypot(dx, dy) / Math.max(8, now - lp.t) > 2.1) {
          let ang = Math.atan2(dy, dx);
          if (Math.abs(ang) > Math.PI / 2) ang -= Math.sign(ang) * Math.PI;
          cut(ang);
        }
      }
      lp = { x: e.clientX, y: e.clientY, t: now };
    }, { passive: true });
    // Entrance: the two slices slam together.
    if (root.closest("[data-hero]")) {
      split(-0.35, root.clientWidth * 0.3);
      window.setTimeout(join, 260);
    }
  });
}

function initPattern() {
  document.querySelectorAll<HTMLCanvasElement>("canvas[data-pattern]").forEach((canvas) => {
    const host = canvas.closest<HTMLElement>(".band, .hero") ?? canvas.parentElement!;
    const count = host.querySelector<HTMLElement>("[data-cuts]");
    let n = 0;
    const s = new Slicer(canvas, host, {
      onCut: () => {
        n++;
        if (count) count.textContent = n === 1 ? "1 sliced" : `${n} sliced`;
      },
    });
    if (reduceMotion) return;
    let seen = true;
    const sync = () => (seen && !document.hidden ? s.start() : s.stop());
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; sync(); }).observe(canvas);
    document.addEventListener("visibilitychange", sync);
  });
}

export function initMotion() {
  initHeadings();
  initReveal();
  initScroll();
  initMascots();
  initPattern();
}
