/* ---------------- stream schedule in the viewer's own time zone ---------------- */

const DAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];

function tzOffset(date: Date, timeZone: string) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).formatToParts(date);
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value);
  return Date.UTC(get("year"), get("month") - 1, get("day"), get("hour"), get("minute"), get("second")) - date.getTime();
}

function nextOccurrence(day: string, start: string, durationMin: number, timeZone: string, now = Date.now()) {
  const dow = DAYS.indexOf(day.toLowerCase());
  const [hh, mm] = start.split(":").map(Number);
  if (dow < 0 || Number.isNaN(hh)) return null;
  const offset = tzOffset(new Date(now), timeZone);
  const wall = new Date(now + offset);
  // Start a week back so an overnight slot that began yesterday still counts while it runs.
  let ahead = ((dow - wall.getUTCDay() + 7) % 7) - 7;
  for (let attempt = 0; attempt < 3; attempt++) {
    const wallStart = Date.UTC(wall.getUTCFullYear(), wall.getUTCMonth(), wall.getUTCDate() + ahead, hh, mm || 0);
    const startUtc = wallStart - tzOffset(new Date(wallStart - offset), timeZone);
    const endUtc = startUtc + durationMin * 60_000;
    if (endUtc > now) return { start: startUtc, end: endUtc };
    ahead += 7;
  }
  return null;
}

function relative(ms: number) {
  const mins = Math.round(ms / 60000);
  if (mins < 60) return `in ${mins} min`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `in ${hours}h ${mins % 60}m`;
  const days = Math.floor(hours / 24);
  return `in ${days}d ${hours % 24}h`;
}

export function initSchedule() {
  const roots = document.querySelectorAll<HTMLElement>("[data-schedule]");
  if (!roots.length) return;
  const dayFmt = new Intl.DateTimeFormat(undefined, { weekday: "long" });
  const timeFmt = new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" });
  const zoneFmt = new Intl.DateTimeFormat(undefined, { timeZoneName: "short" });
  const zoneName = zoneFmt.formatToParts(new Date()).find((p) => p.type === "timeZoneName")?.value ?? "";

  roots.forEach((root) => {
    const tz = root.dataset.schedule || "Africa/Johannesburg";
    const upcoming: { start: number; end: number; title: string }[] = [];

    root.querySelectorAll<HTMLElement>("[data-slot]").forEach((slot) => {
      const occ = nextOccurrence(slot.dataset.day || "", slot.dataset.start || "", Number(slot.dataset.duration || 120), tz);
      if (!occ) return;
      upcoming.push({ ...occ, title: slot.dataset.title || "" });
      const dayEl = slot.querySelector("[data-slot-day]");
      const timeEl = slot.querySelector("[data-slot-time]");
      if (dayEl) dayEl.textContent = dayFmt.format(occ.start);
      if (timeEl) timeEl.textContent = `${timeFmt.format(occ.start)} ${zoneName}`;
    });

    root.querySelectorAll("[data-local-zone]").forEach((el) => (el.textContent = zoneName));

    const next = upcoming.sort((a, b) => a.start - b.start)[0];
    const first = root.querySelector<HTMLElement>("[data-first-time]");
    if (first && next) first.textContent = `${timeFmt.format(next.start)} ${zoneName}`;
    const nextEl = root.querySelector<HTMLElement>("[data-next-stream]");
    if (next && nextEl) {
      const now = Date.now();
      nextEl.textContent =
        next.start <= now
          ? "Scheduled now"
          : `Next stream ${relative(next.start - now)}`;
      nextEl.hidden = false;
    }
  });
}

/* ---------------- copy buttons ---------------- */

export async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.cssText = "position:fixed;opacity:0";
    document.body.appendChild(ta);
    ta.select();
    document.execCommand("copy");
    ta.remove();
  }
}

/** data-copy holds the text, or data-copy-from points at the element to read it from. */
export function initCopy() {
  document.querySelectorAll<HTMLElement>("[data-copy], [data-copy-from]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const from = btn.dataset.copyFrom ? document.querySelector<HTMLElement>(btn.dataset.copyFrom) : null;
      await copyText(from ? from.textContent || "" : btn.dataset.copy || "");
      const labels = btn.querySelectorAll<HTMLElement>("[data-label]");
      labels.forEach((l) => {
        l.dataset.was ??= l.textContent || "";
        l.textContent = "Copied";
        window.setTimeout(() => (l.textContent = l.dataset.was!), 1600);
      });
    });
  });
}

/* ---------------- click-to-load video embeds ---------------- */

export function initVideoFacades() {
  document.querySelectorAll<HTMLButtonElement>("[data-embed]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const iframe = document.createElement("iframe");
      iframe.src = btn.dataset.embed!;
      iframe.title = btn.dataset.title || "Video";
      iframe.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
      iframe.allowFullscreen = true;
      iframe.loading = "lazy";
      iframe.className = btn.dataset.frameClass || "embed-frame";
      btn.replaceWith(iframe);
    });
  });
}

/* ---------------- mobile menu ---------------- */

export function initMenu() {
  const sheet = document.querySelector<HTMLElement>(".sheet");
  const open = document.querySelector<HTMLButtonElement>("[data-menu-open]");
  const close = document.querySelector<HTMLButtonElement>("[data-menu-close]");
  if (!sheet || !open || !close) return;
  const toggle = (on: boolean) => {
    sheet.classList.toggle("open", on);
    open.setAttribute("aria-expanded", String(on));
    document.documentElement.style.overflow = on ? "hidden" : "";
    document.querySelectorAll<HTMLElement>("main, footer, .nav").forEach((el) => (el.inert = on));
    (on ? close : open).focus();
  };
  open.addEventListener("click", () => toggle(true));
  close.addEventListener("click", () => toggle(false));
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && sheet.classList.contains("open")) toggle(false);
  });
  // Coming back through the back/forward cache should not leave the menu open.
  addEventListener("pageshow", (e) => e.persisted && sheet.classList.contains("open") && toggle(false));
}
