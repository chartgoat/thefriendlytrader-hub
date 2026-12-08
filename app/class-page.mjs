// One masterclass's page (/app/<coach-id>/?class=<class-id>&at=<start in epoch seconds>): the class by name, when it is in the
// viewer's own time zone, the seats left, what it costs, and one button to book it. The class is read from the website's public
// availability, the same read the website's own class link makes (friendly-trader-web lib/coaching/class-link.ts): no sign-in, and a
// whole UTC day (or thirty) so everyone on one link asks the same thing and the CDN keeps it for a moment. The installed app has taken
// the link before this page opens. No React, no framework: coach-page.mjs draws it, tests/crown-links.test.mjs runs the rules.
import { APP_STORE, CATALOG_URL, COACH_ID, CLASS_ID, WEB, bookingURL, esc, isCatalog, listed, money } from "./coach-card.mjs";

export const DAY_MS = 86_400_000;
const WINDOW_DAYS = 30, WINDOWS = 3;
const dayStart = (ms) => Math.floor(ms / DAY_MS) * DAY_MS;
const iso = (ms) => new Date(ms).toISOString().replace(/\.\d{3}Z$/, ".000Z");

/** The class sales the owner's switches leave on (the website's `classSales`): a missing key is off. */
export const classSales = (catalog) => catalog?.class_purchase_enabled === true || catalog?.web_class_purchase_enabled === true;

/** A coach's masterclass types a seat can be bought for (the card's own rule for what is bookable, kind masterclass). */
export function classOfferings(catalog, coachId) {
  if (!isCatalog(catalog)) return [];
  const coach = listed(catalog).find((c) => c.id === coachId);
  return (coach?.offerings ?? []).filter((o) => o?.kind === "masterclass" && o.status === "bookable" && !o.gift_only && /^[A-Za-z0-9_.-]{1,64}$/.test(o.id ?? ""));
}

/** The reads to make for one offering: with the class's start, the one UTC day it falls in; without, three 30-day windows from today. */
export function windows(at, now) {
  if (Number.isInteger(at)) { const from = dayStart(at * 1000); return [{ from: iso(from), to: iso(from + DAY_MS) }]; }
  const start = dayStart(now);
  return Array.from({ length: WINDOWS }, (_, i) => ({ from: iso(start + i * WINDOW_DAYS * DAY_MS), to: iso(start + (i + 1) * WINDOW_DAYS * DAY_MS) }));
}

export const availabilityURL = (coach, offering, win) =>
  `${WEB}/api/coaching/coaches/${coach}/availability?offering_id=${encodeURIComponent(offering)}&from=${encodeURIComponent(win.from)}&to=${encodeURIComponent(win.to)}`;

/** The class in an availability answer, as the page needs it, or null. Only a slot with a real start, an end and a seat count. */
export function findClass(availability, classId) {
  const slots = Array.isArray(availability?.slots) ? availability.slots : [];
  const s = slots.find((x) => x && x.id === classId);
  if (!s || Number.isNaN(Date.parse(s.starts_at)) || Number.isNaN(Date.parse(s.ends_at))) return null;
  return {
    id: s.id, title: String(s.title ?? "").trim(), description: String(s.description ?? "").trim(),
    startsAt: s.starts_at, endsAt: s.ends_at, seatsLeft: Number.isInteger(s.seats_left) ? s.seats_left : null,
    bookable: availability.bookable !== false,
  };
}

/** "Wednesday, December 9", "10:30 AM to 12:30 PM PST": the viewer's own clock (`zone` is for tests). */
export function whenWords(startsAt, endsAt, zone) {
  const tz = zone ? { timeZone: zone } : {};
  const day = new Intl.DateTimeFormat("en-US", { weekday: "long", month: "long", day: "numeric", ...tz }).format(new Date(startsAt));
  const hm = (d, name) => new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit", ...(name ? { timeZoneName: "short" } : {}), ...tz }).format(new Date(d));
  return { day, time: `${hm(startsAt)} to ${hm(endsAt, true)}` };
}

export const lengthWords = (startsAt, endsAt) => {
  const minutes = Math.round((Date.parse(endsAt) - Date.parse(startsAt)) / 60_000);
  if (!(minutes > 0)) return "";
  const h = Math.floor(minutes / 60), m = minutes % 60;
  return h ? (m ? `${h} hr ${m} min` : `${h} hr`) : `${m} min`;
};

/** What the seats line says: how many are left, or that none are. Null when the count is not known. */
export function seatsWords(left) {
  if (left === null) return null;
  if (left <= 0) return "Sold out";
  if (left === 1) return "1 seat left";
  return left <= 5 ? `Only ${left} seats left` : `${left} seats left`;
}

