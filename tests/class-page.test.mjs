import test from "node:test";
import assert from "node:assert/strict";
import { availabilityURL, classHTML, classOfferings, classSales, classState, findClass, lengthWords, seatsWords, showClass, whenWords, windows } from "../app/class-page.mjs";

const CLASS = "sfd4af3cf34834d4c9a5d90bf32df9982";
const START = "2026-12-09T18:30:00Z", END = "2026-12-09T20:30:00Z", AT = Date.parse(START) / 1000;
const NOW = Date.parse("2026-12-08T01:00:00Z");
const offering = { id: "guppy.masterclass", kind: "masterclass", status: "bookable", gift_only: false, title: "Masterclass", duration_minutes: 120,
  price: { amount_cents: 13000, currency: "usd" }, policy: { summary: "No refunds." }, payment: { provider: "whop" } };
const oneOnOne = { ...offering, id: "guppy.1on1", kind: "one_on_one" };
const catalog = (extra = {}) => ({ version: 1, class_purchase_enabled: true, ...extra, coaches: [{ id: "guppy", name: "Turbo Trader Guppy", offerings: [oneOnOne, offering] }] });
const availability = (left = 15, extra = {}) => ({ bookable: true, slots: [{ id: CLASS, title: "GUPPY MASTERCLASS: LIVE MARKET & OPEN MIC", starts_at: START, ends_at: END, seats_left: left,
  description: "First paragraph.\n\nSecond <b>one</b>." }], ...extra });

test("the class is read for the one UTC day it falls in, or three 30-day windows without a start", () => {
  assert.deepEqual(windows(AT, NOW), [{ from: "2026-12-09T00:00:00.000Z", to: "2026-12-10T00:00:00.000Z" }]);
  const three = windows(null, NOW);
  assert.equal(three.length, 3);
  assert.equal(three[0].from, "2026-12-08T00:00:00.000Z");
  assert.equal(three[2].to, "2027-03-08T00:00:00.000Z");
  assert.equal(availabilityURL("guppy", "guppy.masterclass", windows(AT, NOW)[0]),
    "https://app.thefriendlytrader.com/api/coaching/coaches/guppy/availability?offering_id=guppy.masterclass&from=2026-12-09T00%3A00%3A00.000Z&to=2026-12-10T00%3A00%3A00.000Z");
});

test("only a coach's bookable masterclasses are looked in", () => {
  assert.deepEqual(classOfferings(catalog(), "guppy").map((o) => o.id), ["guppy.masterclass"]);
  assert.deepEqual(classOfferings(catalog(), "nobody"), []);
  assert.deepEqual(classOfferings({ nope: 1 }, "guppy"), []);
});

test("a class is found by its id, with its words, or not at all", () => {
  const found = findClass(availability(), CLASS);
  assert.equal(found.title, "GUPPY MASTERCLASS: LIVE MARKET & OPEN MIC");
  assert.equal(found.seatsLeft, 15);
  assert.equal(findClass(availability(), "s" + "0".repeat(32)), null);
  assert.equal(findClass({ slots: [{ id: CLASS, starts_at: "x", ends_at: END }] }, CLASS), null);
  assert.equal(findClass(null, CLASS), null);
});

test("the time is the viewer's own, in words", () => {
  assert.deepEqual(whenWords(START, END, "America/Los_Angeles"), { day: "Wednesday, December 9", time: "10:30 AM to 12:30 PM PST" });
  assert.deepEqual(whenWords(START, END, "Pacific/Honolulu"), { day: "Wednesday, December 9", time: "8:30 AM to 10:30 AM HST" });
  assert.equal(whenWords(START, END, "Asia/Tokyo").day, "Thursday, December 10");
  assert.equal(lengthWords(START, END), "2 hr");
});

test("seats are counted in plain words", () => {
  assert.equal(seatsWords(15), "15 seats left");
  assert.equal(seatsWords(5), "Only 5 seats left");
  assert.equal(seatsWords(1), "1 seat left");
  assert.equal(seatsWords(0), "Sold out");
  assert.equal(seatsWords(null), null);
});

