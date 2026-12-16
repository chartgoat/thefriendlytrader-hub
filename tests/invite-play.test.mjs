// The invitation page (/app/, every Crown Trader's ?ref= link): a Google Play button beside the App Store one, the same
// listing the homepage links (owner, December 16 2026, of Ms. Mary's download link: "Yes, build both"). The Android app
// reads no install referrer, so an Android install is not in our own first-open counts. The page as served carries the
// plain listing; its script tags a rostered trader's link for Google Play's own store listing report (app/play-link.mjs).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { traders } from "../app/traders.mjs";
import { PLAY as TAGGED_BASE, PLAY_SOURCE, playLink } from "../app/play-link.mjs";

const PLAY = "https://play.google.com/store/apps/details?id=com.thefriendlytrader.app";
const page = readFileSync(new URL("../app/index.html", import.meta.url), "utf8");
const home = readFileSync(new URL("../index.html", import.meta.url), "utf8");

test("the invitation offers Google Play, the homepage's own listing, after the App Store", () => {
  assert.ok(home.includes(`href="${PLAY}"`), "the homepage's Play link is this one");
  const links = [...page.matchAll(/<a class="button"[^>]*href="([^"]+)"[^>]*>([^<]+)<\/a>/g)].map(m => [m[1], m[2]]);
  assert.deepEqual(links.map(l => l[1]), ["Download on the App Store", "Get it on Google Play"]);
  assert.equal(links[1][0], PLAY, "the page as served: the listing as the homepage has it, no tag");
  assert.match(page, /<meta name="description" content="Join Friendly Trader on iPhone or Android\.">/);
  assert.match(page, /<a id="signup" href="\/">Sign up on the website<\/a>/, "the website sign-up stays");
});

test("a rostered trader's Play link carries one encoded referrer: one source, the trader as the campaign", () => {
  assert.equal(TAGGED_BASE, PLAY, "the tag goes on the homepage's own listing");
  assert.equal(playLink("ms-mary"),
    PLAY + "&referrer=utm_source%3D" + PLAY_SOURCE + "%26utm_campaign%3Dms-mary", "Ms. Mary's link, encoded once");
  for (const [id] of traders) {
    const url = new URL(playLink(id));
    assert.equal(url.origin + url.pathname, "https://play.google.com/store/apps/details");
    assert.equal(url.searchParams.get("id"), "com.thefriendlytrader.app");
    assert.deepEqual([...url.searchParams.keys()], ["id", "referrer"], "no bare utm_ parameters beside the referrer");
    const tag = new URLSearchParams(url.searchParams.get("referrer"));
    assert.deepEqual(Object.fromEntries(tag), { utm_source: PLAY_SOURCE, utm_campaign: id });
    assert.ok(url.searchParams.get("referrer").length <= 512, "Google Play's referrer limit");
  }
});

test("anyone not on the roster, or no ?ref= at all, gets the plain listing", () => {
  for (const ref of [null, "", "nobody", "ct-app-ms-mary", "ms-mary&utm_campaign=x", "<b>"]) assert.equal(playLink(ref), PLAY, String(ref));
});