/** The one state of the page for a class found (or not), the sales switch, and the clock. */
export function classState({ found, sales, now }) {
  if (!found) return "gone";
  if (Date.parse(found.startsAt) <= now) return "over";
  if (found.seatsLeft !== null && found.seatsLeft <= 0) return "full";
  if (!sales || !found.bookable) return "off";
  return "open";
}

const STATE_LINE = {
  gone: "This class is full, cancelled or no longer open.",
  over: "This class has already started.",
  full: "This class is sold out.",
  off: "Seats for this class are not on sale right now.",
};

export function classHTML({ coach, face, found, price, state, zone }) {
  const when = whenWords(found.startsAt, found.endsAt, zone);
  const length = lengthWords(found.startsAt, found.endsAt);
  const seats = seatsWords(found.seatsLeft);
  const paragraphs = found.description ? found.description.split(/\n{2,}/).map((p) => `<p>${esc(p.trim())}</p>`).join("") : "";
  const book = state === "open"
    ? `<a class="cl-book" href="${esc(bookingURL(coach.id, found.id, String(Math.floor(Date.parse(found.startsAt) / 1000))))}">Reserve my seat${price ? ` · ${esc(price)}` : ""}</a>`
    : `<p class="cl-note">${esc(STATE_LINE[state])}</p><a class="cl-book cl-quiet" href="${esc(bookingURL(coach.id))}">See ${esc(coach.name)}'s other times</a>`;
  return `<article class="cl" data-state="${esc(state)}">
  <div class="cl-who">${face ? `<img src="${esc(face)}" width="56" height="56" alt="">` : ""}<p><b>${esc(coach.name)}</b><span>Crown Trader</span></p></div>
  <p class="cl-kind">Live masterclass</p>
  <h1 class="cl-title">${esc(found.title || "Masterclass")}</h1>
  <dl class="cl-facts">
    <div><dt>When</dt><dd>${esc(when.day)}<br>${esc(when.time)}${length ? ` · ${esc(length)}` : ""}</dd></div>
    ${seats && state !== "gone" ? `<div><dt>Seats</dt><dd>${esc(seats)}</dd></div>` : ""}
    ${price && state === "open" ? `<div><dt>Price</dt><dd>${esc(price)}</dd></div>` : ""}
  </dl>
  ${book}
  <a class="cl-get" href="${APP_STORE}">Get Friendly Trader</a>
  ${paragraphs ? `<div class="cl-about">${paragraphs}</div>` : ""}
</article>`;
}

/** Looks the class up and draws it into `main`; anything that goes wrong leaves the coach's own card in place. */
export async function showClass({ main, card, id, classId, at, fetch: get = globalThis.fetch, now = Date.now(), zone, timeout = 8000 }) {
  if (!main || !card || !COACH_ID.test(id ?? "") || !CLASS_ID.test(classId ?? "") || typeof get !== "function") return false;
  const read = async (url) => {
    const ctl = typeof AbortController === "function" ? new AbortController() : null;
    const timer = ctl ? setTimeout(() => ctl.abort(), timeout) : null;
    try {
      const res = await get(url, { credentials: "omit", ...(ctl ? { signal: ctl.signal } : {}) });
      return res?.ok ? await res.json() : null;
    } catch { return null; } finally { if (timer) clearTimeout(timer); }
  };
  const catalog = await read(CATALOG_URL);
  if (!isCatalog(catalog)) return false;
  const coach = listed(catalog).find((c) => c.id === id);
  if (!coach) return false;
  let found = null, price = "", answered = false;
  for (const offering of classOfferings(catalog, id)) {
    for (const win of windows(at, now)) {
      const availability = await read(availabilityURL(id, offering.id, win));
      if (!availability) continue;
      answered = true;
      found = findClass(availability, classId);
      if (found) { price = money(offering.price); break; }
    }
    if (found) break;
  }
  // A read that failed says nothing about the class: the coach's card stays, with its book button on this class.
  if (!found && !answered) return false;
  const state = classState({ found, sales: classSales(catalog), now });
  const face = card.querySelector(".cc-face")?.getAttribute?.("src") ?? "";
  const html = found
    ? classHTML({ coach, face, found, price, state, zone })
    : `<article class="cl" data-state="gone"><div class="cl-who">${face ? `<img src="${esc(face)}" width="56" height="56" alt="">` : ""}<p><b>${esc(coach.name)}</b><span>Crown Trader</span></p></div><h1 class="cl-title">${esc(STATE_LINE.gone)}</h1><a class="cl-book cl-quiet" href="${esc(bookingURL(id))}">See ${esc(coach.name)}'s other times</a><a class="cl-get" href="${APP_STORE}">Get Friendly Trader</a></article>`;
  main.insertAdjacentHTML("afterbegin", html);
  card.hidden = true;
  return true;
}