test("the page's state follows the class, the seats, the clock and the sales switch", () => {
  const f = findClass(availability(), CLASS);
  assert.equal(classState({ found: f, sales: true, now: NOW }), "open");
  assert.equal(classState({ found: f, sales: false, now: NOW }), "off");
  assert.equal(classState({ found: findClass(availability(0), CLASS), sales: true, now: NOW }), "full");
  assert.equal(classState({ found: f, sales: true, now: Date.parse(START) + 1 }), "over");
  assert.equal(classState({ found: null, sales: true, now: NOW }), "gone");
  assert.equal(classState({ found: findClass(availability(3, { bookable: false }), CLASS), sales: true, now: NOW }), "off");
  assert.equal(classSales({ web_class_purchase_enabled: true }), true);
  assert.equal(classSales({}), false);
});

test("an open class shows its name, day, time, seats, price and one button carrying the class", () => {
  const found = findClass(availability(), CLASS);
  const html = classHTML({ coach: { id: "guppy", name: "Turbo Trader Guppy" }, face: "/assets/coaching/guppy.jpg", found, price: "$130", state: "open", zone: "America/Los_Angeles" });
  assert.match(html, /GUPPY MASTERCLASS: LIVE MARKET &amp; OPEN MIC/);
  assert.match(html, /Wednesday, December 9/);
  assert.match(html, /10:30 AM to 12:30 PM PST · 2 hr/);
  assert.match(html, /15 seats left/);
  assert.match(html, /Reserve my seat · \$130/);
  assert.match(html, new RegExp(`href="https://app.thefriendlytrader.com/coaching/coach/guppy\\?class=${CLASS}&amp;at=${AT}"`));
  assert.match(html, /Second &lt;b&gt;one&lt;\/b&gt;/, "the coach's words are text, never markup");
});

test("a full class says so and offers the coach's other times, not a seat", () => {
  const found = findClass(availability(0), CLASS);
  const html = classHTML({ coach: { id: "guppy", name: "Guppy" }, face: "", found, price: "$130", state: "full", zone: "UTC" });
  assert.match(html, /This class is sold out/);
  assert.match(html, /Sold out/);
  assert.doesNotMatch(html, /Reserve my seat/);
  assert.match(html, /href="https:\/\/app.thefriendlytrader.com\/coaching\/coach\/guppy"/);
});

function stage() {
  const main = { html: "", insertAdjacentHTML(_, h) { this.html += h; } };
  const card = { hidden: false, querySelector: () => ({ getAttribute: () => "/assets/coaching/guppy.jpg" }) };
  return { main, card };
}
const answer = (map) => async (url) => {
  const key = Object.keys(map).find((k) => url.includes(k));
  if (!key || map[key] === null) throw new Error("offline");
  return { ok: true, json: async () => map[key] };
};

test("showClass draws the class and hides the card", async () => {
  const { main, card } = stage();
  const shown = await showClass({ main, card, id: "guppy", classId: CLASS, at: AT, now: NOW, zone: "America/Los_Angeles",
    fetch: answer({ "/catalog": catalog(), "/availability": availability() }) });
  assert.equal(shown, true);
  assert.equal(card.hidden, true);
  assert.match(main.html, /Reserve my seat · \$130/);
});

test("showClass says the class is gone when the coach's times are read and do not hold it", async () => {
  const { main, card } = stage();
  const shown = await showClass({ main, card, id: "guppy", classId: CLASS, at: AT, now: NOW,
    fetch: answer({ "/catalog": catalog(), "/availability": { slots: [], bookable: true } }) });
  assert.equal(shown, true);
  assert.match(main.html, /full, cancelled or no longer open/);
});

test("showClass leaves the card alone when nothing can be read", async () => {
  for (const map of [{ "/catalog": null }, { "/catalog": catalog(), "/availability": null }, { "/catalog": { nope: 1 } }]) {
    const { main, card } = stage();
    assert.equal(await showClass({ main, card, id: "guppy", classId: CLASS, at: AT, now: NOW, fetch: answer(map) }), false);
    assert.equal(card.hidden, false);
    assert.equal(main.html, "");
  }
  const { main, card } = stage();
  assert.equal(await showClass({ main, card, id: "guppy", classId: "bad", at: AT, now: NOW, fetch: answer({}) }), false);
});
